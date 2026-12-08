import { describe, expect, it, vi } from 'vitest'
import { CampaignLifecycleScheduler } from '../src/modules/hoc-tap-nghi-quyet/dot-hoc/lich-trinh-vong-doi-dot-hoc'

describe('CampaignLifecycleScheduler', () => {
  it('advances due activated campaigns atomically and records the system actor', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([
        { ma: 'future-start', trangThai: 'SAP_DIEN_RA', ngayBatDau: new Date('2026-11-25T00:00:00Z'), ngayKetThuc: new Date('2026-11-27T00:00:00Z') },
        { ma: 'past-end', trangThai: 'DANG_DIEN_RA', ngayBatDau: new Date('2026-11-20T00:00:00Z'), ngayKetThuc: new Date('2026-11-25T00:00:00Z') },
      ]),
      dotHocNghiQuyet: { update: vi.fn(async ({ data }: { data: { trangThai: string } }) => ({ trangThai: data.trangThai })) },
      nhatKyKiemToan: { create: vi.fn().mockResolvedValue({}) },
    }
    const prisma = { $transaction: vi.fn(async (callback: (client: unknown) => Promise<number>) => callback(tx)) }
    const scheduler = new CampaignLifecycleScheduler(prisma as never)
    expect(await scheduler.advance(new Date('2026-11-26T00:00:00Z'))).toBe(2)
    expect(tx.dotHocNghiQuyet.update.mock.calls.map(([arg]) => arg.data.trangThai)).toEqual(['DANG_DIEN_RA', 'DA_KET_THUC'])
    expect(tx.nhatKyKiemToan.create).toHaveBeenCalledTimes(2)
    expect(tx.nhatKyKiemToan.create.mock.calls[0][0].data.maNguoiThucHien).toBeNull()
  })

  it('does not select drafts or already terminal campaigns', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([]), dotHocNghiQuyet: { update: vi.fn() }, nhatKyKiemToan: { create: vi.fn() } }
    const scheduler = new CampaignLifecycleScheduler({ $transaction: (callback: (client: unknown) => Promise<number>) => callback(tx) } as never)
    expect(await scheduler.advance(new Date('2026-11-26T00:00:00Z'))).toBe(0)
    expect(String(tx.$queryRaw.mock.calls[0][0])).toContain("'SAP_DIEN_RA', 'DANG_DIEN_RA'")
  })
})
