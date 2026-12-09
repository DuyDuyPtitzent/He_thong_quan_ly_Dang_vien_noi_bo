import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TongQuanBuoiHoc } from '@/features/hoc-tap-nghi-quyet/buoi-hoc/components/TongQuanBuoiHoc'
import type { TomTatBuoiHoc } from '@/features/hoc-tap-nghi-quyet/dot-hoc/types/dot-hoc'

const api = vi.hoisted(() => ({ yeuCau: vi.fn(), xuLyYeuCau: vi.fn() }))
vi.mock('@/features/hoc-tap-nghi-quyet/buoi-hoc/api/buoi-hoc.api', () => ({ buoiHocApi: api }))
afterEach(() => { cleanup(); vi.clearAllMocks() })

const buoi: TomTatBuoiHoc = {
  ma: 'buoi', maDot: 'dot', maBuoi: 'B1', ten: 'Buổi học đang chọn', hinhThuc: 'TRUC_TIEP',
  trangThai: 'NHAP', batDauLuc: '2026-12-09T01:00:00Z', ketThucLuc: '2026-12-11T01:00:00Z',
  phamVi: [{ maDonVi: 'don-vi' }], cauHinhDiemDanh: { choPhepQr: true },
  tongHop: { duKien: 10, coMat: 8, daDiemDanh: 9, choDuyet: 1, dangMo: 0 },
}
function moPanel(selected = buoi, permissions: string[] = []) {
  const onDetail = vi.fn(), onQr = vi.fn(), onFinalize = vi.fn()
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><TongQuanBuoiHoc
    data={{ tongSo: 1, dangMo: 0, choDuyet: 1, duKien: 10, coMat: 8, daDiemDanh: 9 }}
    selected={selected} names={new Map([['don-vi', 'Chi bộ kiểm thử']])} permissions={permissions}
    assignment="assignment" maDonVi="don-vi" statusLabel="Bản nháp" onDetail={onDetail} onQr={onQr} onFinalize={onFinalize}
  /></QueryClientProvider>)
  return { onDetail, onQr, onFinalize }
}

describe('session side panels', () => {
  it('retains scope and time in the selected panel and does not fetch requests without permission', () => {
    moPanel()
    expect(screen.getByRole('img', { name: 'Tỷ lệ tham gia 80%' })).toBeInTheDocument()
    expect(screen.getByText('Chi bộ kiểm thử')).toBeInTheDocument()
    expect(screen.getByText(/09\/12\/2026.*11\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByText('Bạn chưa được cấp quyền xem yêu cầu.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Xem tất cả' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chốt buổi/ })).not.toBeInTheDocument()
    expect(api.yeuCau).not.toHaveBeenCalled()
  })

  it('keeps QR and finalization unavailable for a draft without an open window', () => {
    moPanel(buoi, ['HOC_TAP_NGHI_QUYET_DIEM_DANH_DONG_MO', 'HOC_TAP_NGHI_QUYET_DIEM_DANH_CHOT'])
    expect(screen.getByRole('button', { name: 'Xem mã QR' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Chốt buổi/ })).toBeDisabled()
  })

  it('paginates all pending requests with the current assignment scope and opens the existing review dialog', async () => {
    api.yeuCau.mockImplementation(async (_id, params) => ({
      duLieu: [{ ma: `request-${params.trangThai}-${params.trang}`, hoVaTenDoiChieu: `Người gửi trang ${params.trang}`, tenDonViDoiChieu: 'Chi bộ kiểm thử', trangThai: params.trangThai, guiLuc: '2026-12-10T01:00:00Z', maHoSo: 'ho-so' }],
      phanTrang: { trang: params.trang, gioiHan: params.gioiHan, tongSo: 12 },
    }))
    moPanel(buoi, ['HOC_TAP_NGHI_QUYET_DIEM_DANH_XEM'])
    fireEvent.click(screen.getByRole('button', { name: 'Xem tất cả' }))
    const dialog = await screen.findByRole('dialog', { name: 'Yêu cầu chờ xử lý' })
    await within(dialog).findByText('Người gửi trang 1')
    fireEvent.click(within(dialog).getByRole('link', { name: 'Go to next page' }))
    await within(dialog).findByText('Người gửi trang 2')
    expect(api.yeuCau).toHaveBeenCalledWith('buoi', { trang: 2, gioiHan: 10, trangThai: 'CHO_PHE_DUYET', maDonVi: 'don-vi' })
    fireEvent.click(within(dialog).getByRole('button', { name: /Người gửi trang 2/ }))
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Yêu cầu điểm danh' })).toBeInTheDocument())
    expect(api.xuLyYeuCau).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Phê duyệt' })).not.toBeInTheDocument()
  })
})
