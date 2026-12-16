import crypto from 'node:crypto'
import { z } from 'zod'
import { setAdminAuthCookies } from '~/server/utils/adminAuth'
import { enforceRateLimit } from '~/server/utils/rateLimit'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { getSupabaseAnon, requireSupabaseAdmin } from '~/server/utils/supabase'

const setupSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(10, 'Password must be at least 10 characters long.').max(128),
  setupSecret: z.string().min(8, 'Setup secret is required.')
})

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'admin-setup', { maxRequests: 6, windowMs: 15 * 60_000 })

  const supabase = requireSupabaseAdmin(event)
  const config = useRuntimeConfig(event)
  const expectedSecret = String(config.adminSetupSecret || '').trim()

  if (!expectedSecret || expectedSecret.includes('replace-with-a-strong')) {
    throw createError({
      statusCode: 500,
      statusMessage:
        'ADMIN_SETUP_SECRET is not configured on the server. Set a strong secret in your environment variables before running initial setup.'
    })
  }

  // Strictly allow initial setup ONLY when zero administrators exist
  const { count, error: countErr } = await supabase
    .from('admin_profiles')
    .select('id', { count: 'exact', head: true })

  if (countErr) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Database tables are not ready. Please apply the SQL migrations in supabase/migrations/ first.'
    })
  }

  if ((count || 0) > 0) {
    throw createError({
      statusCode: 403,
      statusMessage: 'An administrator account already exists. Initial setup is permanently locked.'
    })
  }

  const body = await readBody(event)
  const parsed = setupSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid setup fields.'
    })
  }

  // Constant-time comparison for setup secret
  const a = Buffer.from(parsed.data.setupSecret)
  const b = Buffer.from(expectedSecret)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Invalid setup secret. Check your ADMIN_SETUP_SECRET environment variable.'
    })
  }

  // Create Supabase Auth user with email confirmed
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName }
  })

  if (createErr || !created.user) {
    throw createError({
      statusCode: 400,
      statusMessage: createErr?.message || 'Failed to create administrator user in Supabase Auth.'
    })
  }

  const { error: profileErr } = await supabase.from('admin_profiles').insert({
    id: created.user.id,
    email: parsed.data.email.toLowerCase(),
    full_name: parsed.data.fullName,
    role: 'super_admin',
    is_active: true
  })

  if (profileErr) {
    // Roll back auth user on profile failure
    await supabase.auth.admin.deleteUser(created.user.id)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create administrator profile.'
    })
  }

  // Automatically sign in the newly initialized administrator
  const anon = getSupabaseAnon(event)!
  const { data: signInData } = await anon.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password
  })

  if (signInData?.session) {
    setAdminAuthCookies(event, signInData.session.access_token, signInData.session.refresh_token)
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: created.user.id,
    action: 'admin_initialized',
    entityType: 'admin_profile',
    entityId: created.user.id,
    metadata: { email: parsed.data.email.toLowerCase() }
  })

  return {
    ok: true,
    admin: {
      id: created.user.id,
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.fullName,
      role: 'super_admin'
    }
  }
})
