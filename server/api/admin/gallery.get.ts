import { GALLERY_CATEGORIES } from '~/types/wedding'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const { data, error } = await supabase
    .from('gallery_images')
    .select('*')
    .in('category', GALLERY_CATEGORIES)
    .order('category', { ascending: true })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load gallery images.' })
  }

  return { gallery: data || [] }
})
