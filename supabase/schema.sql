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

-- tasks created in add-task and managed in calendar-view
create table if not exists public.tasks (
  id text primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  assigned_to_child_id text references public.connected_children (id) on delete set null,
  title text not null,
  description text,
  category text,
  effort integer not null default 1 check (effort between 1 and 4),
  treat_reward integer not null default 1,
  progress text not null default 'not_started' check (progress in ('planned', 'not_started', 'in_progress', 'pending-review', 'completed')),
  due_date text,
  requires_photo_review boolean not null default false,
  before_photo_url text,
  after_photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- turn on row security for tasks
alter table public.tasks enable row level security;

-- task rules: owners and linked adults can read, add, update, and delete
create policy "users read own tasks"
  on public.tasks for select
  using (
    auth.uid() = owner_id
    or assigned_to_child_id in (
      select id from public.connected_children where adult_id = auth.uid()::text
    )
  );

create policy "users insert own tasks"
  on public.tasks for insert
  with check (auth.uid() = owner_id);

create policy "users update own tasks"
  on public.tasks for update
  using (
    auth.uid() = owner_id
    or assigned_to_child_id in (
      select id from public.connected_children where adult_id = auth.uid()::text
    )
  );

create policy "users delete own tasks"
  on public.tasks for delete
  using (auth.uid() = owner_id);

-- stores Mochi's stats, treat wallet, and streak per user
create table if not exists public.pet_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  health integer not null default 80,
  happiness integer not null default 80,
  energy integer not null default 80,
  bond integer not null default 0,
  treats_balance integer not null default 3,
  streak_days integer not null default 0,
  is_streak_active boolean not null default false,
  updated_at timestamptz not null default now()
);

-- turn on row security for pet_state
alter table public.pet_state enable row level security;

-- pet_state rules: users only read and update their own pet state
create policy "users read own pet_state"
  on public.pet_state for select
  using (auth.uid() = user_id);

create policy "users insert own pet_state"
  on public.pet_state for insert
  with check (auth.uid() = user_id);

create policy "users update own pet_state"
  on public.pet_state for update
  using (auth.uid() = user_id);

