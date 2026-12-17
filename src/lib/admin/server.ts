import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import type { NextApiRequest, NextApiResponse } from 'next'
import type { NextRequest } from 'next/server'
import { verifyAdmin } from './access'

async function authorize(
  authorization: string | undefined,
  cookie: string,
  setCookies: (values: string[]) => void,
  allowAuthor: boolean,
) {
  const denied = (status: number) => ({ status, actor: null, client: null } as const)
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1]
    if (authorization !== undefined && !token) return denied(401)
    const client = token
      ? createClient(url, key, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        })
      : createServerClient(url, key, {
          cookies: {
            getAll: () => parseCookieHeader(cookie).map(({ name, value }) => ({ name, value: value ?? '' })),
            setAll: entries => setCookies(entries.map(({ name, value, options }) => serializeCookieHeader(name, value, options))),
          },
        })
    const { actor, status } = await verifyAdmin(client, token)
    if (!actor) return denied(status)
    if (!allowAuthor && actor.role !== 'admin') return denied(403)
    return { actor, client, status: 200 } as const
  } catch {
    return denied(503)
  }
}

function denyMessage(status: number) {
  return status === 401 ? 'Sign in required' : status === 403 ? 'Forbidden' : 'Authentication unavailable'
}

export async function requirePriceAdmin(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  const result = await authorize(req.headers.authorization, req.headers.cookie ?? '',
    values => res.setHeader('Set-Cookie', values), false)
  if (!result.actor) res.status(result.status).json({ error: denyMessage(result.status) })
  return result.actor
}

export async function authorizeAdminRequest(request: NextRequest, allowAuthor = false) {
  const cookies: string[] = []
  const result = await authorize(request.headers.get('authorization') ?? undefined, request.headers.get('cookie') ?? '',
    values => cookies.push(...values), allowAuthor)
  const respond = (body: unknown, status = 200) => {
    const response = Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
    for (const value of cookies) response.headers.append('Set-Cookie', value)
    return response
  }
  if (!result.actor) return { denied: respond({ error: denyMessage(result.status) }, result.status) } as const
  return { ...result, respond } as const
}
