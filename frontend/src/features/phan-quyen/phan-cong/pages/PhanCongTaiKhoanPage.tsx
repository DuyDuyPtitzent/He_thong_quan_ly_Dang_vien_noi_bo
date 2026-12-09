import { normalizeApiError } from '@/core/api/client'
import { useAuth } from '@/core/auth/auth-context'
import { coQuyenTruyCapNhatKyToanHeThong } from '@/core/auth/system-log-access'
import { taiKhoanApi,type TaiKhoan } from '@/features/tai-khoan'
import { LoadingState } from '@/shared/components/LoadingState'
import { OrganizationUnitPicker } from '@/shared/components/OrganizationUnitPicker'
import { PageHeader } from '@/shared/components/PageHeader'
import { StatisticCard } from '@/shared/components/StatisticCard'
import { Badge } from '@/shared/components/ui/badge'
import { Breadcrumb,BreadcrumbItem,BreadcrumbLink,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator } from '@/shared/components/ui/breadcrumb'
import { Button } from '@/shared/components/ui/button'
import { Card,CardContent,CardHeader } from '@/shared/components/ui/card'
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator,DropdownMenuTrigger } from '@/shared/components/ui/dropdown-menu'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/shared/components/ui/select'
import { Table,TableActionCell,TableActionHead,TableBody,TableCell,TableHead,TableHeader,TableRow } from '@/shared/components/ui/table'
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query'
import { CalendarClock,ChevronLeft,ChevronRight,CircleUserRound,Ellipsis,History,Plus,RefreshCw,Search,UserRoundCheck,UserRoundX,UsersRound } from 'lucide-react'
import { useEffect,useMemo,useRef,useState } from 'react'
import { Link,useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import type { DuLieuSuaPhanCong,MucPhanCong } from '../../types/phan-quyen.types'
import { vaiTroApi } from '../../vai-tro/api/vai-tro.api'
import { phanCongApi } from '../api/phan-cong.api'
import { BieuMauPhanCongSheet } from '../components/BieuMauPhanCongSheet'
import { ChiTietPhanCongSheet } from '../components/ChiTietPhanCongSheet'
import { ThuHoiPhanCongDialog } from '../components/ThuHoiPhanCongDialog'
import { lamPhangCayDonVi } from '../services/cay-don-vi'
import { trangThaiVaiTro } from '../services/dinh-dang-phan-cong'
import type { DuLieuBieuMauPhanCong } from '../types/bieu-mau-phan-cong.types'

export function PhanCongTaiKhoanPage() {
  const auth = useAuth()
  const client = useQueryClient()
  const [searchParams] = useSearchParams()
  const maTaiKhoanLienKet = searchParams.get('maTaiKhoan') ?? ''
  const taiKhoanLienKetDaMo = useRef('')
  const [keyword, setKeyword] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [maChiBo, datMaChiBo] = useState('all')
  const [maVaiTro, datMaVaiTro] = useState('all')
  const [boLocPhanCong, datBoLocPhanCong] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState('20')
  const [taiKhoanDaChon, datTaiKhoanDaChon] = useState<TaiKhoan | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailTab, setDetailTab] = useState('assignments')
  const [editorOpen, setEditorOpen] = useState(false)
  const [phanCongDangSua, datPhanCongDangSua] = useState<MucPhanCong | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<MucPhanCong | null>(null)
  const [revokeReason, setRevokeReason] = useState('')

  useEffect(() => { const timer = window.setTimeout(() => setSearchTerm(keyword.trim()), 250); return () => window.clearTimeout(timer) }, [keyword])
  const can = (code: string) => (auth.taiKhoan?.quyenDangHoatDong ?? []).includes(code)
  const canViewSystemLogs = coQuyenTruyCapNhatKyToanHeThong(auth.taiKhoan)
  useEffect(() => {
    if (!canViewSystemLogs) {
      setDetailTab('assignments')
      void client.removeQueries({ queryKey: ['authorization', 'assignment-history'] })
    }
  }, [canViewSystemLogs, client])
  const rowsQuery = useQuery({
    queryKey: ['account-assignment-list', maTaiKhoanLienKet, searchTerm, maChiBo, maVaiTro, boLocPhanCong, page, pageSize],
    queryFn: () => taiKhoanApi.list({ ...(maTaiKhoanLienKet ? { maTaiKhoan: maTaiKhoanLienKet } : {}), tuKhoa: searchTerm, ...(maChiBo !== 'all' ? { maChiBo: maChiBo } : {}), ...(maVaiTro !== 'all' ? { maVaiTro: maVaiTro } : {}), ...(boLocPhanCong !== 'all' ? { coPhanCong: boLocPhanCong === 'assigned' ? 'CO' : 'KHONG' } : {}), trang: page, gioiHan: Number(pageSize) }),
  })
  const truyVanVaiTro = useQuery({ queryKey: ['authorization', 'roles'], queryFn: vaiTroApi.danhSach })
  const orgsQuery = useQuery({ queryKey: ['authorization', 'organization-tree'], queryFn: phanCongApi.cayDonVi })
  const truyVanCacPhanCong = useQuery({ queryKey: ['authorization', 'assignments', taiKhoanDaChon?.maTaiKhoan], queryFn: () => phanCongApi.danhSach(taiKhoanDaChon!.maTaiKhoan), enabled: detailOpen && !!taiKhoanDaChon })
  const historyQuery = useQuery({ queryKey: ['authorization', 'assignment-history', taiKhoanDaChon?.maTaiKhoan], queryFn: () => phanCongApi.lichSu(taiKhoanDaChon!.maTaiKhoan), enabled: detailOpen && detailTab === 'history' && !!taiKhoanDaChon && canViewSystemLogs && can('NHAT_KY_KIEM_TOAN_XEM') })
  const units = useMemo(() => lamPhangCayDonVi(orgsQuery.data ?? []).filter((unit) => unit.trangThai === 'DANG_HOAT_DONG'), [orgsQuery.data])
  const unitNames = useMemo(() => new Map(units.map((unit) => [unit.maDonVi, unit.tenDonVi ?? unit.maDinhDanh ?? unit.maDonVi])), [units])
  const cacVaiTroCoTheChon = useMemo(() => (truyVanVaiTro.data ?? []).filter((vaiTro) => vaiTro.trangThai === 'DANG_HOAT_DONG' && !vaiTro.laVaiTroHeThong), [truyVanVaiTro.data])
  const cacTaiKhoan = rowsQuery.data?.duLieu ?? []
  const total = rowsQuery.data?.phanTrang.tongSo ?? 0
  const pageCount = Math.max(1, Math.ceil(total / Number(pageSize)))
  const cacChiBo = rowsQuery.data?.danhMucChiBo ?? []

  useEffect(() => {
    if (!maTaiKhoanLienKet || !rowsQuery.data || taiKhoanLienKetDaMo.current === maTaiKhoanLienKet) return
    taiKhoanLienKetDaMo.current = maTaiKhoanLienKet
    const taiKhoan = rowsQuery.data.duLieu.find((item) => item.maTaiKhoan === maTaiKhoanLienKet)
    if (taiKhoan) openDetails(taiKhoan)
  }, [maTaiKhoanLienKet, rowsQuery.data])

  const taoPhanCong = useMutation({
    mutationFn: phanCongApi.tao,
    onSuccess: async () => { toast.success('Đã gán vai trò và ghi nhật ký.'); setEditorOpen(false); await invalidateData() },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })
  const capNhatPhanCong = useMutation({
    mutationFn: ({ id, input }: { id: string; input: DuLieuSuaPhanCong }) => phanCongApi.sua(id, input),
    onSuccess: async () => { toast.success('Đã cập nhật Assignment và lưu lịch sử.'); setEditorOpen(false); datPhanCongDangSua(null); await invalidateData() },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })
  const thuHoiPhanCong = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => phanCongApi.thuHoi(id, reason),
    onSuccess: async () => { toast.success('Đã thu hồi phân quyền và lưu lịch sử.'); setRevokeTarget(null); setRevokeReason(''); setDetailTab(canViewSystemLogs && can('NHAT_KY_KIEM_TOAN_XEM') ? 'history' : 'assignments'); await invalidateData() },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })

  async function invalidateData() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['account-assignment-list'] }),
      client.invalidateQueries({ queryKey: ['authorization', 'assignments', taiKhoanDaChon?.maTaiKhoan] }),
      client.invalidateQueries({ queryKey: ['authorization', 'assignment-history', taiKhoanDaChon?.maTaiKhoan] }),
    ])
  }

  function openDetails(taiKhoan: TaiKhoan, tab = 'assignments') {
    datTaiKhoanDaChon(taiKhoan)
    setDetailTab(tab)
    setDetailOpen(true)
  }
  function openGrant(taiKhoan?: TaiKhoan) {
    datTaiKhoanDaChon(taiKhoan ?? null)
    datPhanCongDangSua(null)
    setEditorOpen(true)
  }
  function openEdit(item: MucPhanCong) { datPhanCongDangSua(item); setEditorOpen(true) }
  function resetFilters() { setKeyword(''); datMaChiBo('all'); datMaVaiTro('all'); datBoLocPhanCong('all'); setPage(1) }

  function luuPhanCong(input: DuLieuBieuMauPhanCong) {
    if (phanCongDangSua) {
      const update: DuLieuSuaPhanCong = { loaiPhamVi: input.loaiPhamVi, ...(input.loaiPhamVi === 'CAY_DON_VI' ? { maDonViGoc: input.maDonViGoc } : { danhSachMaDonVi: input.danhSachMaDonVi }), ngayHieuLucDen: input.ngayHieuLucDen ?? null, lyDo: input.lyDo }
      capNhatPhanCong.mutate({ id: phanCongDangSua.maPhanCong, input: update })
    } else taoPhanCong.mutate(input as Parameters<typeof phanCongApi.tao>[0])
  }

  return <main className="space-y-5 pb-8">
    <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Trang chủ</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Phân quyền tài khoản</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
    <PageHeader title="Phân quyền tài khoản" description="Quản lý vai trò và phạm vi quyền hạn được phân công cho các tài khoản trong hệ thống." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => { void rowsQuery.refetch(); void truyVanVaiTro.refetch(); void orgsQuery.refetch() }} disabled={rowsQuery.isFetching}><RefreshCw className={rowsQuery.isFetching ? 'animate-spin' : ''} />Làm mới</Button>{can('PHAN_CONG_VAI_TRO_TAO') && <Button onClick={() => openGrant()}><Plus />Gán vai trò</Button>}</div>} />

    <section aria-label="Thống kê phân quyền" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatisticCard label="Tổng tài khoản" value={rowsQuery.isPending ? '—' : (rowsQuery.data?.thongKePhanQuyen.tongTaiKhoan ?? 0).toLocaleString('vi-VN')} icon={<UsersRound className="size-5" />} description="Trong phạm vi được quản lý" />
      <StatisticCard label="Đã phân quyền" value={rowsQuery.isPending ? '—' : (rowsQuery.data?.thongKePhanQuyen.daPhanQuyen ?? 0).toLocaleString('vi-VN')} icon={<UserRoundCheck className="size-5" />} description="Có Assignment đang hiệu lực" />
      <StatisticCard label="Chưa phân quyền" value={rowsQuery.isPending ? '—' : (rowsQuery.data?.thongKePhanQuyen.chuaPhanQuyen ?? 0).toLocaleString('vi-VN')} icon={<UserRoundX className="size-5" />} description="Không có Assignment hiệu lực" />
      <StatisticCard label="Sắp hết hạn" value={rowsQuery.isPending ? '—' : (rowsQuery.data?.thongKePhanQuyen.sapHetHan ?? 0).toLocaleString('vi-VN')} icon={<CalendarClock className="size-5" />} description="Assignment hết hạn trong 30 ngày" />
    </section>

    <Card className="gap-0 py-0"><CardHeader className="border-b px-4 py-4 sm:px-5"><div className="grid gap-3 xl:grid-cols-[minmax(240px,1.5fr)_repeat(3,minmax(155px,1fr))_auto]">
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Tìm tài khoản" className="pl-9" placeholder="Tìm họ tên hoặc tên đăng nhập" value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} /></div>
      <OrganizationUnitPicker label="Chi bộ" value={maChiBo} onValueChange={(value) => { datMaChiBo(value); setPage(1) }} allOption={{ value: 'all', label: 'Tất cả Chi bộ' }} options={cacChiBo.map((chiBo) => ({ value: chiBo.ma, label: chiBo.ten ?? chiBo.ma }))} placeholder="Tất cả Chi bộ" />
      <FilterSelect label="Vai trò" value={maVaiTro} onValueChange={(value) => { datMaVaiTro(value); setPage(1) }} options={ [['all', 'Tất cả vai trò'], ...cacVaiTroCoTheChon.map((vaiTro) => [vaiTro.ma, vaiTro.ten] as [string, string])] } />
      <FilterSelect label="Trạng thái phân quyền" value={boLocPhanCong} onValueChange={(value) => { datBoLocPhanCong(value); setPage(1) }} options={ [['all', 'Tất cả trạng thái'], ['assigned', 'Đã phân quyền'], ['unassigned', 'Chưa phân quyền']] } />
      <Button variant="ghost" disabled={!keyword && maChiBo === 'all' && maVaiTro === 'all' && boLocPhanCong === 'all'} onClick={resetFilters}>Đặt lại bộ lọc</Button>
    </div></CardHeader><CardContent className="p-0">
      {rowsQuery.isPending ? <LoadingState /> : <div className="overflow-x-auto"><Table className="min-w-[1040px]"><TableHeader><TableRow className="bg-muted/30 hover:bg-muted/30"><TableHead className="w-16">STT</TableHead><TableHead>Họ và tên</TableHead><TableHead>Tên đăng nhập</TableHead><TableHead>Chi bộ</TableHead><TableHead>Vai trò</TableHead><TableHead>Trạng thái</TableHead><TableActionHead className="w-16 text-right">Thao tác</TableActionHead></TableRow></TableHeader><TableBody>
        {cacTaiKhoan.map((taiKhoan, index) => <TableRow key={taiKhoan.maTaiKhoan}>
          <TableCell className="text-muted-foreground">{(page - 1) * Number(pageSize) + index + 1}</TableCell>
          <TableCell>{taiKhoan.hoVaTen ?? <span className="text-muted-foreground">Chưa liên kết hồ sơ</span>}</TableCell>
          <TableCell className="font-medium">{taiKhoan.tenDangNhap}</TableCell>
          <TableCell>{taiKhoan.chiBoHienTai ?? <span className="text-muted-foreground">—</span>}</TableCell>
          <TableCell>{taiKhoan.phamViPhanCong.length ? <span>{taiKhoan.phamViPhanCong[0]?.tenVaiTro}{taiKhoan.phamViPhanCong.length > 1 && <span className="ml-1 text-sm text-muted-foreground">+{taiKhoan.phamViPhanCong.length - 1} vai trò</span>}</span> : <span className="text-muted-foreground">Chưa có</span>}</TableCell>
          <TableCell><Badge variant={trangThaiVaiTro(taiKhoan) ? 'success' : 'neutral'}>{trangThaiVaiTro(taiKhoan) ? 'Đã phân quyền' : 'Chưa phân quyền'}</Badge></TableCell>
          <TableActionCell className="text-right"><RowActions taiKhoan={taiKhoan} can={can} canViewSystemLogs={canViewSystemLogs} onDetail={() => openDetails(taiKhoan)} onGrant={() => openGrant(taiKhoan)} onHistory={() => openDetails(taiKhoan, 'history')} /></TableActionCell>
        </TableRow>)}
      </TableBody></Table></div>}
      {rowsQuery.isError && <p role="alert" className="px-5 py-4 text-sm text-destructive">{normalizeApiError(rowsQuery.error).message}</p>}
      {!rowsQuery.isPending && !rowsQuery.isError && !cacTaiKhoan.length && <div className="px-4 py-14 text-center"><p className="font-medium">Không tìm thấy tài khoản phù hợp</p><p className="mt-1 text-sm text-muted-foreground">Danh sách chỉ bao gồm tài khoản trong phạm vi được cấp.</p></div>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5"><div className="flex items-center gap-3 text-sm text-muted-foreground"><span>{total.toLocaleString('vi-VN')} tài khoản</span><Label htmlFor="assignment-page-size" className="font-normal text-muted-foreground">Số dòng</Label><Select value={pageSize} onValueChange={(value) => { setPageSize(value); setPage(1) }}><SelectTrigger id="assignment-page-size" className="h-8 w-[82px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="10">10</SelectItem><SelectItem value="20">20</SelectItem><SelectItem value="50">50</SelectItem></SelectContent></Select><span>Trang {page} / {pageCount}</span></div><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1 || rowsQuery.isFetching} onClick={() => setPage((value) => value - 1)}><ChevronLeft />Trước</Button><Button variant="outline" size="sm" disabled={page >= pageCount || rowsQuery.isFetching} onClick={() => setPage((value) => value + 1)}>Sau<ChevronRight /></Button></div></div>
    </CardContent></Card>

    <ChiTietPhanCongSheet taiKhoan={taiKhoanDaChon} open={detailOpen} onOpenChange={setDetailOpen} initialTab={detailTab} cacPhanCong={truyVanCacPhanCong.data ?? []} dangTaiPhanCong={truyVanCacPhanCong.isPending} loiPhanCong={truyVanCacPhanCong.isError ? normalizeApiError(truyVanCacPhanCong.error).message : ''} history={historyQuery.data ?? []} historyLoading={historyQuery.isPending} historyError={historyQuery.isError ? normalizeApiError(historyQuery.error).message : ''} unitNames={unitNames} canViewHistory={canViewSystemLogs && can('NHAT_KY_KIEM_TOAN_XEM')} canGrant={can('PHAN_CONG_VAI_TRO_TAO')} canEdit={can('PHAN_CONG_VAI_TRO_SUA')} canRevoke={can('PHAN_CONG_VAI_TRO_THU_HOI')} onGrant={() => openGrant(taiKhoanDaChon ?? undefined)} onEdit={openEdit} onRevoke={(item) => { setRevokeTarget(item); setRevokeReason('') }} />
    <BieuMauPhanCongSheet open={editorOpen} onOpenChange={(open) => { setEditorOpen(open); if (!open) datPhanCongDangSua(null) }} taiKhoan={taiKhoanDaChon} phanCong={phanCongDangSua} cacVaiTro={cacVaiTroCoTheChon} loiVaiTro={truyVanVaiTro.isError ? normalizeApiError(truyVanVaiTro.error).message : ''} units={units} unitsError={orgsQuery.isError ? normalizeApiError(orgsQuery.error).message : ''} saving={taoPhanCong.isPending || capNhatPhanCong.isPending} onSubmit={luuPhanCong} />
    <ThuHoiPhanCongDialog phanCong={revokeTarget} tenTaiKhoan={taiKhoanDaChon?.tenDangNhap ?? ''} reason={revokeReason} unitNames={unitNames} onReasonChange={setRevokeReason} pending={thuHoiPhanCong.isPending} onOpenChange={(open) => { if (!open) setRevokeTarget(null) }} onConfirm={() => { if (revokeTarget) thuHoiPhanCong.mutate({ id: revokeTarget.maPhanCong, reason: revokeReason.trim() }) }} />
  </main>
}

function RowActions({ taiKhoan, can, canViewSystemLogs, onDetail, onGrant, onHistory }: { taiKhoan: TaiKhoan; can: (code: string) => boolean; canViewSystemLogs: boolean; onDetail: () => void; onGrant: () => void; onHistory: () => void }) {
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Hành động với ${taiKhoan.tenDangNhap}`}><Ellipsis /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={onDetail}><CircleUserRound />Xem chi tiết</DropdownMenuItem>{can('PHAN_CONG_VAI_TRO_TAO') && <DropdownMenuItem onSelect={onGrant}><Plus />Gán vai trò</DropdownMenuItem>}{canViewSystemLogs && can('NHAT_KY_KIEM_TOAN_XEM') && <><DropdownMenuSeparator /><DropdownMenuItem onSelect={onHistory}><History />Xem lịch sử</DropdownMenuItem></>}</DropdownMenuContent></DropdownMenu>
}

function FilterSelect({ label, value, options, onValueChange }: { label: string; value: string; options: [string, string][]; onValueChange: (value: string) => void }) {
  return <div><Label className="sr-only">{label}</Label><Select searchable value={value} onValueChange={onValueChange}><SelectTrigger aria-label={label} className="w-full"><SelectValue /></SelectTrigger><SelectContent>{options.map(([optionValue, optionLabel]) => <SelectItem key={optionValue} value={optionValue}>{optionLabel}</SelectItem>)}</SelectContent></Select></div>
}