# Luật phân quyền bắt buộc — Architecture V1.0

Áp dụng mọi thay đổi và chức năng mới, cùng AGENTS root/frontend/backend, ADR và module-boundaries. Hệ thống dùng phân quyền động qua ma trận Role-Permission và Assignment; Scope lưu độc lập trên Assignment. Không cấp quyền mặc định theo tên vai trò/chức danh.

Trước khi trả dữ liệu nghiệp vụ hoặc ghi dữ liệu, phải xác minh phiên hợp lệ, Assignment đang sử dụng/còn hiệu lực, Permission từ ma trận, Scope và tài nguyên đích, cùng điều kiện nghiệp vụ/policy bảo vệ đặc biệt đã được phê duyệt. Quyền và phạm vi phải thuộc cùng Assignment; không hợp grant của phiên/Assignment khác.

Các nhánh early return, no-op, dữ liệu đã tồn tại, cache hit và nhánh đặc biệt không được bỏ qua kiểm quyền. No-op hợp lệ giữ response và tính không ghi/audit nếu đó là contract hiện hành. Không suy việc được thấy nút UI hoặc biết ID tài nguyên là quyền dữ liệu.

CAY_DON_VI áp đúng cây hiệu lực; DON_VI_CHI_DINH đúng tập đơn vị, không tự bao gồm con; TOAN_HE_THONG vẫn cần Permission và invariant nghiệp vụ; CA_NHAN chỉ được dùng theo policy của từng nghiệp vụ. Không đổi một Scope thành Scope khác. Kiểm thử đúng/sai Permission, trong/ngoài Scope, Assignment hết hạn/thu hồi và phiên không hợp lệ theo rủi ro thay đổi.

Chỉ thị chủ dự án ngày2026-12-09 phê duyệt sửa **AC-01**: kiểm quyền trước return no-op cập nhật trạng thái tổ chức; không đổi endpoint/DTO/response hợp lệ, Permission Code, Scope hoặc sinh audit no-op. **AC-02/AC-03 hoãn xử lý**, chưa phân xử hoặc chấp nhận policy. Giữ nguyên implementation liên quan, không dùng luật chung để tự thay guard/target toàn cục hoặc lấy body làm target mọi endpoint. Mọi policy khác cần phê duyệt riêng.

Các policy quản trị hệ thống đặc biệt hiện đã được duyệt vẫn giữ nguyên; không tạo policy cho một chức danh chi bộ cố định. Danh mục quyền phải phản ánh endpoint thực sự kiểm auth/Permission/Scope, không suy DA_CO_API chỉ từ UI hoặc Role đã gán quyền.

Source review, unit double, PostgreSQL integration và HTTP/browser đăng nhập thật chứng minh các tầng khác nhau. Không đánh đồng toàn bộ Backend suite với PostgreSQL integration, không lấy số test hoặc route preservation làm bằng chứng duy nhất. Duy trì gate hiện hành và DB disposable; không mock/bypass authentication để nghiệm thu.
