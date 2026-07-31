-- Bài viết có trạng thái xuất bản rõ ràng; media có mô tả và liên kết bài viết.
alter table public.posts
  add column if not exists cover_url text,
  add column if not exists content_blocks jsonb not null default '[]'::jsonb
    check (jsonb_typeof(content_blocks) = 'array');

alter table public.media_assets
  add column if not exists caption text not null default '';

alter table public.media_assets
  drop constraint if exists media_assets_entity_type_check;
alter table public.media_assets
  add constraint media_assets_entity_type_check
  check (entity_type is null or entity_type in ('profile', 'member', 'album', 'event', 'post'));

drop policy if exists posts_select_family on public.posts;
create policy posts_select_published_or_editor on public.posts
for select to authenticated
using (
  private.is_family_member(family_id)
  and (
    status = 'PUBLISHED'
    or private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[])
  )
);

create policy media_update_owner on public.media_assets
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy media_delete_owner on public.media_assets
for delete to authenticated
using (owner_id = (select auth.uid()));
