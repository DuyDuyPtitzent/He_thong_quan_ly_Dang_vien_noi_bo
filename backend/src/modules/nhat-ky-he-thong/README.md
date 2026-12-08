# Nhật ký hệ thống

Tra cứu nhật ký kiểm toán append-only `NhatKyKiemToan` với Permission + Scope. Module này đọc/hiển thị log; từng nghiệp vụ vẫn chịu trách nhiệm ghi audit qua transaction của chính nó. Không sửa/xóa log hoặc bỏ qua chính sách retention.
