-- ============================================================================
-- Migration 001: Initial Relational Schema
-- Mark & Desiree Wedding Invitation and RSVP Website
-- PostgreSQL / Supabase
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Trigger helper: automatically maintain updated_at timestamps
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 1. Administrator Profiles (linked to Supabase auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  role text not null default 'admin' check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


create or replace trigger trg_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Media Assets (Supabase Storage metadata for photos and background music)
-- ----------------------------------------------------------------------------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket_name text not null,
  storage_path text not null unique,
  public_url text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  asset_type text not null check (asset_type in ('couple_photo', 'gallery_photo', 'audio', 'decorative')),
  alt_text text,
  uploaded_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_media_assets_type on public.media_assets(asset_type, created_at desc);
create index if not exists idx_media_assets_uploaded_by on public.media_assets(uploaded_by);

-- ----------------------------------------------------------------------------
-- 3. Wedding Settings (singleton configuration editable by admins)
-- ----------------------------------------------------------------------------
create table if not exists public.wedding_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'primary' check (singleton_key = 'primary'),
  partner_one_name text not null default 'Mark',
  partner_two_name text not null default 'Desiree',
  website_title text not null default 'Mark & Desiree Wedding',
  tagline text not null default 'Together, Forever Begins.',
  wedding_date date not null default date '2027-05-11',
  wedding_day_label text not null default 'Tuesday',
  wedding_time time without time zone,
  wedding_time_tba boolean not null default true,
  timezone text not null default 'Asia/Manila',
  ceremony_venue text not null default 'To be announced',
  ceremony_address text,
  ceremony_venue_tba boolean not null default true,
  reception_venue text not null default 'To be announced',
  reception_address text,
  reception_venue_tba boolean not null default true,
  rsvp_deadline timestamptz,
  rsvp_enabled boolean not null default true,
  personal_invitation_message text not null default '',
  entourage_usher_message text not null default '',
  entourage_usher_question text not null default '',
  background_music_asset_id uuid references public.media_assets(id) on delete set null,
  background_music_title text not null default 'Our Wedding Song',
  background_music_artist text not null default 'Mark & Desiree',
  dress_code jsonb not null default '{}'::jsonb,
  monetary_gift jsonb not null default '{}'::jsonb,
  love_story jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  section_visibility jsonb not null default '{
    "love_story": true,
    "gallery": true,
    "entourage": true,
    "ceremony_details": true,
    "reception_details": true,
    "wedding_program": true,
    "venue_maps": true,
    "dress_code": true,
    "monetary_gift": true,
    "faqs": true,
    "guest_messages": true,
    "rsvp": true
  }'::jsonb,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace trigger trg_wedding_settings_updated_at
  before update on public.wedding_settings
  for each row execute function public.set_updated_at();

create index if not exists idx_wedding_settings_music_asset on public.wedding_settings(background_music_asset_id);
create index if not exists idx_wedding_settings_updated_by on public.wedding_settings(updated_by);

-- ----------------------------------------------------------------------------
-- 4. Invitation Groups (families, couples, households, individuals)
-- ----------------------------------------------------------------------------
create table if not exists public.invitation_groups (
  id uuid primary key default gen_random_uuid(),
  group_name text not null check (char_length(trim(group_name)) >= 1),
  household_label text,
  reserved_seats integer not null default 1 check (reserved_seats >= 1 and reserved_seats <= 25),
  notes text,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invitation_groups_name on public.invitation_groups(lower(group_name));
create index if not exists idx_invitation_groups_created_by on public.invitation_groups(created_by);

create or replace trigger trg_invitation_groups_updated_at
  before update on public.invitation_groups
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Wedding Roles (entourage roles & personalized messaging templates)
-- ----------------------------------------------------------------------------
create table if not exists public.wedding_roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  is_entourage boolean not null default false,
  show_personal_message boolean not null default false,
  invitation_heading text not null default 'A Special Role For You',
  invitation_message text not null default '',
  role_question text,
  is_custom_role boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wedding_roles_sort on public.wedding_roles(sort_order asc, name asc);

create or replace trigger trg_wedding_roles_updated_at
  before update on public.wedding_roles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Guests (individual invited attendees within an invitation group)
-- ----------------------------------------------------------------------------
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.invitation_groups(id) on delete cascade,
  first_name text not null check (char_length(trim(first_name)) >= 1),
  last_name text not null check (char_length(trim(last_name)) >= 1),
  full_name text generated always as (trim(first_name || ' ' || last_name)) stored,
  normalized_full_name text generated always as (
    lower(regexp_replace(trim(first_name || ' ' || last_name), '\s+', ' ', 'g'))
  ) stored,
  email text,
  phone text,
  is_primary_contact boolean not null default false,
  seat_label text,
  dietary_notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_guests_group_id on public.guests(group_id, sort_order asc);
create index if not exists idx_guests_normalized_full_name on public.guests(normalized_full_name);

create or replace trigger trg_guests_updated_at
  before update on public.guests
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Role Assignments (links guests to wedding roles + acceptance status)
-- ----------------------------------------------------------------------------
create table if not exists public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique references public.guests(id) on delete cascade,
  role_id uuid not null references public.wedding_roles(id) on delete restrict,
  custom_role_title text,
  custom_message text,
  role_status text not null default 'pending' check (role_status in ('pending', 'accepted', 'declined')),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_role_assignments_role_id on public.role_assignments(role_id);
create index if not exists idx_role_assignments_status on public.role_assignments(role_status);

create or replace trigger trg_role_assignments_updated_at
  before update on public.role_assignments
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Invitations (one unique unguessable invitation per invitation group)
-- ----------------------------------------------------------------------------
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null unique references public.invitation_groups(id) on delete cascade,
  invitation_code text not null unique check (char_length(trim(invitation_code)) >= 8),
  status text not null default 'pending' check (status in ('pending', 'submitted', 'reopened')),
  personal_message_override text,
  rsvp_submitted_at timestamptz,
  reopened_at timestamptz,
  reopened_by uuid references public.admin_profiles(id) on delete set null,
  viewed_at timestamptz,
  view_count integer not null default 0 check (view_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invitations_code_upper on public.invitations(upper(invitation_code));
create index if not exists idx_invitations_status on public.invitations(status);
create index if not exists idx_invitations_reopened_by on public.invitations(reopened_by);

create or replace trigger trg_invitations_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. RSVP Responses (individual attendance + role decision per guest)
-- ----------------------------------------------------------------------------
create table if not exists public.rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  attendance_status text not null default 'pending' check (attendance_status in ('pending', 'attending', 'declined')),
  role_response text not null default 'not_applicable' check (role_response in ('not_applicable', 'pending', 'accepted', 'declined')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invitation_id, guest_id)
);

create index if not exists idx_rsvp_responses_invitation on public.rsvp_responses(invitation_id);
create index if not exists idx_rsvp_responses_guest on public.rsvp_responses(guest_id);
create index if not exists idx_rsvp_responses_attendance on public.rsvp_responses(attendance_status);

create or replace trigger trg_rsvp_responses_updated_at
  before update on public.rsvp_responses
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Guest Messages (personal wishes left during RSVP submission)
-- ----------------------------------------------------------------------------
create table if not exists public.guest_messages (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete set null,
  author_name text not null check (char_length(trim(author_name)) >= 1),
  message text not null check (char_length(trim(message)) between 1 and 2000),
  is_public boolean not null default true,
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_guest_messages_public on public.guest_messages(is_public, is_approved, created_at desc);
create index if not exists idx_guest_messages_invitation on public.guest_messages(invitation_id);
create index if not exists idx_guest_messages_guest on public.guest_messages(guest_id);

-- ----------------------------------------------------------------------------
-- 11. Wedding Events (ceremony, reception, wedding program timeline, maps)
-- ----------------------------------------------------------------------------
create table if not exists public.wedding_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('ceremony', 'reception', 'program')),
  title text not null check (char_length(trim(title)) >= 1),
  subtitle text,
  description text,
  event_time text,
  venue_name text,
  venue_address text,
  map_url text,
  map_embed_url text,
  is_tba boolean not null default true,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wedding_events_type_order on public.wedding_events(event_type, sort_order asc);

create or replace trigger trg_wedding_events_updated_at
  before update on public.wedding_events
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 12. Gallery Images (hero Polaroids, couple photo gallery, love story photos)
-- ----------------------------------------------------------------------------
create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  media_asset_id uuid references public.media_assets(id) on delete set null,
  image_url text not null,
  title text,
  caption text,
  category text not null default 'gallery' check (category in ('hero_polaroid', 'gallery', 'love_story')),
  rotation_deg numeric(4, 1) not null default 0,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_images_category on public.gallery_images(category, is_published, sort_order asc);
create index if not exists idx_gallery_images_media_asset on public.gallery_images(media_asset_id);

create or replace trigger trg_gallery_images_updated_at
  before update on public.gallery_images
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 13. Activity Logs (audit trail for admin actions & guest RSVP events)
-- ----------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_type text not null check (actor_type in ('admin', 'guest', 'system')),
  actor_id text,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_entity on public.activity_logs(entity_type, entity_id);


-- ============================================================================
-- Migration 002: Row Level Security (RLS) Policies
-- Hardened per Supabase Security & Performance Advisor best practices:
--   - SECURITY DEFINER helpers live in non-exposed `private` schema with
--     fixed empty search_path and EXECUTE revoked from PUBLIC/anon.
--   - All auth.uid() calls wrapped in `(select auth.uid())` for InitPlan caching.
--   - Zero overlapping permissive policies on the same table/action.
--   - Strict privacy: private guest records & invitations are NEVER readable
--     by anonymous clients directly.
-- ============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.id = (select auth.uid())
      and ap.is_active = true
  );
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.id = (select auth.uid())
      and ap.is_active = true
      and ap.role = 'super_admin'
  );
$$;

revoke execute on function private.is_active_admin() from public, anon;
revoke execute on function private.is_super_admin() from public, anon;
grant execute on function private.is_active_admin() to authenticated;
grant execute on function private.is_super_admin() to authenticated;

-- Enable RLS on ALL 13 tables in exposed public schema
alter table public.admin_profiles enable row level security;
alter table public.media_assets enable row level security;
alter table public.wedding_settings enable row level security;
alter table public.invitation_groups enable row level security;
alter table public.wedding_roles enable row level security;
alter table public.guests enable row level security;
alter table public.role_assignments enable row level security;
alter table public.invitations enable row level security;
alter table public.rsvp_responses enable row level security;
alter table public.guest_messages enable row level security;
alter table public.wedding_events enable row level security;
alter table public.gallery_images enable row level security;
alter table public.activity_logs enable row level security;

-- ----------------------------------------------------------------------------
-- admin_profiles: active admins can read; super admins can write
-- ----------------------------------------------------------------------------
drop policy if exists "Admins can view admin profiles" on public.admin_profiles;
create policy "Admins can view admin profiles"
  on public.admin_profiles for select
  to authenticated
  using ((select private.is_active_admin()));

drop policy if exists "Super admins can insert admin profiles" on public.admin_profiles;
create policy "Super admins can insert admin profiles"
  on public.admin_profiles for insert
  to authenticated
  with check ((select private.is_super_admin()));

drop policy if exists "Super admins can update admin profiles" on public.admin_profiles;
create policy "Super admins can update admin profiles"
  on public.admin_profiles for update
  to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));

drop policy if exists "Super admins can delete admin profiles" on public.admin_profiles;
create policy "Super admins can delete admin profiles"
  on public.admin_profiles for delete
  to authenticated
  using ((select private.is_super_admin()));

-- ----------------------------------------------------------------------------
-- wedding_settings: public read; admin write
-- ----------------------------------------------------------------------------
drop policy if exists "Public can read wedding settings" on public.wedding_settings;
create policy "Public can read wedding settings"
  on public.wedding_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert wedding settings" on public.wedding_settings;
create policy "Admins can insert wedding settings"
  on public.wedding_settings for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can update wedding settings" on public.wedding_settings;
create policy "Admins can update wedding settings"
  on public.wedding_settings for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can delete wedding settings" on public.wedding_settings;
create policy "Admins can delete wedding settings"
  on public.wedding_settings for delete
  to authenticated
  using ((select private.is_active_admin()));

-- ----------------------------------------------------------------------------
-- wedding_roles: public read; admin write
-- ----------------------------------------------------------------------------
drop policy if exists "Public can read wedding roles" on public.wedding_roles;
create policy "Public can read wedding roles"
  on public.wedding_roles for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert wedding roles" on public.wedding_roles;
create policy "Admins can insert wedding roles"
  on public.wedding_roles for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can update wedding roles" on public.wedding_roles;
create policy "Admins can update wedding roles"
  on public.wedding_roles for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can delete wedding roles" on public.wedding_roles;
create policy "Admins can delete wedding roles"
  on public.wedding_roles for delete
  to authenticated
  using ((select private.is_active_admin()));

-- ----------------------------------------------------------------------------
-- wedding_events: public reads published events; admins read/write all
-- ----------------------------------------------------------------------------
drop policy if exists "Anon can read published wedding events" on public.wedding_events;
create policy "Anon can read published wedding events"
  on public.wedding_events for select
  to anon
  using (is_published = true);

drop policy if exists "Authenticated can read published or admin wedding events" on public.wedding_events;
create policy "Authenticated can read published or admin wedding events"
  on public.wedding_events for select
  to authenticated
  using (is_published = true or (select private.is_active_admin()));

drop policy if exists "Admins can insert wedding events" on public.wedding_events;
create policy "Admins can insert wedding events"
  on public.wedding_events for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can update wedding events" on public.wedding_events;
create policy "Admins can update wedding events"
  on public.wedding_events for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can delete wedding events" on public.wedding_events;
create policy "Admins can delete wedding events"
  on public.wedding_events for delete
  to authenticated
  using ((select private.is_active_admin()));

-- ----------------------------------------------------------------------------
-- gallery_images: public reads published images; admins read/write all
-- ----------------------------------------------------------------------------
drop policy if exists "Anon can read published gallery images" on public.gallery_images;
create policy "Anon can read published gallery images"
  on public.gallery_images for select
  to anon
  using (is_published = true);

drop policy if exists "Authenticated can read published or admin gallery images" on public.gallery_images;
create policy "Authenticated can read published or admin gallery images"
  on public.gallery_images for select
  to authenticated
  using (is_published = true or (select private.is_active_admin()));

drop policy if exists "Admins can insert gallery images" on public.gallery_images;
create policy "Admins can insert gallery images"
  on public.gallery_images for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can update gallery images" on public.gallery_images;
create policy "Admins can update gallery images"
  on public.gallery_images for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can delete gallery images" on public.gallery_images;
create policy "Admins can delete gallery images"
  on public.gallery_images for delete
  to authenticated
  using ((select private.is_active_admin()));

-- ----------------------------------------------------------------------------
-- media_assets: public read; admin write
-- ----------------------------------------------------------------------------
drop policy if exists "Public can read media assets" on public.media_assets;
create policy "Public can read media assets"
  on public.media_assets for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert media assets" on public.media_assets;
create policy "Admins can insert media assets"
  on public.media_assets for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can update media assets" on public.media_assets;
create policy "Admins can update media assets"
  on public.media_assets for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can delete media assets" on public.media_assets;
create policy "Admins can delete media assets"
  on public.media_assets for delete
  to authenticated
  using ((select private.is_active_admin()));

-- ----------------------------------------------------------------------------
-- guest_messages: public reads ONLY approved public wishes; admins read/write all
-- ----------------------------------------------------------------------------
drop policy if exists "Anon can read approved public guest messages" on public.guest_messages;
create policy "Anon can read approved public guest messages"
  on public.guest_messages for select
  to anon
  using (is_public = true and is_approved = true);

drop policy if exists "Authenticated can read approved public or admin guest messages" on public.guest_messages;
create policy "Authenticated can read approved public or admin guest messages"
  on public.guest_messages for select
  to authenticated
  using ((is_public = true and is_approved = true) or (select private.is_active_admin()));

drop policy if exists "Admins can insert guest messages" on public.guest_messages;
create policy "Admins can insert guest messages"
  on public.guest_messages for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can update guest messages" on public.guest_messages;
create policy "Admins can update guest messages"
  on public.guest_messages for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can delete guest messages" on public.guest_messages;
create policy "Admins can delete guest messages"
  on public.guest_messages for delete
  to authenticated
  using ((select private.is_active_admin()));

-- ----------------------------------------------------------------------------
-- PRIVATE TABLES: NO anon access whatsoever! Admin-only via RLS
-- (Server API uses service_role after strict invitation verification)
-- ----------------------------------------------------------------------------
drop policy if exists "Admins can manage invitation groups" on public.invitation_groups;
create policy "Admins can manage invitation groups"
  on public.invitation_groups for all
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can manage guests" on public.guests;
create policy "Admins can manage guests"
  on public.guests for all
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can manage role assignments" on public.role_assignments;
create policy "Admins can manage role assignments"
  on public.role_assignments for all
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can manage invitations" on public.invitations;
create policy "Admins can manage invitations"
  on public.invitations for all
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can manage rsvp responses" on public.rsvp_responses;
create policy "Admins can manage rsvp responses"
  on public.rsvp_responses for all
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "Admins can view activity logs" on public.activity_logs;
create policy "Admins can view activity logs"
  on public.activity_logs for select
  to authenticated
  using ((select private.is_active_admin()));

drop policy if exists "Admins can insert activity logs" on public.activity_logs;
create policy "Admins can insert activity logs"
  on public.activity_logs for insert
  to authenticated
  with check ((select private.is_active_admin()));


-- ============================================================================
-- Migration 003: Supabase Storage Buckets & Security Policies
-- Buckets:
--   - wedding-photos (Couple hero Polaroids, Gallery, Love Story images)
--   - wedding-audio  (Background music uploaded by administrators)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'wedding-photos',
    'wedding-photos',
    true,
    10485760, -- 10 MB max per image
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'wedding-audio',
    'wedding-audio',
    true,
    26214400, -- 25 MB max per audio track
    array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/webm']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for published wedding photos & music
drop policy if exists "Public read wedding photos" on storage.objects;
create policy "Public read wedding photos"
  on storage.objects for select
  to public
  using (bucket_id = 'wedding-photos');

drop policy if exists "Public read wedding audio" on storage.objects;
create policy "Public read wedding audio"
  on storage.objects for select
  to public
  using (bucket_id = 'wedding-audio');

-- Admin-only upload, update, and delete policies
drop policy if exists "Admins can upload wedding photos" on storage.objects;
create policy "Admins can upload wedding photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'wedding-photos' and (select private.is_active_admin()));

drop policy if exists "Admins can update wedding photos" on storage.objects;
create policy "Admins can update wedding photos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'wedding-photos' and (select private.is_active_admin()))
  with check (bucket_id = 'wedding-photos' and (select private.is_active_admin()));

drop policy if exists "Admins can delete wedding photos" on storage.objects;
create policy "Admins can delete wedding photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'wedding-photos' and (select private.is_active_admin()));

drop policy if exists "Admins can upload wedding audio" on storage.objects;
create policy "Admins can upload wedding audio"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'wedding-audio' and (select private.is_active_admin()));

drop policy if exists "Admins can update wedding audio" on storage.objects;
create policy "Admins can update wedding audio"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'wedding-audio' and (select private.is_active_admin()))
  with check (bucket_id = 'wedding-audio' and (select private.is_active_admin()));

drop policy if exists "Admins can delete wedding audio" on storage.objects;
create policy "Admins can delete wedding audio"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'wedding-audio' and (select private.is_active_admin()));


-- ============================================================================
-- Migration 004: Default Wedding Configuration & Official Wedding Roles
-- NOTE: Contains ONLY official wedding settings, role templates, and TBA
-- event placeholders. Zero fake guests, zero fake RSVPs, zero fake accounts.
-- ============================================================================

-- 1. Default Wedding Settings (Mark & Desiree â€” Tuesday, May 11, 2027)
insert into public.wedding_settings (
  singleton_key,
  partner_one_name,
  partner_two_name,
  website_title,
  tagline,
  wedding_date,
  wedding_day_label,
  wedding_time,
  wedding_time_tba,
  timezone,
  ceremony_venue,
  ceremony_venue_tba,
  reception_venue,
  reception_venue_tba,
  rsvp_enabled,
  personal_invitation_message,
  entourage_usher_message,
  entourage_usher_question,
  background_music_title,
  background_music_artist,
  dress_code,
  love_story,
  faqs,
  section_visibility
)
values (
  'primary',
  'Mark',
  'Desiree',
  'Mark & Desiree Wedding',
  'Together, Forever Begins.',
  date '2027-05-11',
  'Tuesday',
  null,
  true,
  'Asia/Manila',
  'To be announced',
  true,
  'To be announced',
  true,
  true,
  E'Please consider this our personal invitation to be part of our special day. We havenâ€™t included the full wedding details and program yet, as weâ€™ll send the complete digital invitation once everything is finalized. For now, we just really want to confirm early if youâ€™ll be able to join us and accept this special role.\n\nSince it is an out-of-town celebration, we sincerely apologize in advance that all expenses, including travel and attire, will be at your own cost. We completely understand if the distance or budget makes it tough to attend, so please feel zero pressure at all!\n\nBut having you there would truly make our day extra special. Kindly let us know as soon as possible.\n\nThank you so much. â¤ï¸\n\nMark & Desiree',
  'Your kindness and bright smile make every moment warmer. So, before we say â€˜I do,â€™ we want our favorite people greeting the ones we love most.',
  'Will you be one of our ushers or usherettes?',
  'Our Wedding Song',
  'Mark & Desiree',
  '{
    "title": "Formal / Semi-Formal Attire",
    "subtitle": "Kindly draw inspiration from our official wedding palette",
    "gentlemen": "Navy blue, charcoal, or champagne formal suit or barong with burnt orange or rust accents.",
    "ladies": "Floor-length or midi formal dress in navy blue, burnt orange, rust, or champagne tones. Please reserve ivory and white for the bride.",
    "notes": "Further dress code guidelines will be shared once the venue is finalized."
  }'::jsonb,
  '[
    {
      "year": "Chapter I",
      "title": "How Our Story Began",
      "description": "Every great love story starts with a quiet moment that changes everything. Mark & Desiree''s full story can be customized anytime from the admin dashboard.",
      "image_url": "/images/couple-placeholder-1.jpg"
    },
    {
      "year": "Chapter II",
      "title": "Growing Together",
      "description": "Through laughter, late-night talks, and shared adventures, two hearts found home in each other.",
      "image_url": "/images/couple-placeholder-2.jpg"
    },
    {
      "year": "May 11, 2027",
      "title": "Together, Forever Begins",
      "description": "We cannot wait to celebrate this unforgettable milestone surrounded by the family and friends we cherish most.",
      "image_url": "/images/couple-placeholder-3.jpg"
    }
  ]'::jsonb,
  '[
    {
      "question": "When and where will the wedding take place?",
      "answer": "Our wedding is set for Tuesday, May 11, 2027. The exact ceremony time, reception venue, and full program are currently to be announced and will be shared once finalized."
    },
    {
      "question": "How do I confirm my attendance and wedding role?",
      "answer": "Use the RSVP section below to search for your full name and enter your unique invitation code, or open the personalized link sent to you. You can confirm each reserved seat individually and respond to your wedding role if applicable."
    },
    {
      "question": "May I bring an additional plus-one?",
      "answer": "To keep our celebration intimate and well-prepared, we can only accommodate the specific guests listed under your reserved seats."
    },
    {
      "question": "What should I wear?",
      "answer": "We warmly encourage guests to wear formal or semi-formal attire inspired by our wedding color palette: Navy Blue, Burnt Orange, Rust, and Champagne (please reserve Ivory/White for the bride)."
    }
  ]'::jsonb,
  '{
    "love_story": true,
    "gallery": true,
    "entourage": true,
    "ceremony_details": true,
    "reception_details": true,
    "wedding_program": true,
    "venue_maps": true,
    "dress_code": true,
    "faqs": true,
    "guest_messages": true,
    "rsvp": true
  }'::jsonb
)
on conflict (singleton_key) do nothing;

-- 2. Official Wedding Roles (all 12 roles specified)
insert into public.wedding_roles (
  slug,
  name,
  is_entourage,
  show_personal_message,
  invitation_heading,
  invitation_message,
  role_question,
  is_custom_role,
  sort_order
)
values
  (
    'usher',
    'Usher',
    true,
    true,
    'A Special Request for You',
    'Your kindness and bright smile make every moment warmer. So, before we say â€˜I do,â€™ we want our favorite people greeting the ones we love most.',
    'Will you be one of our ushers or usherettes?',
    false,
    1
  ),
  (
    'usherette',
    'Usherette',
    true,
    true,
    'A Special Request for You',
    'Your kindness and bright smile make every moment warmer. So, before we say â€˜I do,â€™ we want our favorite people greeting the ones we love most.',
    'Will you be one of our ushers or usherettes?',
    false,
    2
  ),
  (
    'best-man',
    'Best Man',
    true,
    true,
    'Stand By My Side',
    'Through every milestone and adventure, you have been a brother and steadfast friend. I could not imagine standing at the altar without you right beside me.',
    'Will you be my Best Man?',
    false,
    3
  ),
  (
    'maid-of-honor',
    'Maid of Honor',
    true,
    true,
    'Stand By My Side',
    'You have shared my laughter, dried my tears, and cheered on our love from the very beginning. I would be honored to have you beside me on our wedding day.',
    'Will you be my Maid of Honor?',
    false,
    4
  ),
  (
    'bridesmaid',
    'Bridesmaid',
    true,
    true,
    'Walk With Us Into Forever',
    'Having your love, grace, and friendship in our lives means the world to us. We would love nothing more than for you to stand beside us as we say â€˜I do.â€™',
    'Will you be one of our Bridesmaids?',
    false,
    5
  ),
  (
    'groomsman',
    'Groomsman',
    true,
    true,
    'Walk With Us Into Forever',
    'Your brotherhood and unwavering support have shaped so many of our happiest memories. We would be honored to have you stand with us on our big day.',
    'Will you be one of our Groomsmen?',
    false,
    6
  ),
  (
    'principal-sponsor',
    'Principal Sponsor',
    true,
    true,
    'A Blessing Upon Our Union',
    'Your wisdom, love, and example inspire the marriage we hope to build together. We humbly ask for your blessing and guidance as we begin our forever.',
    'Will you honor us by standing as our Principal Sponsor?',
    false,
    7
  ),
  (
    'secondary-sponsor',
    'Secondary Sponsor',
    true,
    true,
    'Part of Our Sacred Vows',
    'As we unite in love and faith, it would mean so much to have someone we deeply cherish take part in the cherished symbols of our ceremony.',
    'Will you be one of our Secondary Sponsors?',
    false,
    8
  ),
  (
    'flower-girl',
    'Flower Girl',
    true,
    true,
    'A Sweet Little Role',
    'With petals in hand and a joyful smile, you will help light the aisle before the bride walks down. We would love to have you sprinkle magic on our day!',
    'Will you be our Flower Girl?',
    false,
    9
  ),
  (
    'ring-bearer',
    'Ring Bearer',
    true,
    true,
    'Keeper of Our Rings',
    'We need a very special little gentleman to safely carry the symbols of our forever down the aisle. We would be thrilled to have you lead the way!',
    'Will you be our Ring Bearer?',
    false,
    10
  ),
  (
    'regular-guest',
    'Regular Guest',
    false,
    false,
    'You Are Warmly Invited',
    'Your presence in our lives is a true blessing. We would be overjoyed to celebrate the beginning of our forever with you.',
    null,
    false,
    11
  ),
  (
    'custom-role',
    'Custom Wedding Role',
    true,
    true,
    'A Special Part of Our Day',
    'You hold a cherished place in our hearts, and we would be deeply honored to have you play a meaningful role in our wedding celebration.',
    'Will you accept this special wedding role?',
    true,
    12
  )
on conflict (slug) do nothing;

-- 3. Default TBA Wedding Events (Ceremony & Reception placeholders)
insert into public.wedding_events (
  event_type,
  title,
  subtitle,
  description,
  event_time,
  venue_name,
  venue_address,
  is_tba,
  is_published,
  sort_order
)
select * from (
  values
    (
      'ceremony',
      'Wedding Ceremony',
      'The Exchange of Vows',
      'Join us as we promise forever in front of God, family, and our dearest friends. Full venue and schedule details will be announced soon.',
      'To Be Announced',
      'To Be Announced',
      'Venue location will be shared once finalized',
      true,
      true,
      1
    ),
    (
      'reception',
      'Wedding Reception',
      'Dinner, Toasts & Celebration',
      'Celebrate with us over an evening of warm dining, heartfelt toasts, and dancing under the stars. Full reception details will follow.',
      'To Be Announced',
      'To Be Announced',
      'Reception venue will be shared once finalized',
      true,
      true,
      2
    )
) as defaults(event_type, title, subtitle, description, event_time, venue_name, venue_address, is_tba, is_published, sort_order)
where not exists (select 1 from public.wedding_events);

