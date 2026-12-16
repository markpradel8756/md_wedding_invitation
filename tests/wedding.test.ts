import { describe, expect, it, vi } from 'vitest'
import { parseCsv, toCsv } from '~/server/utils/csv'
import { buildXlsxWorkbook } from '~/server/utils/xlsx'
import {
  DEFAULT_PERSONAL_MESSAGE,
  DEFAULT_USHER_MESSAGE,
  DEFAULT_USHER_QUESTION,
  DEFAULT_WEDDING_ROLES,
  DEFAULT_WEDDING_SETTINGS,
  OFFICIAL_COLOR_PALETTE
} from '~/server/utils/defaults'
import {
  generateInvitationCode,
  isSafeHttpUrl,
  normalizeFullName,
  normalizeInvitationCode,
  sanitizeSpreadsheetCell
} from '~/server/utils/security'
import { isRsvpDeadlinePassed } from '~/server/utils/rsvpHelpers'

describe('Wedding Specification & Defaults', () => {
  it('strictly enforces the official five-color wedding palette', () => {
    const hexes = OFFICIAL_COLOR_PALETTE.map((c) => c.hex)
    expect(hexes).toEqual(['#192F4F', '#C65D32', '#994A32', '#E0D5B2', '#F8F5EB'])
  })

  it('configures Mark & Desiree wedding details for Tuesday, May 11, 2027 (Asia/Manila)', () => {
    expect(DEFAULT_WEDDING_SETTINGS.partner_one_name).toBe('Mark')
    expect(DEFAULT_WEDDING_SETTINGS.partner_two_name).toBe('Desiree')
    expect(DEFAULT_WEDDING_SETTINGS.wedding_date).toBe('2027-05-11')
    expect(DEFAULT_WEDDING_SETTINGS.wedding_day_label).toBe('Tuesday')
    expect(DEFAULT_WEDDING_SETTINGS.timezone).toBe('Asia/Manila')
    expect(DEFAULT_WEDDING_SETTINGS.website_title).toBe('Mark & Desiree Wedding')
    expect(DEFAULT_WEDDING_SETTINGS.tagline).toBe('Together, Forever Begins.')
    expect(DEFAULT_WEDDING_SETTINGS.ceremony_venue_tba).toBe(true)
    expect(DEFAULT_WEDDING_SETTINGS.reception_venue_tba).toBe(true)
    expect(DEFAULT_WEDDING_SETTINGS.wedding_time_tba).toBe(true)
  })

  it('includes all 12 official wedding roles and exact Usher/Usherette messaging', () => {
    const names = DEFAULT_WEDDING_ROLES.map((r) => r.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'Usher',
        'Usherette',
        'Best Man',
        'Maid of Honor',
        'Bridesmaid',
        'Groomsman',
        'Principal Sponsor',
        'Secondary Sponsor',
        'Flower Girl',
        'Ring Bearer',
        'Regular Guest',
        'Custom Wedding Role'
      ])
    )

    const usher = DEFAULT_WEDDING_ROLES.find((r) => r.slug === 'usher')
    const usherette = DEFAULT_WEDDING_ROLES.find((r) => r.slug === 'usherette')
    expect(usher?.invitation_message).toBe(DEFAULT_USHER_MESSAGE)
    expect(usher?.role_question).toBe(DEFAULT_USHER_QUESTION)
    expect(usherette?.invitation_message).toBe(DEFAULT_USHER_MESSAGE)
    expect(usherette?.role_question).toBe(DEFAULT_USHER_QUESTION)
    expect(DEFAULT_PERSONAL_MESSAGE).toContain('out-of-town celebration')
    expect(DEFAULT_PERSONAL_MESSAGE).toContain('Mark & Desiree')
  })
})

describe('Security, Code Generation & Name Normalization', () => {
  it('generates cryptographically strong unique invitation codes', () => {
    const generated = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const code = generateInvitationCode()
      expect(code).toMatch(/^MD-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
      expect(code).not.toMatch(/[0O1IL]/)
      generated.add(code)
    }
    expect(generated.size).toBe(200)
  })

  it('normalizes guest names and invitation codes safely', () => {
    expect(normalizeFullName('  María   Clara  Santos  ')).toBe('maria clara santos')
    expect(normalizeFullName('JUAN   DELA CRUZ')).toBe('juan dela cruz')
    expect(normalizeInvitationCode(' md-7k9p-4x2q ')).toBe('MD-7K9P-4X2Q')
  })

  it('validates map URLs and prevents CSV formula injection', () => {
    expect(isSafeHttpUrl('https://maps.google.com/?q=Manila')).toBe(true)
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(sanitizeSpreadsheetCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)")
    expect(sanitizeSpreadsheetCell('+cmd|calc')).toBe("'+cmd|calc")
    expect(sanitizeSpreadsheetCell('Maria Santos')).toBe('Maria Santos')
  })

  it('evaluates RSVP deadlines accurately', () => {
    expect(isRsvpDeadlinePassed(null)).toBe(false)
    expect(isRsvpDeadlinePassed('2020-01-01T00:00:00+08:00')).toBe(true)
    expect(isRsvpDeadlinePassed('2099-05-01T00:00:00+08:00')).toBe(false)
  })
})

describe('CSV Import & Export Helpers', () => {
  it('parses RFC-4180 CSV with quoted commas and escaped quotes', () => {
    const csv = [
      'group_name,first_name,last_name,reserved_seats,role,notes',
      '"Santos, Jr. Family",Juan,Santos,2,Principal Sponsor,"Prefers ""no shellfish"""',
      '"Santos, Jr. Family",Maria,Santos,2,Principal Sponsor,'
    ].join('\r\n')

    const rows = parseCsv(csv)
    expect(rows).toHaveLength(2)
    expect(rows[0].group_name).toBe('Santos, Jr. Family')
    expect(rows[0].notes).toBe('Prefers "no shellfish"')
    expect(rows[1].first_name).toBe('Maria')
  })

  it('serializes safe CSV output escaping quotes and spreadsheet formulas', () => {
    const output = toCsv(['Guest', 'Note'], [
      ['Maria, Clara', '=HYPERLINK("bad")']
    ])
    expect(output).toContain('"Maria, Clara"')
    expect(output).toContain(`"'=HYPERLINK(""bad"")"`)
  })

  it('builds a valid OOXML Excel (.xlsx) ZIP archive without native CJS quirks', () => {
    const buf = buildXlsxWorkbook('Wedding RSVPs', ['Guest', 'Seats'], [['Maria Santos', 2]])
    expect(Buffer.isBuffer(buf)).toBe(true)
    // Standard ZIP local file header magic bytes PK\x03\x04
    expect(buf[0]).toBe(0x50)
    expect(buf[1]).toBe(0x4b)
    expect(buf[2]).toBe(0x03)
    expect(buf[3]).toBe(0x04)
    expect(buf.includes(Buffer.from('xl/worksheets/sheet1.xml'))).toBe(true)
  })
})

describe('RSVP Session Signing & Rate Limiting', () => {
  it('signs and verifies HMAC RSVP session tokens and rejects tampering', async () => {
    // Provide runtimeConfig stub for unit test context
    vi.stubGlobal('useRuntimeConfig', () => ({
      rsvpSessionSecret: 'unit-test-hmac-secret-key-2027',
      supabaseServiceRoleKey: ''
    }))

    const { signRsvpSession, verifyRsvpSession } = await import('~/server/utils/security')
    const token = signRsvpSession('inv-uuid-123', 'md-7k9p-4x2q')
    const decoded = verifyRsvpSession(token)
    expect(decoded).not.toBeNull()
    expect(decoded?.invitationId).toBe('inv-uuid-123')
    expect(decoded?.invitationCode).toBe('MD-7K9P-4X2Q')

    // Tampered token must fail verification
    const [payloadPart] = token.split('.')
    expect(verifyRsvpSession(`${payloadPart}.tamperedSignature`)).toBeNull()

    // Expired token must fail verification
    const expired = signRsvpSession('inv-uuid-123', 'MD-7K9P-4X2Q', undefined, -10)
    expect(verifyRsvpSession(expired)).toBeNull()

    vi.unstubAllGlobals()
  })
})
