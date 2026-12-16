import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  is_entourage: z.boolean().default(true),
  show_personal_message: z.boolean().default(true),
  invitation_heading: z.string().trim().min(1).max(140).default('A Special Role For You'),
  invitation_message: z.string().trim().max(2000).default(''),
  role_question: z.string().trim().max(300).nullable().optional(),
  sort_order: z.number().int().min(0).max(999).default(50)
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const body = await readBody(event)
  const parsed = createRoleSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || 'Invalid role.' })
  }

  const slug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  const { data: role, error } = await supabase
    .from('wedding_roles')
    .insert({
      ...parsed.data,
      slug,
      is_custom_role: true
    })
    .select('*')
    .single()

  if (error || !role) {
    throw createError({ statusCode: 400, statusMessage: error?.message || 'Unable to create role.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'wedding_role_created',
    entityType: 'wedding_role',
    entityId: role.id,
    metadata: { name: role.name }
  })

  return { ok: true, role }
})
