-- Nội dung hoạt động dùng chung cho website và ứng dụng di động.
create type public.content_visibility as enum ('PUBLIC', 'INTERNAL');
create type public.post_status as enum ('DRAFT', 'PUBLISHED', 'HIDDEN');
create type public.event_status as enum ('UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  summary text not null default '',
  content text not null default '',
  category text not null default 'Tin tức',
  visibility public.content_visibility not null default 'INTERNAL',
  status public.post_status not null default 'DRAFT',
  author_id uuid not null references public.profiles(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.family_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '',
  location text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  visibility public.content_visibility not null default 'INTERNAL',
  status public.event_status not null default 'UPCOMING',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_ends_after_start check (ends_at is null or ends_at >= starts_at)
);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '',
  visibility public.content_visibility not null default 'INTERNAL',
  accent text not null default '#7A1F2B' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_family_status_created_idx on public.posts(family_id, status, created_at desc);
create index events_family_starts_idx on public.family_events(family_id, starts_at);
create index albums_family_created_idx on public.albums(family_id, created_at desc);

create trigger posts_updated_at before update on public.posts for each row execute function public.set_updated_at();
create trigger family_events_updated_at before update on public.family_events for each row execute function public.set_updated_at();
create trigger albums_updated_at before update on public.albums for each row execute function public.set_updated_at();

alter table public.posts enable row level security;
alter table public.family_events enable row level security;
alter table public.albums enable row level security;

create policy posts_select_family on public.posts for select using (private.is_family_member(family_id));
create policy posts_write_editor on public.posts for all using (private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[])) with check (private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[]));
create policy events_select_family on public.family_events for select using (private.is_family_member(family_id));
create policy events_write_editor on public.family_events for all using (private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[])) with check (private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[]));
create policy albums_select_family on public.albums for select using (private.is_family_member(family_id));
create policy albums_write_editor on public.albums for all using (private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[])) with check (private.has_family_role(family_id, array['OWNER', 'EDITOR']::public.family_role[]));
