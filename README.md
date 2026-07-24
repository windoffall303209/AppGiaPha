# Gia Phả Việt

Ứng dụng quản lý gia phả dành cho Android và iOS, được xây dựng bằng React Native,
Expo SDK 57 và TypeScript.

## Chức năng hiện có

- Đăng ký, đăng nhập bảo mật, cập nhật hồ sơ và đổi mật khẩu.
- Tìm cây gia phả, gửi và xét duyệt yêu cầu liên kết hồ sơ.
- Phả đồ, danh sách, tìm kiếm, lọc và tra cứu quan hệ thành viên.
- Thêm thành viên với kiểm tra năm sinh, năm mất và quan hệ cha mẹ.
- Gửi, so sánh, duyệt hoặc từ chối đề xuất chỉnh sửa hồ sơ.
- Sự kiện, tin tức, album có tìm kiếm và màn hình chi tiết.
- Trung tâm thông báo và cài đặt từng loại thông báo.
- Xuất bản sao JSON và khôi phục dữ liệu minh họa.

Phạm vi đã hoàn thiện và các chức năng cần backend được ghi rõ trong
`KIEM_KE_CHUC_NANG.md`.

## Chạy trên Android Studio

Yêu cầu: Node.js, Android Studio và một máy ảo Android đã được tạo trong Device
Manager.

```powershell
npm install
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npm run run:android
```

Lệnh trên tự sinh dự án Android gốc, biên dịch bằng Gradle, cài ứng dụng lên máy
ảo đang chạy và khởi động Metro. Thư mục `android` được sinh tự động từ
`app.json`, nên không được lưu vào Git.

Nếu muốn mở mã Android gốc trực tiếp trong Android Studio:

```powershell
npm run prebuild:android
```

Sau đó chọn **Open** trong Android Studio và mở thư mục `android`.

Nếu muốn lưu cấu hình Android SDK cho những lần mở PowerShell sau:

```powershell
[Environment]::SetEnvironmentVariable(
  "ANDROID_HOME",
  "$env:LOCALAPPDATA\Android\Sdk",
  "User"
)
```

## Chạy trên iOS

Trên máy macOS có Xcode:

```bash
npm install
npm run ios
```

Trên Windows, tạo bản build iOS qua EAS:

```powershell
npm run build:ios
```

Apple yêu cầu tài khoản Apple Developer để ký và cài bản iOS lên thiết bị thật.

## Kiểm tra và tạo bản cài

```powershell
npm run typecheck
npm run doctor
npm run build:android
```

Hồ sơ `development` và `preview` trong `eas.json` tạo APK Android để cài thử.
Hồ sơ `production` tạo Android App Bundle và bản iOS dùng để phát hành.

## Tài khoản thử nghiệm

Tài khoản có sẵn là `namvu`, mật khẩu `123456`. Người dùng cũng có thể chọn
**Tạo tài khoản** trên màn hình đăng nhập để đăng ký bằng username và mật khẩu.
Tài khoản, phiên đăng nhập, thông báo và thành viên được thêm mới đều được lưu
cục bộ trên thiết bị.
