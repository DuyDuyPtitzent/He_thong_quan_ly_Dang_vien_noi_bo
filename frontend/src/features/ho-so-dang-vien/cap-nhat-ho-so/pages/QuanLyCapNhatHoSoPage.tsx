import { normalizeApiError } from '@/core/api/client'
import { useAuth } from '@/core/auth/auth-context'
import { OrganizationUnitPicker,type OrganizationUnitChoice } from '@/shared/components/OrganizationUnitPicker'
import { PageHeader } from '@/shared/components/PageHeader'
import { DateRangePicker } from '@/shared/components/date-time'
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle } from '@/shared/components/ui/alert-dialog'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Card,CardContent } from '@/shared/components/ui/card'
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger } from '@/shared/components/ui/dropdown-menu'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/shared/components/ui/select'
import { Table,TableActionCell,TableActionHead,TableBody,TableCell,TableHead,TableHeader,TableRow } from '@/shared/components/ui/table'
import { Tabs,TabsContent,TabsList,TabsTrigger } from '@/shared/components/ui/tabs'
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query'
import { CalendarClock,CalendarDays,Check,Clock3,Eye,ListFilter,MoreHorizontal,Pencil,Play,Plus,RefreshCw,Search,Square,Trash2 } from 'lucide-react'
import { useMemo,useState } from 'react'
import { toast } from 'sonner'
import { capNhatHoSoApi } from '../api/cap-nhat-ho-so.api'
import { DanhSachChoDuyet } from '../components/DanhSachChoDuyet'
import { ChiTietDotCapNhatDialog } from '../components/ChiTietDotCapNhatDialog'
import { TaoDotCapNhatSheet } from '../components/TaoDotCapNhatSheet'
import { StatButton,StatusBadge } from '../components/TrangThaiVaThongKeCapNhat'
import { dateTime,type DieuHuongBoLocDuyet,type FilterState,pageSizes,type RequestFilter,stateOf,statusText } from '../services/hien-thi-cap-nhat-ho-so'
import type { DotCapNhatHoSo } from '../types/cap-nhat-ho-so.types'

export function QuanLyCapNhatHoSoPage() {
  const cacQuyen = useAuth().taiKhoan?.quyenDangHoatDong ?? []
  const canOpen = cacQuyen.includes('HO_SO_CA_NHAN_MO_DOT_CAP_NHAT')
  const canList = cacQuyen.includes('HO_SO_CA_NHAN_XEM_YEU_CAU_CAP_NHAT')
  const canDecide = cacQuyen.includes('HO_SO_CA_NHAN_DUYET_CAP_NHAT')
  const client = useQueryClient()
  const [activeTab, setActiveTab] = useState(canOpen ? 'campaigns' : 'requests')
  const cacDotCapNhat = useQuery({ queryKey: ['update-windows'], queryFn: capNhatHoSoApi.cacDotCapNhat, enabled: canOpen, retry: false })
  const unitsQuery = useQuery({ queryKey: ['update-window-units'], queryFn: capNhatHoSoApi.updateUnits, enabled: canOpen, retry: false })
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [status, setStatus] = useState<FilterState>('ALL')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [createOpen, setCreateOpen] = useState(false)
  const [editItem, setEditItem] = useState<DotCapNhatHoSo | null>(null)
  const [selected, setSelected] = useState<DotCapNhatHoSo | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [dieuHuongBoLocDuyet, datDieuHuongBoLocDuyet] = useState<DieuHuongBoLocDuyet>(null)
  const [pendingAction, setPendingAction] = useState<{ type: 'activate' | 'finish' | 'delete'; item: DotCapNhatHoSo } | null>(null)
  const thaoTacDotCapNhat = useMutation({
    mutationFn: ({ type, item }: { type: 'activate' | 'finish' | 'delete'; item: DotCapNhatHoSo }) => type === 'activate'
      ? capNhatHoSoApi.kichHoatDotCapNhat(item.ma)
      : type === 'finish' ? capNhatHoSoApi.ketThucDotCapNhat(item.ma) : capNhatHoSoApi.xoaDotCapNhat(item.ma),
    onSuccess: async (_result, { type, item }) => {
      setPendingAction(null)
      await Promise.all([client.invalidateQueries({ queryKey: ['update-windows'] }), client.invalidateQueries({ queryKey: ['update-window-stats', item.ma] })])
      toast.success(type === 'activate' ? 'Đợt cập nhật đã được kích hoạt.' : type === 'finish' ? 'Đợt cập nhật đã kết thúc.' : 'Bản nháp đã được xóa.')
    },
    onError: (error) => toast.error(normalizeApiError(error).message || 'Không thể thực hiện thao tác với đợt cập nhật.'),
  })
  const now = Date.now()
  const all = cacDotCapNhat.data ?? []
  const stats = { ALL: all.length, BAN_NHAP: all.filter((item) => stateOf(item, now) === 'BAN_NHAP').length, DANG_MO: all.filter((item) => stateOf(item, now) === 'DANG_MO').length, CHUA_BAT_DAU: all.filter((item) => stateOf(item, now) === 'CHUA_BAT_DAU').length, DA_KET_THUC: all.filter((item) => stateOf(item, now) === 'DA_KET_THUC').length }
  const unitOptions: OrganizationUnitChoice[] = (unitsQuery.data?.donVi ?? []).map((unit) => ({ value: unit.ma, label: unit.ten ?? unit.maDinhDanh ?? 'Đơn vị chưa có tên', keywords: unit.maDinhDanh ?? '' }))
  const filtered = useMemo(() => {
    const query = search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLocaleLowerCase('vi-VN').trim()
    return all.filter((item) => {
      const name = item.ten.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLocaleLowerCase('vi-VN')
      const matchesName = !query || name.includes(query)
      const matchesUnit = !unitFilter || item.maDonVi === unitFilter
      const matchesStatus = status === 'ALL' || stateOf(item, now) === status
      const start = new Date(item.ngayBatDau).getTime()
      const matchesFrom = !from || start >= new Date(`${from}T00:00:00`).getTime()
      const matchesTo = !to || start <= new Date(`${to}T23:59:59.999`).getTime()
      return matchesName && matchesUnit && matchesStatus && matchesFrom && matchesTo
    }).sort((a, b) => new Date(b.ngayBatDau).getTime() - new Date(a.ngayBatDau).getTime())
  }, [all, search, unitFilter, status, from, to, now])
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  const resetFilters = () => { setSearch(''); setUnitFilter(''); setStatus('ALL'); setFrom(''); setTo(''); setPage(1) }
  const setFilter = (next: FilterState) => { setStatus(next); setPage(1) }
  const openRequestsForDotHoc = (dotHoc: string, requestStatus: RequestFilter) => {
    datDieuHuongBoLocDuyet({ dotHoc, status: requestStatus, revision: Date.now() })
    setActiveTab('requests')
    setDetailsOpen(false)
  }
  const refresh = async () => {
    if (activeTab === 'requests') {
      await client.invalidateQueries({ queryKey: ['profile-update-review-queue'] })
      toast.success('Danh sách yêu cầu đã được làm mới.')
      return
    }
    await Promise.all([cacDotCapNhat.refetch(), unitsQuery.refetch()])
    toast.success('Danh sách đợt cập nhật đã được làm mới.')
  }

  if (!canOpen && !canList && !canDecide) return <main className="min-w-0 space-y-5 pb-8"><PageHeader title="Quản lý đợt cập nhật hồ sơ" description="Quản lý thời gian mở quyền, phạm vi áp dụng và các trường thông tin Đảng viên được phép đề nghị cập nhật."/><Card className="gap-0 py-0"><CardContent className="p-6 text-sm text-muted-foreground">Bạn chưa được cấp quyền quản lý đợt hoặc xử lý yêu cầu cập nhật trong phạm vi nào.</CardContent></Card></main>

  return <main className="min-w-0 space-y-5 pb-8">
    <PageHeader title="Quản lý đợt cập nhật hồ sơ" description="Quản lý thời gian mở quyền, phạm vi áp dụng và các trường thông tin Đảng viên được phép đề nghị cập nhật."
      actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void refresh()} disabled={cacDotCapNhat.isFetching}><RefreshCw className={cacDotCapNhat.isFetching ? 'animate-spin' : ''}/>Làm mới</Button>{canOpen && activeTab === 'campaigns' && <Button onClick={() => { setEditItem(null); setCreateOpen(true) }}><Plus/>Tạo đợt cập nhật</Button>}</div>}/>
    <Tabs value={activeTab} onValueChange={setActiveTab} className="min-w-0 space-y-5">
      <TabsList variant="line" className="h-auto w-full justify-start gap-2 overflow-x-auto rounded-none border-b bg-transparent p-0">
        {canOpen && <TabsTrigger value="campaigns" className="min-h-11 flex-none px-4">Quản lý đợt cập nhật</TabsTrigger>}
        {(canList || canDecide) && <TabsTrigger value="requests" className="min-h-11 flex-none px-4">Yêu cầu đang chờ xử lý</TabsTrigger>}
      </TabsList>
      {canOpen && <TabsContent value="campaigns" className="mt-0 space-y-5">
      {cacDotCapNhat.isPending ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{['Tổng số đợt', 'Bản nháp', 'Đang mở', 'Sắp diễn ra', 'Đã kết thúc'].map((label) => <Card key={label}><CardContent className="p-5"><p className="text-sm text-muted-foreground">{label}</p><div className="mt-3 h-7 w-14 animate-pulse rounded bg-muted"/></CardContent></Card>)}</div> : cacDotCapNhat.isError ? <Card className="gap-0 py-0"><CardContent className="p-5 text-sm text-destructive" role="alert">Không tải được danh sách đợt trong phạm vi của bạn.</CardContent></Card> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatButton label="Tổng số đợt" value={stats.ALL} icon={<CalendarDays/>} active={status === 'ALL'} onClick={() => setFilter('ALL')}/>
        <StatButton label="Bản nháp" value={stats.BAN_NHAP} icon={<Pencil/>} active={status === 'BAN_NHAP'} onClick={() => setFilter('BAN_NHAP')}/>
        <StatButton label="Đang mở" value={stats.DANG_MO} icon={<Clock3/>} active={status === 'DANG_MO'} onClick={() => setFilter('DANG_MO')}/>
        <StatButton label="Sắp diễn ra" value={stats.CHUA_BAT_DAU} icon={<CalendarClock/>} active={status === 'CHUA_BAT_DAU'} onClick={() => setFilter('CHUA_BAT_DAU')}/>
        <StatButton label="Đã kết thúc" value={stats.DA_KET_THUC} icon={<Check/>} active={status === 'DA_KET_THUC'} onClick={() => setFilter('DA_KET_THUC')}/>
      </div>}
      <Card className="gap-0 py-0"><CardContent className="space-y-4 p-4 md:p-5"><div className="flex flex-col gap-3 xl:flex-row xl:items-end"><div className="min-w-0 flex-1 space-y-2"><Label htmlFor="campaign-search">Tìm theo tên đợt</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input id="campaign-search" className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Nhập tên đợt cập nhật…"/></div></div><div className="min-w-0 space-y-2 xl:w-64"><Label>Đơn vị tổ chức</Label><OrganizationUnitPicker label="Lọc theo đơn vị tổ chức" options={unitOptions} value={unitFilter} onValueChange={(value) => { setUnitFilter(value); setPage(1) }} allOption={{ value: '', label: 'Tất cả đơn vị' }} placeholder="Tất cả đơn vị"/></div><div className="min-w-0 space-y-2 sm:w-52"><Label htmlFor="campaign-status">Trạng thái</Label><Select value={status} onValueChange={(value) => setFilter(value as FilterState)}><SelectTrigger id="campaign-status"><SelectValue/></SelectTrigger><SelectContent>{Object.entries(statusText).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div><div className="min-w-0 space-y-2 sm:w-64"><Label htmlFor="campaign-range">Khoảng thời gian</Label><DateRangePicker id="campaign-range" aria-label="Lọc đợt theo khoảng ngày" value={{ from: from || undefined, to: to || undefined }} onChange={(range) => { setFrom(range?.from ?? ""); setTo(range?.to ?? ""); setPage(1) }}/></div><Button variant="outline" onClick={resetFilters}><ListFilter/>Đặt lại bộ lọc</Button></div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"><span>{filtered.length} đợt phù hợp · {statusText[status]}</span><span>Thống kê được tính từ danh sách trong phạm vi quản lý của bạn.</span></div>
      </CardContent></Card>
      <Card className="min-w-0 gap-0 py-0"><CardContent className="space-y-4 p-0"><div className="overflow-x-auto rounded-lg"><Table className="min-w-[1100px]"><TableHeader><TableRow><TableHead className="w-14">STT</TableHead><TableHead className="min-w-52">Tên đợt cập nhật</TableHead><TableHead className="min-w-40">Đơn vị tổ chức</TableHead><TableHead className="min-w-40">Thời gian bắt đầu</TableHead><TableHead className="min-w-40">Thời gian kết thúc</TableHead><TableHead className="w-28 text-center">Số trường mở</TableHead><TableHead className="w-32">Trạng thái</TableHead><TableActionHead className="w-20 text-center">Thao tác</TableActionHead></TableRow></TableHeader>
        <TableBody>{cacDotCapNhat.isPending ? <TableRow><TableCell colSpan={8} className="h-32 text-center text-muted-foreground">Đang tải danh sách đợt…</TableCell></TableRow> : cacDotCapNhat.isError ? <TableRow><TableCell colSpan={8} className="h-32 text-center text-destructive">Có lỗi khi tải dữ liệu.</TableCell></TableRow> : visible.length === 0 ? <TableRow><TableCell colSpan={8} className="h-36 text-center"><div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground"><CalendarDays className="size-6"/><span>{all.length ? 'Không có đợt nào phù hợp với bộ lọc.' : 'Chưa có đợt cập nhật nào trong phạm vi quản lý.'}</span>{(search || unitFilter || status !== 'ALL' || from || to) && <Button variant="link" onClick={resetFilters}>Đặt lại bộ lọc</Button>}</div></TableCell></TableRow> : visible.map((item, index) => {
          const currentStatus = stateOf(item, now)
          const canEditItem = currentStatus === 'BAN_NHAP' || currentStatus === 'DANG_MO' || (currentStatus === 'CHUA_BAT_DAU' && item.soYeuCau === 0)
          return <TableRow key={item.ma}><TableCell>{(page - 1) * pageSize + index + 1}</TableCell><TableCell className="whitespace-normal font-medium">{item.ten}</TableCell><TableCell className="whitespace-normal">{item.tenDonVi ?? 'Toàn hệ thống'}</TableCell><TableCell>{dateTime(item.ngayBatDau)}</TableCell><TableCell>{dateTime(item.ngayKetThuc)}</TableCell><TableCell className="text-center"><Badge variant="outline">{item.cacTruongDuocPhep.length}</Badge></TableCell><TableCell><StatusBadge item={item}/></TableCell><TableActionCell className="text-center"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Thao tác: ${item.ten}`}><MoreHorizontal/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => { setSelected(item); setDetailsOpen(true) }}><Eye/>Xem chi tiết</DropdownMenuItem>
            {canEditItem && <DropdownMenuItem onSelect={() => { setEditItem(item); setCreateOpen(true) }}><Pencil/>Chỉnh sửa</DropdownMenuItem>}
            {currentStatus === 'BAN_NHAP' && <DropdownMenuItem onSelect={() => setPendingAction({ type: 'activate', item })}><Play/>Kích hoạt đợt</DropdownMenuItem>}
            {(currentStatus === 'CHUA_BAT_DAU' || currentStatus === 'DANG_MO') && <DropdownMenuItem onSelect={() => setPendingAction({ type: 'finish', item })}><Square/>Kết thúc đợt</DropdownMenuItem>}
            {currentStatus === 'BAN_NHAP' && <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setPendingAction({ type: 'delete', item })}><Trash2/>Xóa đợt</DropdownMenuItem>}
          </DropdownMenuContent></DropdownMenu></TableActionCell></TableRow>
        })}</TableBody>
      </Table></div>
      {filtered.length > 0 && <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Đang xem {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} trong {filtered.length} đợt</p><div className="flex flex-wrap items-center gap-2"><Label htmlFor="campaign-page-size" className="text-sm text-muted-foreground">Số dòng</Label><Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1) }}><SelectTrigger id="campaign-page-size" className="w-20"><SelectValue/></SelectTrigger><SelectContent>{pageSizes.map((size) => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}</SelectContent></Select><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Trước</Button><span className="min-w-20 text-center text-sm">Trang {page}/{pages}</span><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((current) => Math.min(pages, current + 1))}>Sau</Button></div></div>}
      </CardContent></Card>
      </TabsContent>}
      {(canList || canDecide) && <TabsContent value="requests" className="mt-0"><DanhSachChoDuyet filterJump={dieuHuongBoLocDuyet}/></TabsContent>}
    </Tabs>
    <TaoDotCapNhatSheet open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) setEditItem(null) }} canOpen={canOpen} initialItem={editItem} onSaved={() => void client.invalidateQueries({ queryKey: ['update-windows'] })}/>
    <ChiTietDotCapNhatDialog item={selected} open={detailsOpen} onOpenChange={setDetailsOpen} canViewRequests={canList || canDecide} onViewRequests={openRequestsForDotHoc}/>
    <AlertDialog open={Boolean(pendingAction)} onOpenChange={(open) => { if (!open && !thaoTacDotCapNhat.isPending) setPendingAction(null) }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{pendingAction?.type === 'activate' ? 'Xác nhận kích hoạt đợt' : pendingAction?.type === 'finish' ? 'Xác nhận kết thúc đợt' : 'Xác nhận xóa bản nháp'}</AlertDialogTitle>
          <AlertDialogDescription>{pendingAction?.type === 'activate' ? <><strong>{pendingAction.item.ten}</strong><br/>Phạm vi: {pendingAction.item.tenDonVi ?? 'Toàn hệ thống'}<br/>Thời gian: {dateTime(pendingAction.item.ngayBatDau)} – {dateTime(pendingAction.item.ngayKetThuc)}<br/>{pendingAction.item.cacTruongDuocPhep.length} trường được mở. Sau khi kích hoạt, đợt sẽ tiếp nhận yêu cầu theo thời hạn đã chọn.</> : pendingAction?.type === 'finish' ? <>Kết thúc đợt <strong>{pendingAction.item.ten}</strong> sẽ dừng tiếp nhận yêu cầu mới. Các yêu cầu đã gửi vẫn được giữ nguyên để Chi bộ tiếp tục xử lý.</> : <>Bản nháp <strong>{pendingAction?.item.ten}</strong> sẽ bị xóa. Chỉ xóa được khi chưa có yêu cầu phát sinh và không có lịch sử cần bảo toàn.</>}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel disabled={thaoTacDotCapNhat.isPending}>Hủy</AlertDialogCancel><AlertDialogAction disabled={thaoTacDotCapNhat.isPending} onClick={(event) => { event.preventDefault(); if (pendingAction) thaoTacDotCapNhat.mutate(pendingAction) }}>{thaoTacDotCapNhat.isPending ? 'Đang xử lý…' : pendingAction?.type === 'activate' ? 'Kích hoạt đợt' : pendingAction?.type === 'finish' ? 'Kết thúc đợt' : 'Xóa bản nháp'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>
}
