import type { SupabaseClient } from '@supabase/supabase-js'
import type { H3Event } from 'h3'
import type {
  AttendanceStatus,
  RoleResponseStatus,
  VerifiedGuestItem,
  VerifiedInvitationPayload,
  WeddingSettings
} from '~/types/wedding'
import { DEFAULT_PERSONAL_MESSAGE, DEFAULT_WEDDING_SETTINGS } from './defaults'
import { getClientIp, hashIp } from './security'

export async function fetchWeddingSettings(supabase: SupabaseClient): Promise<WeddingSettings> {
  const { data, error } = await supabase
    .from('wedding_settings')
    .select('*, background_music:media_assets!wedding_settings_background_music_asset_id_fkey(public_url)')
    .eq('singleton_key', 'primary')
    .maybeSingle()

  if (error || !data) {
    return { ...DEFAULT_WEDDING_SETTINGS }
  }

  const bgMusic = Array.isArray(data.background_music)
    ? data.background_music[0]
    : data.background_music

  return {
    ...DEFAULT_WEDDING_SETTINGS,
    ...data,
    background_music_url: bgMusic?.public_url || null,
    dress_code: {
      ...DEFAULT_WEDDING_SETTINGS.dress_code,
      ...(data.dress_code || {})
    },
    monetary_gift: {
      ...DEFAULT_WEDDING_SETTINGS.monetary_gift,
      ...(data.monetary_gift || {})
    },
    section_visibility: {
      ...DEFAULT_WEDDING_SETTINGS.section_visibility,
      ...(data.section_visibility || {})
    },
    love_story: Array.isArray(data.love_story) ? data.love_story : DEFAULT_WEDDING_SETTINGS.love_story,
    faqs: Array.isArray(data.faqs) ? data.faqs : DEFAULT_WEDDING_SETTINGS.faqs,
    entourage_list: Array.isArray(data.entourage_list) ? data.entourage_list : []
  }
}

export function isRsvpDeadlinePassed(deadlineIso: string | null | undefined): boolean {
  if (!deadlineIso) return false
  const parsed = Date.parse(deadlineIso)
  if (Number.isNaN(parsed)) return false
  return Date.now() > parsed
}

export async function buildVerifiedInvitationPayload(
  supabase: SupabaseClient,
  invitationId: string
): Promise<VerifiedInvitationPayload> {
  const settings = await fetchWeddingSettings(supabase)

  const { data: invitation, error: invError } = await supabase
    .from('invitations')
    .select(`
      id,
      group_id,
      invitation_code,
      status,
      personal_message_override,
      rsvp_submitted_at,
      invitation_groups!inner (
        id,
        group_name,
        household_label,
        reserved_seats
      )
    `)
    .eq('id', invitationId)
    .single()

  if (invError || !invitation) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Invitation not found'
    })
  }

  const groupRaw = Array.isArray(invitation.invitation_groups)
    ? invitation.invitation_groups[0]
    : invitation.invitation_groups

  const { data: guestsData, error: guestsError } = await supabase
    .from('guests')
    .select(`
      id,
      first_name,
      last_name,
      full_name,
      is_primary_contact,
      seat_label,
      sort_order,
      role_assignments (
        id,
        role_id,
        custom_role_title,
        custom_message,
        role_status,
        wedding_roles (
          id,
          slug,
          name,
          is_entourage,
          show_personal_message,
          invitation_heading,
          invitation_message,
          role_question
        )
      ),
      rsvp_responses (
        id,
        invitation_id,
        attendance_status,
        role_response,
        submitted_at
      )
    `)
    .eq('group_id', groupRaw.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (guestsError) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to load invited guests'
    })
  }

  const { data: msgData } = await supabase
    .from('guest_messages')
    .select('author_name, message, is_public')
    .eq('invitation_id', invitation.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  let hasEntouragePersonalMessage = false

  const guests: VerifiedGuestItem[] = (guestsData || []).map((g: any) => {
    const rawAssign = Array.isArray(g.role_assignments)
      ? g.role_assignments[0]
      : g.role_assignments
    const roleMeta = rawAssign
      ? Array.isArray(rawAssign.wedding_roles)
        ? rawAssign.wedding_roles[0]
        : rawAssign.wedding_roles
      : null

    const rawResp = Array.isArray(g.rsvp_responses)
      ? g.rsvp_responses.find((r: any) => r.invitation_id === invitation.id) || g.rsvp_responses[0]
      : g.rsvp_responses

    let roleAssignment: VerifiedGuestItem['role_assignment'] = null
    if (rawAssign && roleMeta) {
      if (roleMeta.show_personal_message || roleMeta.is_entourage) {
        hasEntouragePersonalMessage = true
      }
      const isUsherRole = roleMeta.slug === 'usher' || roleMeta.slug === 'usherette'
      const resolvedMessage =
        rawAssign.custom_message ||
        (isUsherRole && settings.entourage_usher_message
          ? settings.entourage_usher_message
          : roleMeta.invitation_message)
      const resolvedQuestion = isUsherRole && settings.entourage_usher_question
        ? settings.entourage_usher_question
        : roleMeta.role_question

      roleAssignment = {
        id: rawAssign.id,
        role_id: rawAssign.role_id,
        role_slug: roleMeta.slug,
        role_name: roleMeta.name,
        display_role_title: rawAssign.custom_role_title?.trim() || roleMeta.name,
        is_entourage: Boolean(roleMeta.is_entourage),
        show_personal_message: Boolean(roleMeta.show_personal_message),
        invitation_heading: roleMeta.invitation_heading || 'A Special Role For You',
        invitation_message: resolvedMessage || '',
        role_question: resolvedQuestion || null,
        role_status: rawAssign.role_status || 'pending'
      }
    }

    const attendanceStatus: AttendanceStatus = rawResp?.attendance_status || 'pending'
    const roleResponse: RoleResponseStatus = roleAssignment?.is_entourage
      ? rawResp?.role_response && rawResp.role_response !== 'not_applicable'
        ? rawResp.role_response
        : roleAssignment.role_status
      : 'not_applicable'

    return {
      id: g.id,
      first_name: g.first_name,
      last_name: g.last_name,
      full_name: g.full_name || `${g.first_name} ${g.last_name}`.trim(),
      is_primary_contact: Boolean(g.is_primary_contact),
      seat_label: g.seat_label || null,
      role_assignment: roleAssignment,
      rsvp_response: {
        attendance_status: attendanceStatus,
        role_response: roleResponse,
        submitted_at: rawResp?.submitted_at || null
      }
    }
  })

  const showPersonalMessage = Boolean(invitation.personal_message_override?.trim())

  const personalMessage = showPersonalMessage
    ? invitation.personal_message_override!.trim()
    : null

  return {
    invitation_id: invitation.id,
    invitation_code: invitation.invitation_code,
    status: invitation.status,
    already_submitted: invitation.status === 'submitted',
    rsvp_submitted_at: invitation.rsvp_submitted_at,
    rsvp_deadline_passed:
      invitation.status !== 'reopened' && isRsvpDeadlinePassed(settings.rsvp_deadline),
    rsvp_deadline: settings.rsvp_deadline,
    group: {
      id: groupRaw.id,
      group_name: groupRaw.group_name,
      household_label: groupRaw.household_label || null,
      reserved_seats: groupRaw.reserved_seats
    },
    personal_message: personalMessage,
    show_personal_message: showPersonalMessage,
    guests,
    existing_message: msgData
      ? {
          author_name: msgData.author_name,
          message: msgData.message,
          is_public: Boolean(msgData.is_public)
        }
      : null
  }
}

export async function logActivity(
  supabase: SupabaseClient,
  event: H3Event | undefined,
  params: {
    actorType: 'admin' | 'guest' | 'system'
    actorId?: string | null
    action: string
    entityType: string
    entityId?: string | null
    metadata?: Record<string, unknown>
  }
) {
  try {
    const ip = event ? getClientIp(event) : 'system'
    await supabase.from('activity_logs').insert({
      actor_type: params.actorType,
      actor_id: params.actorId || null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId || null,
      metadata: params.metadata || {},
      ip_hash: hashIp(ip)
    })
  } catch {
    // Non-blocking audit log write
  }
}
