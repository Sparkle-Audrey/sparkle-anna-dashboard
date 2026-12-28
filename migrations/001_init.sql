create table if not exists dashboard_snapshots (
  id text primary key,
  payload jsonb not null,
  is_sample boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists checklist_checks (
  item_id text primary key,
  done boolean not null default false,
  day_key text not null,
  updated_at timestamptz not null default now()
);

create table if not exists app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);
