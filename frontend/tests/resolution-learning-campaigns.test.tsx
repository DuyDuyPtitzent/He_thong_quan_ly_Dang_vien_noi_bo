import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DanhSachDotHocPage } from '@/features/hoc-tap-nghi-quyet/dot-hoc/pages/DanhSachDotHocPage.tsx'
import { ChiTietDotHocPage } from '@/features/hoc-tap-nghi-quyet/dot-hoc/pages/ChiTietDotHocPage.tsx'

const mocks = vi.hoisted(() => ({ permissions: ['HOC_TAP_NGHI_QUYET_DOT_XEM'] as string[], list: vi.fn(), cacNamHoc: vi.fn(), units: vi.fn(), detail: vi.fn(), cacBuoiHoc: vi.fn(), statistics: vi.fn(), danhMucHinhThucBuoi: vi.fn(), upload: vi.fn(), download: vi.fn(), remove: vi.fn(), activate: vi.fn() }))
vi.mock('@/core/auth/auth-context', () => ({ useAuth: () => ({ taiKhoan: { quyenDangHoatDong: mocks.permissions, maPhanCongVaiTroDangHoatDong: 'assignment-current', phanCongHopLe: [] } }) }))
vi.mock('@/features/hoc-tap-nghi-quyet/dot-hoc/api/dot-hoc.api', () => ({ dotHocApi: { list: mocks.list, cacNamHoc: mocks.cacNamHoc, units: mocks.units, detail: mocks.detail, cacBuoiHoc: mocks.cacBuoiHoc, statistics: mocks.statistics, danhMucHinhThucBuoi: mocks.danhMucHinhThucBuoi, upload: mocks.upload, download: mocks.download, removeTepDinhKem: mocks.remove, update: vi.fn(), end: vi.fn(), cancel: vi.fn(), activate: mocks.activate } }))

const campaign = { ma: 'campaign-id', maDot: 'ND-1234', ten: 'Học tập nghị quyết năm 2026', moTa: null, maNamHoc: 'year-id', maDonViToChuc: 'org-id', maNguoiPhuTrach: null, ngayBatDau: '2026-11-01T00:00:00.000Z', ngayKetThuc: '2026-12-01T00:00:00.000Z', trangThai: 'SAP_DIEN_RA' as const, ngayTao: '2026-10-01T00:00:00.000Z', ngayCapNhat: '2026-10-01T00:00:00.000Z', namHoc: { ma: 'year-id', maNamHoc: '2026-2027', tenNamHoc: 'Năm học 2026–2027' }, phamVi: [{ maDonVi: 'org-id' }] }
const response = { duLieu: [campaign], phanTrang: { trang: 1, gioiHan: 10, tongSo: 21 } }
function renderPage() { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); return render(<QueryClientProvider client={client}><MemoryRouter><DanhSachDotHocPage /></MemoryRouter></QueryClientProvider>) }
function renderDetail() { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/hoc-tap-nghi-quyet/dot/campaign-id']}><Routes><Route path="/hoc-tap-nghi-quyet/dot/:id" element={<ChiTietDotHocPage />} /></Routes></MemoryRouter></QueryClientProvider>) }

describe('Resolution learning campaign page', () => {
  beforeEach(() => { mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM']; for (const mock of [mocks.list, mocks.cacNamHoc, mocks.units, mocks.detail, mocks.cacBuoiHoc, mocks.statistics, mocks.danhMucHinhThucBuoi, mocks.upload, mocks.download, mocks.remove, mocks.activate]) mock.mockReset(); mocks.list.mockImplementation(async () => response); mocks.cacNamHoc.mockResolvedValue({ duLieu: [], phanTrang: { trang: 1, gioiHan: 10, tongSo: 0 } }); mocks.units.mockResolvedValue([]) })
  afterEach(() => cleanup())

  it('shows the server-backed list and moves between server pages', async () => {
    renderPage()
    expect(await screen.findByRole('button', { name: 'Học tập nghị quyết năm 2026' })).toBeInTheDocument()
    expect(screen.queryByText('ND-1234')).not.toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(9)
    expect(screen.getAllByText('Sắp diễn ra').length).toBeGreaterThan(0)
    expect(screen.getByText('Đang xem 1–10 trong 21 đợt học')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Go to next page' }))
    await waitFor(() => expect(mocks.list).toHaveBeenCalledWith(expect.objectContaining({ trang: 2, gioiHan: 10, sapXep: 'ngayTao' })))
  })

  it.each([[0,0,0], [2,1,50], [2,2,100]])('renders session progress %s/%s as %s percent', async (soBuoi, hoanThanh, percent) => {
    mocks.list.mockResolvedValue({ ...response, duLieu: [{ ...campaign, tongHop: { soBuoi, hoanThanh, coMat: 3, duKien: 4 } }], tongHop: { soBuoi, theoTrangThai: { SAP_DIEN_RA: 1 }, phamVi: 'TRONG_SCOPE' } })
    renderPage()
    expect(await screen.findByText('3/4')).toBeInTheDocument()
    expect(screen.getByText(String(percent)+'%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(percent))
  })

  it('debounces the keyword and sends it as the Backend search filter', async () => {
    renderPage()
    await screen.findByRole('button', { name: 'Học tập nghị quyết năm 2026' })
    fireEvent.change(screen.getByLabelText('Tìm tên hoặc mã đợt'), { target: { value: 'nghị quyết' } })
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ tuKhoa: 'nghị quyết' })), { timeout: 1500 })
  })

  it('shows only actions granted by the active session Permission set', async () => {
    mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM']
    renderPage()
    await screen.findByRole('button', { name: 'Học tập nghị quyết năm 2026' })
    expect(screen.queryByRole('button', { name: 'Tạo đợt học' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thao tác đợt học' })).toBeInTheDocument()
  })

  it('shows an explicit access state when the active Assignment lacks list Permission', () => {
    mocks.permissions = []
    renderPage()
    expect(screen.getByText('Bạn chưa được cấp quyền xem đợt học.')).toBeInTheDocument()
    expect(mocks.list).not.toHaveBeenCalled()
  })

  it('shows draft and confirmed-create choices only when the current assignment has each Permission', async () => {
    mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_DOT_TAO', 'HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT']
    renderPage()
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Tạo đợt học' }))
    expect(screen.getByRole('button', { name: 'Lưu bản nháp' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Xác nhận tạo đợt' })).toBeDisabled()
    expect(screen.queryByText(/Xác nhận tạo sẽ kích hoạt đợt theo lịch và cần quyền kích hoạt trên toàn bộ phạm vi/)).not.toBeInTheDocument()
  })

  it('lets a create-only assignment save a draft without exposing confirmed creation', async () => {
    mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_DOT_TAO']
    renderPage()
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Tạo đợt học' }))
    expect(screen.getByRole('button', { name: 'Lưu bản nháp' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Xác nhận tạo đợt' })).not.toBeInTheDocument()
  })

  it('loads the detail summary and file list, with mutations gated by the active Permissions', async () => {
    mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_BUOI_XEM', 'CAU_HINH_DANH_MUC_XEM', 'HOC_TAP_TEP_TAI_LEN', 'HOC_TAP_TEP_TAI_XUONG', 'HOC_TAP_TEP_XOA']
    mocks.detail.mockResolvedValue({ ...campaign, tepDinhKem: [{ ma: 'file-id', tenTepGoc: 'tai-lieu.pdf', kieuNoiDung: 'application/pdf', kichThuoc: 2048, ngayTao: '2026-10-01T00:00:00.000Z' }] })
    mocks.cacBuoiHoc.mockResolvedValue({ duLieu: [{ ma: 'session-id', maBuoi: 'BH-01', ten: 'Buổi khai mạc', hinhThuc: 'TRUC_TIEP', batDauLuc: '2026-11-01T08:00:00.000Z', ketThucLuc: '2026-11-01T09:00:00.000Z', trangThai: 'DA_LEN_LICH' }], phanTrang: { trang: 1, gioiHan: 100, tongSo: 1 } })
    mocks.danhMucHinhThucBuoi.mockResolvedValue({ giaTri: [{ maGiaTri: 'TRUC_TIEP', tenHienThi: 'Trực tiếp', trangThai: 'DANG_HOAT_DONG' }] })
    mocks.upload.mockResolvedValue({ tenTepGoc: 'upload.pdf' })
    mocks.download.mockResolvedValue(new Blob(['test']))
    mocks.remove.mockResolvedValue({ daXoa: true })
    renderDetail()
    expect(await screen.findByRole('heading', { name: 'Học tập nghị quyết năm 2026' })).toBeInTheDocument()
    expect(screen.getByText('Bắt đầu đợt học').className).toContain('text-info')
    expect(screen.getByText('Kết thúc đợt học').className).not.toContain('text-info')
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Buổi học' }))
    expect(await screen.findByText('Buổi khai mạc')).toBeInTheDocument()
    expect(await screen.findByText('Trực tiếp')).toBeInTheDocument()
    expect(screen.queryByText('TRUC_TIEP')).not.toBeInTheDocument()
    expect(screen.getAllByText('Sắp diễn ra').length).toBeGreaterThan(0)
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Tệp đính kèm' }))
    expect(await screen.findByText('PDF, JPG/JPEG hoặc PNG; tối đa 10 MB mỗi tệp.')).toBeInTheDocument()
    expect(await screen.findByText('tai-lieu.pdf')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tải tệp lên' })).toBeInTheDocument()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['pdf'], 'upload.pdf', { type: 'application/pdf' })] } })
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledWith('campaign-id', expect.objectContaining({ name: 'upload.pdf' })))
    vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() })
    fireEvent.click(screen.getByRole('button', { name: 'Tải xuống tai-lieu.pdf' }))
    await waitFor(() => expect(mocks.download).toHaveBeenCalledWith('file-id'))
    fireEvent.click(screen.getByRole('button', { name: 'Xóa tai-lieu.pdf' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Đánh dấu xóa' }))
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith('file-id'))
  })

  it('does not expose upload, download, or delete controls without their Permissions', async () => {
    mocks.detail.mockResolvedValue({ ...campaign, tepDinhKem: [] })
    renderDetail()
    await screen.findByRole('heading', { name: 'Học tập nghị quyết năm 2026' })
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Tệp đính kèm' }))
    await screen.findByText('PDF, JPG/JPEG hoặc PNG; tối đa 10 MB mỗi tệp.')
    expect(await screen.findByText('Danh sách tệp chỉ hiển thị khi Permission tải xuống được cấp.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tải tệp lên' })).not.toBeInTheDocument()
  })

  it('keeps a new draft label and prevents ending it from the detail page', async () => {
    mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_DOT_KET_THUC']
    mocks.detail.mockResolvedValue({ ...campaign, trangThai: 'NHAP' })
    renderDetail()
    expect(await screen.findByRole('heading', { name: campaign.ten })).toBeInTheDocument()
    expect(screen.getAllByText('Bản nháp').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Kết thúc đợt' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Hủy đợt' })).toBeEnabled()
  })

  it('shows activation only with its dedicated Permission and calls the existing scoped API', async () => {
    mocks.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT']
    mocks.detail.mockResolvedValue({ ...campaign, trangThai: 'NHAP' })
    mocks.activate.mockResolvedValue({ ...campaign, trangThai: 'SAP_DIEN_RA' })
    renderDetail()
    expect(await screen.findByRole('heading', { name: campaign.ten })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Kích hoạt đợt' }))
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Kích hoạt đợt', exact: true }))
    await waitFor(() => expect(mocks.activate).toHaveBeenCalledWith('campaign-id'))
  })
})
