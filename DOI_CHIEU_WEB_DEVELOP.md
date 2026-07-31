# Đối chiếu Android với web `develop`

Nguồn chuẩn: `Thanhkon/web-gia-pha`, nhánh `develop`, commit
`a2a3d5fe243f5407aae7c2148a3f8c6982f7486c`.

## Kiến trúc thống nhất

```text
Android / Website
        |
        v
NestJS REST API (/api)
        |
        v
PostgreSQL gia_pha_db
```

Android không truy cập Supabase hoặc PostgreSQL trực tiếp. JWT, cách refresh
token, URL endpoint, DTO và trạng thái dữ liệu đều theo backend của website.

## Bảng đối chiếu endpoint

| Nghiệp vụ | Android | API web |
| --- | --- | --- |
| Đăng ký, đăng nhập, phiên | `LoginScreen`, `RegisterScreen`, `apiClient` | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/refresh-token` |
| Gia phả và thành viên | tab Gia phả | `/families/:id`, `/families/:id/members`, `/members/:id` |
| Quan hệ phả hệ | phả đồ, thêm thành viên | `/parent-child-relations`, `/marriages` |
| Sự kiện | tab Hoạt động | `/families/:id/events`, `/events/:id` |
| Bài viết | tab Hoạt động | `/families/:id/posts`, `/posts/:id`, `/posts/uploads/images` |
| Album và media | tab Hoạt động | `/families/:id/albums`, `/albums/:id/media` |
| Đề xuất sửa thành viên | tab Tài khoản | `/families/:id/edit-requests`, `/edit-requests/:id/approve|reject` |
| Hồ sơ, mật khẩu | tab Tài khoản | `/users/:id`, `/auth/change-password` |

## Cơ sở dữ liệu

`database/db_full_current_project_seed.sql` là bản sao nội dung của file seed
trong web `develop`. Nó gồm 13 bảng nghiệp vụ:

- `users`, `refresh_tokens`, `password_reset_tokens`
- `families`, `members`, `parent_child_relations`, `marriages`
- `events`, `posts`, `edit_requests`
- `albums`, `album_media`, cùng bảng `honors`

Schema giữ nguyên tên cột camelCase, khóa ngoại, chỉ mục, kiểu `jsonb` cho nội
dung bài viết và dữ liệu mẫu của web.

## Khác biệt do backend web chưa hỗ trợ

Backend hiện không có endpoint `GET /families`, bảng membership/role, liên kết
tài khoản với thành viên, thông báo, tùy chọn thông báo và các trường
`dashboardTitle`/`marqueeMessage`.

Vì mục tiêu là dùng database giống hệt web, Android không thêm bảng riêng:

- quyền được suy ra giống frontend web: tài khoản quản trị là `OWNER`, tài
  khoản khác là `VIEWER`;
- gia phả mặc định là mã `1`, có thể đổi bằng
  `EXPO_PUBLIC_DEFAULT_FAMILY_ID`;
- tùy chọn và trạng thái thông báo chỉ lưu cục bộ;
- ảnh dashboard dùng `families.coverImageUrl`, lời giới thiệu dùng
  `families.description`;
- luồng liên kết tài khoản trả thông báo chưa được backend web hỗ trợ.

Khi backend web bổ sung các endpoint này, Android chỉ cần thay phần lưu cục bộ
trong `backendService` mà không cần đổi màn hình.
