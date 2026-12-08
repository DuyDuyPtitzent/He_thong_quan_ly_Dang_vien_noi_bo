# ADR-0001: Việt hóa tên mã nguồn nghiệp vụ

- Trạng thái: Đã chấp thuận
- Ngày: 2026-12-08
- Quyết định thay thế: quy tắc đặt tên mã nguồn tiếng Anh trong `AGENTS.md` trước Giai đoạn 2.

## Bối cảnh

Kiến trúc V1.0 yêu cầu mã nguồn nghiệp vụ nhất quán với ngôn ngữ nghiệp vụ của hệ thống. Quy tắc cũ bắt buộc tên thư mục và file nguồn tiếng Anh gây mâu thuẫn với quyết định đó.

## Quyết định

- Thư mục nghiệp vụ dùng tiếng Việt không dấu, `kebab-case`.
- File Backend nghiệp vụ dùng tiếng Việt không dấu và giữ hậu tố kỹ thuật NestJS, ví dụ `ho-so.controller.ts`.
- File React Component dùng tiếng Việt không dấu, `PascalCase`.
- Identifier nghiệp vụ tự định nghĩa dùng tiếng Việt không dấu; React Hook giữ tiền tố `use`.
- Thư mục kỹ thuật, API framework/thư viện và component nền tảng shadcn/ui giữ nguyên tên chuẩn.
- Không đổi URL, API, Prisma schema/migration, serialization, reflection, injection token, OpenAPI hoặc lifecycle framework trong đợt đổi tên.
- Mọi đổi tên phải cập nhật import tĩnh/động, test, mock, scripts, cấu hình và tài liệu; kiểm chứng theo từng lát cắt.

## Hệ quả

Đường dẫn source nghiệp vụ hiện có được di chuyển dần theo lát cắt có kiểm thử. Tên route, endpoint và các định danh nằm trong hợp đồng bên ngoài không bị Việt hóa. Các ngoại lệ framework được ghi tại tài liệu ranh giới module.

## Quy tắc cũ

Quy định dùng tiếng Anh cho thư mục/file nghiệp vụ trong `AGENTS.md` đã bị thay thế bởi ADR này; các quy tắc an toàn và quy ước kỹ thuật không liên quan vẫn giữ nguyên.
