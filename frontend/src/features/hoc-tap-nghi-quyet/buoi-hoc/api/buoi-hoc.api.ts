import { apiClient } from '@/core/api/client.ts'
import type { DotHoc, KetQuaTrang, TomTatBuoiHoc } from '../../dot-hoc/types/dot-hoc.ts'

export type ChiTietBuoiHoc = TomTatBuoiHoc & {
  giaTriHinhThuc?: { maGiaTri: string; tenHienThi: string; trangThai?: string } | null
  maDot: string; maNguoiPhuTrach?: string | null; nguoiPhuTrach?: { ma: string; tenDangNhap: string } | null
  noiDung?: string | null; phamVi: Array<{ maDonVi: string }>
  dotHoc: Pick<DotHoc, 'ma'> & Partial<Pick<DotHoc, 'maDot' | 'ten' | 'ngayBatDau' | 'ngayKetThuc'>>; cauHinhDiemDanh?: Record<string, unknown> | null; yeuCauPheDuyet?: boolean
  tepDinhKem?: Array<{ ma: string; tenTepGoc: string; kichThuoc: number; kieuNoiDung: string; ngayTao: string }>
  danhSachDuKien?: { trangThai: string; phienBan: number; phienBanDaXacNhan: number }
}

export type DongDanhSachThamGia = { ma: string; maHoSo: string; maHoSoNoiBo: string; hoVaTen: string; tenChiBoSnapshot?: string | null; tenToSnapshot?: string | null; trangThai: 'TRONG_DANH_SACH' | 'DA_LOAI'; ketQua?: string; ketQuaVersion?: number | null }
export type DongDiemDanh = { maHoSo: string; maHoSoNoiBo: string; hoVaTen: string; ketQua: string | null; version: number | null }
export type MucPhanCong = { ma: string; maTaiKhoan: string; tenDangNhap?: string; hoVaTen?: string | null; nhiemVu: string; hieuLucTu: string; hieuLucDen: string | null; dangHieuLuc?: boolean }
export type CauHinhXuatDuLieu = { truong: Array<{ key: string; label: string; group: string }>; boLoc: Record<string, unknown>; phamVi: string }
export type LuaChonTaiKhoan = { maTaiKhoan: string; tenDangNhap: string; hoVaTen: string | null; maHoSoNoiBo: string | null; chiBoHienTai?: string | null }
export type TrangDanhSachThamGia = { duLieu: DongDanhSachThamGia[]; phanTrang: { trang: number; gioiHan: number; tongSo: number; tongTrang: number }; danhSachDuKien: { trangThai: string; phienBan: number; phienBanDaXacNhan: number } }

export type SoLieuDiemDanh = { tongSo: number; dangMo: number; choDuyet: number; duKien: number; coMat: number; daDiemDanh: number }
export type YeuCauBuoi = { ma: string; hoVaTenDoiChieu: string; tenDonViDoiChieu: string; trangThai: string; guiLuc: string; maHoSo?: string | null }
export const buoiHocApi = {
  yeuCau: (id: string, params: Record<string,unknown>) => apiClient.get<KetQuaTrang<YeuCauBuoi>>('/buoi/'+id+'/yeu-cau', {params}).then(r=>r.data),
  xuLyYeuCau: (id: string, action: string, data: Record<string,unknown>) => apiClient.post('/yeu-cau/'+id+'/'+action,data).then(r=>r.data),
  all: (params: Record<string, unknown>) => apiClient.get<Omit<KetQuaTrang<TomTatBuoiHoc>, 'tongHop'> & {tongHop?: SoLieuDiemDanh}>('/buoi', { params }).then(r => r.data),
  cacDotHoc: (params: Record<string, unknown>) => apiClient.get<KetQuaTrang<DotHoc>>('/dot', { params }).then(r => r.data),
  timTaiKhoan: (tuKhoa: string) => apiClient.get<{ duLieu: LuaChonTaiKhoan[] }>('/tai-khoan', { params: { tuKhoa, trang: 1, gioiHan: 20, trangThai: 'DANG_HOAT_DONG' } }).then(r => r.data.duLieu),
  cacBuoiHoc: (id: string, params: Record<string, unknown>) => apiClient.get<KetQuaTrang<TomTatBuoiHoc>>(`/dot/${id}/buoi`, { params }).then(r => r.data),
  detail: (id: string) => apiClient.get<ChiTietBuoiHoc>(`/buoi/${id}`).then(r => r.data),
  create: (dotId: string, data: Record<string, unknown>) => apiClient.post(`/dot/${dotId}/buoi`, data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => apiClient.patch(`/buoi/${id}`, data).then(r => r.data),
  changeStatus: (id: string, trangThai: string) => apiClient.post(`/buoi/${id}/trang-thai`, { trangThai }).then(r => r.data),
  danhSachThamGia: (id: string, params: Record<string, unknown>) => apiClient.get<TrangDanhSachThamGia>(`/buoi/${id}/danh-sach`, { params }).then(r => r.data),
  khoiTaoDanhSach: (id: string) => apiClient.post(`/buoi/${id}/danh-sach/khoi-tao`).then(r => r.data),
  loaiKhoiDanhSach: (id: string, maHoSo: string) => apiClient.delete(`/buoi/${id}/danh-sach/${maHoSo}`).then(r => r.data),
  khoiPhucDanhSach: (id: string, maHoSo: string) => apiClient.post(`/buoi/${id}/danh-sach/${maHoSo}/khoi-phuc`).then(r => r.data),
  xacNhanDanhSach: (id: string, version: number) => apiClient.post(`/buoi/${id}/danh-sach/xac-nhan-du-kien`, { phienBanDanhSach: version }).then(r => r.data),
  boSungDanhSach: (id: string, maHoSo: string) => apiClient.post(`/buoi/${id}/danh-sach`, { maHoSo }).then(r => r.data),
  lichSuDanhSach: (id: string, params: Record<string, unknown>) => apiClient.get<KetQuaTrang<Record<string, unknown>>>(`/buoi/${id}/danh-sach/lich-su`, { params }).then(r => r.data),
  cacPhanCong: (id: string) => apiClient.get<MucPhanCong[]>(`/buoi/${id}/phan-cong`).then(r => r.data),
  taoPhanCong: (id: string, data: Record<string, unknown>) => apiClient.post(`/buoi/${id}/phan-cong`, data).then(r => r.data),
  capNhatPhanCong: (id: string, maPhanCong: string, data: Record<string, unknown>) => apiClient.patch(`/buoi/${id}/phan-cong/${maPhanCong}`, data).then(r => r.data),
  thuHoiPhanCong: (id: string, maPhanCong: string) => apiClient.delete(`/buoi/${id}/phan-cong/${maPhanCong}`).then(r => r.data),
  results: (id: string, params: Record<string, unknown>) => apiClient.get<KetQuaTrang<DongDiemDanh>>(`/buoi/${id}/ket-qua`, { params }).then(r => r.data),
  setResult: (id: string, maHoSo: string, data: Record<string, unknown>) => apiClient.put(`/buoi/${id}/ket-qua/${maHoSo}`, data).then(r => r.data),
  setResultsBatch: (id: string, ketQua: Array<Record<string, unknown>>) => apiClient.post(`/buoi/${id}/ket-qua/lo`, { ketQua }).then(r => r.data),
  adjustResult: (id: string, maHoSo: string, data: Record<string, unknown>) => apiClient.post(`/buoi/${id}/ket-qua/${maHoSo}/dieu-chinh-sau-chot`, data).then(r => r.data),
  moCuaSo: (id: string) => apiClient.post(`/buoi/${id}/cua-so/mo`).then(r => r.data),
  dongCuaSo: (id: string) => apiClient.post(`/buoi/${id}/cua-so/dong`).then(r => r.data),
  cuaSoDiemDanh: (id: string) => apiClient.get(`/buoi/${id}/cua-so`).then(r => r.data),
  qr: (id: string) => apiClient.get(`/buoi/${id}/qr`, { headers: { 'Cache-Control': 'no-store' } }).then(r => r.data),
  formLink: (id: string, thoiHanGio: number) => apiClient.post(`/buoi/${id}/bieu-mau/lien-ket`, { thoiHanGio }, { headers: { 'Cache-Control': 'no-store' } }).then(r => r.data),
  finalizationCheck: (id: string) => apiClient.get(`/buoi/${id}/chot/kiem-tra`).then(r => r.data),
  finalize: (id: string, data: Record<string, unknown>) => apiClient.post(`/buoi/${id}/chot`, data).then(r => r.data),
  finalization: (id: string) => apiClient.get(`/buoi/${id}/chot`).then(r => r.data),
  lichSuDiemDanh: (id: string, params: Record<string, unknown>) => apiClient.get<KetQuaTrang<Record<string, unknown>>>(`/buoi/${id}/ket-qua/lich-su`, { params }).then(r => r.data),
  statistics: (id: string) => apiClient.get(`/thong-ke/buoi/${id}`).then(r => r.data as {tongThuocDien:number;coMat:number;vangCoPhep:number;vangKhongPhep:number;chuaDiemDanh:number;tyLeThamGia:number|null;trangThaiDuLieu:string}),
  upload: (id: string, file: File) => { const form = new FormData(); form.append('tep', file); return apiClient.post(`/buoi/${id}/tep`, form).then(r => r.data) },
  download: (id: string) => apiClient.get<Blob>(`/tep/${id}`, { responseType: 'blob' }).then(r => r.data),
  deleteTepDinhKem: (id: string) => apiClient.delete(`/tep/${id}`).then(r => r.data),
  exportConfig: () => apiClient.get<CauHinhXuatDuLieu>('/xuat/cau-hinh').then(r => r.data),
  export: (data: Record<string, unknown>) => apiClient.post('/xuat', data, { responseType: 'blob' }).then(r => r.data as Blob),
  publicAccess: (token:string) => apiClient.post('/cong-khai/cua-so/truy-cap',{token}).then(r=>r.data as {tenBuoi:string;tenDot:string;hetHanLuc:string;choPhepGuiBieuMau:boolean;danhSachChiBo:Array<{ma:string;ten:string}>}),
  publicSubmit: (data:{token:string;hoVaTen:string;maChiBo:string;namSinh:number;cccd?:string},idempotencyKey:string) => apiClient.post('/cong-khai/yeu-cau',data,{headers:{'Idempotency-Key':idempotencyKey}}).then(r=>r.data as {trangThai:string;thongBao:string}),
}
