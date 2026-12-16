import { z } from 'zod'
import { enforceRateLimit } from '~/server/utils/rateLimit'
import { normalizeFullName } from '~/server/utils/security'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

const lookupSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120)
})

/**
 * Step 1 of Guest Verification:
 * Checks whether an exact full-name match exists WITHOUT leaking companion names,
 * reserved seat counts, or private group data. Guests must then verify using
 * their unique invitation code before private invitation details are revealed.
 */
export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'rsvp-lookup', { maxRequests: 15, windowMs: 60_000 })

  const supabase = requireSupabaseAdmin(event)
  const body = await readBody(event)
  const parsed = lookupSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Please enter your full name.'
    })
  }

  const normalized = normalizeFullName(parsed.data.fullName)

  const { data: matches, error } = await supabase
    .from('guests')
    .select('id, group_id')
    .eq('normalized_full_name', normalized)
    .limit(5)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to check invitation right now. Please try again shortly.'
    })
  }

  if (!matches || matches.length === 0) {
    return {
      found: false,
      requiresCodeVerification: false,
      message:
        'We couldn’t find an invitation under that exact full name. Please check the spelling (First & Last Name as written on your invitation), try entering your invitation code directly, or reach out to Mark & Desiree.'
    }
  }

  return {
    found: true,
    requiresCodeVerification: true,
    message:
      'We found your invitation! To protect guest privacy, please enter the unique invitation code sent to you to unlock your reserved seats and RSVP card.'
  }
})
