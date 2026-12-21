import { z } from 'zod'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { fetchWeddingSettings, logActivity } from '~/server/utils/rsvpHelpers'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const settingsSchema = z.object({
  partner_one_name: z.string().trim().min(1).max(60).optional(),
  partner_two_name: z.string().trim().min(1).max(60).optional(),
  website_title: z.string().trim().min(1).max(120).optional(),
  tagline: z.string().trim().max(200).optional(),
  wedding_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  wedding_day_label: z.string().trim().min(1).max(30).optional(),
  wedding_time: z.string().trim().nullable().optional(),
  wedding_time_tba: z.boolean().optional(),
  timezone: z.string().trim().min(2).max(60).optional(),
  ceremony_venue: z.string().trim().max(200).optional(),
  ceremony_address: z.string().trim().max(300).nullable().optional(),
  ceremony_venue_tba: z.boolean().optional(),
  reception_venue: z.string().trim().max(200).optional(),
  reception_address: z.string().trim().max(300).nullable().optional(),
  reception_venue_tba: z.boolean().optional(),
  rsvp_deadline: z.string().nullable().optional(),
  rsvp_enabled: z.boolean().optional(),
  personal_invitation_message: z.string().max(4000).optional(),
  entourage_usher_message: z.string().max(2000).optional(),
  entourage_usher_question: z.string().max(500).optional(),
  background_music_asset_id: z.string().uuid().nullable().optional(),
  background_music_title: z.string().trim().max(120).optional(),
  background_music_artist: z.string().trim().max(120).optional(),
  dress_code: z
    .object({
      title: z.string().max(120),
      subtitle: z.string().max(240),
      gentlemen: z.string().max(600),
      ladies: z.string().max(600),
      notes: z.string().max(600)
    })
    .optional(),
  monetary_gift: z
    .object({
      title: z.string().trim().max(120),
      subtitle: z.string().trim().max(240),
      message: z.string().max(3000),
      thank_you_note: z.string().max(1000),
      bank_or_wallet_label: z.string().trim().max(120),
      account_name: z.string().trim().max(140),
      account_number: z.string().trim().max(100),
      qr_image_url: z.string().trim().max(1000).nullable()
    })
    .optional(),
  love_story: z
    .array(
      z.object({
        year: z.string().max(60),
        title: z.string().max(140),
        description: z.string().max(1500),
        image_url: z.string().max(600).optional()
      })
    )
    .max(12)
    .optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().min(1).max(300),
        answer: z.string().min(1).max(2000)
      })
    )
    .max(30)
    .optional(),
  entourage_list: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Person name is required.').max(140),
        role: z.string().trim().min(1, 'Role is required.').max(100)
      })
    )
    .max(150)
    .optional(),
  section_visibility: z.record(z.boolean()).optional()
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)

  const body = await readBody(event)
  const parsed = settingsSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid wedding settings payload.'
    })
  }

  const updateData: Record<string, unknown> = {
    ...parsed.data,
    updated_by: admin.id
  }

  if (updateData.wedding_time === '') {
    updateData.wedding_time = null
  }
  if (updateData.rsvp_deadline === '') {
    updateData.rsvp_deadline = null
  }

  const { error } = await supabase
    .from('wedding_settings')
    .update(updateData)
    .eq('singleton_key', 'primary')

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed to save settings: ${error.message}` })
  }

  await logActivity(supabase, event, {
    actorType: 'admin',
    actorId: admin.id,
    action: 'wedding_settings_updated',
    entityType: 'wedding_settings',
    entityId: 'primary',
    metadata: { keys: Object.keys(parsed.data) }
  })

  return {
    ok: true,
    settings: await fetchWeddingSettings(supabase)
  }
})
