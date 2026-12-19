import { GALLERY_CATEGORIES } from '~/types/wedding'
import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const updateGallerySchema = z.object({
  title: z.string().trim().max(120).nullable().optional(),
  caption: z.string().trim().max(300).nullable().optional(),
  category: z.enum(GALLERY_CATEGORIES).optional(),
  rotation_deg: z.number().min(-15).max(15).optional(),
  is_published: z.boolean().optional(),
  sort_order: z.number().int().min(0).max(999).optional()
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)
  const id = getRouterParam(event, 'id')

  const body = await readBody(event)
  const parsed = updateGallerySchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || 'Invalid update.' })
  }

  const { data, error } = await supabase
    .from('gallery_images')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Gallery image not found.' })
  }

  return { ok: true, image: data }
})
