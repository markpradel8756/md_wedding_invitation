import { clearAdminAuthCookies, getOptionalAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { getSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await getOptionalAdminUser(event)
  const supabase = getSupabaseAdmin(event)
  if (admin && supabase) {
    await logActivity(supabase, event, {
      actorType: 'admin',
      actorId: admin.id,
      action: 'admin_logout',
      entityType: 'admin_profile',
      entityId: admin.id
    })
  }
  clearAdminAuthCookies(event)
  return { ok: true }
})
