create extension if not exists pgcrypto;
create extension if not exists citext;

create type public.family_role as enum ('OWNER', 'EDITOR', 'VIEWER');
create type public.request_status as enum ('pending', 'approved', 'rejected');
create type public.member_status as enum ('living', 'deceased');
create type public.relationship_type as enum (
  'PARENT',
  'SPOUSE',
  'ADOPTIVE_PARENT',
  'GUARDIAN'
);
create type public.media_kind as enum ('image', 'video');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext not null unique,
  full_name text not null default '',
  nickname text not null default '',
  gender text check (gender is null or gender in ('male', 'female')),
  birth_year integer check (birth_year is null or birth_year between 1000 and 9999),
  hometown text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique,
  name text not null,
  origin text not null default '',
  founded_year integer check (
    founded_year is null or founded_year between 1000 and 9999
  ),
  description text not null default '',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  full_name text not null,
  initials text not null default '',
  gender text not null check (gender in ('male', 'female')),
  birth_year integer not null check (birth_year between 1000 and 9999),
  death_year integer check (
    death_year is null or death_year between birth_year and 9999
  ),
  generation integer not null check (generation > 0),
  branch text not null default '',
  relation_label text,
  status public.member_status not null default 'living',
  hometown text not null default '',
  address text not null default '',
  occupation text not null default '',
  biography text not null default '',
  avatar_url text,
  father_id uuid references public.members(id) on delete set null,
  mother_id uuid references public.members(id) on delete set null,
  spouse_id uuid references public.members(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint member_not_own_parent check (
    id <> father_id and id <> mother_id and id <> spouse_id
  )
);

create table public.family_memberships (
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.family_role not null default 'VIEWER',
  linked_member_id uuid references public.members(id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table public.relationships (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  from_member_id uuid not null references public.members(id) on delete cascade,
  to_member_id uuid not null references public.members(id) on delete cascade,
  relationship_type public.relationship_type not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint relationship_distinct_members check (from_member_id <> to_member_id),
  unique (family_id, from_member_id, to_member_id, relationship_type)
);

create table public.member_edit_requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  requested_by uuid not null references public.profiles(id),
  changes jsonb not null check (jsonb_typeof(changes) = 'object'),
  status public.request_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.family_link_requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  status public.request_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index family_link_one_pending_per_user_family
  on public.family_link_requests(family_id, user_id)
  where status = 'pending';

create table public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  events boolean not null default true,
  articles boolean not null default true,
  member_changes boolean not null default true,
  sound boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  family_id uuid references public.families(id) on delete cascade,
  type text not null check (type in ('link', 'event', 'article', 'member')),
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.families(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  storage_bucket text not null,
  storage_path text not null,
  kind public.media_kind not null,
  mime_type text not null,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  public_url text not null,
  created_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);

create index family_memberships_user_idx
  on public.family_memberships(user_id, family_id);
create index members_family_generation_idx
  on public.members(family_id, generation);
create index members_family_parents_idx
  on public.members(family_id, father_id, mother_id);
create index relationships_family_from_idx
  on public.relationships(family_id, from_member_id);
create index relationships_family_to_idx
  on public.relationships(family_id, to_member_id);
create index notifications_user_created_idx
  on public.notifications(user_id, created_at desc);
create index edit_requests_family_status_idx
  on public.member_edit_requests(family_id, status, created_at desc);

create schema if not exists private;
revoke all on schema private from public;

create or replace function private.is_family_member(target_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships membership
    where membership.family_id = target_family_id
      and membership.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_family_role(
  target_family_id uuid,
  allowed_roles public.family_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships membership
    where membership.family_id = target_family_id
      and membership.user_id = (select auth.uid())
      and membership.role = any(allowed_roles)
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  insert into public.notification_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();
create trigger families_updated_at
before update on public.families
for each row execute procedure public.set_updated_at();
create trigger members_updated_at
before update on public.members
for each row execute procedure public.set_updated_at();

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

  insert into public.families (name, code, origin, created_by)
  values (
    trim(family_name),
    upper(trim(family_code)),
    trim(family_origin),
    (select auth.uid())
  )
  returning * into created_family;

  insert into public.family_memberships (family_id, user_id, role)
  values (created_family.id, (select auth.uid()), 'OWNER');

  return created_family;
end;
$$;

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_memberships enable row level security;
alter table public.members enable row level security;
alter table public.relationships enable row level security;
alter table public.member_edit_requests enable row level security;
alter table public.family_link_requests enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notifications enable row level security;
alter table public.media_assets enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated
using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy families_select_member on public.families
for select to authenticated
using ((select private.is_family_member(id)));
create policy families_update_owner on public.families
for update to authenticated
using ((select private.has_family_role(id, array['OWNER']::public.family_role[])))
with check ((select private.has_family_role(id, array['OWNER']::public.family_role[])));

create policy memberships_select_family on public.family_memberships
for select to authenticated
using (
  user_id = (select auth.uid())
  or (select private.is_family_member(family_id))
);
create policy memberships_insert_owner on public.family_memberships
for insert to authenticated
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
);
create policy memberships_update_owner on public.family_memberships
for update to authenticated
using (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
)
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
);

create policy members_select_family on public.members
for select to authenticated
using ((select private.is_family_member(family_id)));
create policy members_insert_editor on public.members
for insert to authenticated
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER', 'EDITOR']::public.family_role[]
  ))
  and created_by = (select auth.uid())
);
create policy members_update_editor on public.members
for update to authenticated
using (
  (select private.has_family_role(
    family_id,
    array['OWNER', 'EDITOR']::public.family_role[]
  ))
)
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER', 'EDITOR']::public.family_role[]
  ))
);
create policy members_delete_owner on public.members
for delete to authenticated
using (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
);

create policy relationships_select_family on public.relationships
for select to authenticated
using ((select private.is_family_member(family_id)));
create policy relationships_write_editor on public.relationships
for all to authenticated
using (
  (select private.has_family_role(
    family_id,
    array['OWNER', 'EDITOR']::public.family_role[]
  ))
)
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER', 'EDITOR']::public.family_role[]
  ))
  and created_by = (select auth.uid())
);

create policy edit_requests_select_family on public.member_edit_requests
for select to authenticated
using ((select private.is_family_member(family_id)));
create policy edit_requests_insert_member on public.member_edit_requests
for insert to authenticated
with check (
  (select private.is_family_member(family_id))
  and requested_by = (select auth.uid())
);
create policy edit_requests_review_owner on public.member_edit_requests
for update to authenticated
using (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
)
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
);

create policy link_requests_select_relevant on public.family_link_requests
for select to authenticated
using (
  user_id = (select auth.uid())
  or (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
);
create policy link_requests_insert_own on public.family_link_requests
for insert to authenticated
with check (user_id = (select auth.uid()));
create policy link_requests_review_owner on public.family_link_requests
for update to authenticated
using (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
)
with check (
  (select private.has_family_role(
    family_id,
    array['OWNER']::public.family_role[]
  ))
);

create policy preferences_own on public.notification_preferences
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy notifications_own on public.notifications
for select to authenticated
using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy notifications_insert_family_editor on public.notifications
for insert to authenticated
with check (
  user_id = (select auth.uid())
  or (
    family_id is not null
    and (select private.has_family_role(
      family_id,
      array['OWNER', 'EDITOR']::public.family_role[]
    ))
  )
);

create policy media_select_family on public.media_assets
for select to authenticated
using (
  owner_id = (select auth.uid())
  or (
    family_id is not null
    and (select private.is_family_member(family_id))
  )
);
create policy media_insert_owner on public.media_assets
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (
    family_id is null
    or (select private.has_family_role(
      family_id,
      array['OWNER', 'EDITOR']::public.family_role[]
    ))
  )
);

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('family-media', 'family-media', true)
on conflict (id) do update set public = excluded.public;

create policy storage_avatar_insert_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy storage_avatar_update_own on storage.objects
for update to authenticated
using (
  bucket_id = 'avatars'
  and owner_id = (select auth.uid())::text
)
with check (
  bucket_id = 'avatars'
  and owner_id = (select auth.uid())::text
);
create policy storage_family_media_insert_editor on storage.objects
for insert to authenticated
with check (
  bucket_id = 'family-media'
  and (select private.has_family_role(
    ((storage.foldername(name))[1])::uuid,
    array['OWNER', 'EDITOR']::public.family_role[]
  ))
);
create policy storage_delete_own on storage.objects
for delete to authenticated
using (
  bucket_id in ('avatars', 'family-media')
  and owner_id = (select auth.uid())::text
);
