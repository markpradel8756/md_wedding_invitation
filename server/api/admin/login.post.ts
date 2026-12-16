import { z } from 'zod'
import { setAdminAuthCookies } from '~/server/utils/adminAuth'
import { enforceRateLimit } from '~/server/utils/rateLimit'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { getSupabaseAnon, requireSupabaseAdmin } from '~/server/utils/supabase'

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.')
})

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'admin-login', { maxRequests: 10, windowMs: 15 * 60_000 })

  const adminClient = requireSupabaseAdmin(event)
  const anonClient = getSupabaseAnon(event)!
  const body = await readBody(event)
  const parsed = loginSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid credentials.'
    })
  }

  const { data, error } = await anonClient.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password
  })

  if (error || !data.session || !data.user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid email or password.'
    })
  }

  const { data: profile, error: profErr } = await adminClient
    .from('admin_profiles')
    .select('id, email, full_name, role, is_active')
    .eq('id', data.user.id)
    .eq('is_active', true)
    .maybeSingle()

  if (profErr || !profile) {
    throw createError({
      statusCode: 403,
      statusMessage: 'This account does not have active administrator permissions.'
    })
  }

  setAdminAuthCookies(event, data.session.access_token, data.session.refresh_token)

  await logActivity(adminClient, event, {
    actorType: 'admin',
    actorId: profile.id,
    action: 'admin_login',
    entityType: 'admin_profile',
    entityId: profile.id
  })

  return {
    ok: true,
    admin: profile
  }
})
