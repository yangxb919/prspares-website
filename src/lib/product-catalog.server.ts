import 'server-only';
import { getAdminClient } from '@/lib/supabase/admin';

export async function readProductCatalog(searchParams = new URLSearchParams()) {
  let catalog;
  try {
    catalog = getAdminClient();
  } catch {
    return { code: 'CATALOG_UNAVAILABLE' } as const;
  }

  try {
    const brand = searchParams.get('brand');
    const model = searchParams.get('model');
    const series = searchParams.get('series');
    const search = searchParams.get('search');

    let query = catalog
      .from('prices')
      .select('id,brand,model,series,product_title,product_type,image_url,created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (brand) query = query.eq('brand', brand);
    if (model === 'iPhone15 Pro Max') {
      query = query.or('model.eq.iPhone15 Pro Max,model.ilike.*iPhone15 Pro Max*,model.ilike.*iPhone15*Pro*Max*');
    } else if (model) {
      query = query.eq('model', model);
    }
    if (series) query = query.ilike('series', '%' + series + '%');
    if (search) query = query.ilike('product_title', '%' + search + '%');

    const { data, error } = await query;
    if (error || !Array.isArray(data)) return { code: 'CATALOG_QUERY_FAILED' } as const;

    const products = data.map(item => ({
      id: item.id,
      title: item.product_title,
      slug: item.product_title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      specs: {
        brand: item.brand,
        model: item.model,
        series: item.series,
        product_type: item.product_type,
        // The legacy table has no verified SKU. Never price by model or image.
        price: null,
      },
      images: item.image_url ? [item.image_url] : [],
      created_at: item.created_at,
    }));

    return { products };
  } catch {
    return { code: 'CATALOG_QUERY_FAILED' } as const;
  }
}
