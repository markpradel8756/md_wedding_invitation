import QRCode from 'qrcode'
import { requireAdminUser } from '~/server/utils/adminAuth'
import { requireSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = requireSupabaseAdmin(event)
  const config = useRuntimeConfig(event)

  const invitationId = getRouterParam(event, 'id')
  const query = getQuery(event)
  const format = String(query.format || 'png').toLowerCase()

  const { data: invitation } = await supabase
    .from('invitations')
    .select('id, invitation_code, invitation_groups(group_name)')
    .eq('id', invitationId)
    .maybeSingle()

  if (!invitation) {
    throw createError({ statusCode: 404, statusMessage: 'Invitation not found.' })
  }

  const origin = String(config.public.siteUrl || '').replace(/\/$/, '') || getRequestURL(event).origin
  const inviteUrl = `${origin}/invite/${encodeURIComponent(invitation.invitation_code)}`
  const safeName = invitation.invitation_code.replace(/[^A-Z0-9-]/gi, '')

  if (format === 'svg') {
    const svg = await QRCode.toString(inviteUrl, {
      type: 'svg',
      width: 512,
      margin: 2,
      color: {
        dark: '#192F4F',
        light: '#F8F5EB'
      }
    })
    setResponseHeader(event, 'Content-Type', 'image/svg+xml; charset=utf-8')
    setResponseHeader(event, 'Content-Disposition', `attachment; filename="invite-${safeName}.svg"`)
    return svg
  }

  const pngBuffer = await QRCode.toBuffer(inviteUrl, {
    type: 'png',
    width: 640,
    margin: 2,
    color: {
      dark: '#192F4F',
      light: '#F8F5EB'
    }
  })

  setResponseHeader(event, 'Content-Type', 'image/png')
  setResponseHeader(event, 'Content-Disposition', `attachment; filename="invite-${safeName}.png"`)
  return pngBuffer
})
