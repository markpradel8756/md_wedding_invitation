import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { H3Event } from 'h3'

let cachedAdminClient: SupabaseClient | null = null
let cachedAdminSignature = ''

function isRealValue(val: string, minLen = 20): boolean {
  const v = val.trim()
  if (v.length < minLen) return false
  const lower = v.toLowerCase()
  return (
    !lower.includes('your-project-ref') &&
    !lower.includes('your-supabase') &&
    !lower.includes('paste-your-') &&
    !lower.includes('replace-with-')
  )
}

export function isSupabasePublicConfigured(event?: H3Event): boolean {
  const config = useRuntimeConfig(event)
  const url = String(config.public.supabaseUrl || '').trim()
  const anonKey = String(config.public.supabaseAnonKey || '').trim()
  return url.startsWith('https://') && isRealValue(url, 15) && isRealValue(anonKey, 20)
}

export function isSupabaseConfigured(event?: H3Event): boolean {
  const config = useRuntimeConfig(event)
  const serviceKey = String(config.supabaseServiceRoleKey || '').trim()
  return isSupabasePublicConfigured(event) && isRealValue(serviceKey, 20)
}

export function getSupabaseAdmin(event?: H3Event): SupabaseClient | null {
  if (!isSupabaseConfigured(event)) {
    return null
  }
  const config = useRuntimeConfig(event)
  const url = String(config.public.supabaseUrl).trim()
  const serviceKey = String(config.supabaseServiceRoleKey).trim()
  const signature = `${url}:${serviceKey.slice(0, 12)}`

  if (!cachedAdminClient || cachedAdminSignature !== signature) {
    cachedAdminClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })
    cachedAdminSignature = signature
  }
  return cachedAdminClient
}

export function getSupabaseAnon(event?: H3Event): SupabaseClient | null {
  if (!isSupabasePublicConfigured(event)) {
    return null
  }
  const config = useRuntimeConfig(event)
  return createClient(
    String(config.public.supabaseUrl).trim(),
    String(config.public.supabaseAnonKey).trim(),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    }
  )
}

export function requireSupabaseAdmin(event?: H3Event): SupabaseClient {
  const client = getSupabaseAdmin(event)
  if (!client) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Supabase is not configured yet.',
      data: {
        code: 'SUPABASE_NOT_CONFIGURED',
        message:
          'Database credentials are not configured yet. Please add NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to your environment variables and apply the SQL migrations in supabase/migrations/.'
      }
    })
  }
  return client
}
