import { gioiHanPhut, kiemTraBuoiTrongDot } from '@/features/hoc-tap-nghi-quyet/buoi-hoc/services/bieu-mau-buoi-hoc'
import { describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { BieuMauBuoiHoc } from '@/features/hoc-tap-nghi-quyet/buoi-hoc/components/BieuMauBuoiHoc.tsx'
import type { MucPhanCong, ChiTietBuoiHoc } from '@/features/hoc-tap-nghi-quyet/buoi-hoc/api/buoi-hoc.api.ts'
import {
  kiemTraCuaSoDiemDanhDuKien,
  kiemTraLichBuoiHopLe,
  dongBoPhanCongPhuTrach,
  toIsoDateTime,
  toLocalDateTime,
} from '@/features/hoc-tap-nghi-quyet/buoi-hoc/services/bieu-mau-buoi-hoc.ts'

const mockSearchAccounts = vi.fn()
const mockAssignments = vi.fn()
vi.mock('@/core/auth/auth-context', () => ({
  useAuth: () => ({ taiKhoan: { maPhanCongVaiTroDangHoatDong: 'assignment-1', quyenDangHoatDong: ['TAI_KHOAN_XEM', 'HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY'] } }),
}))
vi.mock('@/features/hoc-tap-nghi-quyet/buoi-hoc/api/buoi-hoc.api', () => ({
  buoiHocApi: { timTaiKhoan: (...args: unknown[]) => mockSearchAccounts(...args), cacPhanCong: (...args: unknown[]) => mockAssignments(...args) },
}))

afterEach(() => cleanup())
beforeAll(() => {
  Object.defineProperties(HTMLElement.prototype, {
    scrollIntoView: { configurable: true, value: vi.fn() },
    hasPointerCapture: { configurable: true, value: vi.fn(() => false) },
    setPointerCapture: { configurable: true, value: vi.fn() },
    releasePointerCapture: { configurable: true, value: vi.fn() },
  })
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})
afterAll(() => vi.unstubAllGlobals())

const assignment = (ma: string, maTaiKhoan: string, nhiemVu = 'QUAN_LY_DIEM_DANH', dangHieuLuc = true): MucPhanCong => ({
  ma, maTaiKhoan, nhiemVu, hieuLucTu: '2026-01-01T00:00:00.000Z', hieuLucDen: null, dangHieuLuc,
})

describe('resolution learning session form', () => {
  it('round-trips local wall-clock input through an ISO timestamp without changing local display', () => {
    const localValue = '2026-11-26T14:35'
    expect(toLocalDateTime(toIsoDateTime(localValue))).toBe(localValue)
  })

  it('requires the session start to precede its end', () => {
    expect(kiemTraLichBuoiHopLe('2026-11-26T09:00', '2026-11-26T10:00')).toBe(true)
    expect(kiemTraLichBuoiHopLe('2026-11-26T10:00', '2026-11-26T10:00')).toBe(false)
    expect(kiemTraLichBuoiHopLe('2026-11-26T11:00', '2026-11-26T10:00')).toBe(false)
    expect(kiemTraLichBuoiHopLe('invalid', '2026-11-26T10:00')).toBe(false)
  })

  it('enforces the Backend planned attendance interval inside the session, without opening the real attendance window', () => {
    expect(kiemTraCuaSoDiemDanhDuKien('2026-11-26T09:00', '2026-11-26T12:00', '2026-11-26T09:15', '2026-11-26T11:45')).toBe(true)
    expect(kiemTraCuaSoDiemDanhDuKien('2026-11-26T09:00', '2026-11-26T12:00', '2026-11-26T08:59', '2026-11-26T11:45')).toBe(false)
    expect(kiemTraCuaSoDiemDanhDuKien('2026-11-26T09:00', '2026-11-26T12:00', '2026-11-26T09:15', '2026-11-26T12:01')).toBe(false)
    expect(kiemTraCuaSoDiemDanhDuKien('2026-11-26T09:00', '2026-11-26T12:00', '2026-11-26T11:45', '2026-11-26T09:15')).toBe(false)
  })

  it('adds and revokes only the changed active management assignments, retaining other and expired duties', async () => {
    const api = { taoPhanCong: vi.fn().mockResolvedValue({}), thuHoiPhanCong: vi.fn().mockResolvedValue({}) }
    const current = [
      assignment('keep', 'account-a'),
      assignment('remove', 'account-b'),
      assignment('expired', 'account-c', 'QUAN_LY_DIEM_DANH', false),
      assignment('other-duty', 'account-d', 'XAC_MINH'),
    ]
    const result = await dongBoPhanCongPhuTrach('session-1', current, ['account-a', 'account-e'], api)
    expect(result).toEqual({ daThayDoi: 2, thatBai: [] })
    expect(api.thuHoiPhanCong).toHaveBeenCalledExactlyOnceWith('session-1', 'remove')
    expect(api.taoPhanCong).toHaveBeenCalledExactlyOnceWith('session-1', { maTaiKhoan: 'account-e', nhiemVu: 'QUAN_LY_DIEM_DANH' })
  })

  it('reports partial API failures instead of treating all assignments as saved', async () => {
    const api = {
      taoPhanCong: vi.fn().mockRejectedValue(new Error('forbidden')),
      thuHoiPhanCong: vi.fn().mockResolvedValue({}),
    }
    const result = await dongBoPhanCongPhuTrach('session-1', [assignment('remove', 'account-a')], ['account-b'], api)
    expect(result.daThayDoi).toBe(1)
    expect(result.thatBai).toHaveLength(1)
    expect(result.thatBai[0]).toMatchObject({ maTaiKhoan: 'account-b', thaoTac: 'them' })
  })

  it('compares parent bounds as instants and rounds picker limits inward at seconds',()=>{
    expect(kiemTraBuoiTrongDot('2026-11-20T08:00:00+07:00','2026-11-20T10:00:00+07:00','2026-11-20T01:00:00Z','2026-11-20T03:00:00Z')).toBe(true)
    expect(kiemTraBuoiTrongDot('2026-11-20T07:59:00+07:00','2026-11-20T10:00:00+07:00','2026-11-20T01:00:00Z','2026-11-20T03:00:00Z')).toBe(false)
    expect(gioiHanPhut('2026-11-20T08:00:30+07:00','min')).toBe(toLocalDateTime('2026-11-20T08:01:00+07:00'))
    expect(gioiHanPhut('2026-11-20T08:00:30+07:00','max')).toBe(toLocalDateTime('2026-11-20T08:00:00+07:00'))
  })

  it('selects a catalog form by mouse and keyboard inside the shared sheet', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><BieuMauBuoiHoc open onOpenChange={vi.fn()} dotHoc={{
      ma: 'campaign-1', maDot: 'DOT-1', ten: 'Đợt học', moTa: null, maNamHoc: 'year-1', maDonViToChuc: 'unit-1', maNguoiPhuTrach: null,
      ngayBatDau: '2026-01-01T00:00:00.000Z', ngayKetThuc: '2026-12-31T00:00:00.000Z', trangThai: 'DANG_DIEN_RA', ngayTao: '', ngayCapNhat: '', phamVi: [{ maDonVi: 'unit-1' }],
    }} units={[]} catalog={[{ maGiaTri: 'TRUC_TIEP', tenHienThi: 'Trực tiếp', trangThai: 'DANG_HOAT_DONG' }, { maGiaTri: 'OLD', tenHienThi: 'Đã ngừng', trangThai: 'NGUNG_HOAT_DONG' }]} saving={false} onSubmit={onSubmit} /></QueryClientProvider>)
    const trigger = screen.getByRole('combobox', { name: 'Hình thức' })
    await user.click(trigger)
    expect(screen.queryByRole('option', { name: 'Đã ngừng' })).not.toBeInTheDocument()
    await user.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(trigger).toHaveTextContent('Trực tiếp'))
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
  })

  it.each(['empty','loading','error'] as const)('disables the type picker for %s catalog state', state=>{
    const client=new QueryClient({defaultOptions:{queries:{retry:false}}})
    render(<QueryClientProvider client={client}><BieuMauBuoiHoc open onOpenChange={vi.fn()} catalog={[]} catalogLoading={state==='loading'} catalogError={state==='error'} saving={false} onSubmit={vi.fn()}/></QueryClientProvider>)
    expect(screen.getByRole('combobox',{name:'Hình thức'})).toBeDisabled()
    expect(screen.getByRole('button',{name:'Tạo buổi học',exact:true})).toBeDisabled()
  })

  it('keeps multiple account selections across searches, prevents duplicate IDs, and removes an individual chip', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    mockSearchAccounts.mockImplementation(async (term: string) => [
      { maTaiKhoan: 'account-a', tenDangNhap: 'a', hoVaTen: 'Cán bộ A', maHoSoNoiBo: null },
      { maTaiKhoan: 'account-b', tenDangNhap: 'b', hoVaTen: 'Cán bộ B', maHoSoNoiBo: null },
      { maTaiKhoan: 'account-c', tenDangNhap: 'c', hoVaTen: 'Cán bộ C', maHoSoNoiBo: null },
    ].filter(account => `${account.hoVaTen} ${account.tenDangNhap}`.toLocaleLowerCase().includes(term.toLocaleLowerCase())))
    render(<QueryClientProvider client={client}><BieuMauBuoiHoc open onOpenChange={vi.fn()} dotHoc={{
      ma: 'campaign-1', maDot: 'DOT-1', ten: 'Đợt học', moTa: null, maNamHoc: 'year-1', maDonViToChuc: 'unit-1', maNguoiPhuTrach: null,
      ngayBatDau: '2026-01-01T00:00:00.000Z', ngayKetThuc: '2026-12-31T00:00:00.000Z', trangThai: 'DANG_DIEN_RA', ngayTao: '', ngayCapNhat: '', phamVi: [{ maDonVi: 'unit-1' }],
    }} units={[]} catalog={[{ maGiaTri: 'TRUC_TIEP', tenHienThi: 'Trực tiếp', trangThai: 'DANG_HOAT_DONG' }]} saving={false} onSubmit={vi.fn()} /></QueryClientProvider>)
    await user.click(screen.getByRole('combobox', { name: 'Người phụ trách' }))
    const search = screen.getByPlaceholderText('Nhập họ tên hoặc tên đăng nhập')
    await user.type(search, 'Cán bộ A')
    await user.click(await screen.findByRole('option', { name: /Cán bộ A/ }))
    await user.clear(search)
    await user.type(search, 'Cán bộ B')
    await user.click(await screen.findByRole('option', { name: /Cán bộ B/ }))
    await user.clear(search)
    await user.type(search, 'Cán bộ C')
    await user.click(await screen.findByRole('option', { name: /Cán bộ C/ }))
    expect(screen.getByLabelText('Danh sách cán bộ phụ trách đã chọn').querySelectorAll('[data-slot="badge"]')).toHaveLength(3)
    expect(screen.getByText('Đã chọn 3 cán bộ')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Bỏ Cán bộ B khỏi danh sách phụ trách' }))
    const chips = screen.getByLabelText('Danh sách cán bộ phụ trách đã chọn')
    expect(within(chips).getByText(/Cán bộ A/)).toBeInTheDocument()
    expect(within(chips).queryByText(/Cán bộ B/)).not.toBeInTheDocument()
    expect(within(chips).getByText(/Cán bộ C/)).toBeInTheDocument()
  })

  it('prefills the edit sheet from local session timestamps and current active assignments', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const onSubmit = vi.fn()
    const session = {
      ma: 'session-1', maDot: 'campaign-1', maBuoi: 'BUOI-1', ten: 'Buổi kiểm tra', hinhThuc: 'TRUC_TIEP',
      batDauLuc: '2026-11-26T09:00:25+07:00', ketThucLuc: '2026-11-26T12:00:40+07:00', trangThai: 'DA_LEN_LICH',
      diaDiem: null, phamVi: [{ maDonVi: 'unit-1' }], dotHoc: { ma: 'campaign-1', ngayBatDau:'2026-01-01T00:00:00Z', ngayKetThuc:'2026-12-31T23:59:00Z' }, maNguoiPhuTrach: 'account-a',
      nguoiPhuTrach: { ma: 'account-a', tenDangNhap: 'a' }, noiDung: null,
      cauHinhDiemDanh: { moTheoKeHoachLuc: toIsoDateTime('2026-11-26T09:15'), dongTheoKeHoachLuc: toIsoDateTime('2026-11-26T11:45') },
      yeuCauPheDuyet: false,
    } as ChiTietBuoiHoc
    mockAssignments.mockResolvedValue([
      { ...assignment('assign-a', 'account-a'), hoVaTen: 'Cán bộ A' },
      { ...assignment('assign-b', 'account-b'), hoVaTen: 'Cán bộ B' },
    ])
    render(<QueryClientProvider client={client}><BieuMauBuoiHoc open onOpenChange={vi.fn()} buoiHoc={session} catalog={[{ maGiaTri: 'TRUC_TIEP', tenHienThi: 'Trực tiếp', trangThai: 'DANG_HOAT_DONG' }]} saving={false} onSubmit={onSubmit} /></QueryClientProvider>)
    await waitFor(() => expect(screen.getByText('Đã chọn 2 cán bộ')).toBeInTheDocument())
    expect(screen.getByRole('combobox', { name: 'Hình thức' })).toHaveTextContent('Trực tiếp')
    expect(screen.getByRole('button', { name: 'Thời gian buổi học' })).toHaveTextContent('26/11/2026')
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      hinhThuc: 'TRUC_TIEP',
      batDauLuc: session.batDauLuc,
      ketThucLuc: session.ketThucLuc,
      moTheoKeHoachLuc: toIsoDateTime('2026-11-26T09:15'),
      dongTheoKeHoachLuc: toIsoDateTime('2026-11-26T11:45'),
      cacMaTaiKhoanPhuTrach: ['account-a', 'account-b'],
      maNguoiPhuTrach: 'account-a',
    })
  })

  it('disables both time pickers until parent bounds are available', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><BieuMauBuoiHoc open onOpenChange={vi.fn()} catalog={[]} saving={false} onSubmit={vi.fn()} /></QueryClientProvider>)
    expect(screen.getByRole('button', { name: 'Thời gian buổi học' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Lịch điểm danh theo kế hoạch' })).toBeDisabled()
    expect(screen.getByText('Vui lòng chọn đợt học trước.')).toBeInTheDocument()
  })

  it('keeps invalid historical values visible and prevents saving without changing the server', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const onSubmit = vi.fn()
    const session = {
      ma: 'legacy', maDot: 'campaign', ten: 'Buổi cũ', hinhThuc: 'TRUC_TIEP',
      batDauLuc: toIsoDateTime('2026-11-26T09:00'), ketThucLuc: toIsoDateTime('2026-11-26T12:00'),
      phamVi: [{ maDonVi: 'unit-1' }],
      dotHoc: { ma: 'campaign', ngayBatDau: toIsoDateTime('2026-11-27T00:00'), ngayKetThuc: toIsoDateTime('2026-11-28T00:00') },
      cauHinhDiemDanh: { moTheoKeHoachLuc: toIsoDateTime('2026-11-26T09:15'), dongTheoKeHoachLuc: toIsoDateTime('2026-11-26T11:45') },
    } as ChiTietBuoiHoc
    render(<QueryClientProvider client={client}><BieuMauBuoiHoc open onOpenChange={vi.fn()} buoiHoc={session} catalog={[{ maGiaTri: 'TRUC_TIEP', tenHienThi: 'Trực tiếp', trangThai: 'DANG_HOAT_DONG' }]} saving={false} onSubmit={onSubmit} /></QueryClientProvider>)
    expect(screen.getByRole('button', { name: 'Thời gian buổi học' })).toHaveTextContent('26/11/2026')
    expect(screen.getAllByRole('alert').some(alert => alert.textContent?.includes('Thời gian buổi học phải nằm trong thời gian đợt học'))).toBe(true)
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
