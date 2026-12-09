import { Button } from '@/shared/components/ui/button'
import { Card,CardContent } from '@/shared/components/ui/card'
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from '@/shared/components/ui/dialog'
import { useQuery } from '@tanstack/react-query'
import { Check,Clock3,ShieldCheck,X } from 'lucide-react'
import { capNhatHoSoApi } from '../api/cap-nhat-ho-so.api'
import { StatButton,StatusBadge } from '../components/TrangThaiVaThongKeCapNhat'
import { dateTime,fieldGroups,type RequestFilter } from '../services/hien-thi-cap-nhat-ho-so'
import type { DotCapNhatHoSo } from '../types/cap-nhat-ho-so.types'

export function ChiTietDotCapNhatDialog({ item, open, onOpenChange, canViewRequests, onViewRequests }: { item: DotCapNhatHoSo | null; open: boolean; onOpenChange: (open: boolean) => void; canViewRequests: boolean; onViewRequests: (maDotHoc: string, status: RequestFilter) => void }) {
  const stats = useQuery({ queryKey: ['update-window-stats', item?.ma], queryFn: () => capNhatHoSoApi.thongKeDotCapNhat(item!.ma), enabled: open && Boolean(item) && canViewRequests, retry: false })
  if (!item) return null
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="grid max-h-[90dvh] max-w-[min(94vw,900px)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-[min(94vw,900px)]">
    <DialogHeader className="border-b px-5 py-5 text-left sm:px-6"><DialogTitle>Chi tiết đợt cập nhật</DialogTitle><DialogDescription>Thông tin đợt và các trường được mở trong phạm vi quản lý.</DialogDescription></DialogHeader>
    <div className="min-h-0 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
      <section className="space-y-3"><h3 className="text-sm font-semibold">Thông tin đợt</h3><dl className="grid gap-x-6 gap-y-4 rounded-lg border p-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Tên đợt cập nhật</dt><dd className="mt-1 font-medium">{item.ten}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Đơn vị tổ chức</dt><dd className="mt-1">{item.tenDonVi ?? 'Toàn hệ thống'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Trạng thái hiện tại</dt><dd className="mt-1"><StatusBadge item={item}/></dd></div>
        <div><dt className="text-xs text-muted-foreground">Thời gian bắt đầu</dt><dd className="mt-1">{dateTime(item.ngayBatDau)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Thời gian kết thúc</dt><dd className="mt-1">{dateTime(item.ngayKetThuc)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Phạm vi áp dụng</dt><dd className="mt-1">{item.tenDonVi ?? 'Toàn hệ thống'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Người tạo</dt><dd className="mt-1">{item.nguoiTao}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Thời gian tạo</dt><dd className="mt-1">{dateTime(item.ngayTao)}</dd></div>
        {item.moTa && <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Mô tả</dt><dd className="mt-1 whitespace-pre-wrap">{item.moTa}</dd></div>}
        {item.thoiDiemKichHoat && <div><dt className="text-xs text-muted-foreground">Người kích hoạt</dt><dd className="mt-1">{item.nguoiKichHoat ?? 'Không xác định'} · {dateTime(item.thoiDiemKichHoat)}</dd></div>}
        {item.thoiDiemKetThucSom && <div><dt className="text-xs text-muted-foreground">Kết thúc sớm</dt><dd className="mt-1">{item.nguoiKetThucSom ?? 'Không xác định'} · {dateTime(item.thoiDiemKetThucSom)}</dd></div>}
      </dl></section>
      <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Thống kê yêu cầu</h3><Button variant="outline" size="sm" disabled={!canViewRequests} onClick={() => onViewRequests(item.ma, 'ALL')}>Xem các yêu cầu</Button></div>
        {!canViewRequests ? <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Bạn chưa được cấp quyền xem danh sách yêu cầu trong phạm vi này.</p> : stats.isPending ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{['Tổng yêu cầu', 'Chờ xử lý', 'Đã phê duyệt', 'Đã từ chối'].map((label) => <Card key={label}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{label}</p><div className="mt-3 h-7 w-12 animate-pulse rounded bg-muted"/></CardContent></Card>)}</div> : stats.isError ? <p className="rounded-md border border-destructive/30 p-4 text-sm text-destructive" role="alert">Không tải được số liệu yêu cầu trong phạm vi được giao.</p> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatButton label="Tổng yêu cầu" value={stats.data.tongYeuCau} icon={<ShieldCheck/>} active={false} onClick={() => onViewRequests(item.ma, 'ALL')}/>
          <StatButton label="Chờ xử lý" value={stats.data.choXuLy} icon={<Clock3/>} active={false} onClick={() => onViewRequests(item.ma, 'CHO_DUYET')}/>
          <StatButton label="Đã phê duyệt" value={stats.data.daPheDuyet} icon={<Check/>} active={false} onClick={() => onViewRequests(item.ma, 'DA_DUYET')}/>
          <StatButton label="Đã từ chối" value={stats.data.daTuChoi} icon={<X/>} active={false} onClick={() => onViewRequests(item.ma, 'DA_TU_CHOI')}/>
        </div>}
      </section>
      <section className="space-y-3"><h3 className="text-sm font-semibold">Các trường được phép đề nghị cập nhật ({item.cacTruongDuocPhep.length})</h3>
        {item.cacTruongDuocPhep.length ? <div className="space-y-4">{fieldGroups.map((group) => {
          const fields = group.fields.filter(([field]) => item.cacTruongDuocPhep.includes(field))
          if (!fields.length) return null
          return <div key={group.label} className="space-y-2"><h4 className="text-sm text-muted-foreground">{group.label}</h4><ul className="grid gap-2 sm:grid-cols-2">{fields.map(([field, label]) => <li key={field} className="rounded-md border px-3 py-2 text-sm">{label}</li>)}</ul></div>
        })}</div> : <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Đợt này chưa mở trường thông tin nào.</p>}
      </section>
    </div>
    <div className="flex justify-end border-t px-5 py-4 sm:px-6"><Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button></div>
  </DialogContent></Dialog>
}
