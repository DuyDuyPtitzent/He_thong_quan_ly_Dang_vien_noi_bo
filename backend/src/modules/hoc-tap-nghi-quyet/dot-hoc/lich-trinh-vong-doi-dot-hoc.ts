import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { Prisma } from '../../../infrastructure/database/generated/prisma/client'
import { DichVuPrisma } from '../../../infrastructure/database/prisma.service'

/** Advances only campaigns explicitly activated by a person. Drafts are intentionally excluded. */
@Injectable()
export class CampaignLifecycleScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CampaignLifecycleScheduler.name)
  private timer: ReturnType<typeof setInterval> | undefined
  private running = false

  constructor(@Inject(DichVuPrisma) private readonly prisma: DichVuPrisma) {}

  onModuleInit() {
    if (typeof this.prisma.$transaction !== 'function') return
    void this.advance().catch(error => this.logger.error('Không thể đồng bộ trạng thái đợt học lúc khởi động.', error))
    this.timer = setInterval(() => {
      void this.advance().catch(error => this.logger.error('Không thể đồng bộ trạng thái đợt học.', error))
    }, 30_000)
    this.timer.unref?.()
  }

  onModuleDestroy() { if (this.timer) clearInterval(this.timer) }

  async advance(now = new Date()) {
    if (this.running) return 0
    this.running = true
    try {
      return await this.prisma.$transaction(async tx => {
        const due = await tx.$queryRaw<Array<{ ma: string; trangThai: string; ngayBatDau: Date; ngayKetThuc: Date }>>`
          SELECT ma_dot AS "ma", trang_thai AS "trangThai", ngay_bat_dau AS "ngayBatDau", ngay_ket_thuc AS "ngayKetThuc"
          FROM dot_hoc_nghi_quyet
          WHERE trang_thai IN ('SAP_DIEN_RA', 'DANG_DIEN_RA')
            AND ((trang_thai = 'SAP_DIEN_RA' AND ngay_bat_dau <= ${now}) OR ngay_ket_thuc <= ${now})
          ORDER BY ma_dot
          FOR UPDATE SKIP LOCKED
        `
        let transitioned = 0
        for (const row of due) {
          const next = row.ngayKetThuc.getTime() <= now.getTime() ? 'DA_KET_THUC' : 'DANG_DIEN_RA'
          if (next === row.trangThai) continue
          const updated = await tx.dotHocNghiQuyet.update({ where: { ma: row.ma }, data: { trangThai: next } })
          await tx.nhatKyKiemToan.create({ data: {
            maNguoiThucHien: null,
            hanhDong: 'HOC_TAP_DOT_TU_DONG_CHUYEN_TRANG_THAI',
            loaiDoiTuong: 'DOT_HOC_NGHI_QUYET',
            maDoiTuong: row.ma,
            ketQua: 'THANH_CONG',
            duLieuTruoc: { trangThai: row.trangThai } as Prisma.InputJsonValue,
            duLieuSau: { trangThai: updated.trangThai, thoiDiemHeThong: now.toISOString() } as Prisma.InputJsonValue,
            maTuongQuan: randomUUID(),
          } })
          transitioned++
        }
        return transitioned
      })
    } finally { this.running = false }
  }
}
