import CatalogSearch from './CatalogSearch';
import WholesalePriceCells from './WholesalePriceCells';
import { PRICE_CHECK_DATE, publicPrice, catalogImageSku, publicOffer } from '@/data/public-prices';
import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { IPHONE_BATTERY_CATALOG, type BatterySku } from '@/data/iphone-battery-catalog';

// Server-rendered native <table> of real iPhone battery SKUs with tiered
// wholesale pricing. Native HTML keeps it crawlable and AI-extractable — the
// transactional asset that should rank for "iphone battery wholesale".

const TYPE_BADGE: Record<string, string> = {
  Original: 'bg-[#116b44] text-white',
  'Li-ion': 'bg-[#edf1ee] text-[#54645b]',
  'Li-Polymer': 'bg-[#deeee4] text-[#17573a]',
};

function quoteHref(row: BatterySku) {
  const params = new URLSearchParams({
    product: `${row.model} Battery${row.capacity !== '—' ? ` ${row.capacity}` : ''}`,
    category: 'Batteries',
  });
  return `/wholesale-inquiry?${params.toString()}#quote-form`;
}

const BATTERY_VARIANTS: Record<string, string> = {
  IP2M0019: 'iPhone 12 Mini',
  IP2P0020: 'iPhone 12 Pro Max',
  MPB0028: 'iPhone 11 Pro',
  IP110004: 'iPhone 11 Pro Max',
  MPB0394: 'iPhone SE 2020',
};

export default function WholesaleBatteryTable() {
  const rows = IPHONE_BATTERY_CATALOG.map((row) => {
    const sku = catalogImageSku(row.image);
    const price = publicPrice(sku);
    return { ...row, model: price?.model ?? BATTERY_VARIANTS[sku] ?? row.model, price };
  });
  const models = new Set(rows.map((r) => r.model)).size;
  return (
    <section id="price-list" className="bg-white py-14 md:py-20">
      {rows.map((row) => row.price && (
        <JsonLd key={row.sku} data={{
          '@context': 'https://schema.org', '@type': 'Product',
          name: row.price.model + ' ' + row.price.spec + ' battery', image: row.image,
          offers: publicOffer(row.price),
        }} />
      ))}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-bold text-[#116b44]">Wholesale battery catalog</p>
        <h2 className="mt-3 text-3xl font-semibold text-[#101816] md:text-4xl">
          iPhone Battery Wholesale — {rows.length} SKUs, {models} Models
        </h2>
        {/* Definitional / AI-citable opener */}
        <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
          iPhone battery wholesale is the bulk supply of replacement lithium-ion batteries to repair shops and distributors.
          Selected prices are in USD per unit, checked {PRICE_CHECK_DATE}. Ask for a quote on other models.
          Battery-only orders start at 20 pieces. Mixed orders with screens start at 10 pieces.
        </p>

        <CatalogSearch placeholder="Model or capacity" prices={rows.some(row => row.price) && rows.some(row => !row.price)} />
        <div className="mt-4 overflow-x-auto rounded-lg border border-[#dbe1dd]">
          <table className="w-full max-md:block md:min-w-[680px] border-collapse text-left text-sm">
            <thead className="max-md:sr-only">
              <tr className="bg-[#090d0d] text-white">
                <th className="px-4 py-3 font-bold">Model</th>
                <th className="px-4 py-3 font-bold">Capacity</th>
                <th className="px-4 py-3 font-bold">Type</th>
                <th className="px-4 py-3 text-right font-bold">10+</th>
                <th className="px-4 py-3 text-right font-bold">50+</th>
                <th className="px-4 py-3 text-right font-bold">200+</th>
                <th className="px-4 py-3 text-right font-bold">Quote</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((row, i) => (
                <tr data-priced={row.price ? true : undefined} key={row.sku} className={`max-md:grid max-md:grid-cols-6 max-md:items-center max-md:gap-y-2 max-md:p-3 max-md:[&>td]:p-0 ${i % 2 ? 'bg-[#f4f6f4]' : 'bg-white'}`}>
                  <td className="md:whitespace-nowrap max-md:col-span-3 px-4 py-3 font-bold text-[#101816]">{row.model}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[#54645b] max-md:col-span-3">{row.capacity}</td>
                  <td className="px-4 py-3 max-md:col-span-3 max-md:text-right">
                    <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${TYPE_BADGE[row.type] || 'bg-[#edf1ee] text-[#54645b]'}`}>
                      {row.type}
                    </span>
                  </td>
                  <WholesalePriceCells price={row.price} />
                  <td className="whitespace-nowrap max-md:col-span-3 max-md:col-start-4 max-md:row-start-1 px-4 py-3 text-right">
                    <Link prefetch={false} href={quoteHref(row)} className="font-semibold text-[#116b44] hover:underline">Get quote →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-5 text-[#5c6964]">
          Final quote confirms stock,
          batch QC and shipping route (batteries require specific freight handling). Samsung and other-brand batteries available
          on request — this list shows iPhone cells only.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/wholesale-inquiry#quote-form" className="inline-flex items-center justify-center gap-2 rounded-md bg-[#95f28e] px-6 py-3 text-base font-bold text-[#0c2413] transition hover:bg-[#b5ffae]">
            Get a Wholesale Quote
          </Link>
          <Link href="/warranty-and-rma" className="inline-flex items-center justify-center gap-2 rounded-md border border-[#dbe1dd] bg-white px-6 py-3 text-base font-bold text-[#101816] transition hover:border-[#116b44]">
            12-Month Warranty &amp; RMA
          </Link>
        </div>
      </div>
    </section>
  );
}
