import { apiClient } from '@/core/api/client'
import type {
  LuaChonTaiKhoan,
  DuLieuTaoPhanCong,
  MucPhanCong,
  DuLieuSuaPhanCong,
  NutDonVi,
} from '../../types/phan-quyen.types'

export const phanCongApi = {
  async timTaiKhoan(tuKhoa: string) {
    const { data } = await apiClient.get<{ duLieu: LuaChonTaiKhoan[] }>('/tai-khoan', {
      params: { tuKhoa, gioiHan: 30 },
    })
    return data.duLieu
  },
  async cayDonVi() {
    const { data } = await apiClient.get<NutDonVi[]>('/to-chuc/cay')
    return data
  },
  async danhSach(maTaiKhoan: string) {
    const { data } = await apiClient.get<MucPhanCong[]>('/phan-cong-vai-tro', {
      params: { maTaiKhoan },
    })
    return data
  },
  async lichSu(maTaiKhoan: string) {
    const { data } = await apiClient.get<
      Array<{
        maDoiTuong: string | null
        hanhDong: string
        ketQua: string
        lyDo: string | null
        duLieuTruoc: unknown
        duLieuSau: unknown
        thoiDiem: string
        tenNguoiThucHien: string
      }>
    >('/phan-cong-vai-tro/lich-su', { params: { maTaiKhoan } })
    return data
  },
  async tao(input: DuLieuTaoPhanCong) {
    const { data } = await apiClient.post<{
      maPhanCong: string
      ngayHieuLucTu: string
      ngayHieuLucDen: string | null
    }>('/phan-cong-vai-tro', input)
    return data
  },
  async sua(id: string, input: DuLieuSuaPhanCong) {
    const { data } = await apiClient.patch<{
      maPhanCong: string
      loaiPhamVi: string
      ngayHieuLucDen: string | null
    }>(`/phan-cong-vai-tro/${id}`, input)
    return data
  },
  async thuHoi(id: string, lyDo: string) {
    const { data } = await apiClient.post<{
      daThuHoi: true
      maPhanCong: string
      thuHoiLuc: string
    }>(`/phan-cong-vai-tro/${id}/thu-hoi`, { lyDo })
    return data
  },
}
