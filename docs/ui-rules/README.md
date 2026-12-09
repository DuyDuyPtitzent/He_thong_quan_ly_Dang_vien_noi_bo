# Mục lục luật giao diện

Đây là điểm tra cứu luật UI hiện hành cho AI và người bảo trì. Chỉ đọc luật liên quan đến màn hình đang sửa. Không dùng ảnh chụp hoặc lịch sử bàn giao để suy ra luật mới.

## Luật nằm ở đâu?

| Phạm vi | Nguồn chuẩn cần sửa | Mã/định tuyến |
|---|---|---|
| Kiến trúc, phân tầng, quy trình repository | [AGENTS.md](../../AGENTS.md), [architecture.md](../architecture.md) | Architecture V1.0 |
| Ranh giới Frontend, chọn Select/Combobox | [frontend/AGENTS.md](../../frontend/AGENTS.md) | UI-SELECT-001–009 |
| Component, token, ngày giờ, card thống kê | [design-system.md](../design-system.md) | UI-KPI-001–003 và hướng dẫn date-time |
| Màu trạng thái, Badge, Alert | [semantic-status-colors.md](../semantic-status-colors.md) | Semantic Status Colors V1.0 |
| Quản lý buổi học: KPI, bộ lọc/bảng và panel | [quan-ly-buoi-hoc.md](quan-ly-buoi-hoc.md) | UI-LEARNING-001–006 |
| Trang đăng nhập: ảnh cờ, SSO, icon input | [dang-nhap.md](dang-nhap.md) | UI-LOGIN-001–003 |
| Bằng chứng chạy test, giới hạn môi trường và lịch sử | [SESSION_HANDOFF.md](../SESSION_HANDOFF.md) | Không phải nguồn luật hiện hành |

## Cách sửa và mở rộng

1. Xác định phạm vi: token/component chung sửa ở design system/shared; bố cục đặc thù sửa trong luật màn hình và feature tương ứng. Không thay theme hoặc shared cho yêu cầu chỉ thuộc một trang.
2. Mỗi luật có mã ổn định để tìm bằng `rg 'UI-LEARNING-001'` hoặc `rg 'UI-KPI-002'`. Không đổi ý nghĩa một mã cũ để dùng cho chuyện khác.
3. Mỗi màn hình mới cần luật riêng chỉ khi có quyết định đặc thù được chốt; dùng tên file nghiệp vụ, thêm vào bảng trên. Ghi rõ phạm vi, thứ tự bố cục, mapping màu, file triển khai, shared component và cách nghiệm thu. Không sao chép toàn bộ design system vào file màn hình.
4. Khi người dùng duyệt thay đổi, cập nhật trực tiếp nguồn luật đang sở hữu quyết định, code và kiểm thử trong cùng thay đổi. Nêu rõ quyết định nào bị thay thế; không để hai luật hiện hành mâu thuẫn. Ngoại lệ chỉ áp dụng trong phạm vi màn hình ghi rõ, các quy tắc Permission/Scope/kiến trúc vẫn giữ nguyên.
5. Kiểm tra UI bằng Playwright ở desktop/mobile, Light/Dark và dữ liệu thật. Ghi phần bị API/đăng nhập/quyền chặn; không dùng dữ liệu giả để tuyên bố đã kiểm trực quan. Ghi kết quả vào handoff, không biến handoff thành bản sao luật.
