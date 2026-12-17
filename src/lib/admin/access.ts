import type { SupabaseClient } from '@supabase/supabase-js'

export type AdminActor = {
  id: string
  email: string
  display_name: string
  role: 'admin' | 'author'
}

type Access = { actor: AdminActor; status: 200 } | { actor: null; status: 401 | 403 | 503 }

export async function verifyAdmin(client: SupabaseClient, token?: string): Promise<Access> {
  try {
    const { data, error } = await client.auth.getUser(token)
    const user = data?.user
    if (error || !user?.id) return { actor: null, status: 401 }

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('role, display_name')
      .eq('id', user.id)
      .maybeSingle()
    if (profileError) return { actor: null, status: 503 }
    if (profile?.role !== 'admin' && profile?.role !== 'author') {
      return { actor: null, status: 403 }
    }
    return {
      status: 200,
      actor: {
        id: user.id,
        role: profile.role,
        email: user.email ?? '',
        display_name: profile.display_name || '',
      },
    }
  } catch {
    return { actor: null, status: 503 }
  }
}

export function managedProducts(role: AdminActor['role']) {
  if (role === 'admin') return 'admin_products'
  if (role === 'author') return 'author_products'
  throw new Error('Product access denied')
}

export async function mayOpenAdminPage(client: SupabaseClient, actor: AdminActor, pathname: string) {
  if (actor.role === 'admin') return true
  if (actor.role !== 'author') return false
  const path = pathname.replace(/\/$/, '')
  if (path === '/admin' || /^\/admin\/(articles|products)(\/new)?$/.test(path)) return true

  const match = /^\/admin\/(articles|products)\/([^/]+)(\/seo)?$/.exec(path)
  if (!match) return false
  const [, type, id, seo] = match
  if (type === 'products' && (seo || ['bulk-upload', 'image-helper', 'image-upload', 'image-upload-helper'].includes(id))) {
    return false
  }
  const { data, error } = await client.from(type === 'articles' ? 'posts' : managedProducts(actor.role))
    .select('author_id').eq('id', id).eq('author_id', actor.id).maybeSingle()
  return !error && data?.author_id === actor.id
}
