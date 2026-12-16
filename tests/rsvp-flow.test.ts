import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { enforceRateLimit, resetRateLimitsForTests } from '~/server/utils/rateLimit'

describe('SQL Migration Integrity', () => {
  const root = path.resolve(__dirname, '..')
  const migrationsDir = path.join(root, 'supabase', 'migrations')

  it('contains all 4 ordered SQL migrations and combined schema_all.sql', () => {
    const files = [
      '001_initial_schema.sql',
      '002_rls_policies.sql',
      '003_storage_buckets.sql',
      '004_seed_defaults.sql'
    ]
    for (const file of files) {
      expect(fs.existsSync(path.join(migrationsDir, file))).toBe(true)
    }
    expect(fs.existsSync(path.join(root, 'supabase', 'schema_all.sql'))).toBe(true)
  })

  it('defines all 13 required relational tables with RLS enabled', () => {
    const schemaSql = fs.readFileSync(path.join(migrationsDir, '001_initial_schema.sql'), 'utf8')
    const rlsSql = fs.readFileSync(path.join(migrationsDir, '002_rls_policies.sql'), 'utf8')

    const requiredTables = [
      'admin_profiles',
      'wedding_settings',
      'invitation_groups',
      'guests',
      'wedding_roles',
      'role_assignments',
      'invitations',
      'rsvp_responses',
      'guest_messages',
      'wedding_events',
      'gallery_images',
      'media_assets',
      'activity_logs'
    ]

    for (const table of requiredTables) {
      expect(schemaSql).toContain(`create table if not exists public.${table}`)
      expect(rlsSql).toContain(`alter table public.${table} enable row level security`)
    }
  })

  it('seeds zero fake guests or fabricated invitations in default migration', () => {
    const seedSql = fs.readFileSync(path.join(migrationsDir, '004_seed_defaults.sql'), 'utf8')
    expect(seedSql).not.toMatch(/insert into public\.guests/i)
    expect(seedSql).not.toMatch(/insert into public\.invitations/i)
    expect(seedSql).not.toMatch(/insert into public\.invitation_groups/i)
    expect(seedSql).not.toMatch(/insert into public\.rsvp_responses/i)
    expect(seedSql).toContain('2027-05-11')
    expect(seedSql).toContain('Asia/Manila')
  })

  it('includes all bespoke generated visual assets in public/images', () => {
    const imgDir = path.join(root, 'public', 'images')
    const expectedAssets = [
      'floral-corner-ivory.jpg',
      'floral-cluster-navy.jpg',
      'wax-seal-md.jpg',
      'satin-ribbon-bow.jpg',
      'envelope-liner-floral.jpg',
      'couple-placeholder-1.jpg',
      'couple-placeholder-2.jpg',
      'couple-placeholder-3.jpg',
      'paper-texture-ivory.jpg',
      'vinyl-floral-label.jpg'
    ]
    for (const asset of expectedAssets) {
      const fullPath = path.join(imgDir, asset)
      expect(fs.existsSync(fullPath)).toBe(true)
      expect(fs.statSync(fullPath).size).toBeGreaterThan(10_000)
    }
  })
})

describe('Rate Limiter Behavior', () => {
  it('allows requests under threshold and throws 429 once exceeded', () => {
    resetRateLimitsForTests()

    const mockEvent: any = {
      node: {
        req: {
          headers: { 'x-forwarded-for': '203.0.113.42' },
          socket: { remoteAddress: '203.0.113.42' }
        },
        res: {
          setHeader: () => {}
        }
      }
    }

    // Stub h3 auto-imports used inside rateLimit/security
    ;(globalThis as any).getHeader = (ev: any, name: string) => ev.node.req.headers[name]
    ;(globalThis as any).setResponseHeader = () => {}
    ;(globalThis as any).createError = (opts: any) => Object.assign(new Error(opts.statusMessage), opts)

    expect(() =>
      enforceRateLimit(mockEvent, 'test-bucket', { maxRequests: 2, windowMs: 60_000 })
    ).not.toThrow()
    expect(() =>
      enforceRateLimit(mockEvent, 'test-bucket', { maxRequests: 2, windowMs: 60_000 })
    ).not.toThrow()
    expect(() =>
      enforceRateLimit(mockEvent, 'test-bucket', { maxRequests: 2, windowMs: 60_000 })
    ).toThrow(/Too Many Requests/)
  })
})
