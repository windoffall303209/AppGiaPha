alter table public.media_assets
add column entity_type text check (
  entity_type is null or entity_type in ('profile', 'member', 'album', 'event')
),
add column entity_id text;

create index media_assets_entity_idx
on public.media_assets(family_id, entity_type, entity_id, created_at desc);
