import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppSidebar } from '@/layouts/admin-layout/AppSidebar'
import { SidebarProvider } from '@/shared/components/ui/sidebar'
import { ThongKeDangPhatTrienPage } from '@/features/hoc-tap-nghi-quyet/thong-ke/pages/ThongKeDangPhatTrienPage.tsx'
import { DanhSachBuoiHocPage } from '@/features/hoc-tap-nghi-quyet/buoi-hoc/pages/DanhSachBuoiHocPage.tsx'
import { buoiHocApi } from '@/features/hoc-tap-nghi-quyet/buoi-hoc/api/buoi-hoc.api.ts'

const auth = vi.hoisted(() => ({ permissions: ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_BUOI_XEM', 'HOC_TAP_NGHI_QUYET_THONG_KE_XEM'] as string[] }))
vi.mock('@/shared/hooks/use-mobile', () => ({ useIsMobile: () => false }))
vi.mock('@/core/auth/auth-context', () => ({ useAuth: () => ({ taiKhoan: { quyenDangHoatDong: auth.permissions, maPhanCongVaiTroDangHoatDong: 'assignment-current', phanCongHopLe: [{ maPhanCong: 'assignment-current', tenVaiTro: 'Vai trò kiểm thử', loaiPhamVi: 'CAY_DON_VI', donViChiDinh: [] }] }, chonPhanCong: vi.fn() }) }))
vi.mock('@/features/hoc-tap-nghi-quyet/buoi-hoc/api/buoi-hoc.api', () => ({ buoiHocApi: { campaigns: vi.fn().mockResolvedValue({ duLieu: [], phanTrang: { trang: 1, gioiHan: 100, tongSo: 0 } }), all: vi.fn().mockResolvedValue({ duLieu: [], phanTrang: { trang: 1, gioiHan: 10, tongSo: 0 } }), sessions: vi.fn().mockResolvedValue({ duLieu: [], phanTrang: { trang: 1, gioiHan: 100, tongSo: 0 } }) } }))
function CurrentPath() { const location = useLocation(); return <output data-testid="current-path">{location.pathname}</output> }

describe('resolution learning sidebar groups', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); auth.permissions = ['HOC_TAP_NGHI_QUYET_DOT_XEM', 'HOC_TAP_NGHI_QUYET_BUOI_XEM', 'HOC_TAP_NGHI_QUYET_THONG_KE_XEM'] })

  it('opens the learning group and links campaign, sessions, and reports pages', async () => {
    render(<MemoryRouter initialEntries={['/']}><SidebarProvider><AppSidebar /><CurrentPath /></SidebarProvider></MemoryRouter>)
    const group = screen.getByRole('button', { name: 'Học tập nghị quyết' })
    await waitFor(() => expect(group).toHaveAttribute('aria-expanded', 'false'))
    fireEvent.click(group)
    expect(await screen.findByRole('link', { name: 'Quản lý đợt học' })).toHaveAttribute('href', '/hoc-tap-nghi-quyet/dot')
    expect(screen.getByRole('link', { name: 'Quản lý buổi học' })).toHaveAttribute('href', '/hoc-tap-nghi-quyet/buoi')
    expect(screen.getByRole('link', { name: 'Thống kê và báo cáo' })).toHaveAttribute('href', '/hoc-tap-nghi-quyet/thong-ke')
    expect(screen.getByRole('button', { name: 'Học tập của tôi' })).toBeInTheDocument()
  })

  it('serves the reports placeholder at its real route', () => {
    render(<MemoryRouter initialEntries={['/hoc-tap-nghi-quyet/thong-ke']}><SidebarProvider><AppSidebar /><Routes><Route path="/hoc-tap-nghi-quyet/thong-ke" element={<ThongKeDangPhatTrienPage />} /></Routes></SidebarProvider></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Thống kê và báo cáo', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Đang phát triển')).toBeInTheDocument()
    expect(screen.getByText('Chức năng thống kê và báo cáo học tập nghị quyết sẽ được cập nhật trong thời gian tới.')).toBeInTheDocument()
  })

  it('opens the sessions workspace and displays the list controls', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/hoc-tap-nghi-quyet/buoi']}><SidebarProvider><AppSidebar /><Routes><Route path="/hoc-tap-nghi-quyet/buoi" element={<DanhSachBuoiHocPage />} /></Routes></SidebarProvider></MemoryRouter></QueryClientProvider>)
    expect(screen.getByRole('heading', { name: 'Quản lý buổi học', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Tổng số buổi')).toBeInTheDocument()
    expect(await screen.findByText('Chưa có buổi học phù hợp')).toBeInTheDocument()
  })

  it('loads the scoped session list when the active assignment has BUOI_XEM without DOT_XEM', async () => {
    auth.permissions = ['HOC_TAP_NGHI_QUYET_BUOI_XEM']
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/hoc-tap-nghi-quyet/buoi']}><SidebarProvider><DanhSachBuoiHocPage /></SidebarProvider></MemoryRouter></QueryClientProvider>)
    expect(await screen.findByText('Chưa có buổi học phù hợp')).toBeInTheDocument()
    expect(screen.queryByText('Bạn chưa được cấp quyền xem buổi học.')).not.toBeInTheDocument()
    expect(buoiHocApi.all).toHaveBeenCalled()
    expect(buoiHocApi.campaigns).not.toHaveBeenCalled()
  })
})
