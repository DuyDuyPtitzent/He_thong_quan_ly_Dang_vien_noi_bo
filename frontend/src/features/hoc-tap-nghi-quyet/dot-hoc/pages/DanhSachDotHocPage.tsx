import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { BookOpenCheck, CalendarDays, CircleCheck, Clock3, Ellipsis, Eye, Pencil, Plus, RefreshCw, Search, XCircle } from 'lucide-react'
import { normalizeApiError } from '@/core/api/client.ts'
import { useAuth } from '@/core/auth/auth-context.ts'
import { PageHeader } from '@/shared/components/PageHeader.tsx'
import { StatisticCard } from '@/shared/components/StatisticCard.tsx'
import { Button } from '@/shared/components/ui/button.tsx'
import { Input } from '@/shared/components/ui/input.tsx'
import { Label } from '@/shared/components/ui/label.tsx'
import { Badge } from '@/shared/components/ui/badge.tsx'
import { Card, CardContent } from '@/shared/components/ui/card.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select.tsx'
import { Table, TableActionCell, TableActionHead, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table.tsx'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/components/ui/dropdown-menu.tsx'
import { Skeleton } from '@/shared/components/ui/skeleton.tsx'
import { EmptyState } from '@/shared/components/EmptyState.tsx'
import { Tabs, TabsList, TabsTrigger } from '@/shared/components/ui/tabs.tsx'
import { Progress } from '@/shared/components/ui/progress.tsx'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/components/ui/tooltip.tsx'
import { BieuMauDotHoc } from '../components/BieuMauDotHoc.tsx'
import { DuongDanDotHoc } from '../components/DuongDanDotHoc.tsx'
import { dotHocApi } from '../api/dot-hoc.api.ts'
import { nhanTrangThaiDotHoc, flattenUnits, toLocalDateInput } from '../services/dinh-dang-dot-hoc.ts'
import type { DotHoc, YDinhTaoDotHoc, DuLieuDotHoc, TrangThaiDotHoc } from '../types/dot-hoc.ts'
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from '@/shared/components/ui/pagination.tsx'

const statuses: TrangThaiDotHoc[] = ['NHAP', 'SAP_DIEN_RA', 'DANG_DIEN_RA', 'DA_KET_THUC', 'DA_HUY']
const statusStyle: Partial<Record<TrangThaiDotHoc, 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'inactive'>> = { NHAP: 'neutral', SAP_DIEN_RA: 'warning', DANG_DIEN_RA: 'info', DA_KET_THUC: 'success', DA_HUY: 'inactive' }
const cacMaQuyen = { xem: 'HOC_TAP_NGHI_QUYET_DOT_XEM', tao: 'HOC_TAP_NGHI_QUYET_DOT_TAO', sua: 'HOC_TAP_NGHI_QUYET_DOT_SUA' }

export function DanhSachDotHocPage() {
  const { taiKhoan } = useAuth()
  const cacQuyen = taiKhoan?.quyenDangHoatDong ?? []
  const can = (quyen: string) => cacQuyen.includes(quyen)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [namHoc, datNamHoc] = useState('all')
  const [donViToChuc, datDonViToChuc] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DotHoc | null>(null)
  useEffect(() => { const timer = window.setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1) }, 300); return () => window.clearTimeout(timer) }, [search])
  const queryParams = { trang: page, gioiHan: size, tuKhoa: debouncedSearch || undefined, trangThai: status === 'all' ? undefined : status, maNamHoc: namHoc === 'all' ? undefined : namHoc, maDonViToChuc: donViToChuc === 'all' ? undefined : donViToChuc, sapXep: 'ngayTao', thuTu: 'desc' }
  const maPhanCong = taiKhoan?.maPhanCongVaiTroDangHoatDong
  const listQuery = useQuery({ queryKey: ['resolution-learning', 'campaigns', maPhanCong, queryParams], queryFn: () => dotHocApi.list(queryParams), enabled: can(cacMaQuyen.xem), refetchInterval: 60_000 })
  const truyVanNamHoc = useInfiniteQuery({ queryKey: ['resolution-learning', 'years', maPhanCong], initialPageParam: 1, queryFn: ({ pageParam }) => dotHocApi.cacNamHoc(pageParam), getNextPageParam: (last, pages) => pages.flatMap(p => p.duLieu).length < last.phanTrang.tongSo ? pages.length + 1 : undefined, enabled: can('NAM_HOC_XEM') })
  const unitsQuery = useQuery({ queryKey: ['resolution-learning', 'units', maPhanCong], queryFn: () => dotHocApi.units(), enabled: can('TO_CHUC_XEM') })
  const statusFilters = ['all', 'DANG_DIEN_RA', 'SAP_DIEN_RA', 'DA_KET_THUC', 'NHAP'] as const
  const total = listQuery.data?.phanTrang.tongSo
  const pages = Math.max(1, Math.ceil((total ?? 0) / size))
  useEffect(() => { if (listQuery.data && page > pages) setPage(pages) }, [page, pages, listQuery.data])
  const cacLuaChonNamHoc = useMemo(() => truyVanNamHoc.data?.pages.flatMap(page => page.duLieu) ?? [], [truyVanNamHoc.data])
  const unitNames = useMemo(() => new Map(flattenUnits(unitsQuery.data ?? []).map((unit) => [unit.id, unit.name])), [unitsQuery.data])
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ['resolution-learning'] }) }
  const mutation = useMutation({ mutationFn: ({ value, intent }: { value: DuLieuDotHoc; intent: YDinhTaoDotHoc }) => editing ? dotHocApi.update(editing.ma, value) : dotHocApi.create(value, intent), onSuccess: async (created, variables) => { await refresh(); setFormOpen(false); setEditing(null); toast.success(editing ? 'Đã cập nhật thông tin đợt học.' : variables.intent === 'LUU_BAN_NHAP' ? 'Đã lưu đợt học ở trạng thái Bản nháp.' : `Đã tạo và xác nhận đợt học: ${created.trangThai === 'SAP_DIEN_RA' ? 'Sắp diễn ra' : 'Đang diễn ra'}.`) }, onError: (error) => toast.error(normalizeApiError(error).message) })
  const openCreate = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (dotHoc: DotHoc) => { setEditing(dotHoc); setFormOpen(true) }
  const resetFilters = () => { setSearch(''); setDebouncedSearch(''); setStatus('all'); datNamHoc('all'); datDonViToChuc('all'); setPage(1) }
  const rows = listQuery.data?.duLieu ?? []

  if (!can(cacMaQuyen.xem)) return <div className="space-y-5"><DuongDanDotHoc /><PageHeader title="Quản lý đợt học nghị quyết" description="Quản lý các đợt học tập nghị quyết trong phạm vi được phân quyền." /><Card><CardContent className="py-12 text-center"><p className="font-medium">Bạn chưa được cấp quyền xem đợt học.</p><p className="mt-1 text-sm text-muted-foreground">Liên hệ quản trị viên để được hỗ trợ.</p></CardContent></Card></div>

  return <div className="min-w-0 space-y-5 pb-8"><DuongDanDotHoc />
    <PageHeader title="Quản lý đợt học nghị quyết" description="Quản lý các đợt học tập nghị quyết trong phạm vi được phân quyền." actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void listQuery.refetch()} disabled={listQuery.isFetching}><RefreshCw className={listQuery.isFetching ? 'animate-spin' : ''} />Làm mới</Button>{can(cacMaQuyen.tao) && <Button onClick={openCreate}><Plus />Tạo đợt học</Button>}</div>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatisticCard label="Tổng số buổi học" value={listQuery.data?.tongHop?.soBuoi ?? '—'} icon={<BookOpenCheck />} />
      {(['DANG_DIEN_RA', 'SAP_DIEN_RA', 'DA_KET_THUC'] as const).map((value) => <StatisticCard key={value} tone={value === 'SAP_DIEN_RA' ? 'warning' : value === 'DANG_DIEN_RA' ? 'info' : 'success'} label={nhanTrangThaiDotHoc[value]} value={listQuery.isError ? '—' : listQuery.data?.tongHop ? listQuery.data.tongHop.theoTrangThai[value] ?? 0 : '—'} icon={value === 'SAP_DIEN_RA' ? <CalendarDays /> : value === 'DANG_DIEN_RA' ? <CircleCheck /> : <Clock3 />} />)}
    </div>
    <Tabs value={status === 'DA_HUY' ? 'all' : status} onValueChange={(value) => { setStatus(value); setPage(1) }}><TabsList variant="line" className="max-w-full overflow-x-auto"><TabsTrigger value="all">Tất cả{Object.values(listQuery.data?.tongHop?.theoTrangThai ?? {}).reduce((a,b)=>a+b,0) ? ` (${Object.values(listQuery.data?.tongHop?.theoTrangThai ?? {}).reduce((a,b)=>a+b,0)})` : ''}</TabsTrigger>{statusFilters.slice(1).map((item) => { const count = listQuery.data?.tongHop?.theoTrangThai[item] ?? 0; return <TabsTrigger key={item} value={item}>{nhanTrangThaiDotHoc[item as TrangThaiDotHoc]}{count ? ` (${count})` : ''}</TabsTrigger> })}</TabsList></Tabs>
    <Card className="min-w-0 gap-0 py-0"><CardContent className="space-y-4 p-4 md:p-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(14rem,1.5fr)_minmax(14rem,1.25fr)_minmax(9rem,.85fr)_minmax(9rem,.85fr)_auto] items-end">
      <div className="space-y-2"><Label htmlFor="campaign-search">Tìm tên hoặc mã đợt</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input id="campaign-search" className="pl-9" placeholder="Nhập tên hoặc mã đợt học" value={search} onChange={(event) => setSearch(event.target.value)} /></div></div>
      {can('TO_CHUC_XEM') && <div className="space-y-2"><Label htmlFor="campaign-unit">Đơn vị tổ chức</Label><Select searchable loading={unitsQuery.isFetching} value={donViToChuc} onValueChange={(value) => { datDonViToChuc(value); setPage(1) }}><SelectTrigger id="campaign-unit" className="h-9 w-full min-w-0 [&>span]:truncate"><SelectValue placeholder="Tất cả đơn vị" /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả đơn vị</SelectItem>{flattenUnits(unitsQuery.data ?? []).filter(unit => unit.active).map(unit => <SelectItem key={unit.id} value={unit.id}>{`${'— '.repeat(unit.level)}${unit.name}`}</SelectItem>)}</SelectContent></Select></div>}
      <div className="space-y-2"><Label htmlFor="campaign-status">Trạng thái</Label><Select value={status} onValueChange={(value) => { setStatus(value); setPage(1) }}><SelectTrigger id="campaign-status" className="h-9 w-full min-w-0"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả trạng thái</SelectItem>{statuses.map((value) => <SelectItem key={value} value={value}>{nhanTrangThaiDotHoc[value]}</SelectItem>)}</SelectContent></Select></div>
      {can('NAM_HOC_XEM') && <div className="space-y-2"><Label htmlFor="campaign-year">Năm học</Label><Select searchable onLoadMore={truyVanNamHoc.hasNextPage ? () => { void truyVanNamHoc.fetchNextPage() } : undefined} loading={truyVanNamHoc.isFetching} value={namHoc} onValueChange={(value) => { datNamHoc(value); setPage(1) }}><SelectTrigger id="campaign-year" className="h-9 w-full min-w-0"><SelectValue placeholder="Tất cả năm học" /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả năm học</SelectItem>{cacLuaChonNamHoc.map((item) => <SelectItem key={item.ma} value={item.ma}>{item.tenNamHoc}</SelectItem>)}</SelectContent></Select></div>}
      <Button variant="outline" className="h-9" onClick={resetFilters}><XCircle />Đặt lại</Button>
    </div>
    <div className="overflow-x-auto rounded-lg">
    {listQuery.isLoading ? <div className="space-y-3 py-5">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div> : listQuery.isError ? <div className="py-10 text-center"><p className="mb-3 text-sm text-destructive">{normalizeApiError(listQuery.error).message}</p><Button variant="outline" onClick={() => void listQuery.refetch()}>Thử tải lại</Button></div> : !rows.length ? <div className="py-8"><EmptyState title="Chưa có đợt học phù hợp" description="Thử điều chỉnh bộ lọc hoặc tạo đợt học nếu bạn có quyền." /></div> : <TooltipProvider><Table className="min-w-[1480px] table-fixed"><colgroup><col className="w-14" /><col className="w-[340px]" /><col className="w-[220px]" /><col className="w-[280px]" /><col className="w-20" /><col className="w-24" /><col className="w-32" /><col className="w-40" /><col className="w-24" /></colgroup><TableHeader><TableRow><TableHead className="w-14">STT</TableHead><TableHead>Tên đợt học</TableHead><TableHead>Thời gian</TableHead><TableHead>Đơn vị học</TableHead><TableHead>Số buổi</TableHead><TableHead>Tham dự</TableHead><TableHead>Tiến độ</TableHead><TableHead>Trạng thái đợt học</TableHead><TableActionHead className="sticky right-0 bg-card">Thao tác</TableActionHead></TableRow></TableHeader><TableBody>{rows.map((row, index) => <TableRow key={row.ma}><TableCell>{(page - 1) * size + index + 1}</TableCell><TableCell className="whitespace-normal break-words"><Tooltip><TooltipTrigger asChild><button type="button" className="w-full whitespace-normal break-words text-left font-medium text-primary hover:underline" onClick={() => navigate(`/hoc-tap-nghi-quyet/dot/${row.ma}`)}>{row.ten}</button></TooltipTrigger><TooltipContent>{row.ten}</TooltipContent></Tooltip></TableCell><TableCell className="whitespace-nowrap">{toLocalDateInput(row.ngayBatDau).split('-').reverse().join('/')} – {toLocalDateInput(row.ngayKetThuc).split('-').reverse().join('/')}</TableCell><TableCell className="whitespace-normal break-words"><Tooltip><TooltipTrigger asChild><span className="whitespace-normal break-words">{row.phamVi?.length ? row.phamVi.map(unit => unitNames.get(unit.maDonVi)).filter(Boolean).join(', ') : '—'}</span></TooltipTrigger><TooltipContent>{row.phamVi?.map(unit => unitNames.get(unit.maDonVi)).filter(Boolean).join(', ') || 'Không có đơn vị trong phạm vi xem'}</TooltipContent></Tooltip></TableCell><TableCell>{row.tongHop?.soBuoi ?? '—'}</TableCell><TableCell>{row.tongHop ? `${row.tongHop.coMat}/${row.tongHop.duKien}` : '—'}</TableCell><TableCell>{row.tongHop ? <div className="w-24 space-y-1"><Progress value={row.tongHop.soBuoi ? row.tongHop.hoanThanh*100/row.tongHop.soBuoi : 0} tone={!row.tongHop.hoanThanh ? 'neutral' : row.tongHop.hoanThanh === row.tongHop.soBuoi ? 'success' : 'info'} /><span className="text-xs">{row.tongHop.soBuoi ? Math.round(row.tongHop.hoanThanh*100/row.tongHop.soBuoi) : 0}%</span></div> : '—'}</TableCell><TableCell><Badge variant={statusStyle[row.trangThai] ?? 'neutral'}>{nhanTrangThaiDotHoc[row.trangThai] ?? row.trangThai}</Badge></TableCell><TableActionCell className="sticky right-0 bg-card"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Thao tác đợt học"><Ellipsis /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => navigate(`/hoc-tap-nghi-quyet/dot/${row.ma}`)}><Eye />Xem chi tiết</DropdownMenuItem>{can(cacMaQuyen.sua) && !['DA_KET_THUC', 'DA_HUY'].includes(row.trangThai) && <DropdownMenuItem onClick={() => openEdit(row)}><Pencil />Chỉnh sửa</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu></TableActionCell></TableRow>)}</TableBody></Table></TooltipProvider>}
    </div>
      <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Đang xem {total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total ?? 0)} trong {total ?? 0} đợt học</p><div className="flex flex-wrap items-center gap-2"><Label htmlFor="campaign-page-size" className="text-sm text-muted-foreground">Số dòng</Label><Select value={String(size)} onValueChange={(value) => { setSize(Number(value)); setPage(1) }}><SelectTrigger id="campaign-page-size" className="w-20"><SelectValue /></SelectTrigger><SelectContent>{[10, 25, 50, 100].map((value) => <SelectItem key={value} value={String(value)}>{value}</SelectItem>)}</SelectContent></Select><Pagination className="mx-0 w-auto"><PaginationContent><PaginationItem><PaginationPrevious href="#" onClick={(event) => { event.preventDefault(); if(page>1)setPage(page-1) }} aria-disabled={page<=1}>Trước</PaginationPrevious></PaginationItem><PaginationItem><span className="px-2 text-sm">{page} / {pages}</span></PaginationItem><PaginationItem><PaginationNext href="#" onClick={(event) => { event.preventDefault(); if(page<pages)setPage(page+1) }} aria-disabled={page>=pages}>Sau</PaginationNext></PaginationItem></PaginationContent></Pagination></div></div>
    </CardContent>
    </Card>
    <BieuMauDotHoc loadingNamHoc={truyVanNamHoc.isFetching} onLoadMoreNamHoc={truyVanNamHoc.hasNextPage ? () => { void truyVanNamHoc.fetchNextPage() } : undefined} key={`${formOpen}-${editing?.ma ?? 'new'}`} open={formOpen} onOpenChange={setFormOpen} dotHoc={editing} cacNamHoc={truyVanNamHoc.data?.pages.flatMap(page => page.duLieu) ?? []} units={unitsQuery.data ?? []} loiNamHoc={!can('NAM_HOC_XEM') || Boolean(truyVanNamHoc.isError)} unitsError={!can('TO_CHUC_XEM') || Boolean(unitsQuery.isError)} saving={mutation.isPending} pendingIntent={mutation.variables?.intent} canConfirm={can('HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT')} onSubmit={(value, intent) => mutation.mutate({ value, intent })} />
  </div>
}
