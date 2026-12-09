# Review source 44 API hồ sơ

Phạm vi prefix /api/v1/ho-so-dang-vien. Controller là HoSoDangVienController, service đích gồm HoSoDangVienService, YeuCauCapNhatHoSoService và TaiLieuHoSoService. Các handler đều qua XacThucGuard. RequirePermission bổ sung kiểm resource maHoSo từ params; service tiếp tục kiểm actor/maPhien và target. Type/request decorators, DTO fields và kiểu trả về đầy đủ được lưu theo controller/handler trong g5-api-execution-traces.json; constant/import phụ thuộc trong g5-api-source-contexts.json. Bảng này ghi các nhánh nghiệp vụ từ body thực thi, không suy Scope từ tên route.

Trong bảng, H là target hồ sơ được kiểm theo Assignment hiện hành, U là đơn vị, P là hồ sơ liên kết tài khoản phiên. kiemTra xử lý Permission và Scope trên cùng Assignment. List dùng layDonViTrongPhamVi rồi áp vào DB query, không dùng guard target rỗng. HTTP mặc định GET/PATCH/DELETE 200, POST 201, file stream được res.send tại controller. Lỗi đi qua BoLocLoiHttp.

| # | Method/path | Request, Permission/Scope thực thi | Response, effect và transaction |
|---|---|---|---|
|1|GET nhap-xuat/mau|HO_SO_DANG_VIEN_TAO qua kiemTraQuyenDuocPhanCong; danh mục đơn vị giới hạn theo access|XLSX private/no-store, workbook theo cot-nhap-ho-so.ts, không ghi DB.|
|2|POST nhap-xuat/kiem-tra|Multipart tep 1 file≤5MB; template/row/DTO/unique; HO_SO_DANG_VIEN_TAO theo đơn vị từng dòng, tài khoản mới cần quyền tạo/liên kết|Preview có lỗi không có session xác nhận; hợp lệ có session theo actor/hạn. Không ghi DB.|
|3|POST nhap-xuat/cap-nhat-ngay-sinh-hoat|Session chủ sở hữu/chưa hết hạn, tối đa200 dòng, ngày yyyy-MM-dd thật/không lặp; kiểm lại quyền tạo trên đơn vị từng dòng|{ngaySinhHoat,chuaCoNgay,canXacNhan}; cập nhật preview memory, validate DTO lại.|
|4|POST nhap-xuat/xac-nhan|Session theo actor/hạn/in-progress, ngày sinh hoạt bắt buộc, kiểm lại DTO, uniqueness và quyền từng dòng trước TX|Một TX tạo toàn bộ hồ sơ/địa chỉ/cá nhân/sinh viên/quá trình/sinh hoạt và tài khoản tùy chọn cùng audit. Trả tongSo/duLieu/matKhauBanDau theo contract hiện có; không ghi mật khẩu vào audit/workbook. Xóa session khi thành công và nhả in-progress trong finally.|
|5|POST nhap-xuat/bao-cao-loi|HO_SO_DANG_VIEN_TAO; array≤1000 object|XLSX attachment lỗi client gửi, cắt nội dung/sanitize prefix formula; không ghi DB.|
|6|GET nhap-xuat/xuat/cau-hinh|HO_SO_XUAT_DU_LIEU và grants từng nhóm trường|{truong,donVi}, chỉ metadata trường được cấp Permission; danh mục đơn vị theo scope xuất.|
|7|POST nhap-xuat/xuat|Mode selected/filtered/organization/all, UUID lọc, allowlist trường/không lặp, HO_SO_XUAT_DU_LIEU và Permission của từng trường|XLSX; lọc hồ sơ trong scope, mỗi hồ sơ còn kiểm quyền trường và bỏ trống trường ngoài scope. Audit số lượng/field keys/mode.|
|8|GET cua-toi|Resolve P từ FK maTaiKhoan, HO_SO_CA_NHAN_XEM trên P qua chiTiet(...,true)|{hoSo:null} khi chưa liên kết, hoặc chi tiết đã phân quyền từng nhóm. Không nhận ID hồ sơ client.|
|9|GET cua-toi/dot-cap-nhat|P, HO_SO_CA_NHAN_TU_CAP_NHAT trên P, Chi bộ hiện tại hợp lệ|{hoSoLienKet,dotCapNhat}; chọn đợt Chi bộ hoặc global theo thứ tự đang mở/sắp mở/gần nhất. Không ghi.|
|10|GET cua-toi/yeu-cau-cap-nhat|P và HO_SO_CA_NHAN_TU_CAP_NHAT|Tối đa50 yêu cầu đúng hồ sơ và maNguoiGui=actor, mới nhất; bỏ khóa ảnh tạm, trả cờ ảnh và lý do HTML đã sanitize.|
|11|POST cua-toi/yeu-cau-cap-nhat|GuiYeuCauCapNhatDto thayDoi JSON object, ảnh≤5MB; P/quyền tự cập nhật; đợt mở, trường allowlist, ảnh signature|Staging ảnh trước TX; Serializable khóa đợt+hồ sơ, kiểm lại đợt, chặn request pending trùng, lưu snapshot/request/audit. Lỗi xóa staging. {ma,trangThai,ngayTao}.|
|12|POST cua-toi/yeu-cau-cap-nhat/:maYeuCau/huy|UUID, P, quyền tự cập nhật, đúng requester và hồ sơ, CHO_DUYET|Serializable khóa request, chuyển DA_HUY+audit, cleanup ảnh sau commit. {ma,trangThai}.|
|13|GET cua-toi/anh-dai-dien|P, HO_SO_DANG_VIEN_XEM_TONG_QUAN trên P|Ảnh private/no-store/nosniff, 404 nếu chưa liên kết/thiếu ảnh.|
|14|GET dot-cap-nhat/don-vi|HO_SO_CA_NHAN_MO_DOT_CAP_NHAT qua scope đơn vị|{donVi,coTheMoToanPhamVi}, chỉ Chi bộ hoạt động trong scope.|
|15|GET dot-cap-nhat|Cùng quyền mở đợt, where scope|Tối đa100 đợt với tên đơn vị/người tạo/kích hoạt/kết thúc, trạng thái tính theo thời gian và count yêu cầu.|
|16|POST dot-cap-nhat/tao-va-kich-hoat|TaoDotCapNhatDto, ngày kết thúc tương lai, allowlist trường không lặp, quyền mở trên U hoặc target rỗng cho global|Serializable/advisory lock, kiểm không chồng đợt đã kích hoạt, create+audit; row DA_KICH_HOAT.|
|17|POST dot-cap-nhat|TaoDotCapNhatDto, ngày/field allowlist, quyền mở U/global|Advisory lock, create BAN_NHAP+audit trong TX; row mới.|
|18|GET dot-cap-nhat/:ma/thong-ke|UUID, Permission xem yêu cầu hoặc duyệt; hợp union scope hai grants trên Assignment đang chọn, đợt U/global|Counts CHO_DUYET/DA_DUYET/DA_TU_CHOI và tổng; global được giới hạn maDonViDuyet nếu caller hẹp.|
|19|PATCH dot-cap-nhat/:ma|SuaDotCapNhatDto; quyền mở scope cũ và scope mới nếu đổi; trạng thái đợt quy định trường sửa|Serializable khóa row, kiểm lại trạng thái/request và quyền, overlap khi cần, update+audit. Đợt đang mở chỉ sửa tên/mô tả.|
|20|POST dot-cap-nhat/:ma/kich-hoat|Quyền mở U/global, bản nháp đủ dữ liệu, kết thúc trong tương lai|Serializable/advisory+row lock, overlap check, cập nhật DA_KICH_HOAT+audit.|
|21|POST dot-cap-nhat/:ma/ket-thuc|Quyền mở U/global, đang/sắp diễn ra và chưa hết hạn|Serializable khóa row, KET_THUC_SOM/người/thời điểm+audit.|
|22|DELETE dot-cap-nhat/:ma|Quyền mở U/global, chỉ nháp, không request và không lịch sử cần giữ|Serializable khóa row, audit+delete. {ma}.|
|23|GET yeu-cau-cap-nhat|DanhSachYeuCauCapNhatDto; quyền xem hoặc duyệt, union scope; maDonViDuyet không mở rộng scope|RepeatableRead list/count/groupBy, pagination 1..100 default25; filter metadata scope. Redact trường cá nhân/địa chỉ theo quyền riêng. {duLieu,phanTrang,thongKe,boLoc}.|
|24|POST yeu-cau-cap-nhat/:maYeuCau/duyet|UUID, HO_SO_CA_NHAN_DUYET_CAP_NHAT trên maDonViDuyet|Copy ảnh chính thức trước TX; Serializable khóa request, recheck quyền/trạng thái, so snapshot chống overwrite, update cá nhân/địa chỉ/hồ sơ/request/audit. Cleanup ảnh sau commit, bù ảnh mới nếu lỗi. Cho phép tự duyệt theo quyết định được ghi trong handoff 2026-11-05.|
|25|POST yeu-cau-cap-nhat/:maYeuCau/tu-choi|UUID, TuChoiYeuCauDto HTML sanitize có nội dung≤1000, quyền duyệt đơn vị; cấm requester tự từ chối theo source|Serializable khóa request, recheck pending/quyền, DA_TU_CHOI+lý do+audit; cleanup ảnh tạm sau commit.|
|26|GET :maHoSo/anh-dai-dien|UUID, HO_SO_DANG_VIEN_XEM_TONG_QUAN trên H|Ảnh private/no-store/nosniff, key/path allowlist, 404 khi thiếu/đọc lỗi.|
|27|GET /|DanhSachHoSoDto; HO_SO_DANG_VIEN_XEM_DANH_SACH + scope sinh hoạt hiện tại|duLieu/phanTrang/thongKe, count/rows có where chung; CCCD search được giới hạn grant, ngày sinh/CCCD trả theo check từng H.|
|28|GET don-vi|Quyền xem danh sách, scope đơn vị|Danh mục Chi bộ/Tổ hoạt động và quan hệ cha, phục vụ filter. Không cấp scope mới.|
|29|GET :maHoSo/lich-su-sinh-hoat|UUID, SINH_HOAT_XEM_LICH_SU trên H, quyền hiện tại kiểm thêm|Lịch sử tên tổ chức tại thời điểm, dữ liệu hiện tại được giới hạn grant riêng. Không ghi.|
|30|GET :maHoSo/chuyen-sinh-hoat-ngoai|UUID, SINH_HOAT_XEM_LICH_SU trên H|Danh sách bản ghi chuyển từ ngoài, không ghi.|
|31|POST :maHoSo/chuyen-sinh-hoat-ngoai|TaoChuyenSinhHoatNgoaiDto; SINH_HOAT_SUA_LICH_SU, đúng record sinh hoạt của H, ngày khớp tháng/năm|TX create+audit; duplicate quan hệ tiếp nhận →409. Row đã select.|
|32|GET :maHoSo/qua-trinh|UUID, QUA_TRINH_DANG_XEM trên H|Quá trình sắp theo ngày sự kiện/ngày tạo, select thông tin quyết định/người ghi nhận.|
|33|GET :maHoSo/dao-tao-dang|UUID, DAO_TAO_DANG_XEM trên H|Danh sách đào tạo kèm tài liệu chứng nhận đang dùng, không trả storage key.|
|34|POST :maHoSo/dao-tao-dang|TaoDaoTaoDangDto; DAO_TAO_DANG_TAO trên H|TX create+audit, date-only từ ngày hoàn thành; row đã select.|
|35|PATCH :maHoSo/dao-tao-dang/:maDaoTao|Hai UUID, TaoDaoTaoDangDto; DAO_TAO_DANG_SUA trên H, record thuộc H|TX update+audit; không tìm thấy record đúng hồ sơ →404.|
|36|GET :maHoSo/tai-lieu|UUID, HO_SO_TAI_LIEU_XEM trên H ở guard/service|Metadata tài liệu DANG_SU_DUNG, loại/tên/mime/size/ngày/link đào tạo-quá trình; không storage key.|
|37|POST :maHoSo/tai-lieu|TaoTaiLieuHoSoDto, file≤10MB PDF/JPG/PNG signature, HO_SO_TAI_LIEU_TAI_LEN; kiểm loại và record liên quan thuộc H|Ghi file trước TX, create metadata+audit trong TX; bù file khi lỗi. Metadata response, không key.|
|38|GET :maHoSo/tai-lieu/:maTaiLieu/tai-xuong|Hai UUID; HO_SO_TAI_LIEU_TAI_XUONG trên H; record đúng H/đang dùng|Buffer với MIME/filename UTF8/private/no-store/nosniff; 404 nếu metadata/file thiếu.|
|39|GET :maHoSo/phan-cong-chuc-vu|UUID, PHAN_CONG_CHUC_VU_XEM trên H|Danh sách chức vụ/nhiệm kỳ, tên đơn vị tại mốc và trạng thái theo giao khoảng thời gian.|
|40|GET :maHoSo/lich-su-thay-doi|UUID, HO_SO_XEM_LICH_SU_THAY_DOI trên H|Tối đa100 audit mới nhất; before/after lọc allowlist field cơ bản, không toàn bộ JSON audit.|
|41|GET :maHoSo|UUID; HO_SO_DANG_VIEN_XEM_TONG_QUAN trên H; quyền nhóm thông tin kiểm riêng|Chi tiết select theo cá nhân/địa chỉ/sinh viên/sinh hoạt. CCCD cần quyền xem cá nhân dù có quyền sửa. Tên Đảng ủy chỉ khi quan hệ hiện tại duy nhất/hợp lệ.|
|42|POST /|TaoHoSoDto; guard RequirePermission kiểm HO_SO_DANG_VIEN_TAO với target rỗng vì không có params, nên chỉ TOAN_HE_THONG qua guard hiện tại. Service còn kiểm quyền trên maChiBo; thêm tạo/liên kết account nếu có taiKhoanMoi; kiểm cấu trúc đơn vị|Hash trước TX; nested profile info/address/student/process, membership, account tùy chọn, audit trong TX. Row cơ bản và tên đăng nhập account, không hash. Không lấy kiểm Scope ở service để khẳng định CAY_DON_VI/DON_VI_CHI_DINH đi được qua HTTP; xem AC-03.|
|43|PATCH :maHoSo|SuaHoSoDto; sửa thông tin cơ bản + Permission cá nhân/địa chỉ/sinh viên khi field hiện diện|TX update/nested upsert/delete theo DTO cùng audit; không hỗ trợ xóa CCCD qua form. Không đổi scope caller.|
|44|DELETE :maHoSo|HO_SO_DANG_VIEN_XOA trên H; kiểm dấu vết tạo ban đầu và references|Chỉ xóa vật lý hồ sơ đủ điều kiện chưa phát sinh nghiệp vụ. TX khóa policy admin cuối, thu hồi Assignment/phiên, khóa account liên kết, audit rồi xóa record hồ sơ ban đầu. Conflict được audit/refusal theo source.|

## Validation, Assignment, Scope và ownership

DTO nguồn ở ho-so-dang-vien.dto.ts/cap-nhat-ho-so.dto.ts; UUID pipes được ghi trong controller. Inline body import/export được kiểm tay ở service, không suy là đã có class-validator. Chuẩn hóa ngày giữ date-only. Ngày, trạng thái, danh mục loại đào tạo và field allowlist được kiểm bằng DTO và service thực tế; stream không đi qua một response DTO giả định.

Scope CAY_DON_VI và DON_VI_CHI_DINH phải áp vào đúng cây/đơn vị snapshot hoặc sinh hoạt hiện tại của từng luồng. CA_NHAN không tự chuyển thành scope tổ chức; các route cá nhân resolve P và kiểm Permission trên H; route học tập cá nhân có policy riêng trong module khác. Global campaign là trường hợp target rỗng ở quyền mở, không được mở bằng việc client bỏ đơn vị nếu actor không có scope bao phủ.

Owner hồ sơ điều phối bảng con, yêu cầu cập nhật và tài liệu. Ngoại lệ cross-owner gồm tạo tài khoản kèm hồ sơ và thu hồi Assignment/phiên khi xóa; source duy trì cùng transaction. File staging/copy/cleanup nằm ngoài DB transaction với bù như bảng trên. Giữ service cập nhật gắn kết với snapshot/row lock và ảnh, không tách lifecycle chỉ vì chiều dài.

Đây là đối chiếu source theo route/nhánh. Chưa đồng nghĩa đủ kiểm thử HTTP cho mỗi Scope, race và lỗi filesystem ở mọi endpoint. Ma trận nghiệm thu phải dẫn các test hiện có hoặc ghi phần thiếu, không đánh dấu pass từ tên decorator.
