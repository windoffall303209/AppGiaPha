-- Một tài khoản có thể quản lý/tham gia nhiều gia phả như luồng website.
alter table public.profiles
  add column if not exists active_family_id uuid
  references public.families(id) on delete set null;

update public.profiles profile
set active_family_id = memberships.family_id
from lateral (
  select family_id
  from public.family_memberships
  where user_id = profile.id
  order by joined_at
  limit 1
) memberships
where profile.active_family_id is null;

create or replace function public.set_active_family(target_family_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if not exists (
    select 1 from public.family_memberships
    where family_id = target_family_id and user_id = (select auth.uid())
  ) then
    raise exception 'FAMILY_ACCESS_DENIED';
  end if;
  update public.profiles
  set active_family_id = target_family_id
  where id = (select auth.uid());
end;
$$;

create or replace function public.create_family(
  family_name text,
  family_code text,
  family_origin text default ''
)
returns public.families
language plpgsql
security definer
set search_path = public
as $$
declare
  created_family public.families;
begin
  if (select auth.uid()) is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if length(trim(family_name)) = 0 or length(trim(family_code)) = 0 then
    raise exception 'FAMILY_NAME_AND_CODE_REQUIRED';
  end if;
  insert into public.families (name, code, origin, created_by)
  values (trim(family_name), upper(trim(family_code)), trim(family_origin), (select auth.uid()))
  returning * into created_family;
  insert into public.family_memberships (family_id, user_id, role)
  values (created_family.id, (select auth.uid()), 'OWNER');
  update public.profiles set active_family_id = created_family.id where id = (select auth.uid());
  return created_family;
end;
$$;

create or replace function public.update_owned_family(
  target_family_id uuid,
  family_name text,
  family_code text,
  family_origin text,
  family_description text,
  family_founded_year integer default null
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
  set name = trim(family_name), code = upper(trim(family_code)), origin = trim(family_origin),
      description = trim(family_description), founded_year = family_founded_year
  where id = target_family_id
  returning * into updated_family;
  return updated_family;
end;
$$;

create or replace function public.delete_owned_family(target_family_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not private.has_family_role(target_family_id, array['OWNER']::public.family_role[]) then
    raise exception 'FAMILY_OWNER_REQUIRED';
  end if;
  delete from public.families where id = target_family_id;
end;
$$;

revoke all on function public.set_active_family(uuid) from public;
revoke all on function public.update_owned_family(uuid, text, text, text, text, integer) from public;
revoke all on function public.delete_owned_family(uuid) from public;
grant execute on function public.set_active_family(uuid) to authenticated;
grant execute on function public.update_owned_family(uuid, text, text, text, text, integer) to authenticated;
grant execute on function public.delete_owned_family(uuid) to authenticated;
