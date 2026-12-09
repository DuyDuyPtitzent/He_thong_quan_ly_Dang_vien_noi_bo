import { apiClient } from '@/core/api/client.ts'
import axios from 'axios'
import type { TepDinhKem, DotHoc, YDinhTaoDotHoc, DuLieuDotHoc, KetQuaTrang, NamHoc, TomTatBuoiHoc, NutDonVi } from '../types/dot-hoc.ts'

export const dotHocApi = {
  async list(params: Record<string, unknown>) { return (await apiClient.get<KetQuaTrang<DotHoc>>('/dot', { params })).data },
  async detail(id: string) { return (await apiClient.get<DotHoc>(`/dot/${id}`)).data },
  async create(input: DuLieuDotHoc, yDinh: YDinhTaoDotHoc) { return (await apiClient.post<DotHoc>('/dot', { ...input, yDinh })).data },
  async activate(id: string) { return (await apiClient.post<DotHoc>(`/dot/${id}/kich-hoat`)).data },
  async update(id: string, input: DuLieuDotHoc) { return (await apiClient.patch<DotHoc>(`/dot/${id}`, input)).data },
  async end(id: string) { return (await apiClient.post<DotHoc>(`/dot/${id}/ket-thuc`)).data },
  async cancel(id: string) { return (await apiClient.post<DotHoc>(`/dot/${id}/huy`)).data },
  async cacBuoiHoc(id: string, params: { trang?: number; gioiHan?: number; trangThai?: string } = {}) { return (await apiClient.get<KetQuaTrang<TomTatBuoiHoc>>(`/dot/${id}/buoi`, { params: { trang: 1, gioiHan: 10, sapXep: 'batDauLuc', thuTu: 'asc', ...params } })).data },
  async statistics(id: string) { return (await apiClient.get<DotHocStatistics>(`/thong-ke/dot/${id}`)).data },
  async danhMucHinhThucBuoi() { const { data } = await apiClient.get<DanhMucNghiepVu>('/cau-hinh/danh-muc/HINH_THUC_BUOI_HOC_NGHI_QUYET'); if (data.trangThai === 'NGUNG_HOAT_DONG') throw new Error('Danh mục hình thức đang tạm ngừng hoạt động.'); return data },
  async cacNamHoc(trang = 1) { return (await apiClient.get<KetQuaTrang<NamHoc>>('/nam-hoc', { params: { trang, gioiHan: 100 } })).data },
  async units() { return (await apiClient.get<NutDonVi[]>('/to-chuc/cay')).data },
  async upload(id: string, file: File) { const data = new FormData(); data.append('tep', file); return (await apiClient.post<TepDinhKem>(`/dot/${id}/tep`, data, { headers: { 'Content-Type': 'multipart/form-data' } })).data },
  async download(id: string) {
    try { return (await apiClient.get<Blob>(`/tep/${id}`, { responseType: 'blob' })).data }
    catch (error) {
      if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
        try { const body = JSON.parse(await error.response.data.text()) as { thongBao?: string }; if (body.thongBao) throw new Error(body.thongBao) } catch (parseError) { if (parseError instanceof Error && parseError.message !== 'Unexpected end of JSON input') throw parseError }
      }
      throw error
    }
  },
  async removeTepDinhKem(id: string) { return (await apiClient.delete(`/tep/${id}`)).data },
}

export type DotHocStatistics = { tongSoBuoi: number; soDangVienDuyNhat: number; tongLuot: number; coMat: number; vangCoPhep: number; vangKhongPhep: number; chuaDiemDanh: number; tyLeThamGia: number | null; trangThaiDuLieu: string }
export type DanhMucNghiepVu = { trangThai?: 'DANG_HOAT_DONG' | 'NGUNG_HOAT_DONG'; giaTri: Array<{ maGiaTri: string; tenHienThi: string; trangThai: 'DANG_HOAT_DONG' | 'NGUNG_HOAT_DONG' }> }
