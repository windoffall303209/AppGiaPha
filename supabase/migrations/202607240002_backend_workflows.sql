alter table public.family_link_requests
add column username citext not null default '';

drop policy if exists families_select_member on public.families;
create policy families_select_authenticated on public.families
for select to authenticated
using (true);

create or replace function private.shares_family_with(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships mine
    join public.family_memberships theirs
      on theirs.family_id = mine.family_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = target_user_id
  );
$$;

create policy profiles_select_family_peer on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or (select private.shares_family_with(id))
);

create or replace function public.search_family_candidates(
  target_family_id uuid
)
returns table (
  id uuid,
  full_name text,
  initials text,
  birth_year integer,
  generation integer,
  branch text,
  gender text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    member.id,
    member.full_name,
    member.initials,
    member.birth_year,
    member.generation,
    member.branch,
    member.gender
  from public.members member
  left join public.family_memberships membership
    on membership.family_id = member.family_id
   and membership.linked_member_id = member.id
  where member.family_id = target_family_id
    and membership.linked_member_id is null
  order by member.generation, member.birth_year, member.full_name
  limit 100;
$$;

create or replace function public.review_member_edit_request(
  request_id uuid,
  approve boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.member_edit_requests;
  member_name text;
begin
  select * into request_row
  from public.member_edit_requests
  where id = request_id
  for update;

  if request_row.id is null or request_row.status <> 'pending' then
    raise exception 'REQUEST_NOT_PENDING';
  end if;
  if not private.has_family_role(
    request_row.family_id,
    array['OWNER']::public.family_role[]
  ) then
    raise exception 'FORBIDDEN';
  end if;

  select full_name into member_name
  from public.members
  where id = request_row.member_id;

  if approve then
    update public.members
    set
      full_name = coalesce(request_row.changes ->> 'fullName', full_name),
      birth_year = coalesce(
        (request_row.changes ->> 'birthYear')::integer,
        birth_year
      ),
      death_year = case
        when request_row.changes ? 'deathYear'
          then nullif(request_row.changes ->> 'deathYear', '')::integer
        else death_year
      end,
      hometown = coalesce(request_row.changes ->> 'hometown', hometown),
      address = coalesce(request_row.changes ->> 'address', address),
      occupation = coalesce(request_row.changes ->> 'occupation', occupation),
      biography = coalesce(request_row.changes ->> 'biography', biography),
      status = coalesce(
        (request_row.changes ->> 'status')::public.member_status,
        status
      )
    where id = request_row.member_id;
  end if;

  update public.member_edit_requests
  set
    status = case when approve then 'approved' else 'rejected' end,
    reviewed_by = (select auth.uid()),
    reviewed_at = now()
  where id = request_id;

  insert into public.notifications (
    user_id,
    family_id,
    type,
    title,
    message
  )
  values (
    request_row.requested_by,
    request_row.family_id,
    'member',
    case
      when approve then 'Đề xuất đã được duyệt'
      else 'Đề xuất chưa được chấp nhận'
    end,
    case
      when approve then 'Hồ sơ ' || member_name || ' đã được cập nhật.'
      else 'Đề xuất chỉnh sửa hồ sơ ' || member_name || ' đã bị từ chối.'
    end
  );
end;
$$;

create or replace function public.review_family_link_request(
  request_id uuid,
  approve boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.family_link_requests;
  member_name text;
begin
  select * into request_row
  from public.family_link_requests
  where id = request_id
  for update;

  if request_row.id is null or request_row.status <> 'pending' then
    raise exception 'REQUEST_NOT_PENDING';
  end if;
  if not private.has_family_role(
    request_row.family_id,
    array['OWNER']::public.family_role[]
  ) then
    raise exception 'FORBIDDEN';
  end if;

  if approve then
    insert into public.family_memberships (
      family_id,
      user_id,
      role,
      linked_member_id
    )
    values (
      request_row.family_id,
      request_row.user_id,
      'VIEWER',
      request_row.member_id
    )
    on conflict (family_id, user_id)
    do update set linked_member_id = excluded.linked_member_id;
  end if;

  update public.family_link_requests
  set
    status = case when approve then 'approved' else 'rejected' end,
    reviewed_by = (select auth.uid()),
    reviewed_at = now()
  where id = request_id;

  select full_name into member_name
  from public.members
  where id = request_row.member_id;

  insert into public.notifications (
    user_id,
    family_id,
    type,
    title,
    message
  )
  values (
    request_row.user_id,
    request_row.family_id,
    'link',
    case
      when approve then 'Yêu cầu liên kết đã được duyệt'
      else 'Yêu cầu liên kết bị từ chối'
    end,
    case
      when approve then 'Tài khoản đã liên kết với hồ sơ ' || member_name || '.'
      else 'Yêu cầu liên kết với hồ sơ ' || member_name || ' chưa được chấp nhận.'
    end
  );
end;
$$;

create or replace function public.unlink_current_account(target_family_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.family_memberships
  set linked_member_id = null
  where family_id = target_family_id
    and user_id = (select auth.uid());
$$;

revoke all on function public.review_member_edit_request(uuid, boolean)
from public;
revoke all on function public.review_family_link_request(uuid, boolean)
from public;
revoke all on function public.unlink_current_account(uuid)
from public;
grant execute on function public.review_member_edit_request(uuid, boolean)
to authenticated;
grant execute on function public.review_family_link_request(uuid, boolean)
to authenticated;
grant execute on function public.unlink_current_account(uuid)
to authenticated;
grant execute on function public.search_family_candidates(uuid)
to authenticated;
