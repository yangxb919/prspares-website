import type { NextApiRequest, NextApiResponse } from 'next';
import { requirePriceAdmin } from '@/lib/admin/server';

export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!(await requirePriceAdmin(req, res))) return;

  // The legacy CSV format targets a different table. Never replay it against prices.
  return res.status(410).json({
    code: 'PRICE_IMPORT_RETIRED',
    error: 'This import endpoint has been retired. Use Prices Management to upload a compatible CSV.',
  });
}
