# Kiểm kê chức năng nhánh `testapp`

Ngày rà soát: 31/07/2026
Nguồn chuẩn: web nhánh `develop`, commit `a2a3d5f`.

## Đã chuyển sang database và API cục bộ

- Auth email/mật khẩu, phiên đăng nhập, refresh token, đăng xuất và đổi mật khẩu.
- Gia phả, thành viên, quan hệ cha con và hôn nhân.
- Tạo, đọc, sửa, xóa sự kiện và bài viết.
- Album, ảnh/video, sửa chú thích và xóa media.
- Gửi, phê duyệt và từ chối đề xuất sửa thông tin thành viên.
- Cập nhật hồ sơ người dùng.
- SQLite gồm đủ schema, khóa ngoại, chỉ mục và dữ liệu mẫu tương ứng PostgreSQL web.

## Kiểm tra kỹ thuật

- Expo SDK 57, React Native 0.86 và React 19.2.
- `npm run typecheck` không có lỗi.
- Expo Doctor đạt 20/20 kiểm tra.
- Android Gradle `assembleRelease` đóng gói JavaScript bundle và SQLite vào APK độc lập.
- Các lệnh Android mặc định chỉ build/cài bản release, không khởi động máy chủ phát triển.
- Không cần `EXPO_PUBLIC_API_URL`, backend NestJS hoặc PostgreSQL khi chạy app.

## Giới hạn giữ theo schema web

- Web chưa có membership/role theo tài khoản và liên kết tài khoản-thành viên.
- Notification và preferences không có bảng trong schema web nên vẫn dùng SecureStore.
- Video được lưu dạng data URL và giới hạn 6 MB để tránh database tăng quá nhanh.
- SQLite không cung cấp đồng bộ đa thiết bị; mỗi máy có database riêng.
