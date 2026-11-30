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
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    new.last_sign_in_at
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Keeps name/avatar in step with Google and records each sign-in.
create function public.handle_user_sign_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set
    full_name = coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', full_name),
    avatar_url = coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', avatar_url),
    last_sign_in_at = new.last_sign_in_at
  where id = new.id;
  return new;
end;
$$;

-- These are trigger-only; nobody should be able to call them through the API.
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
