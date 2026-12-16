import type { AdminInvitationGroup } from '~/types/wedding'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const query = getQuery(event)
  const search = String(query.search || '').trim().toLowerCase()
  const statusFilter = String(query.status || 'all')
  const roleFilter = String(query.role || 'all')
  const sort = String(query.sort || 'created_desc')

  const { data, error } = await supabase
    .from('invitation_groups')
    .select(`
      id,
      group_name,
      household_label,
      reserved_seats,
      notes,
      created_at,
      invitations (
        id,
        invitation_code,
        status,
        personal_message_override,
        rsvp_submitted_at,
        reopened_at,
        viewed_at,
        view_count,
        guest_messages (
          id,
          author_name,
          message,
          is_public,
          is_approved,
          created_at
        )
      ),
      guests (
        id,
        group_id,
        first_name,
        last_name,
        full_name,
        email,
        phone,
        is_primary_contact,
        seat_label,
        dietary_notes,
        sort_order,
        role_assignments (
          id,
          role_id,
          custom_role_title,
          custom_message,
          role_status,
          wedding_roles (
            id,
            name,
            slug,
            is_entourage
          )
        ),
        rsvp_responses (
          attendance_status,
          role_response,
          submitted_at
        )
      )
    `)
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load guest list.' })
  }

  let groups: AdminInvitationGroup[] = (data || []).map((grp: any) => {
    const inv = Array.isArray(grp.invitations) ? grp.invitations[0] : grp.invitations
    const rawGuests = Array.isArray(grp.guests) ? grp.guests : []

    const mappedGuests = rawGuests
      .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((g: any) => {
        const assign = Array.isArray(g.role_assignments)
          ? g.role_assignments[0]
          : g.role_assignments
        const role = assign
          ? Array.isArray(assign.wedding_roles)
            ? assign.wedding_roles[0]
            : assign.wedding_roles
          : null
        const resp = Array.isArray(g.rsvp_responses) ? g.rsvp_responses[0] : g.rsvp_responses

        return {
          id: g.id,
          group_id: g.group_id,
          first_name: g.first_name,
          last_name: g.last_name,
          full_name: g.full_name || `${g.first_name} ${g.last_name}`.trim(),
          email: g.email || null,
          phone: g.phone || null,
          is_primary_contact: Boolean(g.is_primary_contact),
          seat_label: g.seat_label || null,
          dietary_notes: g.dietary_notes || null,
          sort_order: g.sort_order ?? 0,
          role_assignment:
            assign && role
              ? {
                  id: assign.id,
                  role_id: assign.role_id,
                  role_name: role.name,
                  role_slug: role.slug,
                  is_entourage: Boolean(role.is_entourage),
                  custom_role_title: assign.custom_role_title || null,
                  custom_message: assign.custom_message || null,
                  role_status: assign.role_status || 'pending'
                }
              : null,
          rsvp_response: resp
            ? {
                attendance_status: resp.attendance_status,
                role_response: resp.role_response,
                submitted_at: resp.submitted_at
              }
            : null
        }
      })

    return {
      id: grp.id,
      group_name: grp.group_name,
      household_label: grp.household_label || null,
      reserved_seats: grp.reserved_seats,
      notes: grp.notes || null,
      created_at: grp.created_at,
      invitation: inv
        ? {
            id: inv.id,
            invitation_code: inv.invitation_code,
            status: inv.status,
            personal_message_override: inv.personal_message_override || null,
            rsvp_submitted_at: inv.rsvp_submitted_at || null,
            reopened_at: inv.reopened_at || null,
            viewed_at: inv.viewed_at || null,
            view_count: inv.view_count || 0
          }
        : {
            id: '',
            invitation_code: '',
            status: 'pending',
            personal_message_override: null,
            rsvp_submitted_at: null,
            reopened_at: null,
            viewed_at: null,
            view_count: 0
          },
      guests: mappedGuests,
      messages: Array.isArray(inv?.guest_messages) ? inv.guest_messages : []
    }
  })

  if (search) {
    groups = groups.filter((grp) => {
      if (grp.group_name.toLowerCase().includes(search)) return true
      if (grp.invitation.invitation_code.toLowerCase().includes(search)) return true
      return grp.guests.some(
        (g) =>
          g.full_name.toLowerCase().includes(search) ||
          (g.email && g.email.toLowerCase().includes(search)) ||
          (g.role_assignment && g.role_assignment.role_name.toLowerCase().includes(search))
      )
    })
  }

  if (statusFilter !== 'all') {
    groups = groups.filter((grp) => grp.invitation.status === statusFilter)
  }

  if (roleFilter !== 'all') {
    groups = groups.filter((grp) =>
      grp.guests.some((g) => {
        if (roleFilter === 'entourage') return Boolean(g.role_assignment?.is_entourage)
        return g.role_assignment?.role_slug === roleFilter
      })
    )
  }

  if (sort === 'name_asc') {
    groups.sort((a, b) => a.group_name.localeCompare(b.group_name))
  } else if (sort === 'name_desc') {
    groups.sort((a, b) => b.group_name.localeCompare(a.group_name))
  } else if (sort === 'seats_desc') {
    groups.sort((a, b) => b.reserved_seats - a.reserved_seats)
  } else if (sort === 'created_asc') {
    groups.sort((a, b) => a.created_at.localeCompare(b.created_at))
  }

  return { groups }
})
