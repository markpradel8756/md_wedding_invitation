import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const guestUpdateSchema = z.object({
  id: z.string().uuid().optional(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  isPrimaryContact: z.boolean().optional().default(false),
  seatLabel: z.string().trim().max(60).optional().nullable(),
  dietaryNotes: z.string().trim().max(300).optional().nullable(),
  roleId: z.string().uuid().optional().nullable(),
  customRoleTitle: z.string().trim().max(80).optional().nullable(),
  customRoleMessage: z.string().trim().max(1500).optional().nullable()
})

const updateGroupSchema = z.object({
  groupName: z.string().trim().min(1).max(140),
  householdLabel: z.string().trim().max(120).optional().nullable(),
  reservedSeats: z.number().int().min(1).max(25),
  notes: z.string().trim().max(1000).optional().nullable(),
  personalMessageOverride: z.string().trim().max(3000).optional().nullable(),
  guests: z.array(guestUpdateSchema).min(1).max(25)
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const groupId = getRouterParam(event, 'groupId')
  if (!groupId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing group ID.' })
  }

  const body = await readBody(event)
  const parsed = updateGroupSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid guest group update.'
    })
  }

  const data = parsed.data
  const reservedSeats = Math.max(data.reservedSeats, data.guests.length)

  const { data: invitation } = await supabase
    .from('invitations')
    .select('id')
    .eq('group_id', groupId)
    .maybeSingle()

  if (!invitation) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation group not found.' })
  }

  await supabase
    .from('invitation_groups')
    .update({
      group_name: data.groupName,
      household_label: data.householdLabel || null,
      reserved_seats: reservedSeats,
      notes: data.notes || null
    })
    .eq('id', groupId)

  await supabase
    .from('invitations')
    .update({
      personal_message_override: data.personalMessageOverride || null
    })
    .eq('id', invitation.id)

  const { data: existingGuests } = await supabase
    .from('guests')
    .select('id')
    .eq('group_id', groupId)

  const existingIds = new Set((existingGuests || []).map((g: any) => g.id))
  const keepIds = new Set(data.guests.map((g) => g.id).filter(Boolean) as string[])

  // Remove guests deleted from this group
  const toDelete = Array.from(existingIds).filter((id) => !keepIds.has(id))
  if (toDelete.length > 0) {
    await supabase.from('guests').delete().in('id', toDelete)
  }

  const { data: allRoles } = await supabase.from('wedding_roles').select('id, slug, is_entourage')
  const regularRole = (allRoles || []).find((r: any) => r.slug === 'regular-guest')
  const roleEntourageMap = new Map<string, boolean>(
    (allRoles || []).map((r: any) => [r.id, Boolean(r.is_entourage)])
  )

  for (let idx = 0; idx < data.guests.length; idx++) {
    const g = data.guests[idx]
    let guestId = g.id

    if (guestId && existingIds.has(guestId)) {
      await supabase
        .from('guests')
        .update({
          first_name: g.firstName,
          last_name: g.lastName,
          email: g.email || null,
          phone: g.phone || null,
          is_primary_contact: idx === 0 ? true : Boolean(g.isPrimaryContact),
          seat_label: g.seatLabel || `Seat ${idx + 1}`,
          dietary_notes: g.dietaryNotes || null,
          sort_order: idx
        })
        .eq('id', guestId)
    } else {
      const { data: inserted } = await supabase
        .from('guests')
        .insert({
          group_id: groupId,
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
      guestId = inserted?.id
    }

    if (!guestId) continue

    const effectiveRoleId = g.roleId || regularRole?.id || null
    const isEntourage = effectiveRoleId ? Boolean(roleEntourageMap.get(effectiveRoleId)) : false

    if (effectiveRoleId) {
      await supabase
        .from('role_assignments')
        .upsert(
          {
            guest_id: guestId,
            role_id: effectiveRoleId,
            custom_role_title: g.customRoleTitle || null,
            custom_message: g.customRoleMessage || null
          },
          { onConflict: 'guest_id' }
        )
    }

    // Ensure an rsvp_responses row exists for newly added guests
    const { data: existingResp } = await supabase
      .from('rsvp_responses')
      .select('id, role_response')
      .eq('invitation_id', invitation.id)
      .eq('guest_id', guestId)
      .maybeSingle()

    if (!existingResp) {
      await supabase.from('rsvp_responses').insert({
        invitation_id: invitation.id,
        guest_id: guestId,
        attendance_status: 'pending',
        role_response: isEntourage ? 'pending' : 'not_applicable'
      })
    } else if (!isEntourage && existingResp.role_response !== 'not_applicable') {
      await supabase
        .from('rsvp_responses')
        .update({ role_response: 'not_applicable' })
        .eq('id', existingResp.id)
    } else if (isEntourage && existingResp.role_response === 'not_applicable') {
      await supabase
        .from('rsvp_responses')
        .update({ role_response: 'pending' })
        .eq('id', existingResp.id)
    }
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'invitation_group_updated',
    entityType: 'invitation_group',
    entityId: groupId,
    metadata: { groupName: data.groupName, guestCount: data.guests.length }
  })

  return { ok: true }
})
