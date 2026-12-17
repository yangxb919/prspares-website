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

    const [legacy, current] = await Promise.all([
      supabase.from('product_prices').select('title', { head: true, count: 'exact' }),
      supabase.from('prices').select('product_title', { head: true, count: 'exact' }),
    ]);

    return res.status(200).json({
      tests: {
        tableAccess: { success: !legacy.error, recordCount: legacy.count },
        pricesAccess: { success: !current.error, recordCount: current.count },
      },
    });
  } catch {
    return res.status(500).json({ error: 'Price diagnostics unavailable' });
  }
}
