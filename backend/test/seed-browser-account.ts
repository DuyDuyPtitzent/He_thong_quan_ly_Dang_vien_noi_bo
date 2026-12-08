import { randomUUID } from 'node:crypto'
import { BamMatKhauService } from '../src/modules/xac-thuc/bam-mat-khau'
import { moCoSoDuLieuKiemThu } from './disposable-db'

async function taoTaiKhoan() {
  const prisma = await moCoSoDuLieuKiemThu()
  try {
    const tenDangNhap = process.env.E2E_LOGIN
    const secret = process.env.E2E_PASSWORD
    if (!secret || !tenDangNhap) throw new Error('Thiếu tài khoản E2E của lượt chạy.')
    const matKhauBam = await new BamMatKhauService().tao(secret)
    await prisma.$transaction(async tx => {
      const actor = await tx.taiKhoanNguoiDung.create({ data: { tenDangNhap, matKhauBam, trangThai: 'DANG_HOAT_DONG', doiMatKhauLanDau: false } })
      const quyen = await tx.quyen.upsert({ where: { maDinhDanh: 'NAM_HOC_XEM' }, update: {}, create: { maDinhDanh: 'NAM_HOC_XEM', ten: 'Xem năm học' } })
      const role = await tx.vaiTro.create({ data: { maDinhDanh: randomUUID(), ten: 'Đọc năm học', trangThai: 'DANG_HOAT_DONG', quyen: { create: { maQuyen: quyen.ma } } } })
      await tx.phanCongVaiTro.create({ data: { maTaiKhoan: actor.ma, maVaiTro: role.ma, loaiPhamVi: 'TOAN_HE_THONG', ngayHieuLucTu: new Date() } })
    })
  } finally { await prisma.$disconnect() }
}
taoTaiKhoan().catch(error => { console.error(error); process.exitCode = 1 })
