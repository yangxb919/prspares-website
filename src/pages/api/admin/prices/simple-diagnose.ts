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
      .select('title', { head: true, count: 'exact' });

    return res.status(200).json({
      tests: {
        tableExists: { success: !error, recordCount: count, hasTitleColumn: !error },
      },
    });
  } catch {
    return res.status(500).json({ error: 'Price diagnostics unavailable' });
  }
}
