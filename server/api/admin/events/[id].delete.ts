import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)
  const id = getRouterParam(event, 'id')

  const { error } = await supabase.from('wedding_events').delete().eq('id', id)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to delete wedding event.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'wedding_event_deleted',
    entityType: 'wedding_event',
    entityId: id
  })

  return { ok: true }
})
