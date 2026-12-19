import { GALLERY_CATEGORIES } from '~/types/wedding'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/wav',
  'audio/ogg',
  'audio/webm'
])

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_AUDIO_BYTES = 25 * 1024 * 1024 // 25 MB

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const form = await readMultipartFormData(event)
  if (!form || form.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'No upload payload provided.' })
  }

  const filePart = form.find((p) => p.name === 'file' || Boolean(p.filename))
  const assetTypeRaw = form.find((p) => p.name === 'assetType')?.data?.toString('utf8') || 'gallery_photo'
  const title = form.find((p) => p.name === 'title')?.data?.toString('utf8') || ''
  const caption = form.find((p) => p.name === 'caption')?.data?.toString('utf8') || ''
  const category = form.find((p) => p.name === 'category')?.data?.toString('utf8') || 'gallery'
  const rotationDeg = Number.parseFloat(
    form.find((p) => p.name === 'rotationDeg')?.data?.toString('utf8') || '0'
  )

  if (!filePart || !filePart.data || !filePart.filename) {
    throw createError({ statusCode: 400, statusMessage: 'File is required.' })
  }

  const mimeType = (filePart.type || '').toLowerCase()
  const isAudio = assetTypeRaw === 'audio'

  if (!isAudio && !GALLERY_CATEGORIES.some(value => value === category)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid photo category.' })
  }

  if (isAudio) {
    if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Unsupported audio format. Allowed: MP3, M4A/MP4, WAV, OGG, WEBM.'
      })
    }
    if (filePart.data.length > MAX_AUDIO_BYTES) {
      throw createError({ statusCode: 400, statusMessage: 'Audio file exceeds 25 MB limit.' })
    }
  } else {
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Unsupported image format. Allowed: JPG, PNG, WEBP, AVIF.'
      })
    }
    if (filePart.data.length > MAX_IMAGE_BYTES) {
      throw createError({ statusCode: 400, statusMessage: 'Image file exceeds 10 MB limit.' })
    }
  }

  const safeBaseName = filePart.filename
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

  const bucketName = isAudio ? 'wedding-audio' : 'wedding-photos'
  const folder = isAudio ? 'music' : 'gallery'
  const storagePath = `${folder}/${Date.now()}-${safeBaseName}`

  const { error: uploadErr } = await supabase.storage
    .from(bucketName)
    .upload(storagePath, filePart.data, {
      contentType: mimeType,
      upsert: false
    })

  if (uploadErr) {
    throw createError({
      statusCode: 500,
      statusMessage: `Storage upload failed: ${uploadErr.message}`
    })
  }

  const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(storagePath)
  const publicUrl = urlData.publicUrl

  const validAssetType = ['couple_photo', 'gallery_photo', 'audio', 'decorative'].includes(assetTypeRaw)
    ? assetTypeRaw
    : 'gallery_photo'

  const { data: asset, error: assetErr } = await supabase
    .from('media_assets')
    .insert({
      bucket_name: bucketName,
      storage_path: storagePath,
      public_url: publicUrl,
      file_name: filePart.filename,
      mime_type: mimeType,
      size_bytes: filePart.data.length,
      asset_type: validAssetType,
      alt_text: title || filePart.filename,
      uploaded_by: admin.id
    })
    .select('*')
    .single()

  if (assetErr || !asset) {
    await supabase.storage.from(bucketName).remove([storagePath])
    throw createError({ statusCode: 500, statusMessage: 'Failed to register uploaded media asset.' })
  }

  let galleryRecord = null

  if (isAudio) {
    await supabase
      .from('wedding_settings')
      .update({
        background_music_asset_id: asset.id,
        ...(title ? { background_music_title: title } : {}),
        updated_by: admin.id
      })
      .eq('singleton_key', 'primary')
  } else {
    const { data: insertedGallery } = await supabase
      .from('gallery_images')
      .insert({
        media_asset_id: asset.id,
        image_url: publicUrl,
        title: title || null,
        caption: caption || null,
        category,
        rotation_deg: Number.isFinite(rotationDeg) ? Math.max(-15, Math.min(15, rotationDeg)) : 0,
        is_published: true
      })
      .select('*')
      .single()
    galleryRecord = insertedGallery
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: isAudio ? 'audio_uploaded' : 'photo_uploaded',
    entityType: 'media_asset',
    entityId: asset.id,
    metadata: { bucketName, fileName: filePart.filename, sizeBytes: filePart.data.length }
  })

  return {
    ok: true,
    asset,
    gallery: galleryRecord
  }
})
