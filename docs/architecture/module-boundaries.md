# Ranh giới module và quyền sở hữu dữ liệu

## Đối chiếu G4–G7

Ownership ngoài selector Prisma đã rà trong xác thực gồm ghiNhanDangNhapThatBai ở xac-thuc.service.ts. Raw UPDATE tai_khoan_nguoi_dung chỉ điều chỉnh so_lan_dang_nhap_that_bai và khoa_den theo chính sách số lần sai/thời gian khóa, cùng ghi audit trong transaction. Module tài khoản sở hữu hồ sơ tài khoản quản trị; module xác thực điều phối trạng thái bảo vệ đăng nhập và phiên. Đây là ranh giới hiện hành được ghi từ source, cần test cạnh tranh/khóa đồng thời trước khi nghiệm thu toàn bộ ownership. Không dùng năm cặp exception do checker quan sát làm danh sách toàn bộ quyền ghi chéo.

Frontend checker đã kiểm AST import, export, dynamic import literal, alias @/ và relative path, bao gồm layouts phụ thuộc vào features. Import động tính toán, alias bổ sung ngoài @/ và SQL/nested write vẫn cần review theo từng nơi dùng. Fixture có đường relative và dynamic từ layouts/shared để tránh bỏ lọt như bộ regex ban đầu.

Backend hồ sơ đã tách cấu hình cột workbook và helper tiêu đề/bắt buộc sang cot-nhap-ho-so.ts. HoSoDangVienService giữ policy, transaction và preview lifecycle. TaiLieuHoSoService là tên provider hiện tại, constructor injection và các consumer/test đã cập nhật. Không phát sinh transaction boundary mới từ lần tách metadata này.

Tài liệu này ghi nhận module đang tồn tại trong mã nguồn. Cấu trúc thư mục là một phần của ranh giới; hợp đồng công khai, quyền ghi dữ liệu và quy tắc phụ thuộc bên dưới mới xác định trách nhiệm module. Thay đổi hợp đồng hoặc chủ sở hữu cần được cập nhật cùng thay đổi code.

## Backend

Backend là Modular Monolith. `AppModule` lắp các module cấp ứng dụng; module chỉ công bố provider NestJS qua `exports` khi module khác thực sự cần tiêm. Controller là giao diện HTTP, không phải API nội bộ liên module. Cấu hình, Prisma và lưu trữ là hạ tầng, không phụ thuộc ngược vào nghiệp vụ.

| Module hiện tại | Trách nhiệm | Dữ liệu sở hữu / quyền ghi | Hợp đồng và phụ thuộc |
|---|---|---|---|
| `xac-thuc` | Đăng nhập, phiên và đổi mật khẩu | `PhienDangNhap`; thao tác thông tin xác thực trên `TaiKhoanNguoiDung` theo luồng xác thực | Công bố guard, service xác thực và băm mật khẩu; phụ thuộc database/config |
| `phan-quyen` | Kiểm tra Permission/Assignment/Scope, quản trị vai trò và danh mục quyền | `VaiTro`, `Quyen`, `VaiTroQuyen`, `PhanCongVaiTro`, `PhamViDonVi` | Công bố `PhanQuyenService`, guard và module xác thực theo nhu cầu injection; không để module nghiệp vụ tự tính lại Scope |
| `tai-khoan` | Quản lý tài khoản và nhập tài khoản | Tạo/cập nhật/xóa `TaiKhoanNguoiDung` và audit tương ứng | Phụ thuộc `xac-thuc`, `phan-quyen`, `data-transfer` và hồ sơ qua truy vấn/điều phối hiện hữu |
| `to-chuc` | Cây đơn vị, quan hệ và lịch sử đơn vị | `DonViToChuc`, `LichSuTenDonVi`, `LichSuQuanHeDonVi` | Phụ thuộc `phan-quyen` để bảo vệ API; là nguồn cây tổ chức cho các module khác |
| `ho-so-dang-vien` | Hồ sơ, dữ liệu liên quan hồ sơ, tài liệu và quy trình cập nhật hồ sơ | `HoSoDangVien`, thông tin cá nhân/địa chỉ/sinh viên, quá trình Đảng, lịch sử đơn vị, chức vụ, đào tạo, tài liệu; `DotCapNhatHoSo`, `YeuCauCapNhatHoSo` | Phụ thuộc `xac-thuc`, `phan-quyen`, `data-transfer`, `private-storage`; transaction hồ sơ và yêu cầu cập nhật do module này điều phối |
| `nam-hoc` | Danh mục năm học | `NamHoc` | Phụ thuộc `xac-thuc` và `phan-quyen` |
| `cau-hinh-he-thong` | Danh mục nghiệp vụ dùng chung | `NhomDanhMucNghiepVu`, `GiaTriDanhMucNghiepVu` | Phụ thuộc `phan-quyen`; công bố dịch vụ đọc danh mục cho module cần thiết |
| `hoc-tap-nghi-quyet` | Đợt/buổi học, danh sách, phân công, điểm danh, chốt, yêu cầu, thống kê cá nhân, tệp và xuất | `DotHocNghiQuyet`, phạm vi, `BuoiHocNghiQuyet`, roster, phân công nhiệm vụ, cửa sổ/cấu hình điểm danh, yêu cầu/kết quả/chốt/lịch sử, bộ đếm công khai, tệp học tập | Phụ thuộc `phan-quyen`, catalog, `data-transfer`, `private-storage`; scheduler thuộc vòng đời module; giao dịch liên bảng do module này điều phối |
| `nhat-ky-he-thong` | Tra cứu nhật ký có kiểm soát | Không sở hữu phát sinh ghi; đọc `NhatKyKiemToan` theo Permission + Scope | Phụ thuộc `xac-thuc`/`phan-quyen`; ghi audit vẫn thuộc luồng nghiệp vụ phát sinh |
| `health` | Tình trạng sẵn sàng ứng dụng và database | Không sở hữu dữ liệu nghiệp vụ | Chỉ phụ thuộc health-check kỹ thuật |
| `data-transfer` | Kỹ thuật workbook dùng chung | Không ghi bảng nghiệp vụ | Module nghiệp vụ giữ mapping, validation, Permission/Scope và xác nhận dữ liệu |

`PrismaService` hiện được chia sẻ toàn ứng dụng. Đây không phải quyền sở hữu chung: module sở hữu nghiệp vụ phải thực hiện ghi; truy vấn đọc liên module chỉ dùng để tích hợp, kiểm tra điều kiện hoặc tổng hợp và phải nêu rõ trong service/transaction. Audit append-only không được sửa/xóa bởi các module truy vấn.

### Đánh giá service có nhiều trách nhiệm

Đánh giá dưới đây dựa trên method, constructor/provider, Prisma selectors và transaction trong code; dòng chỉ là thông tin định vị, không phải ngưỡng tách. Các service thuộc cùng module sở hữu model nghiệp vụ; các ngoại lệ ghi chéo nằm ở mục Data Ownership.

| Service (dòng) | Trách nhiệm/nhóm phương thức | Dependency | Transaction boundary và data owner | Khả năng/định quyết định |
|---|---|---|---|---|
| `HoSoDangVienService` (951) | Import preview/xác nhận (`taoMauNhap`, `kiemTraNhap`, `capNhatNgaySinhHoatNhap`, `xacNhanNhap`); export cấu hình/xuất; tra cứu/danh sách/chi tiết; profile CRUD, quá trình/đào tạo/lịch sử; archive/delete. File đã tách sang `TaiLieuHoSoService`. | Prisma, `PhanQuyenService`, `BamMatKhauService`, `DataTransferService`; preview state nằm trong service. | Import xác nhận và tạo hồ sơ chạy transaction gồm hồ sơ, audit, và tùy chọn tài khoản liên kết; archive thu hồi Assignment/session và đổi account state. Owner chính là `ho-so-dang-vien`; có cross-write đã ghi exception. | Có thể tách adapter workbook thành service nội bộ khi transaction callback/public contract được thiết kế; giữ hiện trạng ở đợt này để không đổi nguyên tử import/delete, Permission/Scope hoặc audit. |
| `YeuCauCapNhatHoSoService` (676) | Quản lý đợt cập nhật; yêu cầu cá nhân; danh sách duyệt; duyệt/từ chối/hủy; ảnh tạm/chính thức; snapshot/áp dụng thay đổi. | Prisma, Permission/Scope, private storage. | Duyệt áp dụng profile fields, lịch sử, tài liệu và audit trong một transaction; file staging/promotion nằm trong cùng lifecycle hồ sơ. Owner `ho-so-dang-vien`. | Có thể tách query đợt khỏi request workflow; chưa tách vì mỗi nhóm đang gọi chung policy và media/transaction helpers, chưa có regression suite độc lập đủ phủ từng cạnh. |
| `HocTapNghiQuyetService` (660) | Đợt; roster và lịch sử roster; buổi; phân công nhiệm vụ. Điểm danh, chốt, export, tệp, cá nhân, thống kê đã có service riêng. | Prisma, `PhanQuyenService`, catalog; đồng bộ roster và lịch sử. | Nhiều thao tác khóa buổi/đợt và sửa roster, snapshot/lịch sử/audit trong transaction. Owner `hoc-tap-nghi-quyet`. | Có ranh giới tiềm năng giữa đợt, buổi/roster, phân công; giữ nguyên đến khi transaction, Scope-per-resource và scheduler được kiểm tra cho từng method; không tách theo số dòng. |
| `TaiKhoanService` (610) | Search/detail/history, CRUD/status, link profile, import preview/confirm, template/error workbook; password hash và `importSessions`/`importsInProgress`. | Prisma, `PhanQuyenService`, password hashing, `DataTransferService`. | Import xác nhận atomic; đổi trạng thái/mật khẩu thu hồi session; link/unlink cập nhật account/profile có audit trong transaction. Owner `tai-khoan`; profile/session ghi chéo có ngoại lệ được liệt kê. | Có thể tách import orchestration khi state hết hạn/idempotency và account policy có contract kiểm thử riêng; hiện giữ do last-system-administrator guard và transaction phụ thuộc cùng policy. |
| `QuanTriPhanQuyenService` (419) | Role/catalog/Permission matrix; tài khoản trong Scope; create/edit/revoke Assignment; history/audit; các helper quản trị cuối cùng và cây đơn vị. | Prisma, `PhanQuyenService` để kiểm tra policy/Scope. | Matrix ghi `VaiTro`/`VaiTroQuyen`; Assignment ghi `PhanCongVaiTro`/`PhamViDonVi`; transaction giữ Scope độc lập, audit và chính sách quản trị viên cuối cùng. Owner `phan-quyen`. | Role management và Assignment management là ứng viên tách rõ nhất; chưa tách vì guard policy và phép kiểm tra chéo quyền được cấp đang dùng chung. Cần test tất cả loại Scope trước khi thay provider. |
| `VanHanhDiemDanhService` (283) | Cửa sổ điểm danh, QR/token, public form/request, rate limit và state của buổi. Các workflow manual/finalization/request/export được tách provider. | Prisma, `PhanQuyenService`, `BaoMatDiemDanhService`, rate-limit middleware. | Cập nhật cửa sổ/token/idempotency có transaction và policy thời điểm; owner `hoc-tap-nghi-quyet`. | Ranh giới HTTP/public vs security đã có lớp dịch vụ/middleware; không tách thêm khi chưa có test đồng bộ về token version, idempotency và rate-limit. |

### Rà soát Frontend page/component lớn

Các dòng lấy từ code hiện tại; việc chưa tách tiếp là quyết định bảo toàn giao diện và callback/data flow, không đồng nghĩa component đã đạt độ nhỏ tối ưu.

| File | Trách nhiệm hiện tại | Quyết định |
|---|---|---|
| `DanhSachHoSoDangVienPage.tsx` (510 dòng) | Điều phối permission-aware query/filter/pagination, state bảng và mở form/import/export; form, import/export dialogs, hooks, avatar/detail sections đã nằm ở component/hook riêng. | Giữ page làm orchestrator; phần còn lại là phối hợp state lọc/server query và selection, cần test hành vi tìm kiếm/phân trang/Scope trước khi trích state hook. |
| `QuanLyCapNhatHoSoPage.tsx` | Điều phối đợt, filter/selection/deep link và mutation; form/detail/review đã chuyển components. | Đã tách TaoDotCapNhatSheet, ChiTietDotCapNhatDialog, DanhSachChoDuyet và helper hiển thị; giữ page phối hợp trạng thái. |
| `PhanCongTaiKhoanPage.tsx` | Query tài khoản/Assignment, lọc, selection/deep link và mutation. | Đã tách BieuMauPhanCongSheet, ChiTietPhanCongSheet, ThuHoiPhanCongDialog; helper/types ở lớp sở hữu. |
| `BieuMauHoSoSheet.tsx` (343 dòng), `CacSheetTaiKhoan.tsx` (280 dòng), `BieuMauBuoiHoc.tsx` (254 dòng) | Form/Sheet nghiệp vụ có trách nhiệm riêng, validation và callbacks tập trung. | Đã đặt trong `components/`; không chia nhỏ hơn vì chưa có trách nhiệm độc lập hoặc consumer tái sử dụng được chứng minh. |

Các lần phân tách tiếp theo phải chuyển method theo nhóm nhỏ, giữ controller route và provider token/contract ổn định, rồi chạy test service/controller liên quan trước khi tiếp tục.

### Luồng phụ thuộc đã kiểm kê

`AppModule` lắp ghép các module độc lập. `phan-quyen` dựa vào `xac-thuc` để xác định actor; `tai-khoan`, `ho-so-dang-vien`, `nam-hoc`, `to-chuc`, `cau-hinh-he-thong`, `nhat-ky-he-thong` dùng xác thực/phân quyền theo endpoint; `hoc-tap-nghi-quyet` dùng phân quyền, danh mục và hạ tầng nhập/xuất/lưu trữ. `data-transfer`, `private-storage`, database, config và logging không được phụ thuộc module nghiệp vụ.

Danh sách module và provider thực tế nằm tại `backend/src/app.module.ts` và các `*.module.ts`. Mọi thay đổi dependency cần đối chiếu providers/imports/exports ở đó; không coi bảng này là bằng chứng tự động rằng mọi ranh giới đã được enforce.

### Ma trận dependency được phép

Đây là allowlist theo `imports` trong module Nest hiện tại; dependency vào database/config là hạ tầng. Không thêm cạnh mới nếu chưa cập nhật ma trận này cùng module metadata và public API.

| Consumer | Module/provider được phép | Mục đích |
|---|---|---|
| `phan-quyen` | `xac-thuc`, database | Lấy actor phiên và kiểm tra/gán Permission, Assignment, Scope |
| `tai-khoan` | `xac-thuc`, `phan-quyen`, `data-transfer`, database | Xác thực, kiểm tra phạm vi, workbook nhập và quản lý tài khoản |
| `ho-so-dang-vien` | `xac-thuc`, `phan-quyen`, `data-transfer`, `private-storage`, database | Actor/Scope, nhập xuất, tài liệu hồ sơ và giao dịch hồ sơ |
| `to-chuc` | `xac-thuc`, `phan-quyen`, database | Bảo vệ API cây tổ chức theo Scope |
| `nam-hoc` | `xac-thuc`, `phan-quyen`, database | Bảo vệ danh mục năm học |
| `cau-hinh-he-thong` | `xac-thuc`, `phan-quyen`, database | Quản lý danh mục nghiệp vụ |
| `hoc-tap-nghi-quyet` | `phan-quyen`, `cau-hinh-he-thong`, `data-transfer`, `private-storage`, database | Scope, catalog, xuất và tài liệu học tập |
| `nhat-ky-he-thong` | `xac-thuc`, `phan-quyen`, database | Tra cứu audit theo quyền/phạm vi |
| `health` | health-check, database | Readiness kỹ thuật |
| `data-transfer`, `private-storage` | thư viện/hạ tầng kỹ thuật | Không phụ thuộc module nghiệp vụ và không tự ghi bảng nghiệp vụ |

**Public API Backend:** chỉ dùng `index.ts` tại `xac-thuc`, `phan-quyen`, `cau-hinh-he-thong`, `data-transfer` và `common/private-storage` khi cần cross-module import; danh sách export có hiệu lực nằm trực tiếp trong các entry point đó. `tai-khoan`, `ho-so-dang-vien`, `to-chuc`, `nam-hoc`, `hoc-tap-nghi-quyet`, `nhat-ky-he-thong` chưa công bố service nghiệp vụ cho consumer khác; không import sâu provider của chúng.

**Data ownership/read-write exceptions:** việc đối chiếu các selector Prisma ghi trực tiếp phát hiện một số giao dịch hiện ghi chéo module. Các ngoại lệ này đang được giữ nguyên để bảo toàn tính nguyên tử; chúng là nợ kiến trúc cần chuyển qua hợp đồng điều phối nội bộ khi có thể làm an toàn, không phải quyền sở hữu chung.

| Module thực hiện ghi | Model thuộc module khác | Luồng và ranh giới giao dịch |
|---|---|---|
| `ho-so-dang-vien` | `TaiKhoanNguoiDung` | Import hồ sơ tùy chọn tạo tài khoản đã liên kết trong cùng transaction. |
| `ho-so-dang-vien` | `PhanCongVaiTro`, `PhienDangNhap` | Vô hiệu hóa hồ sơ thu hồi Assignment và session liên quan trong cùng transaction. |
| `tai-khoan` | `HoSoDangVien` | Liên kết/hủy liên kết hồ sơ do thao tác quản lý tài khoản điều phối. |
| `tai-khoan` | `PhienDangNhap` | Đổi trạng thái/mật khẩu tài khoản thu hồi session trong cùng transaction. |

`PhienDangNhap` do `xac-thuc` sở hữu; các giao dịch thu hồi được điều phối bởi luồng tài khoản/hồ sơ để bảo toàn hiệu lực tài khoản. `NhatKyKiemToan` là append-only: use case ghi phát sinh append record; `nhat-ky-he-thong` chỉ truy vấn. Đọc xuyên module hiện gồm `tai-khoan` đọc hồ sơ để xác thực liên kết; `ho-so-dang-vien` đọc tài khoản/đơn vị; `hoc-tap-nghi-quyet` đọc tài khoản, hồ sơ, tổ chức, năm học và danh mục để lập roster/phạm vi.

`backend/scripts/check-data-ownership.mjs` đối chiếu các lời gọi ghi Prisma trực tiếp trên selector `prisma`, `this.prisma`, `tx` và `transactionClient`; 5 cặp module/model ghi chéo hiện tại được khai báo trong allowlist có lý do. Fitness fixture xác nhận owner write/audit append hợp lệ và từ chối cross-owner write ngoài allowlist. Bộ quét không chứng minh các nested relation writes hay mọi alias tùy ý; trước thay đổi nghiệp vụ vẫn phải rà transaction và Prisma input của luồng cụ thể. Không thêm ngoại lệ mới chỉ để checker pass.

**API/Permission/Scope inventory:** `docs/architecture/api-contract-inventory.md` được sinh từ 164 HTTP method decorators bằng `npm run api:inventory`; ghi controller, prefix/path, handler, parameters/DTO, guard metadata, Permission decorator nếu có, HTTP success status và dấu vết output. Source review164/164 đã nối theo method/path trong v1-api-review-index.md, cùng typed traces và DTO validation; kiểm thử HTTP mọi nhánh vẫn có giới hạn ở v1-permission-scope-matrix.md. Các ô placeholder của generator không phản ánh trạng thái review thủ công. Nên dùng AST inventory làm chỉ mục rà soát, không xem là nghiệm thu API contract.

## Frontend

`app` lắp route và provider. `core` cung cấp HTTP/session/route guard; `layouts` điều phối khung; `shared` cung cấp UI không nghiệp vụ; feature sở hữu API adapter, kiểu miền và giao diện theo nghiệp vụ.

| Feature | Trách nhiệm và dữ liệu/API nghiệp vụ | Public API hiện dùng liên feature |
|---|---|---|
| `tai-khoan` | Quản lý tài khoản | `taiKhoanApi`, `TaiKhoan`, `StatusBadge` tại `features/tai-khoan/index.ts` |
| `phan-quyen` | Vai trò, danh mục quyền, Assignment và Scope | Chỉ tiêu thụ public API Tài khoản cho thông tin tài khoản |
| `ho-so-dang-vien/quan-ly-ho-so` | Quản trị hồ sơ, tài liệu, nhập/xuất | Hợp đồng miền tại `features/ho-so-dang-vien/index.ts` |
| `ho-so-dang-vien/ho-so-ca-nhan` | Luồng người dùng xem và đề nghị cập nhật hồ sơ của mình | Dùng hợp đồng miền và type đợt/yêu cầu cập nhật |
| `ho-so-dang-vien/cap-nhat-ho-so` | Đợt và yêu cầu cập nhật | Type được công bố nội bộ tại `features/ho-so-dang-vien/cap-nhat-ho-so/index.ts` |
| `hoc-tap-nghi-quyet` | Đợt, buổi, điểm danh, tệp và thống kê học tập | Chưa có phụ thuộc liên feature được ghi nhận |
| `xac-thuc` | Đăng nhập và đổi mật khẩu | Router lắp trang; core không import giao diện feature |
| `to-chuc`, `nam-hoc`, `nhat-ky-he-thong`, `bang-dieu-khien`, `cai-dat`, `phat-trien` | Chức năng tương ứng | Chỉ công bố API khi feature khác cần dùng; không deep-import nội bộ |

### Quy tắc dependency tự động

Chạy `npm run architecture:check` trong `frontend/` và `backend/`. Frontend kiểm tra:

- `core` và `shared` không import feature.
- Feature chỉ import feature khác qua entry point `@/features/<feature>`.
- Chu trình dependency giữa feature.

`app` được phép import trang feature để lắp route. Kiểm tra tĩnh không chứng minh quyền dữ liệu, tính đúng của Permission/Scope hoặc toàn bộ alias tương đối; các nội dung đó cần review theo backend và hợp đồng API.

Feature `hoc-tap-nghi-quyet` được chia tiếp thành `dot-hoc/`, `buoi-hoc/`, `diem-danh/` và `thong-ke/`; mỗi nhóm giữ các lớp `api/`, `components/`, `pages/`, `services/`, `types/` chỉ khi có nội dung. Feature hồ sơ đã có ba chức năng con với lớp kỹ thuật riêng. Tài khoản có quan-ly/nhap-du-lieu/dat-lai-mat-khau; phân quyền có danh-muc-quyen/vai-tro/phan-cong. Adapter/types đặt ở tổ tiên chung chỉ khi có nhiều consumer thật. Xem v1-final-refactors.md và source-tree.md cho quyết định cuối.

Backend kiểm tra controller không truy cập Prisma trực tiếp, không dùng `forwardRef` mặc định, infrastructure không phụ thuộc module nghiệp vụ, consumer không deep-import file của module khác và đồ thị `imports` của Nest module không có chu trình. Đây là kiểm tra nền tảng; provider graph, quyền ghi theo bảng, transaction và Scope vẫn cần review/test nghiệp vụ.

## Ánh xạ đường dẫn của đợt refactor

| Trước | Sau | Trách nhiệm |
|---|---|---|
| `frontend/src/features/{member-profiles/management,my-profile,profile-updates}/` | `frontend/src/features/ho-so-dang-vien/{quan-ly-ho-so,ho-so-ca-nhan,cap-nhat-ho-so}/` | Ba chức năng con của miền hồ sơ |
| `frontend/src/features/hoc-tap-nghi-quyet/{api,components,pages,services,types}/` | `frontend/src/features/hoc-tap-nghi-quyet/{dot-hoc,buoi-hoc,diem-danh,thong-ke}/<layer>/` | Chuyển page/API/component/service/type vào chức năng con tương ứng; chỉ đổi import path |
| `backend/src/modules/resolution-learning/` | `backend/src/modules/hoc-tap-nghi-quyet/{dot-hoc,diem-danh,tai-lieu,hoc-tap-ca-nhan,thong-ke}/` | Nhóm chức năng con; module gốc sở hữu controller/provider và giao dịch |
| `backend/src/modules/{accounts,auth,authorization,member-profiles,organizations,school-years,system-settings,system-logs}/` | Các module tương ứng tên Việt hóa dưới `backend/src/modules/` | Giữ nguyên API contract, Permission, Scope và dữ liệu |
| File nghiệp vụ Backend tiếng Anh trong các miền trên | Tên tiếng Việt không dấu, giữ suffix NestJS | Import, test, scripts và tài liệu được cập nhật; không đổi hợp đồng ngoài |

So sánh trước/sau ở giai đoạn 2 xác nhận 164 HTTP method decorators Backend và 31 route entry Frontend bằng nhau (0 khác biệt). Báo cáo giai đoạn 1 đếm 180 dòng khai báo route vì đã cộng 16 `@Controller(...)` prefix decorators vào 164 decorator HTTP; chúng không phải 16 endpoint bổ sung. Schema và migrations không đổi. Kiểm tra contract chi tiết theo endpoint hiện còn mở; không coi số lượng decorator là xác minh request/response/Permission/Scope.

## Thuật ngữ nghiệp vụ

| Thuật ngữ | Cách gọi thống nhất |
|---|---|
| Account | Tài khoản |
| Authentication | Xác thực |
| Authorization | Phân quyền |
| Member Profile | Hồ sơ đảng viên |
| Personal Profile | Hồ sơ cá nhân |
| Profile Update | Cập nhật hồ sơ |
| Organization | Tổ chức |
| Campaign | Đợt học |
| Learning Session | Buổi học |
| Authentication Session | Phiên đăng nhập |
| Roster | Danh sách tham gia |
| Attendance | Điểm danh |
| Attendance Request | Yêu cầu điểm danh |
| Finalization | Chốt điểm danh |
| Permission / Role / Assignment / Scope | Quyền / Vai trò / Gán quyền / Phạm vi |
| Audit Log / System Log | Nhật ký kiểm toán / Nhật ký hệ thống |
| Business Catalog | Danh mục nghiệp vụ |
| Import / Export | Nhập dữ liệu / Xuất dữ liệu |

Tên code và thư mục vẫn theo quy ước repository; thuật ngữ này chuẩn hóa nội dung tài liệu và thảo luận nghiệp vụ, không cho phép đổi route/schema/contract trong structural refactor; tên source nghiệp vụ tuân ADR-0001.

## Đối chiếu cuối lượt

Quyết định giữ/tách theo mọi miền ở [v1-final-refactors.md](v1-final-refactors.md). Ownership có thêm ngoại lệ xác thực ghi tài khoản qua giaoDich/raw SQL mà checker chưa bắt, cùng nested/storage/scheduler/scripts ở [v1-ownership-review.md](v1-ownership-review.md). Không chỉ có năm cặp regex allowlist. Permission/Scope/source review không thay bằng route preservation; đọc [ma trận](v1-permission-scope-matrix.md) và AC-01/02/03.
