# Xác thực

Sở hữu đăng nhập, phiên đăng nhập, đổi mật khẩu và băm mật khẩu. Đọc/cập nhật thông tin xác thực tài khoản theo luồng đăng nhập; không quản trị hồ sơ hoặc cấp quyền.

Public Nest providers: `XacThucGuard`, `XacThucService`, `BamMatKhauService`. Module nghiệp vụ kiểm tra phiên qua các hợp đồng này, không gọi controller. Giữ nguyên cookie, token, session, mật khẩu và trạng thái bắt buộc đổi mật khẩu.
