import { type TaiKhoan } from '@/features/tai-khoan'
import { LoadingState } from '@/shared/components/LoadingState'
import { StandardSheet } from '@/shared/components/StandardSheet'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Tabs,TabsContent,TabsList,TabsTrigger } from '@/shared/components/ui/tabs'
import { Plus } from 'lucide-react'
import { useEffect,useMemo,useState } from 'react'
import type { MucPhanCong } from '../../types/phan-quyen.types'
import { chiBoTuPhanCong,historyActionLabel,historyResultLabel,historySnapshot,kiemTraPhanCongCoTheSua,nhanTrangThaiTaiKhoan,scopeLabel,scopeText,trangThaiPhanCong,trangThaiVaiTro,vnDateTime,type LichSuPhanCong } from '../services/dinh-dang-phan-cong'

export function ChiTietPhanCongSheet({ taiKhoan, open, onOpenChange, initialTab, cacPhanCong, dangTaiPhanCong, loiPhanCong, history, historyLoading, historyError, unitNames, canViewHistory, canGrant, canEdit, canRevoke, onGrant, onEdit, onRevoke }: {
  taiKhoan: TaiKhoan | null; open: boolean; onOpenChange: (open: boolean) => void; initialTab: string; cacPhanCong: MucPhanCong[]; dangTaiPhanCong: boolean; loiPhanCong: string; history: LichSuPhanCong[]; historyLoading: boolean; historyError: string; unitNames: Map<string, string>; canViewHistory: boolean; canGrant: boolean; canEdit: boolean; canRevoke: boolean; onGrant: () => void; onEdit: (item: MucPhanCong) => void; onRevoke: (item: MucPhanCong) => void
}) {
  const [tab, setTab] = useState(initialTab)
  const [maPhanCongDaChon, datMaPhanCongDaChon] = useState('')
  const cacPhanCongDuocXem = useMemo(() => cacPhanCong.filter((item) => !item.thuHoiLuc), [cacPhanCong])
  useEffect(() => { setTab(initialTab) }, [initialTab, taiKhoan])
  useEffect(() => {
    if (!cacPhanCongDuocXem.some((item) => item.maPhanCong === maPhanCongDaChon)) datMaPhanCongDaChon('')
  }, [cacPhanCongDuocXem, maPhanCongDaChon])
  const phanCongDaChon = cacPhanCongDuocXem.find((item) => item.maPhanCong === maPhanCongDaChon) ?? null
  const canChangeSelected = phanCongDaChon ? kiemTraPhanCongCoTheSua(phanCongDaChon) : false
  return <StandardSheet
    open={open}
    size="detail"
    onOpenChange={onOpenChange}
    title={<span className="flex flex-wrap items-center gap-2">Chi tiết phân quyền tài khoản<Badge className="shrink-0" variant={taiKhoan && trangThaiVaiTro(taiKhoan) ? 'success' : 'neutral'}>{taiKhoan && trangThaiVaiTro(taiKhoan) ? 'Đã phân quyền' : 'Chưa phân quyền'}</Badge></span>}
    description={`${taiKhoan?.hoVaTen ?? 'Chưa liên kết hồ sơ'} · ${taiKhoan?.tenDangNhap ?? ''}`}
    bodyClassName="space-y-0 p-0"
    footerClassName="sm:justify-between"
    footer={<><div className="min-w-0 text-xs text-muted-foreground">{phanCongDaChon ? <>Đang chọn: <span className="font-medium text-foreground">{phanCongDaChon.tenVaiTro}</span> · {scopeText(phanCongDaChon, unitNames)}</> : 'Chọn một phân quyền để chỉnh sửa hoặc thu hồi.'}</div><div className="flex flex-wrap justify-end gap-2">{canGrant && <Button variant="outline" onClick={onGrant}><Plus />Gán vai trò</Button>}{canEdit && <Button variant="outline" disabled={!canChangeSelected} onClick={() => phanCongDaChon && onEdit(phanCongDaChon)}>Chỉnh sửa phân quyền</Button>}{canRevoke && <Button variant="destructive" disabled={!canChangeSelected} onClick={() => phanCongDaChon && onRevoke(phanCongDaChon)}>Thu hồi phân quyền</Button>}<Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button></div></>}
  >
    <Tabs value={tab} onValueChange={setTab} className="min-h-full gap-0"><TabsList variant="line" className="sticky top-0 z-10 w-full justify-start border-b bg-background px-6"><TabsTrigger value="assignments">Vai trò được phân công</TabsTrigger>{canViewHistory && <TabsTrigger value="history">Lịch sử phân quyền</TabsTrigger>}</TabsList><TabsContent value="assignments" className="space-y-6 px-6 py-5">
    {taiKhoan && <section className="space-y-3"><h3 className="text-sm font-semibold">Thông tin tài khoản</h3><div className="grid gap-x-8 gap-y-3 border-b pb-4 sm:grid-cols-2"><Info label="Mã tài khoản" value={taiKhoan.maTaiKhoan} /><Info label="Họ và tên" value={taiKhoan.hoVaTen ?? 'Chưa liên kết hồ sơ'} /><Info label="Tên đăng nhập" value={taiKhoan.tenDangNhap} /><Info label="Chi bộ hiện tại" value={(taiKhoan.chiBoHienTai ?? chiBoTuPhanCong(cacPhanCong)) || 'Chưa xác định — chưa liên kết hồ sơ'} /><Info label="Trạng thái tài khoản" value={nhanTrangThaiTaiKhoan(taiKhoan.trangThai)} /><Info label="Liên kết hồ sơ" value={taiKhoan.hoSoDangVien ? `Đã liên kết · ${taiKhoan.hoSoDangVien.maHoSoNoiBo}` : 'Chưa liên kết hồ sơ'} /></div></section>}
    <section className="space-y-3"><h3 className="text-sm font-semibold">Vai trò được phân công</h3>{dangTaiPhanCong ? <LoadingState /> : loiPhanCong ? <p role="alert" className="text-sm text-destructive">{loiPhanCong}</p> : cacPhanCongDuocXem.length ? <div className="space-y-3">{cacPhanCongDuocXem.map((item) => <ThePhanCong key={item.maPhanCong} item={item} unitNames={unitNames} selected={item.maPhanCong === maPhanCongDaChon} onSelect={() => datMaPhanCongDaChon(item.maPhanCong)} />)}</div> : <p className="py-8 text-center text-sm text-muted-foreground">Tài khoản chưa có phân quyền đang được giao. Các phân quyền đã thu hồi được lưu trong tab Lịch sử phân quyền.</p>}</section>
  </TabsContent><TabsContent value="history" className="px-6 py-5">{historyLoading ? <LoadingState /> : historyError ? <p role="alert" className="text-sm text-destructive">{historyError}</p> : history.length ? <div className="divide-y">{history.map((entry, index) => <HistoryRow key={`${entry.maDoiTuong}-${entry.thoiDiem}-${index}`} item={entry} cacPhanCong={cacPhanCong} />)}</div> : <p className="py-10 text-center text-sm text-muted-foreground">Chưa có lịch sử phân quyền trong phạm vi được xem.</p>}</TabsContent></Tabs>
  </StandardSheet>
}

export function ThePhanCong({ item, unitNames, selected, onSelect }: { item: MucPhanCong; unitNames: Map<string, string>; selected: boolean; onSelect: () => void }) {
  const status = trangThaiPhanCong(item)
  return <section className="space-y-3 border-b pb-4 last:border-b-0 last:pb-0"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h4 className="font-semibold">{item.tenVaiTro}</h4><p className="mt-1 text-sm text-muted-foreground">Mã Role: <span className="font-mono">{item.maVaiTro}</span></p></div><div className="flex items-center gap-2"><Badge className="shrink-0" variant={item.thuHoiLuc || (item.ngayHieuLucDen && new Date(item.ngayHieuLucDen).getTime() <= Date.now()) || (item.trangThaiVaiTro && item.trangThaiVaiTro !== 'DANG_HOAT_DONG') ? 'inactive' : new Date(item.ngayHieuLucTu).getTime() > Date.now() ? 'warning' : 'info'}>{status}</Badge><Button size="sm" variant={selected ? 'secondary' : 'outline'} aria-pressed={selected} onClick={onSelect}>{selected ? 'Đang chọn' : 'Chọn'}</Button></div></div><div className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2"><Info label="Scope" value={scopeLabel(item.loaiPhamVi)} /><Info label="Đơn vị áp dụng" value={scopeText(item, unitNames)} /><Info label="Permission của Role" value={item.danhSachMaQuyen.join(', ') || 'Role chưa có Permission'} /><Info label="Bắt đầu hiệu lực" value={vnDateTime(item.ngayHieuLucTu)} /><Info label="Kết thúc hiệu lực" value={vnDateTime(item.ngayHieuLucDen)} /><Info label="Người cấp" value={item.tenNguoiCap ?? item.maNguoiCap ?? 'Không ghi nhận'} /><Info label="Thời gian cấp" value={vnDateTime(item.ngayTao)} /></div>{item.lyDo && <p className="text-sm text-muted-foreground">Lý do: {item.lyDo}</p>}{item.thuHoiLuc && <p className="text-sm text-muted-foreground">Thu hồi lúc {vnDateTime(item.thuHoiLuc)}{item.tenNguoiThuHoi ? ` bởi ${item.tenNguoiThuHoi}` : ''}</p>}{item.laVaiTroHeThong && <p className="text-xs text-muted-foreground">Role hệ thống được quản lý bằng quy trình vận hành có kiểm soát.</p>}</section>
}

export function Info({ label, value }: { label: string; value: string }) { return <div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words font-medium">{value}</p></div> }

export function HistoryRow({ item, cacPhanCong, unitNames = new Map() }: { item: LichSuPhanCong; cacPhanCong: MucPhanCong[]; unitNames?: Map<string, string> }) {
  const phanCong = cacPhanCong.find(({ maPhanCong }) => maPhanCong === item.maDoiTuong)
  const before = historySnapshot(item.duLieuTruoc, phanCong, unitNames)
  const after = historySnapshot(item.duLieuSau, phanCong, unitNames)
  const details = before && after ? `Trước: ${before} · Sau: ${after}` : after ? `Thông tin: ${after}` : before ? `Trước khi thay đổi: ${before}` : ''
  return <div className="space-y-1 py-4 text-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{historyActionLabel(item.hanhDong)}</p><p className="text-muted-foreground">Vai trò: {phanCong?.tenVaiTro ?? 'Không còn thông tin vai trò'}{phanCong ? ` · Phạm vi: ${scopeLabel(phanCong.loaiPhamVi)}` : ''}</p></div><Badge variant={item.ketQua === 'THANH_CONG' ? 'success' : 'destructive'}>{historyResultLabel(item.ketQua)}</Badge></div>{details && <p className="break-words text-muted-foreground">{details}</p>}{item.lyDo && <p>Lý do: {item.lyDo}</p>}<p className="text-xs text-muted-foreground">{vnDateTime(item.thoiDiem)} · {item.tenNguoiThucHien}</p></div>
}
