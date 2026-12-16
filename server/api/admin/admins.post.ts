import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const createAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(10).max(128),
  role: z.enum(['admin', 'super_admin']).default('admin')
})

export default defineEventHandler(async (event) => {
  const actor = await requireAdminUser(event)
  if (actor.role !== 'super_admin') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Only a super administrator can create additional admin accounts.'
    })
  }

  const supabase = requireSupabaseAdmin(event)
  const body = await readBody(event)
  const parsed = createAdminSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid admin payload.'
    })
  }

  const { data: created, error } = await supabase.auth.admin.createUser({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName }
  })

  if (error || !created.user) {
    throw createError({
      statusCode: 400,
      statusMessage: error?.message || 'Unable to create administrator user.'
    })
  }

  const { data: profile, error: profErr } = await supabase
    .from('admin_profiles')
    .insert({
      id: created.user.id,
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.fullName,
      role: parsed.data.role,
      is_active: true
    })
    .select('id, email, full_name, role, is_active, created_at')
    .single()

  if (profErr) {
    await supabase.auth.admin.deleteUser(created.user.id)
    throw createError({ statusCode: 500, statusMessage: 'Failed to save administrator profile.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: actor.id,
    action: 'admin_created',
    entityType: 'admin_profile',
    entityId: created.user.id,
    metadata: { email: parsed.data.email.toLowerCase(), role: parsed.data.role }
  })

  return { admin: profile }
})
