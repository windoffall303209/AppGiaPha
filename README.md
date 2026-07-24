# Gia Phả Việt

Ứng dụng quản lý gia phả dành cho Android và iOS, được xây dựng bằng React Native,
Expo SDK 57 và TypeScript.

## Chức năng hiện có

- Điều hướng gốc bằng React Navigation, hỗ trợ nút Back và animation trên mobile.
- Đăng ký, đăng nhập, lưu phiên JWT bảo mật, cập nhật hồ sơ và đổi mật khẩu.
- Nhiều gia phả, nhiều người dùng và phân quyền OWNER/EDITOR/VIEWER.
- Tìm cây gia phả, gửi và xét duyệt yêu cầu liên kết hồ sơ.
- Phả đồ tự tính bố cục theo thế hệ, danh sách, tìm kiếm và tra cứu quan hệ.
- Thêm thành viên với kiểm tra năm sinh, năm mất và quan hệ cha mẹ.
- Gửi, so sánh, duyệt hoặc từ chối đề xuất chỉnh sửa hồ sơ.
- Sự kiện, tin tức, album có tìm kiếm và màn hình chi tiết.
- Chọn và tải ảnh đại diện, ảnh hoặc video album lên Supabase Storage.
- Trung tâm thông báo và cài đặt từng loại thông báo.
- Đồng bộ dữ liệu với PostgreSQL qua Supabase và bảo vệ bằng Row Level Security.

## Cấu hình backend Supabase

Ứng dụng không còn dùng AsyncStorage làm cơ sở dữ liệu nghiệp vụ. Trước khi chạy,
hãy tạo một dự án Supabase rồi sao chép tệp môi trường:

```powershell
Copy-Item .env.example .env
```

Điền `EXPO_PUBLIC_SUPABASE_URL` và `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trong
`.env`. Không đưa service-role key vào ứng dụng mobile.

Áp dụng lần lượt các migration trong `supabase/migrations` bằng Supabase CLI:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Các migration tạo bảng, khóa ngoại, hàm nghiệp vụ, chính sách RLS và hai bucket
`avatars`, `family-media`. Với màn hình đăng ký chỉ dùng tên đăng nhập hiện tại,
hãy tắt xác nhận email trong Supabase Auth. Khi bổ sung email thật, nên bật lại
xác nhận email trước khi phát hành production.

Sau khi đổi cấu hình plugin native như quyền truy cập thư viện ảnh, chạy lại
prebuild hoặc tạo EAS build mới.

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

## Phân quyền

- `OWNER`: quản trị gia phả, duyệt/từ chối yêu cầu và thêm thành viên.
- `EDITOR`: thêm và chỉnh sửa thành viên nhưng không được duyệt yêu cầu quản trị.
- `VIEWER`: chỉ xem dữ liệu.

UI chỉ hiển thị thao tác hợp lệ, đồng thời RLS và các hàm PostgreSQL tiếp tục kiểm
tra quyền ở máy chủ. Không được xem việc ẩn nút trên UI là lớp bảo mật duy nhất.
