import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { moCoSoDuLieuKiemThu } from './disposable-db'
import { PrismaClient } from '../src/infrastructure/database/generated/prisma/client'
import { BamMatKhauService } from '../src/modules/xac-thuc/bam-mat-khau'
import { TaiKhoanService } from '../src/modules/tai-khoan/tai-khoan.service'
import { DataTransferService } from '../src/modules/data-transfer/data-transfer.service'

const enabled = process.env['CHAY_KIEM_THU_POSTGRES'] === '1'
const integration = enabled ? describe : describe.skip

integration('TaiKhoanService Excel import với PostgreSQL', () => {
  let prisma: PrismaClient
  let service: TaiKhoanService
  let actorId = ''
  let createdId: string | undefined
  const testId = randomUUID()
  const login = `rollback-${testId}`

  beforeAll(async () => {
    prisma = await moCoSoDuLieuKiemThu()
    actorId = (await prisma.taiKhoanNguoiDung.create({ data: {
      tenDangNhap: randomUUID(), matKhauBam: await new BamMatKhauService().tao(randomUUID()),
      trangThai: 'DANG_HOAT_DONG', doiMatKhauLanDau: false,
    }, select: { ma: true } })).ma

    const permissions = { kiemTra: async () => undefined, kiemTraQuyenDuocPhanCong: async () => ({ coQuyen: true, toanHeThong: true, maDonVi: [] }) }
    const transactionalRollback = new Error('ROLLBACK_IMPORT_INTEGRATION_TEST')
    const prismaWithRollback = new Proxy(prisma, {
      get(target, property, receiver) {
        if (property === '$transaction') return async (callback: (tx: PrismaClient) => Promise<unknown>) => target.$transaction(async (tx) => {
          const result = await callback(tx as unknown as PrismaClient)
          const account = await tx.taiKhoanNguoiDung.findUnique({ where: { tenDangNhap: `rollback-${testId}` }, select: { ma: true, matKhauBam: true } })
          expect(account?.matKhauBam).toMatch(/^scrypt\$/)
          expect(account?.matKhauBam).not.toContain('not-a-plaintext-password')
          createdId = account?.ma
          expect(await tx.nhatKyKiemToan.count({ where: { loaiDoiTuong: 'TAI_KHOAN', maDoiTuong: account?.ma, hanhDong: 'TAI_KHOAN_TAO' } })).toBe(1)
          throw transactionalRollback
        })
        const value = Reflect.get(target, property, receiver) as unknown
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
    service = new TaiKhoanService(prismaWithRollback as never, permissions as never, new BamMatKhauService(), new DataTransferService())
  })

  afterAll(async () => { await prisma?.$disconnect() })

  it('writes account and audit inside the transaction, then verifies rollback leaves neither behind', async () => {
    const workbook = new DataTransferService().createWorkbook()
    const sheet = workbook.addWorksheet('Tài khoản')
    sheet.addRow(['Tên đăng nhập', 'Email đăng nhập', 'Mật khẩu khởi tạo', 'Trạng thái ban đầu'])
    sheet.addRow([login, '', 'not-a-plaintext-password', 'DANG_HOAT_DONG'])
    const buffer = await new DataTransferService().write(workbook)
    const preview = await service.kiemTraNhap({ maTaiKhoan: actorId, maPhien: 'integration-session' } as never, { buffer, size: buffer.length, originalname: 'accounts.xlsx' }, 'DOC_LAP')

    await expect(service.xacNhanNhap({ maTaiKhoan: actorId, maPhien: 'integration-session' } as never, preview.maPhienNhap!, null)).rejects.toThrow('ROLLBACK_IMPORT_INTEGRATION_TEST')
    expect(createdId).toBeTruthy()
    expect(await prisma.taiKhoanNguoiDung.count({ where: { tenDangNhap: login } })).toBe(0)
    expect(await prisma.nhatKyKiemToan.count({ where: { loaiDoiTuong: 'TAI_KHOAN', maDoiTuong: createdId } })).toBe(0)
  })
})
