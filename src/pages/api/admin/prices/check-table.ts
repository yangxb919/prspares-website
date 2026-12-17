import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminClient } from '@/lib/supabase/admin';
import { requirePriceAdmin } from '@/lib/admin/server';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!(await requirePriceAdmin(req, res))) return
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabase = getAdminClient();

    const { count, error } = await supabase
      .from('product_prices')
      .select('id', { head: true, count: 'exact' });

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return res.status(200).json({ tableExists: false });
      }
      return res.status(503).json({ error: 'Price table check failed' });
    }

    return res.status(200).json({ tableExists: true, recordCount: count });
  } catch {
    return res.status(500).json({ error: 'Price diagnostics unavailable' });
  }
}
