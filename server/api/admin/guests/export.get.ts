import { requireAdminUser } from '~/server/utils/adminAuth'
import { toCsv } from '~/server/utils/csv'
import { requireSupabaseAdmin } from '~/server/utils/supabase'
import { buildXlsxWorkbook } from '~/server/utils/xlsx'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const query = getQuery(event)
  const format = String(query.format || 'csv').toLowerCase()

  const { data, error } = await supabase
    .from('invitation_groups')
    .select(`
      group_name,
      household_label,
      reserved_seats,
      notes,
      invitations (
        invitation_code,
        status,
        rsvp_submitted_at,
        guest_messages ( message )
      ),
      guests (
        first_name,
        last_name,
        full_name,
        email,
        phone,
        seat_label,
        dietary_notes,
        role_assignments (
          custom_role_title,
          role_status,
          wedding_roles ( name, is_entourage )
        ),
        rsvp_responses (
          attendance_status,
          role_response,
          submitted_at
        )
      )
    `)
    .order('group_name', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to export guest records.' })
  }

  const headers = [
    'Invitation Group',
    'Household Label',
    'Invitation Code',
    'Invitation Status',
    'Reserved Seats',
    'Guest Full Name',
    'Email',
    'Phone',
    'Wedding Role',
    'Attendance Status',
    'Role Decision',
    'Submitted At',
    'Dietary / Notes',
    'Guest Message'
  ]

  const rows: Array<Array<string | number>> = []

  for (const grp of (data || []) as any[]) {
    const inv = Array.isArray(grp.invitations) ? grp.invitations[0] : grp.invitations
    const msgs = Array.isArray(inv?.guest_messages) ? inv.guest_messages : []
    const latestMsg = msgs[0]?.message || ''

    for (const g of grp.guests || []) {
      const assign = Array.isArray(g.role_assignments)
        ? g.role_assignments[0]
        : g.role_assignments
      const role = assign
        ? Array.isArray(assign.wedding_roles)
          ? assign.wedding_roles[0]
          : assign.wedding_roles
        : null
      const resp = Array.isArray(g.rsvp_responses) ? g.rsvp_responses[0] : g.rsvp_responses

      const roleName = assign?.custom_role_title?.trim() || role?.name || 'Regular Guest'

      rows.push([
        grp.group_name,
        grp.household_label || '',
        inv?.invitation_code || '',
        inv?.status || 'pending',
        grp.reserved_seats || 1,
        g.full_name || `${g.first_name} ${g.last_name}`.trim(),
        g.email || '',
        g.phone || '',
        roleName,
        resp?.attendance_status || 'pending',
        role?.is_entourage ? resp?.role_response || assign?.role_status || 'pending' : 'N/A',
        resp?.submitted_at || inv?.rsvp_submitted_at || '',
        g.dietary_notes || grp.notes || '',
        latestMsg
      ])
    }
  }

  const stamp = new Date().toISOString().slice(0, 10)

  if (format === 'xlsx' || format === 'excel') {
    const buffer = buildXlsxWorkbook('Wedding RSVPs', headers, rows)

    setResponseHeader(
      event,
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    setResponseHeader(
      event,
      'Content-Disposition',
      `attachment; filename="mark-desiree-wedding-rsvp-${stamp}.xlsx"`
    )
    return buffer
  }

  const csv = toCsv(headers, rows)
  setResponseHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
  setResponseHeader(
    event,
    'Content-Disposition',
    `attachment; filename="mark-desiree-wedding-rsvp-${stamp}.csv"`
  )
  return csv
})
