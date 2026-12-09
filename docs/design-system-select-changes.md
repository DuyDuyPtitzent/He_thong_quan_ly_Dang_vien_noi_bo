# Chuẩn hóa bộ chọn dữ liệu

Quy tắc bắt buộc UI-SELECT-001–009 tại frontend/AGENTS.md. Inventory tại design-system-select-inventory.tsv.

Shared: select.tsx mở rộng searchable/loading/onLoadMore dùng Command+Popover hiện có; command.tsx tìm không dấu mặc định; OrganizationUnitPicker.tsx tóm tắt trên 3 lựa chọn. Giữ API value/onValueChange và ID single, hidden name nếu có. Combobox tìm server dùng filter=null để không lọc UUID thay tên.

Các trường trạng thái, giới tính, chế độ nhập và số dòng ngắn giữ Select. Dữ liệu vai trò, tổ chức, năm học, đợt học, sự kiện, đào tạo, danh mục động dùng searchable. Phạm vi đợt học chuyển sang MultiPicker chung. Dữ liệu trùng tên có ID phân biệt trong dropdown.

Năm học/đợt học có tải thêm theo trang, không tự tải toàn bộ; tìm hiện tại trên lựa chọn đã tải và nút tải thêm công khai. Tìm Backend trên những nguồn này chưa được nối; các bộ chọn người dùng/hồ sơ tiếp tục dùng endpoint tìm server hiện có. Không thêm endpoint, không sửa schema, quyền hoặc contract single/multi.

## File feature có Select searchable

- frontend\src\features\ho-so-dang-vien\cap-nhat-ho-so\components\DanhSachChoDuyet.tsx
- frontend\src\features\ho-so-dang-vien\quan-ly-ho-so\chi-tiet\components\CacMucBoSungHoSo.tsx
- frontend\src\features\hoc-tap-nghi-quyet\buoi-hoc\components\BieuMauBuoiHoc.tsx
- frontend\src\features\hoc-tap-nghi-quyet\buoi-hoc\pages\ChiTietBuoiHocPage.tsx
- frontend\src\features\hoc-tap-nghi-quyet\buoi-hoc\pages\DanhSachBuoiHocPage.tsx
- frontend\src\features\hoc-tap-nghi-quyet\diem-danh\pages\DiemDanhCongKhaiPage.tsx
- frontend\src\features\hoc-tap-nghi-quyet\dot-hoc\components\BieuMauDotHoc.tsx
- frontend\src\features\hoc-tap-nghi-quyet\dot-hoc\pages\DanhSachDotHocPage.tsx
- frontend\src\features\nhat-ky-he-thong\pages\NhatKyHeThongPage.tsx
- frontend\src\features\phan-quyen\phan-cong\components\BieuMauPhanCongSheet.tsx
- frontend\src\features\phan-quyen\phan-cong\pages\PhanCongTaiKhoanPage.tsx
- frontend\src\features\phat-trien\pages\ThuVienThanhPhanPage.tsx
- frontend\src\features\tai-khoan\quan-ly\pages\QuanLyTaiKhoanPage.tsx
