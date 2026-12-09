Quy chuẩn toàn dự án: [Semantic Status Colors V1.0](semantic-status-colors.md). Mọi Badge, Alert, Toast và màu trạng thái mới phải tuân thủ quy chuẩn này.

Tra [mục lục luật UI](ui-rules/README.md) để tìm quy tắc bố cục từng màn hình và quy trình mở rộng. Quy tắc chung về card thống kê nằm tại [UI-KPI-001–003](#quy-chuẩn-card-thống-kê-ui-kpi-001003).

## Quy chuẩn card thống kê: UI-KPI-001–003

- **UI-KPI-001 — Component và bề mặt:** dùng `StatisticCard` hiện có. Bề mặt `Card` dùng `bg-card`/`text-card-foreground`/border chung; không nhuộm toàn nền card theo trạng thái. Theme tập trung ở `frontend/src/app/styles/globals.css`.
- **UI-KPI-002 — Màu theo ý nghĩa:** dùng prop `tone` để đồng bộ màu số và nền nhạt của icon. Số tổng trung tính không truyền tone; thông tin đang hoạt động dùng `info`, cần xử lý dùng `warning`, kết quả tham gia/hoàn thành dùng `success`. Chỉ dùng các biến thể semantic hiện hữu, giữ màu badge trạng thái theo [quy chuẩn semantic](semantic-status-colors.md). Không sửa shared mặc định chỉ để đổi một trang.
- **UI-KPI-003 — Nguồn dữ liệu:** không gắn màu theo thứ tự card hoặc mã màu riêng. Mỗi màn hình công bố mapping chỉ số → tone trong luật của nó. Giữ phân biệt dữ liệu 0 thực tế, chưa có tỷ lệ và thiếu quyền/lỗi. Thay đổi màu không đổi công thức, Permission hay Scope.

# Design System: bộ chọn ngày và thời gian

## Nguyên tắc sử dụng

- Dùng các component export từ `frontend/src/shared/components/date-time/` cho mọi lựa chọn ngày, tháng, năm và khoảng thời gian khi API hiện tại đáp ứng được nghiệp vụ.
- Dùng semantic tokens và primitives hiện có; không thêm mã màu riêng cho module hay feature.
- `DatePicker.className` hiện áp vào wrapper `PickerTrigger`, không trực tiếp lên Button. Không đặt `bg-muted` trên wrapper để tránh lộ nền vuông quanh ô bo góc. Nếu form cần cao 40px, dùng `h-10 [&>button:first-child]:h-full` để wrapper/nút bằng nhau; không tự sửa shared cho một form.
- Giữ lịch, giờ/phút và thao tác xác nhận trong cùng Popover. Trên màn hình nhỏ, vùng chọn thời gian được xếp dưới lịch và có thể cuộn; trên màn hình rộng, thời gian đứng cạnh lịch.
- Khoảng ngày có dải màu liên tục. Hover chỉ xem trước trong lúc chọn đầu cuối; sau khi chọn ngày kết thúc, dải màu giữ nguyên cho đến khi bắt đầu lượt chọn mới.
- Thành phần dùng focus ring, nút native, trạng thái disabled và nhãn tiếng Việt. Có thể nhập ngày/tháng/năm trực tiếp tại các picker tương ứng.

## Kiểu giá trị

| Nhu cầu | Kiểu | Ví dụ | Hiển thị |
|---|---|---|---|
| Ngày | `DateOnly` | `2026-11-08` | `08/11/2026` |
| Tháng | `string` (`yyyy-MM`) | `2026-11` | `11/2026` |
| Năm | `number` | `2026` | `2026` |
| Ngày giờ cục bộ | `LocalDateTime` | `2026-11-08T14:30` | `08/11/2026 14:30` |
| Khoảng ngày | `DateRangeValue` | `{ from, to }` | `dd/MM/yyyy – dd/MM/yyyy` |
| Khoảng ngày giờ | `DateTimeRangeValue` | `{ from, to }` | `dd/MM/yyyy HH:mm – ...` |

Date-only không đại diện một thời điểm UTC. Không parse thành UTC rồi đổi về giờ địa phương. Validation nghiệp vụ, tính bắt buộc theo ngữ cảnh và lưu trữ thuộc feature sử dụng component.

## Chọn dữ liệu: UI-SELECT-001–009

Áp dụng quy chuẩn bắt buộc tại frontend/AGENTS.md cho toàn Frontend. Select searchable mở rộng hợp đồng Select hiện tại bằng Command/Popover, giữ value/onValueChange và ID single; tìm theo tên/mã không phân biệt dấu, có giới hạn chiều cao và empty state. OrganizationUnitPicker/MultiPicker giữ cây qua label/keywords và không chọn ngầm con. Combobox nền tảng tiếp tục dùng cho kết quả tìm kiếm từ server; caller chịu trách nhiệm loading/error và phân trang. Inventory chi tiết: design-system-select-inventory.tsv.
