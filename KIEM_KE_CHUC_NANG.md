# Kiểm kê chức năng ứng dụng Gia Phả Việt

Ngày rà soát: 24/07/2026

## Đã có và hoạt động

- Đăng ký, đăng nhập, đăng xuất và duy trì phiên cục bộ.
- Trang chủ, thanh điều hướng và thông báo chưa đọc.
- Phả đồ cơ bản có kéo, cuộn và thu phóng.
- Danh sách thành viên, tìm kiếm và lọc theo giới tính, dâu/rể, đã khuất.
- Thêm thành viên và lưu dữ liệu cục bộ.
- Hồ sơ thành viên, quan hệ trực hệ và tiểu sử.
- Danh sách sự kiện, bài viết và album.
- Trung tâm thông báo, đánh dấu đã đọc và đọc tất cả.
- Cấu hình build Android, iOS và kiểm tra Expo SDK 57.

## Đã bổ sung sau rà soát

- Đổi mật khẩu và cập nhật thông tin tài khoản.
- Tạo đề xuất chỉnh sửa hồ sơ có dữ liệu cụ thể.
- Danh sách yêu cầu chờ duyệt, duyệt hoặc từ chối đề xuất.
- Tra cứu mối quan hệ giữa hai thành viên.
- Kiểm tra năm sinh, năm mất và dữ liệu thành viên đầy đủ hơn.
- Màn hình chi tiết cho sự kiện, bài viết và album.
- Tìm kiếm, lọc nội dung hoạt động.
- Cài đặt thông báo và tùy chọn ứng dụng.
- Trạng thái rỗng, xác nhận thao tác và thông báo lỗi rõ ràng.
- Liên kết tài khoản với hồ sơ, trạng thái chờ duyệt và phê duyệt/từ chối.
- Lưu mật khẩu, phiên đăng nhập trong Keychain/Android Keystore.
- Xuất bản sao JSON và khôi phục dữ liệu minh họa có xác nhận.

## Giới hạn còn lại của bản cục bộ

- Vai trò Chủ cây đang được mô phỏng trên cùng thiết bị để kiểm thử quy trình.
- Album dùng ô minh họa vì chưa có kho lưu trữ ảnh/video từ máy chủ.
- Nội dung bài viết là dữ liệu minh họa và chưa có trình soạn thảo quản trị.
- Bản sao JSON có thể xuất ra nhưng chưa có trình nhập và giải quyết xung đột.
- Lịch tháng và lịch âm đầy đủ cần mô-đun lịch cùng dữ liệu sự kiện từ backend.

## Chức năng cần backend hoặc dịch vụ bên ngoài

- Token đăng nhập thật, quên mật khẩu qua email và đặt lại mật khẩu từ xa.
- Đồng bộ dữ liệu giữa nhiều thiết bị và nhiều tài khoản.
- Chủ cây, cộng tác viên, thành viên chỉ đọc và phân quyền theo chi/nhánh.
- Tìm cây công khai, gửi yêu cầu tham gia và xác minh hồ sơ giữa nhiều người.
- Mời cộng tác viên qua email.
- Upload, lưu trữ và phát video/ảnh thật.
- Push notification khi ứng dụng không mở.
- Nhập/xuất Excel, GEDCOM, PDF và ảnh chất lượng in.
- Lịch âm chính xác và lịch lặp dài hạn.
- Nhật ký thay đổi, sao lưu và khôi phục dữ liệu trên máy chủ.

Các mục phụ thuộc backend sẽ dùng giao diện và dữ liệu cục bộ để hoàn thiện luồng
trải nghiệm, nhưng không được coi là đã sẵn sàng vận hành nhiều người cho đến khi
có API, cơ sở dữ liệu và cơ chế phân quyền phía máy chủ.
