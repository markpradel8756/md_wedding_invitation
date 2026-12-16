import { requireAdminUser } from '~/server/utils/adminAuth'
import { fetchWeddingSettings } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const [settings, audioAssetsRes] = await Promise.all([
    fetchWeddingSettings(supabase),
    supabase
      .from('media_assets')
      .select('id, file_name, public_url, size_bytes, mime_type, created_at')
      .eq('asset_type', 'audio')
      .order('created_at', { ascending: false })
  ])

  return {
    settings,
    audio_assets: audioAssetsRes.data || []
  }
})
