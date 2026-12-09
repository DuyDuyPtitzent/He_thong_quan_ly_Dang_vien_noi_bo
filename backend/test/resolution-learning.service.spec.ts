import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { validateSync } from 'class-validator'
import { describe, expect, it, vi } from 'vitest'
import { HocTapNghiQuyetService } from '../src/modules/hoc-tap-nghi-quyet/dot-hoc/dot-hoc.service'
import { TaoBuoiHocDto } from '../src/modules/hoc-tap-nghi-quyet/dot-hoc/dot-hoc.dto'

const actor = { maTaiKhoan: '00000000-0000-4000-8000-000000000001', maPhien: '00000000-0000-4000-8000-000000000002' } as never
const unit = '00000000-0000-4000-8000-000000000011'
const dotId = '00000000-0000-4000-8000-000000000012'

function setup() {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    buoiHocNghiQuyet: { findUnique: vi.fn().mockResolvedValue(sessionWithHistoricalType()), findMany: vi.fn().mockResolvedValue([]), create: vi.fn().mockResolvedValue({ ma: 'session' }), update: vi.fn().mockResolvedValue({ ma: 'session' }) },
    dotHocNghiQuyet: { findUnique: vi.fn().mockResolvedValue({ trangThai: 'NHAP', maDonViToChuc: unit, ngayBatDau: new Date('2026-01-01T00:00:00Z'), ngayKetThuc: new Date('2026-12-31T23:59:00Z'), ngayCapNhat:new Date('2026-01-01T00:00:00Z'), phamVi: [{ maDonVi: unit }] }), create: vi.fn(), update: vi.fn().mockResolvedValue({ ma: dotId, trangThai: 'SAP_DIEN_RA' }) },
    nhatKyKiemToan: { create: vi.fn().mockResolvedValue({}) },
    namHoc: { findUnique: vi.fn().mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' }) },
    donViToChuc: { findUnique: vi.fn().mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' }), count: vi.fn().mockResolvedValue(1) },
    taiKhoanNguoiDung: { findFirst: vi.fn() },
  }
  const prisma = {
    dotHocNghiQuyet: { findUnique: vi.fn().mockResolvedValue({ ma: dotId, trangThai: 'NHAP', maDonViToChuc: unit, ngayBatDau: new Date('2026-01-01T00:00:00Z'), ngayKetThuc: new Date('2026-12-31T23:59:00Z'), ngayCapNhat:new Date('2026-01-01T00:00:00Z'), phamVi: [{ maDonVi: unit }] }) },
    buoiHocNghiQuyet: { findUnique: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
    namHoc: { findUnique: vi.fn() }, donViToChuc: { findUnique: vi.fn(), count: vi.fn().mockResolvedValue(1) },
    taiKhoanNguoiDung: { findFirst: vi.fn() }, yeuCauDiemDanh: { count: vi.fn() },
    $transaction: vi.fn(async (cb: (client: unknown) => Promise<unknown>) => cb(tx)),
  }
  const authorization = { layDonViTrongPhamVi: vi.fn().mockResolvedValue({ coQuyen: true, toanHeThong: false, maDonVi: [unit] }) }
  const catalogs = { kiemTraHinhThucBuoiHoc: vi.fn().mockResolvedValue({ ma: '00000000-0000-4000-8000-000000000099', maGiaTri: 'HINH_THUC_TRUC_TIEP' }) }
  return { service: new HocTapNghiQuyetService(prisma as never, authorization as never, catalogs as never), prisma, tx, authorization, catalogs }
}

const valid = {
  ten: 'Buổi học', hinhThuc: 'HINH_THUC_TRUC_TIEP', batDauLuc: '2026-11-20T08:00:00+07:00', ketThucLuc: '2026-11-20T10:00:00+07:00', phamViDonVi: [unit],
  moTheoKeHoachLuc: '2026-11-20T08:00:00+07:00', dongTheoKeHoachLuc: '2026-11-20T10:00:00+07:00',
} as never

describe('HocTapNghiQuyetService', () => {
  it.each([
    ['not started', '2026-11-27T00:00:00+07:00', '2026-12-05T23:59:00+07:00'],
    ['inside the scheduled period', '2026-11-20T00:00:00+07:00', '2026-12-10T23:59:00+07:00'],
    ['past the scheduled period', '2026-11-01T00:00:00+07:00', '2026-11-25T23:59:00+07:00'],
  ])('creates a draft campaign when its date range is %s without deriving a status', async (_case, ngayBatDau, ngayKetThuc) => {
    const { service, prisma, tx } = setup()
    prisma.namHoc.findUnique.mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' })
    prisma.donViToChuc.findUnique.mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' })
    tx.dotHocNghiQuyet.create.mockResolvedValue({ ma: dotId, trangThai: 'NHAP' })
    const created = await service.taoDot(actor, {
      ten: 'Đợt thử nghiệm trạng thái', maNamHoc: 'year-id', maDonViToChuc: unit, phamViDonVi: [unit],
      ngayBatDau, ngayKetThuc,
    }, null)
    const createArg = tx.dotHocNghiQuyet.create.mock.calls[0][0] as { data: Record<string, unknown> }
    expect(created).toMatchObject({ trangThai: 'NHAP' })
    expect(createArg.data).toHaveProperty('trangThai', 'NHAP')
    expect(createArg.data).toMatchObject({ ngayBatDau: new Date(ngayBatDau), ngayKetThuc: new Date(ngayKetThuc) })
  })

  it('creates a confirmed campaign as scheduled when its start is in the future', async () => {
    const { service, prisma, tx } = setup()
    prisma.namHoc.findUnique.mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' })
    prisma.donViToChuc.findUnique.mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' })
    tx.dotHocNghiQuyet.create.mockResolvedValue({ ma: dotId, trangThai: 'SAP_DIEN_RA' })
    const created = await service.taoDot(actor, { ten: 'Đợt xác nhận', maNamHoc: 'year-id', maDonViToChuc: unit, phamViDonVi: [unit], ngayBatDau: '2100-01-01T00:00:00+07:00', ngayKetThuc: '2100-01-02T00:00:00+07:00', yDinh: 'XAC_NHAN_TAO' }, null)
    expect(created).toMatchObject({ trangThai: 'SAP_DIEN_RA' })
    expect(tx.dotHocNghiQuyet.create.mock.calls[0][0].data).toHaveProperty('trangThai', 'SAP_DIEN_RA')
    expect(tx.nhatKyKiemToan.create).toHaveBeenCalledTimes(2)
  })

  it('creates a confirmed campaign as ongoing when the start has arrived', async () => {
    const { service, prisma, tx } = setup()
    const now = new Date()
    const start = new Date(now.getTime() - 60_000).toISOString()
    const end = new Date(now.getTime() + 24 * 60 * 60_000).toISOString()
    prisma.namHoc.findUnique.mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' })
    prisma.donViToChuc.findUnique.mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' })
    tx.dotHocNghiQuyet.create.mockResolvedValue({ ma: dotId, trangThai: 'DANG_DIEN_RA' })
    const created = await service.taoDot(actor, { ten: 'Đợt đang diễn ra', maNamHoc: 'year-id', maDonViToChuc: unit, phamViDonVi: [unit], ngayBatDau: start, ngayKetThuc: end, yDinh: 'XAC_NHAN_TAO' }, null)
    expect(created).toMatchObject({ trangThai: 'DANG_DIEN_RA' })
  })

  it('requires the activation Permission on the full scope for confirmed creation', async () => {
    const { service, prisma, tx, authorization } = setup()
    prisma.namHoc.findUnique.mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' })
    prisma.donViToChuc.findUnique.mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' })
    authorization.layDonViTrongPhamVi.mockResolvedValueOnce({ coQuyen: true, toanHeThong: false, maDonVi: [unit] }).mockResolvedValueOnce({ coQuyen: true, toanHeThong: false, maDonVi: [] })
    await expect(service.taoDot(actor, { ten: 'Đợt xác nhận', maNamHoc: 'year-id', maDonViToChuc: unit, phamViDonVi: [unit], ngayBatDau: '2100-01-01T00:00:00+07:00', ngayKetThuc: '2100-01-02T00:00:00+07:00', yDinh: 'XAC_NHAN_TAO' }, null)).rejects.toBeInstanceOf(ForbiddenException)
    expect(authorization.layDonViTrongPhamVi).toHaveBeenNthCalledWith(2, actor.maTaiKhoan, 'HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT', actor.maPhien)
    expect(tx.dotHocNghiQuyet.create).not.toHaveBeenCalled()
  })

  it('rejects confirmed creation after the scheduled end without writing data', async () => {
    const { service, prisma, tx } = setup()
    prisma.namHoc.findUnique.mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' })
    prisma.donViToChuc.findUnique.mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' })
    await expect(service.taoDot(actor, { ten: 'Đợt quá hạn', maNamHoc: 'year-id', maDonViToChuc: unit, phamViDonVi: [unit], ngayBatDau: '2000-01-01T00:00:00+07:00', ngayKetThuc: '2000-01-02T00:00:00+07:00', yDinh: 'XAC_NHAN_TAO' }, null)).rejects.toMatchObject({ response: { maLoi: 'DOT_DA_QUA_THOI_GIAN' } })
    expect(tx.dotHocNghiQuyet.create).not.toHaveBeenCalled()
  })

  it('activates only a valid draft after checking Permission over its full scope', async () => {
    const { service, prisma, tx, authorization } = setup()
    const now = new Date()
    const campaign = { ma: dotId, trangThai: 'NHAP', maNamHoc: 'year-id', maDonViToChuc: unit, maNguoiPhuTrach: null, ngayBatDau: new Date(now.getTime() - 60_000), ngayKetThuc: new Date(now.getTime() + 60_000), phamVi: [{ maDonVi: unit }] }
    prisma.dotHocNghiQuyet.findUnique.mockResolvedValue(campaign)
    tx.dotHocNghiQuyet.findUnique.mockResolvedValue(campaign)
    tx.dotHocNghiQuyet.update.mockImplementation(async ({ data }: { data: { trangThai: string } }) => ({ ...campaign, ...data }))
    prisma.namHoc.findUnique.mockResolvedValue({ ma: 'year-id', trangThai: 'DANG_HOAT_DONG' })
    prisma.donViToChuc.findUnique.mockResolvedValue({ ma: unit, trangThai: 'DANG_HOAT_DONG' })
    const result = await service.kichHoatDot(actor, dotId, null)
    expect(authorization.layDonViTrongPhamVi).toHaveBeenCalledWith(actor.maTaiKhoan, 'HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT', actor.maPhien)
    expect(tx.dotHocNghiQuyet.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ trangThai: 'DANG_DIEN_RA' }) }))
    expect(tx.nhatKyKiemToan.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ hanhDong: 'HOC_TAP_DOT_KICH_HOAT' }) }))
    expect(result).toMatchObject({ trangThai: 'DANG_DIEN_RA' })
  })

  it('marks hinhThuc as required in the request DTO', () => {
    const dto = plainToInstance(TaoBuoiHocDto, { ...valid, hinhThuc: undefined })
    expect(validateSync(dto).some(error => error.property === 'hinhThuc')).toBe(true)
  })

  it('persists planned attendance configuration without creating an operational window or QR session', async () => {
    const { service, tx, catalogs } = setup()
    await service.taoBuoi(actor, dotId, valid, null)
    const data = tx.buoiHocNghiQuyet.create.mock.calls[0][0].data
    expect(data.cauHinhDiemDanh.create).toMatchObject({ choPhepTrucTuyen: true, choPhepQr: true, choPhepBieuMau: true, chuKyQrGiay: 15 })
    expect(data).not.toHaveProperty('cuaSoDiemDanh')
    expect(data.cauHinhDiemDanh.create).not.toHaveProperty('maPhienQr')
    expect(catalogs.kiemTraHinhThucBuoiHoc).toHaveBeenCalledWith(expect.anything(), 'HINH_THUC_TRUC_TIEP')
    expect(data.maGiaTriHinhThuc).toBe('00000000-0000-4000-8000-000000000099')
  })

  it('rejects a session whose attendance schedule falls outside the session schedule', async () => {
    const { service, tx } = setup()
    await expect(service.taoBuoi(actor, dotId, { ...valid, moTheoKeHoachLuc: '2026-11-20T07:00:00+07:00' } as never, null)).rejects.toBeInstanceOf(BadRequestException)
    expect(tx.buoiHocNghiQuyet.create).not.toHaveBeenCalled()
  })

  it('does not create a session when the selected catalog value is missing or inactive', async () => {
    const { service, tx, catalogs } = setup()
    catalogs.kiemTraHinhThucBuoiHoc.mockRejectedValueOnce({ response: { maLoi: 'HINH_THUC_BUOI_HOC_KHONG_HOP_LE' } })
    await expect(service.taoBuoi(actor, dotId, valid, null)).rejects.toMatchObject({ response: { maLoi: 'HINH_THUC_BUOI_HOC_KHONG_HOP_LE' } })
    expect(tx.buoiHocNghiQuyet.create).not.toHaveBeenCalled()
  })

  it('rejects a new session when hinhThuc is missing, even if the TypeScript DTO was bypassed', async () => {
    const { service, tx, catalogs } = setup()
    await expect(service.taoBuoi(actor, dotId, { ...valid, hinhThuc: undefined } as never, null)).rejects.toMatchObject({ response: { maLoi: 'THIEU_HINH_THUC_BUOI_HOC' } })
    expect(catalogs.kiemTraHinhThucBuoiHoc).not.toHaveBeenCalled()
    expect(tx.buoiHocNghiQuyet.create).not.toHaveBeenCalled()
  })

  it('rejects an unknown or inactive form code when changing hinhThuc', async () => {
    const { service, prisma, tx, catalogs } = setup()
    prisma.buoiHocNghiQuyet.findUnique.mockResolvedValue(sessionWithHistoricalType())
    catalogs.kiemTraHinhThucBuoiHoc.mockRejectedValueOnce({ response: { maLoi: 'HINH_THUC_BUOI_HOC_KHONG_HOP_LE' } })
    await expect(service.suaBuoi(actor, 'session-id', { hinhThuc: 'UNKNOWN_CODE' }, null)).rejects.toMatchObject({ response: { maLoi: 'HINH_THUC_BUOI_HOC_KHONG_HOP_LE' } })
    expect(tx.buoiHocNghiQuyet.update).not.toHaveBeenCalled()
  })

  it('accepts an active catalog value when changing hinhThuc', async () => {
    const { service, prisma, tx, catalogs } = setup()
    prisma.buoiHocNghiQuyet.findUnique.mockResolvedValue(sessionWithHistoricalType())
    await service.suaBuoi(actor, 'session-id', { hinhThuc: 'TRUC_TIEP' }, null)
    expect(catalogs.kiemTraHinhThucBuoiHoc).toHaveBeenCalledWith(expect.anything(), 'TRUC_TIEP')
    expect(tx.buoiHocNghiQuyet.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ hinhThuc: 'TRUC_TIEP', maGiaTriHinhThuc: '00000000-0000-4000-8000-000000000099' }) }))
  })

  it('rejects an inactive catalog value when changing hinhThuc', async () => {
    const { service, prisma, tx, catalogs } = setup()
    prisma.buoiHocNghiQuyet.findUnique.mockResolvedValue(sessionWithHistoricalType())
    catalogs.kiemTraHinhThucBuoiHoc.mockRejectedValueOnce({ response: { maLoi: 'HINH_THUC_BUOI_HOC_KHONG_HOP_LE' } })
    await expect(service.suaBuoi(actor, 'session-id', { hinhThuc: 'NGUNG_SU_DUNG' }, null)).rejects.toMatchObject({ response: { maLoi: 'HINH_THUC_BUOI_HOC_KHONG_HOP_LE' } })
    expect(tx.buoiHocNghiQuyet.update).not.toHaveBeenCalled()
  })

  it('allows editing other fields while retaining a historical inactive form code without revalidating it', async () => {
    const { service, prisma, tx, catalogs } = setup()
    prisma.buoiHocNghiQuyet.findUnique.mockResolvedValue(sessionWithHistoricalType())
    await service.suaBuoi(actor, 'session-id', { noiDung: 'Cập nhật nội dung' }, null)
    expect(catalogs.kiemTraHinhThucBuoiHoc).not.toHaveBeenCalled()
    expect(tx.buoiHocNghiQuyet.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ hinhThuc: undefined, maGiaTriHinhThuc: undefined, noiDung: 'Cập nhật nội dung' }) }))
  })

  it.each([
    ['2026-11-20T08:00:00+07:00','2026-11-20T10:00:00+07:00',true],
    ['2026-11-20T07:59:00+07:00','2026-11-20T10:00:00+07:00',false],
    ['2026-11-20T08:00:00+07:00','2026-11-20T10:01:00+07:00',false],
    ['2026-11-20T08:00:00+07:00','2026-11-20T08:00:00+07:00',false],
  ])('enforces parent instants on direct create %s to %s', async (start,end,allowed)=>{
    const {service,tx}=setup()
    tx.dotHocNghiQuyet.findUnique.mockResolvedValue({trangThai:'NHAP',ngayBatDau:new Date('2026-11-20T01:00:00Z'),ngayKetThuc:new Date('2026-11-20T03:00:00Z')} as never)
    const call=service.taoBuoi(actor,dotId,{...(valid as object),batDauLuc:start,ketThucLuc:end,moTheoKeHoachLuc:start,dongTheoKeHoachLuc:end} as never)
    if(allowed){await call;expect(tx.buoiHocNghiQuyet.create).toHaveBeenCalled()}
    else{await expect(call).rejects.toBeInstanceOf(BadRequestException);expect(tx.buoiHocNghiQuyet.create).not.toHaveBeenCalled()}
  })
  it('rejects an update outside the locked parent, including a matching planned window',async()=>{
    const {service,prisma,tx}=setup()
    prisma.buoiHocNghiQuyet.findUnique.mockResolvedValue(sessionWithHistoricalType())
    tx.dotHocNghiQuyet.findUnique.mockResolvedValue({trangThai:'NHAP',ngayBatDau:new Date('2026-11-20T01:00:00Z'),ngayKetThuc:new Date('2026-11-20T03:00:00Z')} as never)
    await expect(service.suaBuoi(actor,'session-id',{batDauLuc:'2026-11-20T04:00:00Z',ketThucLuc:'2026-11-20T05:00:00Z',moTheoKeHoachLuc:'2026-11-20T04:00:00Z',dongTheoKeHoachLuc:'2026-11-20T05:00:00Z'})).rejects.toMatchObject({response:{maLoi:'BUOI_NGOAI_THOI_GIAN_DOT'}})
    expect(tx.buoiHocNghiQuyet.update).not.toHaveBeenCalled()
  })
  it('blocks shrinking the parent across child sessions under the same parent lock',async()=>{
    const {service,tx}=setup()
    Object.assign(tx.buoiHocNghiQuyet,{count:vi.fn().mockResolvedValue(1)})
    await expect(service.suaDot(actor,dotId,{ngayBatDau:'2026-11-21T00:00:00Z'})).rejects.toMatchObject({response:{maLoi:'THOI_GIAN_DOT_VI_PHAM_BUOI_CON'}})
    expect(tx.dotHocNghiQuyet.update).not.toHaveBeenCalled()
  })

  it('rejects ending a campaign while a session is still active', async () => {
    const { service, prisma } = setup()
    prisma.dotHocNghiQuyet.findUnique.mockResolvedValue({ ma: dotId, trangThai: 'DANG_DIEN_RA', phamVi: [{ maDonVi: unit }] })
    prisma.buoiHocNghiQuyet.findMany = vi.fn().mockResolvedValue([{ ma: 'session', trangThai: 'DANG_DIEN_RA' }])
    await expect(service.chuyenDot(actor, dotId, 'DA_KET_THUC', null)).rejects.toBeInstanceOf(ConflictException)
  })

  it('rejects ending a draft campaign before checking or changing sessions', async () => {
    const { service, prisma, tx } = setup()
    await expect(service.chuyenDot(actor, dotId, 'DA_KET_THUC', null)).rejects.toMatchObject({ response: { maLoi: 'CHUYEN_TRANG_THAI_DOT_KHONG_HOP_LE' } })
    expect(prisma.buoiHocNghiQuyet.findMany).not.toHaveBeenCalled()
    expect(tx.dotHocNghiQuyet.update).not.toHaveBeenCalled()
  })
})

function sessionWithHistoricalType() {
  return {
    ma: 'session-id', ngayCapNhat:new Date('2026-01-01T00:00:00Z'), trangThai: 'NHAP', hinhThuc: 'HINH_THUC_CU',
    batDauLuc: new Date('2026-11-20T01:00:00Z'), ketThucLuc: new Date('2026-11-20T03:00:00Z'),
    maDot: dotId, yeuCauPheDuyet: false,
    phamVi: [{ maDonVi: unit }], dotHoc: { phamVi: [{ maDonVi: unit }] },
    giaTriHinhThuc: { maGiaTri: 'HINH_THUC_CU', tenHienThi: 'Hình thức cũ', trangThai: 'NGUNG_HOAT_DONG' },
    cauHinhDiemDanh: {
      choPhepTrucTuyen: true, choPhepQr: true, choPhepBieuMau: true, choPhepKhongDangNhap: true, chuKyQrGiay: 15,
      moTheoKeHoachLuc: new Date('2026-11-20T01:00:00Z'), dongTheoKeHoachLuc: new Date('2026-11-20T03:00:00Z'),
    },
  }
}
