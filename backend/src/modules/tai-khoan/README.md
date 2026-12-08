# Tài khoản

Quản lý vòng đời tài khoản, liên kết hồ sơ, truy vấn, nhập dữ liệu và audit liên quan. Module sở hữu các thao tác ghi `TaiKhoanNguoiDung`; không tự cấp Role, Permission hoặc Assignment.

`TaiKhoanModule` dùng auth, authorization và data-transfer, không export provider hiện tại. API/DTO và Permission được kiểm soát tại controller/service. Luồng Excel giao workbook cho data-transfer nhưng mapping và validation tài khoản thuộc module này.

Giữ nguyên dữ liệu xác thực, trạng thái khóa, transaction, audit và Permission + Scope khi tái cấu trúc. Xem [`module-boundaries.md`](../../../../docs/architecture/module-boundaries.md).
