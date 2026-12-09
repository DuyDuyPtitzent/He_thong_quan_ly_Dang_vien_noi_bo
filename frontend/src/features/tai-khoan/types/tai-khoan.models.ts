export type TrangThaiTaiKhoan = 'DANG_HOAT_DONG' | 'TAM_KHOA' | 'NGUNG_HOAT_DONG'

export type TaiKhoan = {
  maTaiKhoan: string
  tenDangNhap: string
  email: string | null
  trangThai: string
  ngayTao: string
  ngayCapNhat: string
  khoaDen: string | null
  doiMatKhauLanDau: boolean
  hoSoDangVien: { ma: string; maHoSoNoiBo: string; hoVaTen: string; trangThai: string; cccd: string | null; coQuyenXemCccd?: boolean; ngaySinh?: string | null; chiBoHienTai: string | null; maChiBoHienTai: string | null; toHienTai?: string | null } | null
  hoVaTen: string | null
  chiBoHienTai: string | null
  maChiBoHienTai: string | null
  vaiTroDangPhanCong: string[]
  phamViPhanCong: { maPhanCong: string; maVaiTro: string; maDinhDanhVaiTro: string; tenVaiTro: string; loaiPhamVi: string; maDonViGoc: string | null; tenDonViGoc: string | null; ngayHieuLucTu: string; ngayHieuLucDen: string | null; danhSachMaDonVi: string[]; donViChiDinh: string[] }[]
  soPhanCongHieuLuc: number
  dangNhapCuoiLuc: string | null
}

export type DanhSachTaiKhoan = {
  duLieu: TaiKhoan[]
  phanTrang: { trang: number; gioiHan: number; tongSo: number }
  thongKe: { tongTaiKhoan: number; dangHoatDong: number; khoaHoacVoHieuHoa: number; chuaLienKetHoSo: number }
  thongKePhanQuyen: { tongTaiKhoan: number; daPhanQuyen: number; chuaPhanQuyen: number; sapHetHan: number }
  danhMucChiBo: { ma: string; ten: string | null }[]
}

export type HoSoChuaLienKet = { ma: string; maHoSoNoiBo: string; hoVaTen: string; chiBoHienTai: string | null; maChiBoHienTai: string | null }
export type NhatKyTaiKhoan = { hanhDong: string; ketQua: string; lyDo: string | null; duLieuTruoc: unknown; duLieuSau: unknown; thoiDiem: string; maNguoiThucHien: string | null }

export type HoSoDangVien = {
  id: string
  code: string
  name: string
  cccd: string | null
  coQuyenXemCccd?: boolean
  birthDate: string | null
  chiBoHienTai: string
  maChiBo?: string | null
  group: string | null
  status: string
}

export type BanGhiNhatKyTaiKhoan = {
  at: string
  actor: string
  action: string
  change: string
  result: 'Thành công' | 'Từ chối'
}

export type PhanCongTaiKhoan = {
  vaiTro: string
  scope: string
  expiresAt: string | null
  active: boolean
}

export type BanGhiTaiKhoan = {
  id: string
  login: string
  email: string
  status: TrangThaiTaiKhoan
  createdAt: string
  updatedAt: string
  lastLogin: string | null
  lockedUntil: string | null
  canDoiMatKhau: boolean
  hoSo: HoSoDangVien | null
  cacPhanCong: PhanCongTaiKhoan[]
  cacPhienDangNhap: { device: string; location: string; lastSeen: string; current: boolean }[]
  audit: BanGhiNhatKyTaiKhoan[]
  deletable: boolean
}
