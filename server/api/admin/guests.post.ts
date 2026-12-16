import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { generateInvitationCode, normalizeInvitationCode } from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const guestInputSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(80),
  lastName: z.string().trim().min(1, 'Last name is required.').max(80),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  isPrimaryContact: z.boolean().optional().default(false),
  seatLabel: z.string().trim().max(60).optional().nullable(),
  dietaryNotes: z.string().trim().max(300).optional().nullable(),
  roleId: z.string().uuid().optional().nullable(),
  customRoleTitle: z.string().trim().max(80).optional().nullable(),
  customRoleMessage: z.string().trim().max(1500).optional().nullable()
})

const createGroupSchema = z.object({
  groupName: z.string().trim().min(1, 'Group / family name is required.').max(140),
  householdLabel: z.string().trim().max(120).optional().nullable(),
  reservedSeats: z.number().int().min(1).max(25),
  notes: z.string().trim().max(1000).optional().nullable(),
  customInvitationCode: z.string().trim().min(8).max(32).optional().or(z.literal('')).nullable(),
  personalMessageOverride: z.string().trim().max(3000).optional().nullable(),
  guests: z.array(guestInputSchema).min(1, 'Add at least one invited guest.').max(25)
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const body = await readBody(event)
  const parsed = createGroupSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid guest group data.'
    })
  }

  const data = parsed.data
  const reservedSeats = Math.max(data.reservedSeats, data.guests.length)

  // Generate or validate unique unguessable invitation code
  let invitationCode = data.customInvitationCode
    ? normalizeInvitationCode(data.customInvitationCode)
    : generateInvitationCode()

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: exists } = await supabase
      .from('invitations')
      .select('id')
      .eq('invitation_code', invitationCode)
      .maybeSingle()
    if (!exists) break
    if (data.customInvitationCode) {
      throw createError({ statusCode: 409, statusMessage: 'That invitation code is already in use.' })
    }
    invitationCode = generateInvitationCode()
  }

  const { data: group, error: groupErr } = await supabase
    .from('invitation_groups')
    .insert({
      group_name: data.groupName,
      household_label: data.householdLabel || null,
      reserved_seats: reservedSeats,
      notes: data.notes || null,
      created_by: admin.id
    })
    .select('id, group_name, reserved_seats')
    .single()

  if (groupErr || !group) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to create invitation group.' })
  }

  const { data: invitation, error: invErr } = await supabase
    .from('invitations')
    .insert({
      group_id: group.id,
      invitation_code: invitationCode,
      status: 'pending',
      personal_message_override: data.personalMessageOverride || null
    })
    .select('id, invitation_code, status')
    .single()

  if (invErr || !invitation) {
    await supabase.from('invitation_groups').delete().eq('id', group.id)
    throw createError({ statusCode: 500, statusMessage: 'Failed to generate invitation record.' })
  }

  // Resolve default Regular Guest role if none specified
  const { data: regularRole } = await supabase
    .from('wedding_roles')
    .select('id')
    .eq('slug', 'regular-guest')
    .maybeSingle()

  const { data: allRoles } = await supabase.from('wedding_roles').select('id, is_entourage')
  const roleEntourageMap = new Map<string, boolean>(
    (allRoles || []).map((r: any) => [r.id, Boolean(r.is_entourage)])
  )

  for (let idx = 0; idx < data.guests.length; idx++) {
    const g = data.guests[idx]
    const { data: createdGuest, error: guestErr } = await supabase
      .from('guests')
      .insert({
        group_id: group.id,
        first_name: g.firstName,
        last_name: g.lastName,
        email: g.email || null,
        phone: g.phone || null,
        is_primary_contact: idx === 0 ? true : Boolean(g.isPrimaryContact),
        seat_label: g.seatLabel || `Seat ${idx + 1}`,
        dietary_notes: g.dietaryNotes || null,
        sort_order: idx
      })
      .select('id')
      .single()

    if (guestErr || !createdGuest) {
      await supabase.from('invitation_groups').delete().eq('id', group.id)
      throw createError({ statusCode: 500, statusMessage: 'Failed to save guest record.' })
    }

    const effectiveRoleId = g.roleId || regularRole?.id || null
    const isEntourage = effectiveRoleId ? Boolean(roleEntourageMap.get(effectiveRoleId)) : false

    if (effectiveRoleId) {
      await supabase.from('role_assignments').insert({
        guest_id: createdGuest.id,
        role_id: effectiveRoleId,
        custom_role_title: g.customRoleTitle || null,
        custom_message: g.customRoleMessage || null,
        role_status: 'pending'
      })
    }

    await supabase.from('rsvp_responses').insert({
      invitation_id: invitation.id,
      guest_id: createdGuest.id,
      attendance_status: 'pending',
      role_response: isEntourage ? 'pending' : 'not_applicable'
    })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'invitation_group_created',
    entityType: 'invitation_group',
    entityId: group.id,
    metadata: {
      groupName: group.group_name,
      guestCount: data.guests.length,
      invitationCode: invitation.invitation_code
    }
  })

  return {
    ok: true,
    group_id: group.id,
    invitation_id: invitation.id,
    invitation_code: invitation.invitation_code
  }
})
