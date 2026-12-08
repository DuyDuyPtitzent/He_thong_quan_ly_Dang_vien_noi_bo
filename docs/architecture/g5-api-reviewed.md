# API đã đối chiếu luồng thực thi

## Nhật ký — 6 đường vào và sức khỏe — 1 đường vào

NhatKyHeThongController gắn XacThucGuard ở class. phanLoai chỉ nhận thao-tac/bao-mat, khác trả 404. Context yêu cầu policy quản trị viên toàn hệ thống rồi Permission NHAT_KY_KIEM_TOAN_XEM hoặc NHAT_KY_BAO_MAT_XEM và Scope của Assignment hiện hành. selectedUnit ngoài phạm vi trả 403; đơn vị thiếu khi scope toàn hệ thống trả 404. Khi giới hạn đơn vị, service tìm hồ sơ đang sinh hoạt, liên kết account và lọc audit theo actor/target. Bộ lọc theo loại nhật ký dùng tập securityActions. Phải kiểm nguồn policy quản trị viên và các nhánh Scope khi nghiệm thu, không suy từ tên Permission.

| Method/path dưới /api/v1/nhat-ky-he-thong | Request và response |
|---|---|
|GET /:phanLoai|DanhSachNhatKyDto gồm trang default1, kichThuoc default20/max100, keyword/action ≤120, taiKhoan ≤100, UUID đơn vị, outcome allowlist, ngày ISO. 200 {items,tongSo,trang,kichThuoc}. Count và rows có cùng AND của scope/filter trong transaction đọc. Không trả nội dung JSON audit nhạy cảm.|
|GET /:phanLoai/thong-ke|Controller nhận DTO nhưng chỉ truyền maDonVi. 200 {tong,thanhCong,thatBai,ketQuaKhac,baoMat}; scope và loại nhật ký được giữ, các filter khác không tham gia thống kê theo source.|
|GET /:phanLoai/hanh-dong|Chỉ truyền maDonVi từ query. 200 mảng {ma,ten} distinct hành động trong scope/loại nhật ký.|
|GET /:phanLoai/don-vi|200 mảng đơn vị theo scope với tên hiệu lực. Scope không toàn hệ thống và không có đơn vị trả [].|
|GET /:phanLoai/ban-ghi/:ma|UUID pipe, context scope không nhận selectedUnit. 200 record đã select + tenHanhDong + duLieuThayDoi:null. Bản ghi ngoài scope được trả 404.|
|POST /:phanLoai/xoa/xem-truoc|XemTruocXoaNhatKyDto, lý do trim ≥3, tối đa500 UUID duy nhất hoặc đủ hai mốc ISO, hai chế độ loại trừ nhau. Cần NHAT_KY_XOA cùng quyền xem loại nhật ký và policy quản trị. Scope xóa giới hạn cần chỉ định đơn vị thuộc scope. 201 preview count cùng các trường loaiNhatKy/cheDo/lyDo, coTheXoa:false và lý do chưa có retention policy. Chỉ đọc, không xóa audit.|

GET /api/v1/suc-khoe là public, không có Permission/Assignment/Scope. KiemTraSucKhoeController gọi DichVuPrisma.kiemTraKetNoi và trả 200 {trangThaiMayChu:SAN_SANG,trangThaiCoSoDuLieu:SAN_SANG}, exception kết nối chuyển 503 CO_SO_DU_LIEU_CHUA_SAN_SANG qua HTTP filter. Đây là exception controller truy cập hạ tầng sức khỏe, cần giữ phân biệt với business controller ghi Prisma.

## Tổ chức — 10 đường vào

RequirePermission kết hợp SetMetadata với XacThucGuard và PhanQuyenGuard. Guard lấy maDonVi từ params, gọi kiemTra với actor/phiên thật. Service list/tree lọc allowed.maDonVi trong query DB, count và rows dùng chung where. Lịch sử/chi tiết không nhận actor tại service, dựa trên guard theo resource của controller. Khi gọi nội bộ cần giữ precondition này.

| Method/path dưới /api/v1/to-chuc | Permission và phạm vi | Request / response, effect |
|---|---|---|
|GET /|TO_CHUC_XEM qua layDonViTrongPhamVi|DanhSachDonViDto, trang 1 và gioiHan 20 mặc định, loại enum, từ khóa ≤200. DTO trang/gioiHan dùng IsInt và không có Type coercion riêng. 200 duLieu có tên, phanTrang.|
|GET /cay|TO_CHUC_XEM qua layDonViTrongPhamVi|thoiDiem ISO tùy chọn. 200 roots với donViCon, tên và quan hệ tại thời điểm. Scope allowed được resolve tại thời điểm kiểm quyền hiện tại.|
|GET /:maDonVi|TO_CHUC_XEM tại guard, target params|200 {maDonVi,maDinhDanh,loaiDonVi,trangThai,tenDonVi,maDonViCha,maDonViCon}, 404 đơn vị thiếu. Param string chưa có ParseUUIDPipe.|
|GET /:maDonVi/lich-su-quan-he|TO_CHUC_XEM_LICH_SU tại guard|200 các quan hệ đơn vị cha hoặc con, sort ngày bắt đầu giảm dần; 404 nếu đơn vị thiếu.|
|POST /|TO_CHUC_TAO ở service, target cha nếu có, root kiểm target rỗng|TaoDonViDto. 201 đơn vị mới hoặc root có sẵn khớp định danh/tên. Transaction khóa bảng khi tạo root, ghi đơn vị/tên/quan hệ và audit.|
|PATCH /:maDonVi|TO_CHUC_SUA_THONG_TIN ở guard, thêm TO_CHUC_SUA_LOAI khi dto.loaiDonVi có giá trị|SuaDonViDto. 200 record sau sửa, transaction update + audit. Cấm đổi loại root.|
|PATCH /:maDonVi/trang-thai|TO_CHUC_KHOI_PHUC khi từ NGUNG_HOAT_DONG sang DANG_HOAT_DONG, còn lại TO_CHUC_DOI_TRANG_THAI|CapNhatTrangThaiDonViDto. Đọc before trong transaction; **nếu trạng thái yêu cầu bằng hiện tại trả before trước kiểm Permission**. Đây là nhánh hành vi cần phân xử policy, chưa nghiệm thu Permission đầy đủ.|
|POST /:maDonVi/doi-ten|TO_CHUC_DOI_TEN ở service, target đơn vị|DoiTenDonViDto. 201 {maDonVi,tenDonVi,ngayHieuLucTu}, đóng lịch sử cũ, mở mới và audit trong transaction.|
|POST /:maDonVi/cap-nhat-quan-he-cha|TO_CHUC_DOI_DON_VI_CHA cho đơn vị và cha mới|DoiQuanHeChaDto. 201 {maDonVi,maDonViCha,ngayHieuLucTu}; khóa bảng quan hệ, ngăn cycle, đóng/mở lịch sử cùng audit.|
|DELETE /:maDonVi|TO_CHUC_XOA tại guard và service|200 kết quả xóa; cấm root và đơn vị có tham chiếu/lịch sử nghiệp vụ. Transaction kiểm reference, xóa các bản ghi khởi tạo đủ điều kiện, audit.|

Quyền dùng Scope tổ chức được resolve theo Assignment hiện hành. CA_NHAN cần đối chiếu từng hành động với target resource và ca từ chối, không suy ra kết quả chỉ từ decorator. Lỗi DTO 400, thiếu phiên 401, Permission/Scope 403, không tìm thấy 404; conflict do quy tắc tầng/lịch sử/root và constraint được map theo service. Các response trực tiếp Prisma có ngày được JSON serialize qua Nest. Chưa có bằng chứng HTTP thật cho đủ 10 route và tất cả nhánh Scope nên trạng thái review này chỉ chứng minh source path.

Các kết luận dưới đây dựa trên controller, DTO, service và service phân quyền. Tình trạng test HTTP được ghi riêng ở handoff. Tệp g5-api-execution-traces.json chứa 164 đường lần gọi tĩnh, kiểu tham số/trả về và các lời gọi chưa giải được. Mỗi đường cần review nhánh điều kiện và serialization trước khi đóng tiêu chí.

## Danh mục nghiệp vụ — 6 đường vào

DanhMucNghiepVuController gắn XacThucGuard ở class, service authorize kiểm Permission qua Assignment đang chọn. Scope đọc gồm ba Scope tổ chức; Scope tạo/sửa hiện chỉ TOAN_HE_THONG. CA_NHAN bị loại. Test hiện xác nhận allowlist này; cần dẫn căn cứ policy duyệt việc giới hạn ghi trước khi đóng tiêu chí Scope, theo quy tắc chung trong AGENTS.

| Method/path dưới /api/v1/cau-hinh/danh-muc | Request và Permission | Response/effect |
|---|---|---|
|GET /|baoGomNgungHoatDong chuyển true hoặc chuỗi true thành boolean, mặc định false; CAU_HINH_DANH_MUC_XEM|200 mảng nhóm kèm _count.giaTri, sort ten/maNhom; mặc định lọc nhóm hoạt động.|
|GET /:maNhom|Cờ tương tự; CAU_HINH_DANH_MUC_XEM, hoặc nhánh HOC_TAP_NGHI_QUYET_BUOI_TAO|200 nhóm kèm giaTri sort thuTu/tenHienThi/maGiaTri. Nhánh fallback chỉ cho HINH_THUC_BUOI_HOC_NGHI_QUYET khi không yêu cầu ngừng hoạt động và nhóm hoạt động. Nhóm thiếu 404.|
|POST /|TaoNhomDanhMucDto maNhom uppercase pattern 2..100, ten 1..200, moTa tùy chọn ≤1000; CAU_HINH_DANH_MUC_TAO|201 row. Tạo nhóm và audit trong TX. Mã trùng P2002 → 409 MA_NHOM_DANH_MUC_DA_TON_TAI.|
|PATCH /:maNhom|SuaNhomDanhMucDto; CAU_HINH_DANH_MUC_SUA|200 row. Ít nhất một trường ten/moTa/trangThai, thiếu trả 400. Đọc before ngoài TX, update+audit trong TX.|
|POST /:maNhom/gia-tri|TaoGiaTriDanhMucDto maGiaTri pattern 1..100, tenHienThi 1..200, thuTu int 0..2147483647 default0; CAU_HINH_DANH_MUC_TAO|201 row; nhóm ngừng hoạt động trả 409. Create+audit trong TX, mã trùng trong nhóm trả 409.|
|PATCH /:maNhom/gia-tri/:maGiaTri|SuaGiaTriDanhMucDto; CAU_HINH_DANH_MUC_SUA|200 row; tìm theo khóa nhóm/mã, thiếu trả 404; thiếu cả tên/thứ tự/trạng thái trả 400; update+audit trong TX.|

Các trường string được trim theo DTO. Params maNhom/maGiaTri là mã nghiệp vụ, không phải UUID. Helper kiemTraHinhThucBuoiHoc nhận TransactionClient từ workflow buổi học, chỉ đọc giá trị và nhóm đang hoạt động. Nó không tự kiểm Permission vì caller điều phối phải kiểm hành động tạo/sửa buổi. Bằng chứng hiện là source và service tests, chưa đủ HTTP thật các nhánh.

## Xác thực — 7 đường vào

Các thao tác này dùng phiên tài khoản và không yêu cầu Permission quản trị. Origin phải khớp URL_GIAO_DIEN_DUOC_PHEP cho các POST/PATCH từ trình duyệt. Cookie phiên HttpOnly, SameSite strict, path /api/v1, secure theo MOI_TRUONG. Mật khẩu được kiểm bằng BamMatKhauService, token ngẫu nhiên được băm trước lưu DB.

| Method/path dưới /api/v1/xac-thuc | Request / bảo vệ | Response và effects |
|---|---|---|
|POST /dang-nhap|DangNhapDto tenDangNhap 1..100, matKhau 1..256; Origin|200 taiKhoan với maTaiKhoan/tenDangNhap/doiMatKhauLanDau, hetHanLuc ISO, maTuongQuan; Set-Cookie. Tạo phiên, reset đếm thất bại và audit trong transaction. Nhánh sai mật khẩu tăng đếm/khóa bằng SQL atomic và audit; không nhận Assignment từ client ở đây.|
|GET /phien-hien-tai|XacThucGuard đọc cookie|200 taiKhoan, phanCongHopLe, maPhanCongVaiTroDangHoatDong, quyenDangHoatDong. Resolve Assignment chưa thu hồi/còn hạn và role hoạt động. Xóa lựa chọn hết hiệu lực; tự chọn khi chỉ có một Assignment. Đây là GET có effect cập nhật lựa chọn phiên.|
|POST /phan-cong-vai-tro-dang-hoat-dong|Guard, Origin, maPhanCong UUID4|200 {maPhanCongVaiTroDangHoatDong}. Chỉ chọn Assignment thuộc actor, còn hạn/chưa thu hồi, role hoạt động. updateMany phiên chưa thu hồi/còn hạn; 403 nếu Assignment không hợp lệ, 401 nếu phiên cập nhật không còn hợp lệ.|
|GET /tai-khoan-cua-toi|Guard, actor từ phiên|200 record select ma/tenDangNhap/email/trangThai/doiMatKhauLanDau; 404 nếu tài khoản thiếu.|
|PATCH /tai-khoan-cua-toi|Guard, Origin, email optional/null/IsEmail/max254|200 {taiKhoan,maTuongQuan}. Update và audit trong transaction, audit chỉ có cờ email đã thiết lập. P2002 → 409 EMAIL_DA_DUOC_SU_DUNG.|
|POST /doi-mat-khau|Guard, Origin, mật khẩu hiện tại 1..256 và mới 12..128|200 {doiMatKhauLanDau:false,maTuongQuan}. Trùng mật khẩu cũ trả 403, sai hiện tại trả 401. Transaction đổi hash và cờ, thu hồi phiên khác, audit. Phiên hiện tại được giữ theo source.|
|POST /dang-xuat|Origin, đọc cookie, không cần guard|200 {daDangXuat:true,maTuongQuan}, clear cookie cùng thuộc tính. Thiếu/không có phiên còn sống thì service return; nếu có, transaction thu hồi và audit.|

HTTP năm học hiện dùng đăng nhập và chọn Assignment thật, E2E kiểm login qua form và logout thực. Các nhánh khóa mật khẩu/đổi mật khẩu/email/cookie origin cần thêm bằng chứng HTTP riêng trước khi nghiệm thu xác thực đầy đủ.

## Danh mục năm học — chi tiết

NamHocController dùng XacThucGuard. Mọi handler chuyển actor của phiên vào NamHocService. Helper check gọi PhanQuyenService.kiemTraQuyenDanhMucNamHoc → kiemTraQuyenDanhMucChung → layAssignments. Quyền được lấy từ Assignment của phiên đang chọn. CAY_DON_VI, DON_VI_CHI_DINH và TOAN_HE_THONG được phép khi role có Permission tương ứng. CA_NHAN bị từ chối. Năm học là danh mục dùng chung, query không lọc theo đơn vị. Không lấy quyền của Assignment khác để bù cho Assignment đang chọn.

| Method/path | Request | Permission | Response và effects |
|---|---|---|---|
|GET /api/v1/nam-hoc|DanhSachNamHocDto, tuKhoa ≤100, trang ≥1 mặc định 1, gioiHan 10..100 mặc định 10, trangThai allowlist, tuNgay/denNgay ISO tùy chọn|NAM_HOC_XEM|200 duLieu với trangThaiThoiGian tính theo ngày, phanTrang, thongKe trên toàn danh mục trước lọc. Không ghi.|
|GET /api/v1/nam-hoc/:id|UUID pipe|NAM_HOC_XEM|200 record Prisma, 404 nếu thiếu. Không ghi.|
|POST /api/v1/nam-hoc|TaoNamHocDto gồm maNamHoc 1..30, tenNamHoc 1..100, ngày ISO, trạng thái tùy chọn mặc định DANG_HOAT_DONG|NAM_HOC_TAO|201 record. Mã chuyển uppercase. Tạo năm học và audit trong cùng transaction.|
|PATCH /api/v1/nam-hoc/:id|UUID và SuaNamHocDto với các trường tùy chọn tương ứng|NAM_HOC_SUA|200 record. Đọc record trước transaction, cập nhật cùng audit. Rà nguy cơ concurrent update trước thay đổi nền tảng.|
|DELETE /api/v1/nam-hoc/:id|UUID|NAM_HOC_XOA|200 {ma}. Xóa và audit trong một transaction, 404 nếu thiếu.|

ValidationPipe transform/whitelist/forbidNonWhitelisted ở app.config áp dụng toàn bộ. DTO string được trim. Request ngày bắt đầu phải trước ngày kết thúc ở service, lỗi 400 KHOANG_NGAY_KHONG_HOP_LE. P2002 được map thành 409 MA_NAM_HOC_DA_TON_TAI, P2004 thành 409 NAM_HOC_CHONG_LAN. DTO hoặc UUID lỗi trả 400. Thiếu phiên trả 401, thiếu quyền/phạm vi trả 403. BoLocLoiHttp chuẩn hóa maLoi/thongBao/chiTietLoi và correlation. Phần HTTP write và lỗi constraint cần bổ sung bằng chứng trên DB disposable trước khi nghiệm thu toàn bộ năm học.
