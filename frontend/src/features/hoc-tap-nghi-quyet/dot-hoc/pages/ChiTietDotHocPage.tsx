import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BookOpenCheck, CalendarDays, Check, CircleAlert, Clock3, Download, FileText, Paperclip, Pencil, RefreshCw, Upload, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { normalizeApiError } from '@/core/api/client.ts'
import { useAuth } from '@/core/auth/auth-context.ts'
import { EmptyState } from '@/shared/components/EmptyState.tsx'
import { PageHeader } from '@/shared/components/PageHeader.tsx'
import { StatisticCard } from '@/shared/components/StatisticCard.tsx'
import { Button } from '@/shared/components/ui/button.tsx'
import { Badge } from '@/shared/components/ui/badge.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card.tsx'
import { Progress } from '@/shared/components/ui/progress.tsx'
import { Skeleton } from '@/shared/components/ui/skeleton.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs.tsx'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/components/ui/tooltip.tsx'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog.tsx'
import { BieuMauDotHoc } from '../components/BieuMauDotHoc.tsx'
import { DuongDanDotHoc } from '../components/DuongDanDotHoc.tsx'
import { BangBuoiHocTrongDot } from '../components/BangBuoiHocTrongDot.tsx'
import { BangTaiLieuDotHoc } from '../components/BangTaiLieuDotHoc.tsx'
import { BieuMauBuoiHoc, type BieuMauBuoiHocSubmission } from '../../buoi-hoc/components/BieuMauBuoiHoc.tsx'
import { dotHocApi } from '../api/dot-hoc.api.ts'
import { buoiHocApi } from '../../buoi-hoc/api/buoi-hoc.api.ts'
import { nhanTrangThaiDotHoc, flattenUnits, formatDate, formatDateTime, formatSize } from '../services/dinh-dang-dot-hoc.ts'
import { dongBoPhanCongPhuTrach } from '../../buoi-hoc/services/bieu-mau-buoi-hoc.ts'

type TrangThaiBuoiHoc = 'NHAP' | 'DA_LEN_LICH' | 'DANG_DIEN_RA' | 'DA_KET_THUC' | 'DA_HUY'
const cacTrangThaiBuoiHoc: TrangThaiBuoiHoc[] = ['NHAP', 'DA_LEN_LICH', 'DANG_DIEN_RA', 'DA_KET_THUC', 'DA_HUY']
const nhanBuoiHoc: Record<TrangThaiBuoiHoc, string> = { NHAP: 'Bản nháp', DA_LEN_LICH: 'Sắp diễn ra', DANG_DIEN_RA: 'Đang diễn ra', DA_KET_THUC: 'Đã kết thúc', DA_HUY: 'Đã hủy' }
const kieuNhanBuoiHoc: Record<TrangThaiBuoiHoc, 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'inactive'> = { NHAP: 'neutral', DA_LEN_LICH: 'warning', DANG_DIEN_RA: 'info', DA_KET_THUC: 'success', DA_HUY: 'inactive' }
const pageSize = 10
const durationDays = (start: string, end: string) => { const a = new Date(start); const b = new Date(end); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.max(1, Math.floor((b.getTime() - a.getTime()) / 86_400_000) + 1) }
const percentText = (value: number | null | undefined) => value == null ? 'Chưa có dữ liệu' : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value) + '%'

export function ChiTietDotHocPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const { taiKhoan } = useAuth()
  const cacQuyen = taiKhoan?.quyenDangHoatDong ?? []
  const can = (quyen: string) => cacQuyen.includes(quyen)
  const phanCong = taiKhoan?.maPhanCongVaiTroDangHoatDong
  const [tab, setTab] = useState('overview')
  const [trangBuoiHoc, datTrangBuoiHoc] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [moBieuMauBuoi, setBieuMauBuoiHocOpen] = useState(false)
  const detail = useQuery({ queryKey: ['resolution-learning', 'campaign', phanCong, id], queryFn: () => dotHocApi.detail(id), enabled: Boolean(id && can('HOC_TAP_NGHI_QUYET_DOT_XEM')), refetchInterval: 60_000 })
  const coTheXemCacBuoiHoc = can('HOC_TAP_NGHI_QUYET_BUOI_XEM')
  const cacBuoiHoc = useQuery({ queryKey: ['resolution-learning', 'campaign-sessions', phanCong, id, trangBuoiHoc], queryFn: () => dotHocApi.cacBuoiHoc(id, { trang: trangBuoiHoc, gioiHan: pageSize }), enabled: Boolean(id && coTheXemCacBuoiHoc && can('HOC_TAP_NGHI_QUYET_DOT_XEM')) })
  const soLuongBuoiHoc = useQueries({ queries: cacTrangThaiBuoiHoc.map(status => ({ queryKey: ['resolution-learning', 'campaign-session-count', phanCong, id, status], queryFn: () => dotHocApi.cacBuoiHoc(id, { trang: 1, gioiHan: pageSize, trangThai: status }), enabled: Boolean(id && coTheXemCacBuoiHoc && can('HOC_TAP_NGHI_QUYET_DOT_XEM')), staleTime: 30_000 })) })
  const canViewStatistics = can('HOC_TAP_NGHI_QUYET_THONG_KE_XEM')
  const statistics = useQuery({ queryKey: ['resolution-learning', 'campaign-statistics', phanCong, id], queryFn: () => dotHocApi.statistics(id), enabled: Boolean(id && canViewStatistics) })
  const canReadCatalog = can('CAU_HINH_DANH_MUC_XEM') || can('HOC_TAP_NGHI_QUYET_BUOI_TAO')
  const catalog = useQuery({ queryKey: ['resolution-learning', 'session-type-catalog', phanCong], queryFn: () => dotHocApi.danhMucHinhThucBuoi(), enabled: canReadCatalog, staleTime: 60_000 })
  const cacNamHoc = useInfiniteQuery({ queryKey: ['resolution-learning', 'years', phanCong], initialPageParam: 1, queryFn: ({ pageParam }) => dotHocApi.cacNamHoc(pageParam), getNextPageParam: (last, pages) => pages.flatMap(p => p.duLieu).length < last.phanTrang.tongSo ? pages.length + 1 : undefined, enabled: formOpen && can('NAM_HOC_XEM') })
  const cayDonViToChuc = useQuery({ queryKey: ['resolution-learning', 'units', phanCong], queryFn: () => dotHocApi.units(), enabled: can('TO_CHUC_XEM') })
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ['resolution-learning'] }) }
  const save = useMutation({ mutationFn: (input: import('../types/dot-hoc.ts').DuLieuDotHoc) => dotHocApi.update(id, input), onSuccess: async () => { await refresh(); setFormOpen(false); toast.success('Đã cập nhật thông tin đợt học.') }, onError: error => toast.error(normalizeApiError(error).message) })
  const taoBuoiHoc = useMutation({ mutationFn: async (input: BieuMauBuoiHocSubmission) => {
    const { cacMaTaiKhoanPhuTrach, ...duLieuBuoiHoc } = input
    const created = await buoiHocApi.create(id, duLieuBuoiHoc)
    const dongBoPhanCong = can('HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY') && cacMaTaiKhoanPhuTrach.length
      ? await dongBoPhanCongPhuTrach(created.ma, [], cacMaTaiKhoanPhuTrach, buoiHocApi)
      : undefined
    return { created, assignmentSync: dongBoPhanCong }
  }, onSuccess: async ({ created, assignmentSync: dongBoPhanCong }) => {
    await refresh()
    setBieuMauBuoiHocOpen(false)
    if (dongBoPhanCong?.thatBai.length) toast.error(`Đã tạo buổi học nhưng chỉ lưu được ${dongBoPhanCong.daThayDoi}/${dongBoPhanCong.daThayDoi + dongBoPhanCong.thatBai.length} thao tác phân công. Mở chi tiết buổi để kiểm tra và hoàn tất.`)
    else toast.success('Đã tạo buổi học và lưu các phân công phụ trách.')
    if (created?.ma) navigate(`/hoc-tap-nghi-quyet/buoi/${created.ma}?dotId=${id}`)
  }, onError: error => toast.error(normalizeApiError(error).message) })
  const transition = useMutation({ mutationFn: (action: 'end' | 'cancel') => action === 'end' ? dotHocApi.end(id) : dotHocApi.cancel(id), onSuccess: async (_, action) => { await refresh(); toast.success(action === 'end' ? 'Đợt học đã được kết thúc.' : 'Đợt học đã được hủy. Dữ liệu nghiệp vụ được giữ nguyên.') }, onError: error => toast.error(normalizeApiError(error).message) })
  const activation = useMutation({ mutationFn: () => dotHocApi.activate(id), onSuccess: async created => { await refresh(); toast.success(`Đợt học đã được kích hoạt: ${created.trangThai === 'SAP_DIEN_RA' ? 'Sắp diễn ra' : 'Đang diễn ra'}.`) }, onError: error => toast.error(normalizeApiError(error).message) })
  const upload = useMutation({ mutationFn: (file: File) => dotHocApi.upload(id, file), onSuccess: async file => { await refresh(); toast.success('Đã tải lên tệp “' + file.tenTepGoc + '”.') }, onError: error => toast.error(normalizeApiError(error).message) })
  const download = useMutation({ mutationFn: async (file: { id: string; name: string }) => ({ file, blob: await dotHocApi.download(file.id) }), onSuccess: ({ file, blob }) => { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = file.name; anchor.click(); URL.revokeObjectURL(url); toast.success('Đã tải xuống “' + file.name + '”.') }, onError: error => toast.error(normalizeApiError(error).message) })
  const remove = useMutation({ mutationFn: (fileId: string) => dotHocApi.removeTepDinhKem(fileId), onSuccess: async () => { await refresh(); toast.success('Tệp đã được đánh dấu xóa.') }, onError: error => toast.error(normalizeApiError(error).message) })

  if (!can('HOC_TAP_NGHI_QUYET_DOT_XEM')) return <Card><CardContent className="py-12 text-center"><p className="font-medium">Bạn chưa được cấp quyền xem đợt học.</p><p className="mt-1 text-sm text-muted-foreground">Chọn Assignment có Permission phù hợp hoặc liên hệ quản trị viên.</p><Button className="mt-4" variant="outline" onClick={() => navigate('/hoc-tap-nghi-quyet/dot')}>Về danh sách</Button></CardContent></Card>
  if (detail.isLoading) return <div className="space-y-5"><Skeleton className="h-16 w-full" /><Skeleton className="h-32 w-full" /><Skeleton className="h-72 w-full" /></div>
  if (detail.isError || !detail.data) return <Card><CardContent className="py-10 text-center"><p className="mb-3 text-sm text-destructive">{detail.isError ? normalizeApiError(detail.error).message : 'Không tìm thấy thông tin đợt học.'}</p><Button variant="outline" onClick={() => void detail.refetch()}>Thử tải lại</Button><Button className="ml-2" variant="ghost" onClick={() => navigate('/hoc-tap-nghi-quyet/dot')}>Về danh sách</Button></CardContent></Card>

  const dotHoc = detail.data
  const unitNames = new Map(flattenUnits(cayDonViToChuc.data ?? []).map(unit => [unit.id, unit.name]))
  const files = dotHoc.tepDinhKem ?? []
  const mutable = !['DA_KET_THUC', 'DA_HUY'].includes(dotHoc.trangThai)
  const canEdit = can('HOC_TAP_NGHI_QUYET_DOT_SUA') && mutable
  const canTransition = can('HOC_TAP_NGHI_QUYET_DOT_KET_THUC') && mutable
  const canActivate = can('HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT') && dotHoc.trangThai === 'NHAP'
  const canUpload = can('HOC_TAP_TEP_TAI_LEN') && mutable
  const canDownload = can('HOC_TAP_TEP_TAI_XUONG')
  const canDelete = can('HOC_TAP_TEP_XOA')
  const counts = new Map(cacTrangThaiBuoiHoc.map((status, index) => [status, soLuongBuoiHoc[index]?.data?.phanTrang.tongSo ?? 0]))
  const countsUnavailable = !coTheXemCacBuoiHoc || soLuongBuoiHoc.some(query => query.isPending || query.isError)
  const tongSoBuoiHoc = countsUnavailable ? null : cacTrangThaiBuoiHoc.filter(status => status !== 'DA_HUY').reduce((sum, status) => sum + (counts.get(status) ?? 0), 0)
  const cacBuoiDaKetThuc = counts.get('DA_KET_THUC') ?? 0
  const completion = tongSoBuoiHoc ? Math.round(cacBuoiDaKetThuc * 1000 / tongSoBuoiHoc) / 10 : 0
  const duration = durationDays(dotHoc.ngayBatDau, dotHoc.ngayKetThuc)
  const formNames = new Map((catalog.data?.giaTri ?? []).map(item => [item.maGiaTri, item.tenHienThi]))
  const stat = statistics.data
  const organizer = dotHoc.donViToChuc?.tenDonVi?.[0]?.ten ?? 'Chưa cập nhật'
  const upcoming = (cacBuoiHoc.data?.duLieu ?? []).filter(item => item.trangThai === 'DA_LEN_LICH' && new Date(item.batDauLuc).getTime() > Date.now() && new Date(item.batDauLuc).getTime() < Date.now() + 3 * 86_400_000)
  const actionItems = [
    ...(!dotHoc.maNguoiPhuTrach && mutable ? [{ text: 'Chưa phân công người phụ trách đợt học', action: () => setFormOpen(true) }] : []),
    ...upcoming.map(item => ({ text: 'Buổi học sắp diễn ra: ' + item.ten, action: () => setTab('sessions') })),
  ]
  const applyScope = dotHoc.phamVi.map(unit => unitNames.get(unit.maDonVi)).filter(Boolean).join(', ') || (dotHoc.phamVi.length ? dotHoc.phamVi.length + ' đơn vị thuộc phạm vi' : 'Chưa khai báo')
  const downloadFile = (file: { ma: string; tenTepGoc: string }) => download.mutate({ id: file.ma, name: file.tenTepGoc })

  return <div className="min-w-0 space-y-6 pb-8">
    <DuongDanDotHoc detail />
    <PageHeader layout="split" leading={<span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><BookOpenCheck className="size-5" /></span>} title={dotHoc.ten} actions={<div className="flex flex-wrap gap-2 xl:flex-nowrap xl:justify-end"><Button className="px-2" size="sm" variant="outline" asChild><Link to="/hoc-tap-nghi-quyet/dot"><ArrowLeft />Quay lại danh sách</Link></Button><Button className="px-2" size="sm" variant="outline" onClick={() => void detail.refetch()} disabled={detail.isFetching}><RefreshCw className={detail.isFetching ? 'animate-spin' : ''} />Làm mới</Button>{canEdit && <Button className="px-2" size="sm" variant="outline" onClick={() => setFormOpen(true)}><Pencil />Chỉnh sửa đợt</Button>}{canActivate && <ConfirmDialog trigger={<Button className="px-2" size="sm" disabled={activation.isPending}>Kích hoạt đợt</Button>} title="Kích hoạt đợt học?" description="Backend sẽ kiểm tra lại phạm vi, năm học, đơn vị, người phụ trách và lịch. Đợt sẽ ở trạng thái Sắp diễn ra hoặc Đang diễn ra theo thời điểm hiện tại." confirmLabel="Kích hoạt đợt" loading={activation.isPending} onConfirm={() => activation.mutate()} />}{canTransition && <><ConfirmDialog trigger={<Button className="px-2" size="sm" disabled={dotHoc.trangThai !== 'DANG_DIEN_RA'} title="Chỉ kết thúc đợt đang diễn ra">Kết thúc đợt</Button>} title="Kết thúc đợt học?" description="Đợt chỉ được kết thúc khi thỏa điều kiện nghiệp vụ. Dữ liệu liên quan được giữ nguyên." confirmLabel="Kết thúc đợt" loading={transition.isPending} onConfirm={() => transition.mutate('end')} /><ConfirmDialog trigger={<Button className="px-2" size="sm" variant="destructive">Hủy đợt</Button>} title="Hủy đợt học?" description="Đợt được chuyển sang trạng thái Đã hủy; hệ thống không xóa dữ liệu liên quan." confirmLabel="Hủy đợt" destructive loading={transition.isPending} onConfirm={() => transition.mutate('cancel')} /></>}</div>} />

    <div className={`min-w-0 items-start gap-5 ${tab === 'overview' ? 'grid xl:grid-cols-[minmax(0,2.3fr)_minmax(22rem,1.2fr)]' : ''}`}>
      <div className="min-w-0 space-y-5 pt-2">
        <section aria-label="Tổng quan đợt học" className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatisticCard equalHeight compact typography="body" label="Tiến độ buổi học" value={tongSoBuoiHoc == null ? 'Đang tải…' : cacBuoiDaKetThuc + '/' + tongSoBuoiHoc} icon={<BookOpenCheck />} />
          <StatisticCard equalHeight compact typography="body" label="Tỷ lệ tham gia" value={canViewStatistics ? percentText(stat?.tyLeThamGia) : '—'} icon={<UsersRound />} />
          <StatisticCard equalHeight compact typography="body" label="Đơn vị tổ chức" value={organizer} icon={<BookOpenCheck />} />
        </section>

    <Tabs value={tab} onValueChange={setTab} className="min-w-0">
      <div className="w-full overflow-x-auto"><TabsList variant="line" aria-label="Nội dung đợt học" className="w-fit min-w-max justify-start border-b-0"><TabsTrigger className="flex-none" value="overview">Tổng quan</TabsTrigger><TabsTrigger className="flex-none" value="sessions">Buổi học</TabsTrigger><TabsTrigger className="flex-none" value="files">Tệp đính kèm</TabsTrigger>{canViewStatistics && <TabsTrigger className="flex-none" value="statistics">Thống kê</TabsTrigger>}</TabsList></div>
      <TabsContent value="overview" className="mt-4 space-y-5">
        <div className="min-w-0 space-y-5">
            <Card className="gap-0 py-0"><CardHeader className="px-4 pb-0 pt-4"><SectionTitle icon={<FileText />} label="Thông tin đợt học" /></CardHeader><CardContent className="px-4 pb-4 pt-3"><dl className="grid gap-x-6 sm:grid-cols-2"><DetailField label="Tên đợt học" value={dotHoc.ten} /><DetailField label="Mã đợt" value={dotHoc.maDot} /><DetailField label="Năm học" value={dotHoc.namHoc?.tenNamHoc ?? 'Chưa xác định'} /><DetailField label="Đơn vị tổ chức" value={organizer} /><DetailField label="Ngày bắt đầu" value={formatDate(dotHoc.ngayBatDau)} /><DetailField label="Ngày kết thúc" value={formatDate(dotHoc.ngayKetThuc)} /><DetailField label="Người phụ trách" value={dotHoc.nguoiPhuTrach?.tenDangNhap ?? 'Chưa phân công'} /><DetailField label="Phạm vi áp dụng" value={applyScope} /><div className="sm:col-span-2"><DetailField wide label="Mô tả" value={dotHoc.moTa || 'Chưa cập nhật'} /></div><DetailField label="Tạo lúc" value={formatDateTime(dotHoc.ngayTao)} /><DetailField label="Cập nhật lúc" value={formatDateTime(dotHoc.ngayCapNhat)} /></dl></CardContent></Card>
            <Card className="gap-0 py-0"><CardContent className="grid grid-cols-[minmax(9rem,auto)_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 p-3"><SectionTitle icon={<BookOpenCheck />} label="Tiến độ triển khai" /><Progress value={completion} aria-label="Tỷ lệ buổi học đã hoàn thành" /><span className="whitespace-nowrap text-sm font-semibold tabular-nums">{tongSoBuoiHoc == null ? '—' : cacBuoiDaKetThuc + '/' + tongSoBuoiHoc + ' buổi (' + percentText(completion) + ')'}</span><div className="col-start-2 col-span-2 flex flex-wrap gap-2">{cacTrangThaiBuoiHoc.map((status, index) => <Badge key={status} variant={kieuNhanBuoiHoc[status]}>{nhanBuoiHoc[status]}: {soLuongBuoiHoc[index]?.isPending ? '…' : soLuongBuoiHoc[index]?.isError ? '—' : counts.get(status)}</Badge>)}</div></CardContent></Card>
            <Card><CardHeader><SectionTitle icon={<CalendarDays />} label="Buổi học trong đợt" /></CardHeader><CardContent>{!coTheXemCacBuoiHoc ? <EmptyState title="Chưa được cấp quyền xem buổi học" description="Danh sách buổi học không được tải khi Assignment hiện tại thiếu Permission." /> : cacBuoiHoc.isError ? <div role="alert" className="space-y-3 text-sm text-destructive"><p>{normalizeApiError(cacBuoiHoc.error).message}</p><Button variant="outline" onClick={() => void cacBuoiHoc.refetch()}>Thử tải lại</Button></div> : <BangBuoiHocTrongDot rows={cacBuoiHoc.data?.duLieu ?? []} total={cacBuoiHoc.data?.phanTrang.tongSo ?? 0} page={trangBuoiHoc} pageSize={pageSize} loading={cacBuoiHoc.isLoading} formNames={formNames} onPageChange={datTrangBuoiHoc} />}</CardContent></Card>
          </div>

      </TabsContent>
      <TabsContent value="sessions" className="mt-4"><Card><CardHeader className="flex-row items-center justify-between gap-3"><SectionTitle icon={<CalendarDays />} label="Buổi học thuộc đợt" /><div className="flex gap-2">{can('HOC_TAP_NGHI_QUYET_BUOI_TAO') && mutable && <Button onClick={() => setBieuMauBuoiHocOpen(true)}><CalendarDays />Tạo buổi học</Button>}<Button variant="outline" asChild><Link to={`/hoc-tap-nghi-quyet/buoi?dotId=${dotHoc.ma}`}>Quản lý tất cả buổi học</Link></Button></div></CardHeader><CardContent>{!coTheXemCacBuoiHoc ? <EmptyState title="Chưa được cấp quyền xem buổi học" description="Chọn Assignment có Permission phù hợp để tiếp tục." /> : cacBuoiHoc.isError ? <div role="alert" className="space-y-3 text-sm text-destructive"><p>{normalizeApiError(cacBuoiHoc.error).message}</p><Button variant="outline" onClick={() => void cacBuoiHoc.refetch()}>Thử tải lại</Button></div> : <BangBuoiHocTrongDot rows={cacBuoiHoc.data?.duLieu ?? []} total={cacBuoiHoc.data?.phanTrang.tongSo ?? 0} page={trangBuoiHoc} pageSize={pageSize} loading={cacBuoiHoc.isLoading} formNames={formNames} onPageChange={datTrangBuoiHoc} />}</CardContent></Card></TabsContent>
      <TabsContent value="files" className="mt-4"><Card><CardHeader className="flex-row items-center justify-between gap-3"><div><SectionTitle icon={<Paperclip />} label="Tệp đính kèm của đợt" /><p className="mt-1 text-sm text-muted-foreground">PDF, JPG/JPEG hoặc PNG; tối đa 10 MB mỗi tệp.</p></div>{canUpload && <><input ref={fileInput} type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={event => { const file = event.target.files?.[0]; if (file) upload.mutate(file); event.currentTarget.value = '' }} /><Button onClick={() => fileInput.current?.click()} disabled={upload.isPending}><Upload />{upload.isPending ? 'Đang tải lên…' : 'Tải tệp lên'}</Button></>}</CardHeader><CardContent>{!canDownload ? <EmptyState title="Bạn chưa được cấp quyền tải tệp" description="Danh sách tệp chỉ hiển thị khi Permission tải xuống được cấp." /> : !files.length ? <EmptyState title="Chưa có tệp đính kèm" description="Tệp sẽ xuất hiện tại đây sau khi được tải lên thành công." /> : <BangTaiLieuDotHoc files={files} canDelete={canDelete} deleting={remove.isPending} onDownload={downloadFile} onDelete={fileId => remove.mutate(fileId)} />}</CardContent></Card></TabsContent>
      {canViewStatistics && <TabsContent value="statistics" className="mt-4 space-y-5">{statistics.isError ? <Card><CardContent className="space-y-3 py-8 text-center"><p className="text-sm text-destructive">{normalizeApiError(statistics.error).message}</p><Button variant="outline" onClick={() => void statistics.refetch()}>Thử tải lại</Button></CardContent></Card> : statistics.isLoading ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div> : stat ? <><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatisticCard label="Tổng lượt dự kiến" value={stat.tongLuot} icon={<UsersRound />} description="Roster đang hiệu lực qua các buổi" /><StatisticCard tone="success" label="Có mặt" value={stat.coMat} icon={<Check />} description="Kết quả chính thức hiện hành" /><StatisticCard label="Tỷ lệ tham gia" value={percentText(stat.tyLeThamGia)} icon={<BookOpenCheck />} description="Có mặt / tổng lượt dự kiến" /><StatisticCard label="Buổi không bị hủy" value={stat.tongSoBuoi} icon={<CalendarDays />} description="Trong phạm vi được cấp" /></div><Card><CardHeader><SectionTitle icon={<UsersRound />} label="Phân bố kết quả hiện hành" /></CardHeader><CardContent className="grid gap-3 sm:grid-cols-3"><StatisticCard tone="warning" label="Vắng có phép" value={stat.vangCoPhep} /><StatisticCard tone="danger" label="Vắng không phép" value={stat.vangKhongPhep} /><StatisticCard tone="neutral" label="Chưa có kết quả chính thức" value={stat.chuaDiemDanh} description="Có thể gồm yêu cầu đang chờ phê duyệt" /></CardContent></Card></> : <EmptyState title="Chưa có dữ liệu thống kê" description="Chưa có lượt roster phù hợp để tổng hợp trong phạm vi này." />}</TabsContent>}
    </Tabs>

      </div>
      {tab === 'overview' && <aside className="min-w-0 space-y-3 pt-2" aria-label="Thông tin nhanh">
        <Card className="w-full gap-0 py-0"><CardHeader className="px-3 pb-0 pt-3"><SectionTitle icon={<BookOpenCheck />} label="Tổng quan nhanh" /></CardHeader><CardContent className="space-y-1 p-3 text-sm"><QuickLine label="Trạng thái" value={nhanTrangThaiDotHoc[dotHoc.trangThai] ?? 'Chưa xác định'} /><QuickLine label="Năm học" value={dotHoc.namHoc?.tenNamHoc ?? 'Chưa xác định'} /><QuickLine label="Thời lượng" value={duration + ' ngày'} /><QuickLine label="Số buổi học" value={tongSoBuoiHoc == null ? 'Đang tải…' : tongSoBuoiHoc + ' buổi'} /><QuickLine label="Tổng lượt dự kiến" value={canViewStatistics ? stat ? stat.tongLuot + ' lượt' : statistics.isLoading ? 'Đang tải…' : 'Chưa có dữ liệu' : 'Cần quyền xem thống kê'} /><QuickLine label="Tiến độ hoàn thành" value={tongSoBuoiHoc == null ? 'Đang tải…' : percentText(completion) + ' (' + cacBuoiDaKetThuc + '/' + tongSoBuoiHoc + ')'} /><Progress value={completion} aria-label="Tiến độ hoàn thành đợt học" /></CardContent></Card>
        <Card className="gap-0 py-0"><CardHeader className="px-3 pb-0 pt-3"><SectionTitle icon={<Clock3 />} label="Mốc thời gian" /></CardHeader><CardContent className="p-3"><ol className="relative space-y-3 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-0.5 before:bg-border before:content-['']"><TimelineItem title="Tạo đợt học" time={formatDateTime(dotHoc.ngayTao)} done /><TimelineItem title="Bắt đầu đợt học" time={formatDateTime(dotHoc.ngayBatDau)} done={dotHoc.trangThai === 'DANG_DIEN_RA' || dotHoc.trangThai === 'DA_KET_THUC'} current={dotHoc.trangThai === 'SAP_DIEN_RA' || dotHoc.trangThai === 'DANG_DIEN_RA'} /><TimelineItem title={dotHoc.trangThai === 'DA_HUY' ? 'Đợt học đã hủy' : 'Kết thúc đợt học'} time={formatDateTime(dotHoc.ngayKetThuc)} done={dotHoc.trangThai === 'DA_KET_THUC' || dotHoc.trangThai === 'DA_HUY'} current={dotHoc.trangThai === 'DANG_DIEN_RA'} /></ol></CardContent></Card>
        <Card className="gap-0 py-0"><CardHeader className="px-3 pb-0 pt-3"><SectionTitle icon={<CircleAlert />} label="Việc cần xử lý" /></CardHeader><CardContent className="p-3">{actionItems.length ? <ul className="space-y-2">{actionItems.map((item, index) => <li key={item.text + index} className="flex items-start justify-between gap-2 text-sm"><span>{item.text}</span><Button variant="ghost" size="sm" onClick={item.action}>Mở</Button></li>)}</ul> : <p className="text-sm text-muted-foreground">Không có mục cần lưu ý từ dữ liệu đợt và lịch buổi hiện tải.</p>}</CardContent></Card>
        <Card className="gap-0 py-0"><CardHeader className="grid-cols-[minmax(0,1fr)_auto] grid-rows-1 flex-row items-center justify-between gap-2 px-3 pb-0 pt-3"><SectionTitle icon={<Paperclip />} label={`Tệp đính kèm (${canDownload ? files.length : '—'})`} /><Button variant="link" size="sm" onClick={() => setTab('files')}>Xem tất cả</Button></CardHeader><CardContent className="p-3">{!canDownload ? <p className="text-sm text-muted-foreground">Cần quyền tải xuống để xem danh sách tệp.</p> : !files.length ? <p className="text-sm text-muted-foreground">Chưa có tệp đính kèm.</p> : <ul className="divide-y">{files.slice(0, 3).map(file => <li key={file.ma} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"><span className="flex min-w-0 items-center gap-2"><FileText className="size-4 shrink-0 text-muted-foreground" /><span className="min-w-0"><span className="block truncate text-sm font-medium" title={file.tenTepGoc}>{file.tenTepGoc}</span><span className="text-xs text-muted-foreground">{formatSize(file.kichThuoc)}</span></span></span><TooltipProvider><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={'Tải xuống ' + file.tenTepGoc} onClick={() => downloadFile(file)} disabled={download.isPending}><Download /></Button></TooltipTrigger><TooltipContent>Tải xuống tệp</TooltipContent></Tooltip></TooltipProvider></li>)}</ul>}</CardContent></Card>
      </aside>}
    </div>

    <BieuMauDotHoc loadingNamHoc={cacNamHoc.isFetching} onLoadMoreNamHoc={cacNamHoc.hasNextPage ? () => { void cacNamHoc.fetchNextPage() } : undefined} key={formOpen + '-' + dotHoc.ma} open={formOpen} onOpenChange={setFormOpen} dotHoc={dotHoc} cacNamHoc={cacNamHoc.data?.pages.flatMap(page => page.duLieu) ?? []} units={cayDonViToChuc.data ?? []} loiNamHoc={!can('NAM_HOC_XEM') || Boolean(cacNamHoc.isError)} unitsError={!can('TO_CHUC_XEM') || Boolean(cayDonViToChuc.isError)} saving={save.isPending} onSubmit={input => save.mutate(input)} />
    <BieuMauBuoiHoc open={moBieuMauBuoi} onOpenChange={setBieuMauBuoiHocOpen} dotHoc={dotHoc} units={flattenUnits(cayDonViToChuc.data ?? []).map(unit => ({ value: unit.id, label: unit.name }))} catalog={catalog.data?.giaTri ?? []} catalogLoading={catalog.isLoading} catalogError={catalog.isError} onRetryCatalog={() => void catalog.refetch()} saving={taoBuoiHoc.isPending} onSubmit={input => taoBuoiHoc.mutate(input)} />
  </div>
}

function SectionTitle({ icon, label }: { icon: ReactNode; label: string }) { return <CardTitle className="flex min-w-0 items-center gap-2"><span className="shrink-0 text-primary [&>svg]:size-4">{icon}</span><span className="min-w-0">{label}</span></CardTitle> }
function DetailField({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) { return <div className={`grid min-w-0 ${wide ? 'grid-cols-[minmax(6.5rem,0.21fr)_minmax(0,1fr)]' : 'grid-cols-[minmax(6.5rem,0.42fr)_minmax(0,1fr)]'} items-start gap-2 border-b py-1.5 last:border-b-0`}><dt className="text-sm font-medium text-muted-foreground">{label}</dt><dd className="min-w-0 whitespace-pre-wrap break-words text-sm font-medium">{value}</dd></div> }
function QuickLine({ label, value }: { label: string; value: string }) { return <div className="flex items-start justify-between gap-3"><span className="shrink-0 text-muted-foreground">{label}</span><span className="min-w-0 break-words text-right font-medium">{value}</span></div> }
function TimelineItem({ title, time, done, current = false }: { title: string; time: string; done: boolean; current?: boolean }) { const markerStyle = done ? 'border-success bg-success text-success-foreground' : current ? 'border-info-border bg-info-container text-info' : 'border-neutral-border bg-neutral-container text-neutral'; return <li className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-2"><span className={'relative z-10 mt-0.5 grid size-6 place-items-center rounded-full border ' + markerStyle}>{done ? <Check className="size-3" /> : <span className="size-1.5 rounded-full bg-current" />}</span><div className="min-w-0 pt-0.5"><p className={'text-sm font-medium ' + (current ? 'text-info' : '')}>{title}</p><p className="text-sm text-muted-foreground">{time}</p></div></li> }
