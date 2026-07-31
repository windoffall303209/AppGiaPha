# Kiểm kê chức năng Android sau khi đồng bộ web

Ngày rà soát: 31/07/2026
Nguồn chuẩn: web nhánh `develop`, commit `a2a3d5f`.

## Đã dùng chung API và database

- Auth email/mật khẩu, JWT, refresh token, đăng xuất và đổi mật khẩu.
- Gia phả, thành viên, quan hệ cha con và hôn nhân.
- Danh sách, chi tiết, tạo, sửa và xóa sự kiện.
- Danh sách, chi tiết, tạo, sửa, ẩn và xóa bài viết.
- Album, ảnh/video, sửa chú thích và xóa media.
- Đề xuất sửa thông tin thành viên, phê duyệt và từ chối.
- Hồ sơ tên người dùng.
- PostgreSQL schema, khóa ngoại, chỉ mục và dữ liệu seed giống web.

## Đã kiểm tra kỹ thuật

- Expo SDK 57, React Native 0.86 và React 19.2.
- TypeScript không có lỗi.
- Expo Doctor đạt toàn bộ kiểm tra.
- Android Gradle `assembleDebug` tạo APK thành công.
- `NODE_ENV` được khai báo cho các profile EAS.
- Android cho phép HTTP cục bộ qua config plugin
  `expo-build-properties`; production nên dùng HTTPS.

## Backend web chưa có hợp đồng tương ứng

- Danh sách toàn bộ gia phả và membership theo tài khoản.
- Vai trò OWNER/EDITOR/VIEWER được lưu trên máy chủ.
- Liên kết tài khoản với một thành viên.
- Notification, push notification và preferences.
- Trường banner mở rộng ngoài `coverImageUrl` và `description`.
- Upload video chuyên dụng; media video album hiện được gửi dưới dạng data URL
  và giới hạn 6 MB.
- Phân quyền máy chủ chi tiết cho từng gia phả.

Các mục này không được bổ sung bằng bảng Android riêng để database không lệch
khỏi website. Muốn hoàn thiện đa người dùng thực tế, cần bổ sung chúng ở backend
web trước rồi cập nhật đồng thời cả hai client.
