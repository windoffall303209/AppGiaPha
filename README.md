# Gia Phả Việt

Ứng dụng gia phả cho Android và iOS, xây dựng bằng React Native, Expo SDK 57
và TypeScript. Bản Android dùng chung REST API NestJS và PostgreSQL với website
`Thanhkon/web-gia-pha` ở nhánh `develop`.

## Chức năng đã kết nối backend web

- Đăng ký, đăng nhập bằng email, lưu JWT trong Keychain/Android Keystore và tự
  làm mới access token.
- Đọc, tạo, sửa và xóa gia phả, thành viên; dựng phả đồ từ quan hệ cha con và
  hôn nhân.
- Quản lý sự kiện, bài viết, album và media qua đúng endpoint của NestJS.
- Gửi, duyệt hoặc từ chối đề xuất chỉnh sửa thông tin thành viên.
- Cập nhật tên tài khoản và đổi mật khẩu.
- Dùng dữ liệu PostgreSQL thật, không có dữ liệu nghiệp vụ giả thay thế khi API
  mất kết nối.

Các tùy chọn giao diện chỉ có trên Android như âm thanh thông báo, trạng thái đã
đọc và thông tin hồ sơ mở rộng được lưu cục bộ bằng SecureStore vì backend web
hiện chưa có bảng hoặc endpoint tương ứng.

## Chuẩn bị PostgreSQL và backend

Schema cùng dữ liệu mẫu chính thức nằm tại
`database/db_full_current_project_seed.sql`. File này giống nguyên bản trong
nhánh `develop` của web.

```powershell
psql -h localhost -p 5432 -U postgres -d gia_pha_db -f database/db_full_current_project_seed.sql
```

Sao chép các giá trị trong `database/backend.env.example` sang tệp `.env` của
backend NestJS, sau đó chạy backend web ở cổng `3000`.

> File seed có lệnh xóa các bảng hiện hữu. Chỉ chạy trên database phát triển
> hoặc sau khi đã sao lưu.

## Cấu hình app

```powershell
Copy-Item .env.example .env
```

Android Emulator dùng:

```dotenv
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api
EXPO_PUBLIC_DEFAULT_FAMILY_ID=1
```

Thiết bị Android thật phải thay `10.0.2.2` bằng IP LAN của máy chạy backend,
ví dụ `http://192.168.1.10:3000/api`. Bản production phải dùng API HTTPS công
khai và cấu hình `EXPO_PUBLIC_API_URL` trong EAS Environment Variables.

Tài khoản có sẵn trong dữ liệu seed:

- `admin@test.com` / `123456`
- `member@test.com` / `123456`
- `cuong@test.com` / `123456`
- `other@test.com` / `123456`

## Chạy và kiểm tra Android

Yêu cầu Node.js từ `22.13`, Android Studio và một máy ảo Android đang chạy.

```powershell
npm install
$env:NODE_ENV = "development"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npm run run:android
```

Với điện thoại thật kết nối USB, dùng lệnh một bước sau:

```powershell
npm run run:android:device
```

Lệnh này build APK `arm64-v8a`, cài lên máy, tự mở Metro và tạo `adb reverse`
cho cả cổng Metro `8081` lẫn API `3000`. Vì vậy API trên máy tính được truy cập
qua `http://127.0.0.1:3000/api`, không cần tìm IP LAN. Có thể đổi URL hoặc ABI:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/run-android-device.ps1 `
  -ApiUrl "https://api.example.com/api" `
  -Architectures "arm64-v8a"
```

APK debug cần Metro đang chạy nên không phải bản cài độc lập. Muốn đăng nhập,
backend NestJS và PostgreSQL của web cũng phải đang chạy. Tắt Metro hoặc chỉ
chép APK debug sang máy khác sẽ dẫn đến lỗi không tải được JavaScript bundle.

Kiểm tra trước khi tạo bản cài:

```powershell
npm run typecheck
npm run doctor
npm run build:android:debug
```

APK debug được tạo tại `android/app/build/outputs/apk/debug/app-debug.apk`.
Thư mục `android` là đầu ra prebuild và không được lưu vào Git.

Lệnh `build:android:debug` tự tìm Android SDK tại `ANDROID_HOME`,
`ANDROID_SDK_ROOT` hoặc thư mục mặc định của Android Studio trên Windows. Script
dừng daemon cũ và giới hạn một Gradle worker để tránh các tác vụ native cùng
ghi/xóa đầu ra build trên Windows.

## EAS Build

```powershell
npm run build:android
npm run build:ios
```

Các profile trong `eas.json` đã khai báo `NODE_ENV`. Trước khi build trên EAS,
cần tạo biến `EXPO_PUBLIC_API_URL` cho đúng môi trường.

## Ghi chú tương thích với web

Backend web hiện chưa có API danh sách toàn bộ gia phả, thành viên gắn với tài
khoản, yêu cầu liên kết tài khoản, notification và cấu hình banner mở rộng. App
không tạo thêm bảng riêng để tránh làm lệch database chính thức. Gia phả mặc
định lấy từ `EXPO_PUBLIC_DEFAULT_FAMILY_ID`; các gia phả được tạo hoặc đã mở
được ghi nhớ trên thiết bị.
