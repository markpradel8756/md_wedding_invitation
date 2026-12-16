import type { H3Event } from 'h3'
import { getClientIp } from './security'

interface BucketEntry {
  timestamps: number[]
}

const store = new Map<string, BucketEntry>()
let lastCleanup = Date.now()

function cleanupExpired(now: number, maxWindowMs: number) {
  if (now - lastCleanup < 60_000) return
  lastCleanup = now
  for (const [key, entry] of store.entries()) {
    entry.timestamps = entry.timestamps.filter((t) => now - t < maxWindowMs)
    if (entry.timestamps.length === 0) {
      store.delete(key)
    }
  }
}

export function enforceRateLimit(
  event: H3Event,
  bucketName: string,
  options: { maxRequests: number; windowMs: number }
): void {
  const now = Date.now()
  cleanupExpired(now, Math.max(options.windowMs, 15 * 60_000))

  const ip = getClientIp(event)
  const key = `${bucketName}:${ip}`
  const existing = store.get(key) || { timestamps: [] }
  existing.timestamps = existing.timestamps.filter((ts) => now - ts < options.windowMs)

  if (existing.timestamps.length >= options.maxRequests) {
    const oldest = existing.timestamps[0] || now
    const retryAfterSec = Math.max(1, Math.ceil((options.windowMs - (now - oldest)) / 1000))
    setResponseHeader(event, 'Retry-After', retryAfterSec)
    throw createError({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
      data: {
        code: 'RATE_LIMITED',
        retryAfterSec,
        message: `Too many verification attempts. Please wait ${retryAfterSec} seconds before trying again.`
      }
    })
  }

  existing.timestamps.push(now)
  store.set(key, existing)
}

export function resetRateLimitsForTests() {
  store.clear()
}
