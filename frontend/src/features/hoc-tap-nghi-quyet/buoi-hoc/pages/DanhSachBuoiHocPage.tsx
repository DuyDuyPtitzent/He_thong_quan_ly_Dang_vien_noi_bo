import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Clock3, Eye, Plus, RefreshCw, Search, UsersRound } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { normalizeApiError } from '@/core/api/client.ts'
import { useAuth } from '@/core/auth/auth-context.ts'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/shared/components/ui/breadcrumb.tsx'
import { PageHeader } from '@/shared/components/PageHeader.tsx'
import { StatisticCard } from '@/shared/components/StatisticCard.tsx'
import { DataTable, type DataColumn } from '@/shared/components/DataTable.tsx'
import { EmptyState } from '@/shared/components/EmptyState.tsx'
import { Button } from '@/shared/components/ui/button.tsx'
import { Input } from '@/shared/components/ui/input.tsx'
import { Label } from '@/shared/components/ui/label.tsx'
import { Card, CardContent } from '@/shared/components/ui/card.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select.tsx'
import { Badge } from '@/shared/components/ui/badge.tsx'
import { Skeleton } from '@/shared/components/ui/skeleton.tsx'
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from '@/shared/components/ui/pagination.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs.tsx'
import { toast } from 'sonner'
import { buoiHocApi } from '../api/buoi-hoc.api.ts'
import { dotHocApi } from '../../dot-hoc/api/dot-hoc.api.ts'
import { BieuMauBuoiHoc, type BieuMauBuoiHocSubmission } from '../components/BieuMauBuoiHoc.tsx'
import type { DotHoc, TomTatBuoiHoc } from '../../dot-hoc/types/dot-hoc.ts'
import { flattenUnits } from '../../dot-hoc/services/dinh-dang-dot-hoc.ts'
import { reconcileResponsibleAssignments } from '../services/bieu-mau-buoi-hoc.ts'

const permission = { buoi: 'HOC_TAP_NGHI_QUYET_BUOI_XEM', dot: 'HOC_TAP_NGHI_QUYET_DOT_XEM' }
const statusText: Record<string, string> = { NHAP: 'Bản nháp', DA_LEN_LICH: 'Sắp diễn ra', DANG_DIEN_RA: 'Đang diễn ra', DA_KET_THUC: 'Đã kết thúc', DA_HUY: 'Đã hủy' }
type Row = TomTatBuoiHoc & { dot?: DotHoc }

async function allPages<T>(load: (page: number, size: number) => Promise<{ duLieu: T[]; phanTrang: { tongSo: number } }>) {
  const size = 100
  const first = await load(1, size)
  const pages = Math.ceil(first.phanTrang.tongSo / size)
  const rest: Array<{ duLieu: T[]; phanTrang: { tongSo: number } }> = []
  for (let start = 2; start <= pages; start += 5) {
    rest.push(...await Promise.all(Array.from({ length: Math.min(5, pages - start + 1) }, (_, i) => load(start + i, size))))
  }
  return [...first.duLieu, ...rest.flatMap(result => result.duLieu)]
}

export function DanhSachBuoiHocPage() {
  const { taiKhoan } = useAuth()
  const perms = taiKhoan?.quyenDangHoatDong ?? []
  const can = (code:string) => perms.includes(code)
  const canSessions = perms.includes(permission.buoi)
  const canDotHocs = perms.includes(permission.dot)
  const assignment = taiKhoan?.maPhanCongVaiTroDangHoatDong
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const dotFromUrl = params.get('dotId') ?? 'all'
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [selectedId, setSelectedId] = useState('')
  const [sessionFormOpen,setBieuMauBuoiHocOpen]=useState(false)
  const [createDotHocId,setCreateDotHocId]=useState('')
  const queryClient=useQueryClient()
  useEffect(() => { const timer = window.setTimeout(() => { setSearch(query.trim()); setPage(1) }, 300); return () => window.clearTimeout(timer) }, [query])
  const campaigns = useQuery({ queryKey: ['resolution-learning', 'sessions-campaigns', assignment], enabled: canSessions && canDotHocs, queryFn: () => allPages((trang, gioiHan) => buoiHocApi.campaigns({ trang, gioiHan, sapXep: 'ngayTao', thuTu: 'desc' })) })
  const organization = useQuery({queryKey:['resolution-learning','sessions-units',assignment],queryFn:()=>dotHocApi.units(),enabled:perms.includes('TO_CHUC_XEM')})
  const unitNames=useMemo(()=>new Map(flattenUnits(organization.data??[]).map(unit=>[unit.id,unit.name])),[organization.data])
  const visibleDotHocs = useMemo(() => campaigns.data ?? [], [campaigns.data])
  const selectedDot = dotFromUrl === 'all' ? null : visibleDotHocs.find(dot => dot.ma === dotFromUrl) ?? null
  const canCreate=perms.includes('HOC_TAP_NGHI_QUYET_BUOI_TAO')
  const catalog=useQuery({queryKey:['resolution-learning','session-type-catalog',assignment],queryFn:()=>dotHocApi.sessionTypeCatalog(),enabled:canCreate})
  const createSession=useMutation({mutationFn:async(input:BieuMauBuoiHocSubmission)=>{
    const {responsibleAccountIds,...sessionInput}=input
    const created=await buoiHocApi.create(createDotHocId,sessionInput)
    const assignmentSync=can('HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY')&&responsibleAccountIds.length
      ?await reconcileResponsibleAssignments(created.ma,[],responsibleAccountIds,buoiHocApi)
      :undefined
    return {created,assignmentSync}
  },onSuccess:async({created,assignmentSync})=>{setBieuMauBuoiHocOpen(false);await queryClient.invalidateQueries({queryKey:['resolution-learning']});if(assignmentSync?.thatBai.length)toast.error(`Đã tạo buổi học nhưng chỉ lưu được ${assignmentSync.daThayDoi}/${assignmentSync.daThayDoi+assignmentSync.thatBai.length} thao tác phân công. Mở chi tiết buổi để kiểm tra và hoàn tất.`);else toast.success('Đã tạo buổi học và lưu các phân công phụ trách.');if(created.ma)navigate(`/hoc-tap-nghi-quyet/buoi/${created.ma}?dotId=${createDotHocId}`)},onError:error=>toast.error(normalizeApiError(error).message)})
  const sessionList = useQuery({
    queryKey: ['resolution-learning', 'sessions-all', assignment, dotFromUrl, search, status, page, size], enabled: canSessions,
    queryFn: () => buoiHocApi.all({ trang: page, gioiHan: size, maDot: dotFromUrl === 'all' ? undefined : dotFromUrl, tuKhoa: search || undefined, trangThai: status === 'all' ? undefined : status, sapXep: 'batDauLuc', thuTu: 'desc' }),
  })
  const filtered = useMemo(() => (sessionList.data?.duLieu ?? []).map(session => ({ ...session, dot: visibleDotHocs.find(dot => dot.ma === session.maDot) })).filter(row => (!search || `${row.ten} ${row.maBuoi}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi'))) && (status === 'all' || row.trangThai === status)), [sessionList.data?.duLieu, visibleDotHocs, search, status]) as Array<TomTatBuoiHoc & { dot?: DotHoc }>
  const total = sessionList.data?.phanTrang.tongSo ?? 0
  const pages = Math.max(1, Math.ceil(total / size))
  const rows = filtered
  const selected = filtered.find(row => row.ma === selectedId) ?? rows[0] ?? null
  const attendance = useQuery({ queryKey:['resolution-learning','session-statistics',assignment,selected?.ma], queryFn:()=>buoiHocApi.statistics(selected!.ma), enabled:!!selected && perms.includes('HOC_TAP_NGHI_QUYET_THONG_KE_XEM') })
  const columns: DataColumn<Row>[] = [
    { id: 'index', header: 'STT', className: 'w-14', cell: row => (filtered.findIndex(item => item.ma === row.ma) + 1) },
    { id: 'name', header: 'Tên buổi học', className: 'min-w-56 whitespace-normal', cell: row => <button title={row.ten} onClick={() => navigate(`/hoc-tap-nghi-quyet/buoi/${row.ma}?dotId=${row.maDot}`)} className="line-clamp-2 text-left font-medium hover:text-primary hover:underline">{row.ten}</button> },
    ...(dotFromUrl === 'all' ? [{ id: 'campaign', header: 'Đợt học', className: 'min-w-40', cell: (row: Row) => row.dot ? <Link className="text-primary hover:underline" to={`/hoc-tap-nghi-quyet/dot/${row.dot.ma}`}>{row.dot.ten}</Link> : row.dotHoc?.ten ?? 'Đợt học trong phạm vi' } as DataColumn<Row>] : []),
    { id:'scope',header:'Phạm vi / Chi bộ',className:'min-w-40',cell:row=>row.phamVi?.length&&perms.includes('TO_CHUC_XEM')?row.phamVi.map(unit=>unitNames.get(unit.maDonVi)).filter(Boolean).join(', ')||'Đơn vị trong phạm vi':'Theo Scope được cấp' },
    { id: 'time', header: 'Thời gian', className: 'min-w-40 whitespace-nowrap', cell: row => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(row.batDauLuc)) },
    { id: 'form', header: 'Hình thức', className: 'min-w-28', cell: row => row.hinhThuc },
    { id: 'state', header: 'Trạng thái', className: 'min-w-32', cell: row => <Badge variant={row.trangThai === 'DANG_DIEN_RA' ? 'success' : row.trangThai === 'DA_HUY' ? 'destructive' : 'outline'}>{statusText[row.trangThai] ?? row.trangThai}</Badge> },
    { id: 'actions', header: 'Thao tác', className: 'sticky right-0 min-w-24 bg-card', cell: row => <Button size="icon" variant="outline" aria-label="Xem chi tiết buổi học" onClick={() => navigate(`/hoc-tap-nghi-quyet/buoi/${row.ma}?dotId=${row.maDot}`)}><Eye /></Button> },
  ]

  if (!canSessions) return <div className="space-y-5"><PageHeader title="Quản lý buổi học" description="Quản lý các buổi học nghị quyết, điểm danh và kết quả tham gia." /><Card><CardContent className="py-12 text-center">Bạn chưa được cấp quyền xem buổi học.</CardContent></Card></div>
  return <div className="min-w-0 space-y-5 pb-8">
    <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Tổng quan</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink asChild><Link to="/hoc-tap-nghi-quyet/dot">Học tập nghị quyết</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Quản lý buổi học</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
    <PageHeader title="Quản lý buổi học" description="Quản lý các buổi học nghị quyết, điểm danh và kết quả tham gia." actions={<div className="flex flex-wrap gap-2">{canCreate&&<Button disabled={!canDotHocs||campaigns.isLoading} title={!canDotHocs?'Cần quyền xem đợt để chọn đợt hợp lệ':''} onClick={()=>{setCreateDotHocId(selectedDot?.ma??'');setBieuMauBuoiHocOpen(true)}}><Plus/>Tạo buổi học</Button>}{can('HOC_TAP_NGHI_QUYET_DIEM_DANH_DONG_MO')&&<Button variant="outline" disabled={!selected} onClick={()=>selected&&navigate(`/hoc-tap-nghi-quyet/buoi/${selected.ma}?dotId=${selected.maDot}&action=qr`)}>Mã QR</Button>}{can('HOC_TAP_NGHI_QUYET_DIEM_DANH_THU_CONG')&&<Button variant="outline" disabled={!selected} onClick={()=>selected&&navigate(`/hoc-tap-nghi-quyet/buoi/${selected.ma}?dotId=${selected.maDot}&action=manual`)}>Điểm danh thủ công</Button>}{can('HOC_TAP_NGHI_QUYET_BAO_CAO_XUAT')&&<Button variant="outline" disabled={!selected} onClick={()=>selected&&navigate(`/hoc-tap-nghi-quyet/buoi/${selected.ma}?dotId=${selected.maDot}&action=export`)}>Xuất Excel</Button>}<Button variant="outline" onClick={() => void sessionList.refetch()} disabled={sessionList.isFetching}><RefreshCw />Làm mới</Button></div>} />
    <Tabs defaultValue="sessions" className="space-y-4">
      <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
        <TabsTrigger value="sessions" className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary">Buổi học &amp; điểm danh</TabsTrigger>
        <TabsTrigger value="approvals" className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary">Yêu cầu phê duyệt</TabsTrigger>
        <TabsTrigger value="forms" className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary">Biểu mẫu công khai</TabsTrigger>
        <TabsTrigger value="statistics" className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary">Thống kê</TabsTrigger>
      </TabsList>
      <TabsContent value="sessions" className="space-y-5">
    <div className="space-y-2"><Label htmlFor="sessions-campaign">Đợt học đang quản lý</Label><Select value={dotFromUrl==='all'?'all':selectedDot?dotFromUrl:!canDotHocs?'scoped-url':'unavailable'} onValueChange={value => { setParams(value === 'all' ? {} : { dotId: value }); setSelectedId(''); setPage(1) }}><SelectTrigger id="sessions-campaign" className="w-full sm:max-w-xl"><SelectValue placeholder="Chọn đợt học" /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả đợt học</SelectItem>{dotFromUrl!=='all'&&!canDotHocs&&<SelectItem value="scoped-url" disabled>Đợt theo liên kết · lọc trong Scope buổi</SelectItem>}{dotFromUrl!=='all'&&canDotHocs&&!selectedDot&&<SelectItem value="unavailable" disabled>Đợt không nằm trong Scope hiện tại</SelectItem>}{visibleDotHocs.map(dot => <SelectItem value={dot.ma} key={dot.ma}>{dot.ten} · {dot.namHoc?.tenNamHoc ?? 'Năm học chưa xác định'}</SelectItem>)}</SelectContent></Select>{dotFromUrl !== 'all' && selectedDot && <Link className="text-sm text-primary hover:underline" to={`/hoc-tap-nghi-quyet/dot/${selectedDot.ma}`}>Quay lại chi tiết đợt học</Link>}{dotFromUrl !== 'all' && campaigns.isSuccess && !selectedDot && canDotHocs && <p role="alert" className="text-sm text-destructive">Đợt học trên liên kết không tồn tại hoặc không nằm trong Scope hiện tại. Không hiển thị buổi học của đợt khác.</p>}{canCreate&&!canDotHocs&&<p className="text-xs text-muted-foreground">Để chọn đợt khi tạo buổi từ trang này, API hiện cần quyền xem đợt. Có thể tạo trực tiếp từ Chi tiết đợt nếu bạn được cấp quyền phù hợp.</p>}</div>
    {dotFromUrl !== 'all' && !canDotHocs && <Card><CardContent className="py-4 text-sm text-muted-foreground">Danh sách được tải theo quyền xem buổi và Scope hiện tại. Cần quyền xem đợt để hiển thị tên và mở chi tiết đợt.</CardContent></Card>}<>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatisticCard label="Tổng số buổi" value={sessionList.data?.phanTrang.tongSo ?? '—'} icon={<CalendarDays />} description="Theo bộ lọc và Scope Backend" /><StatisticCard label="Số buổi trên trang" value={sessionList.data?.duLieu.length ?? '—'} icon={<Clock3 />} description="Kết quả trang hiện tại" /><StatisticCard label="Đang chờ phê duyệt" value="—" icon={<UsersRound />} description="Luồng yêu cầu thuộc Prompt 3.4.3" /><StatisticCard label="Tỷ lệ tham gia" value={attendance.data?.tyLeThamGia == null ? '—' : `${attendance.data.tyLeThamGia}%`} icon={<UsersRound />} description="Buổi đang chọn, theo quyền thống kê" /></div>
      <Card className="gap-0 py-0"><CardContent className="p-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(15rem,1.4fr)_minmax(12rem,.8fr)_auto] xl:items-end"><div className="space-y-2"><Label htmlFor="sessions-search">Tìm buổi học</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input id="sessions-search" className="pl-9" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tên buổi hoặc mã buổi" /></div></div><div className="space-y-2"><Label htmlFor="sessions-status">Trạng thái</Label><Select value={status} onValueChange={v => { setStatus(v); setPage(1) }}><SelectTrigger id="sessions-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả trạng thái</SelectItem>{Object.entries(statusText).map(([key,label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div><Button variant="outline" onClick={() => { setQuery(''); setSearch(''); setStatus('all'); setPage(1) }}>Đặt lại bộ lọc</Button></div></CardContent></Card>
      {campaigns.isLoading || sessionList.isLoading ? <Card><CardContent className="space-y-3 py-5">{Array.from({length:5},(_,i)=><Skeleton key={i} className="h-10 w-full" />)}</CardContent></Card> : (canDotHocs && campaigns.isError) || sessionList.isError ? <Card><CardContent className="py-10 text-center"><p className="mb-3 text-sm text-destructive">{normalizeApiError(sessionList.error ?? campaigns.error).message}</p><Button variant="outline" onClick={() => void (sessionList.isError ? sessionList.refetch() : campaigns.refetch())}>Thử tải lại</Button></CardContent></Card> : <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]"><Card className="min-w-0 gap-0 py-0"><CardContent className="space-y-0 p-0">{!filtered.length ? <EmptyState title="Chưa có buổi học phù hợp" description="Thay đổi bộ lọc hoặc tạo buổi trong trang chi tiết đợt học." /> : <div className="overflow-x-auto"><DataTable columns={columns} rows={rows} getRowId={row => row.ma} onRowClick={row => setSelectedId(row.ma)} /></div>}<div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm"><span>Đang xem {total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total)} trong {total} buổi</span><div className="flex items-center gap-2"><Label htmlFor="sessions-size">Số dòng</Label><Select value={String(size)} onValueChange={v => { setSize(Number(v)); setPage(1) }}><SelectTrigger id="sessions-size" className="w-20"><SelectValue /></SelectTrigger><SelectContent>{[10,25,50].map(n=><SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent></Select><Pagination className="w-auto"><PaginationContent><PaginationItem><PaginationPrevious href="#" onClick={e => {e.preventDefault();setPage(Math.max(1,page-1))}} /></PaginationItem><PaginationItem><span className="px-2">{page}/{pages}</span></PaginationItem><PaginationItem><PaginationNext href="#" onClick={e => {e.preventDefault();setPage(Math.min(pages,page+1))}} /></PaginationItem></PaginationContent></Pagination></div></div></CardContent></Card>
        <Card><CardContent className="space-y-4 p-4">{selected ? <><div><p className="text-sm text-muted-foreground">Thông tin buổi đang chọn</p><h2 className="mt-1 font-semibold">{selected.ten}</h2></div><dl className="space-y-3 text-sm"><div><dt className="text-muted-foreground">Đợt học</dt><dd className="font-medium">{selected.dot?.ten ?? selected.dotHoc?.ten ?? 'Đợt học trong phạm vi'}</dd></div><div><dt className="text-muted-foreground">Thời gian</dt><dd>{new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'}).format(new Date(selected.batDauLuc))}</dd></div><div><dt className="text-muted-foreground">Trạng thái buổi</dt><dd>{statusText[selected.trangThai] ?? selected.trangThai}</dd></div></dl>{perms.includes('HOC_TAP_NGHI_QUYET_THONG_KE_XEM') && <div className="rounded-md border p-3"><h3 className="mb-2 text-sm font-semibold">Tổng quan điểm danh</h3>{attendance.isLoading ? <Skeleton className="h-16 w-full"/> : attendance.isError ? <p className="text-xs text-muted-foreground">Không tải được số liệu điểm danh.</p> : <dl className="grid grid-cols-2 gap-2 text-xs"><div><dt className="text-muted-foreground">Dự kiến</dt><dd className="font-semibold">{attendance.data?.tongThuocDien ?? '—'}</dd></div><div><dt className="text-muted-foreground">Đã có mặt</dt><dd className="font-semibold">{attendance.data?.coMat ?? '—'}</dd></div><div><dt className="text-muted-foreground">Chưa điểm danh</dt><dd className="font-semibold">{attendance.data?.chuaDiemDanh ?? '—'}</dd></div><div><dt className="text-muted-foreground">Tỷ lệ tham gia</dt><dd className="font-semibold">{attendance.data?.tyLeThamGia == null ? 'Chưa có dữ liệu' : `${attendance.data.tyLeThamGia}%`}</dd></div></dl>}</div>}<div className="flex flex-wrap gap-2"><Button onClick={() => navigate(`/hoc-tap-nghi-quyet/buoi/${selected.ma}?dotId=${selected.maDot}`)}><Eye />Xem chi tiết</Button>{selected.dot && <Button variant="outline" asChild><Link to={`/hoc-tap-nghi-quyet/dot/${selected.maDot}`}>Chi tiết đợt</Link></Button>}</div></> : <EmptyState title="Chọn buổi học" description="Chọn một dòng để xem thông tin liên quan." />}</CardContent></Card></div>}
      </>
      </TabsContent>
      <TabsContent value="approvals"><Card><CardContent className="py-10"><EmptyState title="Nghiệp vụ thuộc Prompt 3.4.3" description="Yêu cầu còn chờ vẫn được phản ánh trong điều kiện chốt; màn hình xử lý yêu cầu phê duyệt chưa thuộc giai đoạn này."/></CardContent></Card></TabsContent>
      <TabsContent value="forms"><Card><CardContent className="py-10"><EmptyState title="Quản lý biểu mẫu công khai thuộc Prompt 3.4.4" description="Liên kết điểm danh của từng buổi hiện được phát hành và quản lý trong Chi tiết buổi học."/></CardContent></Card></TabsContent>
      <TabsContent value="statistics"><Card><CardContent className="py-10"><EmptyState title="Thống kê đang phát triển" description="Các số liệu có sẵn được hiển thị theo buổi đang chọn; trang báo cáo tổng hợp chưa thuộc phạm vi này."/></CardContent></Card></TabsContent>
    </Tabs>
    <BieuMauBuoiHoc open={sessionFormOpen} onOpenChange={setBieuMauBuoiHocOpen} campaigns={visibleDotHocs} campaignId={createDotHocId} onDotHocIdChange={setCreateDotHocId} campaign={visibleDotHocs.find(dot=>dot.ma===createDotHocId)} units={flattenUnits(organization.data??[]).map(unit=>({value:unit.id,label:unit.name}))} catalog={catalog.data?.giaTri??[]} catalogLoading={catalog.isLoading} catalogError={catalog.isError} onRetryCatalog={()=>void catalog.refetch()} saving={createSession.isPending} onSubmit={input=>createSession.mutate(input)}/>
  </div>
}
