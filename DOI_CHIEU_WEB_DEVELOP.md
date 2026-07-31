# Đối chiếu Android `testapp` với web `develop`

Nguồn chuẩn: `Thanhkon/web-gia-pha`, nhánh `develop`, commit
`a2a3d5fe243f5407aae7c2148a3f8c6982f7486c`.

## Kiến trúc nhánh độc lập

```text
Màn hình Android
       |
       v
apiRequest (giữ tên endpoint web)
       |
       v
localApi -> SQLite gia_pha_viet_testapp.db
```

Nhánh `testapp` không gọi NestJS và không truy cập PostgreSQL/Supabase. API cục
bộ giữ nguyên đường dẫn và DTO mà các màn hình đã dùng để luồng nghiệp vụ không
đổi, còn dữ liệu được tách riêng trên từng thiết bị.

## Bảng đối chiếu endpoint

| Nghiệp vụ | Tên API được giữ nguyên |
| --- | --- |
| Đăng ký, đăng nhập, phiên | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/refresh-token` |
| Gia phả và thành viên | `/families/:id`, `/families/:id/members`, `/members/:id` |
| Quan hệ phả hệ | `/parent-child-relations`, `/marriages` |
| Sự kiện | `/families/:id/events`, `/events/:id` |
| Bài viết | `/families/:id/posts`, `/posts/:id`, `/posts/uploads/images` |
| Album và media | `/families/:id/albums`, `/albums/:id/media` |
| Đề xuất sửa thành viên | `/families/:id/edit-requests`, `/edit-requests/:id/approve|reject` |
| Hồ sơ, mật khẩu | `/users/:id`, `/auth/change-password` |

## Cơ sở dữ liệu

`src/services/localDatabase.ts` tạo đủ 13 bảng tương ứng bản web:

- `users`, `refresh_tokens`, `password_reset_tokens`
- `families`, `members`, `parent_child_relations`, `marriages`
- `events`, `posts`, `honors`, `edit_requests`
- `albums`, `album_media`

Tên bảng, cột camelCase, khóa ngoại và chỉ mục được giữ nguyên. SQLite thay các
kiểu riêng của PostgreSQL bằng kiểu tương đương trên thiết bị.

Các chức năng web chưa có bảng tương ứng như membership theo tài khoản, liên kết
tài khoản-thành viên và notification vẫn được lưu bằng SecureStore hoặc báo chưa
hỗ trợ; app không thêm bảng làm lệch schema chính thức.
