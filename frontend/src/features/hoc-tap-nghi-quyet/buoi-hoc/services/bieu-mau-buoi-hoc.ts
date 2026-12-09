import type { MucPhanCong } from '../api/buoi-hoc.api.ts'

export const nhiemVuPhuTrachDiemDanh = 'QUAN_LY_DIEM_DANH'

export function toLocalDateTime(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function toIsoDateTime(value: string) {
  const result = new Date(value).toISOString()
  if (toLocalDateTime(result) !== value) throw new Error('Ngày giờ không hợp lệ trong múi giờ hiện tại.')
  return result
}

export function kiemTraLichBuoiHopLe(start: string, end: string) {
  const from = new Date(start).getTime()
  const to = new Date(end).getTime()
  const localValid=(value:string)=>!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || toLocalDateTime(value)===value
  return Number.isFinite(from) && Number.isFinite(to) && from < to && localValid(start) && localValid(end)
}

export function kiemTraCuaSoDiemDanhDuKien(batDauBuoi: string, ketThucBuoi: string, opensAt: string, closesAt: string) {
  const batDauBuoiMs = new Date(batDauBuoi).getTime()
  const ketThucBuoiMs = new Date(ketThucBuoi).getTime()
  const open = new Date(opensAt).getTime()
  const close = new Date(closesAt).getTime()
  return Number.isFinite(batDauBuoiMs) && Number.isFinite(ketThucBuoiMs) && Number.isFinite(open) && Number.isFinite(close)
    && batDauBuoiMs < ketThucBuoiMs && batDauBuoiMs <= open && open < close && close <= ketThucBuoiMs
}

export function kiemTraBuoiTrongDot(start: string, end: string, parentStart?: string, parentEnd?: string) {
  return Boolean(parentStart && parentEnd && kiemTraLichBuoiHopLe(start,end)
    && new Date(start).getTime() >= new Date(parentStart).getTime()
    && new Date(end).getTime() <= new Date(parentEnd).getTime())
}
/** Picker has minute precision: bounds round inward, while saved values are never shifted. */
export function gioiHanPhut(value: string | undefined, side: 'min'|'max') {
  if(!value) return undefined
  const instant=new Date(value).getTime()
  if(!Number.isFinite(instant)) return undefined
  return toLocalDateTime(new Date((side==='min'?Math.ceil(instant/60000):Math.floor(instant/60000))*60000).toISOString())
}

type ApiPhanCong = Pick<typeof import('../api/buoi-hoc.api.ts').buoiHocApi, 'taoPhanCong' | 'thuHoiPhanCong'>
export type LoiDongBoPhanCong = { maTaiKhoan: string; thaoTac: 'them' | 'thu_hoi'; error: unknown }
export type KetQuaDongBoPhanCong = { daThayDoi: number; thatBai: LoiDongBoPhanCong[] }

/** Reconcile only the active attendance-management duty. Revocation preserves audit history in the backend. */
export async function dongBoPhanCongPhuTrach(
  maBuoiHoc: string,
  current: MucPhanCong[],
  cacMaTaiKhoanCanCo: string[],
  api: ApiPhanCong,
): Promise<KetQuaDongBoPhanCong> {
  const desired = new Set(cacMaTaiKhoanCanCo)
  const active = current.filter(row => row.nhiemVu === nhiemVuPhuTrachDiemDanh && row.dangHieuLuc)
  const currentIds = new Set(active.map(row => row.maTaiKhoan))
  const toRevoke = active.filter(row => !desired.has(row.maTaiKhoan))
  const toCreate = [...desired].filter(id => !currentIds.has(id))
  const result: KetQuaDongBoPhanCong = { daThayDoi: 0, thatBai: [] }

  for (const row of toRevoke) {
    try {
      await api.thuHoiPhanCong(maBuoiHoc, row.ma)
      result.daThayDoi += 1
    } catch (error) {
      result.thatBai.push({ maTaiKhoan: row.maTaiKhoan, thaoTac: 'thu_hoi', error })
    }
  }
  for (const maTaiKhoan of toCreate) {
    try {
      await api.taoPhanCong(maBuoiHoc, { maTaiKhoan, nhiemVu: nhiemVuPhuTrachDiemDanh })
      result.daThayDoi += 1
    } catch (error) {
      result.thatBai.push({ maTaiKhoan, thaoTac: 'them', error })
    }
  }
  return result
}
