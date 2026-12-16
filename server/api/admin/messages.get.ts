import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const { data, error } = await supabase
    .from('guest_messages')
    .select(`
      id,
      author_name,
      message,
      is_public,
      is_approved,
      created_at,
      invitations (
        invitation_code,
        invitation_groups ( group_name )
      )
    `)
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load guest messages.' })
  }

  return { messages: data || [] }
})
