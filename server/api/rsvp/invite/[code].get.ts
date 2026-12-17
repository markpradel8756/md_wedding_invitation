import { enforceRateLimit } from '~/server/utils/rateLimit'
import { buildVerifiedInvitationPayload, logActivity } from '~/server/utils/rsvpHelpers'
import {
  normalizeInvitationCode,
  setRsvpSessionCookie,
  signRsvpSession
} from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

/**
 * Resolves a personalized invitation link `/invite/<code>` securely via the
 * cryptographically unguessable invitation code.
 */
export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'rsvp-invite-link', { maxRequests: 25, windowMs: 60_000 })

  const rawCode = getRouterParam(event, 'code') || ''
  const code = normalizeInvitationCode(rawCode)

  if (!code || code.length < 6 || code.length > 40) {
    throw createError({
      statusCode: 404,
      statusMessage: 'This personalized invitation link is invalid.'
    })
  }

  const supabase = requireSupabaseAdmin(event)

  const { data: invitation, error } = await supabase
    .from('invitations')
    .select('id, invitation_code, view_count')
    .eq('invitation_code', code)
    .maybeSingle()

  if (error || !invitation) {
    throw createError({
      statusCode: 404,
      statusMessage:
        'We couldn’t find an invitation for this link. Please check your invitation URL or contact Mark & Desiree.'
    })
  }

  const query = getQuery(event)
  const isAdminPreview = query.preview === '1'

  let verificationToken: string | undefined

  if (!isAdminPreview) {
    await supabase
      .from('invitations')
      .update({
        viewed_at: new Date().toISOString(),
        view_count: (invitation.view_count || 0) + 1
      })
      .eq('id', invitation.id)

    setRsvpSessionCookie(event, invitation.id, invitation.invitation_code)
    verificationToken = signRsvpSession(invitation.id, invitation.invitation_code, event)

    await logActivity(supabase, event, {
      actorType: 'guest',
      actorId: invitation.invitation_code,
      action: 'personalized_link_opened',
      entityType: 'invitation',
      entityId: invitation.id
    })
  }

  const payload = await buildVerifiedInvitationPayload(supabase, invitation.id)
  return {
    ...payload,
    ...(verificationToken ? { verification_token: verificationToken } : {})
  }
})
