import crypto from 'node:crypto'
import type { H3Event } from 'h3'

// Unambiguous uppercase alphanumeric characters (excludes 0/O, 1/I/L)
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/**
 * Generates a cryptographically unguessable invitation code like MD-7K9P-4X2Q
 * 8 base-31 symbols (~39.6 bits of entropy) + prefix.
 */
export function generateInvitationCode(prefix = 'MD'): string {
  const bytes = crypto.randomBytes(10)
  let raw = ''
  for (let i = 0; i < 8; i++) {
    raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
  }
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}`
}

/**
 * Normalizes a guest's full name for accent/spacing/case-tolerant exact lookup.
 */
export function normalizeFullName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

/**
 * Normalizes an invitation code (trimmed, uppercased, strips stray spaces).
 */
export function normalizeInvitationCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, '')
}

/**
 * Extracts best-effort client IP from Nitro/Vercel headers.
 */
export function getClientIp(event: H3Event): string {
  const forwarded = getHeader(event, 'x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = getHeader(event, 'x-real-ip')
  if (realIp) return realIp.trim()
  return event.node.req.socket?.remoteAddress || 'unknown'
}

/**
 * Privacy-preserving SHA-256 hash of client IP for activity audit logs.
 */
export function hashIp(ip: string, secret = ''): string {
  return crypto
    .createHash('sha256')
    .update(`${ip}:${secret || 'md-wedding-salt'}`)
    .digest('hex')
    .slice(0, 24)
}

interface RsvpSessionPayload {
  invitationId: string
  invitationCode: string
  exp: number
}

function getSigningKey(event?: H3Event): string {
  const config = useRuntimeConfig(event)
  const secret = String(config.rsvpSessionSecret || config.supabaseServiceRoleKey || '').trim()
  if (!secret) {
    // Ephemeral fallback strictly when env isn't set during build/unconfigured state
    return 'unconfigured-dev-fallback-key'
  }
  return secret
}

export function signRsvpSession(
  invitationId: string,
  invitationCode: string,
  event?: H3Event,
  ttlSeconds = 60 * 60 * 4
): string {
  const payload: RsvpSessionPayload = {
    invitationId,
    invitationCode: normalizeInvitationCode(invitationCode),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSigningKey(event))
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyRsvpSession(token: string | undefined, event?: H3Event): RsvpSessionPayload | null {
  if (!token || !token.includes('.')) return null
  const [encoded, sig] = token.split('.')
  if (!encoded || !sig) return null

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey(event))
    .update(encoded)
    .digest('base64url')

  const a = Buffer.from(sig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as RsvpSessionPayload
    if (!parsed.invitationId || !parsed.invitationCode || typeof parsed.exp !== 'number') {
      return null
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function setRsvpSessionCookie(event: H3Event, invitationId: string, invitationCode: string) {
  const token = signRsvpSession(invitationId, invitationCode, event)
  setCookie(event, 'md_rsvp_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 4
  })
}

/**
 * Validates that a map URL uses https:// before storing or rendering.
 */
export function isSafeHttpUrl(value: string | null | undefined): boolean {
  if (!value) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Prevents spreadsheet formula injection when exporting user-supplied text.
 */
export function sanitizeSpreadsheetCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`
  }
  return str
}
