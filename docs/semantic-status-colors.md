# Semantic Status Colors V1.0

Áp dụng cho toàn bộ Frontend. Quyết định người dùng ngày 2026-12-09 giữ primary **#C62828**, hover/đỏ đậm **#A61B1B**, nền Light **#FFFFFF**. Các mã thương hiệu khác trong prompt tham chiếu không thay thế quyết định này. Brand khác với trạng thái nghiệp vụ.

## Palette và tương phản

Token `--<tone>` là màu chữ/icon; `--<tone>-container` là nền; `--<tone>-border` là viền (cùng sắc foreground). Tailwind xuất tương ứng `text-<tone>`, `bg-<tone>-container`, `border-<tone>-border` trong globals.css.

| Tone | Light foreground | Light background | Dark foreground | Dark background | Ý nghĩa |
| --- | --- | --- | --- | --- | --- |
| success | #287A50 | #E8F5ED | #8ED6AB | #163326 | Kết quả tích cực, đã xác nhận/hoàn tất |
| info | #28679C | #EAF2FA | #98C8EF | #192F43 | Đang hoạt động/xử lý, thông tin |
| warning | #946313 | #FFF3D9 | #F0CA7E | #3A2C14 | Chờ, sắp diễn ra, cần chú ý |
| danger | #B3333B | #FCEAEC | #F3A3AB | #401E25 | Lỗi, từ chối, nguy hiểm |
| neutral | #646D82 | #F0F1F3 | #C0C7D4 | #292F39 | Chưa bắt đầu/chưa có kết quả |
| inactive | #765574 | #F3ECF3 | #D7B3D3 | #352737 | Hủy, thu hồi, hết/ngừng hiệu lực |

Ngoại lệ AA: neutral tham chiếu #667085 trên #F0F1F3 chỉ đạt 4,40:1; dùng #646D82 tối hơn nhẹ để đạt ≥4,5:1. Năm nhóm Light còn lại đạt 4,69–5,45:1; Dark đạt 7,44–8,68:1. Test `semantic-status-colors.test.tsx` đọc trực tiếp CSS để khóa 12 cặp chữ/nền này. Không coi disabled là inactive nghiệp vụ; selected/hover/focus vẫn dùng brand. Màu luôn đi cùng nhãn/icon, không là tín hiệu duy nhất.

## Kiểm kê và mapping

Nguồn: enum Prisma; DTO tổ chức/tài khoản/hồ sơ/năm học; trạng thái dẫn xuất trong service học tập; types và các mapping/hàm hiển thị Frontend. Không đổi Backend, schema, dữ liệu, enum hoặc API. Bảng dưới gom các giá trị tương đương; khác module vẫn sở hữu mapping riêng.

| Module/nguồn | Giá trị thực tế | Nhãn/ý nghĩa | Màu trước | Tone |
| --- | --- | --- | --- | --- |
| Đợt học / Prisma | NHAP | Bản nháp | muted | neutral |
| Đợt học / Prisma | SAP_DIEN_RA | Sắp diễn ra | warning/secondary | warning |
| Đợt, buổi / Prisma | DANG_DIEN_RA | Đang diễn ra | primary/success | info |
| Đợt, buổi / Prisma | DA_KET_THUC | Đã kết thúc | muted/secondary/success | success |
| Đợt, buổi / Prisma | DA_HUY | Đã hủy | destructive | inactive |
| Buổi / Prisma | DA_LEN_LICH | Sắp diễn ra | secondary/outline | warning |
| Danh sách tham gia / Prisma | TRONG_DANH_SACH | Trong danh sách | outline | info |
| Danh sách tham gia / Prisma | DA_LOAI | Đã loại | outline | inactive |
| Điểm danh / Prisma | CO_MAT | Có mặt | chữ thường | success |
| Điểm danh / Prisma | VANG_CO_PHEP | Vắng có phép | chữ thường | warning |
| Điểm danh / Prisma | VANG_KHONG_PHEP | Vắng không phép | chữ thường | danger |
| Điểm danh / null dẫn xuất | CHUA_DIEM_DANH | Chưa điểm danh | chữ thường | neutral |
| Yêu cầu điểm danh / Prisma | CHO_XAC_MINH, CHO_PHE_DUYET | Chờ xác minh/phê duyệt | chưa có Badge chuyên biệt | warning |
| Yêu cầu điểm danh / Prisma | DA_DUYET, TU_CHOI | Đã duyệt / từ chối | chưa có Badge chuyên biệt | success / danger |
| Cửa sổ / van-hanh-diem-danh.service | CHUA_MO, DA_DONG | Chưa mở / đã đóng | chữ thường | neutral |
| Cửa sổ / service | DANG_MO | Đang mở | chữ thường | info |
| Cửa sổ / service | HET_HAN_THEO_LICH | Hết thời gian mở | chữ thường | inactive |
| Roster / dot-hoc.service | CHUA_XAC_NHAN | Chưa xác nhận | chữ thường | neutral |
| Roster / service | DA_XAC_NHAN | Đã xác nhận danh sách | chữ thường | success |
| Roster / service | DA_THAY_DOI_SAU_XAC_NHAN | Cần xác nhận lại | chữ thường | warning |
| Chốt điểm danh / có snapshot | Có bản chốt hiện hành | Đã chốt kết quả, khác đóng cửa sổ | JSON hiện hành | success |
| Tổ chức / DTO | DANG_HOAT_DONG | Đang hoạt động | success | info |
| Tổ chức / DTO | TAM_NGUNG, NGUNG_HOAT_DONG | Tạm ngừng / ngừng hoạt động | outline/destructive | inactive |
| Tài khoản / DTO | DANG_HOAT_DONG | Đang hoạt động | success | info |
| Tài khoản / DTO | TAM_KHOA, NGUNG_HOAT_DONG | Tạm khóa / ngừng hoạt động | outline/destructive | inactive |
| Tài khoản / boolean | canDoiMatKhau | Đang yêu cầu đổi mật khẩu / không yêu cầu | outline/secondary | warning / neutral |
| Tài khoản / số phân công | soPhanCongHieuLuc > 0 / = 0 | Đã phân quyền / chưa phân quyền | success/outline | success / neutral |
| Role / trạng thái | DANG_HOAT_DONG / ngừng | Đang hoạt động / ngừng | success/outline | info / inactive |
| Assignment / ngày và thuHoiLuc | Chưa đến ngày bắt đầu | Chưa đến hạn | outline | warning |
| Assignment / ngày và trạng thái Role | Còn hiệu lực | Đang có hiệu lực | success | info |
| Assignment / ngày và thu hồi | Hết hạn, thu hồi, Role ngừng | Không còn hiệu lực | outline | inactive |
| Năm học / trạng thái thời gian | SAP_DIEN_RA, DANG_DIEN_RA, DA_KET_THUC | Sắp diễn ra / đang diễn ra / đã kết thúc | warning/success/outline | warning / info / success |
| Năm học / quản lý | DANG_HOAT_DONG, NGUNG_HOAT_DONG | Đang hoạt động / ngừng | outline | info / inactive |
| Hồ sơ Đảng viên / DTO | DU_BI | Dự bị, chờ chính thức | secondary | warning |
| Hồ sơ Đảng viên / DTO | CHINH_THUC | Chính thức, đã xác nhận | primary/success | success |
| Hồ sơ Đảng viên / DTO | DA_RA_KHOI_DANG, TU_TRAN | Đã ra khỏi Đảng / đã từ trần | destructive/outline | inactive |
| Đào tạo Đảng / DTO | CHUA_HOC, DANG_HOC, DA_HOAN_THANH | Chưa học / đang học / hoàn thành | secondary/default | neutral / info / success |
| Phân công chức vụ / dẫn xuất | SAP_HIEU_LUC, DANG_HIEU_LUC, hết hiệu lực | Sắp / đang / hết hiệu lực | secondary/default | warning / info / inactive |
| Đợt cập nhật / stateOf | BAN_NHAP, CHUA_BAT_DAU, DANG_MO, DA_KET_THUC | Nháp / sắp / đang mở / kết thúc | secondary/outline/default | neutral / warning / info / success |
| Đợt cập nhật / Prisma | DA_KICH_HOAT, KET_THUC_SOM | Từ quản lý và ngày dẫn xuất stateOf; không tự tạo thêm trạng thái | theo stateOf cũ | theo stateOf |
| Yêu cầu cập nhật / DTO | CHO_DUYET, DA_DUYET, DA_TU_CHOI, DA_HUY | Chờ / duyệt / từ chối / hủy | outline/default/destructive/secondary | warning / success / danger / inactive |
| Trường đề nghị / boolean | pending / chưa gửi | Chờ duyệt / chưa gửi | outline/secondary | warning / neutral |
| Danh mục Permission / field | DA_CO_API, CHUA_CO_API | Đã có chức năng / chưa có | secondary/outline | success / neutral |
| Import / boolean | hopLe | Hợp lệ / có lỗi | success/destructive | success / danger |
| Import / tồn tại | Đã tồn tại | Cần chú ý trùng dữ liệu | stat-exists | warning |
| Audit / field | THANH_CONG, THAT_BAI | Thành công / thất bại | primary/secondary/destructive | success / danger |
| Công khai / đã gửi | sent | Tiếp nhận yêu cầu, chưa phải duyệt điểm danh | success/10 | info |

Thống kê học tập có `CHUA_CO_DU_LIEU`/`CO_DU_LIEU` từ thong-ke.service.state: đây là tình trạng có dữ liệu, không phải có mặt hay đã chốt; neutral/info nếu cần hiển thị, hiện API field chưa được trình bày bằng Badge.

Các enum `DANG_SU_DUNG`/`DA_XOA` của tệp học tập và tệp hồ sơ chỉ điều khiển lọc metadata/xóa mềm hiện tại; không tự thêm Badge để hiển thị tệp đã xóa. Các nhóm `LoaiDonVi`, `LoaiPhamVi`, loại địa chỉ, nhiệm vụ, hành động audit không phải trạng thái; giữ metadata trung tính. `TAM_KHOA_HOAC_NGUNG_HOAT_DONG` chỉ là bộ lọc tổng hợp, không là trạng thái mới.

## Shared components và sử dụng

- `Badge`: dùng variant success/info/warning/danger/neutral/inactive. `destructive` là alias tương thích của danger; default/secondary/outline/link/ghost dành cho metadata hoặc brand, không dùng thay trạng thái nghiệp vụ.
- `Alert`: default là neutral; sáu variant cùng palette, `destructive` tương thích danger. Mô tả kế thừa đúng foreground trạng thái. Hướng dẫn thông tin dùng info; lỗi dùng danger; không dùng danger cho mọi chú ý.
- `StatisticCard`: prop `tone` tùy chọn chỉ đổi màu icon và giá trị; default giữ nguyên. KPI tổng hợp/taxonomy không tự suy thành trạng thái. `ImportSummaryCard` success/destructive/warning/exists dùng semantic; independent/linked/total là phân loại dữ liệu, giữ token thống kê.
- `Progress`: nền info-container, thanh info biểu thị tiến trình; không đồng nghĩa xác nhận nghiệp vụ đã hoàn thành/chốt.
- Dialog xác nhận thường giữ primary; thao tác xóa/hủy nguy hiểm dùng Button destructive / ConfirmDialog destructive (truyền variant vào AlertDialogAction, không ghép class lên variant default vì Radix Slot có thể giữ cả primary và destructive). `danger-foreground` bảo đảm nút đặc dễ đọc cả Dark. Disabled là trạng thái tương tác, không phải nghiệp vụ inactive.
- Sonner dùng nền trắng tập trung `--toast-background` tại globals.css (quyết định 10/12/2026); không nhuộm nền theo trạng thái. Sonner dùng chung không có viền (border: 0), không dùng viền màu theo trạng thái. Chữ/icon success/error/warning/info/loading giữ palette chung; error ánh xạ danger, loading ánh xạ info. Không thay thời điểm gọi toast: kết quả API vẫn là căn cứ của thông báo.
- Mapping enum thuộc feature, không đưa enum nghiệp vụ vào primitive UI. Không suy màu từ chuỗi nhãn đã dịch, không thêm hex trong feature. Nhãn và mã fallback hiện hành được giữ.

## Ngoại lệ và giới hạn xác minh

- Dashboard hiện là fixture tĩnh, không có enum Backend; thêm `tone` trình bày trên từng fixture hiện hữu, giữ nguyên nhãn/dữ liệu. Thư viện component là ví dụ cục bộ, không thay luồng nghiệp vụ thật.
- Các vùng JSON snapshot/lịch sử kỹ thuật của buổi học giữ cấu trúc hiện hành theo yêu cầu không thiết kế lại; quy chuẩn chỉ định semantic cho các giá trị bên trong nhưng không biến raw JSON thành giao diện mới.
- `thongTinSinhVien.trangThaiHocTap` là chuỗi tự do (DTO chỉ IsString/MaxLength), chưa có danh mục/enum được xác nhận: giữ nội dung trung tính, không tự phân loại màu từ văn bản.
- Trạng thái chưa biết hiển thị fallback neutral khi có mapping; không đoán nghiệp vụ từ nhãn. Những mã API ngoài danh sách cần bổ sung mapping tại feature trước khi phát triển UI mới.
- Browser không có dữ liệu buổi học để mở chi tiết/điểm danh/phê duyệt thật; các nhánh đó được kiểm source/types và test hiện có, không tuyên bố đã nghiệm thu trực quan các trạng thái chưa xuất hiện.

## Kiểm tra lâu dài

Chạy `npm run typecheck`, `npm run lint`, `npm run build`, tests liên quan và `git diff --check`. Test semantic khóa AA, brand độc lập, mapping phê duyệt và khả năng đọc nhãn/AlertDescription. Kiểm Browser Light/Dark cùng viewport, trạng thái thực ở DataTable/Sheet/Dialog, toasts, keyboard focus và responsive. Không lấy ảnh thư viện component làm bằng chứng nghiệp vụ thật.

## File thay đổi của nhiệm vụ

Danh sách này chỉ mô tả nhiệm vụ semantic colors; working tree có nhiều thay đổi kiến trúc từ trước, không tính chúng vào nhiệm vụ.

```text
frontend/src/app/styles/globals.css
frontend/src/shared/components/ui/badge.tsx
frontend/src/shared/components/ui/alert.tsx
frontend/src/shared/components/ui/button.tsx
frontend/src/shared/components/ui/progress.tsx
frontend/src/shared/components/ConfirmDialog.tsx
frontend/src/shared/components/StatisticCard.tsx
frontend/src/shared/components/data-transfer/ImportSummaryCard.tsx
frontend/src/features/bang-dieu-khien/pages/BangDieuKhienPage.tsx
frontend/src/features/ho-so-dang-vien/quan-ly-ho-so/danh-sach/pages/DanhSachHoSoDangVienPage.tsx
frontend/src/features/ho-so-dang-vien/quan-ly-ho-so/chi-tiet/pages/ChiTietHoSoDangVienPage.tsx
frontend/src/features/ho-so-dang-vien/quan-ly-ho-so/chi-tiet/components/CacMucBoSungHoSo.tsx
frontend/src/features/ho-so-dang-vien/quan-ly-ho-so/chi-tiet/components/CacMucChiTietHoSo.tsx
frontend/src/features/ho-so-dang-vien/quan-ly-ho-so/xoa/components/XacNhanXoaHoSoDialog.tsx
frontend/src/features/ho-so-dang-vien/quan-ly-ho-so/nhap-xuat/components/NhapDuLieuDialog.tsx
frontend/src/features/ho-so-dang-vien/ho-so-ca-nhan/pages/HoSoCaNhanPage.tsx
frontend/src/features/ho-so-dang-vien/ho-so-ca-nhan/pages/DeNghiCapNhatHoSoCaNhanPage.tsx
frontend/src/features/ho-so-dang-vien/cap-nhat-ho-so/services/hien-thi-cap-nhat-ho-so.ts
frontend/src/features/phan-quyen/vai-tro/pages/DanhSachVaiTroPage.tsx
frontend/src/features/phan-quyen/vai-tro/pages/ChiTietVaiTroPage.tsx
frontend/src/features/phan-quyen/danh-muc-quyen/pages/DanhMucQuyenPage.tsx
frontend/src/features/phan-quyen/phan-cong/components/ChiTietPhanCongSheet.tsx
frontend/src/features/phan-quyen/phan-cong/pages/PhanCongTaiKhoanPage.tsx
frontend/src/features/hoc-tap-nghi-quyet/buoi-hoc/pages/DanhSachBuoiHocPage.tsx
frontend/src/features/hoc-tap-nghi-quyet/buoi-hoc/pages/ChiTietBuoiHocPage.tsx
frontend/src/features/hoc-tap-nghi-quyet/dot-hoc/components/BangBuoiHocTrongDot.tsx
frontend/src/features/hoc-tap-nghi-quyet/dot-hoc/pages/DanhSachDotHocPage.tsx
frontend/src/features/hoc-tap-nghi-quyet/dot-hoc/pages/ChiTietDotHocPage.tsx
frontend/src/features/hoc-tap-nghi-quyet/diem-danh/pages/DiemDanhCongKhaiPage.tsx
frontend/src/features/hoc-tap-nghi-quyet/thong-ke/pages/ThongKeDangPhatTrienPage.tsx
frontend/src/features/tai-khoan/quan-ly/components/CacSheetTaiKhoan.tsx
frontend/src/features/tai-khoan/nhap-du-lieu/components/NhapTaiKhoanDialog.tsx
frontend/src/features/tai-khoan/nhap-du-lieu/components/BangDongNhapTaiKhoan.tsx
frontend/src/features/nam-hoc/pages/NamHocPage.tsx
frontend/src/features/nhat-ky-he-thong/pages/NhatKyHeThongPage.tsx
frontend/src/features/phat-trien/pages/ThuVienThanhPhanPage.tsx
frontend/src/features/xac-thuc/pages/DangNhapPage.tsx
frontend/src/features/xac-thuc/pages/DoiMatKhauPage.tsx
frontend/src/features/xac-thuc/components/DoiMatKhauDialog.tsx
frontend/tests/semantic-status-colors.test.tsx
frontend/tests/my-member-profile.test.tsx
frontend/tests/resolution-learning-campaigns.test.tsx
docs/semantic-status-colors.md
docs/design-system.md
docs/SESSION_HANDOFF.md
```

## Thiết kế Badge trạng thái — cập nhật 2026-12-09

Chỉ Badge trạng thái (sáu variant semantic và alias destructive) dùng lớp status-badge: không border/ring trang trí, rounded-sm với token component --badge-radius = 4px, font-semibold 600; padding vẫn px-2 py-0.5. Focus bàn phím của Badge tương tác dùng outline có mục đích truy cập, không phải ring trang trí. Không đổi radius toàn cục (rounded-sm hiện ánh xạ 6px ở theme; token radius riêng chỉ bảo đảm Badge đúng 4px).

| Tone | Foreground Badge Light | Foreground Badge Dark | Background |
| --- | --- | --- | --- |
| success | #17633A | #A4E4BC | giữ success-container |
| info | #1B527F | #ACD5F5 | giữ info-container |
| warning | #80520A | #F5D691 | giữ warning-container |
| danger | #9C202A | #FFB6BE | giữ danger-container |
| neutral | #404B5A | #D1D7E0 | giữ neutral-container |
| inactive | #603E60 | #E5C3E2 | giữ inactive-container |

Màu foreground trên dùng --badge-<tone>/text-badge-<tone>, không thay foreground của Alert, Toast, Button, KPI hoặc thương hiệu. Metadata/default/secondary/outline/ghost/link giữ thiết kế cũ, bao gồm Chip chọn người và Filter Tag. Không đổi mapping/nhãn nghiệp vụ. Ba mapping cũ ở danh sách/chi tiết đợt học và danh sách hồ sơ đã chuyển từ class màu sang chọn semantic variant để dùng cùng Badge; bỏ override rounded-none của Badge kết quả buổi, giữ p-0/text-sm vốn có ở ô đó nhằm bảo toàn typography và spacing bảng.

Kiểm thử AA có thêm 12 trường hợp đọc foreground Badge/background ở Light/Dark; hồi quy sáu variant kiểm font-semibold, rounded-sm, không class border/font-medium/rounded-full. Browser đo sáu variant: border 0px, radius 4px, weight 600, box-shadow none. Các Badge metadata không áp dụng status-badge.
