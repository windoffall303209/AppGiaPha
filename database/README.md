# Schema PostgreSQL tham chiếu

`db_full_current_project_seed.sql` là bản sao schema và dữ liệu mẫu từ website
nhánh `develop`, commit `2363eff96900169e6f1631389a2143ef0a4a792a`.

Ở chế độ SQLite, app không thực thi file SQL này; file dùng để đối chiếu tên
bảng, khóa ngoại, chỉ mục và dữ liệu mẫu. Schema thực thi trên thiết bị nằm tại
`src/services/localDatabase.ts`. Khi cấu hình `EXPO_PUBLIC_API_URL`, app gọi
backend NestJS và PostgreSQL của website thay cho SQLite.

Backend commit trên có thêm các cột định danh Cloudinary trong TypeORM entities
nhưng file seed PostgreSQL của web chưa được cập nhật các cột này. Migration
SQLite bám entities đang chạy vì đó là schema thực tế mà backend tạo ra.

Ứng dụng không đọc cấu hình kết nối PostgreSQL. File SQL có lệnh `DROP TABLE`, vì
vậy chỉ dùng để đối chiếu schema và không được thực thi trong quy trình chạy app.

Tài khoản mẫu trong cả bản tham chiếu và SQLite của app:

- `admin@test.com` / `123456`
- `member@test.com` / `123456`
- `cuong@test.com` / `123456`
- `other@test.com` / `123456`
