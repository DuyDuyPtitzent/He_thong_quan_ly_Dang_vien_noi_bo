import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom'
import { AdminLayout } from '@/layouts/admin-layout/AdminLayout'
import { LoadingState } from '@/shared/components/LoadingState'
import { NotFoundPage } from '@/shared/components/NotFoundPage'
import { RouteErrorPage } from '@/shared/components/RouteErrorPage'
import { RequireAuth } from '@/core/auth/RequireAuth'
import { DoiMatKhauDialog } from '@/features/xac-thuc/DoiMatKhauDialog'

const BangDieuKhienPage = lazy(() =>
  import('@/features/bang-dieu-khien/BangDieuKhienPage').then((module) => ({
    default: module.BangDieuKhienPage,
  })),
)
const CaiDatPage = lazy(() =>
  import('@/features/cai-dat/CaiDatPage').then((module) => ({ default: module.CaiDatPage })),
)
const DangNhapPage = lazy(() =>
  import('@/features/xac-thuc/DangNhapPage').then((module) => ({ default: module.DangNhapPage })),
)
const DoiMatKhauPage = lazy(() =>
  import('@/features/xac-thuc/DoiMatKhauPage').then((module) => ({
    default: module.DoiMatKhauPage,
  })),
)
const DanhMucQuyenPage = lazy(() => import('@/features/phan-quyen/danh-muc-quyen/pages/DanhMucQuyenPage').then((module) => ({ default: module.DanhMucQuyenPage })))
const DanhSachVaiTroPage = lazy(() => import('@/features/phan-quyen/vai-tro/pages/DanhSachVaiTroPage').then((module) => ({ default: module.DanhSachVaiTroPage })))
const ChiTietVaiTroPage = lazy(() => import('@/features/phan-quyen/vai-tro/pages/ChiTietVaiTroPage').then((module) => ({ default: module.ChiTietVaiTroPage })))
const ToChucPage = lazy(() => import('@/features/to-chuc/ToChucPage').then((module) => ({ default: module.ToChucPage })))
const QuanLyTaiKhoanPage = lazy(() => import('@/features/tai-khoan/quan-ly/pages/QuanLyTaiKhoanPage').then((module) => ({ default: module.QuanLyTaiKhoanPage })))
const PhanCongTaiKhoanPage = lazy(() => import('@/features/phan-quyen/phan-cong/pages/PhanCongTaiKhoanPage').then((module) => ({ default: module.PhanCongTaiKhoanPage })))
const DanhSachHoSoDangVienPage = lazy(() => import('@/features/ho-so-dang-vien/quan-ly-ho-so/danh-sach/pages/DanhSachHoSoDangVienPage').then((module) => ({ default: module.DanhSachHoSoDangVienPage })))
const ChiTietHoSoDangVienPage = lazy(() => import('@/features/ho-so-dang-vien/quan-ly-ho-so/chi-tiet/pages/ChiTietHoSoDangVienPage').then((module) => ({ default: module.ChiTietHoSoDangVienPage })))
const HoSoCaNhanPage = lazy(() => import('@/features/ho-so-dang-vien/ho-so-ca-nhan/pages/HoSoCaNhanPage').then((module) => ({ default: module.HoSoCaNhanPage })))
const QuanLyCapNhatHoSoPage = lazy(() => import('@/features/ho-so-dang-vien/cap-nhat-ho-so/pages/QuanLyCapNhatHoSoPage').then((module) => ({ default: module.QuanLyCapNhatHoSoPage })))
const NamHocPage = lazy(() => import('@/features/nam-hoc/NamHocPage').then((module) => ({ default: module.NamHocPage })))
const ResolutionLearningDanhSachDotHocPage = lazy(() => import('@/features/hoc-tap-nghi-quyet/dot-hoc/pages/DanhSachDotHocPage.tsx').then((module) => ({ default: module.DanhSachDotHocPage })))
const ResolutionLearningChiTietDotHocPage = lazy(() => import('@/features/hoc-tap-nghi-quyet/dot-hoc/pages/ChiTietDotHocPage.tsx').then((module) => ({ default: module.ChiTietDotHocPage })))
const ResolutionLearningDanhSachBuoiHocPage = lazy(() => import('@/features/hoc-tap-nghi-quyet/buoi-hoc/pages/DanhSachBuoiHocPage.tsx').then((module) => ({ default: module.DanhSachBuoiHocPage })))
const ResolutionLearningChiTietBuoiHocPage = lazy(() => import('@/features/hoc-tap-nghi-quyet/buoi-hoc/pages/ChiTietBuoiHocPage.tsx').then((module) => ({ default: module.ChiTietBuoiHocPage })))
const ResolutionLearningDiemDanhCongKhaiPage = lazy(() => import('@/features/hoc-tap-nghi-quyet/diem-danh/pages/DiemDanhCongKhaiPage.tsx').then((module) => ({ default: module.DiemDanhCongKhaiPage })))
const ResolutionLearningThongKeDangPhatTrienPage = lazy(() => import('@/features/hoc-tap-nghi-quyet/thong-ke/pages/ThongKeDangPhatTrienPage.tsx').then((module) => ({ default: module.ThongKeDangPhatTrienPage })))
const NhatKyHeThongPage = lazy(() => import('@/features/nhat-ky-he-thong/pages/NhatKyHeThongPage').then((module) => ({ default: module.NhatKyHeThongPage })))
const ThuVienThanhPhanPage = import.meta.env.DEV
  ? lazy(() => import('@/features/phat-trien/ThuVienThanhPhanPage').then((module) => ({ default: module.ThuVienThanhPhanPage })))
  : null
const loadPage = (page: ReactNode) => <Suspense fallback={<LoadingState />}>{page}</Suspense>

function RedirectLegacyAssignmentsPage() {
  const location = useLocation()
  return <Navigate to={{ pathname: '/phan-quyen-tai-khoan', search: location.search }} replace />
}

export const router = createBrowserRouter([
  { path: '/diem-danh', element: loadPage(<ResolutionLearningDiemDanhCongKhaiPage />), errorElement: <RouteErrorPage /> },
  { path: '/diem-danh/cong-khai', element: loadPage(<ResolutionLearningDiemDanhCongKhaiPage />), errorElement: <RouteErrorPage /> },
  {
    path: '/dang-nhap',
    element: loadPage(<DangNhapPage />),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/doi-mat-khau',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/',
    element: (
      <RequireAuth passwordChangePrompt={<DoiMatKhauDialog />}>
        <AdminLayout />
      </RequireAuth>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: loadPage(<BangDieuKhienPage />), handle: { title: 'Tổng quan' } },
      { path: 'to-chuc', element: loadPage(<ToChucPage />), handle: { title: 'Cơ cấu tổ chức' } },
      { path: 'nam-hoc', element: loadPage(<NamHocPage />), handle: { title: 'Quản lý năm học' } },
      { path: 'hoc-tap-nghi-quyet/dot', element: loadPage(<ResolutionLearningDanhSachDotHocPage />), handle: { title: 'Quản lý đợt học nghị quyết' } },
      { path: 'hoc-tap-nghi-quyet/dot/:id', element: loadPage(<ResolutionLearningChiTietDotHocPage />), handle: { title: 'Chi tiết đợt học nghị quyết' } },
      { path: 'hoc-tap-nghi-quyet/buoi', element: loadPage(<ResolutionLearningDanhSachBuoiHocPage />), handle: { title: 'Quản lý buổi học' } },
      { path: 'hoc-tap-nghi-quyet/buoi/:id', element: loadPage(<ResolutionLearningChiTietBuoiHocPage />), handle: { title: 'Chi tiết buổi học' } },
      { path: 'hoc-tap-nghi-quyet/thong-ke', element: loadPage(<ResolutionLearningThongKeDangPhatTrienPage />), handle: { title: 'Thống kê và báo cáo học tập nghị quyết' } },
      { path: 'nhat-ky-he-thong', element: loadPage(<NhatKyHeThongPage />), handle: { title: 'Nhật ký hệ thống' } },
      { path: 'ho-so-dang-vien', element: loadPage(<DanhSachHoSoDangVienPage />), handle: { title: 'Hồ sơ Đảng viên' } },
      { path: 'ho-so-cua-toi', element: loadPage(<HoSoCaNhanPage />), handle: { title: 'Hồ sơ của tôi' } },
      { path: 'ho-so-cua-toi/cap-nhat', element: <Navigate to="/ho-so-cua-toi" replace />, handle: { title: 'Hồ sơ của tôi' } },
      { path: 'cap-nhat-ho-so', element: loadPage(<QuanLyCapNhatHoSoPage />), handle: { title: 'Cập nhật hồ sơ cá nhân' } },
      { path: 'ho-so-dang-vien/:profileId', element: loadPage(<ChiTietHoSoDangVienPage />), handle: { title: 'Chi tiết hồ sơ Đảng viên' } },
      { path: 'tai-khoan', element: loadPage(<QuanLyTaiKhoanPage />), handle: { title: 'Quản lý tài khoản' } },
      ...(ThuVienThanhPhanPage
        ? [{ path: 'dev/component-library', element: loadPage(<ThuVienThanhPhanPage />), handle: { title: 'Thư viện thành phần giao diện' } }]
        : []),
      { path: 'phan-quyen-tai-khoan', element: loadPage(<PhanCongTaiKhoanPage />), handle: { title: 'Phân quyền tài khoản' } },
      { path: 'settings', element: loadPage(<CaiDatPage />), handle: { title: 'Cài đặt' } },
      { path: 'settings/profile', element: loadPage(<CaiDatPage />), handle: { title: 'Hồ sơ' } },
      {
        path: 'settings/security/change-password',
        element: loadPage(<DoiMatKhauPage />),
        handle: { title: 'Đổi mật khẩu' },
      },
      {
        path: 'settings/appearance',
        element: loadPage(<CaiDatPage />),
        handle: { title: 'Giao diện' },
      },
      { path: 'quan-tri-phan-quyen/quyen', element: loadPage(<DanhMucQuyenPage />), handle: { title: 'Danh mục quyền' } },
      { path: 'quan-tri-phan-quyen/vai-tro', element: loadPage(<DanhSachVaiTroPage />), handle: { title: 'Vai trò và ma trận quyền' } },
      { path: 'quan-tri-phan-quyen/ma-tran', element: <Navigate to="/quan-tri-phan-quyen/vai-tro" replace />, handle: { title: 'Ma trận quyền' } },
      { path: 'quan-tri-phan-quyen/vai-tro/:maVaiTro', element: loadPage(<ChiTietVaiTroPage />), handle: { title: 'Ma trận vai trò' } },
      { path: 'quan-tri-phan-quyen/phan-cong', element: <RedirectLegacyAssignmentsPage />, handle: { title: 'Phân quyền tài khoản' } },
      { path: '*', element: <NotFoundPage />, handle: { title: 'Không tìm thấy' } },
    ],
  },
])
