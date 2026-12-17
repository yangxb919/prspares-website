import CatalogSearch from './CatalogSearch';
import WholesalePriceCells from './WholesalePriceCells';
import { PRICE_CHECK_DATE, publicOffer } from '@/data/public-prices';
import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import WaQuickLink from '@/components/products/WaQuickLink';
import { waProductPrefill } from '@/lib/whatsapp';
import { IPHONE_SCREEN_CATALOG, type ScreenSku } from '@/data/screen-catalog';
import { GRADE_BY_LABEL, GRADE_TAXONOMY } from '@/data/grade-taxonomy';
import { SCREEN_MODEL_PAGE_BY_MODEL } from '@/data/screen-model-pages';

// Server-rendered native <table> of real iPhone screen SKUs with tiered wholesale
// pricing. Native HTML (not a JS grid) keeps it fully crawlable and easy for AI
// engines to extract — the page-type-match play: this is the transactional asset
// that should rank for "iphone screen wholesale", not a blog post.

const GRADE_NOTE: Record<string, string> = Object.fromEntries(
  Object.entries(GRADE_BY_LABEL).map(([label, def]) => [label, def.note])
);

const GRADE_BADGE: Record<string, string> = {
  Original: 'bg-[#116b44] text-white',
  'Soft OLED': 'bg-[#1f7a52] text-white',
  'Hard OLED': 'bg-[#2f8f6a] text-white',
  Incell: 'bg-[#deeee4] text-[#17573a]',
};

function quoteHref(row: ScreenSku) {
  const params = new URLSearchParams({
    product: [row.model, row.brand, row.grade].filter(Boolean).join(' ') + ' Screen Assembly',
    category: 'LCD/OLED Screens',
  });
  return `/wholesale-inquiry?${params.toString()}#quote-form`;
}

export default function WholesaleScreenTable({ brand, model }: { brand?: string; model?: string } = {}) {
  const rows = brand
    ? IPHONE_SCREEN_CATALOG.filter((r) => r.brand === brand)
    : model
      ? IPHONE_SCREEN_CATALOG.filter((r) => r.model === model)
      : IPHONE_SCREEN_CATALOG;
  const isHub = !brand && !model;
  const models = new Set(rows.map((r) => r.model)).size;
  const priced = rows.filter((r) => r.price);

  return (
    <section id="price-list" className="bg-white py-14 md:py-20">
      {isHub && priced.map((row) => row.price && (
        <JsonLd key={row.sku} data={{
          '@context': 'https://schema.org', '@type': 'Product',
          name: row.price.model + ' ' + row.price.spec + ' screen', image: row.image,
          offers: publicOffer(row.price),
        }} />
      ))}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-bold text-[#116b44]">Wholesale screen catalog</p>
        <h2 className="mt-3 text-3xl font-semibold text-[#101816] md:text-4xl">
          {brand
            ? `${brand} iPhone Screens — ${rows.length} SKUs, ${models} Models`
            : model
              ? `${model} Screen Options — ${rows.length} SKUs`
              : `iPhone Screen Wholesale — ${rows.length} SKUs, ${models} Models`}
        </h2>
        <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
          {priced.length > 0 && <>Selected prices in USD per unit, checked {PRICE_CHECK_DATE}. </>}
          Request a quote for your exact model, panel brand and grade. Mix models and grades to reach the
          10-piece minimum. We confirm stock and shipping with your quote.
        </p>

        {/* Compact grade strip — canonical definitions live on the grade guide.
            Model pages carry their own grade cards above the table, so skip it there. */}
        {!model && (<>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GRADE_TAXONOMY.filter((g) => !brand || rows.some((r) => r.grade === g.label)).map((g) => {
            const gradeRows = rows.filter((r) => r.grade === g.label);
            const example = gradeRows.find((r) => r.price)?.price;
            return (
              <div key={g.key} className="rounded-lg border border-[#dbe1dd] bg-[#f4f6f4] p-4">
                <p className="text-sm font-semibold text-[#101816]">{g.label}</p>
                <p className="mt-1 text-xs leading-5 text-[#54645b]">{g.note}</p>
                <p className="mt-2 font-mono text-sm font-bold text-[#116b44]">{example ? example.model + ' ' + example.spec + ' · $' + example.p10.toFixed(2) + ' (10+)' : 'Price on request'}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-[#54645b]">
          Not sure which grade fits your market?{' '}
          <Link href="/products/screens-grade-guide" className="font-bold text-[#116b44] underline decoration-2 underline-offset-2">
            Full grade comparison guide →
          </Link>
          {isHub && (
            <>
              {' '}· Shop by panel brand:{' '}
              <Link href="/products/screens/gx" className="font-bold text-[#116b44] underline decoration-2 underline-offset-2">
                GX
              </Link>{' '}
              /{' '}
              <Link href="/products/screens/jk" className="font-bold text-[#116b44] underline decoration-2 underline-offset-2">
                JK
              </Link>
            </>
          )}
        </p>
        </>)}

        <CatalogSearch prices={rows.some(row => row.price) && rows.some(row => !row.price)} />
        <div className="mt-4 overflow-x-auto rounded-lg border border-[#dbe1dd]">
          <table className="w-full max-md:block md:min-w-[760px] border-collapse text-left text-sm">
            <thead className="max-md:sr-only">
              <tr className="bg-[#090d0d] text-white">
                <th className="px-4 py-3 font-bold">Model</th>
                <th className="px-4 py-3 font-bold">Grade</th>
                <th className="px-4 py-3 font-bold">Assembly</th>
                <th className="px-4 py-3 text-right font-bold">10+</th>
                <th className="px-4 py-3 text-right font-bold">50+</th>
                <th className="px-4 py-3 text-right font-bold">200+</th>
                <th className="px-4 py-3 text-right font-bold">Quote</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((row, i) => (
                <tr data-priced={row.price ? true : undefined} key={row.sku} className={`max-md:grid max-md:grid-cols-6 max-md:items-center max-md:gap-y-2 max-md:p-3 max-md:[&>td]:p-0 ${i % 2 ? 'bg-[#f4f6f4]' : 'bg-white'}`}>
                  <td className="md:whitespace-nowrap max-md:col-span-3 px-4 py-3 font-bold text-[#101816]">
                    {!model && SCREEN_MODEL_PAGE_BY_MODEL[row.model] ? (
                      <Link
                        href={`/products/screens/${SCREEN_MODEL_PAGE_BY_MODEL[row.model].slug}`}
                        className="underline decoration-[#7ee2b0] decoration-2 underline-offset-2 hover:text-[#116b44]"
                      >
                        {row.model}
                      </Link>
                    ) : (
                      row.model
                    )}
                  </td>
                  <td className="px-4 py-3 max-md:col-span-2">
                    <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${GRADE_BADGE[row.grade] || 'bg-[#edf1ee] text-[#54645b]'}`} title={GRADE_NOTE[row.grade] || ''}>
                      {row.grade}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#54645b] max-md:col-span-4 max-md:text-xs">
                    {row.title}
                    {row.unavailableAt && (
                      <span className="ml-2 text-xs font-bold text-[#8a5a2a]">Out of stock on {row.unavailableAt} · Check availability</span>
                    )}
                  </td>
                  <WholesalePriceCells price={row.price} />
                  <td className="whitespace-nowrap max-md:col-span-3 max-md:col-start-4 max-md:row-start-1 px-4 py-3 text-right">
                    <Link prefetch={false} href={quoteHref(row)} className="font-semibold text-[#116b44] hover:underline">Get quote →</Link>
                    <WaQuickLink
                      message={waProductPrefill(`${[row.model, row.brand, row.grade].filter(Boolean).join(' ')} screens`)}
                      eventLabel={`${brand ? `${brand} Table` : model ? `${model} Table` : 'Screens Table'} WA: ${row.model} ${row.grade}`}
                      className="ml-3 text-xs font-bold text-[#116b44] hover:text-[#1f7a52]"
                    >
                      WA
                    </WaQuickLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-5 text-[#5c6964]">
          {brand || model ? (
            <>
              Final quote
              confirms stock, batch QC and shipping route. This list shows {brand ? `${brand} iPhone` : model} assemblies only — see the{' '}
              <Link href="/products/screens#price-list" className="font-bold text-[#116b44] underline decoration-2 underline-offset-2">
                full iPhone screen catalog
              </Link>{' '}
              for all brands and grades.
            </>
          ) : (
            <>
              Final quote confirms stock,
              batch QC and shipping route. Samsung, iPad and other-brand screens available on request — this list shows iPhone
              assemblies only.
            </>
          )}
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
