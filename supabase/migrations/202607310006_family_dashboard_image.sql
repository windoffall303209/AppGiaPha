-- Ảnh nền Hero riêng theo gia phả, tương ứng chức năng tải ảnh nền của web.
alter table public.families
  add column if not exists dashboard_image_url text;

alter table public.media_assets
  drop constraint if exists media_assets_entity_type_check;
alter table public.media_assets
  add constraint media_assets_entity_type_check
  check (entity_type is null or entity_type in ('profile', 'member', 'album', 'event', 'post', 'family_dashboard'));

create or replace function public.update_owned_family_dashboard_media(
  target_family_id uuid,
  new_dashboard_title text default '',
  new_dashboard_message text default '',
  new_marquee_message text default '',
  new_dashboard_image_url text default null
)
returns public.families
language plpgsql
security definer
set search_path = public
as $$
declare updated_family public.families;
begin
  if not private.has_family_role(target_family_id, array['OWNER']::public.family_role[]) then
    raise exception 'FAMILY_OWNER_REQUIRED';
  end if;

  update public.families
  set dashboard_title = trim(new_dashboard_title),
      dashboard_message = trim(new_dashboard_message),
      marquee_message = trim(new_marquee_message),
      dashboard_image_url = nullif(trim(coalesce(new_dashboard_image_url, '')), '')
  where id = target_family_id
  returning * into updated_family;
  return updated_family;
end;
$$;

revoke all on function public.update_owned_family_dashboard_media(uuid, text, text, text, text) from public;
grant execute on function public.update_owned_family_dashboard_media(uuid, text, text, text, text) to authenticated;
