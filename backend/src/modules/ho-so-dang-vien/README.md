# Hồ sơ đảng viên

Sở hữu hồ sơ đảng viên, dữ liệu cá nhân/sinh viên/địa chỉ, lịch sử sinh hoạt, quá trình Đảng, chức vụ, đào tạo, tài liệu và quy trình đợt/yêu cầu cập nhật hồ sơ. `HoSoDangVienModule` điều phối transaction hồ sơ, Permission/Scope, audit, data-transfer và private storage; hiện không export provider nghiệp vụ.

Không sửa dữ liệu hồ sơ ngoài service/module này chỉ vì module khác cần đọc. Bảo toàn điều kiện xóa, liên kết tài khoản, lịch sử và lọc Scope; không tự đặt giá trị nghiệp vụ mặc định.
