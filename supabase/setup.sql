-- CarryList database setup for a single shared India trip.
-- Run this complete script in the Supabase SQL Editor.
-- Create the traveler in Authentication > Users before adding them to trip_admins.

create extension if not exists pgcrypto;

create table if not exists public.trip_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_requests (
  id uuid primary key default gen_random_uuid(),
  requester_name varchar(80) not null
    check (char_length(btrim(requester_name)) between 2 and 80),
  department varchar(80),
  phone varchar(35),
  item_name varchar(140) not null
    check (char_length(btrim(item_name)) between 1 and 140),
  quantity smallint not null default 1
    check (quantity between 1 and 50),
  estimated_budget numeric(12,2)
    check (estimated_budget is null or estimated_budget between 0 and 999999999),
  priority text not null default 'normal'
    check (priority in ('normal', 'high')),
  notes varchar(500),
  status text not null default 'pending'
    check (status in ('pending', 'purchased', 'unavailable', 'delivered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_trip_requests_created_at
  on public.trip_requests (created_at desc);
create index if not exists idx_trip_requests_status
  on public.trip_requests (status);

create or replace function public.set_trip_request_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_trip_request_updated_at on public.trip_requests;
create trigger trg_trip_request_updated_at
before update on public.trip_requests
for each row execute function public.set_trip_request_updated_at();

-- Every request is private. Visitors may insert but cannot read, update, or delete.
-- Admin membership is defined by auth.users IDs, never by editable profile metadata.
alter table public.trip_requests enable row level security;
alter table public.trip_admins enable row level security;

revoke all on table public.trip_requests from anon, authenticated;
revoke all on table public.trip_admins from anon, authenticated;

-- Requesters may only insert the fields exposed by the public form.
-- The database supplies the ID, timestamps, and initial pending status.
grant insert (
  requester_name,
  department,
  phone,
  item_name,
  quantity,
  estimated_budget,
  priority,
  notes
) on public.trip_requests to anon, authenticated;

-- Authenticated users receive table grants, but RLS restricts records to admins.
grant select on public.trip_requests to authenticated;
grant update (status) on public.trip_requests to authenticated;
grant select on public.trip_admins to authenticated;

drop policy if exists "Public request submission" on public.trip_requests;
create policy "Public request submission"
on public.trip_requests
for insert
to anon, authenticated
with check (status = 'pending');

drop policy if exists "Traveler can read requests" on public.trip_requests;
create policy "Traveler can read requests"
on public.trip_requests
for select
to authenticated
using (
  exists (
    select 1 from public.trip_admins as admin
    where admin.user_id = (select auth.uid())
  )
);

drop policy if exists "Traveler can update request status" on public.trip_requests;
create policy "Traveler can update request status"
on public.trip_requests
for update
to authenticated
using (
  exists (
    select 1 from public.trip_admins as admin
    where admin.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.trip_admins as admin
    where admin.user_id = (select auth.uid())
  )
);

drop policy if exists "Traveler can check admin membership" on public.trip_admins;
create policy "Traveler can check admin membership"
on public.trip_admins
for select
to authenticated
using (user_id = (select auth.uid()));

-- After creating a user in Authentication > Users, run the command below
-- separately and replace the placeholder with that user's actual auth ID.
-- insert into public.trip_admins (user_id)
-- values ('PASTE_AUTH_USER_UUID_HERE')
-- on conflict (user_id) do nothing;
