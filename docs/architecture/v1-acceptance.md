# Nghiệm thu Architecture V1.0 — 19 tiêu chí

Kết thúc đợt refactor tổng thể ngày2026-12-09 theo chỉ thị chính thức của chủ dự án. Baseline f2ecc65; HEAD7d5d9f517c17ea8a91417d712aafc7d92e4adf2b, working tree đầu lượt đã có thay đổi. Không commit/push. Kết thúc refactor không đồng nghĩa nghiệm thu vô điều kiện toàn bộ chính sách phân quyền.

|#|Tiêu chí|Trạng thái|Bằng chứng / giới hạn|
|---:|---|---|---|
|1|Frontend miền → chức năng → lớp|Đạt|source-tree.md; miền đa chức năng chia nhánh trước lớp, miền đơn chức năng tạo lớp có nội dung. Form/Sheet/review/hooks/adapter có consumer thật; checker202 file đạt.|
|2|Backend module hóa nghiệp vụ|Đạt|Modular Monolith, metadata/public exports; module-boundaries.md và v1-final-refactors.md ghi quyết định tách/giữ theo invariant/TX/dependency.|
|3|Tên thư mục/file nghiệp vụ tiếng Việt|Đạt với giới hạn đã được chủ dự án chấp nhận|source-tree.md, v1-final-paths.tsv, v1-identifier-exceptions.md; lớp kỹ thuật/health/data-transfer và5 CLI entry point giữ contract vận hành.|
|4|Identifier nghiệp vụ tiếng Việt|Đạt|803/803 quyết định semantic:797 đổi,6 ngoại lệ cụ thể; thêm44 adapter methods,10 alias,6 lazy-route variables. Sổ quyết định/consumer, inventory11150 declaration và6 ngoại lệ hiện tại; không dùng regex chứng nhận mọi token.|
|5|URL Frontend bảo toàn|Đạt|AST baseline-current31/31; v1-final-verification.json. Route equality không thay bằng chứng hành vi.|
|6|Route Backend bảo toàn|Đạt|164/164 method/path AST bằng baseline; source review index0 thiếu/0 thừa. Contract/quyền xem riêng10/11.|
|7|Frontend boundary/dependency/cycle|Đạt|Checker202 file và fitness fixtures đạt; relative/alias/export/dynamic literal/deep import/core/layouts/cycle theo phạm vi hỗ trợ, không tuyên bố mọi computed import.|
|8|Backend boundary/dependency/cycle|Đạt|Checker154 file và fixtures controller-Prisma/deep import/forwardRef/module cycle đạt. Không suy là kiểm mọi runtime DI/SQL.|
|9|Data Ownership|Đạt với giới hạn đã được chủ dự án chấp nhận|44 model có owner, ledger377 vị trí ứng viên được làm mới; review SQL/nested/alias/TX/storage/scripts/scheduler. Checker85 file chỉ5 ngoại lệ cài sẵn; review thủ công bắt buộc ngoài khả năng checker.|
|10|API inventory request/response/validation/effect/TX|Đạt với giới hạn đã được chủ dự án chấp nhận|164/164 source review, typed execution traces/DTO/guard/service/query/TX sinh lại. DTO83 class giữ fields/validation/default sau2 alias đã kiểm định nghĩa. Không phải HTTP snapshot mọi response/exception.|
|11|Permission/Assignment/bốn Scope theo hành động|Hoãn xử lý theo quyết định chủ dự án đối với AC-02/AC-03; không đạt hoàn toàn|AC-01 đã sửa và đóng bằng unit + HTTP/DB/audit thật. AC-02/03 chưa phân xử/chấp nhận policy, implementation giữ nguyên. Coverage core4 Scope và hành động theo ma trận có giới hạn, không mọi action×Scope HTTP. v1-permission-scope-matrix.md/v1-technical-debt.md.|
|12|Schema/migrations và DB thật bảo toàn|Đạt|Diff backend/prisma so baseline rỗng;115 Permission Code bằng nhau. Chỉ ghi PostgreSQL disposable riêng,30 migration hiện có; không migrate/seed dev/production.|
|13|UI/luồng dữ liệu/hành vi bảo toàn|Đạt với giới hạn đã được chủ dự án chấp nhận|Hash11 body/13 adapter tại checkpoint tách trước rename, sổ symbol/consumer và regression158/379, E2E3 cuối. Không coi hash cũ là runtime mới; không visual mọi page/Sheet. AC-01 là thay đổi bảo mật được phê duyệt; UI song song được giữ riêng.|
|14|Tách/giữ theo trách nhiệm|Đạt|v1-final-refactors.md theo mọi miền; giữ snapshot/lock/approve/apply/media/admin cuối/batch cùng ranh giới TX khi cần; không ép theo số dòng hoặc thêm abstraction.|
|15|Không mất thay đổi/Git review được|Đạt|Start manifest743 file hiện hữu vẫn còn, HEAD giữ nguyên; dirty tree/user UI/handoff lịch sử được giữ. Mapping/ledger mở để review; không reset/checkout đè/commit/push. Không dùng tồn tại file đơn thuần chứng minh nội dung; có diff/hash và log đổi tên.|
|16|Frontend lint/typecheck/build|Đạt với giới hạn đã được chủ dự án chấp nhận|0 error,19 warning như checkpoint; typecheck/build đạt, main chunk652.64kB cảnh báo>500kB. Không mở rộng performance/dependency.|
|17|Backend architecture/typecheck/build|Đạt|Đạt trong gate9 bước; Prisma generate tuần tự, boundary và ownership fixtures đạt theo phạm vi công bố.|
|18|Unit/integration/regression|Chấp nhận có điều kiện và đã đáp ứng điều kiện|FE158/158 (30 file), BE379/379 (50 file),0 skip. AC-01 có8 ca HTTP trong file12 ca cùng unit no-op/restore. Fixture thống kê bắt buộc5 query có campaign/session/roster/exact counts. Không bỏ assertion, không gọi379 là379 PostgreSQL test.|
|19|E2E/Quality Gate/tài liệu/handoff|Chấp nhận có điều kiện và đã đáp ứng điều kiện|Playwright3/3, gate9/9 tự thoát exit0 trên snapshot cuối; log/hash/exit evidence trong verification. Bộ bàn giao10 đầu ra, debt và luật bắt buộc cập nhật.|

**11 Đạt;5 Đạt với giới hạn đã được chủ dự án chấp nhận;2 Chấp nhận có điều kiện và đã đáp ứng điều kiện;1 tiêu chí còn phần hoãn policy (11). Không có hạng mục triển khai bắt buộc còn mở trong đợt refactor tổng thể.** AC-02/03 và debt chuyển nhiệm vụ riêng, chưa được coi là đã giải quyết. Kiến trúc V1.0 là nền phát triển tiếp theo, không mở đợt refactor tổng thể mới.

[Bộ bàn giao](v1-final-report.md) · [Bằng chứng máy đọc](v1-final-verification.json) · [Debt](v1-technical-debt.md).
