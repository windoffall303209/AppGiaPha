-- Các trường nghiệp vụ lịch gia tộc tương ứng website develop.
alter table public.family_events
  add column if not exists event_type text not null default 'OTHER'
    check (event_type in ('DEATH_ANNIVERSARY', 'FAMILY_MEETING', 'WEDDING', 'LONGEVITY_CELEBRATION', 'ANNIVERSARY', 'SCHOLARSHIP', 'OTHER')),
  add column if not exists input_calendar text not null default 'SOLAR'
    check (input_calendar in ('SOLAR', 'LUNAR')),
  add column if not exists recurrence jsonb not null default '{"frequency":"NONE","interval":1}'::jsonb
    check (jsonb_typeof(recurrence) = 'object'),
  add column if not exists reminders jsonb not null default '[]'::jsonb
    check (jsonb_typeof(reminders) = 'array'),
  add column if not exists send_notification boolean not null default false,
  add column if not exists cancel_reason text;

create index if not exists family_events_type_starts_idx
  on public.family_events(family_id, event_type, starts_at);
