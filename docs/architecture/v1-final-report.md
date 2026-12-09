# Bàn giao kết thúc Architecture V1.0 — 2026-12-09

**Đã kết thúc đợt refactor tổng thể V1.0 theo chỉ thị chủ dự án.** AC-01 đã sửa và có regression xác thực thật; phạm vi Việt hóa803 ứng viên đã có quyết định cuối; Quality Gate snapshot cuối đạt9/9, exit0. AC-02/AC-03 hoãn sang nhiệm vụ policy riêng, chưa giải quyết hoặc chấp nhận chính sách. Không nghiệm thu vô điều kiện toàn bộ phân quyền.

Baseline f2ecc65, HEAD7d5d9f517c17ea8a91417d712aafc7d92e4adf2b. Working tree đầu lượt đã có thay đổi; giữ các thay đổi giao diện/handoff từ công việc song song. Không commit/push, không ghi database development/production, không đổi Prisma/schema/migration/dependency/kiến trúc.

|#|Đầu ra cuối|Bằng chứng và phạm vi|
|---:|---|---|
|1|Cây Frontend thực tế|[source-tree.md — frontend/src](source-tree.md#frontendsrc), toàn bộ source/assets/styles, không tạo lớp/thư mục rỗng. Feature-first: miền → chức năng → lớp; shared domain contracts chỉ khi có consumer thật.|
|2|Cây Backend thực tế|[source-tree.md — backend/src](source-tree.md#backendsrc), bỏ generated client. [Quyết định tách/giữ](v1-final-refactors.md) giữ TX/invariant/dependency có tính kết dính, không ép theo số dòng.|
|3|Identifier và ngoại lệ|[803 quyết định](v1-closure-symbol-decisions.tsv):797 đổi,6 giữ có lý do riêng; [44 method+10 alias](v1-closure-additional-decisions.tsv), [6 lazy-route](v1-closure-router-renames.json), [mock/consumer](v1-closure-consumer-renames.tsv). [Inventory11150 declaration](v1-declaration-inventory.tsv), [6 ngoại lệ hiện tại](v1-business-name-candidates.tsv), [giải trình](v1-identifier-exceptions.md); snapshot gốc giữ trong -before-closure.tsv.|
|4|Thay đổi AC-01|[Source](../../backend/src/modules/to-chuc/to-chuc.service.ts): capNhatTrangThai kiểm Assignment/Permission/Scope trước no-op return; XacThucGuard kiểm phiên. Giữ endpoint/DTO/response hợp lệ, Permission Code và Scope, no-op không write/audit. [Giải trình](v1-access-control-findings.md).|
|5|Regression AC-01|[Unit](../../backend/test/organizations.service.spec.ts), [PostgreSQL/HTTP](../../backend/test/authorization.postgres.integration.spec.ts): file12 test gồm4 core Scope+8 AC-01. Ba Scope tổ chức được phép no-op/change, CA_NHAN ngoài Scope403, ngoài cây/chỉ định403, thiếu Permission403, Assignment hết hạn/thu hồi403, phiên sai/hết hạn401. Kiểm exact no-op response/hàng DB/audit và audit thay đổi hợp lệ. Giữ restore policy unit.|
|6|Quality Gate cuối|[Log](v1-quality-gate-closure.log), [exit0](v1-quality-gate-closure.exit.txt), [JSON/hash](v1-final-verification.json): FE158/158 (30 file), BE379/379 (50 file), không skip, Playwright3/3,9/9 tự kết thúc. PostgreSQL disposable kiem_thu_c3426771ff724282a0d8bbb9bea222c4,30 migration hiện hữu.|
|7|19 tiêu chí cập nhật|[v1-acceptance.md](v1-acceptance.md):11 Đạt,5 giới hạn đã được chấp nhận,2 điều kiện đã đáp ứng,1 tiêu chí còn phần hoãn policy (11). Không gán tiêu chí11 đạt hoàn toàn.|
|8|Giới hạn đã chấp nhận|Bảng dưới:3/9/10/13/16,18/19 sau đáp ứng AC-01/gate và storage best-effort. Không suy việc hoãn AC-02/03 thành chấp nhận policy.|
|9|Technical debt|[Register8 mục](v1-technical-debt.md): AC-02, AC-03, checker, coverage quyền/concurrency, storage, lint, bundle, pg deprecation; có hiện trạng/rủi ro/lý do hoãn/điều kiện xử lý.|
|10|Luật phát triển bắt buộc|[AGENTS root](../../AGENTS.md), [Frontend](../../frontend/AGENTS.md), [Backend](../../backend/AGENTS.md), [ADR-0001](adr/0001-viet-hoa-ten-ma-nguon-nghiep-vu.md), [module boundaries](module-boundaries.md), [luật phân quyền](authorization-rules.md), [quality gate](quality-gate.md). Áp dụng mọi sửa code/thêm chức năng sau V1.|

## Giới hạn được chủ dự án chấp nhận

|Tiêu chí/phạm vi|Giới hạn và điều kiện duy trì|
|---|---|
|3 — đường dẫn|Giữ tên kỹ thuật/framework và5 CLI contract đã liệt kê; không ép dịch kỹ thuật.|
|9 — Data Ownership|44 model có owner; checker85 file chỉ các mẫu hỗ trợ và5 ngoại lệ cài sẵn. SQL/nested/dynamic alias/TX/scripts/scheduler/storage bắt buộc review thủ công. [Review](v1-ownership-review.md), ledger377 vị trí ứng viên, không phải377 ghi DB độc lập.|
|10 —164 API|Chấp nhận source review/typed traces/DTO/guard/service/query/transaction. Không yêu cầu HTTP snapshot mọi response/exception; không tuyên bố164 endpoint đã kiểm HTTP đầy đủ. [Index164](v1-api-review-index.md), [traces](g5-api-execution-traces.json), [contexts](g5-api-source-contexts.json), [structural inventory](api-contract-inventory.md).|
|13 — UI/hành vi|Hash11 body/13 adapter là checkpoint tách trước semantic rename; đọc cùng ledger và regression cuối, không gọi hash lịch sử là runtime mới. E2E3 không kiểm trực quan mọi page/Sheet/Scope. UI do chat khác cập nhật được giữ trong snapshot, không quy thành thay UI của structural refactor.|
|16 — lint/build|0 lỗi/19 warning, main chunk652.64kB và cảnh báo>500kB được chấp nhận; không mở performance hoặc dependency.|
|18 — test|Đã đáp ứng điều kiện bảo toàn test/assertion, thêm AC-01 và gate.379 Backend gồm unit/controller doubles lẫn SQL/HTTP thật, không phải379 test PostgreSQL; chưa mọi action×Scope×Assignment hoặc mọi concurrency.|
|19 — E2E/gate|Gate cuối tự thoát exit0, E2E đăng nhập thật3/3. Không bypass auth hoặc tạo kết quả nghiệm thu giả. Đây là local gate, không tự bật CI/branch protection.|
|Storage|Compensation/cleanup best-effort và khả năng file mồ côi được chấp nhận cho V1; filesystem không nguyên tử chung PostgreSQL. Nhiệm vụ vận hành riêng.|

## Bảo toàn contract và chất lượng bằng chứng

AST xác nhận31/31 path Frontend,164/164 method/path Backend,115 Permission Code bằng baseline; diff Prisma rỗng. [DTO check](v1-dto-contract-check.json) so17 file/83 class về fields/optionality/validation/defaults sau chuẩn hóa đúng2 alias nội bộ; allowlist initializer và sanitizer module khớp AST. Không suy đó là chứng nhận mọi response schema. AC-01 HTTP hợp lệ no-op kiểm exact JSON, thay đổi kiểm DB/audit; từ chối trái phép là thay đổi bảo mật đã được duyệt.

[Sổ Permission/Scope](v1-permission-scope-matrix.md) phân biệt source/unit/SQL/HTTP/browser. Thống kê có fixture campaign/session/phạm vi/4 roster, gọi5 báo cáo vô điều kiện với exact counts. Nhánh if(status) chỉ tạo3 kết quả cho4 roster để có1 chưa điểm danh, không bỏ query/assertion theo dữ liệu sẵn có. [Rà harness](v1-test-harness-review.md) ghi đổi mock theo symbol/callback và fixture, không xóa assertion. FE158 gồm131 checkpoint và27 semantic-status-colors từ công việc giao diện song song; không gán27 đó là coverage AC-01.

Không có thay đổi trên các file runtime trong snapshot bắt đầu gate đến lúc kết thúc. v1-runtime-snapshot.tsv ghi hash source/test/scripts cuối, gồm công cụ kiểm DTO bổ sung chạy riêng; generated client bị loại. Start manifest743 file hiện hữu vẫn còn; git diff và ledger phục vụ review nội dung, không lấy việc file còn tồn tại làm chứng minh duy nhất. Các chứng cứ hash tách cũ chỉ giữ giá trị lịch sử.

## Bộ luật tiếp tục áp dụng

- Frontend Feature-first + Layered: miền → chức năng → lớp, Public API/Feature Boundary, core/shared/layouts không phụ thuộc feature, page điều phối, API/hook/type/validation/service đúng trách nhiệm.
- Backend Modular Monolith, Feature-first, Layered linh hoạt: controller HTTP, service policy/TX, module owner writes/invariant, Public API/dependency một chiều, không tách transaction/batch tùy tiện.
- Việt hóa theo ADR; bảo toàn kỹ thuật/wire/DTO/metadata/Permission/Scope/Prisma/CLI có căn cứ. Không dịch máy móc hoặc replace toàn cục.
- Phân quyền động: phiên → Assignment đang chọn/còn hiệu lực → Permission ma trận → Scope/target → điều kiện nghiệp vụ/policy đã duyệt. Không mặc định quyền từ chức danh; no-op/early-return/cache cũng kiểm quyền. AC-02/03 không được đổi ngầm.
- Data Ownership và transaction: review raw SQL/nested/alias/cross-module/scripts/scheduler/storage; checker pass không thay review. Không tuyên bố DB/filesystem cùng transaction nguyên tử.
- SOLID/DRY/KISS/YAGNI; chỉ tách theo ranh giới thật, không thêm abstraction/framework/design pattern không có nhu cầu.
- Khi thêm module/chức năng phải xác định nhóm Sidebar, owner, public consumer, API/Permission/Scope và test theo rủi ro; dùng nguồn cấu hình động/UI primitives/tokens hiện có.
- Architecture Fitness Tests và Quality Gate bắt buộc; bảo mật/regression trên DB disposable, không ghi DB thật, không mock auth để nghiệm thu. Thay contract/schema/policy cần phê duyệt riêng.

V1.0 trở thành nền phát triển tiếp theo. AC-02/AC-03 cùng các mục còn lại trong register8 mục có điều kiện xử lý riêng; không mở thêm đợt refactor tổng thể và không tự commit/push.
