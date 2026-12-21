-- Add monetary_gift JSONB configuration to wedding_settings
alter table public.wedding_settings
  add column if not exists monetary_gift jsonb not null default '{}'::jsonb;

update public.wedding_settings
set section_visibility = coalesce(section_visibility, '{}'::jsonb) || '{"monetary_gift": true}'::jsonb
where singleton_key = 'primary'
  and not (coalesce(section_visibility, '{}'::jsonb) ? 'monetary_gift');
