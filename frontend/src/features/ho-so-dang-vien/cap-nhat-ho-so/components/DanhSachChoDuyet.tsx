import { normalizeApiError } from '@/core/api/client'
import { useAuth } from '@/core/auth/auth-context'
import { OrganizationUnitPicker,type OrganizationUnitChoice } from '@/shared/components/OrganizationUnitPicker'
import { RichTextContent } from '@/shared/components/RichTextContent'
import { RichTextEditor } from '@/shared/components/RichTextEditor'
import { DateRangePicker } from '@/shared/components/date-time'
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle } from '@/shared/components/ui/alert-dialog'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Card,CardContent } from '@/shared/components/ui/card'
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from '@/shared/components/ui/dialog'
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger } from '@/shared/components/ui/dropdown-menu'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/shared/components/ui/select'
import { Table,TableActionCell,TableActionHead,TableBody,TableCell,TableHead,TableHeader,TableRow } from '@/shared/components/ui/table'
import { hasRichTextContent,sanitizeRichTextHtml } from '@/shared/lib/rich-text'
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query'
import { Check,CircleAlert,Clock3,Eye,ListFilter,MoreHorizontal,Search,ShieldCheck,X } from 'lucide-react'
import { useEffect,useState } from 'react'
import { toast } from 'sonner'
import { capNhatHoSoApi } from '../api/cap-nhat-ho-so.api'
import { StatButton } from '../components/TrangThaiVaThongKeCapNhat'
import { dateTime,type DieuHuongBoLocDuyet,fieldLabels,formatRequestValue,type RequestFilter,requestFilterText,requestPageSizes,requestStatus,requestStatusVariant } from '../services/hien-thi-cap-nhat-ho-so'
import type { YeuCauCapNhatHoSo } from '../types/cap-nhat-ho-so.types'

export function DanhSachChoDuyet({ filterJump }: { filterJump: DieuHuongBoLocDuyet }) {
  const cacQuyen = useAuth().taiKhoan?.quyenDangHoatDong ?? []
  const canList = cacQuyen.includes('HO_SO_CA_NHAN_XEM_YEU_CAU_CAP_NHAT')
  const canDecide = cacQuyen.includes('HO_SO_CA_NHAN_DUYET_CAP_NHAT')
  const client = useQueryClient()
  const [status, setStatus] = useState<RequestFilter>(filterJump?.status ?? 'CHO_DUYET')
  const [search, setSearch] = useState('')
  const [unit, setUnit] = useState('')
  const [dotHoc, setDotHoc] = useState(filterJump?.dotHoc ?? '')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [selected, setSelected] = useState<YeuCauCapNhatHoSo | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [yeuCauCanDuyet, datYeuCauCanDuyet] = useState<YeuCauCapNhatHoSo | null>(null)
  const [yeuCauCanTuChoi, datYeuCauCanTuChoi] = useState<YeuCauCapNhatHoSo | null>(null)
  const [lyDoTuChoi, datLyDoTuChoi] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])
  const queryParams = { maDotCapNhat: dotHoc || undefined, maDonViDuyet: unit || undefined, trangThai: status === 'ALL' ? undefined : status, tuKhoa: debouncedSearch || undefined, tuNgay: from || undefined, denNgay: to || undefined, trang: page, gioiHan: pageSize }
  const query = useQuery({ queryKey: ['profile-update-review-queue', queryParams], queryFn: () => capNhatHoSoApi.cacYeuCauCanDuyet(queryParams), enabled: canList || canDecide, retry: false })
  useEffect(() => {
    if (!filterJump) return
    setDotHoc(filterJump.dotHoc)
    setStatus(filterJump.status)
    setSearch('')
    setUnit('')
    setFrom('')
    setTo('')
    setPage(1)
  }, [filterJump?.revision])
  const rows = query.data?.duLieu ?? []
  const stats = query.data?.thongKe ?? { tongYeuCau: 0, choXuLy: 0, daPheDuyet: 0, daTuChoi: 0, daHuy: 0 }
  const queueError = query.isError ? normalizeApiError(query.error) : null
  const units: OrganizationUnitChoice[] = (query.data?.boLoc.donVi ?? []).map((item) => ({ value: item.ma, label: item.ten, keywords: item.ma }))
  const cacDotHoc = (query.data?.boLoc.dotCapNhat ?? []).map((item) => [item.ma, item.ten] as const)
  const total = query.data?.phanTrang.tongSo ?? 0
  const pages = Math.max(1, query.data?.phanTrang.tongTrang ?? 0)
  const visible = rows
  useEffect(() => { if (query.data && page > pages) setPage(pages) }, [page, pages, query.data])
  const resetFilters = () => { setSearch(''); setUnit(''); setDotHoc(''); setStatus('CHO_DUYET'); setFrom(''); setTo(''); setPage(1) }
  const selectStatus = (next: RequestFilter) => { setStatus(next); setPage(1) }
  const pheDuyet = useMutation({ mutationFn: (id: string) => capNhatHoSoApi.duyetYeuCauCapNhat(id), onSuccess: async () => { datYeuCauCanDuyet(null); setDetailOpen(false); await client.invalidateQueries({ queryKey: ['profile-update-review-queue'] }); toast.success('Yêu cầu đã được phê duyệt.') }, onError: (error) => toast.error(normalizeApiError(error).message || 'Không thể phê duyệt yêu cầu trong phạm vi hiện tại.') })
  const tuChoi = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => capNhatHoSoApi.tuChoiYeuCauCapNhat(id, reason), onSuccess: async () => { datYeuCauCanTuChoi(null); setDetailOpen(false); datLyDoTuChoi(''); await client.invalidateQueries({ queryKey: ['profile-update-review-queue'] }); toast.success('Yêu cầu đã bị từ chối.') }, onError: (error) => toast.error(normalizeApiError(error).message || 'Không thể từ chối yêu cầu trong phạm vi hiện tại.') })
  const openDetails = (item: YeuCauCapNhatHoSo) => { setSelected(item); setDetailOpen(true) }
  const batDauTuChoi = (item: YeuCauCapNhatHoSo) => { datYeuCauCanTuChoi(item); datLyDoTuChoi('') }
  const isPending = (item: YeuCauCapNhatHoSo) => item.trangThai === 'CHO_DUYET'
  const openDotHoc = (item: YeuCauCapNhatHoSo) => cacDotHoc.find(([id]) => id === item.maDotCapNhat)?.[1] ?? item.maDotCapNhat
  const fieldCount = (item: YeuCauCapNhatHoSo) => Object.keys(item.giaTriDeNghi ?? {}).length + Number(item.coAnhDaiDienDuocDeNghi)
  if (!canList && !canDecide) return null
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatButton label="Tổng yêu cầu" value={query.isError ? '—' : query.isPending ? '…' : stats.tongYeuCau} icon={<ShieldCheck/>} active={status === 'ALL'} onClick={() => selectStatus('ALL')} disabled={query.isError || query.isPending}/>
      <StatButton label="Chờ xử lý" value={query.isError ? '—' : query.isPending ? '…' : stats.choXuLy} icon={<Clock3/>} active={status === 'CHO_DUYET'} onClick={() => selectStatus('CHO_DUYET')} disabled={query.isError || query.isPending}/>
      <StatButton label="Đã phê duyệt" value={query.isError ? '—' : query.isPending ? '…' : stats.daPheDuyet} icon={<Check/>} active={status === 'DA_DUYET'} onClick={() => selectStatus('DA_DUYET')} disabled={query.isError || query.isPending}/>
      <StatButton label="Đã từ chối" value={query.isError ? '—' : query.isPending ? '…' : stats.daTuChoi} icon={<X/>} active={status === 'DA_TU_CHOI'} onClick={() => selectStatus('DA_TU_CHOI')} disabled={query.isError || query.isPending}/>
    </div>
    <Card className="gap-0 py-0"><CardContent className="space-y-4 p-4 md:p-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(15rem,1.5fr)_minmax(12rem,1fr)_minmax(12rem,1fr)_minmax(10rem,.8fr)_minmax(10rem,.8fr)_auto] xl:items-end">
        <div className="min-w-0 space-y-2"><Label htmlFor="request-search">Tìm theo họ tên hoặc mã hồ sơ</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input id="request-search" className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Nhập họ tên hoặc mã hồ sơ…"/></div></div>
        <div className="min-w-0 space-y-2"><Label>Chi bộ</Label><OrganizationUnitPicker label="Lọc theo Chi bộ" options={units} value={unit} onValueChange={(value) => { setUnit(value); setPage(1) }} allOption={{ value: '', label: 'Tất cả Chi bộ' }} placeholder="Tất cả Chi bộ"/></div>
        <div className="min-w-0 space-y-2"><Label htmlFor="request-campaign">Đợt cập nhật</Label><Select searchable value={dotHoc || 'ALL'} onValueChange={(value) => { setDotHoc(value === 'ALL' ? '' : value); setPage(1) }}><SelectTrigger id="request-campaign"><SelectValue placeholder="Tất cả đợt"/></SelectTrigger><SelectContent><SelectItem value="ALL">Tất cả đợt</SelectItem>{cacDotHoc.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent></Select></div>
        <div className="min-w-0 space-y-2"><Label htmlFor="request-status">Trạng thái</Label><Select value={status} onValueChange={(value) => selectStatus(value as RequestFilter)}><SelectTrigger id="request-status"><SelectValue/></SelectTrigger><SelectContent>{Object.entries(requestFilterText).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
        <div className="min-w-0 space-y-2"><Label htmlFor="request-range">Khoảng ngày gửi</Label><DateRangePicker id="request-range" aria-label="Lọc yêu cầu theo khoảng ngày gửi" value={{ from: from || undefined, to: to || undefined }} onChange={(range) => { setFrom(range?.from ?? ""); setTo(range?.to ?? ""); setPage(1) }}/></div>
        <Button variant="outline" className="min-h-10" onClick={resetFilters}><ListFilter/>Đặt lại bộ lọc</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"><span>{total} yêu cầu phù hợp · {requestFilterText[status]}</span><span>Danh sách và số liệu được tính trên toàn bộ yêu cầu trong phạm vi được giao.</span></div>
    </CardContent></Card>
    <Card className="min-w-0 gap-0 py-0"><CardContent className="space-y-4 p-0"><div className="overflow-x-auto rounded-lg"><Table className="min-w-[1100px]"><TableHeader><TableRow><TableHead className="w-14">STT</TableHead><TableHead className="min-w-52">Họ và tên</TableHead><TableHead className="min-w-40">Chi bộ</TableHead><TableHead className="min-w-52">Đợt cập nhật</TableHead><TableHead className="min-w-40">Thời gian gửi</TableHead><TableHead className="w-32 text-center">Số trường thay đổi</TableHead><TableHead className="w-32">Trạng thái</TableHead><TableActionHead className="w-20 text-center">Thao tác</TableActionHead></TableRow></TableHeader>
        <TableBody>{query.isPending ? <TableRow><TableCell colSpan={8} className="h-32 text-center text-muted-foreground">Đang tải yêu cầu…</TableCell></TableRow> : query.isError ? <TableRow><TableCell colSpan={8} className="h-40 text-center"><div role="alert" className="mx-auto flex max-w-2xl flex-col items-center gap-2 px-4 text-sm"><CircleAlert className="size-5 text-destructive"/><p className="font-medium text-destructive">{queueError?.message || 'Không thể tải danh sách yêu cầu.'}</p>{queueError?.status === 403 && <p className="text-muted-foreground">Vai trò đang chọn cần quyền xem hoặc duyệt yêu cầu và phạm vi phải bao gồm Chi bộ nhận yêu cầu.</p>}{(queueError?.status || queueError?.code || queueError?.correlationId) && <p className="text-xs text-muted-foreground">{[queueError.status ? `Mã HTTP ${queueError.status}` : null, queueError.code ? `Mã lỗi ${queueError.code}` : null, queueError.correlationId ? `Mã tra cứu ${queueError.correlationId}` : null].filter(Boolean).join(' · ')}</p>}<Button variant="outline" size="sm" onClick={() => void query.refetch()}>Thử tải lại</Button></div></TableCell></TableRow> : visible.length === 0 ? <TableRow><TableCell colSpan={8} className="h-36 text-center"><div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground"><CircleAlert className="size-6"/><span>{total ? 'Không có yêu cầu nào phù hợp với bộ lọc.' : 'Chưa có yêu cầu cập nhật trong phạm vi được giao.'}</span>{(search || unit || dotHoc || status !== 'CHO_DUYET' || from || to) && <Button variant="link" onClick={resetFilters}>Đặt lại bộ lọc</Button>}</div></TableCell></TableRow> : visible.map((item, index) => <TableRow key={item.ma}><TableCell>{(page - 1) * pageSize + index + 1}</TableCell><TableCell className="whitespace-normal font-medium">{item.hoSo?.hoVaTen ?? 'Hồ sơ Đảng viên'}<span className="mt-1 block text-xs font-normal text-muted-foreground">{item.hoSo?.maHoSoNoiBo ?? 'Chưa có mã hồ sơ'}</span></TableCell><TableCell className="whitespace-normal">{item.tenChiBo}</TableCell><TableCell className="whitespace-normal">{item.tenDotCapNhat ?? item.maDotCapNhat}</TableCell><TableCell>{dateTime(item.ngayTao)}</TableCell><TableCell className="text-center"><Badge variant="outline">{fieldCount(item)}</Badge></TableCell><TableCell><Badge variant={requestStatusVariant[item.trangThai]}>{requestStatus[item.trangThai]}</Badge></TableCell><TableActionCell className="text-center"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Thao tác yêu cầu của ${item.hoSo?.hoVaTen ?? item.ma}`}><MoreHorizontal/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => openDetails(item)}><Eye/>Xem chi tiết</DropdownMenuItem>{canDecide && isPending(item) && <><DropdownMenuItem onSelect={() => datYeuCauCanDuyet(item)}><Check/>Phê duyệt</DropdownMenuItem><DropdownMenuItem onSelect={() => batDauTuChoi(item)} className="text-destructive focus:text-destructive"><X/>Từ chối</DropdownMenuItem></>}</DropdownMenuContent></DropdownMenu></TableActionCell></TableRow>)}</TableBody>
      </Table></div>
      {total > 0 && <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Đang xem {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} trong {total} yêu cầu</p><div className="flex flex-wrap items-center gap-2"><Label htmlFor="request-page-size" className="text-sm text-muted-foreground">Số dòng</Label><Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1) }}><SelectTrigger id="request-page-size" className="w-20"><SelectValue/></SelectTrigger><SelectContent>{requestPageSizes.map((size) => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}</SelectContent></Select><Button variant="outline" size="sm" disabled={page <= 1 || query.isFetching} onClick={() => setPage((current) => Math.max(1, current - 1))}>Trước</Button><span className="min-w-20 text-center text-sm">Trang {page}/{pages}</span><Button variant="outline" size="sm" disabled={page >= pages || query.isFetching} onClick={() => setPage((current) => Math.min(pages, current + 1))}>Sau</Button></div></div>}
    </CardContent></Card>

    <Dialog open={detailOpen} onOpenChange={setDetailOpen}><DialogContent className="grid max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden p-0 sm:max-w-5xl"><DialogHeader className="border-b px-5 py-4 text-left"><DialogTitle>Chi tiết yêu cầu cập nhật</DialogTitle><DialogDescription>Đối chiếu thông tin hiện tại với nội dung được đề nghị.</DialogDescription></DialogHeader>{selected && <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-4"><dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3"><div><dt className="text-xs text-muted-foreground">Họ và tên</dt><dd className="mt-1 font-medium">{selected.hoSo?.hoVaTen ?? 'Hồ sơ Đảng viên'}</dd></div><div><dt className="text-xs text-muted-foreground">Mã hồ sơ</dt><dd className="mt-1">{selected.hoSo?.maHoSoNoiBo ?? 'Chưa cập nhật'}</dd></div><div><dt className="text-xs text-muted-foreground">Chi bộ</dt><dd className="mt-1">{selected.tenChiBo}</dd></div><div><dt className="text-xs text-muted-foreground">Đợt cập nhật</dt><dd className="mt-1">{openDotHoc(selected)}</dd></div><div><dt className="text-xs text-muted-foreground">Thời gian gửi</dt><dd className="mt-1">{dateTime(selected.ngayTao)}</dd></div><div><dt className="text-xs text-muted-foreground">Trạng thái</dt><dd className="mt-1"><Badge variant={requestStatusVariant[selected.trangThai]}>{requestStatus[selected.trangThai]}</Badge></dd></div></dl>
      <section className="space-y-2"><h3 className="font-semibold">Nội dung thay đổi</h3><div className="overflow-x-auto rounded-md border"><Table className="min-w-[720px]"><TableHeader><TableRow><TableHead className="w-14">STT</TableHead><TableHead>Trường thông tin</TableHead><TableHead>Giá trị hiện tại</TableHead><TableHead>Giá trị đề nghị</TableHead></TableRow></TableHeader><TableBody>{[...new Set([...Object.keys(selected.giaTriTruoc ?? {}), ...Object.keys(selected.giaTriDeNghi ?? {})])].map((key, index) => <TableRow key={key}><TableCell>{index + 1}</TableCell><TableCell>{fieldLabels[key] ?? key}</TableCell><TableCell className="max-w-72 whitespace-normal break-words">{formatRequestValue(selected.giaTriTruoc[key])}</TableCell><TableCell className="max-w-72 whitespace-normal break-words">{formatRequestValue(selected.giaTriDeNghi[key])}</TableCell></TableRow>)}{selected.coAnhDaiDienDuocDeNghi && <TableRow><TableCell colSpan={2}>Ảnh đại diện</TableCell><TableCell>Ảnh hiện tại</TableCell><TableCell>Ảnh mới được đính kèm</TableCell></TableRow>}</TableBody></Table></div></section>
      <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-md bg-muted/50 p-3 text-sm"><p className="font-medium">Người gửi</p><p className="mt-1 text-muted-foreground">{selected.nguoiGui ?? 'Đảng viên'}</p></div><div className="rounded-md bg-muted/50 p-3 text-sm"><p className="font-medium">Người xử lý</p><p className="mt-1 text-muted-foreground">{selected.tenNguoiXuLy ?? 'Chưa xử lý'}</p></div><div className="rounded-md bg-muted/50 p-3 text-sm"><p className="font-medium">Thời gian xử lý</p><p className="mt-1 text-muted-foreground">{selected.thoiDiemXuLy ? dateTime(selected.thoiDiemXuLy) : 'Chưa xử lý'}</p></div>{selected.lyDoXuLy && <div className="rounded-md bg-muted/50 p-3 text-sm sm:col-span-2"><p className="font-medium">Lý do xử lý</p><RichTextContent html={selected.lyDoXuLy} className="mt-1 text-muted-foreground"/></div>}</section>
      </div>}<div className="flex flex-col-reverse gap-2 border-t px-5 py-3 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setDetailOpen(false)}>Đóng</Button>{canDecide && selected && isPending(selected) && <><Button variant="destructive" onClick={() => batDauTuChoi(selected)}><X/>Từ chối</Button><Button onClick={() => datYeuCauCanDuyet(selected)}><Check/>Phê duyệt</Button></>}</div></DialogContent></Dialog>
    <AlertDialog open={Boolean(yeuCauCanDuyet)} onOpenChange={(open) => { if (!open) datYeuCauCanDuyet(null) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Xác nhận phê duyệt</AlertDialogTitle><AlertDialogDescription>Phê duyệt sẽ cập nhật {yeuCauCanDuyet ? fieldCount(yeuCauCanDuyet) : 0} trường vào hồ sơ chính thức. Thao tác này chỉ hoàn tất khi hệ thống xác nhận.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={pheDuyet.isPending}>Hủy</AlertDialogCancel><AlertDialogAction disabled={pheDuyet.isPending} onClick={(event) => { event.preventDefault(); if (yeuCauCanDuyet) pheDuyet.mutate(yeuCauCanDuyet.ma) }}>{pheDuyet.isPending ? 'Đang phê duyệt…' : 'Xác nhận phê duyệt'}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <Dialog open={Boolean(yeuCauCanTuChoi)} onOpenChange={(open) => { if (!open) datYeuCauCanTuChoi(null) }}><DialogContent className="sm:max-w-2xl"><DialogHeader><DialogTitle>Từ chối yêu cầu cập nhật</DialogTitle><DialogDescription>Hồ sơ chính thức sẽ được giữ nguyên. Vui lòng ghi rõ lý do để Đảng viên biết nội dung cần điều chỉnh.</DialogDescription></DialogHeader><RichTextEditor id="request-rejection-reason" label="Lý do từ chối" value={lyDoTuChoi} onChange={datLyDoTuChoi} mode="simple" required maxLength={1000} height={190} placeholder="Nhập lý do từ chối"/><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => datYeuCauCanTuChoi(null)}>Hủy</Button><Button variant="destructive" disabled={tuChoi.isPending || !hasRichTextContent(lyDoTuChoi) || sanitizeRichTextHtml(lyDoTuChoi).length > 1000} onClick={() => yeuCauCanTuChoi && tuChoi.mutate({ id: yeuCauCanTuChoi.ma, reason: lyDoTuChoi })}>{tuChoi.isPending ? 'Đang từ chối…' : 'Xác nhận từ chối'}</Button></div></DialogContent></Dialog>
  </div>
}
