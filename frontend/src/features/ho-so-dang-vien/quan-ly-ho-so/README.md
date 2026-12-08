# Quản trị hồ sơ

Sở hữu tra cứu, chi tiết, biểu mẫu, xóa, tài liệu và nhập/xuất hồ sơ. `api/` gọi endpoint hiện hành; `services/` giữ ánh xạ/validation thuần; `components/` giữ biểu mẫu và composition nghiệp vụ. Page điều phối query, Permission và giao diện.

Không dùng Scope ở UI làm kiểm soát dữ liệu duy nhất. API Backend kiểm tra Permission + Scope; dữ liệu xuất chỉ gồm trường được cấu hình cho phép.
