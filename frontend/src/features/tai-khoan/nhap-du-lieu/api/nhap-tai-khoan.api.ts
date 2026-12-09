import { apiClient } from '@/core/api/client'
import type { CheDoNhapTaiKhoan, XemTruocNhapTaiKhoan, KetQuaNhapTaiKhoan, LoiNhapTaiKhoan } from '../types/nhap-tai-khoan.types'
export const nhapTaiKhoanApi = {
  async importTemplate(mode: CheDoNhapTaiKhoan) { return (await apiClient.get<Blob>('/tai-khoan/nhap-xuat/mau', { params: { loaiNhap: mode }, responseType: 'blob' })).data },
  async validateImport(file: File, mode: CheDoNhapTaiKhoan) { const form = new FormData(); form.append('tep', file); form.append('loaiNhap', mode); return (await apiClient.post<XemTruocNhapTaiKhoan>('/tai-khoan/nhap-xuat/kiem-tra', form, { headers: { 'Content-Type': undefined } })).data },
  async confirmImport(maPhienNhap: string) { return (await apiClient.post<KetQuaNhapTaiKhoan>('/tai-khoan/nhap-xuat/xac-nhan', { maPhienNhap })).data },
  async importErrorReport(loi: LoiNhapTaiKhoan[]) { return (await apiClient.post<Blob>('/tai-khoan/nhap-xuat/bao-cao-loi', { loi }, { responseType: 'blob' })).data },
}
