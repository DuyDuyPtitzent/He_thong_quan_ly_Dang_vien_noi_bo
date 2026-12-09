import { apiClient } from '@/core/api/client'
import type { MucQuyen } from '../../types/phan-quyen.types'

export const danhMucQuyenApi = {
  async danhSach() {
    const { data } = await apiClient.get<MucQuyen[]>('/quyen')
    return data
  },
}
