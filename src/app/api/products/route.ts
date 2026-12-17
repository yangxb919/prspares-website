import { NextRequest, NextResponse } from 'next/server';
import { readProductCatalog } from '@/lib/product-catalog.server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  const result = await readProductCatalog(new URL(request.url).searchParams);
  if (result.code) {
    return NextResponse.json(
      { code: result.code, error: 'Unable to load products. Please try again later.' },
      { status: result.code === 'CATALOG_UNAVAILABLE' ? 503 : 502 },
    );
  }
  return NextResponse.json({ products: result.products });
}
