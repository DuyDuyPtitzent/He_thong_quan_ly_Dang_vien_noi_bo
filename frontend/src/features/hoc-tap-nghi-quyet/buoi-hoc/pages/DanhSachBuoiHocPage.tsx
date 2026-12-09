import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Clock3, Plus, Search, UsersRound, Ellipsis } from 'lucide-react'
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
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/shared/components/ui/dropdown-menu'
import { DateTimeRangePicker } from '@/shared/components/date-time'
import { TongQuanBuoiHoc } from '../components/TongQuanBuoiHoc'
import { buoiHocApi } from '../api/buoi-hoc.api.ts'
import { dotHocApi } from '../../dot-hoc/api/dot-hoc.api.ts'
import { BieuMauBuoiHoc, type BieuMauBuoiHocSubmission } from '../components/BieuMauBuoiHoc.tsx'
import type { DotHoc, TomTatBuoiHoc } from '../../dot-hoc/types/dot-hoc.ts'
import { flattenUnits } from '../../dot-hoc/services/dinh-dang-dot-hoc.ts'
import { dongBoPhanCongPhuTrach } from '../services/bieu-mau-buoi-hoc.ts'

const quyen = { buoi: 'HOC_TAP_NGHI_QUYET_BUOI_XEM', dot: 'HOC_TAP_NGHI_QUYET_DOT_XEM' }
const statusText: Record<string, string> = { NHAP: 'Bản nháp', DA_LEN_LICH: 'Sắp diễn ra', DANG_DIEN_RA: 'Đang diễn ra', DA_KET_THUC: 'Đã kết thúc', DA_HUY: 'Đã hủy' }
type Row = TomTatBuoiHoc & { dot?: DotHoc }

export function DanhSachBuoiHocPage() {
  const { taiKhoan } = useAuth()
  const perms = taiKhoan?.quyenDangHoatDong ?? []
  const can = (code:string) => perms.includes(code)
  const coTheXemBuoiHoc = perms.includes(quyen.buoi)
  const canDotHocs = perms.includes(quyen.dot)
  const phanCong = taiKhoan?.maPhanCongVaiTroDangHoatDong
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const dotFromUrl = params.get('dotId') ?? 'all'
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [unit, setUnit] = useState('all')
  const [method, setMethod] = useState('all')
  const [range, setRange] = useState<{from?:string;to?:string}>({})
  const [tab, setTab] = useState('sessions')
  const [selectedId, setSelectedId] = useState('')
  useEffect(()=>{setSelectedId('')},[phanCong])
  const [moBieuMauBuoi,setBieuMauBuoiHocOpen]=useState(false)
  const [createDotHocId,setCreateDotHocId]=useState('')
  const queryClient=useQueryClient()
  useEffect(() => { const timer = window.setTimeout(() => { setSearch(query.trim()); setPage(1) }, 300); return () => window.clearTimeout(timer) }, [query])
  const cacDotHoc = useInfiniteQuery({ queryKey: ['resolution-learning', 'sessions-campaigns', phanCong], enabled: coTheXemBuoiHoc && canDotHocs, initialPageParam: 1, queryFn: ({pageParam}) => buoiHocApi.cacDotHoc({ trang: pageParam, gioiHan: 25, sapXep: 'ngayTao', thuTu: 'desc' }), getNextPageParam: (last, pages) => pages.flatMap(p=>p.duLieu).length < last.phanTrang.tongSo ? pages.length+1 : undefined })
  const donViToChuc = useQuery({queryKey:['resolution-learning','sessions-units',phanCong],queryFn:()=>dotHocApi.units(),enabled:perms.includes('TO_CHUC_XEM')})
  const unitNames=useMemo(()=>new Map(flattenUnits(donViToChuc.data??[]).map(unit=>[unit.id,unit.name])),[donViToChuc.data])
  const dotTheoLienKet = useQuery({ queryKey: ['resolution-learning', 'session-linked-campaign', phanCong, dotFromUrl], queryFn: () => dotHocApi.detail(dotFromUrl), enabled: canDotHocs && dotFromUrl !== 'all' && Boolean(cacDotHoc.data) && !cacDotHoc.data?.pages.some(page => page.duLieu.some(dot => dot.ma === dotFromUrl)) })
  const visibleDotHocs = useMemo(() => {
    const rows = cacDotHoc.data?.pages.flatMap(page => page.duLieu) ?? []
    return dotTheoLienKet.data && !rows.some(dot => dot.ma === dotTheoLienKet.data.ma) ? [...rows, dotTheoLienKet.data] : rows
  }, [cacDotHoc.data, dotTheoLienKet.data])
  const selectedDot = dotFromUrl === 'all' ? null : visibleDotHocs.find(dot => dot.ma === dotFromUrl) ?? null
  const canCreate=perms.includes('HOC_TAP_NGHI_QUYET_BUOI_TAO')
  const catalog=useQuery({queryKey:['resolution-learning','session-type-catalog',phanCong],queryFn:()=>dotHocApi.danhMucHinhThucBuoi(),enabled:canCreate})
  const taoBuoiHoc=useMutation({mutationFn:async(input:BieuMauBuoiHocSubmission)=>{
    const {cacMaTaiKhoanPhuTrach,...duLieuBuoiHoc}=input
    const created=await buoiHocApi.create(createDotHocId,duLieuBuoiHoc)
    const dongBoPhanCong=can('HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY')&&cacMaTaiKhoanPhuTrach.length
      ?await dongBoPhanCongPhuTrach(created.ma,[],cacMaTaiKhoanPhuTrach,buoiHocApi)
      :undefined
    return {created,assignmentSync: dongBoPhanCong}
  },onSuccess:async({created,assignmentSync: dongBoPhanCong})=>{setBieuMauBuoiHocOpen(false);await queryClient.invalidateQueries({queryKey:['resolution-learning']});if(dongBoPhanCong?.thatBai.length)toast.error(`Đã tạo buổi học nhưng chỉ lưu được ${dongBoPhanCong.daThayDoi}/${dongBoPhanCong.daThayDoi+dongBoPhanCong.thatBai.length} thao tác phân công. Mở chi tiết buổi để kiểm tra và hoàn tất.`);else toast.success('Đã tạo buổi học và lưu các phân công phụ trách.');if(created.ma)navigate(`/hoc-tap-nghi-quyet/buoi/${created.ma}?dotId=${createDotHocId}`)},onError:error=>toast.error(normalizeApiError(error).message)})
  const danhSachBuoiHoc = useQuery({
    queryKey: ['resolution-learning', 'sessions-all', phanCong, dotFromUrl, search, status, page, size, unit, method, range], enabled: coTheXemBuoiHoc,
    queryFn: () => buoiHocApi.all({ trang: page, gioiHan: size, maDot: dotFromUrl === 'all' ? undefined : dotFromUrl, tuKhoa: search || undefined, maDonVi: unit === 'all' ? undefined : unit, hinhThucDiemDanh: method === 'all' ? undefined : method, tuLuc: range.from ? new Date(range.from).toISOString() : undefined, denLuc: range.to ? new Date(range.to).toISOString() : undefined, trangThai: status === 'all' ? undefined : status, sapXep: 'batDauLuc', thuTu: 'desc' }),
  })
  const rows = useMemo(() => danhSachBuoiHoc.data?.duLieu ?? [], [danhSachBuoiHoc.data])
  const selected = rows.find(row=>row.ma===selectedId) ?? null
  useEffect(()=>{if(danhSachBuoiHoc.data&&!rows.some(row=>row.ma===selectedId))setSelectedId('')},[rows,selectedId,danhSachBuoiHoc.data])
  const total=danhSachBuoiHoc.data?.phanTrang.tongSo ?? 0
  const pages=Math.max(1,Math.ceil(total/size))
  const summary=danhSachBuoiHoc.isError?undefined:danhSachBuoiHoc.data?.tongHop
  const detail=(row:TomTatBuoiHoc, action?:string)=>navigate(`/hoc-tap-nghi-quyet/buoi/${row.ma}?dotId=${row.maDot}${action?'&action='+action:''}`)
  const reset=()=>{setParams({});setQuery('');setSearch('');setStatus('all');setUnit('all');setMethod('all');setRange({});setPage(1);setSelectedId('')}
  const columns:DataColumn<Row>[]=[
   {id:'index',header:'STT',className:'w-14',cell:row=>(page-1)*size+rows.findIndex(item=>item.ma===row.ma)+1},
   {id:'name',header:'Tên buổi học nghị quyết',className:'min-w-52 max-w-80 whitespace-normal break-words',cell:row=><button className="text-left font-medium text-primary hover:underline" onClick={()=>detail(row)}>{row.ten}</button>},
   {id:'method',header:'Hình thức điểm danh',className:'min-w-32 whitespace-normal',cell:row=>['Thủ công',row.cauHinhDiemDanh?.choPhepQr?'QR':null,row.cauHinhDiemDanh?.choPhepBieuMau?'Biểu mẫu':null].filter(Boolean).join(', ')},
   {id:'status',header:'Trạng thái',className:'min-w-28',cell:row=><div className="space-y-1"><Badge variant={({NHAP:'neutral',DA_LEN_LICH:'warning',DANG_DIEN_RA:'info',DA_KET_THUC:'success',DA_HUY:'inactive'} as const)[row.trangThai as 'NHAP']??'neutral'}>{statusText[row.trangThai]??row.trangThai}</Badge>{row.tongHop?.dangMo===1&&<p className="text-xs text-info">Điểm danh đang mở</p>}</div>},
   {id:'expected',header:'Dự kiến',className:'w-16 whitespace-normal text-center',cell:row=>row.tongHop?.duKien??'—'},
   {id:'attendance',header:'Đã điểm danh',className:'w-16 whitespace-normal text-center',cell:row=>row.tongHop?.daDiemDanh??'—'},
   {id:'pending',header:'Chờ duyệt',className:'w-16 whitespace-normal text-center',cell:row=>row.tongHop?.choDuyet??'—'},
   {id:'actions',header:'Thao tác',className:'sticky right-0 bg-card min-w-20',cell:row=><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Thao tác ${row.ten}`}><Ellipsis/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>detail(row)}>Xem chi tiết</DropdownMenuItem>{can('HOC_TAP_NGHI_QUYET_BUOI_SUA')&&!['DA_HUY','DA_KET_THUC'].includes(row.trangThai)&&<DropdownMenuItem onSelect={()=>detail(row,'edit')}>Chỉnh sửa</DropdownMenuItem>}{can('HOC_TAP_NGHI_QUYET_DIEM_DANH_DONG_MO')&&!['DA_HUY','DA_KET_THUC'].includes(row.trangThai)&&<DropdownMenuItem onSelect={()=>detail(row,'qr')}>QR / Mở, đóng điểm danh</DropdownMenuItem>}{can('HOC_TAP_NGHI_QUYET_DIEM_DANH_THU_CONG')&&<DropdownMenuItem onSelect={()=>detail(row,'manual')}>Điểm danh thủ công</DropdownMenuItem>}{can('HOC_TAP_NGHI_QUYET_BAO_CAO_XUAT')&&<DropdownMenuItem onSelect={()=>detail(row,'export')}>Xuất Excel</DropdownMenuItem>}<DropdownMenuItem onSelect={()=>detail(row)}>Danh sách và lịch sử</DropdownMenuItem></DropdownMenuContent></DropdownMenu>},
  ]
  if(!coTheXemBuoiHoc)return <EmptyState title="Bạn chưa được cấp quyền xem buổi học." description=""/>
  return <div className="min-w-0 space-y-5 pb-8">
   <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Tổng quan</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>Học tập nghị quyết</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
   <PageHeader title="Học tập nghị quyết" description="Quản lý các buổi học nghị quyết, điểm danh và theo dõi tình hình tham gia." actions={<div className="flex flex-wrap gap-2">{canCreate&&<Button disabled={!canDotHocs||cacDotHoc.isLoading} onClick={()=>{setCreateDotHocId(selectedDot?.ma??'');setBieuMauBuoiHocOpen(true)}}><Plus/>Tạo buổi học</Button>}{can('HOC_TAP_NGHI_QUYET_DIEM_DANH_DONG_MO')&&<Button variant="outline" disabled={!selected||['DA_HUY','DA_KET_THUC'].includes(selected.trangThai)} onClick={()=>selected&&detail(selected,'qr')}>Tạo mã QR</Button>}{can('HOC_TAP_NGHI_QUYET_DIEM_DANH_THU_CONG')&&<Button variant="outline" disabled={!selected||selected.trangThai==='DA_HUY'} onClick={()=>selected&&detail(selected,'manual')}>Điểm danh thủ công</Button>}{can('HOC_TAP_NGHI_QUYET_BAO_CAO_XUAT')&&<Button variant="outline" disabled={!selected} onClick={()=>selected&&detail(selected,'export')}>Xuất Excel</Button>}</div>}/>
   <Tabs value={tab} onValueChange={setTab}><div className="max-w-full overflow-x-auto"><TabsList variant="line">{[['sessions','Buổi học & điểm danh'],['approvals','Yêu cầu phê duyệt'],['forms','Biểu mẫu công khai'],['statistics','Thống kê']].map(([key,label])=><TabsTrigger key={key} value={key??''}>{label}</TabsTrigger>)}</TabsList></div>
   <TabsContent value="sessions" className="space-y-5 pt-4">
    {/* UI-LEARNING-001–003: docs/ui-rules/quan-ly-buoi-hoc.md */}
    <div aria-label="Thống kê buổi học" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
     <StatisticCard equalHeight label="Tổng số buổi" value={summary?.tongSo??'—'} icon={<CalendarDays/>}/>
     <StatisticCard equalHeight tone="info" label="Đang mở điểm danh" value={summary?.dangMo??'—'} icon={<Clock3/>}/>
     <StatisticCard equalHeight tone="warning" label="Chờ phê duyệt" value={summary?.choDuyet??'—'} icon={<UsersRound/>}/>
     <StatisticCard equalHeight tone="success" label="Tỷ lệ tham gia" value={summary?.duKien?`${Math.round(summary.coMat*10000/summary.duKien)/100}%`:'—'} icon={<UsersRound/>}/>
     <StatisticCard equalHeight tone="success" label="Tổng lượt tham dự" value={summary?.coMat??'—'} icon={<UsersRound/>}/>
    </div>
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_24rem]">
    <Card className="min-w-0 gap-0 py-0"><CardContent className="space-y-4 p-4"><div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-3">
     <div className="space-y-2"><Label htmlFor="sessions-search">Tìm buổi học</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input id="sessions-search" className="pl-9" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);setSelectedId('')}} placeholder="Tên buổi hoặc mã buổi"/></div></div>
     <div className="space-y-2"><Label htmlFor="sessions-campaign">Đợt học đang quản lý</Label><Select searchable loading={cacDotHoc.isFetching} onLoadMore={cacDotHoc.hasNextPage?()=>{void cacDotHoc.fetchNextPage()}:undefined} value={dotFromUrl} onValueChange={value=>{setParams(value==='all'?{}:{dotId:value});setPage(1);setSelectedId('')}}><SelectTrigger id="sessions-campaign" className="w-full"><SelectValue placeholder="Đợt học theo liên kết"/></SelectTrigger><SelectContent><SelectItem value="all">Tất cả đợt học</SelectItem>{visibleDotHocs.map(dot=><SelectItem key={dot.ma} value={dot.ma}>{dot.ten}</SelectItem>)}</SelectContent></Select></div>
     <div className="space-y-2"><Label htmlFor="sessions-unit">Chi bộ / Đơn vị</Label><Select searchable loading={donViToChuc.isFetching} value={unit} onValueChange={value=>{setUnit(value);setPage(1);setSelectedId('')}}><SelectTrigger id="sessions-unit" className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Tất cả đơn vị</SelectItem>{flattenUnits(donViToChuc.data??[]).map(item=><SelectItem key={item.id} value={item.id}>{'　'.repeat(item.level)}{item.name}</SelectItem>)}</SelectContent></Select></div>
     <div className="space-y-2"><Label htmlFor="sessions-status">Trạng thái</Label><Select value={status} onValueChange={value=>{setStatus(value);setPage(1);setSelectedId('')}}><SelectTrigger id="sessions-status" className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Tất cả trạng thái</SelectItem>{Object.entries(statusText).map(([key,label])=><SelectItem key={key} value={key??''}>{label}</SelectItem>)}</SelectContent></Select></div>
     <div className="space-y-2"><Label>Khoảng thời gian</Label><DateTimeRangePicker value={range} onChange={value=>{setRange(value??{});setPage(1);setSelectedId('')}}/></div>
     <div className="space-y-2"><Label htmlFor="sessions-method">Hình thức điểm danh</Label><Select value={method} onValueChange={value=>{setMethod(value);setPage(1);setSelectedId('')}}><SelectTrigger id="sessions-method" className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Tất cả hình thức</SelectItem><SelectItem value="QR">QR</SelectItem><SelectItem value="THU_CONG">Thủ công</SelectItem><SelectItem value="BIEU_MAU">Biểu mẫu</SelectItem></SelectContent></Select></div>
     <Button variant="outline" onClick={reset}>Đặt lại bộ lọc</Button>
    </div>{dotFromUrl!=='all'&&<p className="text-sm">{selectedDot?.ten??'Đang lọc theo đợt học từ liên kết'}{canDotHocs&&<Link className="ml-2 text-primary hover:underline" to={`/hoc-tap-nghi-quyet/dot/${dotFromUrl}`}>Quay lại chi tiết đợt học</Link>}</p>}
    {danhSachBuoiHoc.isLoading?<Skeleton className="h-48 w-full"/>:danhSachBuoiHoc.isError?<div role="alert"><p>{normalizeApiError(danhSachBuoiHoc.error).message}</p><Button onClick={()=>void danhSachBuoiHoc.refetch()}>Thử tải lại</Button></div>:<div className="overflow-x-auto"><DataTable columns={columns} rows={rows} getRowId={row=>row.ma} selectedRowId={selectedId} onRowClick={row=>setSelectedId(row.ma)} emptyTitle="Chưa có buổi học phù hợp"/></div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-sm"><span>Đang xem {total?(page-1)*size+1:0}–{Math.min(page*size,total)} trong {total} buổi</span><div className="flex flex-wrap items-center gap-2"><Label htmlFor="sessions-size">Số dòng</Label><Select value={String(size)} onValueChange={value=>{setSize(Number(value));setPage(1);setSelectedId('')}}><SelectTrigger id="sessions-size"><SelectValue/></SelectTrigger><SelectContent>{[10,25,50].map(n=><SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent></Select><Pagination className="w-auto"><PaginationContent><PaginationItem><PaginationPrevious href="#" aria-disabled={page<=1} onClick={e=>{e.preventDefault();setPage(Math.max(1,page-1));setSelectedId('')}}>Trước</PaginationPrevious></PaginationItem><PaginationItem>{page}/{pages}</PaginationItem><PaginationItem><PaginationNext href="#" aria-disabled={page>=pages} onClick={e=>{e.preventDefault();setPage(Math.min(pages,page+1));setSelectedId('')}}>Sau</PaginationNext></PaginationItem></PaginationContent></Pagination></div></div>
    </CardContent></Card>
    <TongQuanBuoiHoc maDonVi={unit==='all'?undefined:unit} statusLabel={selected?statusText[selected.trangThai]:undefined} data={summary} selected={selected} names={unitNames} permissions={perms} assignment={phanCong??undefined} onDetail={()=>selected&&detail(selected)} onQr={()=>selected&&detail(selected,'qr')} onFinalize={()=>selected&&detail(selected,'finalize')}/>
    </div>
   </TabsContent>
   {['approvals','forms','statistics'].map(key=><TabsContent key={key} value={key}><Card><CardContent className="py-10"><EmptyState title="Đang phát triển" description=""/></CardContent></Card></TabsContent>)}
   </Tabs>
    <BieuMauBuoiHoc onLoadMoreDotHoc={cacDotHoc.hasNextPage ? () => { void cacDotHoc.fetchNextPage() } : undefined} loadingDotHoc={cacDotHoc.isFetching} open={moBieuMauBuoi} onOpenChange={setBieuMauBuoiHocOpen} cacDotHoc={visibleDotHocs} maDotHoc={createDotHocId} onDotHocIdChange={setCreateDotHocId} dotHoc={visibleDotHocs.find(dot=>dot.ma===createDotHocId)} units={flattenUnits(donViToChuc.data??[]).map(unit=>({value:unit.id,label:unit.name}))} catalog={catalog.data?.giaTri??[]} catalogLoading={catalog.isLoading} catalogError={catalog.isError} onRetryCatalog={()=>void catalog.refetch()} saving={taoBuoiHoc.isPending} onSubmit={input=>taoBuoiHoc.mutate(input)}/>
  </div>
}
