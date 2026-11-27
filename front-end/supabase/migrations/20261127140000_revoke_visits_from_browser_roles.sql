-- Make every project behave the same: the browser roles get no table privileges on visits at all.
-- (Older-style projects auto-grant new tables to anon/authenticated and rely on RLS alone; newer ones don't.)
-- RLS stays on as a second lock, and service_role keeps the insert grant from the previous migration.
revoke all on table public.visits from anon, authenticated;
