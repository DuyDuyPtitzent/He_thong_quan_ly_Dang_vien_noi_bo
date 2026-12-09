import { BadRequestException } from '@nestjs/common'
import { describe, expect, it, vi } from 'vitest'
import { HocTapNghiQuyetService } from '../src/modules/hoc-tap-nghi-quyet/dot-hoc/dot-hoc.service'

const actor = { maTaiKhoan: '00000000-0000-4000-8000-000000000001', maPhien: '00000000-0000-4000-8000-000000000002' } as never

function setup() {
  const findMany = vi.fn().mockResolvedValue([])
  const count = vi.fn().mockResolvedValue(0)
  const prisma = {
    dotHocNghiQuyet: { findMany, count, groupBy: vi.fn().mockResolvedValue([]) },
    buoiHocNghiQuyet: { count: vi.fn().mockResolvedValue(0) },
    $transaction: vi.fn(async (queries: Promise<unknown>[]) => Promise.all(queries)),
  }
  const authorization = { layDonViTrongPhamVi: vi.fn().mockResolvedValue({ coQuyen: true, toanHeThong: true, maDonVi: [] }) }
  const service = new HocTapNghiQuyetService(prisma as never, authorization as never, {} as never)
  return { service, findMany, count }
}

describe('Resolution learning campaign list pagination', () => {
  it('normalizes URL query strings before passing pagination to Prisma', async () => {
    const { service, findMany } = setup()
    const result = await service.danhSachDot(actor, { trang: '2', gioiHan: '20', sapXep: 'ngayTao', thuTu: 'desc' } as never)
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 20 }))
    expect(result.phanTrang).toEqual({ trang: 2, gioiHan: 20, tongSo: 0 })
  })

  it.each([
    { trang: '0', gioiHan: '20' },
    { trang: '1', gioiHan: '101' },
    { trang: 'khong-phai-so', gioiHan: '20' },
    { trang: '1', gioiHan: 'khong-phai-so' },
  ])('rejects invalid pagination without querying Prisma: %j', async (query) => {
    const { service, findMany } = setup()
    await expect(service.danhSachDot(actor, query as never)).rejects.toBeInstanceOf(BadRequestException)
    expect(findMany).not.toHaveBeenCalled()
  })
})

describe('Resolution learning global session list scope', () => {
  it('uses BUOI_XEM scope without requiring DOT_XEM and returns only intersecting scope units', async () => {
    const allowedUnit = '00000000-0000-4000-8000-000000000011'
    const hiddenUnit = '00000000-0000-4000-8000-000000000013'
    const findMany = vi.fn().mockResolvedValue([{ ma: 'session', phamVi: [{ maDonVi: allowedUnit }, { maDonVi: hiddenUnit }], dotHoc: { ma: 'campaign-id', ten: 'Hidden campaign', phamVi: [{ maDonVi: hiddenUnit }] } }])
    const count = vi.fn().mockResolvedValue(1)
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{tongHop:{tongSo:1,dangMo:0,choDuyet:0,duKien:0,coMat:0,daDiemDanh:0},cacBuoi:[]}]), buoiHocNghiQuyet: { findMany, count }, $transaction: vi.fn(async (queries: Promise<unknown>[]) => Promise.all(queries)) }
    const authorization = { layDonViTrongPhamVi: vi.fn(async (_account: string, permission: string) => permission === 'HOC_TAP_NGHI_QUYET_BUOI_XEM' ? { coQuyen: true, toanHeThong: false, maDonVi: [allowedUnit] } : { coQuyen: false, toanHeThong: false, maDonVi: [] }) }
    const service = new HocTapNghiQuyetService(prisma as never, authorization as never, {} as never)

    const result = await service.danhSachTatCaBuoi(actor, { trang: 1, gioiHan: 20 } as never)

    expect(authorization.layDonViTrongPhamVi).toHaveBeenCalledWith(actor.maTaiKhoan, 'HOC_TAP_NGHI_QUYET_BUOI_XEM', actor.maPhien)
    expect(authorization.layDonViTrongPhamVi).toHaveBeenCalledWith(actor.maTaiKhoan, 'HOC_TAP_NGHI_QUYET_DOT_XEM', actor.maPhien)
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { phamVi: { some: { maDonVi: { in: [allowedUnit] } } } }, skip: 0, take: 20 }))
    expect(result.duLieu[0].phamVi).toEqual([{ maDonVi: allowedUnit }])
    expect(result.duLieu[0].dotHoc).toEqual({ ma: 'campaign-id' })
  })

  it('rejects BUOI_XEM absence without querying session records', async () => {
    const findMany = vi.fn()
    const count = vi.fn()
    const prisma = { buoiHocNghiQuyet: { findMany, count }, $transaction: vi.fn() }
    const authorization = { layDonViTrongPhamVi: vi.fn().mockResolvedValue({ coQuyen: false, toanHeThong: false, maDonVi: [] }) }
    const service = new HocTapNghiQuyetService(prisma as never, authorization as never, {} as never)
    await expect(service.danhSachTatCaBuoi(actor, { trang: 1, gioiHan: 20 } as never)).rejects.toMatchObject({ status: 403 })
    expect(findMany).not.toHaveBeenCalled()
    expect(count).not.toHaveBeenCalled()
  })
})

describe('Resolution learning session detail scope', () => {
  it('allows BUOI_XEM without DOT_XEM and hides parent campaign metadata outside that permission', async () => {
    const visibleUnit = '00000000-0000-4000-8000-000000000021'
    const hiddenUnit = '00000000-0000-4000-8000-000000000022'
    const prisma = {
      buoiHocNghiQuyet: { findUnique: vi.fn().mockResolvedValue({
        ma: 'session', maDot: 'campaign-id', ten: 'Buổi trong scope', phienBanDanhSach: 0, phienBanDanhSachDaXacNhan: null,
        phamVi: [{ maDonVi: visibleUnit }, { maDonVi: hiddenUnit }],
        dotHoc: { ma: 'campaign-id', maDot: 'DOT-1', ten: 'Tên đợt bí mật', phamVi: [{ maDonVi: hiddenUnit }] },
      }) },
      tepDinhKemHocTap: { findMany: vi.fn().mockResolvedValue([]) },
    }
    const authorization = { layDonViTrongPhamVi: vi.fn(async (_account: string, permission: string) => {
      if (permission === 'HOC_TAP_NGHI_QUYET_BUOI_XEM') return { coQuyen: true, toanHeThong: false, maDonVi: [visibleUnit] }
      return { coQuyen: false, toanHeThong: false, maDonVi: [] }
    }) }
    const service = new HocTapNghiQuyetService(prisma as never, authorization as never, {} as never)

    const result = await service.chiTietBuoi(actor, 'session')

    expect(result.phamVi).toEqual([{ maDonVi: visibleUnit }])
    expect(result.dotHoc).toEqual({ ma: 'campaign-id' })
    expect(result.dotHoc).not.toHaveProperty('ten')
  })
})
