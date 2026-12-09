import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import { ForbiddenException, type INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { cauHinhUngDung } from '../src/app.config'
import { CauHinhModule } from '../src/common/config/config.module'
import { CoSoDuLieuModule } from '../src/infrastructure/database/database.module'
import { ToChucModule } from '../src/modules/to-chuc/to-chuc.module'
import { PhanQuyenService } from '../src/modules/phan-quyen'
import { BamMatKhauService } from '../src/modules/xac-thuc'
import { moCoSoDuLieuKiemThu } from './disposable-db'

const kiemThu = process.env.CHAY_KIEM_THU_POSTGRES === '1' ? describe : describe.skip
kiemThu('Scope trên PostgreSQL và phiên đăng nhập thật', () => {
  let app: INestApplication
  let prisma: Awaited<ReturnType<typeof moCoSoDuLieuKiemThu>>
  let quyen: PhanQuyenService
  let maTaiKhoan: string, maPhien: string, maGoc: string, maCon: string, maNgoai: string
  let maHoSo: string, maHoSoKhac: string
  let cookie: string
  const phanCong = new Map<string, string>()
  const nguon = process.env.URL_GIAO_DIEN_DUOC_PHEP ?? 'http://127.0.0.1:5173'
  beforeAll(async () => {
    prisma = await moCoSoDuLieuKiemThu()
    const module = await Test.createTestingModule({ imports: [CauHinhModule, CoSoDuLieuModule, ToChucModule] }).compile()
    app = module.createNestApplication()
    cauHinhUngDung(app)
    await app.init()
    quyen = app.get(PhanQuyenService)
    const matKhau = randomUUID(), tenDangNhap = randomUUID()
    const taiKhoan = await prisma.taiKhoanNguoiDung.create({ data: { tenDangNhap, matKhauBam: await app.get(BamMatKhauService).tao(matKhau), trangThai: 'DANG_HOAT_DONG', doiMatKhauLanDau: false } })
    maTaiKhoan = taiKhoan.ma
    maGoc = (await prisma.donViToChuc.create({ data: { loaiDonVi: 'CHI_BO' } })).ma
    maCon = (await prisma.donViToChuc.create({ data: { loaiDonVi: 'TO' } })).ma
    maNgoai = (await prisma.donViToChuc.create({ data: { loaiDonVi: 'CHI_BO' } })).ma
    await prisma.lichSuQuanHeDonVi.create({ data: { maDonViCha: maGoc, maDonViCon: maCon, ngayHieuLucTu: new Date('2020-01-01') } })
    maHoSo = (await prisma.hoSoDangVien.create({ data: { maHoSoNoiBo: randomUUID(), hoVaTen: 'Hồ sơ kiểm thử Scope', trangThai: 'DANG_HOAT_DONG', maTaiKhoan } })).ma
    maHoSoKhac = (await prisma.hoSoDangVien.create({ data: { maHoSoNoiBo: randomUUID(), hoVaTen: 'Hồ sơ khác', trangThai: 'DANG_HOAT_DONG' } })).ma
    await prisma.lichSuDonViDangVien.create({ data: { maHoSo, maChiBo: maGoc, maTo: maCon, ngayHieuLucTu: new Date('2020-01-01'), maNguoiGhiNhan: maTaiKhoan } })
    const cacQuyen = await Promise.all(['TO_CHUC_XEM', 'HO_SO_CA_NHAN_XEM'].map(maDinhDanh => prisma.quyen.upsert({ where: { maDinhDanh }, update: {}, create: { maDinhDanh, ten: maDinhDanh } })))
    for (const scope of ['CA_NHAN', 'CAY_DON_VI', 'DON_VI_CHI_DINH', 'TOAN_HE_THONG'] as const) {
      const vaiTro = await prisma.vaiTro.create({ data: { maDinhDanh: randomUUID(), ten: scope, trangThai: 'DANG_HOAT_DONG', quyen: { create: cacQuyen.map(q => ({ maQuyen: q.ma })) } } })
      const row = await prisma.phanCongVaiTro.create({ data: { maTaiKhoan, maVaiTro: vaiTro.ma, loaiPhamVi: scope, ngayHieuLucTu: new Date('2020-01-01'), maDonViGoc: scope === 'CAY_DON_VI' ? maGoc : null, phamViDonViChiDinh: scope === 'DON_VI_CHI_DINH' ? { create: { maDonVi: maGoc } } : undefined } })
      phanCong.set(scope, row.ma)
    }
    const login = await request(app.getHttpServer()).post('/api/v1/xac-thuc/dang-nhap').set('Origin', nguon).send({ tenDangNhap, matKhau }).expect(200)
    cookie = login.get('Set-Cookie')?.map(value => value.split(';')[0]).join('; ') ?? ''
    expect(cookie).not.toBe('')
    maPhien = (await prisma.phienDangNhap.findFirstOrThrow({ where: { maTaiKhoan, thuHoiLuc: null } })).ma
  })
  afterAll(async () => { await app?.close(); await prisma?.$disconnect() })

  it.each(['CA_NHAN', 'CAY_DON_VI', 'DON_VI_CHI_DINH', 'TOAN_HE_THONG'])('kiểm Permission, tài nguyên và hiệu lực Assignment %s', async scope => {
    const maPhanCong = phanCong.get(scope)!
    await request(app.getHttpServer()).post('/api/v1/xac-thuc/phan-cong-vai-tro-dang-hoat-dong').set('Origin', nguon).set('Cookie', cookie).send({ maPhanCong }).expect(200)
    const kiemTra = (maQuyen: string, target: { maDonVi?: string; maHoSo?: string }) => quyen.kiemTra(maTaiKhoan, maQuyen, target, maPhien)
    await expect(kiemTra('HO_SO_CA_NHAN_XEM', { maHoSo })).resolves.toBeUndefined()
    await expect(kiemTra('TO_CHUC_SUA_THONG_TIN', { maDonVi: maGoc })).rejects.toBeInstanceOf(ForbiddenException)
    if (scope === 'CA_NHAN') {
      await expect(kiemTra('TO_CHUC_XEM', { maDonVi: maGoc })).rejects.toBeInstanceOf(ForbiddenException)
      await expect(kiemTra('HO_SO_CA_NHAN_XEM', { maHoSo: maHoSoKhac })).rejects.toBeInstanceOf(ForbiddenException)
    } else {
      await expect(kiemTra('TO_CHUC_XEM', { maDonVi: maGoc })).resolves.toBeUndefined()
      if (scope === 'DON_VI_CHI_DINH') await expect(kiemTra('TO_CHUC_XEM', { maDonVi: maCon })).rejects.toBeInstanceOf(ForbiddenException)
      else await expect(kiemTra('TO_CHUC_XEM', { maDonVi: maCon })).resolves.toBeUndefined()
      if (scope === 'TOAN_HE_THONG') await expect(kiemTra('TO_CHUC_XEM', { maDonVi: maNgoai })).resolves.toBeUndefined()
      else await expect(kiemTra('TO_CHUC_XEM', { maDonVi: maNgoai })).rejects.toBeInstanceOf(ForbiddenException)
    }
    await prisma.phanCongVaiTro.update({ where: { ma: maPhanCong }, data: { ngayHieuLucDen: new Date('2021-01-01') } })
    await expect(kiemTra('HO_SO_CA_NHAN_XEM', { maHoSo })).rejects.toBeInstanceOf(ForbiddenException)
    await prisma.phanCongVaiTro.update({ where: { ma: maPhanCong }, data: { ngayHieuLucDen: null, thuHoiLuc: new Date() } })
    await expect(kiemTra('HO_SO_CA_NHAN_XEM', { maHoSo })).rejects.toBeInstanceOf(ForbiddenException)
    await prisma.phanCongVaiTro.update({ where: { ma: maPhanCong }, data: { thuHoiLuc: null } })
    await expect(kiemTra('HO_SO_CA_NHAN_XEM', { maHoSo })).resolves.toBeUndefined()
  })

  async function chonScope(scope: string) {
    await request(app.getHttpServer()).post('/api/v1/xac-thuc/phan-cong-vai-tro-dang-hoat-dong').set('Origin', nguon).set('Cookie', cookie).send({ maPhanCong: phanCong.get(scope) }).expect(200)
  }
  const doiTrangThai = (maDonVi: string, trangThai = 'DANG_HOAT_DONG') => request(app.getHttpServer()).patch('/api/v1/to-chuc/' + maDonVi + '/trang-thai').set('Origin', nguon).set('Cookie', cookie).send({ trangThai })
  async function kiemTraTuChoiKhongGhi(maDonVi: string, status = 403) {
    const truoc = await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maDonVi } })
    const auditTruoc = await prisma.nhatKyKiemToan.count({ where: { maDoiTuong: maDonVi } })
    const response = await doiTrangThai(maDonVi).expect(status)
    expect(response.body).not.toHaveProperty('ma')
    expect(await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maDonVi } })).toEqual(truoc)
    expect(await prisma.nhatKyKiemToan.count({ where: { maDoiTuong: maDonVi } })).toBe(auditTruoc)
  }

  it('AC-01: CA_NHAN không còn đọc metadata ngoài Scope qua PATCH no-op', async () => {
    await chonScope('CA_NHAN')
    await request(app.getHttpServer()).get('/api/v1/to-chuc/' + maNgoai).set('Cookie', cookie).expect(403)
    await kiemTraTuChoiKhongGhi(maNgoai)
  })

  it.each(['CAY_DON_VI', 'DON_VI_CHI_DINH', 'TOAN_HE_THONG'])('AC-01: no-op và thay đổi hợp lệ với Permission từ ma trận, Scope %s', async scope => {
    const assignment = await prisma.phanCongVaiTro.findUniqueOrThrow({ where: { ma: phanCong.get(scope)! } })
    const permission = await prisma.quyen.upsert({ where: { maDinhDanh: 'TO_CHUC_DOI_TRANG_THAI' }, update: {}, create: { maDinhDanh: 'TO_CHUC_DOI_TRANG_THAI', ten: 'Đổi trạng thái tổ chức' } })
    await prisma.vaiTroQuyen.create({ data: { maVaiTro: assignment.maVaiTro, maQuyen: permission.ma } })
    await chonScope(scope)
    const truoc = await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maGoc } })
    const auditTruoc = await prisma.nhatKyKiemToan.count({ where: { maDoiTuong: maGoc } })
    const noop = await doiTrangThai(maGoc).expect(200)
    expect(noop.body).toEqual(JSON.parse(JSON.stringify(truoc)))
    expect(await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maGoc } })).toEqual(truoc)
    expect(await prisma.nhatKyKiemToan.count({ where: { maDoiTuong: maGoc } })).toBe(auditTruoc)
    const changed = await doiTrangThai(maGoc, 'TAM_NGUNG').expect(200)
    expect(changed.body).toMatchObject({ ma: maGoc, trangThai: 'TAM_NGUNG' })
    expect((await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maGoc } })).trangThai).toBe('TAM_NGUNG')
    const audits = await prisma.nhatKyKiemToan.findMany({ where: { maDoiTuong: maGoc }, orderBy: { thoiDiem: 'desc' } })
    expect(audits).toHaveLength(auditTruoc + 1)
    expect(audits[0]).toMatchObject({ maNguoiThucHien: maTaiKhoan, hanhDong: 'TO_CHUC_DOI_TRANG_THAI', duLieuTruoc: { trangThai: 'DANG_HOAT_DONG' }, duLieuSau: { trangThai: 'TAM_NGUNG' } })
    await doiTrangThai(maGoc).expect(200)
  })

  it('AC-01: đúng Permission nhưng ngoài cây hoặc ngoài danh sách chỉ định bị từ chối', async () => {
    for (const scope of ['CAY_DON_VI', 'DON_VI_CHI_DINH']) {
      await chonScope(scope)
      await kiemTraTuChoiKhongGhi(scope === 'CAY_DON_VI' ? maNgoai : maCon)
    }
  })

  it('AC-01: không có Permission dù toàn hệ thống vẫn bị từ chối', async () => {
    await chonScope('TOAN_HE_THONG')
    const a = await prisma.phanCongVaiTro.findUniqueOrThrow({ where: { ma: phanCong.get('TOAN_HE_THONG')! } })
    const q = await prisma.quyen.findUniqueOrThrow({ where: { maDinhDanh: 'TO_CHUC_DOI_TRANG_THAI' } })
    await prisma.vaiTroQuyen.deleteMany({ where: { maVaiTro: a.maVaiTro, maQuyen: q.ma } })
    await kiemTraTuChoiKhongGhi(maGoc)
    await prisma.vaiTroQuyen.create({ data: { maVaiTro: a.maVaiTro, maQuyen: q.ma } })
  })

  it('AC-01: Assignment hết hạn hoặc thu hồi không được dùng cho no-op', async () => {
    const ma = phanCong.get('CAY_DON_VI')!
    for (const data of [{ ngayHieuLucDen: new Date('2021-01-01') }, { thuHoiLuc: new Date() }]) {
      await chonScope('CAY_DON_VI')
      await prisma.phanCongVaiTro.update({ where: { ma }, data })
      await kiemTraTuChoiKhongGhi(maGoc)
      await prisma.phanCongVaiTro.update({ where: { ma }, data: { ngayHieuLucDen: null, thuHoiLuc: null } })
    }
  })

  it('AC-01: không phiên, cookie sai hoặc phiên hết hạn trả401 và không ghi', async () => {
    const truoc = await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maGoc } })
    const count = await prisma.nhatKyKiemToan.count({ where: { maDoiTuong: maGoc } })
    await request(app.getHttpServer()).patch('/api/v1/to-chuc/' + maGoc + '/trang-thai').set('Origin', nguon).send({ trangThai: 'DANG_HOAT_DONG' }).expect(401)
    await request(app.getHttpServer()).patch('/api/v1/to-chuc/' + maGoc + '/trang-thai').set('Origin', nguon).set('Cookie', 'phien_dang_nhap=invalid').send({ trangThai: 'DANG_HOAT_DONG' }).expect(401)
    const phien = await prisma.phienDangNhap.findUniqueOrThrow({ where: { ma: maPhien } })
    await prisma.phienDangNhap.update({ where: { ma: maPhien }, data: { ngayTao: new Date('2020-01-01'), hetHanLuc: new Date('2021-01-01') } })
    await kiemTraTuChoiKhongGhi(maGoc, 401)
    await prisma.phienDangNhap.update({ where: { ma: maPhien }, data: { ngayTao: phien.ngayTao, hetHanLuc: phien.hetHanLuc } })
    expect(await prisma.donViToChuc.findUniqueOrThrow({ where: { ma: maGoc } })).toEqual(truoc)
    expect(await prisma.nhatKyKiemToan.count({ where: { maDoiTuong: maGoc } })).toBe(count)
  })
})
