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
