# Technical debt sau kết thúc Architecture V1.0

Quyết định chủ dự án ngày 2026-12-09 cho chuyển các mục sau sang nhiệm vụ riêng. Hoãn không đồng nghĩa đã sửa hoặc chấp nhận policy. Không triển khai thêm trong đợt refactor này.

|Mã / source|Hiện trạng và rủi ro|Lý do hoãn|Điều kiện xử lý sau này|
|---|---|---|---|
|AC-02 — cau-hinh-he-thong/danh-muc-nghiep-vu.service.ts|Ghi danh mục chỉ TOAN_HE_THONG; Scope cây/chỉ định dù có Permission bị từ chối. Rủi ro trung bình/cao.|Chưa phê duyệt thay policy.|Chủ dự án phân xử policy; test positive/negative các Scope liên quan trước sửa allowlist.|
|AC-03 — phan-quyen guard/service, hồ sơ/tài khoản|Target rỗng chặn Scope tổ chức trước service; service test không chứng minh HTTP. Rủi ro trung bình/cao.|Chưa phê duyệt resolve target; helper chung ảnh hưởng rộng.|Phê duyệt target/policy từng action; HTTP test Permission/Scope/Assignment, không mặc định lấy body toàn cục.|
|OWN-01 — check-data-ownership.mjs|Checker chỉ mẫu delegate/alias hỗ trợ và5 cặp cross-write đã khai báo; không bao mọi raw SQL/nested/dynamic alias/TX/storage/scripts. Rủi ro cao nếu tin checker đầy đủ.|Giới hạn được chấp nhận có điều kiện; không xây static analyzer mới V1.|Review thủ công bắt buộc các đường trên, cập nhật owner/ledger và test rollback theo thay đổi; nâng checker khi có nhu cầu cụ thể.|
|TEST-01 — ma trận Scope, scheduler/TX suites|Chưa mọi action×Scope×Permission×Assignment ở HTTP; một số race/rollback chỉ unit/source. Rủi ro cao ở thay quyền, trung bình concurrency.|Phạm vi test được chấp nhận có điều kiện sau AC-01/gate.|Bổ sung test theo rủi ro khi sửa action; DB disposable, thực thi transaction/race khi đụng invariant; ghi đúng tầng bằng chứng.|
|STORE-01 — common/private-storage, hồ sơ/media/import|Compensation/cleanup best-effort có thể để file mồ côi; filesystem không nguyên tử chung PostgreSQL. Rủi ro vận hành trung bình.|Giới hạn storage được chấp nhận; cơ chế mới ngoài phạm vi.|Nhiệm vụ vận hành có reconciliation/retention/retry và fault injection; bảo vệ dữ liệu thật.|
|LINT-01 — Frontend lint|19 warning hooks/fast-refresh,0 error. Rủi ro thấp/trung bình tùy effect.|Chủ dự án chấp nhận số hiện tại.|Khi chạm component, kiểm vòng đời/dependency và regression; không disable rule để làm đẹp báo cáo.|
|BUILD-01 — Frontend bundle|Main chunk khoảng652.64kB, cảnh báo >500kB. Rủi ro tải trang trung bình.|Chủ dự án chấp nhận; performance ngoài phạm vi.|Nhiệm vụ performance riêng có số đo/ngân sách tải; không đổi công nghệ tự phát.|
|PG-01 — integration suites/runner|pg cảnh báo query trên client đang bận, dự kiến bỏ hỗ trợ pg9. Rủi ro tương thích trung bình khi nâng dependency.|Gate vẫn đạt với phiên bản hiện hành; không nâng dependency V1.|Truy vết callsite và điều phối async/client đúng trong nhiệm vụ riêng; kiểm race/TX trước nâng pg.|

AC-01 không thuộc debt mở: đã sửa, có HTTP/DB/audit thực. Xem [phát hiện truy cập](v1-access-control-findings.md), [ownership](v1-ownership-review.md), [harness](v1-test-harness-review.md). Mọi sửa code sau V1 vẫn bắt buộc AGENTS/ADR/public API/ownership/transaction/Quality Gate và [luật phân quyền](authorization-rules.md).
