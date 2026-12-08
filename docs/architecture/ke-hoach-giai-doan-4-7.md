# Quy hoạch nghiệm thu kiến trúc V1.0

## Điểm xuất phát

HEAD là f2ecc65759baf89335013d7280f80abe9b60ba6a. Trước audit, Git báo 270 mục trạng thái, trong đó có thư mục chưa track. Diff của 238 file đã track không bao gồm nội dung mới của những thư mục đó. Không dùng số dòng bị xóa để suy ra mất nghiệp vụ. Đầu G4 cần lập manifest cả file đã track, untracked, hash nội dung, trạng thái index và cặp di chuyển. Khi kết thúc từng đợt, so manifest với danh sách thay đổi dự kiến. Dừng nếu file ngoài danh sách đổi giữa hai lần đọc.

Đã sinh lại danh sách method/path từ cả hai cây mã, đếm 164 ở mỗi cây, chênh lệch 0. Router có 31 khai báo path chuỗi ở mỗi cây, chênh lệch 0. Git không ghi nhận thay đổi trong backend/prisma. Đã chạy lại hai architecture checks và fixtures. Số Vitest, build và diễn biến E2E dưới đây là kết quả quan sát ở G3. Audit này không chạy môi trường ứng dụng hay DB.

## Đối soát đúng thứ tự 19 hàng của v1-acceptance.md

| # | Hiện trạng và rủi ro | Việc còn thiếu và bằng chứng để đóng |
|---|---|---|
|1|FE đã phân feature, còn state và HTTP orchestration trong trang lớn. Vừa.|G4 đối chiếu từng trang với adapter, hook, component và nhánh lỗi. G6 chỉ tách phần có hành vi kiểm được độc lập.|
|2|Có 10 miền có controller cùng module kỹ thuật data-transfer. Vừa.|G4 ghi provider export và consumer thực tế từng module. G6 xác minh DI qua AppModule khi khởi động thật.|
|3|Đã dịch nhiều đường dẫn. Thấp đối với tên, cao với import động.|G4 duyệt toàn bộ path nguồn, nhận diện tên kỹ thuật theo ADR. G6 kiểm import động, mock, script, build trên môi trường phân biệt hoa thường.|
|4|Còn MemberProfileDocumentsService dù tài liệu ranh giới gọi TaiLieuHoSoService. Cao nếu đổi token DI.|G4 phân loại sổ symbol theo declaration và người dùng. G6 đổi từng miền, đối chiếu metadata và wire keys.|
|5|31 path tĩnh trùng. Vừa.|G7 mở deep link, query, redirect, reload và kiểm tra trang đích cho phiên có và không có quyền.|
|6|164 method/path trùng. Cao ở payload và side effect.|G5 chốt bảng hợp đồng bên dưới, G7 chạy cùng bộ request trên hai bản.|
|7|Checker FE và fixture đạt. Vừa.|G4 kiểm thêm alias, barrel, dynamic import, shared → feature, luồng tổng hợp giữa feature và dependency thực sự cần.|
|8|Checker BE và fixture đạt. Vừa.|G4 đối chiếu module graph với imports/exports, injection token, scheduler, public entry point. G7 bootstrap thật.|
|9|Checker ghi nhận 5 cặp ghi chéo. Cao.|G5 rà cả raw SQL, nested write, service nhận tx, file ngoài DB và script. Đóng khi mỗi write có owner, lý do, invariant và test thất bại giữa chừng.|
|10|164 hàng đều để Scope chờ đối chiếu, response có hàng suy luận. Cao.|G5 hoàn thiện từng hàng, kiểm DTO và response thực cả lỗi, tải file, header, cookie, phân trang.|
|11|Chưa có bằng chứng theo từng hành động và Assignment. Cao.|G5 lập policy matrix, G7 kiểm qua HTTP với phiên thật và dữ liệu phân biệt từng Scope.|
|12|Schema và migrations sạch so với baseline. Cao nếu chạy sai DB.|G4–7 kiểm Git cả staged/untracked và hash migration. G7 dùng DB disposable riêng.|
|13|Route và baseline tests chỉ phủ một phần hành vi. Cao.|G7 so dữ liệu hiển thị, tải file, thống kê, thay đổi DB, audit, lỗi, accessibility và thao tác trên các trang bị ảnh hưởng.|
|14|22 file service trong modules. Có tài liệu cho nhóm lớn. Vừa.|G4–6 ghi quyết định giữ/tách cho từng đơn vị theo transaction, policy, side effects, test seam. Không dùng số dòng làm ngưỡng tách.|
|15|Working tree chứa nhiều file chưa track. Cao.|G4 lưu manifest như trên. G7 kiểm diff đầy đủ, không stage/reset hoặc tự kết luận file D khớp file mới chỉ nhờ tên.|
|16|FE lint/typecheck/build đạt ở G3, 19 cảnh báo. Vừa.|G7 chạy trên snapshot cuối, lưu exit, cảnh báo, kích thước bundle và thay đổi so với baseline.|
|17|BE typecheck/build từng đạt riêng lẻ. Vừa.|G7 chạy tuần tự hai lệnh cùng sinh Prisma client để tránh EEXIST, lưu output.|
|18|FE 118/128 đạt trên cả hai cây. BE current 349 đạt, 12 skip. Cao.|G5 xử lý theo bảng lỗi, G7 lưu kết quả theo test ID trên cả hai bản, chạy đủ suite DB.|
|19|Playwright treo sau kết quả, gate không kết thúc. Cao.|G7 cần exit code tự nhiên, report đủ bước, ca đăng nhập thật và kết quả DB. Cập nhật handoff cùng evidence theo commit/manifest.|

## Phạm vi identifier, dependency, transaction và ownership

Hai phụ lục TSV cùng thư mục là dữ liệu làm việc. v4-identifiers.tsv liệt kê các tên có node.name dạng Identifier trong AST của 285 file TS/TSX dưới hai src, bỏ generated. Mỗi dòng chứa file, loại node, tên, dòng nguồn. 16.982 nhóm theo file/loại/tên gồm khai báo, import và property. 665 nhóm được gợi ý từ từ vựng nghiệp vụ Anh. Nhãn là bước sàng lọc. Từ ghép ít gặp, destructuring, tên động, string key, tên dùng cho cả nội bộ và serialization cần đối chiếu nơi tham chiếu. Ví dụ normalizeExcelDate cần xét dù bộ lọc từ vựng miền có thể bỏ qua. Không dùng 665 làm số identifier cần đổi.

| Nhóm | Quyết định G4/G6 và điều kiện kiểm tra |
|---|---|
|Nội bộ hồ sơ|Chuan-hoa-nhap-ho-so có normalizeMemberStatus, normalizeExcelDate, importValidationMessage. Lần đến import hồ sơ, workbook và test. Có thể đổi tên helper sau khi xác nhận không đổi field mẫu và thông báo.|
|Provider và component nghiệp vụ|MemberProfileDocumentsService trong tai-lieu-ho-so.service.ts cần lần qua decorator, exports, constructor injection và test module. Trong BieuMauDotHoc, campaign, canConfirm, các callback nội bộ cần so với interface props và JSX callers.|
|Kỹ thuật được giữ|useEffect, useState, Prisma.$transaction, createMany, queryKey, Nest decorators, onModuleInit, React hook prefix use, kiểu DOM, API TinyMCE, Radix, tên module npm. Đối chiếu declaration thuộc package/lifecycle.|
|Hợp đồng được giữ|Path và params, DTO JSON, mã Permission, giá trị Scope/trạng thái, schema Prisma/@map, SQL, header/cookie, workbook field key, token DI tường minh, OpenAPI và metadata reflection. Ghi consumer và bằng chứng cho mỗi ngoại lệ cụ thể.|

v4-source-review.tsv lập chỉ mục từng file, import tĩnh, dòng mở transaction, raw SQL và lời gọi có tên ghi dữ liệu. Danh sách write có thể chứa thao tác UI hoặc collection. Không đếm đây là số lần ghi DB. Duyệt các dòng có raw SQL trước. Điển hình xac-thuc/xac-thuc.service.ts:351 có UPDATE tai_khoan_nguoi_dung. Checker ownership chỉ bắt selector prisma/tx/transactionClient và 7 method nên không liệt kê cặp ghi này trong 5 ngoại lệ. Kiểm mục đích và cột được ghi trước khi quyết định bổ sung ngoại lệ có giới hạn. Schema thực có 44 model và 14 enum.

| Nhóm file/module | Trọng tâm audit thủ công và bằng chứng |
|---|---|
|xac-thuc, phan-quyen, tai-khoan|Theo phiên → Assignment đang chọn → quyền → đơn vị → truy vấn. Rà revoke, đổi mật khẩu, liên kết hồ sơ, sửa matrix đồng thời. Chốt owner phiên/tài khoản và rollback khi audit lỗi.|
|ho-so-dang-vien, data-transfer|Workbook ở module kỹ thuật, ghi ở service nghiệp vụ. Ghi rõ ranh giới preview/confirm, tài khoản tùy chọn, archive, lịch sử và media staging/cleanup. Kiểm lặp confirm, lỗi giữa giao dịch và xử lý file lỗi.|
|hoc-tap-nghi-quyet|Rà scheduler và yêu cầu HTTP cùng tác động đợt, snapshot roster, chốt/mở điểm danh, QR công khai, cá nhân, export và file. Kiểm cạnh tranh, idempotency, tổng thống kê bằng số dòng được phép.|
|to-chuc, nam-hoc, cau-hinh-he-thong|Kiểm cây và lịch sử hiệu lực, cùng danh mục dùng chung. Đối chiếu policy từng scope ở service với cả đọc và ghi.|
|nhat-ky-he-thong, health, common/infrastructure và scripts|Phân biệt ghi audit DB, truy xuất/xoá log và giới hạn retention theo storage. Kiểm đường vào ngoài HTTP và tác vụ quản trị. Xác nhận health chỉ trả dữ liệu được thiết kế.|
|FE app/core/layouts/shared và mọi feature trong TSV|Duyệt import theo chiều, cache key/session khi đổi Assignment, đường tải lỗi và quyền nút. Với DanhSachHoSoDangVienPage, QuanLyCapNhatHoSoPage, BieuMauBuoiHoc ưu tiên kiểm filter, deep link, state đóng/mở và submit. Với dashboard, cài đặt, phát triển kiểm route entry và dữ liệu hiển thị.|

## G5 — 164 hợp đồng và ma trận Scope

Phân lô theo controller: xác thực 7, phân quyền 12, tài khoản 13, tổ chức 10, năm học 5, cấu hình 6, health 1, hồ sơ 44, học tập 60, nhật ký 6. Tổng 164. Giữ phần review ở bảng riêng keyed bằng method/path để generator không ghi đè. Với mỗi hàng lưu controller:handler → DTO/pipe → guard → service/helper → Prisma where hoặc raw SQL → mapper/filter → bằng chứng HTTP. Ghi cả body/query/path/file, default, nullable, coercion, multipart, header, response shape/status lỗi, cookie/stream, effect và transaction. Đánh dấu public, authenticated-only, Permission đơn hoặc tổ hợp điều kiện theo nhánh. So mã với danh-muc-quyen.ts, kể cả field nhạy cảm và export. Mỗi kết luận phải có dòng source và test ID. Dừng khi policy chưa có căn cứ hoặc có khác biệt giữa hai bản.

Seed trong DB test cây A→A1→A2 và nhánh B, hai hồ sơ khác chủ và một tài khoản nhiều Assignment. Với mỗi Permission tổ chức, kiểm CAY_DON_VI tại A: A/A1/A2 trong phạm vi và B ngoài. DON_VI_CHI_DINH tại A1 chỉ đúng A1, loại A/A2/B. TOAN_HE_THONG cho cả hai nhánh với Permission đúng. CA_NHAN kiểm bản thân, người khác, chưa liên kết và hành động quản trị. Với năm học dùng policy danh mục toàn cục chấp nhận ba Scope tổ chức và từ chối cá nhân. Với từng endpoint chốt riêng ngữ nghĩa global/catalog, snapshot hay quan hệ hiệu lực. Kiểm thiếu Permission nhưng Scope rộng, đúng Permission nhưng ngoài Scope, Assignment khác có quyền, hết hạn/thu hồi, đổi Assignment, session hết hạn, tài nguyên không tồn tại. List/count/export/chi tiết phải nhất quán. Ghi bị từ chối phải kiểm DB, file và audit theo policy.

## G5–7 — chẩn đoán kiểm thử

| Test trong frontend/tests | Lỗi baseline | Nguyên nhân hoặc giả thuyết cần phân xử và tiêu chí |
|---|---:|---|
|accounts-stat-filters, system-logs|2+1|Tooltip thiếu Provider khi render trang độc lập. SidebarProvider bọc TooltipProvider ở shared/components/ui/sidebar.tsx. Kiểm cây AdminLayout thực rồi dùng cùng provider trong harness. Vẫn kiểm đúng bộ lọc và quyền preview.|
|date-time-components, member-profile-updates|1+3|Test chọn ngày tháng 11/2026 khi lịch mở theo tháng hiện hành. Cố định thời điểm của kịch bản hoặc điều hướng đến tháng cần chọn. Kiểm giá trị date-only, payload và luồng xác nhận/lỗi cả khi chạy ở tháng 12.|
|my-member-profile|1|HoSoCaNhanPage tính campaignIsOpen bằng Date.now() và khoảng bắt đầu/kết thúc. Fixture đóng 10/11/2026. Kiểm trước mở, trong đợt, đúng mốc đóng, yêu cầu khác đợt.|
|resolution-learning-campaigns|1|BieuMauDotHoc hiện ghi “Xác nhận tạo sẽ kích hoạt đợt theo lịch”. Assertion tìm câu cũ. Đối chiếu yêu cầu nội dung và hành vi hai nút, quyền kích hoạt, payload, rồi mới quyết định sửa kỳ vọng hay sản phẩm.|
|rich-text-editor|1|Mock map props.readonly sang textarea, wrapper truyền disabled={disabled hoặc readOnly}. Xác nhận bằng editor thật khả năng sửa, chọn/copy, toolbar, chuyển mode rồi quyết định hợp đồng của component.|

12 skip thuộc accounts-import.postgres (1), member-profiles.postgres (9), resolution-learning.statistics.postgres (1), school-years.http.integration (1). Ba suite đầu bật bằng CHAY_KIEM_THU_POSTGRES, suite cuối bằng CHAY_KIEM_THU_NAM_HOC_HTTP. Hai suite tài khoản và thống kê khóa cứng current_database() bằng tên DB dev. Suite hồ sơ đọc biến kết nối và dọn fixture từ lần chạy trước. Suite tài khoản thay permission và kiểm rollback, suite thống kê thay scope toàn hệ thống và có nhánh bỏ qua khi DB rỗng. HTTP hồ sơ thay hai guard, HTTP năm học thay guard xác thực và chọn một phiên. Chỉ tính các suite này vào bằng chứng đúng lớp. Độ rủi ro cao khi bật cờ trước khi đổi cách xác định DB test.

G7 provision PostgreSQL riêng cùng version/extensions với baseline, database/role/volume riêng cho mỗi run, tài khoản DB không có quyền lên dev/prod. So host, port, current_database(), current_user và marker run trước mọi setup/cleanup. Áp dụng migrations hiện có vào DB trống, seed qua bootstrap được kiểm soát và API thật, có đủ năm học/đợt/buổi/roster. Chỉ cấp thông tin kết nối riêng cho các tiến trình test. Thay điều kiện khóa tên dev bằng kiểm identity test, thử âm sai đích trước khi mở cờ. Teardown cả môi trường disposable do chính run sở hữu.

Playwright config chỉ khởi động Vite qua npm trên cổng 4173, có reuseExistingServer ngoài CI. G3 thấy API phiên timeout 3001 và tiến trình vẫn sống sau khi reporter báo kết quả. Hai triệu chứng có thể độc lập. Chạy riêng browser-only TinyMCE, navigation với Backend đã ready, rồi cả suite. Thu log pw:webserver, mốc close browser/context, reporter, PID npm/Vite và exit code. So quản lý server từ harness với webServer tự mở, tắt reuse trong run nghiệm thu. Chỉ xử lý tiến trình do run tạo. Bổ sung deadline theo bước và cleanup trong finally. Đặt gate Backend độc lập để E2E treo vẫn thu được kết quả. Thử cả success lẫn lỗi chủ động của bước để xác nhận script trả mã và liệt kê đủ.

E2E dựng nguyên Backend/Frontend riêng, test URL và secret riêng. Đăng nhập qua form thật, đổi mật khẩu lần đầu nếu policy yêu cầu, chọn Assignment bằng luồng thật. Kiểm redirect không phiên, quyền sau reload, thay Assignment và logout vô hiệu phiên. Chạy lại deep link hồ sơ, duyệt cập nhật, năm học, danh sách học tập/điểm danh, báo cáo và nhật ký với đúng actor. Kiểm response lẫn DB test. Trace, ảnh và report phải loại cookie, token và dữ liệu nhạy cảm.

## Thứ tự thực hiện và điều kiện chuyển giai đoạn

| Giai đoạn | Phụ thuộc và phần việc | Điều kiện đạt hoặc dừng |
|---|---|---|
|4 — Khóa phạm vi|Manifest và hai phụ lục → rà từng declaration theo consumer/contract → ghi người sở hữu, quyết định, TX/file và ngoại lệ theo dòng → xác nhận baseline mẫu.|Đủ file, mỗi symbol miền có quyết định, mỗi ngoại lệ có căn cứ, graph không có cạnh chưa phân loại. Dừng lát đổi tên có reflection/serialization chưa rõ.|
|5 — Hợp đồng và bằng chứng|Từ G4 hoàn thiện lần lượt auth/RBAC → tổ chức/catalog → tài khoản/hồ sơ → học tập/nhật ký. Phân xử 10 lỗi, khóa identity DB test, thiết kế ca theo ma trận.|164/164 hàng có nhánh và expected result. Mọi Scope có ca dương/âm hoặc lý do loại trừ. Không mở suite ghi nếu preflight chưa chứng minh cách ly.|
|6 — Refactor có kiểm soát|Sau G5, đổi helper nội bộ trước provider/component. Tách phần có owner, lý do và test độc lập. Từng lát chạy checker, typecheck, test miền, build và so payload/side effects.|Chỉ chuyển lát khi không phát sinh khác biệt ngoài manifest. Dừng nếu mất tính nguyên tử, đổi DI, wire key, state UI, quyền hoặc phạm vi.|
|7 — Nghiệm thu|Chạy hai snapshot với fixture tương đương nhưng DB riêng. Chạy đủ 12 integration, ma trận Scope, E2E auth và gate đến khi tự thoát. Gắn kết quả từng ca với 19 hàng.|Không skip bắt buộc, không test treo, không lỗi chưa phân xử, đủ bằng chứng cho từng hàng. Nếu hợp đồng/policy còn mơ hồ, ghi rõ người cần quyết định và giữ trạng thái chưa nghiệm thu.|
