import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { generateInvitationCode } from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const invitationId = getRouterParam(event, 'id')
  if (!invitationId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing invitation ID.' })
  }

  let nextCode = generateInvitationCode()
  for (let i = 0; i < 6; i++) {
    const { data: exists } = await supabase
      .from('invitations')
      .select('id')
      .eq('invitation_code', nextCode)
      .maybeSingle()
    if (!exists) break
    nextCode = generateInvitationCode()
  }

  const { data: updated, error } = await supabase
    .from('invitations')
    .update({ invitation_code: nextCode })
    .eq('id', invitationId)
    .select('id, invitation_code')
    .single()

  if (error || !updated) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'invitation_code_regenerated',
    entityType: 'invitation',
    entityId: invitationId,
    metadata: { invitationCode: updated.invitation_code }
  })

  return { ok: true, invitation_code: updated.invitation_code }
})
