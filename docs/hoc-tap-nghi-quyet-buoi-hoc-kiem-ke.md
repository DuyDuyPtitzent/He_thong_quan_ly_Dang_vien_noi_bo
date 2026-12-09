# Kiểm kê Tab Buổi học & điểm danh

## Endpoint và kết nối

| Chức năng | Endpoint hiện có | Frontend sử dụng | Thay đổi |
|---|---|---|---|
| Danh sách / tổng quan | GET /buoi | DanhSachBuoiHocPage | Mở rộng DTO maDonVi, hinhThucDiemDanh; response tongHop toàn tập lọc và từng dòng |
| Tạo / sửa | POST /dot/:id/buoi, PATCH /buoi/:id | BieuMauBuoiHoc, ChiTietBuoiHocPage | Giữ form và đồng bộ người phụ trách; action=edit mở form một lần |
| Trạng thái | POST /buoi/:id/trang-thai | Chi tiết buổi | Giữ kết thúc/hủy và xác nhận |
| Cửa sổ / QR | GET /buoi/:id/cua-so, GET /buoi/:id/qr, POST /buoi/:id/cua-so/mo hoặc dong | Header/menu dẫn đến Chi tiết, action=qr | Giữ kiểm quyền/trạng thái, QR xoay chu kỳ hiện có |
| Roster | GET /buoi/:id/danh-sach, POST khoi-tao/xac-nhan-du-kien, thao tác ngoại lệ/loại/khôi phục | Chi tiết buổi | Tái sử dụng đầy đủ |
| Điểm danh thủ công | GET /buoi/:id/ket-qua, PUT /buoi/:id/ket-qua/:hoSo, POST /buoi/:id/ket-qua/lo | Chi tiết, action=manual | Tái sử dụng |
| Yêu cầu / xác minh / duyệt | GET /buoi/:id/yeu-cau; GET /yeu-cau/:id; POST /yeu-cau/:id/xac-minh, duyet, tu-choi | Widget 5 yêu cầu chờ mới của buổi đang chọn + Dialog xác nhận xử lý | Client được bổ sung; quyền xem điểm danh riêng; không dựng Tab2 |
| Chốt / điều chỉnh | GET /buoi/:id/chot/kiem-tra, GET/POST /buoi/:id/chot, POST /buoi/:id/ket-qua/:hoSo/dieu-chinh-sau-chot | Chi tiết buổi | Giữ luồng xác nhận/version |
| Lịch sử | GET /buoi/:id/danh-sach/lich-su; GET /buoi/:id/ket-qua/lich-su | Chi tiết buổi | Giữ API/audit |
| Xuất Excel | GET /xuat/cau-hinh, POST /xuat | Chi tiết, action=export | Giữ chọn trường và quyền xuất |
| Báo cáo chuyên sâu | GET /thong-ke/buoi/:id và các endpoint thống kê | Luồng cũ | Không đổi quyền; Tab4 placeholder |
| Tệp đính kèm | /buoi/:id/tep, /tep/:id | Chi tiết buổi | Giữ upload/download/delete theo quyền |

## Tổng hợp và bảo vệ dữ liệu

GET /buoi kiểm BUOI_XEM bằng phiên và Assignment hiện hành trước mọi query. Tên đợt chỉ trả nếu DOT_XEM cùng Assignment cho phép; đơn vị tham gia trả giao Scope. Chỉ số cơ bản theo chính sách người dùng vừa phê duyệt không cần THONG_KE_XEM. Không đổi catalog/cấp quyền, schema hoặc trạng thái nghiệp vụ.

Một query SQL tổng hợp trên tập buổi đã lọc; response chỉ giữ số liệu dòng trong trang và tổng toàn tập. Scope kiểm qua pham_vi_buoi_hoc_nghi_quyet, snapshot chi bộ roster và đơn vị đối chiếu yêu cầu. Bộ lọc đơn vị bị từ chối trước query nếu ngoài Scope. Buổi hủy vẫn nằm trong tổng số buổi nếu khớp lọc, nhưng loại khỏi số lượt/đang mở/yêu cầu chờ; không tự sửa trạng thái.

Dự kiến là roster TRONG_DANH_SACH. Đã điểm danh gồm kết quả chính thức không null (kể cả vắng). Tham dự/tỷ lệ dùng CO_MAT / roster, không dùng số người duy nhất. Chờ xử lý gồm CHO_XAC_MINH và CHO_PHE_DUYET, không cộng vào kết quả chính thức. Đang mở theo cửa sổ mở thực tế/chưa đóng/chưa hết hạn và buổi chưa hủy/kết thúc. Không chia cho 0; API lỗi không thay bằng số liệu 0 ở KPI.

Widget cá nhân chỉ gọi API yêu cầu khi chọn buổi và có DIEM_DANH_XEM. Xác minh, phê duyệt/từ chối dùng quyền riêng cùng kiểm server hiện có. Không gọi nghiệp vụ riêng cho Tab2/3/4.

## Giao diện và file

- DanhSachBuoiHocPage: header4 nút,4 tab,5 StatisticCard,7 trường lọc cùng Card bảng10 cột và Pagination; panel phải xuống dưới ở tablet/mobile. Chọn dòng không mặc định, reset khi lọc/trang/Assignment đổi; button/link không kích hoạt chọn hàng.
- TongQuanBuoiHoc: ChartContainer/Recharts donut, summary, widget yêu cầu và thông tin buổi.
- DataTable: thêm selectedRowId opt-in; chặn click con khi dùng selectedRowId, giữ hành vi các consumer cũ.
- buoi-hoc.api.ts, dot-hoc/types: contract tổng hợp/yêu cầu; ChiTietBuoiHocPage: action=edit; Backend dot-hoc.dto.ts, dot-hoc.service.ts, tong-hop-buoi-hoc.ts.
- Tests: session-summary.spec.ts, resolution-learning.pagination.spec.ts, resolution-learning-navigation.test.tsx. Các file vốn đã dirty trước nhiệm vụ được giữ nguyên ngoài các sửa liên quan.

## Kiểm tra và giới hạn

BE/FE typecheck đạt; FE lint đạt với19 cảnh báo có sẵn; build đạt với cảnh báo bundle lớn; Backend architecture/data ownership đạt. BE41 test liên quan đạt; FE26 test liên quan đạt. Test mới kiểm 10 cột, không tự chọn dòng đầu, chọn dòng cập nhật panel và3 placeholder.

Playwright dữ liệu thật: không có buổi hiện tại, KPI0/0% không giả lập dữ liệu;3 placeholder đúng; ngữ cảnh dotId/quay lại/reset URL đúng;1440/768/390 không tràn trang, có ảnh Light/Dark. Chưa thao tác ghi QR/mởđóng/chốt/duyệt/xuất trên dữ liệu thật và chưa chuyển Assignment trực quan. Những trường hợp có dữ liệu được kiểm bằng unit fixtures, không dùng mock cho giao diện thật. Lượt này không có ảnh tham chiếu buổi học kèm theo để đối chiếu pixel.
