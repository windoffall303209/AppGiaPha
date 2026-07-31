# Schema PostgreSQL tham chiếu

`db_full_current_project_seed.sql` là bản sao schema và dữ liệu mẫu từ website
nhánh `develop`, commit `a2a3d5fe243f5407aae7c2148a3f8c6982f7486c`.

Nhánh Android `testapp` không chạy PostgreSQL và không thực thi file SQL này.
File chỉ dùng để đối chiếu tên bảng, tên cột, khóa ngoại, chỉ mục và dữ liệu mẫu.
Schema thực thi trên thiết bị nằm tại `src/services/localDatabase.ts`.

Ứng dụng không đọc cấu hình kết nối PostgreSQL. File SQL có lệnh `DROP TABLE`, vì
vậy chỉ dùng để đối chiếu schema và không được thực thi trong quy trình chạy app.

Tài khoản mẫu trong cả bản tham chiếu và SQLite của app:

- `admin@test.com` / `123456`
- `member@test.com` / `123456`
- `cuong@test.com` / `123456`
- `other@test.com` / `123456`
