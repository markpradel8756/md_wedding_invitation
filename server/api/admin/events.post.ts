import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { logActivity } from '~/server/utils/rsvpHelpers'
import { isSafeHttpUrl } from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const eventSchema = z.object({
  event_type: z.enum(['ceremony', 'reception', 'program']),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(1500).nullable().optional(),
  event_time: z.string().trim().max(80).nullable().optional(),
  venue_name: z.string().trim().max(200).nullable().optional(),
  venue_address: z.string().trim().max(300).nullable().optional(),
  map_url: z.string().trim().max(800).nullable().optional(),
  map_embed_url: z.string().trim().max(1200).nullable().optional(),
  is_tba: z.boolean().default(false),
  is_published: z.boolean().default(true),
  sort_order: z.number().int().min(0).max(999).default(10)
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const body = await readBody(event)
  const parsed = eventSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || 'Invalid event.' })
  }

  if (!isSafeHttpUrl(parsed.data.map_url) || !isSafeHttpUrl(parsed.data.map_embed_url)) {
    throw createError({ statusCode: 400, statusMessage: 'Map URLs must start with https:// or http://.' })
  }

  const { data: created, error } = await supabase
    .from('wedding_events')
    .insert(parsed.data)
    .select('*')
    .single()

  if (error || !created) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to create wedding event.' })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'wedding_event_created',
    entityType: 'wedding_event',
    entityId: created.id,
    metadata: { title: created.title, type: created.event_type }
  })

  return { ok: true, event: created }
})
