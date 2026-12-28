create table if not exists dashboard_sessions (
  id text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists login_failures (
  client_key text primary key,
  failures integer not null default 0,
  window_started_at timestamptz not null default now()
);
