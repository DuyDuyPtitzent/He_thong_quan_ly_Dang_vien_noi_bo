# Phân quyền

Sở hữu Role, Permission, ma trận `VaiTroQuyen`, Assignment `PhanCongVaiTro`, Scope và chính sách bảo vệ quản trị viên. Permission catalog là nguồn metadata; endpoint chỉ được đánh dấu `DA_CO_API` khi Backend thật sự kiểm tra xác thực, quyền và phạm vi.

Public Nest providers: `PhanQuyenService`, `PhanQuyenGuard`; module hiện cũng export `XacThucModule`. Module nghiệp vụ không được tự tính Scope hoặc thay Assignment khi Role matrix đổi. Giữ mọi Permission Code, Role, Assignment, Scope và hành vi quản trị.
