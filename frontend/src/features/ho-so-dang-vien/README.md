# Miền hồ sơ đảng viên

Feature gồm quản trị hồ sơ (`management/`), luồng hồ sơ cá nhân (`personal-profile/`) và quản lý đợt/yêu cầu cập nhật (`profile-updates/`). Router tiếp tục lắp trang ở `app`; URL hiện hành không phụ thuộc cấu trúc này.

`index.ts` là public API cho tính năng khác dùng hợp đồng hồ sơ. Giữ các chi tiết chỉ dùng nội bộ trong nhánh sở hữu; không tạo barrel ở mọi thư mục. Các luồng cập nhật cá nhân và phê duyệt dùng cùng API/backend hiện hữu, không nhân bản hợp đồng hồ sơ.

Xem [`docs/architecture/module-boundaries.md`](../../../../docs/architecture/module-boundaries.md) về dependency, Permission và quyền sở hữu dữ liệu.
