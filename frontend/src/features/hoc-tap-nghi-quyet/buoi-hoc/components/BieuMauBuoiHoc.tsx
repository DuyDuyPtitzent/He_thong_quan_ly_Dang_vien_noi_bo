import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, CalendarDays, Check, ChevronsUpDown, Settings2, UsersRound, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/core/auth/auth-context.ts'
import { StandardSheet } from '@/shared/components/StandardSheet.tsx'
import { Badge } from '@/shared/components/ui/badge.tsx'
import { Button } from '@/shared/components/ui/button.tsx'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/components/ui/command.tsx'
import { Input } from '@/shared/components/ui/input.tsx'
import { Label } from '@/shared/components/ui/label.tsx'
import { Textarea } from '@/shared/components/ui/textarea.tsx'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select.tsx'
import { Switch } from '@/shared/components/ui/switch.tsx'
import { DateTimeRangePicker } from '@/shared/components/date-time'
import { OrganizationUnitMultiPicker, type OrganizationUnitChoice } from '@/shared/components/OrganizationUnitPicker.tsx'
import { buoiHocApi, type LuaChonTaiKhoan, type ChiTietBuoiHoc } from '../api/buoi-hoc.api.ts'
import type { DanhMucNghiepVu } from '../../dot-hoc/api/dot-hoc.api.ts'
import type { DotHoc } from '../../dot-hoc/types/dot-hoc.ts'
import { gioiHanPhut, kiemTraBuoiTrongDot, kiemTraCuaSoDiemDanhDuKien, nhiemVuPhuTrachDiemDanh, toIsoDateTime, toLocalDateTime } from '../services/bieu-mau-buoi-hoc.ts'

type Values = {
  ten: string
  hinhThuc: string
  noiDung: string
  diaDiem: string
  batDauLuc: string
  ketThucLuc: string
  moTheoKeHoachLuc: string
  dongTheoKeHoachLuc: string
  phamViDonVi: string[]
  cacMaTaiKhoanPhuTrach: string[]
  choPhepTrucTuyen: boolean
  choPhepQr: boolean
  choPhepBieuMau: boolean
  choPhepKhongDangNhap: boolean
  chuKyQrGiay: number
  yeuCauPheDuyet: boolean
}

export type BieuMauBuoiHocSubmission = Record<string, unknown> & { cacMaTaiKhoanPhuTrach: string[] }

const initial = (buoiHoc?: ChiTietBuoiHoc, dotHoc?: DotHoc): Values => ({
  ten: buoiHoc?.ten ?? '',
  hinhThuc: buoiHoc?.hinhThuc ?? '',
  noiDung: buoiHoc?.noiDung ?? '',
  diaDiem: buoiHoc?.diaDiem ?? '',
  batDauLuc: toLocalDateTime(buoiHoc?.batDauLuc),
  ketThucLuc: toLocalDateTime(buoiHoc?.ketThucLuc),
  moTheoKeHoachLuc: toLocalDateTime(String(buoiHoc?.cauHinhDiemDanh?.moTheoKeHoachLuc ?? buoiHoc?.batDauLuc ?? '')),
  dongTheoKeHoachLuc: toLocalDateTime(String(buoiHoc?.cauHinhDiemDanh?.dongTheoKeHoachLuc ?? buoiHoc?.ketThucLuc ?? '')),
  phamViDonVi: buoiHoc?.phamVi.map(item => item.maDonVi) ?? dotHoc?.phamVi.map(item => item.maDonVi) ?? [],
  cacMaTaiKhoanPhuTrach: buoiHoc?.maNguoiPhuTrach ? [buoiHoc.maNguoiPhuTrach] : [],
  choPhepTrucTuyen: Boolean(buoiHoc?.cauHinhDiemDanh?.choPhepTrucTuyen ?? true),
  choPhepQr: Boolean(buoiHoc?.cauHinhDiemDanh?.choPhepQr ?? true),
  choPhepBieuMau: Boolean(buoiHoc?.cauHinhDiemDanh?.choPhepBieuMau ?? true),
  choPhepKhongDangNhap: Boolean(buoiHoc?.cauHinhDiemDanh?.choPhepKhongDangNhap ?? true),
  chuKyQrGiay: Number(buoiHoc?.cauHinhDiemDanh?.chuKyQrGiay ?? 15),
  yeuCauPheDuyet: Boolean(buoiHoc?.yeuCauPheDuyet ?? false),
})

type BieuMauBuoiHocProps = {
  open: boolean
  onOpenChange: (value: boolean) => void
  buoiHoc?: ChiTietBuoiHoc
  dotHoc?: DotHoc
  onLoadMoreDotHoc?: () => void
  loadingDotHoc?: boolean
  cacDotHoc?: DotHoc[]
  maDotHoc?: string
  onDotHocIdChange?: (id: string) => void
  units?: OrganizationUnitChoice[]
  catalog: DanhMucNghiepVu['giaTri']
  catalogLoading?: boolean
  catalogError?: boolean
  onRetryCatalog?: () => void
  saving: boolean
  onSubmit: (value: BieuMauBuoiHocSubmission) => void
}

export function BieuMauBuoiHoc({
  open, onOpenChange, buoiHoc, dotHoc, cacDotHoc, onLoadMoreDotHoc, loadingDotHoc, maDotHoc, onDotHocIdChange, units = [], catalog,
  catalogLoading = false, catalogError = false, onRetryCatalog, saving, onSubmit,
}: BieuMauBuoiHocProps) {
  const cacLuaChonDotHoc = cacDotHoc ?? (dotHoc ? [dotHoc] : [])
  const selectedDotHocId = maDotHoc ?? dotHoc?.ma ?? buoiHoc?.maDot ?? ''
  const selectedDotHoc = cacLuaChonDotHoc.find(item => item.ma === selectedDotHocId) ?? dotHoc
  const [form, setForm] = useState<Values>(() => initial(buoiHoc, selectedDotHoc))
  const daDoiLichBuoi = useRef(false)
  const daDoiLichDiemDanh = useRef(false)
  const [thongBaoThoiGian, datThongBaoThoiGian] = useState('')
  const dotTruoc = useRef(selectedDotHocId)
  const phienKhoiTao = useRef<{open:boolean;ma?:string}>({open:false})
  const [tuKhoaTaiKhoan, datTuKhoaTaiKhoan] = useState('')
  const [responsiblePickerOpen, setResponsiblePickerOpen] = useState(false)
  const [responsibleTouched, setResponsibleTouched] = useState(false)
  const [nhanTaiKhoan, datNhanTaiKhoan] = useState<Record<string, string>>({})
  const { taiKhoan } = useAuth()
  const cacQuyen = taiKhoan?.quyenDangHoatDong ?? []
  const coTheTimTaiKhoan = cacQuyen.includes('TAI_KHOAN_XEM')
  const coTheQuanLyPhanCong = cacQuyen.includes('HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY')
  const truyVanPhanCong = useQuery({
    queryKey: ['resolution-learning', 'session-assignments', taiKhoan?.maPhanCongVaiTroDangHoatDong, buoiHoc?.ma],
    queryFn: () => buoiHocApi.cacPhanCong(buoiHoc!.ma),
    enabled: open && Boolean(buoiHoc?.ma) && coTheQuanLyPhanCong,
  })
  const cacLuaChonTaiKhoan = useQuery({
    queryKey: ['resolution-learning', 'bieu-mau-buoi-hoc-account-picker', taiKhoan?.maPhanCongVaiTroDangHoatDong, tuKhoaTaiKhoan],
    queryFn: () => buoiHocApi.timTaiKhoan(tuKhoaTaiKhoan.trim()),
    enabled: open && coTheTimTaiKhoan && tuKhoaTaiKhoan.trim().length >= 2,
  })
  const activeCatalog = useMemo(() => catalog.filter(item => item.trangThai === 'DANG_HOAT_DONG'), [catalog])

  useEffect(() => {
    const previous=phienKhoiTao.current
    phienKhoiTao.current={open,ma:buoiHoc?.ma}
    if (!open || (previous.open && previous.ma===buoiHoc?.ma)) return
    setForm(initial(buoiHoc, selectedDotHoc))
    daDoiLichBuoi.current=false
    daDoiLichDiemDanh.current=false
    dotTruoc.current=selectedDotHocId
    datThongBaoThoiGian('')
    datTuKhoaTaiKhoan('')
    setResponsibleTouched(false)
    datNhanTaiKhoan(buoiHoc?.maNguoiPhuTrach ? { [buoiHoc.maNguoiPhuTrach]: buoiHoc.nguoiPhuTrach?.tenDangNhap ?? 'Người phụ trách hiện tại' } : {})
  }, [buoiHoc, selectedDotHoc, selectedDotHocId, open])

  useEffect(() => {
    if (!open || !buoiHoc?.ma || responsibleTouched || !truyVanPhanCong.data) return
    const active = truyVanPhanCong.data.filter(row => row.nhiemVu === nhiemVuPhuTrachDiemDanh && row.dangHieuLuc)
    const ids = [...new Set([...(buoiHoc.maNguoiPhuTrach ? [buoiHoc.maNguoiPhuTrach] : []), ...active.map(row => row.maTaiKhoan)])]
    setForm(current => ({ ...current, cacMaTaiKhoanPhuTrach: ids }))
    datNhanTaiKhoan(current => ({
      ...current,
      ...Object.fromEntries(active.map(row => [row.maTaiKhoan, row.hoVaTen ?? row.tenDangNhap ?? 'Cán bộ phụ trách'])),
    }))
  }, [open, buoiHoc?.ma, buoiHoc?.maNguoiPhuTrach, responsibleTouched, truyVanPhanCong.data])

  useEffect(() => {
    if (!cacLuaChonTaiKhoan.data) return
    datNhanTaiKhoan(current => ({
      ...current,
      ...Object.fromEntries(cacLuaChonTaiKhoan.data.map(taiKhoan => [taiKhoan.maTaiKhoan, taiKhoan.hoVaTen ?? taiKhoan.tenDangNhap])),
    }))
  }, [cacLuaChonTaiKhoan.data])

  const dotCha = selectedDotHoc ?? buoiHoc?.dotHoc
  const minBuoi = gioiHanPhut(dotCha?.ngayBatDau,'min')
  const maxBuoi = gioiHanPhut(dotCha?.ngayKetThuc,'max')
  const coGioiHanDot = Boolean(minBuoi && maxBuoi)
  useEffect(()=>{
    if(!open || dotTruoc.current===selectedDotHocId) return
    dotTruoc.current=selectedDotHocId
    setForm(current=>{
      const next={...current,phamViDonVi:selectedDotHoc?.phamVi.map(item=>item.maDonVi)??[]}
      if(!kiemTraBuoiTrongDot(current.batDauLuc,current.ketThucLuc,dotCha?.ngayBatDau,dotCha?.ngayKetThuc)) {
        if(current.batDauLuc||current.ketThucLuc) datThongBaoThoiGian('Thời gian đã chọn không còn hợp lệ. Vui lòng chọn lại.')
        return {...next,batDauLuc:'',ketThucLuc:'',moTheoKeHoachLuc:'',dongTheoKeHoachLuc:''}
      }
      return next
    })
  },[selectedDotHocId,selectedDotHoc,dotCha?.ngayBatDau,dotCha?.ngayKetThuc,open])
  const doiLichBuoi=(range?:{from?:string;to?:string})=>{
    daDoiLichBuoi.current=true
    const start=range?.from??'',end=range?.to??''
    setForm(current=>{
      if(!kiemTraCuaSoDiemDanhDuKien(start,end,current.moTheoKeHoachLuc,current.dongTheoKeHoachLuc)) {
        daDoiLichDiemDanh.current=true
        if(current.moTheoKeHoachLuc||current.dongTheoKeHoachLuc)datThongBaoThoiGian('Lịch điểm danh không còn phù hợp. Vui lòng chọn lại.')
        return {...current,batDauLuc:start,ketThucLuc:end,moTheoKeHoachLuc:'',dongTheoKeHoachLuc:''}
      }
      return {...current,batDauLuc:start,ketThucLuc:end}
    })
  }
  const edit = (patch: Partial<Values>) => setForm(current => ({ ...current, ...patch }))
  const scopes = selectedDotHoc?.phamVi.map(item => item.maDonVi) ?? form.phamViDonVi
  const scopedUnitOptions = units.filter(unit => scopes.includes(unit.value))
  const batDauThuc = buoiHoc && !daDoiLichBuoi.current ? buoiHoc.batDauLuc : form.batDauLuc
  const ketThucThuc = buoiHoc && !daDoiLichBuoi.current ? buoiHoc.ketThucLuc : form.ketThucLuc
  const moThuc = buoiHoc && !daDoiLichDiemDanh.current ? String(buoiHoc.cauHinhDiemDanh?.moTheoKeHoachLuc??'') : form.moTheoKeHoachLuc
  const dongThuc = buoiHoc && !daDoiLichDiemDanh.current ? String(buoiHoc.cauHinhDiemDanh?.dongTheoKeHoachLuc??'') : form.dongTheoKeHoachLuc
  const khoangBuoiHocHopLe = kiemTraBuoiTrongDot(batDauThuc, ketThucThuc,dotCha?.ngayBatDau,dotCha?.ngayKetThuc)
  const khoangDiemDanhHopLe = kiemTraCuaSoDiemDanhDuKien(batDauThuc, ketThucThuc, moThuc, dongThuc)
  const valid = Boolean(
    selectedDotHocId && form.ten.trim() && form.hinhThuc && form.phamViDonVi.length
    && khoangBuoiHocHopLe && khoangDiemDanhHopLe && activeCatalog.some(item => item.maGiaTri === form.hinhThuc),
  )
  const selectedIds = form.cacMaTaiKhoanPhuTrach
  const canSelectMultiple = coTheQuanLyPhanCong
  const submit = () => {
    const { cacMaTaiKhoanPhuTrach, ...values } = form
    onSubmit({
      ...values,
      cacMaTaiKhoanPhuTrach,
      ten: form.ten.trim(),
      noiDung: form.noiDung.trim() || undefined,
      diaDiem: form.diaDiem.trim() || undefined,
      batDauLuc: buoiHoc && !daDoiLichBuoi.current ? buoiHoc.batDauLuc : toIsoDateTime(form.batDauLuc),
      ketThucLuc: buoiHoc && !daDoiLichBuoi.current ? buoiHoc.ketThucLuc : toIsoDateTime(form.ketThucLuc),
      moTheoKeHoachLuc: buoiHoc && !daDoiLichDiemDanh.current ? moThuc : toIsoDateTime(form.moTheoKeHoachLuc),
      dongTheoKeHoachLuc: buoiHoc && !daDoiLichDiemDanh.current ? dongThuc : toIsoDateTime(form.dongTheoKeHoachLuc),
      ...(buoiHoc ? {} : { phamViDonVi: form.phamViDonVi }),
      maNguoiPhuTrach: cacMaTaiKhoanPhuTrach[0] ?? null,
    })
  }

  const toggleResponsible = (taiKhoan: LuaChonTaiKhoan) => {
    setResponsibleTouched(true)
    datNhanTaiKhoan(current => ({ ...current, [taiKhoan.maTaiKhoan]: taiKhoan.hoVaTen ?? taiKhoan.tenDangNhap }))
    setForm(current => {
      const selected = new Set(current.cacMaTaiKhoanPhuTrach)
      if (selected.has(taiKhoan.maTaiKhoan)) selected.delete(taiKhoan.maTaiKhoan)
      else if (canSelectMultiple || selected.size === 0) selected.add(taiKhoan.maTaiKhoan)
      else return current
      return { ...current, cacMaTaiKhoanPhuTrach: [...selected] }
    })
  }

  const validationMessage = !selectedDotHocId ? 'Chọn đợt học.'
    : !coGioiHanDot ? 'Không tải được thời gian đợt học.'
    : !form.ten.trim() ? 'Nhập tên buổi học.'
      : !form.hinhThuc || !activeCatalog.some(item => item.maGiaTri === form.hinhThuc) ? 'Chọn hình thức đang hoạt động trong danh mục.'
        : !form.phamViDonVi.length ? 'Chọn ít nhất một đơn vị áp dụng.'
          : !khoangBuoiHocHopLe ? 'Thời gian buổi học phải nằm trong thời gian đợt học và bắt đầu trước khi kết thúc.'
            : !khoangDiemDanhHopLe ? 'Lịch điểm danh phải nằm trong thời gian buổi học và thời điểm mở phải trước thời điểm đóng.' : ''

  return <StandardSheet
    open={open}
    onOpenChange={onOpenChange}
    title={buoiHoc ? 'Chỉnh sửa buổi học' : 'Tạo buổi học'}
    description={buoiHoc ? 'Cập nhật thông tin buổi học đang chọn.' : 'Thêm buổi học mới cho đợt đã chọn.'}
    size="wide"
    footer={<><Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Hủy</Button><Button onClick={submit} disabled={!valid || saving}>{saving ? 'Đang lưu…' : buoiHoc ? 'Lưu thay đổi' : 'Tạo buổi học'}</Button></>}
  >
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="space-y-3 rounded-xl border bg-card p-4 sm:col-span-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><BookOpen className="size-4 text-primary" aria-hidden="true" />Thông tin buổi học đang chọn</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2"><Label>Đợt học <span className="text-destructive">*</span></Label><Select searchable loading={loadingDotHoc} onLoadMore={onLoadMoreDotHoc} value={selectedDotHocId} onValueChange={onDotHocIdChange} disabled={Boolean(buoiHoc) || !cacDotHoc}><SelectTrigger aria-label="Đợt học"><SelectValue placeholder="Chọn đợt học" /></SelectTrigger><SelectContent position="popper" className="z-[60]">{cacLuaChonDotHoc.map(item => <SelectItem key={item.ma} value={item.ma}>{item.ten} · {item.namHoc?.tenNamHoc ?? 'Năm học chưa xác định'}</SelectItem>)}{buoiHoc && selectedDotHocId && !cacLuaChonDotHoc.some(item => item.ma === selectedDotHocId) && <SelectItem value={selectedDotHocId}>{buoiHoc.dotHoc?.ten ?? 'Đợt học hiện tại'}</SelectItem>}</SelectContent></Select>{!buoiHoc && cacLuaChonDotHoc.length === 0 && <p className="text-xs text-destructive">Không có đợt học trong phạm vi hiện tại để tạo buổi.</p>}</div>
          <div className="space-y-2"><Label htmlFor="session-name">Tên buổi học <span className="text-destructive">*</span></Label><Input id="session-name" maxLength={200} value={form.ten} onChange={event => edit({ ten: event.target.value })} placeholder="Nhập tên buổi học" /></div>
          <div className="space-y-2"><Label htmlFor="session-type">Hình thức <span className="text-destructive">*</span></Label><Select value={form.hinhThuc} onValueChange={hinhThuc => edit({ hinhThuc })} disabled={catalogLoading || catalogError || activeCatalog.length === 0}><SelectTrigger id="session-type" aria-label="Hình thức"><SelectValue placeholder={catalogLoading ? 'Đang tải danh mục…' : 'Chọn hình thức tổ chức'} /></SelectTrigger><SelectContent position="popper" className="z-[60]">{activeCatalog.map(item => <SelectItem key={item.maGiaTri} value={item.maGiaTri}>{item.tenHienThi}</SelectItem>)}{buoiHoc?.hinhThuc && !activeCatalog.some(item => item.maGiaTri === buoiHoc.hinhThuc) && <SelectItem value={buoiHoc.hinhThuc} disabled>{buoiHoc.giaTriHinhThuc?.tenHienThi ?? buoiHoc.hinhThuc} (Không còn hoạt động)</SelectItem>}</SelectContent></Select>{catalogError ? <div className="flex items-center gap-2 text-xs text-destructive"><span>Không tải được danh mục hình thức.</span>{onRetryCatalog && <Button type="button" variant="ghost" size="sm" onClick={onRetryCatalog}>Thử lại</Button>}</div> : !catalogLoading && activeCatalog.length === 0 ? <p className="text-xs text-muted-foreground">Danh mục hiện không có hình thức đang hoạt động.</p> : null}</div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="session-place">Địa điểm</Label><Input id="session-place" maxLength={500} value={form.diaDiem} onChange={event => edit({ diaDiem: event.target.value })} placeholder="Nhập địa điểm tổ chức (nếu có)" /></div>
          <div className="space-y-2 sm:col-span-2"><div className="flex items-center justify-between"><Label htmlFor="session-content">Nội dung</Label><span className="text-xs text-muted-foreground">{form.noiDung.length}/2000</span></div><Textarea id="session-content" maxLength={2000} value={form.noiDung} onChange={event => edit({ noiDung: event.target.value })} placeholder="Nhập nội dung buổi học (nếu có)" rows={3} /></div>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" />Thời gian buổi học</h3>
        {!selectedDotHocId && <p className="text-sm text-muted-foreground">Vui lòng chọn đợt học trước.</p>}{thongBaoThoiGian && <p role="status" className="text-sm text-warning">{thongBaoThoiGian}</p>}
        <div className="space-y-2"><Label htmlFor="session-time-range">Bắt đầu và kết thúc <span className="text-destructive">*</span></Label><DateTimeRangePicker id="session-time-range" aria-label="Thời gian buổi học" value={{ from: form.batDauLuc || undefined, to: form.ketThucLuc || undefined }} onChange={doiLichBuoi} disabled={!coGioiHanDot} minDateTime={minBuoi} maxDateTime={maxBuoi} placeholder="Chọn ngày, giờ bắt đầu và kết thúc" clearable={false} className="w-full" /></div>
        {form.batDauLuc && form.ketThucLuc && !khoangBuoiHocHopLe && <p role="alert" className="text-xs text-destructive">Thời gian buổi học phải nằm trong thời gian đợt học và bắt đầu trước khi kết thúc.</p>}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" />Lịch điểm danh (theo kế hoạch)</h3>
        <div className="space-y-2"><Label htmlFor="planned-attendance-range">Mở và đóng điểm danh <span className="text-destructive">*</span></Label><DateTimeRangePicker id="planned-attendance-range" aria-label="Lịch điểm danh theo kế hoạch" value={{ from: form.moTheoKeHoachLuc || undefined, to: form.dongTheoKeHoachLuc || undefined }} onChange={range => { daDoiLichDiemDanh.current=true; edit({ moTheoKeHoachLuc: range?.from ?? '', dongTheoKeHoachLuc: range?.to ?? '' }) }} disabled={!coGioiHanDot || !khoangBuoiHocHopLe} minDateTime={gioiHanPhut(batDauThuc,'min')} maxDateTime={gioiHanPhut(ketThucThuc,'max')} placeholder="Chọn ngày, giờ mở và đóng" clearable={false} className="w-full" /></div>
        <p className="text-xs text-muted-foreground">Lịch kế hoạch phải nằm trong thời gian buổi học. Lịch này không tự mở hoặc đóng điểm danh thực tế.</p>
        {form.moTheoKeHoachLuc && form.dongTheoKeHoachLuc && !khoangDiemDanhHopLe && <p role="alert" className="text-xs text-destructive">Điểm danh phải mở trước khi đóng và cả hai thời điểm nằm trong thời gian buổi học.</p>}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" aria-hidden="true" />Phạm vi áp dụng</h3>
        <p className="text-xs text-muted-foreground">Phạm vi buổi học phải là tập con phạm vi đợt học.</p>
        {scopedUnitOptions.length > 0 ? <OrganizationUnitMultiPicker label="Đơn vị áp dụng" options={scopedUnitOptions} value={form.phamViDonVi} onValueChange={phamViDonVi => edit({ phamViDonVi })} /> : <div className="rounded-md bg-muted/50 p-3 text-sm"><p>Phạm vi kế thừa từ đợt đã chọn.</p><p className="mt-1 text-muted-foreground">{scopes.length} đơn vị trong phạm vi hiện hành</p></div>}
        <p className="text-xs text-muted-foreground">Đã chọn {form.phamViDonVi.length} đơn vị</p>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" aria-hidden="true" />Phụ trách buổi học</h3>
        {coTheTimTaiKhoan ? <div className="space-y-2">
          <Label>Người phụ trách</Label>
          <Popover open={responsiblePickerOpen} onOpenChange={setResponsiblePickerOpen}>
            <PopoverTrigger asChild><Button type="button" variant="outline" role="combobox" aria-label="Người phụ trách" aria-expanded={responsiblePickerOpen} className="w-full justify-between text-left font-normal"><span className="truncate">{selectedIds.length ? `Đã chọn ${selectedIds.length} cán bộ` : 'Tìm và chọn cán bộ phụ trách'}</span><ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" aria-hidden="true" /></Button></PopoverTrigger>
            <PopoverContent align="start" className="z-[60] w-[max(var(--radix-popover-trigger-width),24rem)] max-w-[calc(100vw-2rem)] overflow-hidden p-0"><Command shouldFilter={false}><CommandInput aria-label="Tìm người phụ trách" placeholder="Nhập họ tên hoặc tên đăng nhập" value={tuKhoaTaiKhoan} onValueChange={datTuKhoaTaiKhoan} /><CommandList className="max-h-72 overscroll-contain"><CommandEmpty>{cacLuaChonTaiKhoan.isFetching ? 'Đang tìm tài khoản…' : tuKhoaTaiKhoan.trim().length < 2 ? 'Nhập ít nhất 2 ký tự để tìm tài khoản.' : 'Không tìm thấy tài khoản phù hợp.'}</CommandEmpty>{tuKhoaTaiKhoan.trim().length >= 2 && <CommandGroup heading="Tài khoản trong Scope được cấp">{(cacLuaChonTaiKhoan.data ?? []).map(taiKhoan => {
              const isSelected = selectedIds.includes(taiKhoan.maTaiKhoan)
              const isAtLimit = !canSelectMultiple && selectedIds.length > 0 && !isSelected
              return <CommandItem key={taiKhoan.maTaiKhoan} value={`${taiKhoan.hoVaTen ?? ''} ${taiKhoan.tenDangNhap} ${taiKhoan.maTaiKhoan}`} disabled={isAtLimit} onSelect={() => toggleResponsible(taiKhoan)}><Check className={`size-4 ${isSelected ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" /><span className="truncate">{taiKhoan.hoVaTen ?? taiKhoan.tenDangNhap} · {taiKhoan.tenDangNhap}</span></CommandItem>
            })}</CommandGroup>}</CommandList></Command></PopoverContent>
          </Popover>
          {cacLuaChonTaiKhoan.isError && <p role="alert" className="text-sm text-destructive">Không tải được danh sách tài khoản trong Scope được cấp.</p>}
          {tuKhoaTaiKhoan.trim().length < 2 && <p className="text-xs text-muted-foreground">Nhập ít nhất 2 ký tự để tìm tài khoản đang hoạt động.</p>}
          {coTheQuanLyPhanCong ? <p className="text-xs text-muted-foreground">Các cán bộ đã chọn được lưu bằng phân công nhiệm vụ quản lý điểm danh; quyền hệ thống của họ không thay đổi.</p> : <p className="text-xs text-muted-foreground">Assignment hiện tại không có quyền quản lý phân công; chỉ lưu được một người phụ trách chính. Muốn chọn nhiều người, cần quyền quản lý phân công trong Scope buổi học.</p>}
          {buoiHoc && coTheQuanLyPhanCong && truyVanPhanCong.isError && <p role="alert" className="text-sm text-destructive">Không tải được phân công hiện tại. Hãy thử tải lại trước khi chỉnh sửa.</p>}
        </div> : <p className="text-sm text-muted-foreground">Cần quyền xem tài khoản trong Scope được cấp để tìm người phụ trách.</p>}
        {selectedIds.length > 0 && <div aria-label="Danh sách cán bộ phụ trách đã chọn" className="flex flex-wrap gap-2">{selectedIds.map(id => <Badge key={id} variant="secondary" className="gap-1 py-1">{nhanTaiKhoan[id] ?? (id === buoiHoc?.maNguoiPhuTrach ? buoiHoc.nguoiPhuTrach?.tenDangNhap : undefined) ?? 'Cán bộ phụ trách'}<button type="button" aria-label={`Bỏ ${nhanTaiKhoan[id] ?? 'cán bộ'} khỏi danh sách phụ trách`} className="rounded-full outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring" onClick={() => { setResponsibleTouched(true); edit({ cacMaTaiKhoanPhuTrach: selectedIds.filter(value => value !== id) }) }}><X className="size-3" /></button></Badge>)}</div>}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" aria-hidden="true" />Kênh điểm danh</h3>
        <div className="divide-y rounded-md border px-3"><div className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm"><span>Trực tuyến (đăng nhập hệ thống)</span><Switch checked={form.choPhepTrucTuyen} onCheckedChange={checked => edit({ choPhepTrucTuyen: checked })} aria-label="Trực tuyến (đăng nhập hệ thống)" /></div><div className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm"><span>Mã QR (quét để điểm danh)</span><Switch checked={form.choPhepQr} onCheckedChange={checked => edit({ choPhepQr: checked })} aria-label="Mã QR (quét để điểm danh)" /></div><div className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm"><span>Biểu mẫu công khai (liên kết điểm danh)</span><Switch checked={form.choPhepBieuMau} onCheckedChange={checked => edit({ choPhepBieuMau: checked })} aria-label="Biểu mẫu công khai (liên kết điểm danh)" /></div></div>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Settings2 className="size-4 text-primary" aria-hidden="true" />Cấu hình liên quan</h3>
        <div className="space-y-2"><div className="flex min-h-11 items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"><span>Cho phép truy cập không cần đăng nhập</span><Switch checked={form.choPhepKhongDangNhap} onCheckedChange={checked => edit({ choPhepKhongDangNhap: checked })} aria-label="Cho phép truy cập không cần đăng nhập" /></div><div className="flex min-h-11 items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"><span>Yêu cầu phê duyệt kết quả điểm danh</span><Switch checked={form.yeuCauPheDuyet} onCheckedChange={checked => edit({ yeuCauPheDuyet: checked })} aria-label="Yêu cầu phê duyệt kết quả điểm danh" /></div></div>
        <div className="space-y-2"><Label>Chu kỳ đổi mã QR <span className="text-destructive">*</span></Label><Select value={String(form.chuKyQrGiay)} onValueChange={value => edit({ chuKyQrGiay: Number(value) })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent position="popper" className="z-[60]">{[15, 30, 60].map(seconds => <SelectItem key={seconds} value={String(seconds)}>{seconds} giây</SelectItem>)}</SelectContent></Select></div>
      </section>
      {!valid && <p role="alert" className="text-sm text-destructive sm:col-span-2">{validationMessage}</p>}
    </div>
  </StandardSheet>
}
