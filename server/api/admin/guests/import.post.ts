import { requireAdminUser } from '~/server/utils/adminAuth'
import { parseCsv } from '~/server/utils/csv'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { generateInvitationCode, normalizeInvitationCode } from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

/**
 * Bulk-imports invitation groups and guests from CSV.
 * Supported headers (case-insensitive):
 *   group_name, household_label, reserved_seats, first_name, last_name,
 *   email, phone, role, custom_role_title, invitation_code, notes
 */
export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  let csvText = ''
  const contentType = getHeader(event, 'content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    const form = await readMultipartFormData(event)
    const filePart = form?.find((p) => p.name === 'file' || p.filename)
    if (!filePart?.data) {
      throw createError({ statusCode: 400, statusMessage: 'No CSV file was uploaded.' })
    }
    if (filePart.data.length > 2 * 1024 * 1024) {
      throw createError({ statusCode: 400, statusMessage: 'CSV file must be under 2 MB.' })
    }
    csvText = filePart.data.toString('utf8')
  } else {
    const body = await readBody<{ csv?: string }>(event)
    csvText = String(body?.csv || '')
  }

  const rows = parseCsv(csvText)
  if (rows.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'No valid guest rows found. Include header columns such as group_name, first_name, last_name, reserved_seats, role.'
    })
  }

  const { data: allRoles } = await supabase
    .from('wedding_roles')
    .select('id, slug, name, is_entourage')

  const roleByKey = new Map<string, { id: string; is_entourage: boolean }>()
  let regularRoleId: string | null = null
  for (const r of allRoles || []) {
    roleByKey.set(r.slug.toLowerCase(), { id: r.id, is_entourage: Boolean(r.is_entourage) })
    roleByKey.set(r.name.toLowerCase(), { id: r.id, is_entourage: Boolean(r.is_entourage) })
    if (r.slug === 'regular-guest') regularRoleId = r.id
  }

  // Group CSV rows by group_name (or fallback to individual guest full name)
  const grouped = new Map<string, Array<Record<string, string>>>()
  for (const row of rows) {
    const firstName = (row.first_name || row.firstname || '').trim()
    const lastName = (row.last_name || row.lastname || '').trim()
    if (!firstName || !lastName) continue

    const groupKey = (row.group_name || row.family || row.group || `${firstName} ${lastName}`).trim()
    const list = grouped.get(groupKey) || []
    list.push(row)
    grouped.set(groupKey, list)
  }

  let createdGroups = 0
  let createdGuests = 0
  const errors: string[] = []

  for (const [groupName, groupRows] of grouped.entries()) {
    try {
      const firstRow = groupRows[0]
      const parsedSeats = Number.parseInt(firstRow.reserved_seats || firstRow.seats || '', 10)
      const reservedSeats = Math.max(
        groupRows.length,
        Number.isFinite(parsedSeats) && parsedSeats >= 1 ? Math.min(parsedSeats, 25) : groupRows.length
      )

      let code = firstRow.invitation_code
        ? normalizeInvitationCode(firstRow.invitation_code)
        : generateInvitationCode()

      const { data: existingCode } = await supabase
        .from('invitations')
        .select('id')
        .eq('invitation_code', code)
        .maybeSingle()

      if (existingCode) {
        code = generateInvitationCode()
      }

      const { data: group, error: gErr } = await supabase
        .from('invitation_groups')
        .insert({
          group_name: groupName,
          household_label: firstRow.household_label || null,
          reserved_seats: reservedSeats,
          notes: firstRow.notes || null,
          created_by: admin.id
        })
        .select('id')
        .single()

      if (gErr || !group) {
        errors.push(`Group "${groupName}": failed to create group.`)
        continue
      }

      const { data: invitation, error: invErr } = await supabase
        .from('invitations')
        .insert({
          group_id: group.id,
          invitation_code: code,
          status: 'pending'
        })
        .select('id')
        .single()

      if (invErr || !invitation) {
        await supabase.from('invitation_groups').delete().eq('id', group.id)
        errors.push(`Group "${groupName}": failed to create invitation code.`)
        continue
      }

      createdGroups++

      for (let i = 0; i < groupRows.length; i++) {
        const r = groupRows[i]
        const firstName = (r.first_name || r.firstname || '').trim()
        const lastName = (r.last_name || r.lastname || '').trim()

        const { data: guest, error: guestErr } = await supabase
          .from('guests')
          .insert({
            group_id: group.id,
            first_name: firstName,
            last_name: lastName,
            email: r.email?.trim() || null,
            phone: r.phone?.trim() || null,
            is_primary_contact: i === 0,
            seat_label: r.seat_label?.trim() || `Seat ${i + 1}`,
            dietary_notes: r.dietary_notes?.trim() || null,
            sort_order: i
          })
          .select('id')
          .single()

        if (guestErr || !guest) {
          errors.push(`Guest "${firstName} ${lastName}" in "${groupName}": insert failed.`)
          continue
        }

        createdGuests++

        const roleInput = (r.role || r.wedding_role || '').trim().toLowerCase()
        const matchedRole = roleInput ? roleByKey.get(roleInput) : null
        const roleId = matchedRole?.id || regularRoleId
        const isEntourage = matchedRole ? matchedRole.is_entourage : false

        if (roleId) {
          await supabase.from('role_assignments').insert({
            guest_id: guest.id,
            role_id: roleId,
            custom_role_title: r.custom_role_title?.trim() || null,
            role_status: 'pending'
          })
        }

        await supabase.from('rsvp_responses').insert({
          invitation_id: invitation.id,
          guest_id: guest.id,
          attendance_status: 'pending',
          role_response: isEntourage ? 'pending' : 'not_applicable'
        })
      }
    } catch (err: any) {
      errors.push(`Group "${groupName}": ${err?.message || 'Unexpected error'}`)
    }
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'guests_csv_imported',
    entityType: 'invitation_group',
    metadata: { createdGroups, createdGuests, errorCount: errors.length }
  })

  return {
    ok: true,
    created_groups: createdGroups,
    created_guests: createdGuests,
    errors
  }
})
