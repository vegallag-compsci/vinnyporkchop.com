-- Newer Supabase projects don't automatically grant Data API access to tables created in SQL.
-- The server-side /api/visit function uses the secret key (service_role), so it needs insert rights.
-- anon/authenticated (the browser keys) get nothing; RLS stays on as a second lock.
grant insert on table public.visits to service_role;
