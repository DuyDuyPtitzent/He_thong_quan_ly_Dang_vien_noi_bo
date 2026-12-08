# Học tập nghị quyết

NestJS giữ một ranh giới runtime là `HocTapNghiQuyetModule`; các thư mục con là nhóm chức năng nội bộ của cùng module. Controller, Permission, Scope, transaction, audit và scheduler vẫn được điều phối bởi module này. Không có thay đổi endpoint, DTO, Permission hoặc Prisma schema trong lần phân nhóm này.

| Nhóm | Nội dung | Dữ liệu thuộc miền |
|---|---|---|
| `campaigns/` | Đợt học, buổi học, danh sách và vòng đời đợt | `DotHocNghiQuyet`, `PhamViDotHocNghiQuyet`, `BuoiHocNghiQuyet`, phạm vi, roster và phân công |
| `attendance/` | Điểm danh công khai/thủ công, yêu cầu, bảo mật, chốt và xuất | Cửa sổ/cấu hình, yêu cầu, kết quả, chốt, chi tiết chốt, lịch sử và bộ đếm |
| `documents/` | Tệp đính kèm học tập và tích hợp lưu trữ riêng | `TepDinhKemHocTap` |
| `personal-learning/` | Lịch và lịch sử tham gia của cá nhân | Truy vấn đọc có Scope từ dữ liệu buổi và roster |
| `statistics/` | Tổng hợp theo đợt, buổi, đơn vị và mức độ tham gia | Truy vấn đọc tổng hợp trong Permission + Scope |

## Ranh giới và thay đổi an toàn

- `hoc-tap-nghi-quyet.module.ts` là composition root nội bộ: khai báo controllers/providers và middleware. Không tách Nest module nếu chưa có nhu cầu đóng gói/export provider cụ thể.
- Các dịch vụ điểm danh cần dùng chung bảo mật token, dữ liệu roster và transaction theo service hiện hành; giữ chúng trong một ranh giới nghiệp vụ và không chuyển logic sang controller.
- Scheduler chỉ quản lý vòng đời đợt đã được kích hoạt; khi thay đổi phải giữ khóa hàng, trạng thái, audit và lịch chạy.
- Mọi API có Permission cần kiểm tra `backend/src/modules/phan-quyen/danh-muc-quyen.ts` và Assignment Scope. Không thay đổi Permission, Assignment hoặc chính sách chỉ vì di chuyển file.
- Các truy vấn xuyên bảng vẫn thuộc module Học tập nghị quyết; không ghi dữ liệu hồ sơ, tổ chức hoặc năm học ngoài trách nhiệm hiện tại.
- Chạy `npm run architecture:check`, `npm run typecheck`, `npm test` và `npm run build` trong `backend/` sau thay đổi cấu trúc. Chạy test mục tiêu trước khi chạy full suite.

Chi tiết dependency và quyền sở hữu chung: [`docs/architecture/module-boundaries.md`](../../../../docs/architecture/module-boundaries.md).
