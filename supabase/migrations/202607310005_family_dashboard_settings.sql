-- Nội dung trang đầu của mỗi gia phả, tương ứng cấu hình Dashboard của web.
alter table public.families
  add column if not exists dashboard_title text not null default '',
  add column if not exists dashboard_message text not null default '',
  add column if not exists marquee_message text not null default '',
  add constraint families_dashboard_title_length check (char_length(dashboard_title) <= 160),
  add constraint families_dashboard_message_length check (char_length(dashboard_message) <= 500),
  add constraint families_marquee_message_length check (char_length(marquee_message) <= 300);

create or replace function public.update_owned_family_dashboard(
  target_family_id uuid,
  new_dashboard_title text default '',
  new_dashboard_message text default '',
  new_marquee_message text default ''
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
      marquee_message = trim(new_marquee_message)
  where id = target_family_id
  returning * into updated_family;
  return updated_family;
end;
$$;

revoke all on function public.update_owned_family_dashboard(uuid, text, text, text) from public;
grant execute on function public.update_owned_family_dashboard(uuid, text, text, text) to authenticated;
