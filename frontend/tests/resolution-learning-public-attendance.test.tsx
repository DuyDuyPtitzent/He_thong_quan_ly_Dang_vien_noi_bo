import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DiemDanhCongKhaiPage } from '@/features/hoc-tap-nghi-quyet/diem-danh/pages/DiemDanhCongKhaiPage.tsx'

const api = vi.hoisted(() => ({ publicAccess: vi.fn(), publicSubmit: vi.fn() }))
vi.mock('@/features/hoc-tap-nghi-quyet/buoi-hoc/api/buoi-hoc.api', () => ({ buoiHocApi: api }))

describe('public resolution learning attendance form', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('validates the fragment token with the public API and displays only the returned session form', async () => {
    api.publicAccess.mockResolvedValue({ tenBuoi: 'Buổi học thử', tenDot: 'Đợt hiện hành', hetHanLuc: '2026-11-30T17:00:00.000Z', choPhepGuiBieuMau: true, danhSachChiBo: [{ ma: 'branch-1', ten: 'Chi bộ A' }] })
    render(<MemoryRouter initialEntries={['/diem-danh/cong-khai#f=opaque-token']}><Routes><Route path="/diem-danh/cong-khai" element={<DiemDanhCongKhaiPage />} /></Routes></MemoryRouter>)
    expect(await screen.findByText('Buổi học thử')).toBeInTheDocument()
    expect(screen.getByLabelText('Họ và tên')).toBeInTheDocument()
    expect(screen.getByLabelText('Năm sinh')).toBeInTheDocument()
    await waitFor(() => expect(api.publicAccess).toHaveBeenCalledWith('opaque-token'))
  })

  it('does not request public access when the URL has no token', () => {
    render(<MemoryRouter initialEntries={['/diem-danh']}><DiemDanhCongKhaiPage /></MemoryRouter>)
    expect(screen.getByText(/Liên kết thiếu mã xác thực/)).toBeInTheDocument()
    expect(api.publicAccess).not.toHaveBeenCalled()
  })
})
