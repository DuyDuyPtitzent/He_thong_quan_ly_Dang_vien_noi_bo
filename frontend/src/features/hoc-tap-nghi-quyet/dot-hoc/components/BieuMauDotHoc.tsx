import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpenCheck, CalendarDays, Check, ChevronsUpDown, FileText, MapPinned, UserRound, X } from 'lucide-react'
import { useAuth } from '@/core/auth/auth-context.ts'
import { StandardSheet } from '@/shared/components/StandardSheet.tsx'
import { Button } from '@/shared/components/ui/button.tsx'
import { Input } from '@/shared/components/ui/input.tsx'
import { Label } from '@/shared/components/ui/label.tsx'
import { Textarea } from '@/shared/components/ui/textarea.tsx'
import { DatePicker } from '@/shared/components/date-time'
import { Checkbox } from '@/shared/components/ui/checkbox.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select.tsx'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/components/ui/alert-dialog.tsx'
import { Badge } from '@/shared/components/ui/badge.tsx'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/components/ui/command.tsx'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover.tsx'
import { flattenUnits, toLocalDateInput, toLocalDateTimeIso } from '../services/dinh-dang-dot-hoc.ts'
import { buoiHocApi, type LuaChonTaiKhoan } from '../../buoi-hoc/api/buoi-hoc.api.ts'
import type { DotHoc, YDinhTaoDotHoc, DuLieuDotHoc, NamHoc, NutDonVi } from '../types/dot-hoc.ts'

const emptyForm = (): DuLieuDotHoc => ({ ten: '', maNamHoc: '', maDonViToChuc: '', phamViDonVi: [], ngayBatDau: '', ngayKetThuc: '', moTa: '' })

export function BieuMauDotHoc({ open, onOpenChange, campaign, years, units, yearsError, unitsError, saving, pendingIntent, canConfirm = false, onSubmit }: {
  open: boolean; onOpenChange: (open: boolean) => void; campaign: DotHoc | null; years: NamHoc[]; units: NutDonVi[]
  yearsError: boolean; unitsError: boolean; saving: boolean; pendingIntent?: YDinhTaoDotHoc; canConfirm?: boolean; onSubmit: (value: DuLieuDotHoc, intent: YDinhTaoDotHoc) => void
}) {
  const initial: DuLieuDotHoc = campaign ? { ten: campaign.ten, moTa: campaign.moTa ?? '', maNamHoc: campaign.maNamHoc, maDonViToChuc: campaign.maDonViToChuc, maNguoiPhuTrach: campaign.maNguoiPhuTrach ?? undefined, phamViDonVi: campaign.phamVi.map((x) => x.maDonVi), ngayBatDau: toLocalDateInput(campaign.ngayBatDau), ngayKetThuc: toLocalDateInput(campaign.ngayKetThuc) } : emptyForm()
  const [form, setForm] = useState<DuLieuDotHoc>(initial)
  const [search, setSearch] = useState('')
  const [accountSearch, setAccountSearch] = useState('')
  const [responsiblePickerOpen, setResponsiblePickerOpen] = useState(false)
  const [selectedResponsible, setSelectedResponsible] = useState<LuaChonTaiKhoan | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const { taiKhoan } = useAuth()
  const canSearchAccounts = taiKhoan?.quyenDangHoatDong?.includes('TAI_KHOAN_XEM') ?? false
  const accountQuery = useQuery({
    queryKey: ['resolution-learning', 'campaign-responsible-account', taiKhoan?.maPhanCongVaiTroDangHoatDong, accountSearch.trim()],
    queryFn: () => buoiHocApi.searchAccounts(accountSearch.trim()),
    enabled: open && canSearchAccounts && accountSearch.trim().length >= 2,
  })
  const flatUnits = useMemo(() => flattenUnits(units), [units])
  const visibleUnits = flatUnits.filter((unit) => unit.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')))
  const selectedUnits = new Set(form.phamViDonVi)
  const canSubmit = Boolean(form.ten.trim() && form.maNamHoc && form.maDonViToChuc && form.phamViDonVi.length && form.ngayBatDau && form.ngayKetThuc && form.ngayBatDau <= form.ngayKetThuc && !saving && !yearsError && !unitsError)
  const submit = (intent: YDinhTaoDotHoc) => onSubmit({ ...form, maNguoiPhuTrach: form.maNguoiPhuTrach ?? (campaign ? null : undefined), ten: form.ten.trim(), moTa: form.moTa?.trim() || undefined, ngayBatDau: toLocalDateTimeIso(form.ngayBatDau), ngayKetThuc: toLocalDateTimeIso(form.ngayKetThuc) }, intent)
  const update = (patch: Partial<DuLieuDotHoc>) => setForm((current) => ({ ...current, ...patch }))
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  const requestClose = (nextOpen: boolean) => {
    if (!nextOpen && dirty && !saving) { setConfirmDiscard(true); return }
    onOpenChange(nextOpen)
  }
  const toggleUnit = (id: string, checked: boolean) => update({ phamViDonVi: checked ? [...new Set([...form.phamViDonVi, id])] : form.phamViDonVi.filter((unit) => unit !== id) })
  const selectResponsible = (account: LuaChonTaiKhoan) => {
    setSelectedResponsible(account)
    update({ maNguoiPhuTrach: account.maTaiKhoan })
    setAccountSearch('')
    setResponsiblePickerOpen(false)
  }
  const clearResponsible = () => {
    setSelectedResponsible(null)
    update({ maNguoiPhuTrach: campaign ? null : undefined })
  }
  const responsibleName = selectedResponsible
    ? selectedResponsible.hoVaTen ?? selectedResponsible.tenDangNhap
    : campaign?.nguoiPhuTrach?.tenDangNhap ?? (form.maNguoiPhuTrach ? 'Người phụ trách hiện tại' : '')

  return <><StandardSheet open={open} onOpenChange={requestClose} title={campaign ? 'Chỉnh sửa đợt học' : 'Tạo đợt học'} description="Nhập thông tin đợt học trong phạm vi được phân quyền." size="wide" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => requestClose(false)} disabled={saving}>Hủy</Button>{campaign ? <Button disabled={!canSubmit} onClick={() => submit('LUU_BAN_NHAP')}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</Button> : <><Button variant="outline" disabled={!canSubmit} onClick={() => submit('LUU_BAN_NHAP')}>{pendingIntent === 'LUU_BAN_NHAP' ? 'Đang lưu…' : 'Lưu bản nháp'}</Button>{canConfirm && <Button disabled={!canSubmit} onClick={() => submit('XAC_NHAN_TAO')}>{pendingIntent === 'XAC_NHAN_TAO' ? 'Đang xác nhận…' : 'Xác nhận tạo đợt'}</Button>}</>}</>}>
    {!campaign && <p className="rounded-lg border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">Xác nhận tạo sẽ kích hoạt đợt theo lịch và cần quyền kích hoạt trên toàn bộ phạm vi. Bạn vẫn có thể lưu bản nháp trước.</p>}
    <div className="space-y-4">
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><BookOpenCheck className="size-4 text-primary" aria-hidden="true" />Thông tin đợt học</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="campaign-name">Tên đợt học <span className="text-destructive">*</span></Label><Input id="campaign-name" maxLength={200} value={form.ten} onChange={(e) => update({ ten: e.target.value })} autoComplete="off" placeholder="Nhập tên đợt học" /></div>
          <div className="space-y-2"><Label htmlFor="campaign-school-year">Năm học <span className="text-destructive">*</span></Label><Select value={form.maNamHoc} onValueChange={(value) => update({ maNamHoc: value })}><SelectTrigger id="campaign-school-year"><SelectValue placeholder={yearsError ? 'Không tải được danh sách năm học' : 'Chọn năm học'} /></SelectTrigger><SelectContent>{years.map((year) => <SelectItem key={year.ma} value={year.ma}>{year.maNamHoc} · {year.tenNamHoc}</SelectItem>)}</SelectContent></Select>{yearsError && <p role="alert" className="text-sm text-destructive">Không có quyền xem danh sách năm học hoặc dữ liệu chưa tải được. Hãy kiểm tra quyền và Assignment đang chọn.</p>}</div>
          <div className="space-y-2 sm:col-span-2"><div className="flex items-center justify-between"><Label htmlFor="campaign-description">Mô tả</Label><span className="text-xs text-muted-foreground">{(form.moTa ?? '').length}/2000</span></div><Textarea id="campaign-description" maxLength={2000} rows={3} value={form.moTa ?? ''} onChange={(e) => update({ moTa: e.target.value })} placeholder="Nhập nội dung mô tả (nếu có)" /></div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><MapPinned className="size-4 text-primary" aria-hidden="true" />Phạm vi tổ chức</h2>
          <div className="space-y-2"><Label htmlFor="campaign-organizer">Đơn vị tổ chức <span className="text-destructive">*</span></Label><Select value={form.maDonViToChuc} onValueChange={(value) => update({ maDonViToChuc: value })}><SelectTrigger id="campaign-organizer"><SelectValue placeholder={unitsError ? 'Không tải được danh sách tổ chức' : 'Chọn đơn vị tổ chức'} /></SelectTrigger><SelectContent>{flatUnits.filter((unit) => unit.active).map((unit) => <SelectItem key={unit.id} value={unit.id}>{'　'.repeat(unit.level)}{unit.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>Đơn vị thuộc phạm vi <span className="text-destructive">*</span></Label><Input aria-label="Tìm đơn vị trong phạm vi" placeholder="Tìm đơn vị" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2" aria-label="Chọn phạm vi đơn vị">{visibleUnits.filter((unit) => unit.active).map((unit) => <label key={unit.id} className="flex min-h-9 cursor-pointer items-center gap-2 rounded px-2 hover:bg-accent" style={{ paddingInlineStart: `${8 + unit.level * 16}px` }}><Checkbox checked={selectedUnits.has(unit.id)} onCheckedChange={(checked) => toggleUnit(unit.id, checked === true)} /><span className="text-sm">{unit.name}</span></label>)}{!visibleUnits.some((unit) => unit.active) && <p className="p-3 text-sm text-muted-foreground">Không tìm thấy đơn vị đang hoạt động.</p>}</div>
          <Badge variant="secondary" className="gap-1.5"><MapPinned aria-hidden="true" />Đã chọn {form.phamViDonVi.length} đơn vị</Badge>
          <p className="text-xs text-muted-foreground">Phạm vi đợt phải chứa đơn vị tổ chức và nằm trong Scope đang được cấp.</p>
          {unitsError && <p role="alert" className="text-sm text-destructive">Không có quyền xem tổ chức hoặc không thể tải danh sách. Hãy kiểm tra quyền và Assignment đang chọn.</p>}
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><UserRound className="size-4 text-primary" aria-hidden="true" />Người phụ trách</h2>
          <div className="space-y-2">
            <Label>Người phụ trách chính</Label>
            {canSearchAccounts ? <Popover open={responsiblePickerOpen} onOpenChange={setResponsiblePickerOpen}>
              <PopoverTrigger asChild><Button type="button" variant="outline" role="combobox" aria-label="Chọn người phụ trách" aria-expanded={responsiblePickerOpen} className="w-full justify-between text-left font-normal"><span className="truncate">{responsibleName || 'Tìm tài khoản đang hoạt động'}</span><ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" aria-hidden="true" /></Button></PopoverTrigger>
              <PopoverContent align="start" className="z-[60] w-[max(var(--radix-popover-trigger-width),24rem)] max-w-[calc(100vw-2rem)] overflow-hidden p-0"><Command shouldFilter={false}><CommandInput aria-label="Tìm người phụ trách" placeholder="Nhập họ tên hoặc tên đăng nhập" value={accountSearch} onValueChange={setAccountSearch} /><CommandList className="max-h-72 overscroll-contain"><CommandEmpty>{accountQuery.isFetching ? 'Đang tìm tài khoản…' : accountSearch.trim().length < 2 ? 'Nhập ít nhất 2 ký tự để tìm tài khoản.' : accountQuery.isError ? 'Không tải được danh sách tài khoản.' : 'Không tìm thấy tài khoản phù hợp.'}</CommandEmpty>{accountSearch.trim().length >= 2 && accountQuery.data?.length ? <CommandGroup heading="Tài khoản đang hoạt động trong Scope được cấp">{accountQuery.data.map((account) => <CommandItem key={account.maTaiKhoan} value={`${account.hoVaTen ?? ''} ${account.tenDangNhap} ${account.maTaiKhoan}`} onSelect={() => selectResponsible(account)}><Check className={`size-4 ${form.maNguoiPhuTrach === account.maTaiKhoan ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" /><span className="truncate">{account.hoVaTen ?? account.tenDangNhap} · {account.tenDangNhap}</span></CommandItem>)}</CommandGroup> : null}</CommandList></Command></PopoverContent>
            </Popover> : <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">Assignment hiện tại chưa có quyền xem tài khoản. Người phụ trách hiện có sẽ được giữ nguyên khi chỉnh sửa.</p>}
            {canSearchAccounts && <p className="text-xs text-muted-foreground">Nhập ít nhất 2 ký tự để tìm tài khoản đang hoạt động trong phạm vi được phép xem.</p>}
            {form.maNguoiPhuTrach && <Badge variant="secondary" className="gap-2 py-1"><UserRound aria-hidden="true" />{responsibleName || 'Người phụ trách chính'}{canSearchAccounts && <button type="button" aria-label="Bỏ người phụ trách" className="rounded-full outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring" onClick={clearResponsible}><X className="size-3" /></button>}</Badge>}
          </div>
          <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground"><FileText className="mr-2 inline size-4 text-primary" aria-hidden="true" />Người phụ trách là thông tin riêng của đợt học; trường này không tự cấp quyền hoặc tạo phân công nhiệm vụ điểm danh.</div>
        </section>
      </div>

      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" />Thời gian đợt học</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="campaign-start">Ngày bắt đầu <span className="text-destructive">*</span></Label><DatePicker id="campaign-start" required clearable={false} value={form.ngayBatDau || undefined} onChange={(value) => update({ ngayBatDau: value ?? '' })} /></div>
          <div className="space-y-2"><Label htmlFor="campaign-end">Ngày kết thúc <span className="text-destructive">*</span></Label><DatePicker id="campaign-end" required clearable={false} value={form.ngayKetThuc || undefined} onChange={(value) => update({ ngayKetThuc: value ?? '' })} /></div>
        </div>
        {form.ngayBatDau && form.ngayKetThuc && form.ngayBatDau > form.ngayKetThuc && <p role="alert" className="text-sm text-destructive">Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.</p>}
      </section>
    </div>
  </StandardSheet><AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Bỏ thay đổi chưa lưu?</AlertDialogTitle><AlertDialogDescription>Các thông tin đã nhập sẽ không được lưu nếu bạn thoát biểu mẫu.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Tiếp tục chỉnh sửa</AlertDialogCancel><AlertDialogAction onClick={() => { setConfirmDiscard(false); onOpenChange(false) }}>Thoát biểu mẫu</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>
}
