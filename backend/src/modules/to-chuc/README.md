# Tổ chức

Sở hữu cây đơn vị, loại đơn vị, quan hệ tổ chức và lịch sử tên/quan hệ. Là nguồn sự thật cho Scope theo đơn vị; không seed tên đơn vị/PTIT theo giả định.

`ToChucModule` dùng `PhanQuyenModule` để bảo vệ API và không export provider hiện tại. Giữ quy tắc cây, lịch sử, giới hạn nghiệp vụ và kiểm tra Scope phía máy chủ.
