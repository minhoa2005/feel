-- =============================================
-- Feel App — Supabase Schema (Clean Reinstall)
-- Paste this entire block into SQL Editor and run
-- =============================================

-- 0. Drop existing objects (safe to re-run)
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop table if exists public.friendships;
drop function if exists public.guard_friendship_update();
drop table if exists public.posts;
drop table if exists public.profiles;

-- 1. Profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  created_at timestamptz default now()
);

-- 2. Posts table
create table public.posts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  caption text not null,
  mood text default '😊',
  bg_color text default '#6C5CE7',
  created_at timestamptz default now()
);

-- 3. Index for fast feed queries
create index posts_created_at_idx on public.posts (created_at desc);

-- 4. Enable RLS
alter table public.profiles enable row level security;
alter table public.posts enable row level security;

-- 5. Profiles policies
--    Anyone can read profiles (for showing usernames on cards)
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

--    Users can insert their own profile (used by the trigger)
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

--    Users can update their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 6. Posts policies
--    Anyone can read posts (the feed)
create policy "Posts are viewable by everyone"
  on public.posts for select
  using (true);

--    Authenticated users can insert their own posts
create policy "Users can insert own posts"
  on public.posts for insert
  with check (auth.uid() = user_id);

--    Users can update their own posts
create policy "Users can update own posts"
  on public.posts for update
  using (auth.uid() = user_id);

--    Users can delete their own posts
create policy "Users can delete own posts"
  on public.posts for delete
  using (auth.uid() = user_id);

-- 7. Auto-create profile on signup
--    Uses SECURITY DEFINER to bypass RLS during trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 8. Friendships table
create table public.friendships (
  id uuid default gen_random_uuid() primary key,
  requester_id uuid references public.profiles(id) on delete cascade not null,
  addressee_id uuid references public.profiles(id) on delete cascade not null,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz default now(),
  constraint friendships_no_self_request check (requester_id <> addressee_id)
);

create index friendships_requester_idx on public.friendships (requester_id);
create index friendships_addressee_idx on public.friendships (addressee_id);
create unique index friendships_pair_unique_idx
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

create or replace function public.guard_friendship_update()
returns trigger
language plpgsql
as $$
begin
  if new.requester_id <> old.requester_id
    or new.addressee_id <> old.addressee_id then
    raise exception 'Cannot change friendship participants';
  end if;

  if old.status <> 'pending'
    or new.status <> 'accepted' then
    raise exception 'Friendships can only be accepted from pending status';
  end if;

  return new;
end;
$$;

create trigger guard_friendship_update
  before update on public.friendships
  for each row
  execute function public.guard_friendship_update();

alter table public.friendships enable row level security;

create policy "Users can view own friendships"
  on public.friendships for select
  to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );

create policy "Users can send friend requests"
  on public.friendships for insert
  to authenticated
  with check (
    (select auth.uid()) = requester_id
    and requester_id <> addressee_id
    and status = 'pending'
  );

create policy "Addressee can accept request"
  on public.friendships for update
  to authenticated
  using (
    (select auth.uid()) = addressee_id
    and status = 'pending'
  )
  with check (
    (select auth.uid()) = addressee_id
    and status = 'accepted'
    and requester_id <> addressee_id
  );

create policy "Users can delete own friendships"
  on public.friendships for delete
  to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );
