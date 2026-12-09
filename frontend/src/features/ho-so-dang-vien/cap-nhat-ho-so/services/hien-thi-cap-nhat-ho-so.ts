import type { DotCapNhatHoSo,YeuCauCapNhatHoSo } from '../types/cap-nhat-ho-so.types';
export type FieldChoice = readonly [string, string]
export const fieldGroups: { label: string; fields: FieldChoice[] }[] = [
  { label: 'Thông tin Đảng viên', fields: [['hoVaTen', 'Họ và tên'], ['khoaDangVien', 'Khóa Đảng viên']] },
  { label: 'Thông tin cá nhân', fields: [['thongTinCaNhan.ngaySinh', 'Ngày sinh'], ['thongTinCaNhan.gioiTinh', 'Giới tính'], ['thongTinCaNhan.soCccd', 'Số căn cước công dân'], ['thongTinCaNhan.ngayCapCccd', 'Ngày cấp căn cước công dân'], ['thongTinCaNhan.noiCapCccd', 'Nơi cấp căn cước công dân'], ['thongTinCaNhan.quocTich', 'Quốc tịch'], ['thongTinCaNhan.danToc', 'Dân tộc'], ['thongTinCaNhan.tonGiao', 'Tôn giáo'], ['thongTinCaNhan.soDienThoai', 'Số điện thoại'], ['thongTinCaNhan.soDienThoaiBoNguoiNuoiDuong', 'Số điện thoại bố/người nuôi dưỡng'], ['thongTinCaNhan.soDienThoaiMeNguoiNuoiDuong', 'Số điện thoại mẹ/người nuôi dưỡng'], ['thongTinCaNhan.emailLienHe', 'Thư điện tử']] },
  { label: 'Địa chỉ', fields: [['diaChi.NOI_SINH', 'Nơi sinh, cấp giấy khai sinh'], ['diaChi.QUE_QUAN', 'Quê quán'], ['diaChi.THUONG_TRU', 'Địa chỉ thường trú'], ['diaChi.NOI_O_HIEN_NAY', 'Nơi ở hiện nay']] },
  { label: 'Ảnh đại diện', fields: [['anhDaiDien', 'Ảnh đại diện']] },
]
export const allFields = fieldGroups.flatMap((group) => group.fields)
export const fieldLabels = Object.fromEntries(allFields)
export type FilterState = 'ALL' | 'BAN_NHAP' | 'DANG_MO' | 'CHUA_BAT_DAU' | 'DA_KET_THUC'
export const statusText: Record<FilterState, string> = { ALL: 'Tất cả', BAN_NHAP: 'Bản nháp', DANG_MO: 'Đang mở', CHUA_BAT_DAU: 'Sắp diễn ra', DA_KET_THUC: 'Đã kết thúc' }
export const statusVariant: Record<Exclude<FilterState, 'ALL'>, 'neutral' | 'info' | 'warning' | 'success'> = { BAN_NHAP: 'neutral', DANG_MO: 'info', CHUA_BAT_DAU: 'warning', DA_KET_THUC: 'success' }
export const pageSizes = [10, 20, 50]
export const requestPageSizes = [10, 25, 50]
export const dateTime = (value: string) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value))
export const stateOf = (item: DotCapNhatHoSo, now = Date.now()): Exclude<FilterState, 'ALL'> => {
  if (item.trangThai) return item.trangThai
  if (item.trangThaiQuanLy === 'BAN_NHAP') return 'BAN_NHAP'
  if (item.trangThaiQuanLy === 'KET_THUC_SOM') return 'DA_KET_THUC'
  if (new Date(item.ngayBatDau).getTime() > now) return 'CHUA_BAT_DAU'
  if (new Date(item.ngayKetThuc).getTime() < now) return 'DA_KET_THUC'
  return 'DANG_MO'
}
export const toDateTimeLocal = (value?: string | null) => {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
export const requestStatus: Record<string, string> = { CHO_DUYET: 'Chờ phê duyệt', DA_DUYET: 'Đã phê duyệt', DA_TU_CHOI: 'Đã từ chối', DA_HUY: 'Đã hủy' }
export type RequestFilter = 'ALL' | YeuCauCapNhatHoSo['trangThai']
export const requestStatusVariant: Record<YeuCauCapNhatHoSo['trangThai'], 'warning' | 'success' | 'danger' | 'inactive'> = { CHO_DUYET: 'warning', DA_DUYET: 'success', DA_TU_CHOI: 'danger', DA_HUY: 'inactive' }
export const requestFilterText: Record<RequestFilter, string> = { ALL: 'Tất cả trạng thái', CHO_DUYET: 'Chờ xử lý', DA_DUYET: 'Đã phê duyệt', DA_TU_CHOI: 'Đã từ chối', DA_HUY: 'Đã hủy' }
export const formatRequestValue = (value: unknown) => {
  if (value == null || value === '') return 'Chưa cập nhật'
  if (typeof value === 'object') return Object.values(value).filter((item) => typeof item === 'string' && item).join(', ') || 'Chưa cập nhật'
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return dateTime(value)
  return String(value)
}
export type DieuHuongBoLocDuyet = { dotHoc: string; status: RequestFilter; revision: number } | null