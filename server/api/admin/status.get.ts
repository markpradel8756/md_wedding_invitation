import { getOptionalAdminUser } from '~/server/utils/adminAuth'
import { getSupabaseAdmin, isSupabaseConfigured } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const configured = isSupabaseConfigured(event)
  if (!configured) {
    return {
      configured: false,
      hasAdmin: false,
      authenticated: false,
      admin: null
    }
  }

  const supabase = getSupabaseAdmin(event)!
  const { count } = await supabase
    .from('admin_profiles')
    .select('id', { count: 'exact', head: true })

  const admin = await getOptionalAdminUser(event)

  return {
    configured: true,
    hasAdmin: (count || 0) > 0,
    authenticated: Boolean(admin),
    admin
  }
})
