import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const patchSchema = z.object({
  is_public: z.boolean().optional(),
  is_approved: z.boolean().optional()
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)
  const id = getRouterParam(event, 'id')

  const body = await readBody(event)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid message update.' })
  }

  const { data, error } = await supabase
    .from('guest_messages')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Message not found.' })
  }

  return { ok: true, message: data }
})
