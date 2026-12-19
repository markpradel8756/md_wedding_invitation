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

  const [rolesRes, eventsRes, galleryRes, messagesRes] = await Promise.all([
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
      .limit(36)
  ])

  const roles = rolesRes.data && rolesRes.data.length > 0 ? rolesRes.data : [...DEFAULT_WEDDING_ROLES]
  const events = eventsRes.data && eventsRes.data.length > 0 ? eventsRes.data : [...DEFAULT_WEDDING_EVENTS]

  const dbGallery = galleryRes.data || []
  const hasHeroPolaroids = dbGallery.some((img: any) => img.category === 'hero_polaroid')
  const gallery = hasHeroPolaroids ? dbGallery : [...DEFAULT_HERO_POLAROIDS, ...dbGallery]

  // Only the list published in the dashboard belongs on the public invitation.
  const entourage: PublicEntourageEntry[] = settings.entourage_list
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
