import CatalogSearch from './CatalogSearch';
import Link from 'next/link';
import { PUBLIC_PRICES, PRICE_CHECK_DATE, type PublicPrice } from '@/data/public-prices';
import WholesalePriceCells from './WholesalePriceCells';
import { FEATURED_WHOLESALE, type FeaturedSku } from '@/data/featured-wholesale-catalog';

// Cross-category featured wholesale price table for the /products flagship
// ("cell phone parts wholesale"). Native <table>, real SKUs + tiered pricing,
// each category links to its full catalog/data table.

const CATEGORY_LINK: Record<string, string> = {
  Screen: '/products/screens',
  Battery: '/products/batteries',
  'Rear Camera': '/products/small-parts',
  'Front Camera': '/products/small-parts',
  'Charging Port': '/products/small-parts',
  'Back Cover': '/products/small-parts',
};

function quoteHref(row: Pick<FeaturedSku, 'model' | 'category' | 'spec'>) {
  const params = new URLSearchParams({
    product: `${row.model} ${row.category}${row.spec !== '—' ? ` (${row.spec})` : ''}`,
    category: row.category,
  });
  return `/wholesale-inquiry?${params.toString()}#quote-form`;
}

export default function FeaturedWholesaleTable({ featuredOnly = false }: { featuredOnly?: boolean }) {
  const rows: { model: string; category: string; spec: string; price?: PublicPrice }[] = [
    ...PUBLIC_PRICES.map((price) => ({ ...price, price })),
    ...(featuredOnly ? [] : FEATURED_WHOLESALE),
  ];
  const cats = Array.from(new Set(rows.map((r) => r.category)));

  return (
    <section id="featured-prices" className="bg-white py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-bold text-[#116b44]">Featured wholesale prices</p>
        <h2 className="mt-3 text-3xl font-semibold text-[#101816] md:text-4xl">{featuredOnly ? 'Selected iPhone screens and batteries' : 'Parts and volume quotes'}</h2>
        <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
          USD per unit, checked {PRICE_CHECK_DATE}. Battery-only orders start at 20 pieces.
          For a mixed order with screens, the minimum is 10 pieces. Request a quote for other parts and grades.
        </p>

        <CatalogSearch prices={rows.some(row => row.price) && rows.some(row => !row.price)} />
        <div className="mt-4 overflow-x-auto rounded-lg border border-[#dbe1dd]">
          <table className="w-full md:min-w-[720px] border-collapse max-md:block text-left text-sm">
            <thead className="max-md:sr-only">
              <tr className="bg-[#090d0d] text-white">
                <th className="px-4 py-3 font-bold">Category</th>
                <th className="px-4 py-3 font-bold">Model</th>
                <th className="px-4 py-3 font-bold">Spec</th>
                <th className="px-4 py-3 text-right font-bold">10+</th>
                <th className="px-4 py-3 text-right font-bold">50+</th>
                <th className="px-4 py-3 text-right font-bold">200+</th>
                <th className="px-4 py-3 text-right font-bold">Quote</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((row, i) => (
                <tr data-priced={row.price ? true : undefined} key={`${row.category}-${row.model}-${i}`} className={`max-md:grid max-md:grid-cols-6 max-md:items-center max-md:gap-y-2 max-md:p-3 max-md:[&>td]:p-0 ${i % 2 ? 'bg-[#f4f6f4]' : 'bg-white'}`}>
                  <td className="px-4 py-3 max-md:col-span-6 max-md:row-start-2 max-md:text-xs">
                    <Link href={CATEGORY_LINK[row.category] || '/products'} className="font-bold text-[#116b44] hover:underline">{row.category}</Link>
                  </td>
                  <td className="md:whitespace-nowrap max-md:col-span-4 max-md:row-start-1 px-4 py-3 font-bold text-[#101816]">{row.model}</td>
                  <td className="px-4 py-3 text-[#54645b] max-md:col-span-6 max-md:row-start-3 max-md:text-xs">{row.spec}</td>
                  <WholesalePriceCells price={row.price} />
                  <td className="whitespace-nowrap px-4 py-3 text-right max-md:col-start-5 max-md:col-span-2 max-md:row-start-1">
                    <Link prefetch={false} href={quoteHref(row)} className="font-semibold text-[#116b44] hover:underline">Get quote →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {cats.map((c) => (
            <Link key={c} href={CATEGORY_LINK[c] || '/products'} className="inline-flex items-center gap-1 rounded-md border border-[#dbe1dd] bg-[#f4f6f4] px-4 py-2 text-sm font-bold text-[#101816] transition hover:border-[#116b44]">
              Browse {c} →
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
