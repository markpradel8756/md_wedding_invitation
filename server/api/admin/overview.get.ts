import type { AdminStats } from '~/types/wedding'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const [groupsRes, guestsRes, invitationsRes, rsvpsRes, rolesRes, messagesRes, logsRes, adminsRes] =
    await Promise.all([
      supabase.from('invitation_groups').select('id, reserved_seats'),
      supabase.from('guests').select('id'),
      supabase.from('invitations').select('id, status'),
      supabase.from('rsvp_responses').select('guest_id, attendance_status'),
      supabase
        .from('role_assignments')
        .select('id, role_status, wedding_roles!inner(is_entourage)'),
      supabase
        .from('guest_messages')
        .select('id, author_name, message, is_public, is_approved, created_at')
        .order('created_at', { ascending: false })
        .limit(8),
      supabase
        .from('activity_logs')
        .select('id, actor_type, actor_id, action, entity_type, entity_id, metadata, created_at')
        .order('created_at', { ascending: false })
        .limit(15),
      supabase
        .from('admin_profiles')
        .select('id, email, full_name, role, is_active, created_at')
        .order('created_at', { ascending: true })
    ])

  const groups = groupsRes.data || []
  const guests = guestsRes.data || []
  const invitations = invitationsRes.data || []
  const rsvps = rsvpsRes.data || []
  const roleAssignments = (rolesRes.data || []).filter((r: any) => {
    const role = Array.isArray(r.wedding_roles) ? r.wedding_roles[0] : r.wedding_roles
    return Boolean(role?.is_entourage)
  })

  const rsvpByGuest = new Map<string, string>()
  for (const r of rsvps) {
    rsvpByGuest.set(r.guest_id, r.attendance_status)
  }

  let confirmed = 0
  let declined = 0
  let pending = 0
  for (const g of guests) {
    const st = rsvpByGuest.get(g.id) || 'pending'
    if (st === 'attending') confirmed++
    else if (st === 'declined') declined++
    else pending++
  }

  const totalReservedSeats = groups.reduce((acc, grp) => acc + (grp.reserved_seats || 0), 0)
  const totalGuests = guests.length
  const respondedGuests = confirmed + declined
  const completionPct =
    totalGuests > 0 ? Math.round((respondedGuests / totalGuests) * 100) : 0

  const stats: AdminStats = {
    total_groups: groups.length,
    total_invited_guests: totalGuests,
    total_reserved_seats: totalReservedSeats,
    confirmed_attendees: confirmed,
    declined_attendees: declined,
    pending_responses: pending,
    submitted_invitations: invitations.filter((i) => i.status === 'submitted').length,
    total_invitations: invitations.length,
    rsvp_completion_percentage: completionPct,
    accepted_wedding_roles: roleAssignments.filter((r: any) => r.role_status === 'accepted').length,
    declined_wedding_roles: roleAssignments.filter((r: any) => r.role_status === 'declined').length,
    pending_wedding_roles: roleAssignments.filter((r: any) => r.role_status === 'pending').length
  }

  return {
    stats,
    recent_messages: messagesRes.data || [],
    recent_activity: logsRes.data || [],
    admins: adminsRes.data || []
  }
})
