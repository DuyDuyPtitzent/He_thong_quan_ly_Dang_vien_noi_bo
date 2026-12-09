# Identifier và ngoại lệ — kết thúc V1.0

Ngày 2026-12-09, hoàn tất quyết định semantic **803/803 declaration thuộc 333 tên ban đầu**: 797 đổi tên nghiệp vụ, 6 giữ nguyên có căn cứ. [Sổ quyết định](v1-closure-symbol-decisions.tsv) ghi file, dòng lúc đổi, loại khai báo, tên trước/sau, lý do và consumer. Các JSON v1-closure-symbol-review-*.json giữ log từng nhóm; TSV hợp nhất tên cuối sau xử lý collision.

Bổ sung 44 method adapter dạng function-valued property bị bộ lọc cũ bỏ sót, 10 import/export alias và 6 biến lazy-route: [sổ bổ sung](v1-closure-additional-decisions.tsv), [router](v1-closure-router-renames.json), [consumer/mock](v1-closure-consumer-renames.tsv). Hai ledger v1-final-symbol-renames*.tsv ghi 68 tên/334 tham chiếu checkpoint trước; không cộng log mới thành số tham chiếu duy nhất.

|Identifier giữ nguyên|Source|Quyết định và căn cứ|
|---|---|---|
|Preview|frontend/src/features/phat-trien/pages/ThuVienThanhPhanPage.tsx|Kỹ thuật: wrapper trình diễn primitive, nhận children ReactNode, không mang nghiệp vụ.|
|windowMs|backend/src/modules/hoc-tap-nghi-quyet/diem-danh/bao-mat-diem-danh.service.ts|Kỹ thuật: độ rộng bucket rate-limit tính bằng millisecond.|
|trangThaiRoster|backend/src/modules/hoc-tap-nghi-quyet/diem-danh/xuat-du-lieu-diem-danh.service.ts|Hợp đồng bên ngoài: key cột workbook/export hiện hành.|
|CampaignLifecycleScheduler|backend/src/modules/hoc-tap-nghi-quyet/dot-hoc/lich-trinh-vong-doi-dot-hoc.ts|Metadata đã xác minh: class token Nest provider, module/test dùng chính class; Logger dùng class.name. Giữ định danh runtime và lifecycle.|
|PERMISSION_METADATA|backend/src/modules/phan-quyen/phan-quyen.types.ts|Metadata đã xác minh: hằng giao thức Reflector/SetMetadata; giữ rbac:permission và consumer guard/decorator.|
|RequirePermission|backend/src/modules/phan-quyen/yeu-cau-quyen.decorator.ts|Kỹ thuật: decorator ghép SetMetadata/UseGuards; không phải tên hành động nghiệp vụ.|

v1-business-name-candidates.tsv hiện ghi đúng 6 ngoại lệ với dòng source hiện tại. Snapshot 803 ứng viên gốc ở v1-business-name-candidates-before-closure.tsv. v1-declaration-inventory.tsv cập nhật 11150 declaration gồm destructuring, trong features/modules/scripts/common; snapshot cũ ở file -before-closure.tsv. Đây không phải mọi reference/import/object-literal key hoặc chứng minh bằng regex rằng mọi token tiếng Anh đã biến mất. Phân loại semantic và consumer là căn cứ đóng phạm vi tiêu chí 4; không miễn hàng loạt tên nghiệp vụ vì nằm trong adapter.

API React/Nest/TypeScript/Prisma, lifecycle, DOM/HTTP headers, UI primitives, query/cache protocol và generic row/key/value/request/response khi mô tả vai trò kỹ thuật giữ theo ADR-0001. Wire keys, DTO fields, cookie, Permission Code, Scope value, Prisma/generated và SQL schema bảo toàn. Đổi tên dùng TypeScript symbol/reference; serialized shorthand key giữ alias khi cần. Test doubles/callback nội bộ được đồng bộ, không bỏ assertion.

Tên đường dẫn theo cây source cuối. health/data-transfer, common/infrastructure/core/shared/app/layouts và hậu tố/lớp framework giữ tên kỹ thuật. Năm CLI entry point backend/src/scripts/{bootstrap-admin,manage-system-administrator,sync-permissions,initialize-root-organization,initialize-resolution-learning-catalogs}.ts giữ contract package.json/vận hành, identifier bên trong đã review. Test filenames giữ khả năng truy log. Chủ dự án chấp nhận giới hạn tiêu chí 3.

Collision branch/chiBo, previewDelete/deletePreview, tham số mốc buổi string/millisecond và permission/type constant được xử lý bằng tên phân biệt ngữ nghĩa trong sổ cuối. Typecheck/regression kiểm consumer thực. Không replace toàn repository, không chạm Object.prototype hoặc đổi thư viện để làm test pass.
