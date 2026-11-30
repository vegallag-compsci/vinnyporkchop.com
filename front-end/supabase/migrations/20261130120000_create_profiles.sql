-- One public profile per Supabase Auth user, filled from the Google sign-in metadata.
-- Later features (comments, etc.) reference this table instead of auth.users.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);

alter table public.profiles enable row level security;

-- Browser roles: a signed-in user may read only their own row; anon gets nothing.
-- No insert/update/delete grants: rows are written only by the triggers below.
-- service_role is revoked too so every project starts from the same state; grant it when an api/ function needs it.
revoke all on table public.profiles from anon, authenticated, service_role;
grant select on table public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- user_metadata is user-controlled (signup data, auth.updateUser), so clean it before it lands in a
-- table other people may eventually see. Cleaning instead of a CHECK constraint so bad input can
-- never make sign-up fail. Both return null when there's nothing usable.
create function public.profile_name(meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(left(btrim(coalesce(meta ->> 'full_name', meta ->> 'name')), 80), '');
$$;

-- Only https URLs of sane length: no http:, data:, javascript: or megabyte strings.
create function public.profile_avatar(meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when url ~ '^https://' and length(url) <= 2048 then url
  end
  from (select coalesce(meta ->> 'avatar_url', meta ->> 'picture') as url) as m;
$$;

-- Trigger functions run as their owner (security definer) because the signing-in user has no write access.
-- search_path is empty so every name is schema-qualified and can't be hijacked.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, last_sign_in_at)
  values (
    new.id,
    public.profile_name(new.raw_user_meta_data),
    public.profile_avatar(new.raw_user_meta_data),
    new.last_sign_in_at
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Keeps name/avatar in step with Google and records each sign-in.
-- An upsert, so a user who existed before this migration (or somehow lost their row) gets one on next sign-in.
-- A bad or missing new value keeps the old one rather than wiping it.
create function public.handle_user_sign_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, created_at, last_sign_in_at)
  values (
    new.id,
    public.profile_name(new.raw_user_meta_data),
    public.profile_avatar(new.raw_user_meta_data),
    coalesce(new.created_at, now()),
    new.last_sign_in_at
  )
  on conflict (id) do update
  set
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    last_sign_in_at = excluded.last_sign_in_at;
  return new;
end;
$$;

-- Internal helpers and trigger-only functions; nobody should call them through the API.
revoke execute on function public.profile_name(jsonb) from public, anon, authenticated;
revoke execute on function public.profile_avatar(jsonb) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_sign_in() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger on_auth_user_signed_in
  after update of last_sign_in_at on auth.users
  for each row
  when (new.last_sign_in_at is distinct from old.last_sign_in_at)
  execute function public.handle_user_sign_in();
