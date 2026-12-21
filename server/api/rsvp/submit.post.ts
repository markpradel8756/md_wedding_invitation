import { z } from 'zod'
import { enforceRateLimit } from '~/server/utils/rateLimit'
import {
  buildVerifiedInvitationPayload,
  fetchWeddingSettings,
  isRsvpDeadlinePassed,
  logActivity
} from '~/server/utils/rsvpHelpers'
import { normalizeInvitationCode, verifyRsvpSession } from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const guestDecisionSchema = z.object({
  guestId: z.string().uuid('Invalid guest reference.'),
  attendanceStatus: z.enum(['attending', 'declined']),
  roleResponse: z.enum(['not_applicable', 'accepted', 'declined']).optional()
})

const submitSchema = z.object({
  invitationCode: z.string().trim().min(6).max(40),
  verificationToken: z.string().trim().min(10).max(512).optional().nullable(),
  responses: z.array(guestDecisionSchema).min(1, 'At least one guest response is required.').max(25),
  personalMessage: z.string().trim().max(2000).optional().nullable(),
  messageAuthorName: z.string().trim().max(120).optional().nullable(),
  messageIsPublic: z.boolean().optional().default(true)
})

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'rsvp-submit', { maxRequests: 10, windowMs: 60_000 })

  const supabase = requireSupabaseAdmin(event)
  const body = await readBody(event)
  const parsed = submitSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Please review your RSVP selections.'
    })
  }

  const normalizedCode = normalizeInvitationCode(parsed.data.invitationCode)

  // Verify signed RSVP session from the current tab's verificationToken OR HttpOnly cookie
  // Matching against normalizedCode ensures opening another invitation in a second tab never breaks this tab
  const sessionCookie = getCookie(event, 'md_rsvp_session')
  const tokenSession = verifyRsvpSession(parsed.data.verificationToken || undefined, event)
  const cookieSession = verifyRsvpSession(sessionCookie, event)
  const session =
    (tokenSession && tokenSession.invitationCode === normalizedCode ? tokenSession : null) ||
    (cookieSession && cookieSession.invitationCode === normalizedCode ? cookieSession : null)
  if (!session) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Your invitation verification session has expired. Please verify your invitation again.'
    })
  }

  const { data: invitation, error: invError } = await supabase
    .from('invitations')
    .select('id, group_id, invitation_code, status')
    .eq('id', session.invitationId)
    .eq('invitation_code', normalizedCode)
    .maybeSingle()

  if (invError || !invitation) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Invitation not found.'
    })
  }

  // Prevent duplicate RSVP submissions unless explicitly reopened by an administrator
  if (invitation.status === 'submitted') {
    const existingPayload = await buildVerifiedInvitationPayload(supabase, invitation.id)
    throw createError({
      statusCode: 409,
      statusMessage: 'RSVP Already Submitted',
      data: {
        code: 'RSVP_ALREADY_SUBMITTED',
        invitation: existingPayload,
        message:
          'This invitation’s RSVP has already been submitted. If you need to make changes, please contact Mark & Desiree so they can reopen your RSVP.'
      }
    })
  }

  // Enforce RSVP enabled & RSVP deadline (except when explicitly reopened by an admin)
  const settings = await fetchWeddingSettings(supabase)
  if (!settings.rsvp_enabled && invitation.status !== 'reopened') {
    throw createError({
      statusCode: 403,
      statusMessage: 'RSVP submissions are currently closed.'
    })
  }
  if (invitation.status !== 'reopened' && isRsvpDeadlinePassed(settings.rsvp_deadline)) {
    throw createError({
      statusCode: 403,
      statusMessage:
        'The RSVP deadline has passed. Please reach out to Mark & Desiree directly for assistance.'
    })
  }

  // Load authoritative guest list strictly belonging to this group (prevents adding unauthorized attendees!)
  const { data: groupGuests, error: gError } = await supabase
    .from('guests')
    .select(`
      id,
      full_name,
      role_assignments (
        id,
        wedding_roles ( is_entourage )
      )
    `)
    .eq('group_id', invitation.group_id)

  if (gError || !groupGuests || groupGuests.length === 0) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to load authorized guests for this invitation.'
    })
  }

  const authorizedGuestMap = new Map<string, { fullName: string; roleAssignmentId: string | null; isEntourage: boolean }>()
  for (const g of groupGuests as any[]) {
    const assign = Array.isArray(g.role_assignments) ? g.role_assignments[0] : g.role_assignments
    const role = assign ? (Array.isArray(assign.wedding_roles) ? assign.wedding_roles[0] : assign.wedding_roles) : null
    authorizedGuestMap.set(g.id, {
      fullName: g.full_name,
      roleAssignmentId: assign?.id || null,
      isEntourage: Boolean(role?.is_entourage)
    })
  }

  // Reject any unauthorized or duplicate guest IDs
  const seenIds = new Set<string>()
  for (const r of parsed.data.responses) {
    if (!authorizedGuestMap.has(r.guestId)) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Unauthorized attendee detected. Only invited guests listed under your reserved seats may respond.'
      })
    }
    if (seenIds.has(r.guestId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Duplicate guest response detected.'
      })
    }
    seenIds.add(r.guestId)
  }

  if (seenIds.size !== authorizedGuestMap.size) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Please confirm or decline attendance for every guest listed on your invitation.'
    })
  }

  const nowIso = new Date().toISOString()

  // Atomically lock invitation status first (optimistic lock guarding against double-click race)
  const { data: lockedInv, error: lockErr } = await supabase
    .from('invitations')
    .update({
      status: 'submitted',
      rsvp_submitted_at: nowIso
    })
    .eq('id', invitation.id)
    .in('status', ['pending', 'reopened'])
    .select('id')
    .maybeSingle()

  if (lockErr || !lockedInv) {
    const existingPayload = await buildVerifiedInvitationPayload(supabase, invitation.id)
    throw createError({
      statusCode: 409,
      statusMessage: 'RSVP Already Submitted',
      data: {
        code: 'RSVP_ALREADY_SUBMITTED',
        invitation: existingPayload
      }
    })
  }

  // Persist individual attendance responses (and optional role decision only if explicitly provided)
  const rsvpRows = parsed.data.responses.map((r) => {
    const meta = authorizedGuestMap.get(r.guestId)!
    const resolvedRoleResponse =
      meta.isEntourage && (r.roleResponse === 'accepted' || r.roleResponse === 'declined')
        ? r.roleResponse
        : 'not_applicable'

    return {
      invitation_id: invitation.id,
      guest_id: r.guestId,
      attendance_status: r.attendanceStatus,
      role_response: resolvedRoleResponse,
      submitted_at: nowIso
    }
  })

  const { error: upsertErr } = await supabase
    .from('rsvp_responses')
    .upsert(rsvpRows, { onConflict: 'invitation_id,guest_id' })

  if (upsertErr) {
    // Roll back invitation lock if persistence fails
    await supabase
      .from('invitations')
      .update({ status: invitation.status })
      .eq('id', invitation.id)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to save your RSVP responses. Please try again.'
    })
  }

  // Sync role status only when an explicit roleResponse was submitted
  for (const r of parsed.data.responses) {
    const meta = authorizedGuestMap.get(r.guestId)!
    if (
      meta.isEntourage &&
      meta.roleAssignmentId &&
      (r.roleResponse === 'accepted' || r.roleResponse === 'declined')
    ) {
      await supabase
        .from('role_assignments')
        .update({
          role_status: r.roleResponse,
          responded_at: nowIso
        })
        .eq('id', meta.roleAssignmentId)
    }
  }

  // Save optional guest message
  const trimmedMsg = parsed.data.personalMessage?.trim()
  if (trimmedMsg) {
    const firstGuest = Array.from(authorizedGuestMap.values())[0]
    const authorName = parsed.data.messageAuthorName?.trim() || firstGuest?.fullName || 'Wedding Guest'
    const firstGuestId = parsed.data.responses[0]?.guestId || null
    await supabase.from('guest_messages').insert({
      invitation_id: invitation.id,
      guest_id: firstGuestId,
      author_name: authorName,
      message: trimmedMsg,
      is_public: parsed.data.messageIsPublic ?? true,
      is_approved: true
    })
  }

  await logActivity(supabase, event, {
    actorType: 'guest',
    actorId: invitation.invitation_code,
    action: 'rsvp_submitted',
    entityType: 'invitation',
    entityId: invitation.id,
    metadata: {
      attendingCount: rsvpRows.filter((r) => r.attendance_status === 'attending').length,
      declinedCount: rsvpRows.filter((r) => r.attendance_status === 'declined').length,
      hasMessage: Boolean(trimmedMsg)
    }
  })

  return await buildVerifiedInvitationPayload(supabase, invitation.id)
})
