# Trang đăng nhập — nhận diện

## UI-LOGIN-001 — Ảnh cờ phía trên tiêu đề

Trên `/dang-nhap`, dùng ảnh có sẵn `frontend/public/Co_Dang_To_Quoc.png` ngay trước tiêu đề “Hệ thống Quản lý Công tác Đảng Nội bộ”, trong cùng khối thương hiệu. Căn giữa ảnh theo khối tiêu đề, không theo toàn màn hình hoặc form đăng nhập. Giữ tỷ lệ ảnh, chiều rộng bằng 60% khối và tối đa `max-w-72` (288px), co theo khung mobile; có alt tiếng Việt và khai báo kích thước để giữ chỗ khi tải. Kích thước này thay thế các mức 448px/384px/320px trước đó theo yêu cầu thu nhỏ thêm.

Không thay thế trống đồng ở góc trên trái, không di chuyển form, không đổi màu hoặc chức năng đăng nhập. File thực thi: `frontend/src/features/xac-thuc/pages/DangNhapPage.tsx`. Kiểm tra ảnh tải thành công, nằm trên tiêu đề và không tràn ở desktop/mobile bằng Playwright.

## UI-LOGIN-002 — Đăng nhập SSO dự kiến

Nút outline “Đăng nhập bằng SSO” nằm dưới nút đăng nhập tài khoản, dùng Button chung, type=button. Hiện chưa có adapter/endpoint/cấu hình SSO: nút bấm hiện Sonner info “Đăng nhập SSO sắp được triển khai.”, không đặt mô tả bên ngoài nút; chỉ disabled trong lúc đang gửi đăng nhập. Không tạo endpoint giả, URL nhà cung cấp, request hoặc thông báo đăng nhập thành công. Khi tích hợp thật phải dùng cấu hình xác thực tập trung và cập nhật luật này cùng code, không gắn URL trong trang.

## UI-LOGIN-003 — Icon trong input

Icon đầu ô tài khoản/mật khẩu dùng text-primary theo theme, không dùng outline-variant nhạt hoặc opacity. Nút hiện/ẩn mật khẩu dùng text-foreground, hover text-primary, giữ aria-label và aria-pressed. Không đổi validation, submit hoặc cơ chế đăng nhập khi chỉnh độ tương phản.