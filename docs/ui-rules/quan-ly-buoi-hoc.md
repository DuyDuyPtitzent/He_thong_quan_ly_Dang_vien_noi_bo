# Quản lý buổi học — luật UI hiện hành

Phạm vi: `/hoc-tap-nghi-quyet/buoi`, tab **Buổi học & điểm danh**. Cập nhật theo quyết định chủ dự án ngày 10/12/2026: KPI trải hết chiều ngang, Tổng quan ngang bộ lọc. Thay thế bố cục panel bắt đầu ngang Tabs của lượt trước; không áp dụng bố cục này cho tất cả trang khác.

## UI-LEARNING-001 — Phân vùng theo chiều rộng

- Breadcrumb/PageHeader và Tabs dùng toàn chiều rộng vùng `PageContainer` hiện hữu. Không bọc PageContainer lần hai.
- Năm `StatisticCard` nằm trên vùng hai cột, trải hết chiều ngang nội dung. Desktop từ `xl`: 5 cột; từ `sm`: 2 cột; mobile: 1 cột, `gap-3` và cùng chiều cao trong mỗi hàng.
- Dưới KPI mới chia vùng nội dung: trái là Card bộ lọc + DataTable + Pagination; phải là Tổng quan điểm danh, Yêu cầu phê duyệt mới, Thông tin buổi đang chọn. Mép trên Tổng quan phải ngang mép trên Card bộ lọc, không ngang Tabs hoặc KPI.
- Vùng nội dung `gap-5`, cột trái `minmax(0,1fr)`, panel phải `22rem` tại `xl`, `24rem` tại `2xl`. Dưới `xl`, panel xuống dưới Card danh sách. Bảng cuộn ngang bên trong, không làm rộng trang. Không ép hai vùng cùng chiều cao hoặc dùng khoảng trống giả để căn hàng.

## UI-LEARNING-002 — Màu và bề mặt card

Tái sử dụng [UI-KPI-001–003](../design-system.md#quy-chuẩn-card-thống-kê-ui-kpi-001003), cùng cơ chế `StatisticCard.tone` với trang Quản lý đợt học:

| Chỉ số | Tone |
|---|---|
| Tổng số buổi | Mặc định (số trung tính, icon primary) |
| Đang mở điểm danh | `info` |
| Chờ phê duyệt | `warning` |
| Tỷ lệ tham gia | `success` |
| Tổng lượt tham dự | `success` |

Card giữ bề mặt theme chung, màu số/icon dùng semantic tokens; không thêm hex, theme riêng, hoặc làm toàn bộ card màu đỏ. Light nền trắng theo theme hiện hành, Dark dùng token Dark tương ứng.

## UI-LEARNING-003 — Dữ liệu và tương tác

Giữ API/công thức KPI, lọc, phân trang, trạng thái chọn buổi, query key theo Assignment và Permission/Scope. Không dùng màu hoặc tiêu đề vai trò để suy quyền. Thay bố cục không đổi hành vi các tab còn lại. Không tự chọn buổi đầu tiên.

## UI-LEARNING-004 — Bảng và thông tin đã chuyển

Bảng có 8 cột: STT, Tên buổi học nghị quyết, Hình thức điểm danh, Trạng thái, Dự kiến, Đã điểm danh, Chờ duyệt, Thao tác. Không đưa lại Phạm vi/Chi bộ và Thời gian vào bảng; hai mục này hiển thị ở panel thông tin của buổi được chọn. Không bỏ bộ lọc đơn vị/khoảng thời gian vì đã bỏ cột.

## UI-LEARNING-005 — Ba panel

- Tổng quan: donut cạnh chú giải, tỷ lệ ở giữa, tổng lượt điểm danh dưới chú giải. Không có dữ liệu để tính tỷ lệ thì `—`, không giả tỷ lệ 0%.
- Yêu cầu: icon, tên/ngày/đơn vị, Badge semantic, Xem tất cả dùng dialog/phân trang API hiện hữu; có loading/error/empty theo quyền.
- Thông tin: tên buổi nền primary nhạt; dòng icon/nhãn/giá trị cho Phạm vi, Thời gian, QR, hạn điểm danh, phê duyệt, đợt, phụ trách và trạng thái. QR/chốt dùng luồng sẵn có, kiểm quyền và vòng đời, không tự tạo QR hay tự chốt khi chỉ chọn dòng.

## UI-LEARNING-006 — Nguồn triển khai và nghiệm thu

| Trách nhiệm | File |
|---|---|
| Bố cục, mapping tone, bảng/lọc/KPI | `frontend/src/features/hoc-tap-nghi-quyet/buoi-hoc/pages/DanhSachBuoiHocPage.tsx` |
| Ba panel | `frontend/src/features/hoc-tap-nghi-quyet/buoi-hoc/components/TongQuanBuoiHoc.tsx` |
| Component thống kê chung | `frontend/src/shared/components/StatisticCard.tsx` |
| Tokens tập trung | `frontend/src/app/styles/globals.css` |
| Test dữ liệu/quyền/tương tác | `frontend/tests/resolution-learning-navigation.test.tsx`, `frontend/tests/session-panels.test.tsx` |

Nghiệm thu: Playwright đo cạnh KPI phủ toàn vùng nội dung và độ lệch mép trên Tổng quan/bộ lọc ≤1 CSS px trên desktop, kiểm mobile không tràn trang, Light/Dark và màu computed đối chiếu tokens/Quản lý đợt học tại cùng viewport/zoom. Chạy Frontend typecheck, lint, build, test liên quan và `git diff --check`. Báo rõ mọi API lỗi/ngăn cản dữ liệu thật; không đổi Backend để hoàn thiện yêu cầu thuần bố cục.
