import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  is_entourage: z.boolean().optional(),
  show_personal_message: z.boolean().optional(),
  invitation_heading: z.string().trim().min(1).max(140).optional(),
  invitation_message: z.string().trim().max(2000).optional(),
  role_question: z.string().trim().max(300).nullable().optional(),
  sort_order: z.number().int().min(0).max(999).optional()
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const parsed = updateRoleSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || 'Invalid role.' })
  }

  const { data: role, error } = await supabase
    .from('wedding_roles')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .single()

  if (error || !role) {
    throw createError({ statusCode: 404, statusMessage: 'Role not found.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'wedding_role_updated',
    entityType: 'wedding_role',
    entityId: id,
    metadata: { name: role.name }
  })

  return { ok: true, role }
})
