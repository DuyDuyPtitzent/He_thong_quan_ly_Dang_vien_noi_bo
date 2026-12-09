# API đã đối chiếu luồng thực thi

## Tài khoản — 13 đường vào

TaiKhoanController dùng XacThucGuard. Danh sách/chi tiết và thao tác quản trị resolve TAI_KHOAN_XEM qua Assignment phiên. layTaiKhoanTrongDonVi hợp tài khoản liên kết hồ sơ đang sinh hoạt và tài khoản có Assignment tổ chức trong các đơn vị được phép. Nhánh DON_VI_CHI_DINH của tài khoản đích dùng some, khác helper quản trị phân quyền dùng every; cần test riêng, không hợp nhất hai helper khi refactor. Quyền cấp/sửa/xóa liên quan target rỗng được kiểm bằng kiemTra rồi scope tài khoản đích kiểm riêng. Import dùng kiemTraQuyenDuocPhanCong và kiểm hồ sơ liên kết theo từng dòng.

| Method/path dưới /api/v1/tai-khoan | Validation và Permission | Response/effect |
|---|---|---|
|GET /|DanhSachTaiKhoanDto, trang default1, gioiHan default20 10..100, keyword ≤150, trạng thái/liên kết/phân công allowlist, UUID tài khoản/chi bộ/role; TAI_KHOAN_XEM|200 duLieu,phanTrang,thongKe,thongKePhanQuyen,danhMucChiBo. Tập rỗng trong scope trả envelope rỗng. Count và query dùng base scope, statistics có tập trước lọc được thiết kế riêng. Không trả password hash/token.|
|GET /:maTaiKhoan|TAI_KHOAN_XEM và phạm vi tài khoản|200 selected account + maTaiKhoan,daLienKetHoSo,hoSoDangVien,phienDangNhap. Hồ sơ cần HO_SO_DANG_VIEN_XEM_TONG_QUAN; CCCD/ngày sinh cần HO_SO_CA_NHAN_XEM; phiên chỉ cho policy quản trị + NHAT_KY_BAO_MAT_XEM, tối đa20 phiên sống. Thiếu/outside-scope →404.|
|POST /|TaoTaiKhoanDto tên 3..100, mật khẩu 12..128, email optional≤254, UUID hồ sơ optional, trạng thái allowlist; TAI_KHOAN_TAO, thêm KHOA_MO_KHOA nếu trạng thái khác hoạt động và LIEN_KET_HO_SO nếu có hồ sơ|201 selected account +maTaiKhoan. Hash trước TX; create/nested connect hồ sơ và audit trong TX.|
|PATCH /:maTaiKhoan|SuaTaiKhoanDto, TAI_KHOAN_SUA_THONG_TIN và TAI_KHOAN_XEM; có trạng thái cần TAI_KHOAN_KHOA_MO_KHOA|200 account đã select. DTO yeuCauDoiMatKhau hiện chỉ IsOptional, không có IsBoolean. TX khóa kiểm admin cuối khi vô hiệu hóa, update, revoke phiên khi đổi mật khẩu/ngừng hoạt động, audit không lưu secret.|
|PATCH /:maTaiKhoan/trang-thai|DoiTrangThaiTaiKhoanDto, TAI_KHOAN_KHOA_MO_KHOA và phạm vi TAI_KHOAN_XEM|200 trạng thái, thêm maTaiKhoan nếu có thay đổi. Nhánh không đổi đã kiểm Permission trước khi return. TX bảo vệ admin cuối, update/revoke phiên/audit.|
|PATCH /:maTaiKhoan/lien-ket-ho-so|LienKetHoSoDto UUID/null, TAI_KHOAN_LIEN_KET_HO_SO, scope account và profile đích|200 {maTaiKhoan,maHoSo}. Cấm hồ sơ đã liên kết. TX unlink trước và link mới cùng audit; no-op return sau kiểm quyền.|
|DELETE /:maTaiKhoan|TAI_KHOAN_XOA và phạm vi TAI_KHOAN_XEM|200 {daXoa:true,maTaiKhoan}. Cấm tự xóa, bảo vệ admin cuối, cấm còn references cần giữ. Audit+delete trong TX.|
|GET /:maTaiKhoan/lich-su|Policy quản trị hệ thống, TAI_KHOAN_XEM theo scope và NHAT_KY_KIEM_TOAN_XEM|200 tối đa100 audit loại TAI_KHOAN mới nhất, select action/outcome/lý do/trước/sau/thời điểm/actor.|
|GET /ho-so-chua-lien-ket|TimHoSoChuaLienKetDto từ khóa 2..100, TAI_KHOAN_LIEN_KET_HO_SO|200 tối đa20 hồ sơ chưa liên kết thuộc scope sinh hoạt hiện tại, kèm mã/tên chi bộ.|
|GET /nhap-xuat/mau|loaiNhap chỉ LIEN_KET_HO_SO hoặc DOC_LAP, TAI_KHOAN_TAO qua kiemTraQuyenDuocPhanCong|200 workbook, XLSX MIME và attachment filename theo mode. Dùng DataTransferService, không ghi DB.|
|POST /nhap-xuat/kiem-tra|Multipart tep ≤5MB, 1 file, loaiNhap allowlist, đúng sheet/header, 1..200 dòng, DTO/duplicate và scope liên kết từng dòng|201 preview, lỗi có maPhienNhap:null và row errors; hợp lệ có session600giây gắn actor, giữ DTO an toàn/passwordHash trong memory, không giữ plaintext trong preview. TAI_KHOAN_TAO; trạng thái đặc biệt cần quyền khóa; hồ sơ đích kiểm quyền liên kết. Không ghi DB.|
|POST /nhap-xuat/xac-nhan|maPhienNhap, session thuộc actor/chưa hết hạn/chưa xử lý; kiểm lại TAI_KHOAN_TAO, trạng thái và liên kết, uniqueness|201 tongSo/soTaiKhoanLienKet/soTaiKhoanDocLap/duLieu không chứa secret. Một TX tạo toàn bộ account/nested connect/audit; lỗi rollback, finally nhả in-progress, thành công xóa preview chống lặp.|
|POST /nhap-xuat/bao-cao-loi|loi array tối đa1000, TAI_KHOAN_TAO qua kiemTraQuyenDuocPhanCong|200 XLSX attachment; cắt field/message và sanitize prefix formula. Chỉ dựng báo cáo từ lỗi client gửi, không truy dữ liệu nghiệp vụ ngoài scope.|

Body DTO dùng pipeline validation chung; body parameter riêng của các endpoint import còn kiểm tay theo service. Params tài khoản không có UUID pipe tại controller. Error mapError và các exception được BoLocLoiHttp serialize. Ranh giới ownership hợp lệ gồm account điều phối liên kết HoSoDangVien và thu hồi PhienDangNhap, được bảo toàn cùng TX. Chưa coi source review là đã kiểm HTTP mọi nhánh Assignment/Scope.

## Quản trị phân quyền — 12 đường vào

QuanTriPhanQuyenController gắn XacThucGuard ở class. kiemTraCoTheCap chỉ query Assignment có ma trùng lựa chọn hiện hành, thuộc actor, role hoạt động, trong thời hạn, chưa thu hồi. Actor phải có requiredPermission. Khi cấp quyền, người thường phải sở hữu toàn bộ targetPermissions; vai trò quản trị hệ thống thực sự với Scope TOAN_HE_THONG có ngoại lệ cấp quyền. Không gộp Permission từ Assignment khác.

phamViCon cho nguồn TOAN_HE_THONG bao phủ đích. Nguồn DON_VI_CHI_DINH chỉ bao phủ đích DON_VI_CHI_DINH có mọi đơn vị trong danh sách nguồn. Nguồn CAY_DON_VI kiểm các đơn vị đích trong cây bằng CTE tổ tiên hiệu lực tại NOW. Đích CA_NHAN/TOAN_HE_THONG không có targetUnits nên nguồn tổ chức hẹp không bao phủ. Riêng tạo/sửa Assignment ở controller này từ chối đích CA_NHAN và TOAN_HE_THONG ngay trong service, không được suy ra chính sách toàn hệ thống từ giới hạn riêng của luồng cấp quản trị này. Căn cứ vận hành các loại Assignment khác phải đọc scripts hệ thống và module tài khoản.

| Method/path dưới /api/v1 | Request, Permission | Response và effect |
|---|---|---|
|GET /quyen|QUYEN_XEM_DANH_MUC qua kiemTraQuyenDanhMuc|200 mảng ma/maDinhDanh cộng permissionMetadata hoặc nhãn fallback. Read-only.|
|GET /vai-tro|VAI_TRO_XEM|200 danh sách role và quan hệ quyền theo vaiTro(). Không nhận Scope để thay Assignment.|
|POST /vai-tro|TaoVaiTroDto mã bắt buộc ≤80, tên bắt buộc ≤150, mô tả tùy chọn ≤2000; VAI_TRO_TAO|201 role thường hoạt động. Cấm mã role quản trị/khởi tạo, transaction role+audit. Constraint lỗi qua mapError.|
|PATCH /vai-tro/:maVaiTro|SuaVaiTroDto tên/mô tả/trạng thái allowlist optional; VAI_TRO_SUA|200 updated role, 404 nếu thiếu, cấm role hệ thống. Update+audit trong TX.|
|DELETE /vai-tro/:maVaiTro|VAI_TRO_XOA|200 {daXoa:true,maVaiTro}; cấm hệ thống hoặc role có Assignment bất kỳ; audit+delete trong TX.|
|PATCH /vai-tro/:maVaiTro/quyen|CapNhatQuyenVaiTroDto hai mảng UUID4 duy nhất; VAI_TRO_GAN_QUYEN|200 {maVaiTro,soQuyenThem,soQuyenGo}. Mảng thêm/gỡ giao nhau →409; quyền thêm thiếu →404. Role hệ thống đòi policy quản trị; cấm bỏ ba quyền quản trị cốt lõi. Kiểm resultingCodes và phạm vi của toàn bộ Assignment dùng role, rồi deleteMany/createMany quyền và audit trong TX. Không đổi Scope Assignment.|
|POST /phan-cong-vai-tro|TaoPhanCongVaiTroDto actor/role UUID4, Scope enum, đơn vị UUID, mốc ISO, lý do bắt buộc ≤1000; PHAN_CONG_VAI_TRO_TAO|201 {maPhanCong,ngayHieuLucTu,ngayHieuLucDen}. Cấm tự cấp, role hệ thống, đích cá nhân/toàn hệ thống. Kiểm tài khoản/role hoạt động, Scope tương thích và thời hạn. Assignment+nested scope units+audit trong TX.|
|GET /phan-cong-vai-tro|maTaiKhoan UUID4 bắt buộc; PHAN_CONG_VAI_TRO_XEM|200 mảng Assignment của tài khoản, lọc từng hàng qua coPhamViQuanSatDuoc. Có tên đơn vị, role, danh sách quyền, ngày và người cấp/thu hồi. 404 nếu account thiếu.|
|GET /phan-cong-vai-tro/cua-toi|Lấy account từ phiên; cùng PHAN_CONG_VAI_TRO_XEM|200 qua cùng danhSachPhanCong, vẫn áp cùng Permission/Scope quan sát. Đây không phải endpoint cá nhân tự do không có quyền.|
|GET /phan-cong-vai-tro/lich-su|maTaiKhoan UUID4, policy quản trị toàn hệ thống + NHAT_KY_KIEM_TOAN_XEM + quyền xem Assignment|200 tối đa200 audit cho các Assignment nhìn thấy, sort mới nhất. Không có Assignment nhìn thấy trả []; map tenNguoiThucHien, bỏ object nguoiThucHien.|
|PATCH /phan-cong-vai-tro/:maPhanCong|SuaPhanCongVaiTroDto Scope/đơn vị, ngày kết thúc optional, lý do; PHAN_CONG_VAI_TRO_SUA|200 {maPhanCong,loaiPhamVi,ngayHieuLucDen}. Cấm self, role hệ thống, Assignment thu hồi/hết hạn, đích toàn hệ thống/cá nhân. TX xóa scope units cũ, update/nested create scope mới, audit.|
|POST /phan-cong-vai-tro/:maPhanCong/thu-hoi|ThuHoiPhanCongVaiTroDto lý do bắt buộc ≤1000; PHAN_CONG_VAI_TRO_THU_HOI và quyền của role đích|201 {daThuHoi:true,maPhanCong,thuHoiLuc}. Cấm self và Assignment role hệ thống. TX cập nhật thuHoiLuc/người thu hồi/lý do và audit; xác thực phiên kiểm lại Assignment ở yêu cầu sau.|

Service kiemTraCoTheSuaQuyenVaiTro xét toàn bộ Assignment của role, kể cả record lịch sử theo query hiện tại. Điểm này cần được bảo toàn khi tách logic. Các Param role/Assignment trong controller là string không có ParseUUIDPipe, DTO body/query mới có UUID validation. Ma trận Scope cần test cả kiểm quyền cấp, phạm vi con, role đã được gán nhiều nhánh, hết hạn/thu hồi và self restriction. Review source 12 route này chưa thay thế bằng chứng HTTP thật từng nhánh.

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
|PATCH /:maDonVi/trang-thai|TO_CHUC_KHOI_PHUC khi từ NGUNG_HOAT_DONG sang DANG_HOAT_DONG, còn lại TO_CHUC_DOI_TRANG_THAI|CapNhatTrangThaiDonViDto. Đọc before trong transaction; xác thực phiên tại guard, kiểm Assignment/Permission/Scope tại service trước return. No-op hợp lệ trả before không update/audit; thiếu quyền/ngoài Scope403. Đổi trạng thái hợp lệ update + audit trong cùng transaction. AC-01 đã sửa theo phê duyệt và có HTTP/DB/audit regression thật.|
|POST /:maDonVi/doi-ten|TO_CHUC_SUA_THONG_TIN ở service (permissions.edit; không phải Permission suy ra từ tên hành động), target đơn vị|DoiTenDonViDto. 201 {maDonVi,tenDonVi,ngayHieuLucTu}, đóng lịch sử cũ, mở mới và audit trong transaction.|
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

NamHocController dùng XacThucGuard. Mọi handler chuyển actor của phiên vào NamHocService. Helper check gọi PhanQuyenService.kiemTraQuyenDanhMucNamHoc → kiemTraQuyenDanhMucChung → layCacPhanCong. Quyền được lấy từ Assignment của phiên đang chọn. CAY_DON_VI, DON_VI_CHI_DINH và TOAN_HE_THONG được phép khi role có Permission tương ứng. CA_NHAN bị từ chối. Năm học là danh mục dùng chung, query không lọc theo đơn vị. Không lấy quyền của Assignment khác để bù cho Assignment đang chọn.

| Method/path | Request | Permission | Response và effects |
|---|---|---|---|
|GET /api/v1/nam-hoc|DanhSachNamHocDto, tuKhoa ≤100, trang ≥1 mặc định 1, gioiHan 10..100 mặc định 10, trangThai allowlist, tuNgay/denNgay ISO tùy chọn|NAM_HOC_XEM|200 duLieu với trangThaiThoiGian tính theo ngày, phanTrang, thongKe trên toàn danh mục trước lọc. Không ghi.|
|GET /api/v1/nam-hoc/:id|UUID pipe|NAM_HOC_XEM|200 record Prisma, 404 nếu thiếu. Không ghi.|
|POST /api/v1/nam-hoc|TaoNamHocDto gồm maNamHoc 1..30, tenNamHoc 1..100, ngày ISO, trạng thái tùy chọn mặc định DANG_HOAT_DONG|NAM_HOC_TAO|201 record. Mã chuyển uppercase. Tạo năm học và audit trong cùng transaction.|
|PATCH /api/v1/nam-hoc/:id|UUID và SuaNamHocDto với các trường tùy chọn tương ứng|NAM_HOC_SUA|200 record. Đọc record trước transaction, cập nhật cùng audit. Rà nguy cơ concurrent update trước thay đổi nền tảng.|
|DELETE /api/v1/nam-hoc/:id|UUID|NAM_HOC_XOA|200 {ma}. Xóa và audit trong một transaction, 404 nếu thiếu.|

ValidationPipe transform/whitelist/forbidNonWhitelisted ở app.config áp dụng toàn bộ. DTO string được trim. Request ngày bắt đầu phải trước ngày kết thúc ở service, lỗi 400 KHOANG_NGAY_KHONG_HOP_LE. P2002 được map thành 409 MA_NAM_HOC_DA_TON_TAI, P2004 thành 409 NAM_HOC_CHONG_LAN. DTO hoặc UUID lỗi trả 400. Thiếu phiên trả 401, thiếu quyền/phạm vi trả 403. BoLocLoiHttp chuẩn hóa maLoi/thongBao/chiTietLoi và correlation. Phần HTTP write và lỗi constraint cần bổ sung bằng chứng trên DB disposable trước khi nghiệm thu toàn bộ năm học.
