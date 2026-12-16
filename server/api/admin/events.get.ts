import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const { data, error } = await supabase
    .from('wedding_events')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load wedding events.' })
  }

  return { events: data || [] }
})
