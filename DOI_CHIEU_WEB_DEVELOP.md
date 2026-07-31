# Đối chiếu luồng web `develop` và ứng dụng Android

Nguồn đối chiếu: `Thanhkon/web-gia-pha`, nhánh `develop` tại commit `a2a3d5f`.

## Luồng nghiệp vụ chính thức

1. Khách xem trang giới thiệu, đăng ký hoặc đăng nhập.
2. Người dùng đăng nhập chọn/gia nhập một hoặc nhiều gia phả; quyền tại gia phả là `OWNER`, `EDITOR` hoặc `VIEWER`.
3. Trong ngữ cảnh gia phả, người dùng xem bảng tin, danh sách thành viên, sơ đồ cây, tra cứu xưng hô và gửi đề xuất sửa hồ sơ.
4. `OWNER` duyệt/từ chối đề xuất sửa và yêu cầu liên kết tài khoản với thành viên.
5. `OWNER` và `EDITOR` quản lý nội dung hoạt động: sự kiện, bài viết, album và tệp ảnh/video. `VIEWER` chỉ xem nội dung được cấp quyền.
6. `OWNER` thiết lập banner/trang đầu riêng cho từng gia phả, gồm tiêu đề, lời giới thiệu, thông điệp và ảnh nền.
7. Người dùng nhận thông báo, cập nhật hồ sơ, đổi mật khẩu, cấu hình thông báo và đồng bộ/sao lưu dữ liệu.

## Ánh xạ trong app Android

| Luồng web | Màn hình Android | Nguồn dữ liệu |
| --- | --- | --- |
| Đăng ký, đăng nhập, phiên | `LoginScreen`, `RegisterScreen` | Supabase Auth + SecureStore |
| Danh sách và chuyển gia phả | `FamilyManagementScreen` | `family_memberships`, `profiles.active_family_id` |
| Thành viên, sơ đồ, xưng hô | tab Gia phả | `members`, quan hệ trực hệ |
| Đề xuất sửa và liên kết | tab Tài khoản | RPC Supabase duyệt an toàn |
| Sự kiện | tab Hoạt động | `family_events` |
| Bài viết | tab Hoạt động | `posts` |
| Album và media | tab Hoạt động | `albums`, `media_assets`, Storage |
| Thông báo và cài đặt | tab Thông báo/Tài khoản | `notifications`, `notification_preferences` |
| Banner trang đầu | `FamilyDashboardSettingsScreen` | `families.dashboard_*`, Storage |

## Bước triển khai backend bắt buộc

Chạy tuần tự toàn bộ tệp trong `supabase/migrations/`, bao gồm `202607310001_activity_content.sql` đến `202607310006_family_dashboard_image.sql`. Các migration bổ sung bảng nội dung, chỉ mục, trigger cập nhật thời gian, chính sách RLS, workspace nhiều gia phả và cấu hình banner riêng theo gia phả.

Ứng dụng không quay về dữ liệu minh họa khi đã kết nối backend: bảng tin trang chủ, danh sách hoạt động và album đều đọc từ workspace Supabase theo gia phả hiện hành.
