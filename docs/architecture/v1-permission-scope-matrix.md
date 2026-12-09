# Ma trận Permission, Assignment và Scope

Đối chiếu source ngày 2026-12-09; Permission chính xác và điều kiện phụ theo từng endpoint ở [sổ164 API](v1-api-review-index.md), [review60 API nền](g5-api-reviewed.md), [44 hồ sơ](v1-profile-api-review.md), [60 học tập](v1-learning-api-review.md). Không suy quyền từ tên method, không dùng chỉ số164 để tuyên bố đã kiểm thử164×4×mọi nhánh. Đây là ma trận hành vi source theo hành động, kèm tầng bằng chứng và khoảng trống.

Mọi ô cho phép đều còn cần **đúng Permission trên chính Assignment đang chọn**, Assignment/Role/account còn hiệu lực và các điều kiện nghiệp vụ. Cây xét quan hệ hiệu lực; chỉ định không tự bao gồm con; toàn hệ thống không bỏ qua validation/state/version. Assignment hết hạn/thu hồi không còn cung cấp Permission. CA_NHAN không tự trở thành đơn vị hoặc toàn hệ thống. API kỹ thuật không yêu cầu Assignment không được gán nhãn thất bại khi không có Assignment.

## Hành vi hiện hành

|Hành động / source điều kiện|CA_NHAN|CAY_DON_VI|DON_VI_CHI_DINH|TOAN_HE_THONG|
|---|---|---|---|---|
|Health public|Không dùng|Không dùng|Không dùng|Không dùng|
|Login/logout; đọc/cập nhật tài khoản của phiên/đổi mật khẩu|Không dùng Scope RBAC; credential/cookie/Origin theo route|Tương tự|Tương tự|Tương tự|
|Chọn Assignment đang hoạt động|Chỉ Assignment thuộc actor/còn hiệu lực|Tương tự|Tương tự|Tương tự|
|Tổ chức list/tree: layDonViTrongPhamVi|Tập đơn vị rỗng dù có Permission|Đơn vị gốc và cây con hiệu lực|Đúng đơn vị đã chỉ định|Toàn tập|
|Tổ chức detail/history/edit/delete/đổi tên/đổi cha|Không có target hồ sơ nên không bao phủ|Target trong cây; đổi cha cần cả hai target|Target đúng tập; đổi cha cần cả hai|Cho phép theo Permission/invariant|
|Tổ chức tạo có cha / tạo root|Không bao phủ|Cha trong cây; root target rỗng bị từ chối|Cha đúng tập; root bị từ chối|Có quyền tạo; invariant một root|
|Tổ chức status thay đổi|Không bao phủ|Target trong cây|Target đúng tập|Cho phép theo Permission|
|Tổ chức status không đổi — AC-01 đã sửa|Từ chối403 ngoài Scope|Permission đúng và target trong cây: trả before, không ghi/audit|Permission đúng và đúng đơn vị chỉ định: trả before, không ghi/audit|Có Permission: trả before, không ghi/audit|
|Năm học CRUD: kiemTraQuyenDanhMucNamHoc|Từ chối|Được thao tác danh mục chung|Được thao tác danh mục chung|Được thao tác danh mục chung|
|Danh mục nghiệp vụ đọc|Từ chối|Cho phép|Cho phép|Cho phép|
|Danh mục nghiệp vụ tạo/sửa — AC-02|Từ chối|Từ chối hiện tại, cần căn cứ policy|Từ chối hiện tại, cần căn cứ policy|Cho phép|
|Nhật ký hệ thống và lịch sử account/Assignment đặc biệt|Từ chối policy quản trị|Từ chối policy quản trị|Từ chối policy quản trị|Chỉ Role hệ thống đúng mã và đủ Permission; không chỉ tên Role|
|Danh mục quyền/vai trò; tạo/sửa/xóa vai trò thường: kiemTraCoTheCap không target|Có Permission hiện hành thì qua bước kiểm này; còn invariant Role|Tương tự|Tương tự|Tương tự; không tự nhận quyền của Role hệ thống|
|Gán/sửa/thu hồi Assignment: kiemTraCoTheCap có target|Không có đơn vị bao phủ target|Mọi đơn vị target trong cây|Chỉ target DON_VI_CHI_DINH và mọi đơn vị nằm trong nguồn|Bao phủ target theo policy; vẫn cấm self/Role hệ thống và đích CA_NHAN/TOAN_HE_THONG trong tạo/sửa|
|Danh sách Assignment, kể cả cua-toi|Qua quyền xem rồi lọc không có target tổ chức được bao phủ|Hàng có toàn bộ target trong cây|Chỉ hàng target chỉ định có toàn bộ tập nằm trong nguồn|Hàng được xem theo quyền|
|Ma trận quyền Role: kiemTraCoTheSuaQuyenVaiTro|Role không có Assignment có thể thỏa every rỗng; không mặc định cho phép Role đã có Assignment|Bao phủ mọi Assignment đang dùng Role theo query thực tế, kể cả lịch sử|Tương tự; target cây không được coi thành chỉ định|Bao phủ mọi target, kiểm quyền cấp/Role hệ thống riêng|
|Tài khoản list/detail: layDonViTrongPhamVi + layTaiKhoanTrongDonVi|List không có đơn vị; detail ngoài tập404|Account liên kết membership hoặc Assignment trong cây|Account đích có giao đơn vị theo helper some, khác every của phân quyền|Toàn tập; thông tin nhạy cảm cần quyền riêng|
|Tài khoản tạo/sửa/status/link/delete: kiemTra({},...) — AC-03|Từ chối bước quyền target rỗng|Từ chối trước kiểm account scope|Từ chối trước kiểm account scope|Qua bước quyền, còn target/profile/invariant|
|Nhập tài khoản/hồ sơ: kiemTraQuyenDuocPhanCong, kiểm từng dòng|Template/báo cáo không resource có thể qua Permission; linked/đơn vị vẫn phải qua target. Không coi cả workflow được phép|Mỗi target dòng trong cây|Mỗi target dòng đúng tập|Toàn target; recheck lúc confirm|
|Hồ sơ list/filter/danh mục đơn vị|Scope đơn vị rỗng; không tự chuyển list thành hồ sơ của mình|Membership hiện tại trong cây|Membership hiện tại đúng tập|Toàn tập; field-sensitive kiểm riêng|
|Hồ sơ detail/history/tài liệu/ảnh/update/delete có target maHoSo|Chỉ hồ sơ liên kết actor|Membership hiện tại của hồ sơ được cây bao phủ|Membership hiện tại có đơn vị chỉ định phù hợp|Toàn target; cần từng Permission field/action|
|Hồ sơ POST tạo mới — AC-03|Từ chối guard target rỗng|Từ chối guard trước service maChiBo|Từ chối guard trước service maChiBo|Guard qua rồi service kiểm Permission/đơn vị/tài khoản|
|Hồ sơ cua-toi và đề nghị cập nhật của mình|Resolve hồ sơ từ account, đúng Permission, đúng requester/window|Có thể qua kiemTra trên chính hồ sơ nếu membership thuộc cây; không áp policy CA_NHAN-only của học tập|Tương tự với đơn vị chỉ định|Tương tự, vẫn là hồ sơ của actor|
|Đợt cập nhật hồ sơ list/danh mục đơn vị|Tập đơn vị rỗng|Chi bộ trong cây|Chi bộ đúng tập|Có thêm đợt global|
|Tạo/sửa/kích hoạt/kết thúc/xóa đợt cập nhật hồ sơ|Không bao phủ unit/global target|Đợt có đơn vị trong cây; không global|Đợt có đơn vị đúng tập; không global|Đợt đơn vị/global, còn state/overlap|
|Review cập nhật hồ sơ list/statistics|Không sinh đơn vị quản trị; kiểm query cụ thể trong review|Lọc maDonViDuyet theo grant list/decide|Lọc đúng đơn vị grant|Toàn tập cấp quyền|
|Duyệt/từ chối cập nhật hồ sơ|Không bao phủ maDonViDuyet|Đơn vị duyệt trong cây|Đơn vị duyệt đúng tập|Toàn tập; tự duyệt được duyệt trước đây, tự từ chối bị cấm theo source|
|Xuất hồ sơ|Không tự cấp tập hồ sơ; fields/mode/Permission theo service|Rows theo đơn vị; mỗi field kiểm target hồ sơ|Tương tự đúng tập|Rows toàn tập; vẫn Permission từng field|
|Học tập đợt/buổi list, detail buổi|U rỗng: list rỗng/detail không thấy|Giao scope tài nguyên với cây; lọc scope trả về|Giao đúng tập, không tự mở rộng cây|Toàn tập; đợt cha/tệp cần Permission riêng|
|Detail đợt; tạo/sửa/chuyển trạng thái đợt/buổi; quản lý roster/phân công; window/QR/link; tệp|Có Permission nhưng U rỗng không phủ tài nguyên có đơn vị|Phải phủ toàn tập đơn vị của tài nguyên, có nhánh hợp cũ/mới/cha/roster|Tương tự toàn tập thuộc đơn vị chỉ định|Phủ toàn tập, vẫn state/version/kênh/permission|
|Roster list/history|U rỗng lọc không có hàng|Snapshot Chi bộ/Tổ thuộc cây, JSON trước/sau cho history|Đúng snapshot chỉ định|Toàn snapshot; kết quả cần thêm quyền riêng|
|Request điểm danh list/detail/xác minh/duyệt/từ chối/xóa|Không có đơn vị request được bao phủ|Đơn vị đối chiếu và ứng viên phải thuộc scope buổi lẫn cây|Tương tự đúng tập|Toàn target trong scope buổi; state/roster/version riêng|
|Manual result đơn/lô/sau chốt|Không phủ Chi bộ snapshot|Chi bộ snapshot thuộc buổi và cây, kiểm từng dòng|Chi bộ snapshot đúng tập, kiểm từng dòng|Toàn target; không bỏ version/pending/chốt|
|Chốt preview/commit/xem bản chốt|Với roster có đơn vị: từ chối; every rỗng cần xét riêng|Phủ mọi Chi bộ roster hoặc snapshot chốt|Phủ mọi Chi bộ roster hoặc snapshot chốt|Phủ toàn tập, buổi kết thúc/chưa chốt/no pending/digest|
|Kết quả/history list|Không có hàng được phủ|Giao scope buổi với cây rồi lọc snapshot|Giao đúng tập rồi lọc snapshot|Toàn target trong buổi|
|Lịch/lịch sử/chi tiết học tập cá nhân và tự điểm danh|**Bắt buộc A=CA_NHAN**, P duy nhất, đủ Permission và roster/token khi điểm danh|Từ chối dù cùng Permission|Từ chối dù cùng Permission|Từ chối dù cùng Permission|
|Thống kê học tập|Từ chối U rỗng|Giao đợt/buổi; SQL snapshot trong cây|SQL snapshot đúng tập|Toàn tập; buổi hủy không vào aggregate|
|Xuất học tập|Từ chối U rỗng|Roster snapshot trong cây, field Scope và membership hiện tại kiểm riêng|Đúng tập chỉ định, field Scope kiểm riêng|Toàn tập nhưng vẫn Permission từng field|
|Hai API điểm danh công khai|Không dùng Assignment; capability token ký, hạn/nonce/bucket/version/window/kênh và rate limit|Không dùng|Không dùng|Không dùng|

Các điều kiện tập rỗng không được bỏ qua khi đọc bảng. Một số helper every không tự reject danh sách rỗng; dữ liệu được tạo hợp lệ thường có scope, nhưng đó không phải bằng chứng mọi hàng lịch sử/malformed đều được bảo vệ. Không âm thầm sửa thành deny hoặc allow khác policy hiện tại.

## Bằng chứng kiểm thử và giới hạn

|Tầng|Bằng chứng thực tế|Không chứng minh|
|---|---|---|
|PostgreSQL + phiên thật|authorization.postgres.integration.spec.ts: bốn Scope, đúng Permission/hồ sơ, sai Permission, cây con, ngoài cây, chỉ định không bao con, toàn hệ thống, cá nhân không đọc hồ sơ khác; Assignment hết hạn/thu hồi và khôi phục; login/chọn Assignment qua HTTP thật|Không thay thế test hành động từng module; kiểm core service thực thi SQL trên DB thật sau chọn phiên, không phải 164 endpoint HTTP.|
|HTTP năm học thật|school-years.http.integration.spec.ts: chưa login401, login/cookie/chọn Assignment, ba Scope tổ chức200, CA_NHAN403|Chỉ luồng đọc danh mục, không chứng minh ghi/constraint mọi route.|
|AC-01 HTTP thật sau sửa|authorization.postgres.integration.spec.ts: CA_NHAN GET/PATCH ngoài Scope403; no-op và đổi trạng thái thành công cho ba Scope tổ chức, exact response/DB/audit; thiếu Permission, ngoài Scope, Assignment hết hạn/thu hồi403, không phiên/cookie sai/phiên hết hạn401, không ghi/audit|12 test của file gồm4 core Scope và8 AC-01; không thay HTTP matrix mọi module. Nhánh khôi phục có unit riêng.|
|Core unit|authorization.service.spec.ts: cùng Assignment, chuyển Assignment, không hợp nhất grants, loại Scope, role/system policy, membership và truy vấn thời hạn|Một số ca expired/revoked mock trả[] chỉ chứng minh query/nhánh; PostgreSQL mới bổ sung cập nhật ngày/thu hồi thật.|
|Nghiệp vụ unit/controller|authorization-admin, organizations, member-profile*, accounts-import, business-catalogs, system-logs và resolution-learning/attendance suites kiểm quyền từ chối, ngoài scope, field-redaction, whole-set, pending/version, policy theo từng dịch vụ|Controller suites dùng guard/service doubles phải được nhận diện đúng; không gán nhãn authenticated HTTP thực khi đã override auth.|
|Browser|3 Playwright: login thật, đọc danh mục/quyền cấm tạo, logout; redirect anonymous; TinyMCE|Không bao phủ UI của mọi page hoặc bốn Scope ở mọi page.|

AC-01 đã đóng sau phê duyệt sửa và regression thật. AC-02/03 hoãn theo quyết định chủ dự án, chưa phân xử hoặc chấp nhận policy. Coverage chưa đầy đủ mọi action×Scope; giới hạn được chấp nhận có điều kiện sau AC-01/gate. Tiêu chí11 không đạt hoàn toàn. Cho phép kết thúc refactor tổng thể không đồng nghĩa nghiệm thu vô điều kiện toàn bộ phân quyền; xem v1-technical-debt.md.
