import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { cauHinhUngDung } from '../src/app.config'
import { CauHinhModule } from '../src/common/config/config.module'
import { CoSoDuLieuModule } from '../src/infrastructure/database/database.module'
import { NamHocModule } from '../src/modules/nam-hoc/nam-hoc.module'
import { BamMatKhauService } from '../src/modules/xac-thuc'
import { moCoSoDuLieuKiemThu } from './disposable-db'

const integration = process.env.CHAY_KIEM_THU_NAM_HOC_HTTP === '1' ? describe : describe.skip
integration('Danh mục năm học qua phiên và Assignment thật', () => {
  let app: INestApplication
  let prisma: Awaited<ReturnType<typeof moCoSoDuLieuKiemThu>>
  const credentials = { tenDangNhap: randomUUID(), matKhau: randomUUID() }
  const phanCong = new Map<string, string>()
  beforeAll(async () => {
    prisma = await moCoSoDuLieuKiemThu()
    const module = await Test.createTestingModule({ imports: [CauHinhModule, CoSoDuLieuModule, NamHocModule] }).compile()
    app = module.createNestApplication()
    cauHinhUngDung(app)
    await app.init()
    const matKhauBam = await app.get(BamMatKhauService).tao(credentials.matKhau)
    const account = await prisma.taiKhoanNguoiDung.create({ data: { tenDangNhap: credentials.tenDangNhap, matKhauBam, trangThai: 'DANG_HOAT_DONG', doiMatKhauLanDau: false } })
    const unit = await prisma.donViToChuc.create({ data: { loaiDonVi: 'CHI_BO' } })
    const permission = await prisma.quyen.upsert({ where: { maDinhDanh: 'NAM_HOC_XEM' }, update: {}, create: { maDinhDanh: 'NAM_HOC_XEM', ten: 'Xem năm học' } })
    for (const scope of ['CAY_DON_VI', 'DON_VI_CHI_DINH', 'TOAN_HE_THONG', 'CA_NHAN'] as const) {
      const role = await prisma.vaiTro.create({ data: { maDinhDanh: randomUUID(), ten: scope, trangThai: 'DANG_HOAT_DONG', quyen: { create: { maQuyen: permission.ma } } } })
      const assignment = await prisma.phanCongVaiTro.create({ data: { maTaiKhoan: account.ma, maVaiTro: role.ma, loaiPhamVi: scope, ngayHieuLucTu: new Date(), maDonViGoc: scope === 'CAY_DON_VI' ? unit.ma : null, phamViDonViChiDinh: scope === 'DON_VI_CHI_DINH' ? { create: { maDonVi: unit.ma } } : undefined } })
      phanCong.set(scope, assignment.ma)
    }
  })
  afterAll(async () => { await app?.close(); await prisma?.$disconnect() })
  it('chỉ trả danh mục cho ba Scope tổ chức của Assignment đang chọn', async () => {
    const client = request.agent(app.getHttpServer())
    const origin = process.env.URL_GIAO_DIEN_DUOC_PHEP ?? 'http://127.0.0.1:5173'
    await client.get('/api/v1/nam-hoc').expect(401)
    const login = await client.post('/api/v1/xac-thuc/dang-nhap').set('Origin', origin).send(credentials).expect(200)
    const cookies = login.get('Set-Cookie')?.map(value => value.split(';')[0]).join('; ')
    if (!cookies) throw new Error('Đăng nhập thiếu cookie phiên.')
    for (const [scope, maPhanCong] of phanCong) {
      await client.post('/api/v1/xac-thuc/phan-cong-vai-tro-dang-hoat-dong').set('Cookie', cookies).set('Origin', origin).send({ maPhanCong }).expect(200)
      const session = await client.get('/api/v1/xac-thuc/phien-hien-tai').set('Cookie', cookies).expect(200)
      expect(session.body.maPhanCongVaiTroDangHoatDong).toBe(maPhanCong)
      const response = await client.get('/api/v1/nam-hoc').set('Cookie', cookies).expect(scope === 'CA_NHAN' ? 403 : 200)
      if (scope !== 'CA_NHAN') {
        expect(response.body).toMatchObject({ duLieu: expect.any(Array), phanTrang: expect.any(Object), thongKe: { tongSo: expect.any(Number), sapDienRa: expect.any(Number), dangDienRa: expect.any(Number), daKetThuc: expect.any(Number) } })
        expect(response.body.phanTrang.tongSo).toBe(response.body.duLieu.length)
      }
    }
  })
})
