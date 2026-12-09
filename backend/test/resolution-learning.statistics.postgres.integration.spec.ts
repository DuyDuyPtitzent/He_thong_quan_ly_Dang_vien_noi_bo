import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { moCoSoDuLieuKiemThu } from './disposable-db'
import { PrismaClient } from '../src/infrastructure/database/generated/prisma/client'
import { ThongKeHocTapNghiQuyetService } from '../src/modules/hoc-tap-nghi-quyet/thong-ke/thong-ke.service'

const integration = process.env.CHAY_KIEM_THU_POSTGRES === '1' ? describe : describe.skip
integration('Thống kê PostgreSQL trên fixture disposable có dữ liệu', () => {
  let prisma: PrismaClient
  let service: ThongKeHocTapNghiQuyetService
  let maDot: string
  let maBuoi: string
  let maChiBo: string
  let maTaiKhoan: string
  beforeAll(async () => {
    prisma = await moCoSoDuLieuKiemThu()
    // This test proves SQL aggregation. Authentication/Assignment are tested over HTTP separately.
    service = new ThongKeHocTapNghiQuyetService(prisma as never, {
      layDonViTrongPhamVi: async () => ({ coQuyen: true, toanHeThong: true, maDonVi: [] }),
    } as never)
    await prisma.$transaction(async tx => {
      const actor = await tx.taiKhoanNguoiDung.create({ data: { tenDangNhap: randomUUID(), matKhauBam: 'fixture-no-login', trangThai: 'NGUNG_HOAT_DONG' } })
      maTaiKhoan = actor.ma
      const unit = await tx.donViToChuc.create({ data: { loaiDonVi: 'CHI_BO' } })
      maChiBo = unit.ma
      const year = await tx.namHoc.create({ data: { maNamHoc: randomUUID().slice(0, 20), tenNamHoc: 'Năm fixture thống kê', ngayBatDau: new Date('2090-01-01'), ngayKetThuc: new Date('2090-12-31'), trangThai: 'DANG_HOAT_DONG' } })
      const dot = await tx.dotHocNghiQuyet.create({ data: { maDot: randomUUID(), ten: 'Đợt fixture', maNamHoc: year.ma, maDonViToChuc: unit.ma, maNguoiTao: actor.ma, ngayBatDau: new Date('2090-03-01'), ngayKetThuc: new Date('2090-03-31'), phamVi: { create: { maDonVi: unit.ma, maNguoiThem: actor.ma } } } })
      maDot = dot.ma
      const buoi = await tx.buoiHocNghiQuyet.create({ data: { maDot: dot.ma, maBuoi: 'BUOI-1', ten: 'Buổi fixture', hinhThuc: 'TRUC_TIEP', batDauLuc: new Date('2090-03-02T08:00:00Z'), ketThucLuc: new Date('2090-03-02T09:00:00Z'), maNguoiTao: actor.ma, phamVi: { create: { maDonVi: unit.ma, maNguoiThem: actor.ma } } } })
      maBuoi = buoi.ma
      for (const [index, status] of [ 'CO_MAT', 'VANG_CO_PHEP', 'VANG_KHONG_PHEP', null ].entries()) {
        const profile = await tx.hoSoDangVien.create({ data: { maHoSoNoiBo: randomUUID(), hoVaTen: 'Fixture ' + index, trangThai: 'DANG_HOAT_DONG' } })
        await tx.danhSachThamGiaBuoiHoc.create({ data: { maBuoi: buoi.ma, maHoSo: profile.ma, maChiBoSnapshot: unit.ma, tenChiBoSnapshot: 'Chi bộ fixture', maNguoiThem: actor.ma } })
        if (status) await tx.ketQuaDiemDanh.create({ data: { maBuoi: buoi.ma, maHoSo: profile.ma, trangThai: status as 'CO_MAT' | 'VANG_CO_PHEP' | 'VANG_KHONG_PHEP', thoiDiemCoMat: status === 'CO_MAT' ? new Date('2090-03-02T08:05:00Z') : null, maNguoiCapNhat: actor.ma } })
      }
    })
  })
  afterAll(async () => { await prisma?.$disconnect() })
  it('thực thi bắt buộc cả năm báo cáo và kiểm chính xác tập roster', async () => {
    const actor = { maTaiKhoan, maPhien: 'sql-only' } as never
    const query = { maDot, maChiBo }
    const byUnit = await service.theoChiBo(actor, query)
    const trend = await service.xuHuong(actor, query)
    const overview = await service.theoDot(actor, maDot, {})
    const participation = await service.mucDoThamGia(actor, { maDot })
    const session = await service.theoBuoi(actor, maBuoi)
    expect(byUnit.duLieu).toHaveLength(1)
    expect(trend.duLieu).toHaveLength(1)
    expect(overview).toMatchObject({ tongLuot: 4, soDangVienDuyNhat: 4, tongSoBuoi: 1, coMat: 1, vangCoPhep: 1, vangKhongPhep: 1, chuaDiemDanh: 1, tyLeThamGia: 25 })
    expect(participation).toMatchObject({ tongDangVienTrongTapApDung: 4, thamGiaDayDu: 1, thamGiaMotPhan: 0, chuaThamGia: 3 })
    expect(session).toMatchObject({ tongThuocDien: 4, coMat: 1, vangCoPhep: 1, vangKhongPhep: 1, chuaDiemDanh: 1, tyLeThamGia: 25 })
  })
})
