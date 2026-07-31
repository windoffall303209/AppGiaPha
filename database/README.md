# Schema PostgreSQL tham chiếu

`db_full_current_project_seed.sql` là bản sao schema và dữ liệu mẫu từ website
nhánh `develop`, commit `a2a3d5fe243f5407aae7c2148a3f8c6982f7486c`.

Nhánh Android `testapp` không chạy PostgreSQL và không thực thi file SQL này.
File chỉ dùng để đối chiếu tên bảng, tên cột, khóa ngoại, chỉ mục và dữ liệu mẫu.
Schema thực thi trên thiết bị nằm tại `src/services/localDatabase.ts`.

Nếu cần kiểm tra độc lập bản PostgreSQL, chỉ chạy file trên database phát triển
đã sao lưu vì script có lệnh `DROP TABLE`:

```powershell
psql -h localhost -p 5432 -U postgres -d gia_pha_db -f database/db_full_current_project_seed.sql
```

Tài khoản mẫu trong cả bản tham chiếu và SQLite của app:

- `admin@test.com` / `123456`
- `member@test.com` / `123456`
- `cuong@test.com` / `123456`
- `other@test.com` / `123456`
