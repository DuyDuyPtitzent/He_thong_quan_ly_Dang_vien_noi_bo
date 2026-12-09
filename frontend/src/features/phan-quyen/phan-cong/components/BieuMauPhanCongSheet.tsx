import { normalizeApiError } from '@/core/api/client'
import { type TaiKhoan } from '@/features/tai-khoan'
import { OrganizationUnitMultiPicker,OrganizationUnitPicker } from '@/shared/components/OrganizationUnitPicker'
import { StandardSheet } from '@/shared/components/StandardSheet'
import { DateTimePicker } from '@/shared/components/date-time'
import { Button } from '@/shared/components/ui/button'
import { Combobox,ComboboxContent,ComboboxEmpty,ComboboxInput,ComboboxItem,ComboboxList } from '@/shared/components/ui/combobox'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/shared/components/ui/select'
import { useQuery } from '@tanstack/react-query'
import { useEffect,useState } from 'react'
import type { LuaChonTaiKhoan,MucPhanCong,MucVaiTro,NutDonVi } from '../../types/phan-quyen.types'
import { phanCongApi } from '../api/phan-cong.api'
import { localVnInput,scopeLabel,vnDateTime,vnInputToIso } from '../services/dinh-dang-phan-cong'
import type { DuLieuBieuMauPhanCong,ScopeKind } from '../types/bieu-mau-phan-cong.types'

export function BieuMauPhanCongSheet({ open, onOpenChange, taiKhoan, phanCong, cacVaiTro, loiVaiTro, units, unitsError, saving, onSubmit }: {
  open: boolean; onOpenChange: (open: boolean) => void; taiKhoan: TaiKhoan | null; phanCong: MucPhanCong | null; cacVaiTro: MucVaiTro[]; loiVaiTro: string; units: Array<NutDonVi & { level: number }>; unitsError: string; saving: boolean; onSubmit: (input: DuLieuBieuMauPhanCong) => void
}) {
  const [tuKhoaTaiKhoan, datTuKhoaTaiKhoan] = useState('')
  const [maTaiKhoan, datMaTaiKhoan] = useState('')
  const [luaChonTaiKhoan, datLuaChonTaiKhoan] = useState<LuaChonTaiKhoan | null>(null)
  const [maVaiTro, datMaVaiTro] = useState('')
  const [scope, setScope] = useState<ScopeKind>('CAY_DON_VI')
  const [rootUnit, setRootUnit] = useState('')
  const [unitIds, setUnitIds] = useState<string[]>([])
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const cacLuaChonTaiKhoan = useQuery({ queryKey: ['authorization', 'account-picker', tuKhoaTaiKhoan], queryFn: () => phanCongApi.timTaiKhoan(tuKhoaTaiKhoan), enabled: open && !phanCong && !taiKhoan && tuKhoaTaiKhoan.trim().length >= 2 })

  useEffect(() => {
    if (!open) return
    datTuKhoaTaiKhoan('')
    datMaTaiKhoan(taiKhoan?.maTaiKhoan ?? '')
    datLuaChonTaiKhoan(taiKhoan ? { maTaiKhoan: taiKhoan.maTaiKhoan, tenDangNhap: taiKhoan.tenDangNhap, hoVaTen: taiKhoan.hoVaTen, maHoSoNoiBo: taiKhoan.hoSoDangVien?.maHoSoNoiBo ?? null, chiBoHienTai: taiKhoan.chiBoHienTai } : null)
    datMaVaiTro(phanCong ? cacVaiTro.find((vaiTro) => vaiTro.maDinhDanh === phanCong.maVaiTro)?.ma ?? '' : '')
    setScope(phanCong?.loaiPhamVi === 'DON_VI_CHI_DINH' ? 'DON_VI_CHI_DINH' : 'CAY_DON_VI')
    setRootUnit(phanCong?.maDonViGoc ?? '')
    setUnitIds(phanCong?.danhSachMaDonVi ?? [])
    setStart(localVnInput(phanCong?.ngayHieuLucTu) || localVnInput(new Date().toISOString()))
    setEnd(localVnInput(phanCong?.ngayHieuLucDen))
    setReason('')
    setError('')
  }, [open, taiKhoan, phanCong, cacVaiTro])

  const tenTaiKhoan = luaChonTaiKhoan?.hoVaTen || luaChonTaiKhoan?.tenDangNhap || taiKhoan?.tenDangNhap || ''
  const vaiTroDaChon = cacVaiTro.find((vaiTro) => vaiTro.ma === maVaiTro)
  const endAfterStart = !end || !start || vnInputToIso(end) > vnInputToIso(start)

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!phanCong && !maTaiKhoan) return setError('Hãy chọn tài khoản.')
    if (!phanCong && !maVaiTro) return setError('Hãy chọn vai trò.')
    if (scope === 'CAY_DON_VI' && !rootUnit) return setError('Hãy chọn đơn vị gốc.')
    if (scope === 'DON_VI_CHI_DINH' && unitIds.length === 0) return setError('Hãy chọn ít nhất một đơn vị.')
    if (!phanCong && !start) return setError('Hãy nhập thời điểm bắt đầu hiệu lực.')
    if (!endAfterStart) return setError('Thời điểm kết thúc phải sau thời điểm bắt đầu.')
    if (reason.trim().length < 3) return setError('Lý do cần có ít nhất 3 ký tự.')
    onSubmit({ maTaiKhoan: maTaiKhoan, maVaiTro: maVaiTro, loaiPhamVi: scope, ...(scope === 'CAY_DON_VI' ? { maDonViGoc: rootUnit } : { danhSachMaDonVi: unitIds }), ...(!phanCong ? { ngayHieuLucTu: vnInputToIso(start) } : {}), ngayHieuLucDen: end ? vnInputToIso(end) : null, lyDo: reason.trim() })
  }

  return <StandardSheet
    open={open}
    size="compact"
    onOpenChange={onOpenChange}
    title={phanCong ? 'Chỉnh sửa phân quyền' : 'Gán vai trò cho tài khoản'}
    description={phanCong ? 'Chỉ sửa phạm vi và thời hạn được Backend cho phép; lịch sử phân quyền vẫn được giữ.' : 'Backend sẽ kiểm tra quyền cấp, vai trò, phạm vi và thời hạn trước khi ghi dữ liệu.'}
    footer={<><Button type="button" variant="outline" className="h-10 px-5" onClick={() => onOpenChange(false)}>Hủy</Button><Button type="submit" form="assignment-form" className="h-10 px-6" disabled={saving || (!phanCong && (!cacVaiTro.length || !units.length))}>{saving ? 'Đang lưu…' : phanCong ? 'Lưu thay đổi' : 'Xác nhận gán'}</Button></>}
  >
    <form id="assignment-form" onSubmit={submit} className="contents">
    <section className="space-y-3"><h3 className="text-sm font-semibold">1. Tài khoản</h3>{phanCong || taiKhoan ? <div className="rounded-md bg-muted/40 p-3 text-sm"><p className="font-medium">{tenTaiKhoan}</p><p className="text-muted-foreground">Tên đăng nhập: {luaChonTaiKhoan?.tenDangNhap ?? taiKhoan?.tenDangNhap} · Chi bộ: {luaChonTaiKhoan?.chiBoHienTai ?? taiKhoan?.chiBoHienTai ?? '—'}</p></div> : <div className="space-y-2"><Label htmlFor="assignment-account-search">Tìm tài khoản</Label><Combobox filter={null} items={(cacLuaChonTaiKhoan.data ?? []).map((item) => item.maTaiKhoan)} value={maTaiKhoan || null} onValueChange={(value) => { const id = typeof value === 'string' ? value : ''; datMaTaiKhoan(id); datLuaChonTaiKhoan(cacLuaChonTaiKhoan.data?.find((item) => item.maTaiKhoan === id) ?? null) }}><ComboboxInput id="assignment-account-search" value={tuKhoaTaiKhoan} onChange={(event) => datTuKhoaTaiKhoan(event.target.value)} placeholder="Nhập ít nhất 2 ký tự" showClear /><ComboboxContent><ComboboxList>{(cacLuaChonTaiKhoan.data ?? []).map((item) => <ComboboxItem key={item.maTaiKhoan} value={item.maTaiKhoan}><span className="min-w-0"><span className="block font-medium">{item.hoVaTen ?? 'Chưa liên kết hồ sơ'} · {item.tenDangNhap}</span><span className="text-xs text-muted-foreground">Chi bộ: {item.chiBoHienTai ?? '—'}{item.maHoSoNoiBo ? ` · Mã hồ sơ ${item.maHoSoNoiBo}` : ''}</span></span></ComboboxItem>)}</ComboboxList><ComboboxEmpty>{cacLuaChonTaiKhoan.isFetching ? 'Đang tìm tài khoản…' : 'Không tìm thấy tài khoản trong phạm vi được cấp.'}</ComboboxEmpty></ComboboxContent></Combobox>{cacLuaChonTaiKhoan.isError && <p role="alert" className="text-sm text-destructive">{normalizeApiError(cacLuaChonTaiKhoan.error).message}</p>}</div>}</section>

    <section className="space-y-3"><h3 className="text-sm font-semibold">2. Vai trò</h3>{phanCong ? <div className="rounded-md bg-muted/40 p-3 text-sm"><p className="font-medium">{phanCong.tenVaiTro}</p><p className="text-muted-foreground">Mã vai trò: {phanCong.maVaiTro}</p></div> : <div className="space-y-2"><Label htmlFor="assignment-role">Vai trò đang hoạt động</Label><Select searchable value={maVaiTro} onValueChange={datMaVaiTro}><SelectTrigger id="assignment-role" className="h-10 w-full bg-muted"><SelectValue placeholder="Chọn vai trò" /></SelectTrigger><SelectContent>{cacVaiTro.map((vaiTro) => <SelectItem key={vaiTro.ma} value={vaiTro.ma}>{vaiTro.ten} · {vaiTro.maDinhDanh}</SelectItem>)}</SelectContent></Select>{loiVaiTro && <p role="alert" className="text-sm text-destructive">{loiVaiTro}</p>}</div>}<p className="text-xs text-muted-foreground">Vai trò hệ thống không cấp qua API thông thường. Backend kiểm tra từng quyền trong vai trò với phân quyền hiện có.</p></section>

    <section className="space-y-3"><h3 className="text-sm font-semibold">3. Phạm vi áp dụng</h3><div className="space-y-2"><Label>Loại phạm vi</Label><Select value={scope} onValueChange={(value) => { setScope(value as ScopeKind); setRootUnit(''); setUnitIds([]) }}><SelectTrigger className="h-10 w-full bg-muted"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="CAY_DON_VI">Cây đơn vị</SelectItem><SelectItem value="DON_VI_CHI_DINH">Đơn vị chỉ định</SelectItem></SelectContent></Select></div>{scope === 'CAY_DON_VI' ? <div className="space-y-2"><Label>Đơn vị gốc</Label><OrganizationUnitPicker label="Đơn vị gốc" value={rootUnit} onValueChange={setRootUnit} options={units.map((unit) => ({ value: unit.maDonVi, label: `${'　'.repeat(unit.level)}${unit.tenDonVi ?? unit.maDinhDanh ?? unit.loaiDonVi}` }))} placeholder="Chọn đơn vị gốc" className="h-10 w-full bg-muted" /><p className="text-xs text-muted-foreground">Áp dụng cho đơn vị gốc và các đơn vị trực thuộc.</p></div> : <fieldset className="space-y-2"><legend className="mb-2 text-sm font-medium">Các đơn vị được chỉ định</legend><OrganizationUnitMultiPicker label="các đơn vị trong phạm vi phân quyền" options={units.map((unit) => ({ value: unit.maDonVi, label: `${'　'.repeat(unit.level)}${unit.tenDonVi ?? unit.maDinhDanh ?? unit.loaiDonVi}` }))} value={unitIds} onValueChange={setUnitIds} /></fieldset>}{unitsError && <p role="alert" className="text-sm text-destructive">{unitsError}</p>}<p className="text-xs text-muted-foreground">Phạm vi cá nhân và toàn hệ thống chỉ thay đổi theo quy trình/quyền quản trị đặc biệt, không cấp từ giao diện thông thường.</p></section>

    <section className="space-y-3"><h3 className="text-sm font-semibold">4. Thời hạn và lý do</h3>{!phanCong && <div className="space-y-2"><Label htmlFor="assignment-start">Bắt đầu hiệu lực (giờ Việt Nam)</Label><DateTimePicker id="assignment-start" aria-label="Bắt đầu hiệu lực phân quyền" className="h-10 bg-muted" value={start || undefined} onChange={(value) => setStart(value ?? '')} required clearable={false} /></div>}<div className="space-y-2"><Label htmlFor="assignment-end">Kết thúc hiệu lực (để trống nếu không thời hạn)</Label><DateTimePicker id="assignment-end" aria-label="Kết thúc hiệu lực phân quyền" className="h-10 bg-muted" value={end || undefined} onChange={(value) => setEnd(value ?? '')} /></div><div className="space-y-2"><Label htmlFor="assignment-reason">Lý do</Label><Input id="assignment-reason" className="h-10 bg-muted" required minLength={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Nhập lý do giao hoặc thay đổi phân quyền" /></div></section>

    <section className="rounded-md bg-muted/40 p-4 text-sm"><h3 className="mb-2 font-semibold">Tóm tắt phân công</h3><p>Tài khoản: {tenTaiKhoan || 'Chưa chọn'}</p><p>Role: {vaiTroDaChon?.ten ?? phanCong?.tenVaiTro ?? 'Chưa chọn'}</p><p>Permission: {vaiTroDaChon?.quyen.length ? vaiTroDaChon.quyen.map(({ quyen }) => `${quyen.ten} (${quyen.maDinhDanh})`).join(', ') : phanCong?.danhSachMaQuyen.join(', ') || 'Chưa chọn Role'}</p><p>Loại Scope: {scopeLabel(scope)}</p><p>Đơn vị áp dụng: {scope === 'CAY_DON_VI' ? (units.find((unit) => unit.maDonVi === rootUnit)?.tenDonVi ?? 'Chưa chọn đơn vị gốc') : `${unitIds.length} đơn vị được chỉ định`}</p><p>Thời hạn: {end ? vnDateTime(vnInputToIso(end)) : 'Không thời hạn'}</p></section>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  </StandardSheet>
}
