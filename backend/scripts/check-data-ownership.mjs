import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const moduleRoot = path.resolve(process.env.DATA_OWNERSHIP_CHECK_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/modules'))
const ownerByModel = new Map(Object.entries({
  taiKhoanNguoiDung: 'tai-khoan', phienDangNhap: 'xac-thuc', donViToChuc: 'to-chuc', lichSuTenDonVi: 'to-chuc', lichSuQuanHeDonVi: 'to-chuc',
  hoSoDangVien: 'ho-so-dang-vien', thongTinCaNhanDangVien: 'ho-so-dang-vien', diaChiDangVien: 'ho-so-dang-vien', thongTinSinhVien: 'ho-so-dang-vien',
  quaTrinhDangVien: 'ho-so-dang-vien', lichSuDonViDangVien: 'ho-so-dang-vien', chuyenSinhHoatNgoai: 'ho-so-dang-vien', thongTinDaoTaoDang: 'ho-so-dang-vien',
  taiLieuHoSoDangVien: 'ho-so-dang-vien', danhMucChucVu: 'ho-so-dang-vien', nhiemKy: 'ho-so-dang-vien', phanCongChucVu: 'ho-so-dang-vien',
  namHoc: 'nam-hoc', nhomDanhMucNghiepVu: 'cau-hinh-he-thong', giaTriDanhMucNghiepVu: 'cau-hinh-he-thong',
  vaiTro: 'phan-quyen', quyen: 'phan-quyen', vaiTroQuyen: 'phan-quyen', phanCongVaiTro: 'phan-quyen', phamViDonVi: 'phan-quyen',
  nhatKyKiemToan: 'append-only-audit', dotCapNhatHoSo: 'ho-so-dang-vien', yeuCauCapNhatHoSo: 'ho-so-dang-vien',
  dotHocNghiQuyet: 'hoc-tap-nghi-quyet', phamViDotHocNghiQuyet: 'hoc-tap-nghi-quyet', buoiHocNghiQuyet: 'hoc-tap-nghi-quyet',
  phamViBuoiHocNghiQuyet: 'hoc-tap-nghi-quyet', danhSachThamGiaBuoiHoc: 'hoc-tap-nghi-quyet', phanCongNhiemVuBuoiHoc: 'hoc-tap-nghi-quyet',
  cuaSoDiemDanhTrucTuyen: 'hoc-tap-nghi-quyet', cauHinhDiemDanhBuoiHoc: 'hoc-tap-nghi-quyet', yeuCauDiemDanh: 'hoc-tap-nghi-quyet',
  ketQuaDiemDanh: 'hoc-tap-nghi-quyet', chotDanhSachDiemDanh: 'hoc-tap-nghi-quyet', chiTietChotDanhSachDiemDanh: 'hoc-tap-nghi-quyet',
  lichSuDanhSachThamGia: 'hoc-tap-nghi-quyet', lichSuDiemDanh: 'hoc-tap-nghi-quyet', boDemCongKhaiDiemDanh: 'hoc-tap-nghi-quyet', tepDinhKemHocTap: 'hoc-tap-nghi-quyet',
}))

const allowedCrossWrites = new Map([
  ['ho-so-dang-vien:taiKhoanNguoiDung', 'Import hồ sơ có tùy chọn tạo liên kết tài khoản trong cùng giao dịch.'],
  ['ho-so-dang-vien:phanCongVaiTro', 'Vô hiệu hóa hồ sơ phải thu hồi Assignment liên quan trong cùng giao dịch.'],
  ['ho-so-dang-vien:phienDangNhap', 'Vô hiệu hóa hồ sơ phải thu hồi phiên đăng nhập liên quan trong cùng giao dịch.'],
  ['tai-khoan:hoSoDangVien', 'Liên kết/hủy liên kết hồ sơ là thao tác do quản lý tài khoản điều phối.'],
  ['tai-khoan:phienDangNhap', 'Đổi trạng thái/mật khẩu tài khoản phải thu hồi phiên trong cùng giao dịch.'],
])
const writeMethods = new Set(['create', 'createMany', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany'])
const files = []

function collect(directory) {
  if (!fs.existsSync(directory)) return
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) collect(absolute)
    else if (entry.name.endsWith('.ts')) files.push(absolute)
  }
}

collect(moduleRoot)
const violations = []
const observedExceptions = new Set()
for (const file of files) {
  const relative = path.relative(moduleRoot, file).split(path.sep).join('/')
  const moduleName = relative.split('/')[0]
  const source = fs.readFileSync(file, 'utf8')
  const accessPattern = /\b(?:this\.)?(?:prisma|tx|transactionClient)\.(\w+)\.(\w+)\s*\(/g
  for (const match of source.matchAll(accessPattern)) {
    const [, model, operation] = match
    if (!writeMethods.has(operation)) continue
    const owner = ownerByModel.get(model)
    if (!owner) {
      violations.push(`${relative}: unmapped Prisma write model '${model}'`)
      continue
    }
    if (owner === 'append-only-audit') {
      if (operation !== 'create' && operation !== 'createMany') violations.push(`${relative}: audit data is append-only; '${operation}' is not allowed`)
      continue
    }
    if (owner === moduleName) continue
    const exceptionKey = `${moduleName}:${model}`
    if (allowedCrossWrites.has(exceptionKey)) observedExceptions.add(exceptionKey)
    else violations.push(`${relative}: ${operation} on '${model}' belongs to '${owner}'`)
  }
}

if (violations.length) {
  console.error(`Prisma data ownership check failed (${violations.length}):`)
  for (const violation of violations) console.error(`- ${violation}`)
  process.exitCode = 1
} else {
  console.log(`Prisma data ownership check passed (${files.length} source files; ${observedExceptions.size} approved cross-module write exception(s) observed).`)
}
