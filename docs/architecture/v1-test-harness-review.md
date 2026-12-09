# Đối chiếu ý nghĩa kiểm thử

| Nhóm thay đổi | Căn cứ và ý nghĩa được giữ |
|---|---|
|TooltipProvider trong accounts/system logs|Cây ứng dụng có provider; harness render trang độc lập thiếu context Radix. Thêm provider, giữ assertion bộ lọc và quyền preview.|
|Date trong calendar/cập nhật hồ sơ/cá nhân/logs|Kịch bản dùng tháng 11/2026, logic component phụ thuộc Date.now. Chốt Date cho kịch bản, giữ timer khác để query/debounce/waitFor hoạt động. Giữ assertion payload ngày, hiển thị và giới hạn đợt.|
|Deadline ba ca form|Chỉ ba ca nhiều bước tăng 5→15 giây sau đo độ trễ. Không đổi timeout chờ assertion hoặc điều kiện thành công. Tìm date button theo data-day tránh tính accessibility toàn trang cho mọi button.|
|TinyMCE readOnly|Wrapper truyền disabled khi readOnly. Harness kiểm disabled thay vì thuộc tính readonly của mock textarea. E2E editor thật kiểm contenteditable=false, toolbar/mode/HTML.|
|Thông báo đợt học|Câu kỳ vọng cũ không còn khớp copy trong BieuMauDotHoc. Test vẫn kiểm quyền tạo/kích hoạt, trạng thái nút và API tương ứng.|
|Fixture route campaign-id|Đưa route ID về đúng ID dùng trong fixture và assertion request. Không đổi URL sản phẩm.|
|Backend test DI/Reflect|Bổ sung reflect-metadata và provider thực hoặc mock đúng vai trò được test. Các service tests dùng mock Permission chỉ chứng minh nghiệp vụ/transaction, không được tính là nghiệm thu xác thực.|
|HTTP Assignment năm học|Đăng nhập thật, lấy cookie server phát, chọn Assignment thật và gọi HTTP qua guard. Supertest gửi lại cookie đã phát để kiểm cookie secure trong môi trường HTTP loopback; không tạo token hoặc thay guard.|
|E2E xác thực|Runner tạo tài khoản có hash bằng service thật trong DB disposable, browser đi qua form login. Kiểm quyền đọc, cấm tạo, logout và session bị thu hồi.|
|Thống kê PostgreSQL lượt hoàn thiện|Đã thay dữ liệu phụ thuộc DB có sẵn bằng fixture có campaign/session/phạm vi và 4 roster. Tạo ba kết quả chính thức, một chưa điểm danh. Gọi cả năm báo cáo vô điều kiện, thay điều kiện >=0 bằng giá trị chính xác. Mock Permission ở test này được ghi rõ là SQL-only, không tính vào bằng chứng auth/Scope.|
|AC-01 sau phê duyệt|Đổi ca tái hiện lỗ hổng thành từ chối403, giữ assertion DB/audit. Thêm no-op hợp lệ, đổi trạng thái, sai Permission/Scope, Assignment hết hạn/thu hồi và phiên sai/hết hạn. Fixture phiên giữ CHECK ngàyTao<hetHanLuc; không đổi constraint để làm pass.|
|Form mật khẩu đã tách|Test mới kiểm mismatch không submit, payload đúng mới submit và mở lại xóa state. Body AST của form giống HEAD 7d5d9f5 theo v1-final-refactors.md.|

Các kết quả gate cụ thể lấy theo lượt cuối được ghi trong SESSION_HANDOFF.md. Số test pass không thay thế ma trận truy cập theo từng hành động và các nhánh chưa được fixture bao phủ.

Lát cuối bổ sung hai test hook tìm hồ sơ (debounce/stale response và giữ lựa chọn liên kết), hai test validator thuần hồ sơ và năm test PostgreSQL Scope/AC-01. Mock import tài khoản chỉ chuyển sang adapter sở hữu mới, không giảm assertion.12 test page cập nhật hồ sơ tiếp tục đi qua form/detail/review đã chuyển file. Tổng tăng128→131 Frontend và363→371 Backend; không xóa test/assertion baseline. Test mới ban đầu kỳ vọng sai semantics email whitespace và Error.message của Nest đã được sửa bằng đọc source, chuyển sang kiểm getResponse/code/thông báo; không đổi implementation để chiều test mới.

## Checkpoint kết thúc2026-12-09

Đổi tên symbol đồng bộ adapter/mock, private property casts, internal callback keys; assertion nghiệp vụ được bảo toàn. Backend tăng371→379: thêm7 ca HTTP sau parameterization và1 unit no-op; file PostgreSQL quyền tăng5→12. Frontend158 gồm131 checkpoint và27 test semantic-status-colors do công việc giao diện song song, không gán27 test này là coverage AC-01. Không xóa hoặc skip test để đóng gate. Ca bất hợp lệ AC-01 được đổi kỳ vọng theo phê duyệt bảo mật, không giữ200 rò metadata để bảo toàn lỗi.
