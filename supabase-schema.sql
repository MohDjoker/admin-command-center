-- ================================================================
-- ADMIN COMMAND CENTER — Supabase Schema
-- Run this entire file in: Supabase Dashboard → SQL Editor → Run
-- ================================================================

-- 1. USER PROFILES & ROLES
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'viewer' check (role in ('admin', 'editor', 'viewer')),
  created_at timestamptz default now()
);

-- Auto-create profile when a user signs up
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'viewer');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 2. TASKS
create table if not exists tasks (
  id bigint generated always as identity primary key,
  title text not null,
  type text not null check (type in ('daily', 'weekly', 'monthly')),
  priority text not null default 'med' check (priority in ('low', 'med', 'high')),
  category text default 'Admin',
  due_date date,
  notes text,
  done boolean default false,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. CONSUMPTION
create table if not exists consumption (
  id bigint generated always as identity primary key,
  category text not null check (category in ('stationary','refreshment','cleaning','other')),
  item_name text not null,
  quantity numeric not null default 1,
  unit text default 'pcs',
  date date not null default current_date,
  cost numeric default 0,
  notes text,
  logged_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- 4. MAINTENANCE
create table if not exists maintenance (
  id bigint generated always as identity primary key,
  title text not null,
  location text not null,
  issue_type text not null,
  description text,
  priority text not null default 'med' check (priority in ('low','med','high','critical')),
  status text not null default 'open' check (status in ('open','progress','done')),
  due_date date,
  resolved_at date,
  reported_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ================================================================
-- ROW LEVEL SECURITY (RLS) — controls who can do what
-- ================================================================

alter table profiles enable row level security;
alter table tasks enable row level security;
alter table consumption enable row level security;
alter table maintenance enable row level security;

-- PROFILES: users can read all profiles, only update their own
create policy "Anyone can read profiles" on profiles for select using (auth.role() = 'authenticated');
create policy "Users update own profile" on profiles for update using (auth.uid() = id);
create policy "Admin can update any profile" on profiles for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- TASKS: viewers read only, editors+admins can write
create policy "Authenticated users read tasks" on tasks for select using (auth.role() = 'authenticated');
create policy "Editors and admins insert tasks" on tasks for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role in ('admin','editor')));
create policy "Editors and admins update tasks" on tasks for update
  using (exists (select 1 from profiles where id = auth.uid() and role in ('admin','editor')));
create policy "Only admins delete tasks" on tasks for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- CONSUMPTION: same pattern
create policy "Authenticated users read consumption" on consumption for select using (auth.role() = 'authenticated');
create policy "Editors and admins insert consumption" on consumption for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role in ('admin','editor')));
create policy "Only admins delete consumption" on consumption for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- MAINTENANCE: same pattern
create policy "Authenticated users read maintenance" on maintenance for select using (auth.role() = 'authenticated');
create policy "Editors and admins insert maintenance" on maintenance for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role in ('admin','editor')));
create policy "Editors and admins update maintenance" on maintenance for update
  using (exists (select 1 from profiles where id = auth.uid() and role in ('admin','editor')));
create policy "Only admins delete maintenance" on maintenance for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- ================================================================
-- HELPFUL VIEWS
-- ================================================================

create or replace view consumption_summary as
select
  item_name,
  category,
  sum(quantity) as total_qty,
  sum(cost) as total_cost,
  count(*) as log_count
from consumption
group by item_name, category
order by total_qty desc;
