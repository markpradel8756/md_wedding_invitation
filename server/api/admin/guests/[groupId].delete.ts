import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const groupId = getRouterParam(event, 'groupId')
  if (!groupId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing group ID.' })
  }

  const { data: existing } = await supabase
    .from('invitation_groups')
    .select('id, group_name')
    .eq('id', groupId)
    .maybeSingle()

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation group not found.' })
  }

  const { error } = await supabase.from('invitation_groups').delete().eq('id', groupId)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to delete invitation group.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'invitation_group_deleted',
    entityType: 'invitation_group',
    entityId: groupId,
    metadata: { groupName: existing.group_name }
  })

  return { ok: true }
})
