create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 4 and 140),
  description text not null check (char_length(description) between 20 and 5000),
  purpose text not null check (purpose in ('Buy', 'Rent')),
  category text not null check (category in ('Residential', 'Commercial')),
  property_type text not null,
  city text not null,
  locality text not null,
  price numeric(14, 2) not null check (price > 0),
  area numeric(10, 2) not null check (area > 0),
  bhk integer check (bhk between 1 and 20),
  bathrooms integer check (bathrooms between 0 and 30),
  furnishing text not null default 'Unfurnished'
    check (furnishing in ('Unfurnished', 'Semi-furnished', 'Fully furnished')),
  possession text not null default '',
  amenities text[] not null default '{}',
  images jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists properties_public_search_idx
  on public.properties (status, purpose, city, property_type, price);
create index if not exists properties_owner_idx on public.properties (owner_id, created_at desc);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  developer_name text not null default '',
  description text not null default '',
  city text not null,
  locality text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'upcoming', 'under_construction', 'ready_to_move')),
  price_from numeric(14, 2) check (price_from > 0),
  configurations text[] not null default '{}',
  amenities text[] not null default '{}',
  images jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (char_length(phone) between 8 and 18),
  message text not null default '' check (char_length(message) <= 1500),
  created_at timestamptz not null default now()
);

create table if not exists public.project_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (char_length(phone) between 8 and 18),
  interest text not null default '' check (char_length(interest) <= 100),
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.projects enable row level security;
alter table public.enquiries enable row level security;
alter table public.project_enquiries enable row level security;
alter table public.favorites enable row level security;

create policy "Profiles are readable by their owner"
  on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Profiles are editable by their owner"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Approved properties are public; owners can see their listings"
  on public.properties for select to anon, authenticated
  using (status = 'approved' or owner_id = (select auth.uid()));
create policy "Users create their own pending listings"
  on public.properties for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending');
create policy "Owners update pending listings"
  on public.properties for update to authenticated
  using (owner_id = (select auth.uid()) and status = 'pending')
  with check (owner_id = (select auth.uid()) and status = 'pending');
create policy "Owners delete pending listings"
  on public.properties for delete to authenticated
  using (owner_id = (select auth.uid()) and status = 'pending');

create policy "Published projects are public"
  on public.projects for select to anon, authenticated using (status = 'published');

create policy "Enquiries can only target approved properties"
  on public.enquiries for insert to anon, authenticated
  with check (exists (
    select 1 from public.properties
    where properties.id = property_id and properties.status = 'approved'
  ));
create policy "Project enquiries can be submitted"
  on public.project_enquiries for insert to anon, authenticated with check (true);

create policy "Users manage their own favorites"
  on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select on public.properties, public.projects to anon, authenticated;
grant insert, update, delete on public.properties to authenticated;
grant select, update on public.profiles to authenticated;
grant insert on public.enquiries, public.project_enquiries to anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
