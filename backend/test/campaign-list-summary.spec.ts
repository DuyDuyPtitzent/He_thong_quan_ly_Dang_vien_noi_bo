import { describe, it, expect, vi } from 'vitest'
import { HocTapNghiQuyetService } from '../src/modules/hoc-tap-nghi-quyet/dot-hoc/dot-hoc.service'

describe('Tong hop danh sach dot theo Scope', () => {
  for (const toanHeThong of [false, true]) it(`ke thua Scope hien hanh, toanHeThong=${toanHeThong}`, async () => {
    const row = { ma: 'dot', phamVi: [{ maDonVi: 'allowed' }, { maDonVi: 'hidden' }] }
    const prisma = { $transaction: vi.fn().mockResolvedValue([[row], 1]), $queryRaw: vi.fn().mockResolvedValue([{ maDot: 'dot', soBuoi: 2, hoanThanh: 1, coMat: 3, duKien: 4 }]), dotHocNghiQuyet: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn().mockResolvedValue([{ trangThai: 'NHAP', _count: 1 }]) }, buoiHocNghiQuyet: { count: vi.fn().mockResolvedValue(2) } }
    const quyen = { layDonViTrongPhamVi: vi.fn().mockResolvedValue({ coQuyen: true, toanHeThong, maDonVi: ['allowed'] }) }
    const service = new HocTapNghiQuyetService(prisma as never, quyen as never, {} as never)
    const result = await service.danhSachDot({ maTaiKhoan: 'account', maPhien: 'session' } as never, { trang: 1, gioiHan: 10 } as never)
    expect(quyen.layDonViTrongPhamVi).toHaveBeenCalledWith('account', 'HOC_TAP_NGHI_QUYET_DOT_XEM', 'session')
    expect(result.duLieu[0].tongHop).toMatchObject({ soBuoi: 2, hoanThanh: 1, coMat: 3, duKien: 4 })
    expect(result.duLieu[0].phamVi).toHaveLength(toanHeThong ? 2 : 1)
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1)
    expect(result.tongHop.soBuoi).toBe(2)
  })
  it('tu choi don vi to chuc ngoai Scope truoc truy van', async () => {
    const prisma = { $transaction: vi.fn() }
    const quyen = { layDonViTrongPhamVi: vi.fn().mockResolvedValue({ coQuyen: true, toanHeThong: false, maDonVi: ['allowed'] }) }
    const service = new HocTapNghiQuyetService(prisma as never, quyen as never, {} as never)
    await expect(service.danhSachDot({} as never, { maDonViToChuc: 'hidden' } as never)).rejects.toThrow()
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
