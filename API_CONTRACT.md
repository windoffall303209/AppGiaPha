# API contract đồng bộ với web

Nguồn chuẩn: `Thanhkon/web-gia-pha` nhánh `develop`, commit
`2363eff96900169e6f1631389a2143ef0a4a792a`, ngày 04/08/2026.

Mọi đường dẫn dưới đây có prefix `/api` khi gọi NestJS. `apiRequest` tự giữ
nguyên đường dẫn tương đối cho cả backend thật và SQLite cục bộ.

## Auth

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /auth/refresh-token`, `POST /auth/logout`
- `POST /auth/forgot-password`, `POST /auth/reset-password`
- `POST /auth/change-password`

## Users

- `POST /users`, `GET /users`
- `GET /users/email/:email`
- `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id`

## Gia phả, thành viên và quan hệ

- `POST /families`
- `GET /families/:familyId`, `PATCH /families/:familyId`,
  `DELETE /families/:familyId`
- `POST /families/:familyId/cover-image`
- `GET /families/:familyId/members`, `POST /families/:familyId/members`
- `GET /families/:familyId/members/:memberId`
- `GET /members/:id`, `PATCH /members/:id`, `DELETE /members/:id`
- `POST /members/:id/avatar`
- `POST /parent-child-relations`, `POST /marriages`

## Sự kiện

- `POST /families/:familyId/events`, `GET /families/:familyId/events`
- `GET /events/:id`, `PATCH /events/:id`, `DELETE /events/:id`
- `POST /events/:id/cover-image`, `PATCH /events/:id/restore`
- Query danh sách: `status`, `visibility`, `eventType`, `includeDeleted`

## Bài viết

- `POST /families/:familyId/posts`, `GET /families/:familyId/posts`
- `GET /posts/:id`, `PATCH /posts/:id`, `DELETE /posts/:id`
- `PATCH /posts/:id/restore`, `POST /posts/uploads/images`
- Query danh sách: `status`, `visibility`, `includeDeleted`

## Vinh danh

- `POST /families/:familyId/honors`, `GET /families/:familyId/honors`
- `GET /honors/:id`, `PATCH /honors/:id`, `DELETE /honors/:id`
- `POST /honors/:id/image`, `PATCH /honors/:id/restore`
- Query danh sách: `memberId`, `status`, `honorType`, `includeDeleted`

## Yêu cầu chỉnh sửa

- `POST /families/:familyId/edit-requests`
- `GET /families/:familyId/edit-requests?status=...`
- `GET /edit-requests/:id`, `DELETE /edit-requests/:id`
- `PATCH /edit-requests/:id/approve`, `PATCH /edit-requests/:id/reject`

## Album và media

- `POST /families/:familyId/albums`, `GET /families/:familyId/albums`
- `GET /albums/:id`, `PATCH /albums/:id`, `DELETE /albums/:id`
- `POST /albums/:id/cover-image`, `PATCH /albums/:id/restore`
- `POST /albums/:id/media`, `POST /albums/:id/media/uploads`
- `PATCH /albums/:id/media/:mediaId`, `DELETE /albums/:id/media/:mediaId`
- `PATCH /albums/:id/media/:mediaId/restore`
- Query danh sách: `status`, `visibility`, `includeDeleted`; chi tiết album hỗ
  trợ `includeDeletedMedia`.

## Quy ước upload

- Tên multipart field là `image` cho cover/avatar/post/honor.
- Tên multipart field là `file` cho media album; mô tả dùng field
  `description`.
- SQLite lưu URI/data URL và để các cột public ID là `NULL`; backend thật lưu URL
  cùng public ID Cloudinary trong đúng các cột TypeORM tương ứng.
