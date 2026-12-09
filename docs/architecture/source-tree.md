# Cây mã nguồn thực tế

Snapshot kết thúc V1.0 ngày 2026-12-09. Liệt kê mọi file dưới hai source root, gồm assets/styles/README; chỉ bỏ client sinh tự động. Các file test/tooling xem snapshot hash riêng. Không suy tính đầy đủ nghiệp vụ từ cây thư mục.

## frontend/src

```text
frontend/src/
├── app/
│   ├── providers/
│   │   └── AppProviders.tsx
│   ├── router/
│   │   └── router.tsx
│   └── styles/
│       └── globals.css
├── App.tsx
├── assets/
│   ├── hero.png
│   ├── react.svg
│   └── vite.svg
├── core/
│   ├── api/
│   │   └── client.ts
│   ├── auth/
│   │   ├── auth-context.ts
│   │   ├── auth.api.ts
│   │   ├── auth.types.ts
│   │   ├── AuthProvider.tsx
│   │   ├── RequireAuth.tsx
│   │   └── system-log-access.ts
│   └── config/
│       ├── app.config.ts
│       └── navigation.config.ts
├── features/
│   ├── bang-dieu-khien/
│   │   └── pages/
│   │       └── BangDieuKhienPage.tsx
│   ├── cai-dat/
│   │   └── pages/
│   │       └── CaiDatPage.tsx
│   ├── ho-so-dang-vien/
│   │   ├── cap-nhat-ho-so/
│   │   │   ├── api/
│   │   │   │   └── cap-nhat-ho-so.api.ts
│   │   │   ├── components/
│   │   │   │   ├── ChiTietDotCapNhatDialog.tsx
│   │   │   │   ├── DanhSachChoDuyet.tsx
│   │   │   │   ├── TaoDotCapNhatSheet.tsx
│   │   │   │   └── TrangThaiVaThongKeCapNhat.tsx
│   │   │   ├── hooks/
│   │   │   ├── index.ts
│   │   │   ├── pages/
│   │   │   │   └── QuanLyCapNhatHoSoPage.tsx
│   │   │   ├── README.md
│   │   │   ├── services/
│   │   │   │   └── hien-thi-cap-nhat-ho-so.ts
│   │   │   └── types/
│   │   │       └── cap-nhat-ho-so.types.ts
│   │   ├── ho-so-ca-nhan/
│   │   │   ├── api/
│   │   │   │   └── ho-so-ca-nhan.api.ts
│   │   │   ├── components/
│   │   │   │   └── AnhDaiDienCaNhan.tsx
│   │   │   ├── pages/
│   │   │   │   ├── DeNghiCapNhatHoSoCaNhanPage.tsx
│   │   │   │   └── HoSoCaNhanPage.tsx
│   │   │   └── README.md
│   │   ├── index.ts
│   │   ├── quan-ly-ho-so/
│   │   │   ├── api/
│   │   │   │   └── ho-so-dang-vien.api.ts
│   │   │   ├── bieu-mau/
│   │   │   │   └── components/
│   │   │   │       └── BieuMauHoSoSheet.tsx
│   │   │   ├── chi-tiet/
│   │   │   │   ├── components/
│   │   │   │   │   ├── CacMucBoSungHoSo.tsx
│   │   │   │   │   └── CacMucChiTietHoSo.tsx
│   │   │   │   └── pages/
│   │   │   │       └── ChiTietHoSoDangVienPage.tsx
│   │   │   ├── components/
│   │   │   │   ├── AnhDaiDienHoSo.tsx
│   │   │   │   ├── forms/
│   │   │   │   ├── import-export/
│   │   │   │   └── TienDoHoanThienHoSo.tsx
│   │   │   ├── constants/
│   │   │   │   └── ho-so-dang-vien.constants.ts
│   │   │   ├── danh-sach/
│   │   │   │   └── pages/
│   │   │   │       └── DanhSachHoSoDangVienPage.tsx
│   │   │   ├── hooks/
│   │   │   ├── nhap-xuat/
│   │   │   │   ├── components/
│   │   │   │   │   ├── NhapDuLieuDialog.tsx
│   │   │   │   │   ├── NhapXuatHoSoDangVien.tsx
│   │   │   │   │   └── XuatDuLieuDialog.tsx
│   │   │   │   └── hooks/
│   │   │   │       ├── useNhapHoSoDangVien.ts
│   │   │   │       └── useXuatHoSoDangVien.ts
│   │   │   ├── pages/
│   │   │   ├── README.md
│   │   │   ├── services/
│   │   │   │   ├── bieu-mau-ho-so.service.ts
│   │   │   │   ├── hien-thi-ho-so.service.ts
│   │   │   │   └── hoan-thien-ho-so.service.ts
│   │   │   ├── types/
│   │   │   │   └── ho-so-dang-vien.types.ts
│   │   │   ├── validation/
│   │   │   │   └── ho-so-dang-vien.validation.ts
│   │   │   └── xoa/
│   │   │       ├── components/
│   │   │       │   └── XacNhanXoaHoSoDialog.tsx
│   │   │       └── hooks/
│   │   │           └── useXoaHoSoDangVien.ts
│   │   └── README.md
│   ├── hoc-tap-nghi-quyet/
│   │   ├── buoi-hoc/
│   │   │   ├── api/
│   │   │   │   └── buoi-hoc.api.ts
│   │   │   ├── components/
│   │   │   │   └── BieuMauBuoiHoc.tsx
│   │   │   ├── pages/
│   │   │   │   ├── ChiTietBuoiHocPage.tsx
│   │   │   │   └── DanhSachBuoiHocPage.tsx
│   │   │   └── services/
│   │   │       └── bieu-mau-buoi-hoc.ts
│   │   ├── diem-danh/
│   │   │   └── pages/
│   │   │       └── DiemDanhCongKhaiPage.tsx
│   │   ├── dot-hoc/
│   │   │   ├── api/
│   │   │   │   └── dot-hoc.api.ts
│   │   │   ├── components/
│   │   │   │   ├── BangBuoiHocTrongDot.tsx
│   │   │   │   ├── BangTaiLieuDotHoc.tsx
│   │   │   │   ├── BieuMauDotHoc.tsx
│   │   │   │   └── DuongDanDotHoc.tsx
│   │   │   ├── pages/
│   │   │   │   ├── ChiTietDotHocPage.tsx
│   │   │   │   └── DanhSachDotHocPage.tsx
│   │   │   ├── services/
│   │   │   │   └── dinh-dang-dot-hoc.ts
│   │   │   └── types/
│   │   │       └── dot-hoc.ts
│   │   └── thong-ke/
│   │       └── pages/
│   │           └── ThongKeDangPhatTrienPage.tsx
│   ├── nam-hoc/
│   │   ├── api/
│   │   │   └── nam-hoc.api.ts
│   │   └── pages/
│   │       └── NamHocPage.tsx
│   ├── nhat-ky-he-thong/
│   │   ├── api/
│   │   │   └── nhat-ky-he-thong.api.ts
│   │   ├── components/
│   │   ├── hooks/
│   │   │   └── useNhatKyHeThong.ts
│   │   ├── pages/
│   │   │   └── NhatKyHeThongPage.tsx
│   │   └── types/
│   │       └── nhat-ky-he-thong.ts
│   ├── phan-quyen/
│   │   ├── components/
│   │   │   └── TieuDePhanQuyen.tsx
│   │   ├── danh-muc-quyen/
│   │   │   ├── api/
│   │   │   │   └── danh-muc-quyen.api.ts
│   │   │   └── pages/
│   │   │       └── DanhMucQuyenPage.tsx
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── phan-cong/
│   │   │   ├── api/
│   │   │   │   └── phan-cong.api.ts
│   │   │   ├── components/
│   │   │   │   ├── BieuMauPhanCongSheet.tsx
│   │   │   │   ├── ChiTietPhanCongSheet.tsx
│   │   │   │   └── ThuHoiPhanCongDialog.tsx
│   │   │   ├── pages/
│   │   │   │   └── PhanCongTaiKhoanPage.tsx
│   │   │   ├── services/
│   │   │   │   ├── cay-don-vi.ts
│   │   │   │   └── dinh-dang-phan-cong.ts
│   │   │   └── types/
│   │   │       └── bieu-mau-phan-cong.types.ts
│   │   ├── services/
│   │   │   └── nhom-quyen.ts
│   │   ├── types/
│   │   │   └── phan-quyen.types.ts
│   │   └── vai-tro/
│   │       ├── api/
│   │       │   └── vai-tro.api.ts
│   │       └── pages/
│   │           ├── ChiTietVaiTroPage.tsx
│   │           └── DanhSachVaiTroPage.tsx
│   ├── phat-trien/
│   │   ├── components/
│   │   │   └── MucThuVienNgayGio.tsx
│   │   └── pages/
│   │       └── ThuVienThanhPhanPage.tsx
│   ├── tai-khoan/
│   │   ├── api/
│   │   │   └── tai-khoan.api.ts
│   │   ├── components/
│   │   ├── dat-lai-mat-khau/
│   │   │   └── components/
│   │   │       └── DatLaiMatKhauSheet.tsx
│   │   ├── hooks/
│   │   ├── index.ts
│   │   ├── nhap-du-lieu/
│   │   │   ├── api/
│   │   │   │   └── nhap-tai-khoan.api.ts
│   │   │   ├── components/
│   │   │   │   ├── BangDongNhapTaiKhoan.tsx
│   │   │   │   └── NhapTaiKhoanDialog.tsx
│   │   │   └── types/
│   │   │       └── nhap-tai-khoan.types.ts
│   │   ├── pages/
│   │   ├── quan-ly/
│   │   │   ├── components/
│   │   │   │   └── CacSheetTaiKhoan.tsx
│   │   │   ├── hooks/
│   │   │   │   └── useTimHoSoChuaLienKet.ts
│   │   │   ├── pages/
│   │   │   │   └── QuanLyTaiKhoanPage.tsx
│   │   │   └── services/
│   │   │       └── chuyen-doi-tai-khoan.ts
│   │   └── types/
│   │       └── tai-khoan.models.ts
│   ├── to-chuc/
│   │   ├── api/
│   │   │   └── to-chuc.api.ts
│   │   └── pages/
│   │       └── ToChucPage.tsx
│   └── xac-thuc/
│       ├── components/
│       │   └── DoiMatKhauDialog.tsx
│       └── pages/
│           ├── DangNhapPage.tsx
│           └── DoiMatKhauPage.tsx
├── layouts/
│   └── admin-layout/
│       ├── admin-header.api.ts
│       ├── AdminLayout.tsx
│       ├── AppSidebar.tsx
│       └── UserDropdown.tsx
├── main.tsx
└── shared/
    ├── components/
    │   ├── ConfirmDialog.tsx
    │   ├── data-transfer/
    │   │   ├── ExportFieldSelector.tsx
    │   │   ├── ImportStepProgress.tsx
    │   │   └── ImportSummaryCard.tsx
    │   ├── DataTable.tsx
    │   ├── date-time/
    │   │   ├── components/
    │   │   │   ├── PickerTrigger.tsx
    │   │   │   ├── RangeCalendar.tsx
    │   │   │   └── TimeSelector.tsx
    │   │   ├── DatePicker.tsx
    │   │   ├── DateRangePicker.tsx
    │   │   ├── DateTimePicker.tsx
    │   │   ├── DateTimeRangePicker.tsx
    │   │   ├── index.ts
    │   │   ├── lib/
    │   │   │   └── date-utils.ts
    │   │   ├── MonthPicker.tsx
    │   │   ├── types.ts
    │   │   └── YearPicker.tsx
    │   ├── EmptyState.tsx
    │   ├── LoadingState.tsx
    │   ├── NotFoundPage.tsx
    │   ├── OrganizationUnitPicker.tsx
    │   ├── PageContainer.tsx
    │   ├── PageHeader.tsx
    │   ├── ProfileAvatar.tsx
    │   ├── RichTextContent.tsx
    │   ├── RichTextEditor.tsx
    │   ├── RouteErrorPage.tsx
    │   ├── StandardSheet.tsx
    │   ├── StatisticCard.tsx
    │   ├── theme-provider.tsx
    │   └── ui/
    │       ├── accordion.tsx
    │       ├── alert-dialog.tsx
    │       ├── alert.tsx
    │       ├── aspect-ratio.tsx
    │       ├── attachment.tsx
    │       ├── avatar.tsx
    │       ├── badge.tsx
    │       ├── breadcrumb.tsx
    │       ├── bubble.tsx
    │       ├── button-group.tsx
    │       ├── button.tsx
    │       ├── calendar.tsx
    │       ├── card.tsx
    │       ├── carousel.tsx
    │       ├── chart.tsx
    │       ├── checkbox.tsx
    │       ├── collapsible.tsx
    │       ├── combobox.tsx
    │       ├── command.tsx
    │       ├── context-menu.tsx
    │       ├── dialog.tsx
    │       ├── direction.tsx
    │       ├── drawer.tsx
    │       ├── dropdown-menu.tsx
    │       ├── empty.tsx
    │       ├── field.tsx
    │       ├── hover-card.tsx
    │       ├── input-group.tsx
    │       ├── input-otp.tsx
    │       ├── input.tsx
    │       ├── item.tsx
    │       ├── kbd.tsx
    │       ├── label.tsx
    │       ├── marker.tsx
    │       ├── menubar.tsx
    │       ├── message-scroller.tsx
    │       ├── message.tsx
    │       ├── navigation-menu.tsx
    │       ├── pagination.tsx
    │       ├── popover.tsx
    │       ├── progress.tsx
    │       ├── radio-group.tsx
    │       ├── resizable.tsx
    │       ├── scroll-area.tsx
    │       ├── select.tsx
    │       ├── separator.tsx
    │       ├── sheet.tsx
    │       ├── sidebar.tsx
    │       ├── skeleton.tsx
    │       ├── slider.tsx
    │       ├── sonner.tsx
    │       ├── spinner.tsx
    │       ├── switch.tsx
    │       ├── table.tsx
    │       ├── tabs.tsx
    │       ├── textarea.tsx
    │       ├── toggle.tsx
    │       └── tooltip.tsx
    ├── hooks/
    │   └── use-mobile.ts
    └── lib/
        ├── rich-text.ts
        └── utils.ts
```

## backend/src

```text
backend/src/
├── app.config.ts
├── app.module.ts
├── common/
│   ├── config/
│   │   ├── config.module.ts
│   │   └── validate-config.ts
│   ├── errors/
│   │   └── http-exception.filter.ts
│   ├── logging/
│   │   └── request-logging.middleware.ts
│   └── private-storage/
│       ├── index.ts
│       ├── private-file-storage.service.ts
│       └── private-storage.module.ts
├── infrastructure/
│   └── database/
│       ├── database.module.ts
│       └── prisma.service.ts
├── main.ts
├── modules/
│   ├── cau-hinh-he-thong/
│   │   ├── danh-muc-nghiep-vu.controller.ts
│   │   ├── danh-muc-nghiep-vu.dto.ts
│   │   ├── danh-muc-nghiep-vu.module.ts
│   │   ├── danh-muc-nghiep-vu.service.ts
│   │   ├── index.ts
│   │   └── README.md
│   ├── data-transfer/
│   │   ├── data-transfer.module.ts
│   │   ├── data-transfer.service.ts
│   │   ├── index.ts
│   │   └── README.md
│   ├── health/
│   │   ├── health.controller.ts
│   │   ├── health.module.ts
│   │   └── README.md
│   ├── ho-so-dang-vien/
│   │   ├── cap-nhat-ho-so.dto.ts
│   │   ├── cap-nhat-ho-so.service.ts
│   │   ├── chuan-hoa-nhap-ho-so.ts
│   │   ├── chuan-hoa-yeu-cau-cap-nhat.ts
│   │   ├── cot-nhap-ho-so.ts
│   │   ├── ho-so-dang-vien.controller.ts
│   │   ├── ho-so-dang-vien.dto.ts
│   │   ├── ho-so-dang-vien.module.ts
│   │   ├── ho-so-dang-vien.service.ts
│   │   ├── lam-sach-van-ban-giau-dinh-dang.ts
│   │   ├── README.md
│   │   └── tai-lieu-ho-so.service.ts
│   ├── hoc-tap-nghi-quyet/
│   │   ├── diem-danh/
│   │   │   ├── bao-mat-diem-danh.service.ts
│   │   │   ├── chot-diem-danh.dto.ts
│   │   │   ├── chot-diem-danh.service.ts
│   │   │   ├── diem-danh-thu-cong.dto.ts
│   │   │   ├── diem-danh-thu-cong.service.ts
│   │   │   ├── diem-danh.controller.ts
│   │   │   ├── diem-danh.dto.ts
│   │   │   ├── gioi-han-tan-suat-diem-danh.middleware.ts
│   │   │   ├── truong-xuat-du-lieu-diem-danh.ts
│   │   │   ├── van-hanh-diem-danh.service.ts
│   │   │   ├── xuat-du-lieu-diem-danh.controller.ts
│   │   │   ├── xuat-du-lieu-diem-danh.dto.ts
│   │   │   ├── xuat-du-lieu-diem-danh.service.ts
│   │   │   ├── yeu-cau-diem-danh.dto.ts
│   │   │   └── yeu-cau-diem-danh.service.ts
│   │   ├── dot-hoc/
│   │   │   ├── dot-hoc.controller.ts
│   │   │   ├── dot-hoc.dto.ts
│   │   │   ├── dot-hoc.service.ts
│   │   │   └── lich-trinh-vong-doi-dot-hoc.ts
│   │   ├── hoc-tap-ca-nhan/
│   │   │   ├── hoc-tap-ca-nhan.controller.ts
│   │   │   ├── hoc-tap-ca-nhan.dto.ts
│   │   │   └── hoc-tap-ca-nhan.service.ts
│   │   ├── hoc-tap-nghi-quyet.module.ts
│   │   ├── README.md
│   │   ├── tai-lieu/
│   │   │   ├── bo-loc-tai-len-tai-lieu.filter.ts
│   │   │   ├── tai-lieu-hoc-tap.controller.ts
│   │   │   └── tai-lieu-hoc-tap.service.ts
│   │   └── thong-ke/
│   │       ├── thong-ke.controller.ts
│   │       ├── thong-ke.dto.ts
│   │       └── thong-ke.service.ts
│   ├── nam-hoc/
│   │   ├── nam-hoc.controller.ts
│   │   ├── nam-hoc.dto.ts
│   │   ├── nam-hoc.module.ts
│   │   ├── nam-hoc.service.ts
│   │   └── README.md
│   ├── nhat-ky-he-thong/
│   │   ├── nhat-ky-he-thong.controller.ts
│   │   ├── nhat-ky-he-thong.dto.ts
│   │   ├── nhat-ky-he-thong.module.ts
│   │   ├── nhat-ky-he-thong.service.ts
│   │   └── README.md
│   ├── phan-quyen/
│   │   ├── chinh-sach-quan-tri-he-thong.ts
│   │   ├── danh-muc-quyen.ts
│   │   ├── index.ts
│   │   ├── phan-quyen.guard.ts
│   │   ├── phan-quyen.module.ts
│   │   ├── phan-quyen.service.ts
│   │   ├── phan-quyen.types.ts
│   │   ├── quan-tri-phan-quyen.controller.ts
│   │   ├── quan-tri-phan-quyen.dto.ts
│   │   ├── quan-tri-phan-quyen.service.ts
│   │   ├── README.md
│   │   └── yeu-cau-quyen.decorator.ts
│   ├── tai-khoan/
│   │   ├── README.md
│   │   ├── tai-khoan.controller.ts
│   │   ├── tai-khoan.dto.ts
│   │   ├── tai-khoan.module.ts
│   │   └── tai-khoan.service.ts
│   ├── to-chuc/
│   │   ├── README.md
│   │   ├── to-chuc.controller.ts
│   │   ├── to-chuc.dto.ts
│   │   ├── to-chuc.module.ts
│   │   └── to-chuc.service.ts
│   └── xac-thuc/
│       ├── bam-mat-khau.ts
│       ├── index.ts
│       ├── README.md
│       ├── xac-thuc.controller.ts
│       ├── xac-thuc.dto.ts
│       ├── xac-thuc.guard.ts
│       ├── xac-thuc.module.ts
│       ├── xac-thuc.service.ts
│       └── xac-thuc.types.ts
└── scripts/
    ├── bootstrap-admin.ts
    ├── initialize-resolution-learning-catalogs.ts
    ├── initialize-root-organization.ts
    ├── manage-system-administrator.ts
    └── sync-permissions.ts
```
