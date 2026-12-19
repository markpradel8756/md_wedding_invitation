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
  love_story jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  entourage_list jsonb not null default '[]'::jsonb,
  section_visibility jsonb not null default '{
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
