# Supabase legacy

Thư mục này chỉ được giữ lại để tham chiếu lịch sử các phiên bản Android cũ.

Từ phiên bản đồng bộ với website nhánh `develop`, ứng dụng **không còn truy cập
Supabase trực tiếp**. Nguồn dữ liệu chính thức là PostgreSQL và mọi nghiệp vụ đi
qua REST API NestJS của website.

Không chạy các migration trong thư mục này cho môi trường mới. Hãy dùng
`database/db_full_current_project_seed.sql`.

