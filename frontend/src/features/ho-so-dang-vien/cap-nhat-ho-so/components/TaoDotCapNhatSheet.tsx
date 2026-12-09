import { normalizeApiError } from '@/core/api/client'
import { OrganizationUnitPicker,type OrganizationUnitChoice } from '@/shared/components/OrganizationUnitPicker'
import { DateTimeRangePicker } from '@/shared/components/date-time'
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle } from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { Card,CardContent } from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Sheet,SheetBody,SheetContent,SheetDescription,SheetFooter,SheetHeader,SheetTitle } from '@/shared/components/ui/sheet'
import { Textarea } from '@/shared/components/ui/textarea'
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query'
import { Pencil,Play,Plus } from 'lucide-react'
import { useEffect,useState } from 'react'
import { toast } from 'sonner'
import { capNhatHoSoApi } from '../api/cap-nhat-ho-so.api'
import { dateTime,fieldGroups,toDateTimeLocal } from '../services/hien-thi-cap-nhat-ho-so'
import type { DotCapNhatHoSo } from '../types/cap-nhat-ho-so.types'

export function TaoDotCapNhatSheet({ open, onOpenChange, canOpen, initialItem, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; canOpen: boolean; initialItem?: DotCapNhatHoSo | null; onSaved: () => void }) {
  const unitsQuery = useQuery({ queryKey: ['update-window-units'], queryFn: capNhatHoSoApi.updateUnits, enabled: open && canOpen, retry: false })
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [unitId, setUnitId] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [confirmMode, setConfirmMode] = useState<'draft' | 'activate' | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const queryClient = useQueryClient()
  const canOpenWholeScope = unitsQuery.data?.coTheMoToanPhamVi ?? false
  const canEditConfiguration = !initialItem || initialItem.trangThai === 'BAN_NHAP' || (initialItem.trangThai === 'CHUA_BAT_DAU' && initialItem.soYeuCau === 0)
  const dotChiDuocXem = initialItem?.trangThai === 'DANG_MO' || initialItem?.trangThai === 'DA_KET_THUC'
  const units: OrganizationUnitChoice[] = (unitsQuery.data?.donVi ?? []).map((unit) => ({ value: unit.ma, label: unit.ten ?? unit.maDinhDanh ?? 'Đơn vị chưa có tên', keywords: unit.maDinhDanh ?? '' }))
  useEffect(() => {
    if (!open) return
    setName(initialItem?.ten ?? '')
    setDescription(initialItem?.moTa ?? '')
    setUnitId(initialItem?.maDonVi ?? '')
    setStart(toDateTimeLocal(initialItem?.ngayBatDau))
    setEnd(toDateTimeLocal(initialItem?.ngayKetThuc))
    setSelected(initialItem?.cacTruongDuocPhep ?? [])
    setConfirmMode(null)
    setResetConfirmOpen(false)
  // Reset the shared form when a different campaign is opened.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialItem])
  const create = useMutation({
    mutationFn: (mode: 'draft' | 'activate') => {
      const body = { ten: name.trim(), moTa: description.trim() || null, maDonVi: unitId || null, ngayBatDau: new Date(start).toISOString(), ngayKetThuc: new Date(end).toISOString(), cacTruongDuocPhep: selected }
      if (initialItem) return capNhatHoSoApi.suaDotCapNhat(initialItem.ma, body)
      return mode === 'activate' ? capNhatHoSoApi.taoVaKichHoatDotCapNhat(body) : capNhatHoSoApi.taoDotCapNhat(body)
    },
    onSuccess: async (_result, mode) => {
      await queryClient.invalidateQueries({ queryKey: ['update-windows'] })
      setConfirmMode(null)
      onOpenChange(false)
      toast.success(initialItem ? 'Đợt cập nhật đã được lưu.' : mode === 'activate' ? 'Đợt cập nhật đã được tạo và kích hoạt.' : 'Đợt đã được lưu ở trạng thái Bản nháp.')
      onSaved()
    },
    onError: (error) => {
      const apiError = normalizeApiError(error)
      if (apiError.code === 'KHONG_DU_QUYEN') {
        toast.error(unitId ? 'Bạn không có quyền mở đợt cho Chi bộ đã chọn. Hãy chọn Chi bộ khác trong phạm vi được giao.' : 'Bạn chưa được cấp phạm vi toàn hệ thống. Hãy chọn một Chi bộ trong phạm vi được giao.')
      } else {
        toast.error(apiError.message || 'Không thể tạo đợt cập nhật. Vui lòng kiểm tra thời gian và các trường đã chọn.')
      }
    },
  })
  const validDates = Boolean(start && end && Number.isFinite(new Date(start).getTime()) && Number.isFinite(new Date(end).getTime()) && new Date(end) > new Date(start))
  const validActivationTime = validDates && new Date(end).getTime() > Date.now()
  const canSubmit = Boolean(name.trim() && validDates && selected.length && (unitId || canOpenWholeScope) && !create.isPending && !unitsQuery.isPending && !unitsQuery.isError)
  const toggle = (field: string, checked: boolean) => setSelected((current) => checked ? [...new Set([...current, field])] : current.filter((value) => value !== field))
  const resetValues = () => {
    if (initialItem) {
      setName(initialItem.ten); setDescription(initialItem.moTa ?? ''); setUnitId(initialItem.maDonVi ?? '')
      setStart(toDateTimeLocal(initialItem.ngayBatDau)); setEnd(toDateTimeLocal(initialItem.ngayKetThuc)); setSelected(initialItem.cacTruongDuocPhep)
    } else { setName(''); setDescription(''); setUnitId(''); setStart(''); setEnd(''); setSelected([]) }
    create.reset()
    setResetConfirmOpen(false)
  }

  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent className="w-[min(96vw,620px)] gap-0 p-0 sm:max-w-[620px]">
    <SheetHeader className="border-b px-5 py-5"><SheetTitle>{initialItem ? 'Chỉnh sửa đợt cập nhật' : 'Tạo đợt cập nhật'}</SheetTitle><SheetDescription>{initialItem ? 'Điều chỉnh thông tin đợt theo trạng thái và các yêu cầu đã phát sinh.' : 'Lưu bản nháp với phạm vi, thời hạn và các trường dự kiến được phép đề nghị.'}</SheetDescription></SheetHeader>
    <SheetBody className="space-y-5 px-5 py-5">
      {unitsQuery.isError && <p role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">Không tải được danh sách đơn vị trong phạm vi của bạn.</p>}
      <div className="space-y-4"><h3 className="text-sm font-semibold">Thông tin chung</h3><div className="space-y-2"><Label htmlFor="campaign-name">Tên đợt cập nhật <span className="text-destructive">*</span></Label><Input id="campaign-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required placeholder="Ví dụ: Rà soát thông tin cá nhân năm 2026"/></div>
        <div className="space-y-2"><Label htmlFor="campaign-description">Mô tả</Label><Textarea id="campaign-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} placeholder="Thông tin thêm về đợt cập nhật"/></div>
        <div className="space-y-2"><Label>Đơn vị tổ chức {!canOpenWholeScope && <span className="text-destructive">*</span>}</Label><OrganizationUnitPicker label="Đơn vị tổ chức" options={units} value={unitId} onValueChange={setUnitId} disabled={!canEditConfiguration} allOption={canOpenWholeScope ? { value: '', label: 'Toàn hệ thống' } : undefined} placeholder={canOpenWholeScope ? 'Chọn Chi bộ hoặc toàn hệ thống' : 'Chọn Chi bộ trong phạm vi được giao'} required={!canOpenWholeScope}/><p className="text-xs text-muted-foreground">{canOpenWholeScope ? 'Bạn có thể mở đợt cho một Chi bộ hoặc toàn hệ thống.' : 'Tài khoản của bạn cần chọn một Chi bộ được giao quản lý.'}</p>{unitsQuery.isError && <p role="alert" className="text-sm text-destructive">Không tải được danh sách Chi bộ. Hãy làm mới phiên đăng nhập hoặc kiểm tra quyền và phạm vi quản lý.</p>}</div>
        <div className="space-y-2"><Label htmlFor="campaign-datetime-range">Khoảng thời gian <span className="text-destructive">*</span></Label><DateTimeRangePicker id="campaign-datetime-range" aria-label="Khoảng ngày giờ đợt cập nhật" value={{ from: start || undefined, to: end || undefined }} onChange={(range) => { setStart(range?.from ?? ''); setEnd(range?.to ?? '') }} disabled={!canEditConfiguration} required clearable={false}/></div>{start && end && !validDates && <p role="alert" className="text-sm text-destructive">Thời điểm kết thúc phải sau thời điểm bắt đầu.</p>}
      </div>
      <div className="space-y-3"><div><h3 className="text-sm font-semibold">Các trường được phép đề nghị cập nhật</h3><p className="mt-1 text-xs text-muted-foreground">Chỉ chọn được những thông tin hệ thống hỗ trợ. Quyền và phạm vi sẽ được kiểm tra khi tạo đợt.</p></div>
        <div className="space-y-4">{fieldGroups.map((group) => <fieldset key={group.label} className="space-y-2"><legend className="mb-2 text-sm font-medium">{group.label}</legend><div className="grid gap-2 sm:grid-cols-2">{group.fields.map(([field, label]) => <label key={field} className={`flex min-h-10 items-center gap-3 rounded-md border px-3 py-2 text-sm ${canEditConfiguration ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}><Checkbox checked={selected.includes(field)} disabled={!canEditConfiguration} onCheckedChange={(checked) => toggle(field, checked === true)} aria-label={`Cho phép đề nghị thay đổi ${label}`}/><span>{label}</span></label>)}</div></fieldset>)}</div>
        <p className="rounded-md bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">Không thể mở quyền tự sửa ngày vào Đảng, ngày chính thức, trạng thái Đảng viên, Chi bộ, Tổ sinh hoạt, chức vụ, nhiệm kỳ hoặc phân quyền.</p>
      </div>
      {dotChiDuocXem && <p className="rounded-md bg-muted/60 p-3 text-sm text-muted-foreground">Đợt đang mở: chỉ có thể đổi tên và mô tả; phạm vi, thời hạn và danh sách trường được giữ nguyên.</p>}
      {initialItem?.trangThai === 'CHUA_BAT_DAU' && !canEditConfiguration && <p className="rounded-md bg-muted/60 p-3 text-sm text-muted-foreground">Đợt đã có yêu cầu gửi: không thể đổi phạm vi, thời hạn hoặc danh sách trường.</p>}
      <Card className="gap-0 py-0"><CardContent className="space-y-2 p-4"><h3 className="text-sm font-semibold">Tóm tắt đợt</h3><p className="text-sm">{name.trim() || 'Chưa nhập tên đợt'}</p><p className="text-sm text-muted-foreground">{unitId ? units.find((item) => item.value === unitId)?.label : canOpenWholeScope ? 'Toàn hệ thống' : 'Chưa chọn Chi bộ'}</p><p className="text-sm text-muted-foreground">{start && end && validDates ? `${dateTime(new Date(start).toISOString())} – ${dateTime(new Date(end).toISOString())}` : 'Chưa xác định thời gian'}</p><p className="text-sm text-muted-foreground">{selected.length} trường được mở</p></CardContent></Card>
    </SheetBody>
    <SheetFooter className="border-t px-4 py-3 sm:px-5 sm:py-4">
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
        <Button variant="outline" className="min-h-11 whitespace-normal leading-tight sm:mr-auto" disabled={create.isPending} onClick={() => setResetConfirmOpen(true)}>Đặt lại biểu mẫu</Button>
        <Button variant="outline" className="min-h-11 whitespace-normal leading-tight" disabled={create.isPending} onClick={() => onOpenChange(false)}>Hủy</Button>
        {initialItem ? <Button className="col-span-2 min-h-11 whitespace-normal leading-tight sm:col-span-1" disabled={!canSubmit} onClick={() => create.mutate('draft')}><Pencil/>{create.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}</Button> : <>
          <Button variant="outline" className="min-h-11 whitespace-normal leading-tight" disabled={!canSubmit} onClick={() => setConfirmMode('draft')}><Plus/>Lưu bản nháp</Button>
          <Button className="min-h-11 whitespace-normal leading-tight" disabled={!canSubmit || !validActivationTime} onClick={() => setConfirmMode('activate')}><Play/>Lưu và kích hoạt</Button>
        </>}
      </div>
      {!initialItem && validDates && !validActivationTime && <p className="w-full text-xs text-destructive sm:text-right">Không thể kích hoạt đợt đã hết thời gian. Hãy chọn thời điểm kết thúc trong tương lai.</p>}
    </SheetFooter>
    {!initialItem && <AlertDialog open={Boolean(confirmMode)} onOpenChange={(isOpen) => { if (!isOpen && !create.isPending) setConfirmMode(null) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirmMode === 'activate' ? 'Xác nhận lưu và kích hoạt' : 'Xác nhận lưu bản nháp'}</AlertDialogTitle><AlertDialogDescription>{confirmMode === 'activate' ? <>Hệ thống sẽ kiểm tra quyền, phạm vi, thời hạn và đợt bị trùng rồi tạo và kích hoạt <strong>{name.trim()}</strong> trong cùng một giao dịch. Nếu có lỗi, đợt sẽ không được lưu.</> : <>Đợt <strong>{name.trim()}</strong> sẽ được lưu ở trạng thái Bản nháp, chưa tiếp nhận yêu cầu. Bạn có thể chỉnh sửa hoặc kích hoạt sau.</>}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={create.isPending}>Quay lại biểu mẫu</AlertDialogCancel><Button type="button" disabled={create.isPending} onClick={() => { if (confirmMode) create.mutate(confirmMode) }}>{create.isPending ? 'Đang xử lý…' : confirmMode === 'activate' ? 'Lưu và kích hoạt' : 'Lưu bản nháp'}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>}
    <AlertDialog open={resetConfirmOpen} onOpenChange={(isOpen) => { if (!create.isPending) setResetConfirmOpen(isOpen) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Đặt lại biểu mẫu?</AlertDialogTitle><AlertDialogDescription>Các giá trị bạn đang nhập sẽ bị xóa và khôi phục theo dữ liệu ban đầu.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={create.isPending}>Tiếp tục nhập</AlertDialogCancel><AlertDialogAction disabled={create.isPending} onClick={(event) => { event.preventDefault(); resetValues() }}>Đặt lại biểu mẫu</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </SheetContent></Sheet>
}
