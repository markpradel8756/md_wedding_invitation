import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)
  const id = getRouterParam(event, 'id')

  const { data: existing } = await supabase
    .from('gallery_images')
    .select('id, media_asset_id, media_assets(bucket_name, storage_path)')
    .eq('id', id)
    .maybeSingle()

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Image not found.' })
  }

  await supabase.from('gallery_images').delete().eq('id', id)

  const asset = Array.isArray((existing as any).media_assets)
    ? (existing as any).media_assets[0]
    : (existing as any).media_assets

  if (existing.media_asset_id && asset?.bucket_name && asset?.storage_path) {
    await supabase.storage.from(asset.bucket_name).remove([asset.storage_path])
    await supabase.from('media_assets').delete().eq('id', existing.media_asset_id)
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'gallery_image_deleted',
    entityType: 'gallery_image',
    entityId: id
  })

  return { ok: true }
})
