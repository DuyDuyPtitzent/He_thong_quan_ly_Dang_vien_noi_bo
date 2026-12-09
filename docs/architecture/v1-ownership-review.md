# Đối chiếu quyền sở hữu dữ liệu V1.0

Ngày 2026-12-09. Đọc cùng module-boundaries.md, ba sổ API review và `v1-write-review-ledger.tsv`. Ledger ghi 377 vị trí ứng viên: gọi ghi Prisma/transaction/raw SQL và nested relation input trong module, scripts, private storage; excerpt tối đa500 ký tự phục vụ định vị, không phải toàn bộ body hoặc verdict tự động. Không chạy script vận hành trong lần audit này.

## Sở hữu 44 model

|Owner|Model|
|---|---|
|tai-khoan|TaiKhoanNguoiDung|
|xac-thuc|PhienDangNhap|
|to-chuc|DonViToChuc, LichSuTenDonVi, LichSuQuanHeDonVi|
|nam-hoc|NamHoc|
|cau-hinh-he-thong|NhomDanhMucNghiepVu, GiaTriDanhMucNghiepVu|
|phan-quyen|VaiTro, Quyen, VaiTroQuyen, PhanCongVaiTro, PhamViDonVi|
|ho-so-dang-vien|HoSoDangVien, ThongTinCaNhanDangVien, DiaChiDangVien, ThongTinSinhVien, QuaTrinhDangVien, LichSuDonViDangVien, ChuyenSinhHoatNgoai, ThongTinDaoTaoDang, TaiLieuHoSoDangVien, DanhMucChucVu, NhiemKy, PhanCongChucVu, DotCapNhatHoSo, YeuCauCapNhatHoSo|
|hoc-tap-nghi-quyet|DotHocNghiQuyet, PhamViDotHocNghiQuyet, BuoiHocNghiQuyet, PhamViBuoiHocNghiQuyet, DanhSachThamGiaBuoiHoc, PhanCongNhiemVuBuoiHoc, CuaSoDiemDanhTrucTuyen, CauHinhDiemDanhBuoiHoc, YeuCauDiemDanh, KetQuaDiemDanh, ChotDanhSachDiemDanh, ChiTietChotDanhSachDiemDanh, LichSuDanhSachThamGia, LichSuDiemDanh, BoDemCongKhaiDiemDanh, TepDinhKemHocTap|
|append-only-audit|NhatKyKiemToan: use case chỉ append; nhat-ky-he-thong đọc/preview, chưa xóa thật|

Đã so tên 44 model Prisma với ownerByModel: không có model thiếu owner. Đây là đối chiếu tên, không chứng minh mọi đường ghi đều được regex checker nhận diện.

## Ngoại lệ và transaction thực tế

|Luồng/file|Ghi chéo/nested/SQL|Lý do giữ, rủi ro và bằng chứng|
|---|---|---|
|ho-so-dang-vien.service.ts, taoHoSoTrongGiaoDich/import confirm|Tạo tài khoản tùy chọn và connect hồ sơ; nested cá nhân/địa chỉ/sinh viên/quá trình; audit|Hồ sơ và account liên kết phải cùng commit/rollback. Không tách service bằng transaction độc lập. member-profiles.postgres.integration và accounts-import.postgres.integration kiểm atomic import; không suy mọi tổ hợp nested input đều đã có test.|
|ho-so-dang-vien.service.ts, xoa|Khóa account liên kết, thu hồi Assignment/session, xóa record hồ sơ đủ điều kiện và append audit cùng TX|Giữ invariant tài khoản không sống cùng hồ sơ đã xóa. member-profile-delete.service kiểm references/admin cuối/thu hồi; PostgreSQL toàn bộ nhánh xóa chưa có coverage tương đương mọi unit case.|
|tai-khoan.service.ts|Nested connect/unlink HoSoDangVien; revoke PhienDangNhap khi trạng thái/mật khẩu thay đổi|Đúng chủ use case tài khoản; giữ một TX cùng audit. accounts-import service/PostgreSQL kiểm nhập/liên kết và rollback; endpoint mutation khác chủ yếu unit/source review.|
|xac-thuc.service.ts (bổ sung so với 5 ngoại lệ regex)|giaoDich.taiKhoanNguoiDung.update khi login thành công, đổi mật khẩu/email; raw UPDATE bộ đếm/khoaDen khi login thất bại|Xác thực điều phối credential/session và bảo vệ khóa đăng nhập, account vẫn thuộc tai-khoan. Alias giaoDich và raw SQL nằm ngoài regex checker hiện tại. HTTP login thật kiểm đường thành công; không tuyên bố đầy đủ concurrency khóa đăng nhập đã được PostgreSQL test. Không bổ sung allowlist giả để báo checker bao phủ.|
|phan-quyen/chinh-sach-quan-tri-he-thong.ts|LOCK TABLE tài khoản/vai trò/Assignment; đọc admin hợp lệ|Khóa bảo vệ admin cuối dùng chung bởi account/profile/script. Đây là khóa xuyên owner, không phải chuyển quyền sở hữu. system-administrator.policy.spec và các unit test delete kiểm invariant; lock cạnh tranh PostgreSQL cần kiểm riêng trước thay đổi thuật toán.|
|to-chuc.service.ts|LOCK TABLE tổ chức/quan hệ; CTE phát hiện cycle; nested tên/quan hệ|Owner đúng; tạo root, đổi cha và lịch sử giữ TX. organizations.service.spec kiểm cây/root/lịch sử; không coi regex nhận LOCK TABLE.|
|phan-quyen.service.ts và quan-tri-phan-quyen.service.ts|CTE cây/tổ tiên đọc lịch sử quan hệ; nested scope units khi tạo/sửa Assignment|Đọc tổ chức để tính Scope, ghi scope thuộc phân quyền. authorization.service/admin tests; integration PostgreSQL mới dùng quan hệ và Assignment thật, không thay test mọi hành động quản trị.|
|dot-hoc.service.ts|Lock hàng, nested scope/cấu hình, createMany roster, history JSON SQL join hồ sơ/account|Tất cả ghi thuộc học tập; đọc hồ sơ/đơn vị để snapshot không chuyển ownership. Giữ lock buổi/version/roster/audit chung TX. roster/management/service tests; history SQL chưa có đủ PostgreSQL dataset riêng cho mọi nhánh JSON trước/sau.|
|thong-ke.service.ts|Prisma.raw alias/dimension và SQL aggregate/CTE|Alias hiện nhận giá trị nội bộ mặc định b; dimension nội bộ DOT/BUOI/CHI_BO. Giá trị filter bind bằng Prisma.sql; không đưa input client trực tiếp vào Prisma.raw. Suite thống kê disposable mới bắt buộc năm query trên campaign/session/roster có dữ liệu và exact counts. Không có ghi nghiệp vụ.|
|bao-mat-diem-danh.service.ts|$queryRaw INSERT ... ON CONFLICT tăng bộ đếm; $executeRaw DELETE hết hạn|Raw query có ghi, không được phân loại read-only theo tên queryRaw. BoDemCongKhaiDiemDanh cùng owner học tập, middleware tự điều phối TX. attendance-security/rate-limit tests; không tuyên bố kiểm tranh chấp bộ đếm trên PostgreSQL đã đầy đủ.|
|van-hanh-diem-danh.service.ts|Advisory lock fingerprint; retention updateMany idempotency trên các buổi; request/result/history/audit|Retention áp module, không chỉ buổi hiện tại. Giữ lock/version/dedupe chung TX. attendance-public-request/self/operations tests; rate limit là tác động DB kể cả request công khai bị từ chối.|
|yeu-cau/thu-cong/chot-diem-danh services|Row locks; result/version/request/history/chốt/snapshot/audit|Ranh giới service đã tách theo hành động; không tách vòng lặp batch thành TX riêng. Lỗi một dòng phải rollback toàn lô; manual/finalization/request tests kiểm rollback contract bằng transaction stub, không gán nhãn PostgreSQL concurrency cho stub.|
|lich-trinh-vong-doi-dot-hoc.ts|SELECT FOR UPDATE SKIP LOCKED rồi update đợt+audit actor NULL|Owner học tập; chỉ SAP_DIEN_RA/DANG_DIEN_RA, không kích hoạt NHAP, không ghi buổi/roster/result. Scheduler test kiểm chuyển và không chồng chạy, chưa là test hai worker PostgreSQL tranh lock.|

## Storage và vận hành

|Vị trí|Tác động và ranh giới|
|---|---|
|common/private-storage/private-file-storage.service.ts|Chỉ bytes/path/hash, không Prisma. Key UUID+extension, path nằm trong root, đọc từ chối symlink, ghi wx; không sở hữu metadata nghiệp vụ. Hash trước mở stream, không tuyên bố atomic filesystem/DB.|
|ho-so-dang-vien/tai-lieu-ho-so.service.ts và hoc-tap-nghi-quyet/tai-lieu/tai-lieu-hoc-tap.service.ts|Module sở hữu metadata và Permission/Scope; upload ghi bytes trước TX và compensation nếu TX lỗi; tải theo owner/hash; học tập softdelete giữ bytes. Files service/controller tests và profile storage-regression kiểm rollback/đúng MIME/scope; cleanup lỗi vẫn có thể để file mồ côi.|
|ho-so-dang-vien/cap-nhat-ho-so.service.ts|Ảnh staging/tam và chính thức, copy trước approve TX, cleanup sau commit hoặc lỗi. xoaAnh best-effort nuốt lỗi; chưa có reconciliation job đảm bảo không mồ côi. Giữ nguyên lifecycle để bảo toàn hành vi.|
|src/scripts/bootstrap-admin.ts|Chỉ khi account table rỗng, khóa bảng, tạo account/audit; luồng vận hành vượt HTTP có chủ đích. Không chạy để phục vụ nghiệm thu.|
|src/scripts/manage-system-administrator.ts|Quy trình quản trị đặc biệt ghi Role/Permission links/Assignment/audit và kiểm admin cuối; có xác minh operator/approver theo từng operation. Không qua HTTP guard, không tự coi đây là quyền công khai. Chưa có bộ chạy end-to-end CLI cho mọi operation.|
|src/scripts/sync-permissions.ts|Upsert metadata danh mục quyền trong TX, không tự gán Role. Công cụ vận hành; chưa thực thi ở lượt này.|
|src/scripts/initialize-resolution-learning-catalogs.ts|Guard development loopback/name; createMany giá trị danh mục còn thiếu, không sửa giá trị đã có. Khởi tạo app context có thể boot scheduler. Không chạy trên dev để test.|
|src/scripts/initialize-root-organization.ts|Xác minh credential rồi gọi ToChucService qua app context, đi vào transaction owner; có thể boot scheduler. Không bypass session để làm bằng chứng API nghiệm thu.|

## Giới hạn kiểm tra tự động

Checker hiện quét85 file module, chỉ regex receiver prisma/tx/transactionClient, bảy method ghi đã khai báo. Không hiểu alias giaoDich, nested relation, raw SQL write, đường dẫn filesystem, script ngoài modules hoặc lifetime transaction. Fitness fixtures chỉ chứng minh các mẫu được cài, không chứng minh toàn ngôn ngữ TypeScript. Ledger377 là công cụ định vị bổ sung, không mở rộng năng lực checker. Chủ dự án đã chấp nhận có điều kiện giới hạn checker: **Đạt với giới hạn đã được chủ dự án chấp nhận**, bắt buộc review thủ công các đường ghi trên; không phải bao phủ tuyệt đối. Không thêm abstraction cross-module chỉ để che ngoại lệ hoặc chia nhỏ TX.

## Snapshot và quyết định kết thúc

Ledger377 vị trí đã làm mới dòng/excerpt bằng AST tại cùng file, loại operation và vị trí lân cận sau semantic rename; không có vị trí chưa resolve. Snapshot trước ở v1-write-review-ledger-before-closure.tsv. Đây là danh sách ứng viên định vị, không phải verdict ownership tự động; có cả hash.update kỹ thuật và nested property trùng đường gọi, không gọi377 là377 ghi DB độc lập. Traces164 API đã sinh lại từ source cuối. AC-01 chỉ chuyển thời điểm kiểm quyền trước no-op, không thêm đường ghi hay đổi owner/transaction. Symbol renames không đổi delegate/schema/SQL/storage policy. Giới hạn và nghĩa vụ review duy trì trong v1-technical-debt.md (OWN-01/STORE-01); không triển khai storage mới.
