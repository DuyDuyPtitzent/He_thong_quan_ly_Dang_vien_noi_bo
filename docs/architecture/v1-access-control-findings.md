# Kết luận kiểm soát truy cập — 2026-12-09

## AC-01 — Đã sửa theo phê duyệt, đóng bằng regression

Trước sửa, ToChucService.capNhatTrangThai trả before khi trạng thái trùng trước kiểm Permission/Scope. HTTP PostgreSQL thật tái hiện CA_NHAN nhận metadata đơn vị ngoài Scope qua PATCH dù GET trả403. Rủi ro cao về đọc metadata khi biết ID.

Đã chuyển return no-op xuống sau phanQuyen.kiemTra trong transaction của backend/src/modules/to-chuc/to-chuc.service.ts. XacThucGuard kiểm phiên; PhanQuyenService resolve Assignment đang chọn/còn hiệu lực, Permission từ ma trận và target maDonVi. Không hardcode vai trò/chức danh. Giữ TO_CHUC_KHOI_PHUC chỉ cho NGUNG_HOAT_DONG → DANG_HOAT_DONG; còn lại TO_CHUC_DOI_TRANG_THAI. Giữ endpoint, DTO, response hợp lệ. No-op trả chính before, không update/audit. Không đổi guard/helper chung hoặc policy AC-02/03.

backend/test/organizations.service.spec.ts kiểm no-op bị từ chối khi quyền fail, no-op hợp lệ exact response/không update/audit, giữ ca khôi phục. backend/test/authorization.postgres.integration.spec.ts có 12 test sau parameterization: 4 core Scope và 8 ca AC-01:

- Login/cookie/chọn Assignment thật; Permission từ ma trận, no-op và đổi trạng thái thành công cho CAY_DON_VI, DON_VI_CHI_DINH, TOAN_HE_THONG. Kiểm response/hàng DB/audit actor/action/before/after. No-op giữ timestamps và số audit.
- CA_NHAN ngoài Scope: PATCH chuyển kỳ vọng200 thành403; GET vẫn403. Ngoài cây và đơn vị con ngoài tập chỉ định đều403.
- Thiếu Permission dù toàn hệ thống, Assignment hết hạn/thu hồi đều403; DB/audit không đổi.
- Không phiên/cookie sai/phiên hết hạn đều401; DB/audit không đổi.

Fixture phiên hết hạn đặt ngayTao/hetHanLuc đúng CHECK thời gian và khôi phục sau test; không đổi constraint/schema. Không mock/bypass auth. [Verification cuối](v1-final-verification.json) và log gate chứng minh execution; không đánh đồng toàn bộ Backend suite với HTTP integration.

## AC-02 — Hoãn theo quyết định chủ dự án, chưa phân xử policy

DanhMucNghiepVuService chỉ cho TOAN_HE_THONG khi tạo/sửa nhóm/giá trị, trong khi đọc chấp nhận ba Scope tổ chức. Implementation/allowlist giữ nguyên; đổi tên helper không đổi điều kiện. Rủi ro trung bình/cao về Scope cây/chỉ định có Permission vẫn không ghi được danh mục. Cần chủ dự án chốt policy danh mục chung và positive/negative Scope trước sửa. Không đánh dấu đã giải quyết hoặc đã chấp nhận policy.

## AC-03 — Hoãn theo quyết định chủ dự án, chưa phân xử policy

HoSoDangVienController.tao có RequirePermission nhưng không route params; PhanQuyenGuard lấy target params, không body. PhanQuyenService.kiemTra với target rỗng chỉ chấp nhận TOAN_HE_THONG; kiểm maChiBo trong service không chứng minh HTTP hỗ trợ Scope tổ chức. Một số thao tác tài khoản cũng kiểm target rỗng trước scope account. Rủi ro trung bình/cao về từ chối thao tác có thể hợp lệ. Chưa có HTTP matrix riêng POST hồ sơ mọi Scope. Không đổi guard/helper/target hay tự lấy body mọi endpoint. Cần phê duyệt policy/target theo action ở nhiệm vụ riêng.

Tiêu chí 11 không đạt hoàn toàn: AC-01 đóng, AC-02/03 hoãn, coverage có giới hạn. Chủ dự án cho kết thúc refactor tổng thể với [debt riêng](v1-technical-debt.md); không nghiệm thu vô điều kiện toàn bộ phân quyền.
