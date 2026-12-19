alter table public.connected_children
  add column if not exists child_user_id uuid references auth.users (id) on delete set null;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select policyname
      from pg_policies
     where schemaname = 'public'
       and tablename = 'connected_children'
  loop
    execute format(
      'drop policy if exists %I on public.connected_children',
      policy_record.policyname
    );
  end loop;
end;
$$;

alter table public.connected_children enable row level security;

drop policy if exists "family members read their connection"
  on public.connected_children;
create policy "family members read their connection"
  on public.connected_children for select
  to authenticated
  using (adult_id = auth.uid()::text or child_user_id = auth.uid());

drop policy if exists "adults add unlinked children"
  on public.connected_children;
create policy "adults add unlinked children"
  on public.connected_children for insert
  to authenticated
  with check (adult_id = auth.uid()::text and child_user_id is null);

drop policy if exists "adults update unlinked children"
  on public.connected_children;
create policy "adults update unlinked children"
  on public.connected_children for update
  to authenticated
  using (adult_id = auth.uid()::text and child_user_id is null)
  with check (adult_id = auth.uid()::text and child_user_id is null);

drop policy if exists "adults delete unlinked children"
  on public.connected_children;
create policy "adults delete unlinked children"
  on public.connected_children for delete
  to authenticated
  using (adult_id = auth.uid()::text and child_user_id is null);

create unique index if not exists connected_children_adult_child_user_idx
  on public.connected_children (adult_id, child_user_id)
  where child_user_id is not null;

create table if not exists public.family_invites (
  code text primary key default gen_random_uuid()::text,
  parent_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '1 day'),
  redeemed_by uuid references auth.users (id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.family_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  child_id uuid not null references auth.users (id) on delete cascade,
  connected_child_id text not null references public.connected_children (id) on delete cascade,
  share_progress boolean not null default false,
  created_at timestamptz not null default now(),
  unique (parent_id, child_id),
  check (parent_id <> child_id)
);

create table if not exists public.task_progress_photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  task_id text references public.tasks (id) on delete cascade,
  session_id text not null,
  milestone integer not null check (milestone in (0, 20, 40, 60, 80, 100)),
  storage_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, session_id, milestone)
);

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  in_app_enabled boolean not null default true,
  task_reminders_enabled boolean not null default false,
  push_enabled boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time,
  updated_at timestamptz not null default now()
);

create table if not exists public.task_reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  task_id text references public.tasks (id) on delete cascade,
  scheduled_at timestamptz not null,
  repeat_rule text not null default 'none'
    check (repeat_rule in ('none', 'daily', 'weekly')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists task_reminders_owner_task_rule_idx
  on public.task_reminders (owner_id, task_id, repeat_rule);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in (
    'account', 'task', 'photo', 'milestone', 'reminder',
    'focus', 'pet', 'acknowledgment', 'encouragement'
  )),
  title text not null,
  body text not null,
  event_key text not null,
  task_id text references public.tasks (id) on delete set null,
  session_id text,
  photo_id uuid references public.task_progress_photos (id) on delete set null,
  milestone integer check (milestone is null or milestone in (0, 20, 40, 60, 80, 100)),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  archived_at timestamptz,
  unique (recipient_id, event_key)
);

create table if not exists public.progress_acknowledgments (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.task_progress_photos (id) on delete cascade,
  parent_id uuid not null references auth.users (id) on delete cascade,
  child_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (photo_id, parent_id)
);

alter table public.family_invites enable row level security;
alter table public.family_links enable row level security;
alter table public.task_progress_photos enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.task_reminders enable row level security;
alter table public.notifications enable row level security;
alter table public.progress_acknowledgments enable row level security;

drop policy if exists "family members read their links"
  on public.family_links;
create policy "family members read their links"
  on public.family_links for select
  to authenticated
  using (parent_id = auth.uid() or child_id = auth.uid());

drop policy if exists "users read tasks assigned to them"
  on public.tasks;
create policy "users read tasks assigned to them"
  on public.tasks for select
  to authenticated
  using (
    assigned_to_child_id in (
      select id
      from public.connected_children
      where child_user_id = auth.uid()
    )
  );

drop policy if exists "users read own task progress photos"
  on public.task_progress_photos;
create policy "users read own task progress photos"
  on public.task_progress_photos for select
  to authenticated
  using (
    owner_id = auth.uid()
    or exists (
      select 1
      from public.family_links family
      join public.tasks task
        on task.id = task_progress_photos.task_id
       and task.assigned_to_child_id = family.connected_child_id
      where family.parent_id = auth.uid()
        and family.child_id = task_progress_photos.owner_id
        and family.share_progress
    )
  );

drop policy if exists "users write own task progress photos"
  on public.task_progress_photos;
create policy "users write own task progress photos"
  on public.task_progress_photos for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and (storage.foldername(storage_path))[1] = auth.uid()::text
    and (
      task_id is null
      or exists (
        select 1
        from public.tasks task
        where task.id = task_progress_photos.task_id
          and (
            task.owner_id = auth.uid()
            or task.assigned_to_child_id in (
              select id
              from public.connected_children
              where child_user_id = auth.uid()
            )
          )
      )
    )
  );

drop policy if exists "users update own task progress photos"
  on public.task_progress_photos;
create policy "users update own task progress photos"
  on public.task_progress_photos for update
  to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and (storage.foldername(storage_path))[1] = auth.uid()::text
    and (
      task_id is null
      or exists (
        select 1
        from public.tasks task
        where task.id = task_progress_photos.task_id
          and (
            task.owner_id = auth.uid()
            or task.assigned_to_child_id in (
              select id
              from public.connected_children
              where child_user_id = auth.uid()
            )
          )
      )
    )
  );

drop policy if exists "users delete own task progress photos"
  on public.task_progress_photos;
create policy "users delete own task progress photos"
  on public.task_progress_photos for delete
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "users manage their notification preferences"
  on public.notification_preferences;
create policy "users manage their notification preferences"
  on public.notification_preferences for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "users manage their task reminders"
  on public.task_reminders;
create policy "users manage their task reminders"
  on public.task_reminders for all
  to authenticated
  using (
    owner_id = auth.uid()
    and (
      task_id is null
      or exists (
        select 1
        from public.tasks task
        where task.id = task_reminders.task_id
          and (
            task.owner_id = auth.uid()
            or task.assigned_to_child_id in (
              select id
              from public.connected_children
              where child_user_id = auth.uid()
            )
          )
      )
    )
  )
  with check (
    owner_id = auth.uid()
    and (
      task_id is null
      or exists (
        select 1
        from public.tasks task
        where task.id = task_reminders.task_id
          and (
            task.owner_id = auth.uid()
            or task.assigned_to_child_id in (
              select id
              from public.connected_children
              where child_user_id = auth.uid()
            )
          )
      )
    )
  );

drop policy if exists "users read their notifications"
  on public.notifications;
create policy "users read their notifications"
  on public.notifications for select
  to authenticated
  using (recipient_id = auth.uid());

drop policy if exists "users update their notifications"
  on public.notifications;
create policy "users update their notifications"
  on public.notifications for update
  to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

drop policy if exists "users delete their notifications"
  on public.notifications;
create policy "users delete their notifications"
  on public.notifications for delete
  to authenticated
  using (recipient_id = auth.uid());

drop policy if exists "family members read progress acknowledgments"
  on public.progress_acknowledgments;
create policy "family members read progress acknowledgments"
  on public.progress_acknowledgments for select
  to authenticated
  using (parent_id = auth.uid() or child_id = auth.uid());

update storage.buckets
set public = false
where id = 'photo-bucket';

drop policy if exists "public view moodi photos" on storage.objects;
drop policy if exists "owners and authorized parents view moodi photos"
  on storage.objects;
create policy "owners and authorized parents view moodi photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'photo-bucket'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.task_progress_photos photo
        join public.family_links family
          on family.child_id = photo.owner_id
         and family.share_progress
        join public.tasks task
          on task.id = photo.task_id
         and task.assigned_to_child_id = family.connected_child_id
        where photo.storage_path = storage.objects.name
          and family.parent_id = auth.uid()
      )
    )
  );

create or replace function public.create_family_invite()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invite_code text := gen_random_uuid()::text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1
      from public.profiles
     where id = auth.uid()
       and role = 'adult'
  ) then
    raise exception 'Only an adult account can create a family invite';
  end if;

  insert into public.family_invites (code, parent_id)
  values (invite_code, auth.uid());

  return invite_code;
end;
$$;

create or replace function public.accept_family_invite(p_code text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invite public.family_invites%rowtype;
  child_connection_id text;
  child_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1
      from public.profiles
     where id = auth.uid()
  ) then
    raise exception 'A Moodi profile is required to accept a family invite';
  end if;

  select *
    into invite
    from public.family_invites
   where code = btrim(p_code)
   for update;

  if not found or invite.expires_at <= now() then
    raise exception 'Invite is invalid or expired';
  end if;
  if invite.parent_id = auth.uid() then
    raise exception 'You cannot accept your own invite';
  end if;
  if invite.redeemed_by is not null and invite.redeemed_by <> auth.uid() then
    raise exception 'Invite has already been used';
  end if;

  select display_name
    into child_name
    from public.profiles
   where id = auth.uid();

  select id
    into child_connection_id
    from public.connected_children
   where adult_id = invite.parent_id::text
     and child_user_id = auth.uid()
   limit 1;

  if child_connection_id is null then
    child_connection_id := gen_random_uuid()::text;
    insert into public.connected_children (
      id, adult_id, display_name, child_user_id
    )
    values (
      child_connection_id,
      invite.parent_id::text,
      coalesce(nullif(btrim(child_name), ''), 'Moodi Explorer'),
      auth.uid()
    );
  end if;

  insert into public.family_links (
    parent_id, child_id, connected_child_id
  )
  values (
    invite.parent_id, auth.uid(), child_connection_id
  )
  on conflict (parent_id, child_id)
  do update set connected_child_id = excluded.connected_child_id;

  update public.profiles
     set role = 'child'
   where id = auth.uid();

  update public.family_invites
     set redeemed_by = auth.uid(),
         redeemed_at = coalesce(redeemed_at, now())
   where code = invite.code;

  insert into public.notifications (
    recipient_id, actor_id, kind, title, body, event_key
  )
  select invite.parent_id,
         auth.uid(),
         'account',
         'Family account linked',
         'A Moodi account accepted your family invitation.',
         'family-link:' || invite.code
   where coalesce((
     select preferences.in_app_enabled
       from public.notification_preferences preferences
      where preferences.user_id = invite.parent_id
   ), true)
  on conflict (recipient_id, event_key) do nothing;

  return child_connection_id;
end;
$$;

create or replace function public.set_family_photo_sharing(
  p_parent_id uuid,
  p_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.family_links
     set share_progress = p_enabled
   where parent_id = p_parent_id
     and child_id = auth.uid();

  if not found then
    raise exception 'Family link not found';
  end if;
end;
$$;

create or replace function public.publish_moodi_event(
  p_kind text,
  p_title text,
  p_body text,
  p_event_key text,
  p_task_id text default null,
  p_session_id text default null,
  p_photo_id uuid default null,
  p_milestone integer default null,
  p_share_with_parents boolean default false
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  event_kind text := p_kind;
  self_enabled boolean;
begin
  if actor is null then
    raise exception 'Authentication required';
  end if;
  if event_kind not in (
    'account', 'task', 'photo', 'milestone', 'reminder',
    'focus', 'pet', 'acknowledgment', 'encouragement'
  ) then
    raise exception 'Unsupported notification category';
  end if;
  if length(btrim(p_title)) not between 1 and 120
     or length(btrim(p_body)) not between 1 and 500
     or length(btrim(p_event_key)) not between 1 and 200 then
    raise exception 'Notification fields are invalid';
  end if;
  if p_milestone is not null and p_milestone not in (0, 20, 40, 60, 80, 100) then
    raise exception 'Unsupported photo milestone';
  end if;
  if p_task_id is not null and not exists (
    select 1
      from public.tasks task
     where task.id = p_task_id
       and (
         task.owner_id = actor
         or task.assigned_to_child_id in (
           select id
             from public.connected_children
            where child_user_id = actor
         )
       )
  ) then
    raise exception 'Task is not available to this account';
  end if;
  if p_photo_id is not null and not exists (
    select 1
      from public.task_progress_photos photo
     where photo.id = p_photo_id
       and photo.owner_id = actor
       and photo.task_id is not distinct from p_task_id
  ) then
    raise exception 'Photo is not available to this account';
  end if;

  select coalesce(preferences.in_app_enabled, true)
    into self_enabled
    from (select 1) seed
    left join public.notification_preferences preferences
      on preferences.user_id = actor;

  if self_enabled then
    insert into public.notifications (
      recipient_id, actor_id, kind, title, body, event_key,
      task_id, session_id, photo_id, milestone
    )
    values (
      actor, actor, event_kind, btrim(p_title), btrim(p_body), btrim(p_event_key),
      p_task_id, p_session_id, p_photo_id, p_milestone
    )
    on conflict (recipient_id, event_key) do nothing;
  end if;

  if p_share_with_parents then
    insert into public.notifications (
      recipient_id, actor_id, kind, title, body, event_key,
      task_id, session_id, photo_id, milestone
    )
    select family.parent_id, actor, event_kind, btrim(p_title), btrim(p_body),
           btrim(p_event_key), p_task_id, p_session_id, p_photo_id, p_milestone
      from public.family_links family
     where family.child_id = actor
       and (p_photo_id is null or family.share_progress)
       and (
         p_task_id is null
         or exists (
           select 1
             from public.tasks task
            where task.id = p_task_id
              and task.assigned_to_child_id = family.connected_child_id
         )
       )
       and (
         p_photo_id is null
         or exists (
           select 1
             from public.task_progress_photos photo
            where photo.id = p_photo_id
              and photo.owner_id = actor
              and photo.task_id is not distinct from p_task_id
         )
       )
       and coalesce((
         select preferences.in_app_enabled
           from public.notification_preferences preferences
          where preferences.user_id = family.parent_id
       ), true)
    on conflict (recipient_id, event_key) do nothing;
  end if;

  if event_kind in ('task', 'pet') and p_task_id is not null then
    insert into public.notifications (
      recipient_id, actor_id, kind, title, body, event_key,
      task_id, session_id, photo_id, milestone
    )
    select family.child_id, actor, event_kind, btrim(p_title), btrim(p_body),
           btrim(p_event_key), p_task_id, p_session_id, p_photo_id, p_milestone
      from public.family_links family
      join public.tasks task
        on task.id = p_task_id
       and task.owner_id = actor
       and task.assigned_to_child_id = family.connected_child_id
     where family.parent_id = actor
       and coalesce((
         select preferences.in_app_enabled
           from public.notification_preferences preferences
          where preferences.user_id = family.child_id
       ), true)
    on conflict (recipient_id, event_key) do nothing;
  end if;
end;
$$;

create or replace function public.acknowledge_progress_photo(p_photo_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  photo public.task_progress_photos%rowtype;
  inserted_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select *
    into photo
    from public.task_progress_photos
   where id = p_photo_id;

  if not found or photo.task_id is null or not exists (
    select 1
      from public.family_links family
      join public.tasks task
        on task.id = photo.task_id
       and task.assigned_to_child_id = family.connected_child_id
     where family.parent_id = auth.uid()
       and family.child_id = photo.owner_id
       and family.share_progress
  ) then
    raise exception 'Photo is not shared with this account';
  end if;

  insert into public.progress_acknowledgments (photo_id, parent_id, child_id)
  values (photo.id, auth.uid(), photo.owner_id)
  on conflict (photo_id, parent_id) do nothing
  returning id into inserted_id;

  if inserted_id is null then
    return false;
  end if;

  insert into public.notifications (
    recipient_id, actor_id, kind, title, body, event_key,
    task_id, session_id, photo_id, milestone
  )
  values (
    photo.owner_id,
    auth.uid(),
    'acknowledgment',
    'Your progress was seen',
    'Your parent saw your progress and sent an “I See You” acknowledgment.',
    'ack:' || photo.id::text || ':' || auth.uid()::text,
    photo.task_id,
    photo.session_id,
    photo.id,
    photo.milestone
  )
  on conflict (recipient_id, event_key) do nothing;

  return true;
end;
$$;

revoke all on function public.create_family_invite() from public;
revoke all on function public.accept_family_invite(text) from public;
revoke all on function public.set_family_photo_sharing(uuid, boolean) from public;
revoke all on function public.publish_moodi_event(
  text, text, text, text, text, text, uuid, integer, boolean
) from public;
revoke all on function public.acknowledge_progress_photo(uuid) from public;

grant execute on function public.create_family_invite() to authenticated;
grant execute on function public.accept_family_invite(text) to authenticated;
grant execute on function public.set_family_photo_sharing(uuid, boolean) to authenticated;
grant execute on function public.publish_moodi_event(
  text, text, text, text, text, text, uuid, integer, boolean
) to authenticated;
grant execute on function public.acknowledge_progress_photo(uuid) to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
