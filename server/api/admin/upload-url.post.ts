import { GALLERY_CATEGORIES } from '~/types/wedding'
import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif'
}

const AUDIO_MIME_BY_EXT: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
  aac: 'audio/aac',
  flac: 'audio/flac'
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_AUDIO_BYTES = 25 * 1024 * 1024 // 25 MB

const requestSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().max(120).optional().default(''),
  sizeBytes: z.number().int().positive(),
  assetType: z.enum(['couple_photo', 'gallery_photo', 'audio', 'decorative']).default('gallery_photo'),
  category: z.enum(GALLERY_CATEGORIES).optional().default('gallery'),
  purpose: z.enum(['gallery', 'gift_qr']).optional().default('gallery')
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const body = await readBody(event)
  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid upload request.'
    })
  }

  const { fileName, sizeBytes, assetType } = parsed.data
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  const isAudio = assetType === 'audio'

  let resolvedMime = (parsed.data.mimeType || '').toLowerCase()
  if (isAudio) {
    if (sizeBytes > MAX_AUDIO_BYTES) {
      throw createError({ statusCode: 400, statusMessage: 'Audio file exceeds the 25 MB limit.' })
    }
    if (resolvedMime === 'audio/x-m4a' || resolvedMime === 'audio/m4a') resolvedMime = 'audio/mp4'
    if (resolvedMime === 'audio/x-wav') resolvedMime = 'audio/wav'
    if (!resolvedMime || resolvedMime === 'application/octet-stream') {
      resolvedMime = AUDIO_MIME_BY_EXT[ext] || ''
    }
    if (!Object.values(AUDIO_MIME_BY_EXT).includes(resolvedMime)) {
      resolvedMime = AUDIO_MIME_BY_EXT[ext] || ''
    }
    if (!resolvedMime) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Unsupported audio format. Allowed: MP3, M4A, WAV, OGG, WEBM, AAC, FLAC.'
      })
    }
  } else {
    if (sizeBytes > MAX_IMAGE_BYTES) {
      throw createError({ statusCode: 400, statusMessage: 'Image file exceeds the 10 MB limit.' })
    }
    if (!resolvedMime || resolvedMime === 'application/octet-stream') {
      resolvedMime = IMAGE_MIME_BY_EXT[ext] || ''
    }
    if (!Object.values(IMAGE_MIME_BY_EXT).includes(resolvedMime)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Unsupported image format. Allowed: JPG, PNG, WEBP, AVIF.'
      })
    }
  }

  const safeBaseName = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

  const bucketName = isAudio ? 'wedding-audio' : 'wedding-photos'
  const folder = isAudio ? 'music' : parsed.data.purpose === 'gift_qr' ? 'gifts' : 'gallery'
  const storagePath = `${folder}/${Date.now()}-${safeBaseName}`

  const { data: signed, error } = await supabase.storage
    .from(bucketName)
    .createSignedUploadUrl(storagePath)

  if (error || !signed) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to prepare storage upload: ${error?.message || 'Unknown error'}`
    })
  }

  return {
    bucketName,
    storagePath,
    signedUrl: signed.signedUrl,
    token: signed.token,
    mimeType: resolvedMime
  }
})
