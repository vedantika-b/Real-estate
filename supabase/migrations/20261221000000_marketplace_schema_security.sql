do $$
begin
  create type public.user_role as enum ('buyer', 'seller', 'agent', 'admin');
exception when duplicate_object then null;
end
$$;

do $$
begin
  create type public.listing_type as enum ('sale', 'rent');
exception when duplicate_object then null;
end
$$;

do $$
begin
  create type public.property_status as enum ('draft', 'pending', 'approved', 'rejected', 'suspended');
exception when duplicate_object then null;
end
$$;

alter table public.profiles
  add column if not exists role public.user_role not null default 'buyer',
  add column if not exists phone text,
  add column if not exists avatar_url text,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.developers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  cover_image_url text,
  about text not null default '',
  website text,
  contact_email text,
  contact_phone text,
  city text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.properties
  add column if not exists listing_type public.listing_type,
  add column if not exists address text,
  add column if not exists contact_phone text,
  add column if not exists contact_email text,
  add column if not exists is_published boolean not null default false;

alter table public.properties
  drop constraint if exists properties_status_check;

drop policy if exists "Approved properties are public; owners can see their listings" on public.properties;
drop policy if exists "Users create their own pending listings" on public.properties;
drop policy if exists "Owners update pending listings" on public.properties;
drop policy if exists "Owners delete pending listings" on public.properties;
drop policy if exists "Enquiries can only target approved properties" on public.enquiries;

update public.properties
set status = case lower(status)
  when 'approved' then 'approved'
  when 'pending' then 'pending'
  when 'rejected' then 'rejected'
  when 'suspended' then 'suspended'
  else 'draft'
end;

alter table public.properties
  alter column status drop default,
  alter column status type public.property_status using status::public.property_status,
  alter column status set default 'draft',
  alter column title drop not null,
  alter column description drop not null,
  alter column purpose drop not null,
  alter column category drop not null,
  alter column property_type drop not null,
  alter column city drop not null,
  alter column locality drop not null,
  alter column price drop not null,
  alter column area drop not null;

alter table public.properties
  drop constraint if exists properties_title_check,
  drop constraint if exists properties_description_check,
  drop constraint if exists properties_price_check,
  drop constraint if exists properties_area_check,
  add constraint properties_title_valid check (
    status = 'draft' or (title is not null and char_length(title) between 4 and 140)
  ),
  add constraint properties_description_valid check (
    status = 'draft' or (description is not null and char_length(description) between 20 and 5000)
  ),
  add constraint properties_price_valid check (status = 'draft' or price > 0),
  add constraint properties_area_valid check (status = 'draft' or area > 0);

update public.properties
set listing_type = case purpose when 'Rent' then 'rent'::public.listing_type else 'sale'::public.listing_type end
where listing_type is null and purpose is not null;

alter table public.properties
  add constraint properties_complete_before_submission check (
    status = 'draft' or (
      purpose is not null
      and category is not null
      and property_type is not null
      and city is not null
      and locality is not null
      and listing_type is not null
      and price is not null
      and area is not null
      and title is not null
      and description is not null
    )
  );

update public.properties
set is_published = true
where status = 'approved' and is_published = false;

alter table public.projects
  add column if not exists developer_id uuid references public.developers (id) on delete set null,
  add column if not exists price_to numeric(14, 2) check (price_to > 0),
  add column if not exists possession_date date,
  add column if not exists slug text unique,
  add column if not exists is_published boolean not null default false;

update public.projects
set is_published = true
where status = 'published' and is_published = false;

alter table public.enquiries
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.project_enquiries
  add column if not exists project_id uuid references public.projects (id) on delete set null,
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.favorites
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  storage_path text unique,
  public_url text,
  alt_text text not null default '',
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint property_images_have_source check (storage_path is not null or public_url is not null),
  constraint property_images_public_url_unique unique (property_id, public_url)
);

insert into public.property_images (property_id, public_url, alt_text, sort_order)
select p.id, image.value ->> 'url', coalesce(image.value ->> 'alt', ''), (image.ordinality - 1)::integer
from public.properties as p
cross join lateral jsonb_array_elements(
  case when jsonb_typeof(p.images) = 'array' then p.images else '[]'::jsonb end
) with ordinality as image(value, ordinality)
where nullif(image.value ->> 'url', '') is not null
on conflict do nothing;

create table if not exists public.recently_viewed (
  user_id uuid not null references auth.users (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text not null default '' check (char_length(title) <= 120),
  body text not null check (char_length(body) between 10 and 3000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, user_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 2000),
  kind text not null default 'general',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null default 'IN',
  state text not null default '',
  city text not null,
  locality text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country_code, state, city, locality)
);

create table if not exists public.property_amenities (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, name)
);

insert into public.property_amenities (property_id, name)
select p.id, amenity.name
from public.properties as p
cross join lateral unnest(coalesce(p.amenities, '{}'::text[])) as amenity(name)
on conflict (property_id, name) do nothing;

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 120),
  filters jsonb not null default '{}'::jsonb check (jsonb_typeof(filters) = 'object'),
  alerts_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists properties_public_search_idx
  on public.properties (status, is_published, purpose, city, property_type, price);
create index if not exists properties_owner_status_idx
  on public.properties (owner_id, status, updated_at desc);
create index if not exists property_images_property_sort_idx
  on public.property_images (property_id, sort_order);
create index if not exists projects_public_search_idx
  on public.projects (is_published, status, city, price_from);
create index if not exists projects_developer_idx
  on public.projects (developer_id, created_at desc);
create index if not exists developers_public_search_idx
  on public.developers (is_published, city, name);
create index if not exists enquiries_user_idx
  on public.enquiries (user_id, created_at desc);
create index if not exists recently_viewed_user_idx
  on public.recently_viewed (user_id, viewed_at desc);
create index if not exists reviews_public_idx
  on public.reviews (property_id, status, created_at desc);
create index if not exists notifications_user_idx
  on public.notifications (user_id, read_at, created_at desc);
create index if not exists locations_city_locality_idx
  on public.locations (is_active, city, locality);
create index if not exists property_amenities_property_idx
  on public.property_amenities (property_id, name);
create index if not exists saved_searches_user_idx
  on public.saved_searches (user_id, updated_at desc);

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select profile.role
  from public.profiles as profile
  where profile.id = (select auth.uid())
$$;

create or replace function public.is_estatehub_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'admin'::public.user_role, false)
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
    and new.role is distinct from old.role
    and not public.is_estatehub_admin()
    and auth.uid() is not null
    and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Only an authorized administrator can change account roles';
  end if;

  if tg_op = 'INSERT'
    and new.role <> 'buyer'
    and auth.uid() is not null
    and not public.is_estatehub_admin() then
    new.role := 'buyer';
  end if;

  return new;
end;
$$;

create or replace function public.sync_property_listing_type()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.listing_type is not null then
    new.purpose := case new.listing_type
      when 'rent'::public.listing_type then 'Rent'
      else 'Buy'
    end;
  elsif new.purpose is not null then
    new.listing_type := case new.purpose
      when 'Rent' then 'rent'::public.listing_type
      else 'sale'::public.listing_type
    end;
  end if;
  return new;
end;
$$;

create or replace function public.guard_property_workflow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_role public.user_role;
  jwt_role text;
begin
  actor_role := public.current_user_role();
  jwt_role := auth.role();

  if jwt_role is null or jwt_role = 'service_role' or actor_role = 'admin' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if auth.uid() is null or new.owner_id <> auth.uid() then
      raise exception 'Property owner must be the authenticated user';
    end if;
    if coalesce(actor_role::text, '') not in ('buyer', 'seller', 'agent')
      or new.status <> 'draft'
      or new.is_published then
      raise exception 'New properties must be saved as unpublished drafts by an authorized user';
    end if;
    return new;
  end if;

  if auth.uid() is null or old.owner_id <> auth.uid() or new.owner_id <> old.owner_id then
    raise exception 'You can only edit your own property';
  end if;
  if old.status not in ('draft', 'rejected')
    or new.status not in ('draft', 'pending')
    or new.is_published then
    raise exception 'Owners may edit drafts or rejected listings and submit them for review';
  end if;

  return new;
end;
$$;

create or replace function public.admin_set_user_role(target_user_id uuid, new_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_estatehub_admin() then
    raise exception 'Administrator role required';
  end if;
  update public.profiles
  set role = new_role
  where id = target_user_id;
  if not found then
    raise exception 'Profile not found';
  end if;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before insert or update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

drop trigger if exists properties_sync_listing_type on public.properties;
create trigger properties_sync_listing_type
  before insert or update of listing_type, purpose on public.properties
  for each row execute function public.sync_property_listing_type();

drop trigger if exists properties_guard_workflow on public.properties;
create trigger properties_guard_workflow
  before insert or update on public.properties
  for each row execute function public.guard_property_workflow();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'properties', 'projects', 'developers', 'enquiries',
    'project_enquiries', 'favorites', 'property_images', 'recently_viewed',
    'reviews', 'notifications', 'locations', 'property_amenities', 'saved_searches'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.projects enable row level security;
alter table public.developers enable row level security;
alter table public.enquiries enable row level security;
alter table public.project_enquiries enable row level security;
alter table public.favorites enable row level security;
alter table public.property_images enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.locations enable row level security;
alter table public.property_amenities enable row level security;
alter table public.saved_searches enable row level security;

drop policy if exists "Profiles are readable by their owner" on public.profiles;
drop policy if exists "Profiles are editable by their owner" on public.profiles;
create policy profiles_read_own_or_admin
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_estatehub_admin()));
create policy profiles_update_own_or_admin
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_estatehub_admin()))
  with check (id = (select auth.uid()) or (select public.is_estatehub_admin()));

drop policy if exists "Approved properties are public; owners can see their listings" on public.properties;
drop policy if exists "Users create their own pending listings" on public.properties;
drop policy if exists "Owners update pending listings" on public.properties;
drop policy if exists "Owners delete pending listings" on public.properties;
create policy properties_public_read
  on public.properties for select to anon
  using (status = 'approved' and is_published);
create policy properties_authenticated_read
  on public.properties for select to authenticated
  using (
    (status = 'approved' and is_published)
    or owner_id = (select auth.uid())
    or (select public.is_estatehub_admin())
  );
create policy properties_insert_draft
  on public.properties for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'draft'
    and not is_published
    and (select public.current_user_role()) in ('buyer', 'seller', 'agent')
  );
create policy properties_update_owner_draft
  on public.properties for update to authenticated
  using (
    (owner_id = (select auth.uid()) and status in ('draft', 'rejected'))
    or (select public.is_estatehub_admin())
  )
  with check (
    (select public.is_estatehub_admin())
    or (
      owner_id = (select auth.uid())
      and status in ('draft', 'pending')
      and not is_published
      and (select public.current_user_role()) in ('buyer', 'seller', 'agent')
    )
  );
create policy properties_delete_owner_draft
  on public.properties for delete to authenticated
  using (
    (owner_id = (select auth.uid()) and status in ('draft', 'rejected'))
    or (select public.is_estatehub_admin())
  );

drop policy if exists "Published projects are public" on public.projects;
create policy projects_public_read
  on public.projects for select to anon
  using (is_published and status <> 'draft');
create policy projects_authenticated_read
  on public.projects for select to authenticated
  using (
    (is_published and status <> 'draft')
    or (select public.is_estatehub_admin())
  );
create policy projects_admin_insert
  on public.projects for insert to authenticated
  with check ((select public.is_estatehub_admin()));
create policy projects_admin_update
  on public.projects for update to authenticated
  using ((select public.is_estatehub_admin()))
  with check ((select public.is_estatehub_admin()));
create policy projects_admin_delete
  on public.projects for delete to authenticated
  using ((select public.is_estatehub_admin()));

create policy developers_public_read
  on public.developers for select to anon
  using (is_published);
create policy developers_authenticated_read
  on public.developers for select to authenticated
  using (is_published or (select public.is_estatehub_admin()));
create policy developers_admin_insert
  on public.developers for insert to authenticated
  with check ((select public.is_estatehub_admin()));
create policy developers_admin_update
  on public.developers for update to authenticated
  using ((select public.is_estatehub_admin()))
  with check ((select public.is_estatehub_admin()));
create policy developers_admin_delete
  on public.developers for delete to authenticated
  using ((select public.is_estatehub_admin()));

drop policy if exists "Enquiries can only target approved properties" on public.enquiries;
create policy enquiries_guest_insert
  on public.enquiries for insert to anon
  with check (
    user_id is null and exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.status = 'approved'
        and properties.is_published
    )
  );
create policy enquiries_user_insert
  on public.enquiries for insert to authenticated
  with check (
    user_id = (select auth.uid()) and exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.status = 'approved'
        and properties.is_published
    )
  );
create policy enquiries_read_own_or_admin
  on public.enquiries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_estatehub_admin()));
create policy enquiries_update_own_or_admin
  on public.enquiries for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_estatehub_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_estatehub_admin()));
create policy enquiries_delete_own_or_admin
  on public.enquiries for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_estatehub_admin()));

drop policy if exists "Project enquiries can be submitted" on public.project_enquiries;
create policy project_enquiries_insert
  on public.project_enquiries for insert to anon, authenticated
  with check (
    (user_id is null or user_id = (select auth.uid()))
    and (
      project_id is null
      or exists (
        select 1 from public.projects
        where projects.id = project_id and projects.is_published and projects.status <> 'draft'
      )
    )
  );
create policy project_enquiries_admin_read
  on public.project_enquiries for select to authenticated
  using ((select public.is_estatehub_admin()) or user_id = (select auth.uid()));

drop policy if exists "Users manage their own favorites" on public.favorites;
create policy favorites_manage_own
  on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy property_images_public_read
  on public.property_images for select to anon
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.status = 'approved'
        and properties.is_published
    )
  );
create policy property_images_authenticated_read
  on public.property_images for select to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and (
          (properties.status = 'approved' and properties.is_published)
          or properties.owner_id = (select auth.uid())
          or (select public.is_estatehub_admin())
        )
    )
  );
create policy property_images_owner_insert
  on public.property_images for insert to authenticated
  with check (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.owner_id = (select auth.uid())
        and properties.status in ('draft', 'rejected')
        and (select public.current_user_role()) in ('buyer', 'seller', 'agent')
    )
  );
create policy property_images_owner_update
  on public.property_images for update to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.owner_id = (select auth.uid())
        and properties.status in ('draft', 'rejected')
    )
  )
  with check (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.owner_id = (select auth.uid())
        and properties.status in ('draft', 'rejected')
    )
  );
create policy property_images_owner_delete
  on public.property_images for delete to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and (
          (properties.owner_id = (select auth.uid()) and properties.status in ('draft', 'rejected'))
          or (select public.is_estatehub_admin())
        )
    )
  );

create policy recently_viewed_manage_own
  on public.recently_viewed for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.properties
      where properties.id = property_id and properties.status = 'approved' and properties.is_published
    )
  );

create policy reviews_public_read
  on public.reviews for select to anon
  using (status = 'approved');
create policy reviews_authenticated_read
  on public.reviews for select to authenticated
  using (status = 'approved' or (select public.is_estatehub_admin()) or user_id = (select auth.uid()));
create policy reviews_user_insert
  on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.properties
      where properties.id = property_id and properties.owner_id <> (select auth.uid())
    )
  );
create policy reviews_user_update
  on public.reviews for update to authenticated
  using (user_id = (select auth.uid()) and status = 'pending')
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy reviews_user_delete
  on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_estatehub_admin()));
create policy reviews_admin_update
  on public.reviews for update to authenticated
  using ((select public.is_estatehub_admin()))
  with check ((select public.is_estatehub_admin()));

create policy notifications_read_own_or_admin
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_estatehub_admin()));
create policy notifications_update_own_read_state
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy notifications_admin_insert
  on public.notifications for insert to authenticated
  with check ((select public.is_estatehub_admin()));
create policy notifications_admin_delete
  on public.notifications for delete to authenticated
  using ((select public.is_estatehub_admin()));

create policy locations_public_read
  on public.locations for select to anon
  using (is_active);
create policy locations_authenticated_read
  on public.locations for select to authenticated
  using (is_active or (select public.is_estatehub_admin()));
create policy locations_admin_insert
  on public.locations for insert to authenticated
  with check ((select public.is_estatehub_admin()));
create policy locations_admin_update
  on public.locations for update to authenticated
  using ((select public.is_estatehub_admin()))
  with check ((select public.is_estatehub_admin()));
create policy locations_admin_delete
  on public.locations for delete to authenticated
  using ((select public.is_estatehub_admin()));

create policy property_amenities_public_read
  on public.property_amenities for select to anon
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.status = 'approved'
        and properties.is_published
    )
  );
create policy property_amenities_authenticated_read
  on public.property_amenities for select to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and (
          (properties.status = 'approved' and properties.is_published)
          or properties.owner_id = (select auth.uid())
          or (select public.is_estatehub_admin())
        )
    )
  );
create policy property_amenities_owner_insert
  on public.property_amenities for insert to authenticated
  with check (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.owner_id = (select auth.uid())
        and properties.status in ('draft', 'rejected')
    )
  );
create policy property_amenities_owner_update
  on public.property_amenities for update to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.owner_id = (select auth.uid())
        and properties.status in ('draft', 'rejected')
    )
  )
  with check (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.owner_id = (select auth.uid())
        and properties.status in ('draft', 'rejected')
    )
  );
create policy property_amenities_owner_delete
  on public.property_amenities for delete to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = property_id
        and (
          (properties.owner_id = (select auth.uid()) and properties.status in ('draft', 'rejected'))
          or (select public.is_estatehub_admin())
        )
    )
  );

create policy saved_searches_manage_own
  on public.saved_searches for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', false)
on conflict (id) do update set public = false;

drop policy if exists property_images_public_storage_read on storage.objects;
drop policy if exists property_images_owner_storage_read on storage.objects;
drop policy if exists property_images_owner_storage_insert on storage.objects;
drop policy if exists property_images_owner_storage_update on storage.objects;
drop policy if exists property_images_owner_storage_delete on storage.objects;
create policy property_images_public_storage_read
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'property-images'
    and exists (
      select 1
      from public.property_images as image
      join public.properties as property on property.id = image.property_id
      where image.storage_path = name
        and property.status = 'approved'
        and property.is_published
    )
  );
create policy property_images_owner_storage_read
  on storage.objects for select to authenticated
  using (
    bucket_id = 'property-images'
    and (
      exists (
        select 1
        from public.property_images as image
        join public.properties as property on property.id = image.property_id
        where image.storage_path = name and property.owner_id = (select auth.uid())
      )
      or (select public.is_estatehub_admin())
    )
  );
create policy property_images_owner_storage_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'property-images'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.properties as property
      where property.id::text = split_part(name, '/', 2)
        and property.owner_id = (select auth.uid())
        and property.status in ('draft', 'rejected')
        and (select public.current_user_role()) in ('buyer', 'seller', 'agent')
    )
  );
create policy property_images_owner_storage_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'property-images'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.properties as property
      where property.id::text = split_part(name, '/', 2)
        and property.owner_id = (select auth.uid())
        and property.status in ('draft', 'rejected')
    )
  )
  with check (
    bucket_id = 'property-images'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.properties as property
      where property.id::text = split_part(name, '/', 2)
        and property.owner_id = (select auth.uid())
        and property.status in ('draft', 'rejected')
    )
  );
create policy property_images_owner_storage_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'property-images'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.properties as property
      where property.id::text = split_part(name, '/', 2)
        and (
          (property.owner_id = (select auth.uid()) and property.status in ('draft', 'rejected'))
          or (select public.is_estatehub_admin())
        )
    )
  );

revoke all on function public.current_user_role() from public;
revoke all on function public.is_estatehub_admin() from public;
revoke all on function public.admin_set_user_role(uuid, public.user_role) from public;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_estatehub_admin() to authenticated;
grant execute on function public.admin_set_user_role(uuid, public.user_role) to authenticated;

revoke all on public.profiles, public.properties, public.projects, public.developers,
  public.enquiries, public.project_enquiries, public.favorites, public.property_images,
  public.recently_viewed, public.reviews, public.notifications, public.locations,
  public.property_amenities, public.saved_searches
from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;
grant select, insert, update, delete on public.properties to authenticated;
grant select on public.properties to anon;
grant select, insert, update, delete on public.projects, public.developers to authenticated;
grant select on public.projects, public.developers to anon;
grant select, insert, update, delete on public.enquiries to authenticated;
grant insert on public.enquiries to anon;
grant select, insert on public.project_enquiries to authenticated;
grant insert on public.project_enquiries to anon;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.property_images, public.recently_viewed,
  public.reviews, public.locations, public.property_amenities,
  public.saved_searches to authenticated;
grant select, insert, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.property_images, public.property_amenities, public.locations, public.reviews to anon;
grant select on public.notifications to authenticated;

