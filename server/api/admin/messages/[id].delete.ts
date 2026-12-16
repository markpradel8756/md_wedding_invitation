import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)
  const id = getRouterParam(event, 'id')

  const { error } = await supabase.from('guest_messages').delete().eq('id', id)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to delete message.' })
  }

  return { ok: true }
})
