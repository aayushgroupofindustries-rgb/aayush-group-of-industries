create table if not exists public.employees (
 id uuid primary key default gen_random_uuid(),
 auth_user_id uuid not null unique references auth.users(id) on delete cascade,
 full_name text not null,
 mobile text not null unique check (mobile ~ '^[6-9][0-9]{9}$'),
 active boolean not null default true,
 must_change_password boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.employees enable row level security;
-- No direct client policies: all employee administration is performed by the authenticated Edge Function.
