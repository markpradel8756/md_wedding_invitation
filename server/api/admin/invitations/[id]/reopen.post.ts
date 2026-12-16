import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const reopenSchema = z.object({
  resetResponses: z.boolean().optional().default(false)
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const invitationId = getRouterParam(event, 'id')
  if (!invitationId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing invitation ID.' })
  }

  const body = await readBody(event).catch(() => ({}))
  const parsed = reopenSchema.safeParse(body || {})
  const resetResponses = parsed.success ? parsed.data.resetResponses : false

  const { data: invitation } = await supabase
    .from('invitations')
    .select('id, group_id, invitation_code')
    .eq('id', invitationId)
    .maybeSingle()

  if (!invitation) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found.' })
  }

  const nowIso = new Date().toISOString()

  await supabase
    .from('invitations')
    .update({
      status: resetResponses ? 'pending' : 'reopened',
      reopened_at: nowIso,
      reopened_by: admin.id,
      ...(resetResponses ? { rsvp_submitted_at: null } : {})
    })
    .eq('id', invitation.id)

  if (resetResponses) {
    await supabase
      .from('rsvp_responses')
      .update({
        attendance_status: 'pending',
        submitted_at: null
      })
      .eq('invitation_id', invitation.id)

    const { data: guests } = await supabase
      .from('guests')
      .select('id')
      .eq('group_id', invitation.group_id)

    const guestIds = (guests || []).map((g: any) => g.id)
    if (guestIds.length > 0) {
      await supabase
        .from('role_assignments')
        .update({ role_status: 'pending', responded_at: null })
        .in('guest_id', guestIds)

      await supabase
        .from('rsvp_responses')
        .update({ role_response: 'pending' })
        .eq('invitation_id', invitation.id)
        .neq('role_response', 'not_applicable')
    }
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: resetResponses ? 'rsvp_reset' : 'rsvp_reopened',
    entityType: 'invitation',
    entityId: invitation.id,
    metadata: { invitationCode: invitation.invitation_code }
  })

  return { ok: true, status: resetResponses ? 'pending' : 'reopened' }
})
