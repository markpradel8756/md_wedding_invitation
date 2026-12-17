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
