# Đối chiếu Android `testapp` với web `develop`

Nguồn chuẩn: `Thanhkon/web-gia-pha`, nhánh `develop`, commit
`2363eff96900169e6f1631389a2143ef0a4a792a` (đối chiếu ngày 04/08/2026).

## Kiến trúc nhánh độc lập

```text
Màn hình Android -> apiRequest -> NestJS web (khi có EXPO_PUBLIC_API_URL)
                             \-> localApi -> SQLite (khi không cấu hình URL)
```

Nhánh `testapp` hỗ trợ hai transport với cùng đường dẫn và DTO. Mặc định app dùng
SQLite độc lập; đặt `EXPO_PUBLIC_API_URL` tới URL NestJS có hậu tố `/api` để dùng
chung backend và PostgreSQL của website.

## Bảng đối chiếu endpoint

| Nghiệp vụ | Tên API được giữ nguyên |
| --- | --- |
| Đăng ký, đăng nhập, phiên | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/refresh-token` |
| Gia phả và thành viên | `/families/:id`, `/families/:id/members`, `/members/:id`, upload cover/avatar |
| Quan hệ phả hệ | `/parent-child-relations`, `/marriages` |
| Sự kiện | `/families/:id/events`, `/events/:id`, restore và upload cover |
| Bài viết | `/families/:id/posts`, `/posts/:id`, restore, `/posts/uploads/images` |
| Vinh danh | `/families/:id/honors`, `/honors/:id`, restore và upload image |
| Album và media | `/families/:id/albums`, `/albums/:id/media`, upload và restore |
| Đề xuất sửa thành viên | `/families/:id/edit-requests`, `/edit-requests/:id/approve|reject` |
| Hồ sơ, mật khẩu | `/users/:id`, `/auth/change-password` |

## Cơ sở dữ liệu

`src/services/localDatabase.ts` tạo đủ 13 bảng tương ứng entities của backend web:

- `users`, `refresh_tokens`, `password_reset_tokens`
- `families`, `members`, `parent_child_relations`, `marriages`
- `events`, `posts`, `honors`, `edit_requests`
- `albums`, `album_media`

Tên bảng, cột camelCase, khóa ngoại và chỉ mục được giữ nguyên. Schema hiện gồm
các cột Cloudinary mới: `coverImagePublicId`, `avatarPublicId`,
`thumbnailPublicId`, `imagePublicId` và `cloudinaryPublicId`. SQLite thay các
kiểu riêng của PostgreSQL bằng kiểu tương đương trên thiết bị.

Các chức năng web chưa có bảng tương ứng như membership theo tài khoản, liên kết
tài khoản-thành viên và notification vẫn được lưu bằng SecureStore hoặc báo chưa
hỗ trợ; app không thêm bảng làm lệch schema chính thức.
