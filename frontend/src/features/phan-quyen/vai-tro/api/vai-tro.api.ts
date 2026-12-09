import { apiClient } from '@/core/api/client'
import type { MucVaiTro } from '../../types/phan-quyen.types'

export const vaiTroApi = {
  async danhSach() {
    const { data } = await apiClient.get<MucVaiTro[]>('/vai-tro')
    return data
  },
  async tao(input: { maDinhDanh: string; ten: string; moTa?: string }) {
    const { data } = await apiClient.post<MucVaiTro>('/vai-tro', input)
    return data
  },
  async sua(id: string, input: { ten?: string; moTa?: string | null; trangThai?: string }) {
    const { data } = await apiClient.patch<MucVaiTro>(`/vai-tro/${id}`, input)
    return data
  },
  async xoa(id: string) {
    const { data } = await apiClient.delete<{ daXoa: boolean; maVaiTro: string }>(`/vai-tro/${id}`)
    return data
  },
  async capNhatQuyen(id: string, input: { themMaQuyen: string[]; boMaQuyen: string[] }) {
    const { data } = await apiClient.patch<{
      maVaiTro: string
      soQuyenThem: number
      soQuyenGo: number
    }>(`/vai-tro/${id}/quyen`, input)
    return data
  },
}
