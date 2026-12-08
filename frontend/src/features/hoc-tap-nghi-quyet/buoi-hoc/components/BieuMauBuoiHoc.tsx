import { useEffect, useMemo, useState } from 'react'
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
import { isValidPlannedAttendanceWindow, isValidSessionSchedule, responsibleAssignmentTask, toIsoDateTime, toLocalDateTime } from '../services/bieu-mau-buoi-hoc.ts'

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
  responsibleAccountIds: string[]
  choPhepTrucTuyen: boolean
  choPhepQr: boolean
  choPhepBieuMau: boolean
  choPhepKhongDangNhap: boolean
  chuKyQrGiay: number
  yeuCauPheDuyet: boolean
}

export type BieuMauBuoiHocSubmission = Record<string, unknown> & { responsibleAccountIds: string[] }

const initial = (session?: ChiTietBuoiHoc, campaign?: DotHoc): Values => ({
  ten: session?.ten ?? '',
  hinhThuc: session?.hinhThuc ?? '',
  noiDung: session?.noiDung ?? '',
  diaDiem: session?.diaDiem ?? '',
  batDauLuc: toLocalDateTime(session?.batDauLuc),
  ketThucLuc: toLocalDateTime(session?.ketThucLuc),
  moTheoKeHoachLuc: toLocalDateTime(String(session?.cauHinhDiemDanh?.moTheoKeHoachLuc ?? session?.batDauLuc ?? '')),
  dongTheoKeHoachLuc: toLocalDateTime(String(session?.cauHinhDiemDanh?.dongTheoKeHoachLuc ?? session?.ketThucLuc ?? '')),
  phamViDonVi: session?.phamVi.map(item => item.maDonVi) ?? campaign?.phamVi.map(item => item.maDonVi) ?? [],
  responsibleAccountIds: session?.maNguoiPhuTrach ? [session.maNguoiPhuTrach] : [],
  choPhepTrucTuyen: Boolean(session?.cauHinhDiemDanh?.choPhepTrucTuyen ?? true),
  choPhepQr: Boolean(session?.cauHinhDiemDanh?.choPhepQr ?? true),
  choPhepBieuMau: Boolean(session?.cauHinhDiemDanh?.choPhepBieuMau ?? true),
  choPhepKhongDangNhap: Boolean(session?.cauHinhDiemDanh?.choPhepKhongDangNhap ?? true),
  chuKyQrGiay: Number(session?.cauHinhDiemDanh?.chuKyQrGiay ?? 15),
  yeuCauPheDuyet: Boolean(session?.yeuCauPheDuyet ?? false),
})

type BieuMauBuoiHocProps = {
  open: boolean
  onOpenChange: (value: boolean) => void
  session?: ChiTietBuoiHoc
  campaign?: DotHoc
  campaigns?: DotHoc[]
  campaignId?: string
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
  open, onOpenChange, session, campaign, campaigns, campaignId, onDotHocIdChange, units = [], catalog,
  catalogLoading = false, catalogError = false, onRetryCatalog, saving, onSubmit,
}: BieuMauBuoiHocProps) {
  const campaignOptions = campaigns ?? (campaign ? [campaign] : [])
  const selectedDotHocId = campaignId ?? campaign?.ma ?? session?.maDot ?? ''
  const selectedDotHoc = campaignOptions.find(item => item.ma === selectedDotHocId) ?? campaign
  const [form, setForm] = useState<Values>(() => initial(session, selectedDotHoc))
  const [accountSearch, setAccountSearch] = useState('')
  const [responsiblePickerOpen, setResponsiblePickerOpen] = useState(false)
  const [responsibleTouched, setResponsibleTouched] = useState(false)
  const [accountLabels, setAccountLabels] = useState<Record<string, string>>({})
  const { taiKhoan } = useAuth()
  const permissions = taiKhoan?.quyenDangHoatDong ?? []
  const canSearchAccounts = permissions.includes('TAI_KHOAN_XEM')
  const canManageAssignments = permissions.includes('HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY')
  const assignmentQuery = useQuery({
    queryKey: ['resolution-learning', 'session-assignments', taiKhoan?.maPhanCongVaiTroDangHoatDong, session?.ma],
    queryFn: () => buoiHocApi.assignments(session!.ma),
    enabled: open && Boolean(session?.ma) && canManageAssignments,
  })
  const accountOptions = useQuery({
    queryKey: ['resolution-learning', 'bieu-mau-buoi-hoc-account-picker', taiKhoan?.maPhanCongVaiTroDangHoatDong, accountSearch],
    queryFn: () => buoiHocApi.searchAccounts(accountSearch.trim()),
    enabled: open && canSearchAccounts && accountSearch.trim().length >= 2,
  })
  const activeCatalog = useMemo(() => catalog.filter(item => item.trangThai === 'DANG_SU_DUNG'), [catalog])

  useEffect(() => {
    if (!open) return
    setForm(initial(session, selectedDotHoc))
    setAccountSearch('')
    setResponsibleTouched(false)
    setAccountLabels(session?.maNguoiPhuTrach ? { [session.maNguoiPhuTrach]: session.nguoiPhuTrach?.tenDangNhap ?? 'Người phụ trách hiện tại' } : {})
  }, [session, selectedDotHoc, open])

  useEffect(() => {
    if (!open || !session?.ma || responsibleTouched || !assignmentQuery.data) return
    const active = assignmentQuery.data.filter(row => row.nhiemVu === responsibleAssignmentTask && row.dangHieuLuc)
    const ids = [...new Set([...(session.maNguoiPhuTrach ? [session.maNguoiPhuTrach] : []), ...active.map(row => row.maTaiKhoan)])]
    setForm(current => ({ ...current, responsibleAccountIds: ids }))
    setAccountLabels(current => ({
      ...current,
      ...Object.fromEntries(active.map(row => [row.maTaiKhoan, row.hoVaTen ?? row.tenDangNhap ?? 'Cán bộ phụ trách'])),
    }))
  }, [open, session?.ma, session?.maNguoiPhuTrach, responsibleTouched, assignmentQuery.data])

  useEffect(() => {
    if (!accountOptions.data) return
    setAccountLabels(current => ({
      ...current,
      ...Object.fromEntries(accountOptions.data.map(account => [account.maTaiKhoan, account.hoVaTen ?? account.tenDangNhap])),
    }))
  }, [accountOptions.data])

  const edit = (patch: Partial<Values>) => setForm(current => ({ ...current, ...patch }))
  const scopes = selectedDotHoc?.phamVi.map(item => item.maDonVi) ?? form.phamViDonVi
  const scopedUnitOptions = units.filter(unit => scopes.includes(unit.value))
  const sessionRangeValid = isValidSessionSchedule(form.batDauLuc, form.ketThucLuc)
  const attendanceRangeValid = isValidPlannedAttendanceWindow(form.batDauLuc, form.ketThucLuc, form.moTheoKeHoachLuc, form.dongTheoKeHoachLuc)
  const valid = Boolean(
    selectedDotHocId && form.ten.trim() && form.hinhThuc && form.phamViDonVi.length
    && sessionRangeValid && attendanceRangeValid && activeCatalog.some(item => item.maGiaTri === form.hinhThuc),
  )
  const selectedIds = form.responsibleAccountIds
  const canSelectMultiple = canManageAssignments
  const submit = () => {
    const { responsibleAccountIds, ...values } = form
    onSubmit({
      ...values,
      responsibleAccountIds,
      ten: form.ten.trim(),
      noiDung: form.noiDung.trim() || undefined,
      diaDiem: form.diaDiem.trim() || undefined,
      batDauLuc: toIsoDateTime(form.batDauLuc),
      ketThucLuc: toIsoDateTime(form.ketThucLuc),
      moTheoKeHoachLuc: toIsoDateTime(form.moTheoKeHoachLuc),
      dongTheoKeHoachLuc: toIsoDateTime(form.dongTheoKeHoachLuc),
      ...(session ? {} : { phamViDonVi: form.phamViDonVi }),
      maNguoiPhuTrach: responsibleAccountIds[0] ?? null,
    })
  }

  const toggleResponsible = (account: LuaChonTaiKhoan) => {
    setResponsibleTouched(true)
    setAccountLabels(current => ({ ...current, [account.maTaiKhoan]: account.hoVaTen ?? account.tenDangNhap }))
    setForm(current => {
      const selected = new Set(current.responsibleAccountIds)
      if (selected.has(account.maTaiKhoan)) selected.delete(account.maTaiKhoan)
      else if (canSelectMultiple || selected.size === 0) selected.add(account.maTaiKhoan)
      else return current
      return { ...current, responsibleAccountIds: [...selected] }
    })
  }

  const validationMessage = !selectedDotHocId ? 'Chọn đợt học.'
    : !form.ten.trim() ? 'Nhập tên buổi học.'
      : !form.hinhThuc || !activeCatalog.some(item => item.maGiaTri === form.hinhThuc) ? 'Chọn hình thức đang hoạt động trong danh mục.'
        : !form.phamViDonVi.length ? 'Chọn ít nhất một đơn vị áp dụng.'
          : !sessionRangeValid ? 'Thời điểm bắt đầu buổi học phải trước thời điểm kết thúc.'
            : !attendanceRangeValid ? 'Lịch điểm danh phải nằm trong thời gian buổi học và thời điểm mở phải trước thời điểm đóng.' : ''

  return <StandardSheet
    open={open}
    onOpenChange={onOpenChange}
    title={session ? 'Chỉnh sửa buổi học' : 'Tạo buổi học'}
    description={session ? 'Cập nhật thông tin buổi học.' : 'Thêm buổi học mới cho đợt đã chọn.'}
    size="wide"
    footer={<><Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Hủy</Button><Button onClick={submit} disabled={!valid || saving}>{saving ? 'Đang lưu…' : session ? 'Lưu thay đổi' : 'Tạo buổi học'}</Button></>}
  >
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="space-y-3 rounded-xl border bg-card p-4 sm:col-span-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><BookOpen className="size-4 text-primary" aria-hidden="true" />Thông tin buổi học</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2"><Label>Đợt học <span className="text-destructive">*</span></Label><Select value={selectedDotHocId} onValueChange={onDotHocIdChange} disabled={Boolean(session) || !campaigns}><SelectTrigger aria-label="Đợt học"><SelectValue placeholder="Chọn đợt học" /></SelectTrigger><SelectContent position="popper" className="z-[60]">{campaignOptions.map(item => <SelectItem key={item.ma} value={item.ma}>{item.ten} · {item.namHoc?.tenNamHoc ?? 'Năm học chưa xác định'}</SelectItem>)}{session && selectedDotHocId && !campaignOptions.some(item => item.ma === selectedDotHocId) && <SelectItem value={selectedDotHocId}>{session.dotHoc?.ten ?? 'Đợt học hiện tại'}</SelectItem>}</SelectContent></Select>{!session && campaignOptions.length === 0 && <p className="text-xs text-destructive">Không có đợt học trong phạm vi hiện tại để tạo buổi.</p>}</div>
          <div className="space-y-2"><Label htmlFor="session-name">Tên buổi học <span className="text-destructive">*</span></Label><Input id="session-name" maxLength={200} value={form.ten} onChange={event => edit({ ten: event.target.value })} placeholder="Nhập tên buổi học" /></div>
          <div className="space-y-2"><Label htmlFor="session-type">Hình thức <span className="text-destructive">*</span></Label><Select value={form.hinhThuc} onValueChange={hinhThuc => edit({ hinhThuc })} disabled={catalogLoading || catalogError || activeCatalog.length === 0}><SelectTrigger id="session-type" aria-label="Hình thức"><SelectValue placeholder={catalogLoading ? 'Đang tải danh mục…' : 'Chọn hình thức tổ chức'} /></SelectTrigger><SelectContent position="popper" className="z-[60]">{activeCatalog.map(item => <SelectItem key={item.maGiaTri} value={item.maGiaTri}>{item.tenHienThi}</SelectItem>)}</SelectContent></Select>{catalogError ? <div className="flex items-center gap-2 text-xs text-destructive"><span>Không tải được danh mục hình thức.</span>{onRetryCatalog && <Button type="button" variant="ghost" size="sm" onClick={onRetryCatalog}>Thử lại</Button>}</div> : !catalogLoading && activeCatalog.length === 0 ? <p className="text-xs text-muted-foreground">Danh mục hiện không có hình thức đang hoạt động.</p> : null}</div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="session-place">Địa điểm</Label><Input id="session-place" maxLength={500} value={form.diaDiem} onChange={event => edit({ diaDiem: event.target.value })} placeholder="Nhập địa điểm tổ chức (nếu có)" /></div>
          <div className="space-y-2 sm:col-span-2"><div className="flex items-center justify-between"><Label htmlFor="session-content">Nội dung</Label><span className="text-xs text-muted-foreground">{form.noiDung.length}/2000</span></div><Textarea id="session-content" maxLength={2000} value={form.noiDung} onChange={event => edit({ noiDung: event.target.value })} placeholder="Nhập nội dung buổi học (nếu có)" rows={3} /></div>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" />Thời gian buổi học</h3>
        <div className="space-y-2"><Label htmlFor="session-time-range">Bắt đầu và kết thúc <span className="text-destructive">*</span></Label><DateTimeRangePicker id="session-time-range" aria-label="Thời gian buổi học" value={{ from: form.batDauLuc || undefined, to: form.ketThucLuc || undefined }} onChange={range => edit({ batDauLuc: range?.from ?? '', ketThucLuc: range?.to ?? '' })} placeholder="Chọn ngày, giờ bắt đầu và kết thúc" clearable={false} className="w-full" /></div>
        {form.batDauLuc && form.ketThucLuc && !sessionRangeValid && <p role="alert" className="text-xs text-destructive">Thời điểm bắt đầu phải trước thời điểm kết thúc.</p>}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" />Lịch điểm danh (theo kế hoạch)</h3>
        <div className="space-y-2"><Label htmlFor="planned-attendance-range">Mở và đóng điểm danh <span className="text-destructive">*</span></Label><DateTimeRangePicker id="planned-attendance-range" aria-label="Lịch điểm danh theo kế hoạch" value={{ from: form.moTheoKeHoachLuc || undefined, to: form.dongTheoKeHoachLuc || undefined }} onChange={range => edit({ moTheoKeHoachLuc: range?.from ?? '', dongTheoKeHoachLuc: range?.to ?? '' })} minDateTime={form.batDauLuc || undefined} maxDateTime={form.ketThucLuc || undefined} placeholder="Chọn ngày, giờ mở và đóng" clearable={false} className="w-full" /></div>
        <p className="text-xs text-muted-foreground">Lịch kế hoạch phải nằm trong thời gian buổi học. Lịch này không tự mở hoặc đóng điểm danh thực tế.</p>
        {form.moTheoKeHoachLuc && form.dongTheoKeHoachLuc && !attendanceRangeValid && <p role="alert" className="text-xs text-destructive">Điểm danh phải mở trước khi đóng và cả hai thời điểm nằm trong thời gian buổi học.</p>}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" aria-hidden="true" />Phạm vi áp dụng</h3>
        <p className="text-xs text-muted-foreground">Phạm vi buổi học phải là tập con phạm vi đợt học.</p>
        {scopedUnitOptions.length > 0 ? <OrganizationUnitMultiPicker label="Đơn vị áp dụng" options={scopedUnitOptions} value={form.phamViDonVi} onValueChange={phamViDonVi => edit({ phamViDonVi })} /> : <div className="rounded-md bg-muted/50 p-3 text-sm"><p>Phạm vi kế thừa từ đợt đã chọn.</p><p className="mt-1 text-muted-foreground">{scopes.length} đơn vị trong phạm vi hiện hành</p></div>}
        <p className="text-xs text-muted-foreground">Đã chọn {form.phamViDonVi.length} đơn vị</p>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" aria-hidden="true" />Phụ trách buổi học</h3>
        {canSearchAccounts ? <div className="space-y-2">
          <Label>Người phụ trách</Label>
          <Popover open={responsiblePickerOpen} onOpenChange={setResponsiblePickerOpen}>
            <PopoverTrigger asChild><Button type="button" variant="outline" role="combobox" aria-label="Người phụ trách" aria-expanded={responsiblePickerOpen} className="w-full justify-between text-left font-normal"><span className="truncate">{selectedIds.length ? `Đã chọn ${selectedIds.length} cán bộ` : 'Tìm và chọn cán bộ phụ trách'}</span><ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" aria-hidden="true" /></Button></PopoverTrigger>
            <PopoverContent align="start" className="z-[60] w-[max(var(--radix-popover-trigger-width),24rem)] max-w-[calc(100vw-2rem)] overflow-hidden p-0"><Command shouldFilter={false}><CommandInput aria-label="Tìm người phụ trách" placeholder="Nhập họ tên hoặc tên đăng nhập" value={accountSearch} onValueChange={setAccountSearch} /><CommandList className="max-h-72 overscroll-contain"><CommandEmpty>{accountOptions.isFetching ? 'Đang tìm tài khoản…' : accountSearch.trim().length < 2 ? 'Nhập ít nhất 2 ký tự để tìm tài khoản.' : 'Không tìm thấy tài khoản phù hợp.'}</CommandEmpty>{accountSearch.trim().length >= 2 && <CommandGroup heading="Tài khoản trong Scope được cấp">{(accountOptions.data ?? []).map(account => {
              const isSelected = selectedIds.includes(account.maTaiKhoan)
              const isAtLimit = !canSelectMultiple && selectedIds.length > 0 && !isSelected
              return <CommandItem key={account.maTaiKhoan} value={`${account.hoVaTen ?? ''} ${account.tenDangNhap} ${account.maTaiKhoan}`} disabled={isAtLimit} onSelect={() => toggleResponsible(account)}><Check className={`size-4 ${isSelected ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" /><span className="truncate">{account.hoVaTen ?? account.tenDangNhap} · {account.tenDangNhap}</span></CommandItem>
            })}</CommandGroup>}</CommandList></Command></PopoverContent>
          </Popover>
          {accountOptions.isError && <p role="alert" className="text-sm text-destructive">Không tải được danh sách tài khoản trong Scope được cấp.</p>}
          {accountSearch.trim().length < 2 && <p className="text-xs text-muted-foreground">Nhập ít nhất 2 ký tự để tìm tài khoản đang hoạt động.</p>}
          {canManageAssignments ? <p className="text-xs text-muted-foreground">Các cán bộ đã chọn được lưu bằng phân công nhiệm vụ quản lý điểm danh; quyền hệ thống của họ không thay đổi.</p> : <p className="text-xs text-muted-foreground">Assignment hiện tại không có quyền quản lý phân công; chỉ lưu được một người phụ trách chính. Muốn chọn nhiều người, cần quyền quản lý phân công trong Scope buổi học.</p>}
          {session && canManageAssignments && assignmentQuery.isError && <p role="alert" className="text-sm text-destructive">Không tải được phân công hiện tại. Hãy thử tải lại trước khi chỉnh sửa.</p>}
        </div> : <p className="text-sm text-muted-foreground">Cần quyền xem tài khoản trong Scope được cấp để tìm người phụ trách.</p>}
        {selectedIds.length > 0 && <div aria-label="Danh sách cán bộ phụ trách đã chọn" className="flex flex-wrap gap-2">{selectedIds.map(id => <Badge key={id} variant="secondary" className="gap-1 py-1">{accountLabels[id] ?? (id === session?.maNguoiPhuTrach ? session.nguoiPhuTrach?.tenDangNhap : undefined) ?? 'Cán bộ phụ trách'}<button type="button" aria-label={`Bỏ ${accountLabels[id] ?? 'cán bộ'} khỏi danh sách phụ trách`} className="rounded-full outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring" onClick={() => { setResponsibleTouched(true); edit({ responsibleAccountIds: selectedIds.filter(value => value !== id) }) }}><X className="size-3" /></button></Badge>)}</div>}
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
