# Nhập và xuất dữ liệu dùng chung

Module kỹ thuật tạo/đọc workbook và chuẩn hóa cell; không ghi bảng nghiệp vụ. `DataTransferModule` export `DataTransferService`.

Feature sở hữu dữ liệu phải giữ mapping, validation nghiệp vụ, giới hạn preview/TTL, Permission + Scope, kiểm tra lại trước khi ghi, tính nguyên tử và audit. Không đưa secret/mật khẩu thuần vào workbook hoặc log.
