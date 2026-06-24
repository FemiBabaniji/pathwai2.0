create table if not exists widget_library_demo_sessions (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  token text not null unique,
  packet jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_interaction_at timestamptz null
);

create index if not exists idx_widget_library_demo_sessions_slug
  on widget_library_demo_sessions (slug);

create table if not exists widget_library_demo_interactions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references widget_library_demo_sessions(id) on delete cascade,
  interaction text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_widget_library_demo_interactions_session_id
  on widget_library_demo_interactions (session_id, created_at desc);

alter table widget_library_demo_sessions enable row level security;
alter table widget_library_demo_interactions enable row level security;

drop policy if exists "widget_library_demo_sessions_service_role_only" on widget_library_demo_sessions;
create policy "widget_library_demo_sessions_service_role_only"
  on widget_library_demo_sessions
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

drop policy if exists "widget_library_demo_interactions_service_role_only" on widget_library_demo_interactions;
create policy "widget_library_demo_interactions_service_role_only"
  on widget_library_demo_interactions
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
