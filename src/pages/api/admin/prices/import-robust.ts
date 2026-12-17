import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminClient } from '@/lib/supabase/admin';
import { requirePriceAdmin } from '@/lib/admin/server';
import { parse } from 'csv-parse/sync';
import * as iconv from 'iconv-lite';

type ImportResult = {
  file: string;
  inserted: number;
  error?: string;
};

function detectAndDecode(buffer: Buffer): string {
  let content = buffer.toString('utf8');
  const head = content.slice(0, 400);
  const ratio = (head.match(/�/g)?.length || 0) / Math.max(1, head.length);
  if (ratio > 0.02) {
    try {
      return iconv.decode(buffer, 'gb18030');
    } catch {
      return content;
    }
  }
  return content;
}

function parsePrice(input: any): number | null {
  if (input == null) return null;
  const cleaned = String(input).trim().replace(/[^0-9.\-]/g, '').replace(/\u00A0/g, '');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

export const config = {
  api: {
    bodyParser: { sizeLimit: '25mb' },
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!(await requirePriceAdmin(req, res))) return
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabase = getAdminClient();
    const body = req.body as { files?: { name: string; base64: string }[] };
    const files = body?.files || [];
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }
    if (files.some(file => typeof file?.name !== 'string' || typeof file.base64 !== 'string')) {
      return res.status(400).json({ error: 'Invalid file' });
    }

    const { error: tableError } = await supabase
      .from('prices')
      .select('id', { head: true })
      .limit(1);
    if (tableError) {
      return res.status(503).json({ error: 'Price import unavailable' });
    }

    const results: ImportResult[] = [];
    let total = 0;

    for (const f of files) {
      try {
        const buffer = Buffer.from(f.base64, 'base64');
        const decoded = detectAndDecode(buffer);

        const records = parse(decoded, { bom: true, columns: true, skip_empty_lines: true, trim: true });

        if (!Array.isArray(records) || records.length === 0) {
          results.push({ file: f.name, inserted: 0, error: 'Empty CSV' });
          continue;
        }

        let inserted = 0;
        for (let i = 0; i < records.length; i++) {
          const record = records[i] as Record<string, any>;

          try {
            // Extract data from CSV record - map to prices table fields
            const brand = record['brand'] || record['Brand'] || record['品牌'] || 'Unknown';
            const model = record['model'] || record['Model'] || record['型号'] || 'Unknown';
            const series = record['series'] || record['Series'] || record['系列'] || null;
            const productTitle = record['product_title'] || record['Product Title'] || record['title'] || record['name'] || record['产品'] || record['产品名称'];
            const productType = record['product_type'] || record['Product Type'] || record['type'] || record['类型'] || null;
            const imageUrl = record['image_url'] || record['Product Image URL'] || record['image'] || record['图片'] || record['产品图片'];
            const priceStr = record['price'] || record['Price'] || record['价格'];
            const currency = record['currency'] || record['Currency'] || record['币种'] || 'USD';
            const description = record['description'] || record['Description'] || record['描述'] || null;

            if (!productTitle || String(productTitle).trim() === '') {
              continue;
            }

            if (!brand || String(brand).trim() === '') {
              continue;
            }

            if (!model || String(model).trim() === '') {
              continue;
            }

            // Parse price
            const price = parsePrice(priceStr);
            if (price === null || isNaN(price)) {
              continue;
            }

            // Build insert data for prices table
            const insertData: any = {
              brand: String(brand).trim(),
              model: String(model).trim(),
              product_title: String(productTitle).trim(),
              price: price,
              currency: String(currency).trim(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            };

            // Add optional fields if they exist and are valid
            if (series && String(series).trim()) {
              insertData.series = String(series).trim();
            }

            if (productType && String(productType).trim()) {
              insertData.product_type = String(productType).trim();
            }

            if (imageUrl && String(imageUrl).trim()) {
              insertData.image_url = String(imageUrl).trim();
            }

            if (description && String(description).trim()) {
              insertData.description = String(description).trim();
            }

            const { error } = await supabase
              .from('prices')
              .insert(insertData)
              .select('id')
              .single();

            if (error) {
              // Try minimal insert if full insert fails
              if (error.code === 'PGRST204' || error.message.includes('column')) {
                const minimalData = {
                  brand: String(brand).trim(),
                  model: String(model).trim(),
                  product_title: String(productTitle).trim(),
                  price: price,
                  currency: 'USD',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                };

                const { error: minimalError } = await supabase
                  .from('prices')
                  .insert(minimalData)
                  .select('id')
                  .single();

                if (minimalError) {
                  continue;
                }

                inserted++;
              } else {
                continue;
              }
            } else {
              inserted++;
            }
          } catch {
            continue;
          }
        }

        total += inserted;
        results.push({ file: f.name, inserted });
      } catch {
        results.push({ file: f.name, inserted: 0, error: 'Import failed' });
      }
    }

    return res.status(200).json({ total, results });
  } catch {
    return res.status(500).json({ error: 'Price import failed' });
  }
}