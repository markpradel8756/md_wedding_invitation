import { z } from 'zod'
import { enforceRateLimit } from '~/server/utils/rateLimit'
import { buildVerifiedInvitationPayload, logActivity } from '~/server/utils/rsvpHelpers'
import {
  normalizeFullName,
  normalizeInvitationCode,
  setRsvpSessionCookie,
  signRsvpSession
} from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const verifySchema = z.object({
  invitationCode: z.string().trim().min(6, 'Please enter your invitation code.').max(40),
  fullName: z.string().trim().max(120).optional()
})

/**
 * Step 2 of Guest Verification:
 * Requires valid unique unguessable invitation code (optionally paired with full name
 * when coming from the search flow) before unlocking private household/companion details.
 */
export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'rsvp-verify', { maxRequests: 12, windowMs: 60_000 })

  const supabase = requireSupabaseAdmin(event)
  const body = await readBody(event)
  const parsed = verifySchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid verification details.'
    })
  }

  const normalizedCode = normalizeInvitationCode(parsed.data.invitationCode)

  const { data: invitation, error: invErr } = await supabase
    .from('invitations')
    .select('id, group_id, invitation_code, view_count')
    .eq('invitation_code', normalizedCode)
    .maybeSingle()

  if (invErr || !invitation) {
    throw createError({
      statusCode: 404,
      statusMessage:
        'We couldn’t match that invitation code. Please double-check the code from Mark & Desiree or open your personalized invitation link.'
    })
  }

  // If the guest supplied their full name, confirm they belong to this invitation group
  if (parsed.data.fullName && parsed.data.fullName.trim().length > 0) {
    const normalizedName = normalizeFullName(parsed.data.fullName)
    const { data: groupGuests } = await supabase
      .from('guests')
      .select('id, normalized_full_name, first_name, last_name')
      .eq('group_id', invitation.group_id)

    const matched = (groupGuests || []).some((g: any) => {
      const dbNorm = g.normalized_full_name || normalizeFullName(`${g.first_name} ${g.last_name}`)
      return dbNorm === normalizedName
    })

    if (!matched) {
      throw createError({
        statusCode: 403,
        statusMessage:
          'That full name does not match the guests listed under this invitation code. Please verify both your name and code.'
      })
    }
  }

  await supabase
    .from('invitations')
    .update({
      viewed_at: new Date().toISOString(),
      view_count: (invitation.view_count || 0) + 1
    })
    .eq('id', invitation.id)

  setRsvpSessionCookie(event, invitation.id, invitation.invitation_code)
  const verificationToken = signRsvpSession(invitation.id, invitation.invitation_code, event)

  await logActivity(supabase, event, {
    actorType: 'guest',
    actorId: invitation.invitation_code,
    action: 'invitation_verified',
    entityType: 'invitation',
    entityId: invitation.id,
    metadata: { via: parsed.data.fullName ? 'name_and_code' : 'code' }
  })

  const payload = await buildVerifiedInvitationPayload(supabase, invitation.id)
  return {
    ...payload,
    verification_token: verificationToken
  }
})
