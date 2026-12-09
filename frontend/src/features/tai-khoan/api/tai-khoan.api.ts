import { apiClient } from '@/core/api/client'
import type { DanhSachTaiKhoan, HoSoChuaLienKet, NhatKyTaiKhoan, TaiKhoan } from '../types/tai-khoan.models'
export type { DanhSachTaiKhoan, HoSoChuaLienKet, NhatKyTaiKhoan, TaiKhoan } from '../types/tai-khoan.models'
export const taiKhoanApi = {
  async list(params: Record<string, string | number>) { const { data } = await apiClient.get<DanhSachTaiKhoan>('/tai-khoan', { params }); return data },
  async create(input: { tenDangNhap: string; email?: string; matKhauBanDau: string; maHoSo?: string; trangThai?: string }) { const { data } = await apiClient.post('/tai-khoan', input); return data },
  async update(id: string, input: { tenDangNhap?: string; email?: string | null; trangThai?: string; matKhauMoi?: string; yeuCauDoiMatKhau?: boolean }) { const { data } = await apiClient.patch(`/tai-khoan/${id}`, input); return data },
  async status(id: string, trangThai: string, lyDo?: string) { const { data } = await apiClient.patch(`/tai-khoan/${id}/trang-thai`, { trangThai, lyDo }); return data },
  async remove(id: string) { const { data } = await apiClient.delete(`/tai-khoan/${id}`); return data },
  async detail(id: string) { const { data } = await apiClient.get<{ maTaiKhoan: string; tenDangNhap: string; email: string | null; trangThai: string; dangNhapCuoiLuc: string | null; doiMatKhauLanDau: boolean; ngayTao: string; ngayCapNhat: string; khoaDen: string | null; daLienKetHoSo: boolean; hoSoDangVien: TaiKhoan['hoSoDangVien']; phienDangNhap: { ngayTao: string; hetHanLuc: string; diaChiIp: string | null }[] }>(`/tai-khoan/${id}`); return data },
  async history(id: string) { const { data } = await apiClient.get<NhatKyTaiKhoan[]>(`/tai-khoan/${id}/lich-su`); return data },
  async timHoSo(keyword: string) { const { data } = await apiClient.get<HoSoChuaLienKet[]>('/tai-khoan/ho-so-chua-lien-ket', { params: { tuKhoa: keyword } }); return data },
  async lienKetHoSo(id: string, maHoSo: string | null) { const { data } = await apiClient.patch(`/tai-khoan/${id}/lien-ket-ho-so`, { maHoSo }); return data },
}
