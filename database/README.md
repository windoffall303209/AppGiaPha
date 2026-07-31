# Cơ sở dữ liệu chính thức

Ứng dụng Android dùng chung backend NestJS và PostgreSQL với website ở nhánh
`develop`. File `db_full_current_project_seed.sql` được sao chép nguyên nội dung
từ commit web `a2a3d5fe243f5407aae7c2148a3f8c6982f7486c`.

## Khởi tạo dữ liệu cục bộ

Tạo một database PostgreSQL trống rồi chạy:

```powershell
psql -h localhost -p 5432 -U postgres -d gia_pha_db -f database/db_full_current_project_seed.sql
```

File seed có lệnh `DROP TABLE`, vì vậy chỉ chạy trên database phát triển hoặc
database đã được sao lưu. Nó tạo đầy đủ bảng, khóa ngoại, chỉ mục và dữ liệu mẫu
đúng với backend web.

Các tài khoản kiểm thử:

- `admin@test.com` / `123456`
- `member@test.com` / `123456`
- `cuong@test.com` / `123456`
- `other@test.com` / `123456`

## Kết nối backend web

Backend NestJS đọc các biến môi trường sau:

```dotenv
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=gia_pha_db
DB_SYNCHRONIZE=false
DB_RETRY_ATTEMPTS=10
JWT_SECRET=thay-bang-chuoi-bi-mat-dai-va-ngau-nhien
CORS_ORIGIN=http://localhost:5173
```

Sau khi backend chạy ở cổng `3000`, Android Emulator truy cập API qua
`http://10.0.2.2:3000/api`. Thiết bị thật phải dùng địa chỉ IP LAN của máy chạy
backend, ví dụ `http://192.168.1.10:3000/api`.

