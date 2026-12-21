import { GALLERY_CATEGORIES } from '~/types/wedding'
import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const completeSchema = z.object({
  bucketName: z.enum(['wedding-photos', 'wedding-audio']),
  storagePath: z.string().trim().min(3).max(300),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(3).max(120),
  sizeBytes: z.number().int().positive(),
  assetType: z.enum(['couple_photo', 'gallery_photo', 'audio', 'decorative']),
  title: z.string().trim().max(120).optional().default(''),
  caption: z.string().trim().max(300).optional().default(''),
  artist: z.string().trim().max(120).optional().default(''),
  category: z.enum(GALLERY_CATEGORIES).optional().default('gallery'),
  purpose: z.enum(['gallery', 'gift_qr']).optional().default('gallery'),
  rotationDeg: z.number().min(-15).max(15).optional().default(0)
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const body = await readBody(event)
  const parsed = completeSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid upload completion payload.'
    })
  }

  const data = parsed.data
  const { data: urlData } = supabase.storage.from(data.bucketName).getPublicUrl(data.storagePath)
  const publicUrl = urlData.publicUrl

  const { data: asset, error: assetErr } = await supabase
    .from('media_assets')
    .insert({
      bucket_name: data.bucketName,
      storage_path: data.storagePath,
      public_url: publicUrl,
      file_name: data.fileName,
      mime_type: data.mimeType,
      size_bytes: data.sizeBytes,
      asset_type: data.assetType,
      alt_text: data.title || data.fileName,
      uploaded_by: admin.id
    })
    .select('*')
    .single()

  if (assetErr || !asset) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to register media asset: ${assetErr?.message || 'Database error'}`
    })
  }

  let galleryRecord = null

  if (data.assetType === 'audio') {
    await supabase
      .from('wedding_settings')
      .update({
        background_music_asset_id: asset.id,
        ...(data.title ? { background_music_title: data.title } : {}),
        ...(data.artist ? { background_music_artist: data.artist } : {}),
        updated_by: admin.id
      })
      .eq('singleton_key', 'primary')
  } else if (data.purpose === 'gift_qr') {
    const { data: currentRow } = await supabase
      .from('wedding_settings')
      .select('monetary_gift')
      .eq('singleton_key', 'primary')
      .maybeSingle()

    const currentGift =
      currentRow && typeof currentRow.monetary_gift === 'object' && currentRow.monetary_gift
        ? (currentRow.monetary_gift as Record<string, unknown>)
        : {}

    await supabase
      .from('wedding_settings')
      .update({
        monetary_gift: {
          ...currentGift,
          qr_image_url: publicUrl
        },
        updated_by: admin.id
      })
      .eq('singleton_key', 'primary')
  } else {
    const { data: insertedGallery } = await supabase
      .from('gallery_images')
      .insert({
        media_asset_id: asset.id,
        image_url: publicUrl,
        title: data.title || null,
        caption: data.caption || null,
        category: data.category,
        rotation_deg: data.rotationDeg,
        is_published: true
      })
      .select('*')
      .single()
    galleryRecord = insertedGallery
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action:
      data.assetType === 'audio'
        ? 'audio_uploaded'
        : data.purpose === 'gift_qr'
          ? 'gift_qr_uploaded'
          : 'photo_uploaded',
    entityType: 'media_asset',
    entityId: asset.id,
    metadata: { bucketName: data.bucketName, fileName: data.fileName, sizeBytes: data.sizeBytes }
  })

  return {
    ok: true,
    asset,
    public_url: publicUrl,
    gallery: galleryRecord
  }
})
