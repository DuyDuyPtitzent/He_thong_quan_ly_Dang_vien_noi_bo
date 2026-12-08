export type TrangThaiDotHoc = 'NHAP' | 'SAP_DIEN_RA' | 'DANG_DIEN_RA' | 'DA_KET_THUC' | 'DA_HUY'
export type DotHoc = {
  ma: string; maDot: string; ten: string; moTa: string | null; maNamHoc: string
  maDonViToChuc: string; maNguoiPhuTrach: string | null; ngayBatDau: string; ngayKetThuc: string
  trangThai: TrangThaiDotHoc; ngayTao: string; ngayCapNhat: string
  namHoc?: { ma: string; maNamHoc: string; tenNamHoc: string }
  donViToChuc?: { tenDonVi?: Array<{ ten: string }> }
  nguoiPhuTrach?: { ma: string; tenDangNhap: string }
  phamVi: Array<{ maDonVi: string; donVi?: { tenDonVi?: string | null } }>
  tepDinhKem?: TepDinhKem[]
}
export type DuLieuDotHoc = {
  ten: string; moTa?: string; maNamHoc: string; maDonViToChuc: string; maNguoiPhuTrach?: string | null
  phamViDonVi: string[]; ngayBatDau: string; ngayKetThuc: string
}
export type YDinhTaoDotHoc = 'LUU_BAN_NHAP' | 'XAC_NHAN_TAO'
export type TepDinhKem = { ma: string; tenTepGoc: string; kieuNoiDung: string; kichThuoc: number; ngayTao: string }
export type TomTatBuoiHoc = { ma: string; maDot: string; maBuoi: string; ten: string; hinhThuc: string; batDauLuc: string; ketThucLuc: string; trangThai: 'NHAP' | 'DA_LEN_LICH' | 'DANG_DIEN_RA' | 'DA_KET_THUC' | 'DA_HUY' | string; diaDiem?: string | null; phamVi?: Array<{maDonVi:string}>; dotHoc?: { ma: string; maDot?: string; ten?: string; maNamHoc?: string; namHoc?: { tenNamHoc: string } } }
export type KetQuaTrang<T> = { duLieu: T[]; phanTrang: { trang: number; gioiHan: number; tongSo: number } }
export type NutDonVi = { maDonVi: string; loaiDonVi: string; trangThai: string; tenDonVi: string | null; donViCon: NutDonVi[] }
export type NamHoc = { ma: string; maNamHoc: string; tenNamHoc: string; trangThai: string }
