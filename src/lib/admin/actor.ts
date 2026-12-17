import { getBrowserClient } from '@/lib/supabase/client'
import { verifyAdmin } from './access'

export async function getAdminActor() {
  try {
    return (await verifyAdmin(getBrowserClient())).actor
  } catch {
    return null
  }
}
