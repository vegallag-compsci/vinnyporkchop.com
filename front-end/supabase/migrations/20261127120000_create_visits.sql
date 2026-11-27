-- One row per page load, written only by the server-side /api/visit function.
create table public.visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  country text,
  referrer text,
  user_agent text
);

-- RLS on with no policies: the publishable (browser) key can't read or write this table.
-- Only the secret key used in api/visit.js, which bypasses RLS, can insert rows.
alter table public.visits enable row level security;
