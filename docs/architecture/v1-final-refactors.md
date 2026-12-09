# Phân tách đã thực hiện trong lượt cuối

| Thành phần | Trước | Sau | Căn cứ |
|---|---|---|---|
| Đặt lại mật khẩu tài khoản | CacSheetTaiKhoan.tsx cùng nhiều workflow | tai-khoan/dat-lai-mat-khau/components/DatLaiMatKhauSheet.tsx | State, validation và submit riêng; consumer import trực tiếp. Tại checkpoint tách trước semantic rename, body AST so với HEAD 7d5d9f5 giống hệt sau chuẩn hóa CRLF, SHA256 821ecddff1122532e5c4219a4184382d76d7925909900b6e3ae0daae21fcd32b. Test xác nhận mismatch, submit và reset state. |
| Tìm hồ sơ liên kết tài khoản | Hai effect API trong CacSheetTaiKhoan | quan-ly/hooks/useTimHoSoChuaLienKet.ts | Giữ riêng hai semantics tìm mới/giữ hồ sơ đang liên kết, debounce250ms và cancellation; hai test kiểm phản hồi cũ và merge lựa chọn. |
| HTTP phân quyền | phan-quyen/api/phan-quyen.api.ts | danh-muc-quyen/api, vai-tro/api, phan-cong/api; helper thuần vào services |Tại checkpoint tách trước semantic rename,13 body method emit JS bằng nhau theo AST, chứng cứ v1-authorization-adapter-proof.tsv. Types dùng chung ở miền vì có nhiều workflow consumer. |
| HTTP nhập tài khoản | Adapter miền chứa CRUD và workbook | nhap-du-lieu/api và types riêng; CRUD giữ miền | Adapter CRUD được page tài khoản và hai page phân quyền dùng qua public API thật; không tạo facade dư. Bốn body HTTP nhập giữ nguyên; accounts-import3 test giữ assertion và chuyển mock đúng owner. |
| Biểu mẫu/chi tiết/thu hồi phân công | Nội tuyến PhanCongTaiKhoanPage | phan-cong/components/BieuMauPhanCongSheet, ChiTietPhanCongSheet, ThuHoiPhanCongDialog | Mỗi Sheet có vòng đời state riêng; helpers định dạng/policy UI vào service, type form vào types. Page giữ query/mutation/selection/deep link. |
| Đợt cập nhật hồ sơ | Nội tuyến QuanLyCapNhatHoSoPage | components/TaoDotCapNhatSheet, ChiTietDotCapNhatDialog, DanhSachChoDuyet, TrangThaiVaThongKeCapNhat; services/hien-thi-cap-nhat-ho-so | Form, detail query và review workflow độc lập. Callback filterJump/revision và query keys giữ nguyên. Suite page12 test đi qua component mới giữ nguyên assertion. |
| Feature đơn chức năng | File page/API ở gốc miền | pages/components/api đúng lớp |11 đường chuyển ở v1-final-paths.tsv; router/import/mock cập nhật, URL không đổi. Không thêm nhánh nghiệp vụ giả cho miền chỉ một chức năng. |
| Validation cập nhật hồ sơ Backend | Private chuanHoaThayDoi trong service transaction | chuan-hoa-yeu-cau-cap-nhat.ts | Hàm thuần kiểm allowlist/date/address, không DI/DB/policy; hai test mới lỗi và chuẩn hóa, bảy test update service vẫn đạt. Snapshot/lock/approve/apply/media vẫn cùng service. |

11 body component/function tách từ hai page có bằng chứng hash tại checkpoint trước đổi tên trong v1-component-extraction-proof.tsv. Hash đó là lịch sử, không phải hash body hiện tại sau semantic renames; đọc cùng v1-closure-symbol-decisions.tsv và regression cuối. Không suy hash body là chứng minh toàn bộ UI mọi màn hình đã được kiểm trực quan. Không thay JSX/thuộc tính/CSS có chủ đích; Playwright hiện kiểm3 luồng, chưa bao phủ mọi Sheet vừa chuyển.

## Rà toàn bộ miền và quyết định giữ

|Miền/module|Quyết định cuối lượt và căn cứ|
|---|---|
|Frontend hồ sơ|Danh sách giữ điều phối filter/server pagination/selection; form, import/export, delete và detail sections đã riêng. Detail giữ responsive tabs cùng selection. Avatar/completion/types/API dùng chung đặt tổ tiên thấp nhất có nhiều workflow. Đợt cập nhật đã tách các ranh giới rõ nêu trên.|
|Frontend học tập|Đợt/buổi/điểm danh/thống kê giữ chức năng con trước lớp. Chi tiết buổi phối hợp roster/result/request/window/assignment queries dùng chung ID và invalidation; giữ orchestration, không chia mỗi bảng thành một service. Biểu mẫu buổi có validation và reconcile phụ trách thuần riêng. Thống kê đang phát triển vẫn là placeholder thật, không thêm nghiệp vụ mới.|
|Frontend tài khoản/phân quyền|Ba workflow tài khoản, ba workflow phân quyền; giao diện gọi public API liên miền có consumer thật. Các form create/edit tài khoản dùng cùng schema và submit workflow nên giữ cùng component; tìm kiếm HTTP đã chuyển ra hook.|
|Frontend tổ chức/năm học/xác thực/nhật ký|Một chức năng chính mỗi miền; technical layers pages/api/hooks/types/components theo nội dung. Tổ chức giữ tree selection/query và mutation cùng page vì cùng trạng thái hiệu lực; không chia theo số dòng. Xác thực dùng chung core session, feature chỉ UI.|
|Frontend dashboard/cài đặt/phát triển|Page hoặc thư viện kỹ thuật theo lớp, không tạo thư mục chức năng rỗng hoặc API giả.|
|Backend xác thực|Giữ credential/cookie/session/active Assignment và audit cùng service để bảo toàn thời hạn và transaction. Password hashing đã riêng. Cross-write account xem ownership review.|
|Backend phân quyền|PhanQuyenService giữ Permission+Assignment+Scope trên cùng grant; guard/decorator/catalog và quản trị Role/Assignment riêng. Không hợp nhất helper some tài khoản với every quản trị quyền. Giữ admin cuối và cấp subset trong cùng luồng.|
|Backend tài khoản|Giữ CRUD/credential/link/import orchestration vì liên kết profile/session/admin cuối cùng TX; workbook dùng data-transfer kỹ thuật. Import preview actor/TTL/in-progress liên quan confirm, không tách thành cache service chung.|
|Backend hồ sơ|Mapping cột, chuẩn hóa nhập, sanitizer, chuẩn hóa thay đổi và tài liệu đã riêng. Service chính giữ nested writes/import/export/field permissions; cập nhật giữ snapshot/lock/media compensation. Không tách DAO xuyên TX chỉ để giảm dòng.|
|Backend học tập|Các service điều phối đợt/buổi/roster/assignment, window/public/self, request, manual, finalization, statistics, files, export, security và scheduler theo trách nhiệm hiện tại. Đợt/buổi/roster chung lock và version, giữ service hiện tại; không tạo thêm Nest module/DI cycle.|
|Backend tổ chức/năm học/danh mục/nhật ký|Mỗi service có một invariant chính và audit/Scope riêng; giữ cohesive. Tổ chức cần lịch sử/khóa/cycle cùng transaction. Nhật ký read/preview không thực hiện retention deletion.|
|Backend health/data-transfer/common/infrastructure|Kỹ thuật; giữ độc lập nghiệp vụ và public exports thực sự cần. Không Việt hóa API thư viện hoặc biến owner dữ liệu thành service nhập/xuất chung.|

Không thêm provider hay transaction mới. Đổi tên68 identifier (22+46) ở334 tham chiếu được ghi hai TSV; đây không phải hoàn tất mọi tên nghiệp vụ. Gate cuối FE131, BE371, E2E3,9/9; các giới hạn naming/policy/coverage nằm trong acceptance, không được giấu bằng quyết định giữ service.

## Kết thúc V1.0

Không thêm phân tách máy móc trong lượt đóng. Giữ các quyết định tách/giữ theo trách nhiệm nêu trên; thay đổi cuối là symbol naming và AC-01 đã phê duyệt. Các hash11 body và13 adapter chứng minh checkpoint tách trước semantic renames, không được dùng như hash runtime cuối. Snapshot runtime cuối nằm trong v1-runtime-snapshot.tsv. Các thay đổi JSX/CSS từ công việc giao diện song song được giữ riêng trong handoff, không quy thành đổi UI của structural refactor.
