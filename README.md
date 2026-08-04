# Gia Phả Việt

Ứng dụng gia phả cho Android và iOS, xây dựng bằng React Native, Expo SDK 57 và
TypeScript. Nhánh `testapp` giữ tên bảng, tên cột và hợp đồng API của website
`Thanhkon/web-gia-pha` nhánh `develop`. App có thể dùng SQLite độc lập hoặc kết
nối trực tiếp NestJS/PostgreSQL của website.

## Cách hoạt động

- Mặc định không cần PostgreSQL, NestJS hoặc cấu hình địa chỉ máy chủ.
- Đặt `EXPO_PUBLIC_API_URL` tới URL có hậu tố `/api` để dùng backend web thật.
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
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npm run android
```

`npm run android`, `npm run run:android` và `npm run run:android:device` đều chạy
cùng một quy trình độc lập: tự nhận diện kiến trúc CPU của thiết bị, build APK
release, cài đặt rồi mở ứng dụng.

APK chứa sẵn JavaScript bundle, API cục bộ và database SQLite. Ứng dụng không kết
nối máy chủ phát triển, không gọi backend website và không cần cấu hình địa chỉ IP
của máy tính. Lệnh dùng được cho cả emulator `x86_64` và điện thoại ARM.

Có thể bỏ qua build khi APK mới nhất đã tồn tại:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/run-android-device.ps1 -SkipBuild
```

## Kiểm tra và build

```powershell
npm run typecheck
npm run doctor
npm run build:android
npm run build:android:standalone
```

Hai lệnh build Android trên đều tạo APK release đa kiến trúc độc lập tại
`android/app/build/outputs/apk/release/app-release.apk`.
Thư mục `android` là đầu ra prebuild và không được lưu vào Git.
Lệnh `npm run prebuild:android` tự tạo `android/local.properties` với đường dẫn
Android SDK để có thể Sync/Build trực tiếp bằng Android Studio.
Plugin `withEmbeddedAndroidBundle` buộc cả bản debug của Android Studio đóng gói
JavaScript ngay trong APK và tắt chế độ hỗ trợ phát triển. Vì vậy thao tác Run/Build
trực tiếp trong Android Studio cũng chạy độc lập như bản release.

Build trên EAS:

```powershell
npm run build:android:eas
npm run build:ios
```

Không khai báo `EXPO_PUBLIC_API_URL` nếu muốn chạy SQLite độc lập. Để kết nối
backend web, khai báo ví dụ
`EXPO_PUBLIC_API_URL=https://api.example.com/api`. Có thể đặt
`EXPO_PUBLIC_DEFAULT_FAMILY_ID` để chọn gia phả mặc định.

## Schema tham chiếu

`database/db_full_current_project_seed.sql` là bản PostgreSQL tham chiếu lấy từ
website. Ứng dụng không chạy file này; migration SQLite tương ứng nằm trong
`src/services/localDatabase.ts`, còn hợp đồng API nằm trong
`src/services/localApi.ts`.
