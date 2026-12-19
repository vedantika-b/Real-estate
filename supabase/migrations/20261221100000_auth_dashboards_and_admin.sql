alter table public.profiles
  add column if not exists email text;

update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where auth_user.id = profile.id
  and profile.email is distinct from auth_user.email;

alter table public.properties
  add column if not exists rejection_reason text
    check (rejection_reason is null or char_length(rejection_reason) <= 2000);

alter table public.enquiries
  add column if not exists enquiry_type text not null default 'property'
    check (enquiry_type in ('property', 'site_visit')),
  add column if not exists preferred_visit_at timestamptz;

create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  reporter_id uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  content_key text not null unique check (char_length(content_key) between 1 and 120),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  is_published boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_created_idx on public.profiles (role, created_at desc);
create index if not exists enquiries_property_created_idx on public.enquiries (property_id, created_at desc);
create index if not exists listing_reports_status_created_idx on public.listing_reports (status, created_at desc);
create index if not exists site_content_published_idx on public.site_content (is_published, content_key);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', 'buyer'));
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    case requested_role
      when 'seller' then 'seller'::public.user_role
      when 'agent' then 'agent'::public.user_role
      else 'buyer'::public.user_role
    end
  )
  on conflict (id) do update
  set full_name = excluded.full_name,
      email = excluded.email;
  return new;
end;
$$;

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  property_owner_id uuid;
  property_title text;
  notification_title text;
  notification_body text;
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

create or replace function public.admin_review_property(
  target_property_id uuid,
  action text,
  rejection_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_estatehub_admin() then
    raise exception 'Administrator role required';
  end if;

  if action = 'approve' then
    update public.properties
    set status = 'approved', is_published = false, rejection_reason = null
    where id = target_property_id;
  elsif action = 'reject' then
    if nullif(btrim(rejection_note), '') is null then
      raise exception 'A reason is required to reject a listing';
    end if;
    update public.properties
    set status = 'rejected', is_published = false, rejection_reason = left(btrim(rejection_note), 2000)
    where id = target_property_id;
  elsif action = 'suspend' then
    update public.properties
    set status = 'suspended', is_published = false, rejection_reason = null
    where id = target_property_id;
  elsif action = 'publish' then
    update public.properties
    set is_published = true
    where id = target_property_id and status = 'approved';
  elsif action = 'unpublish' then
    update public.properties
    set is_published = false
    where id = target_property_id and status = 'approved';
  else
    raise exception 'Unsupported property moderation action';
  end if;

  if not found then
    raise exception 'Property not found or does not allow this action';
  end if;

  select owner_id, title into property_owner_id, property_title
  from public.properties
  where id = target_property_id;
  notification_title := case action
    when 'approve' then 'Your property was approved'
    when 'reject' then 'Your property needs an update'
    when 'suspend' then 'Your property was suspended'
    when 'publish' then 'Your property is now published'
    when 'unpublish' then 'Your property was unpublished'
    else 'Your property listing was updated'
  end;
  notification_body := coalesce(property_title, 'Your listing') || case
    when action = 'reject' then ': ' || left(btrim(rejection_note), 500)
    else ' has been updated by the EstateHub review team.'
  end;
  insert into public.notifications (user_id, title, body, kind)
  values (property_owner_id, notification_title, notification_body, 'property_review');
end;
$$;

create or replace function public.get_owner_listing_performance()
returns table (property_id uuid, signed_in_views bigint, enquiries bigint)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to view listing performance';
  end if;

  return query
  select property.id,
    count(distinct recently_viewed.user_id)::bigint,
    count(distinct enquiry.id)::bigint
  from public.properties as property
  left join public.recently_viewed as recently_viewed on recently_viewed.property_id = property.id
  left join public.enquiries as enquiry on enquiry.property_id = property.id
  where property.owner_id = auth.uid()
  group by property.id;
end;
$$;

drop trigger if exists set_updated_at on public.listing_reports;
create trigger set_updated_at before update on public.listing_reports
  for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.site_content;
create trigger set_updated_at before update on public.site_content
  for each row execute function public.set_updated_at();

alter table public.listing_reports enable row level security;
alter table public.site_content enable row level security;

create policy listing_reports_create_own
  on public.listing_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');
create policy listing_reports_read_admin
  on public.listing_reports for select to authenticated
  using ((select public.is_estatehub_admin()));
create policy listing_reports_admin_update
  on public.listing_reports for update to authenticated
  using ((select public.is_estatehub_admin()))
  with check ((select public.is_estatehub_admin()));
create policy site_content_public_read
  on public.site_content for select to anon
  using (is_published);
create policy site_content_authenticated_read
  on public.site_content for select to authenticated
  using (is_published or (select public.is_estatehub_admin()));
create policy site_content_admin_insert
  on public.site_content for insert to authenticated
  with check ((select public.is_estatehub_admin()) and updated_by = (select auth.uid()));
create policy site_content_admin_update
  on public.site_content for update to authenticated
  using ((select public.is_estatehub_admin()))
  with check ((select public.is_estatehub_admin()) and updated_by = (select auth.uid()));
create policy site_content_admin_delete
  on public.site_content for delete to authenticated
  using ((select public.is_estatehub_admin()));

create policy enquiries_property_owner_read
  on public.enquiries for select to authenticated
  using (
    exists (
      select 1 from public.properties
      where properties.id = enquiries.property_id
        and properties.owner_id = (select auth.uid())
    )
  );
drop policy if exists favorites_manage_own on public.favorites;
create policy favorites_manage_own_public
  on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.properties
      where properties.id = property_id
        and properties.status = 'approved'
        and properties.is_published
    )
  );

revoke all on function public.admin_review_property(uuid, text, text) from public;
grant execute on function public.admin_review_property(uuid, text, text) to authenticated;
revoke all on function public.get_owner_listing_performance() from public;
grant execute on function public.get_owner_listing_performance() to authenticated;
grant select, insert, update on public.listing_reports to authenticated;
grant select, insert, update, delete on public.site_content to authenticated;
grant select on public.site_content to anon;
grant select, update on public.enquiries to authenticated;
grant select on public.listing_reports to authenticated;

