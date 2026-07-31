# Gia Phả Việt

Ứng dụng gia phả độc lập cho Android và iOS, xây dựng bằng React Native,
Expo SDK 57 và TypeScript. Nhánh `testapp` giữ nguyên tên bảng, tên cột và hợp
đồng API chính của website `Thanhkon/web-gia-pha` nhánh `develop`, nhưng lưu dữ
liệu riêng trên từng thiết bị bằng SQLite.

## Cách hoạt động

- Không cần cài PostgreSQL, NestJS hoặc cấu hình địa chỉ máy chủ.
- Database `gia_pha_viet_testapp.db` được tự tạo và migration khi ứng dụng khởi động.
- Có đủ 13 bảng nghiệp vụ tương ứng web: tài khoản, gia phả, thành viên, quan hệ
  cha con, hôn nhân, token, bài viết, sự kiện, vinh danh, yêu cầu chỉnh sửa,
  album và media.
- Các màn hình vẫn gọi đúng tên endpoint như `/auth/login`, `/families`,
  `/members`, `/events`, `/posts`, `/albums` và `/edit-requests`; lớp API cục bộ
  xử lý trực tiếp trên SQLite.
- Phiên đăng nhập được lưu bằng SecureStore; mật khẩu được băm trước khi lưu.

SQLite không có kiểu `jsonb`, `timestamptz`, `identity` và schema `public` như
PostgreSQL. Vì vậy các kiểu này lần lượt được biểu diễn bằng `TEXT`, chuỗi thời
gian ISO/CURRENT_TIMESTAMP và khóa `INTEGER PRIMARY KEY AUTOINCREMENT`; tên bảng,
tên biến và quan hệ nghiệp vụ vẫn được giữ tương ứng với web.

## Tài khoản mẫu

Database được tạo lần đầu với các tài khoản sau, cùng mật khẩu `123456`:

- `admin@test.com`
- `member@test.com`
- `cuong@test.com`
- `other@test.com`

Database và dữ liệu mẫu cũ được giữ lại khi cài đè APK. Muốn tạo mới hoàn toàn,
hãy xóa dữ liệu ứng dụng hoặc gỡ ứng dụng rồi cài lại.

## Chạy Android

Yêu cầu Node.js từ `22.13`, Android Studio và thiết bị/emulator đã bật.

```powershell
npm install
$env:NODE_ENV = "development"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npm run run:android
```

Với điện thoại thật kết nối USB, có thể dùng lệnh một bước:

```powershell
npm run run:android:device
```

Lệnh này tự nhận diện kiến trúc CPU của thiết bị, tạo APK release tương ứng, đóng gói
sẵn JavaScript bundle, cài lên thiết bị và mở ứng dụng. Lệnh dùng được cho cả emulator
`x86_64` và điện thoại ARM. Sau khi cài xong có thể rút USB, tắt Metro và sử dụng
không cần mạng. App cũng không cần API `3000` hay backend website.

Có thể bỏ qua build khi APK mới nhất đã tồn tại:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/run-android-device.ps1 -SkipBuild
```

APK release được tạo bởi lệnh trên chạy độc lập. Chỉ lệnh `npm run run:android`
và APK debug dành cho phát triển mới cần Metro.

## Kiểm tra và build

```powershell
npm run typecheck
npm run doctor
npm run build:android:standalone
npm run build:android:debug
```

APK độc lập được tạo tại
`android/app/build/outputs/apk/release/app-release.apk`. APK debug được tạo tại
`android/app/build/outputs/apk/debug/app-debug.apk` và không dùng để cài chạy
độc lập.
Thư mục `android` là đầu ra prebuild và không được lưu vào Git.

Build trên EAS:

```powershell
npm run build:android
npm run build:ios
```

Không cần khai báo `EXPO_PUBLIC_API_URL`. Có thể đặt
`EXPO_PUBLIC_DEFAULT_FAMILY_ID` nếu muốn chọn gia phả mặc định khác dữ liệu mẫu.

## Schema tham chiếu

`database/db_full_current_project_seed.sql` là bản PostgreSQL tham chiếu lấy từ
website. Ứng dụng không chạy file này; migration SQLite tương ứng nằm trong
`src/services/localDatabase.ts`, còn hợp đồng API nằm trong
`src/services/localApi.ts`.
