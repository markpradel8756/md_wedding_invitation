import type { H3Event } from 'h3'
import { getSupabaseAdmin, getSupabaseAnon, requireSupabaseAdmin } from './supabase'

export interface AuthenticatedAdmin {
  id: string
  email: string
  full_name: string
  role: 'super_admin' | 'admin'
  is_active: boolean
}

export const ADMIN_TOKEN_COOKIE = 'md_admin_access_token'
export const ADMIN_REFRESH_COOKIE = 'md_admin_refresh_token'

export function setAdminAuthCookies(event: H3Event, accessToken: string, refreshToken?: string) {
  const isProd = process.env.NODE_ENV === 'production'
  setCookie(event, ADMIN_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 60 * 60 * 12
  })
  if (refreshToken) {
    setCookie(event, ADMIN_REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 60 * 60 * 24 * 7
    })
  }
}

export function clearAdminAuthCookies(event: H3Event) {
  deleteCookie(event, ADMIN_TOKEN_COOKIE, { path: '/' })
  deleteCookie(event, ADMIN_REFRESH_COOKIE, { path: '/' })
}

export async function getOptionalAdminUser(event: H3Event): Promise<AuthenticatedAdmin | null> {
  const adminClient = getSupabaseAdmin(event)
  const anonClient = getSupabaseAnon(event)
  if (!adminClient || !anonClient) return null

  const authHeader = getHeader(event, 'authorization')
  let accessToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : getCookie(event, ADMIN_TOKEN_COOKIE)

  const refreshToken = getCookie(event, ADMIN_REFRESH_COOKIE)

  if (!accessToken && !refreshToken) return null

  let userId: string | null = null

  if (accessToken) {
    const { data, error } = await anonClient.auth.getUser(accessToken)
    if (!error && data.user) {
      userId = data.user.id
    }
  }

  // Attempt transparent refresh if access token expired and refresh token exists
  if (!userId && refreshToken) {
    const { data, error } = await anonClient.auth.refreshSession({
      refresh_token: refreshToken
    })
    if (!error && data.session && data.user) {
      userId = data.user.id
      accessToken = data.session.access_token
      setAdminAuthCookies(event, data.session.access_token, data.session.refresh_token)
    }
  }

  if (!userId) return null

  const { data: profile, error: profileError } = await adminClient
    .from('admin_profiles')
    .select('id, email, full_name, role, is_active')
    .eq('id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (profileError || !profile) return null
  return profile as AuthenticatedAdmin
}

export async function requireAdminUser(event: H3Event): Promise<AuthenticatedAdmin> {
  requireSupabaseAdmin(event)
  const admin = await getOptionalAdminUser(event)
  if (!admin) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      data: {
        code: 'ADMIN_UNAUTHORIZED',
        message: 'Administrator authentication is required.'
      }
    })
  }
  return admin
}
