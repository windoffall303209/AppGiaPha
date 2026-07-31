# Supabase legacy

Thư mục này chỉ được giữ lại để tham chiếu lịch sử các phiên bản Android cũ.

Ứng dụng **không còn truy cập Supabase trực tiếp**. Trên nhánh `testapp`, mọi
nghiệp vụ chạy qua API cục bộ và database SQLite riêng trên thiết bị.

Không chạy các migration trong thư mục này cho môi trường mới. Hãy dùng
`src/services/localDatabase.ts`; file PostgreSQL trong `database` chỉ để đối chiếu.
