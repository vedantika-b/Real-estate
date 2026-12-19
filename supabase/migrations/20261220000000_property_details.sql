alter table public.properties
  add column if not exists built_up_area numeric(10, 2) check (built_up_area > 0),
  add column if not exists balconies integer check (balconies between 0 and 30),
  add column if not exists floor text,
  add column if not exists total_floors integer check (total_floors > 0),
  add column if not exists security_deposit numeric(14, 2) check (security_deposit >= 0),
  add column if not exists facing text,
  add column if not exists floor_plans jsonb not null default '[]'::jsonb
    check (jsonb_typeof(floor_plans) = 'array'),
  add column if not exists nearby_facilities jsonb not null default '[]'::jsonb
    check (jsonb_typeof(nearby_facilities) = 'array'),
  add column if not exists contact_name text check (char_length(contact_name) <= 120),
  add column if not exists contact_role text check (char_length(contact_role) <= 40);
