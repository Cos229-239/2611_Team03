-- keeps extra user info tied to supabase auth logins
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text check (role in ('adult', 'child')) default 'adult',
  created_at timestamptz not null default now()
);

-- kids linked to an adult account
create table if not exists public.connected_children (
  id text primary key,
  adult_id text not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

-- turn on row security so users only see their own stuff
alter table public.profiles enable row level security;
alter table public.connected_children enable row level security;

-- profile rules: users can read and update only their own row
create policy "users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "users update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- connected_children rules: logged-in adults only access their own kids
create policy "adults read own kids"
  on public.connected_children for select
  using (auth.uid()::text = adult_id);

create policy "adults add own kids"
  on public.connected_children for insert
  with check (auth.uid()::text = adult_id);

create policy "adults update own kids"
  on public.connected_children for update
  using (auth.uid()::text = adult_id);

create policy "adults delete own kids"
  on public.connected_children for delete
  using (auth.uid()::text = adult_id);

-- bucket for pictures (avatars, task proof photos, etc)
insert into storage.buckets (id, name, public)
values ('photo-bucket', 'photo-bucket', true)
on conflict (id) do nothing;

-- anyone can view pictures in this bucket
create policy "public view moodi photos"
  on storage.objects for select
  using (bucket_id = 'photo-bucket');

-- logged-in users can upload into their own user-id folder
create policy "users upload own moodi photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'photo-bucket'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- logged-in users can delete only their own pictures
create policy "users delete own moodi photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'photo-bucket'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
