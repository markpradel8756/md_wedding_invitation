import type { PublicEntourageEntry, PublicSitePayload } from '~/types/wedding'
import {
  DEFAULT_HERO_POLAROIDS,
  DEFAULT_WEDDING_EVENTS,
  DEFAULT_WEDDING_ROLES,
  DEFAULT_WEDDING_SETTINGS
} from '~/server/utils/defaults'
import { fetchWeddingSettings } from '~/server/utils/rsvpHelpers'
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  isSupabaseConfigured,
  isSupabasePublicConfigured
} from '~/server/utils/supabase'

export default defineEventHandler(async (event): Promise<PublicSitePayload> => {
  const fullyConfigured = isSupabaseConfigured(event)
  const publicConfigured = isSupabasePublicConfigured(event)

  if (!publicConfigured) {
    return {
      configured: false,
      settings: { ...DEFAULT_WEDDING_SETTINGS },
      roles: [...DEFAULT_WEDDING_ROLES],
      events: [...DEFAULT_WEDDING_EVENTS],
      gallery: [...DEFAULT_HERO_POLAROIDS],
      messages: [],
      entourage: []
    }
  }

  const supabase = fullyConfigured ? getSupabaseAdmin(event)! : getSupabaseAnon(event)!
  const settings = await fetchWeddingSettings(supabase)

  const [rolesRes, eventsRes, galleryRes, messagesRes, entourageRes] = await Promise.all([
    supabase
      .from('wedding_roles')
      .select('id, slug, name, is_entourage, show_personal_message, invitation_heading, invitation_message, role_question, is_custom_role, sort_order')
      .order('sort_order', { ascending: true }),
    supabase
      .from('wedding_events')
      .select('id, event_type, title, subtitle, description, event_time, venue_name, venue_address, map_url, map_embed_url, is_tba, is_published, sort_order')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('gallery_images')
      .select('id, media_asset_id, image_url, title, caption, category, rotation_deg, is_published, sort_order')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('guest_messages')
      .select('id, author_name, message, created_at')
      .eq('is_public', true)
      .eq('is_approved', true)
      .order('created_at', { ascending: false })
      .limit(36),
    fullyConfigured
      ? supabase
          .from('role_assignments')
          .select(`
            role_status,
            custom_role_title,
            guests!inner ( full_name ),
            wedding_roles!inner ( name, slug, is_entourage, sort_order )
          `)
          .neq('role_status', 'declined')
      : Promise.resolve({ data: [] as any[] })
  ])

  const roles = rolesRes.data && rolesRes.data.length > 0 ? rolesRes.data : [...DEFAULT_WEDDING_ROLES]
  const events = eventsRes.data && eventsRes.data.length > 0 ? eventsRes.data : [...DEFAULT_WEDDING_EVENTS]

  const dbGallery = galleryRes.data || []
  const hasHeroPolaroids = dbGallery.some((img: any) => img.category === 'hero_polaroid')
  const gallery = hasHeroPolaroids ? dbGallery : [...DEFAULT_HERO_POLAROIDS, ...dbGallery]

  const manualEntourage: PublicEntourageEntry[] = (settings.entourage_list || [])
    .filter((item) => item?.name?.trim() && item?.role?.trim())
    .map((item, idx) => ({
      guest_name: item.name.trim(),
      role_name: item.role.trim(),
      role_slug: item.role
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-'),
      sort_order: idx
    }))

  const legacyEntourage: PublicEntourageEntry[] = (entourageRes.data || [])
    .map((item: any) => {
      const guest = Array.isArray(item.guests) ? item.guests[0] : item.guests
      const role = Array.isArray(item.wedding_roles) ? item.wedding_roles[0] : item.wedding_roles
      if (!guest || !role || !role.is_entourage) return null
      return {
        guest_name: guest.full_name,
        role_name: item.custom_role_title?.trim() || role.name,
        role_slug: role.slug,
        sort_order: role.sort_order ?? 99
      }
    })
    .filter((entry): entry is PublicEntourageEntry => entry !== null)
    .sort((a, b) => a.sort_order - b.sort_order || a.guest_name.localeCompare(b.guest_name))

  const entourage: PublicEntourageEntry[] =
    manualEntourage.length > 0 ? manualEntourage : legacyEntourage

  return {
    configured: fullyConfigured,
    settings,
    roles,
    events,
    gallery,
    messages: messagesRes.data || [],
    entourage
  }
})
