import CatalogSearch from './CatalogSearch';
import Link from 'next/link';
import { IPAD_BATTERY_CATALOG, type IpadBatterySku } from '@/data/ipad-battery-catalog';

const TYPE_BADGE: Record<string, string> = {
  Original: 'bg-[#116b44] text-white',
  'Li-Polymer': 'bg-[#deeee4] text-[#17573a]',
  Replacement: 'bg-[#edf1ee] text-[#54645b]',
};

function quoteHref(row: IpadBatterySku) {
  const params = new URLSearchParams({
    product: `${row.model} Battery${row.capacity !== '—' ? ` ${row.capacity}` : ''}`,
    category: 'iPad Batteries',
  });
  return `/wholesale-inquiry?${params.toString()}#quote-form`;
}

export default function WholesaleIpadBatteryTable() {
  const rows = IPAD_BATTERY_CATALOG;

  return (
    <section id="catalog" className="bg-white py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-bold text-[#116b44]">Wholesale quotes by model</p>
        <h2 className="mt-3 text-3xl font-semibold text-[#101816] md:text-4xl">
          iPad Battery Wholesale — {rows.length} SKUs, iPad Pro / Air / mini / Standard
        </h2>
        {/* Definitional / AI-citable opener */}
        <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
          iPad battery wholesale is the bulk supply of replacement lithium-polymer batteries to repair shops and
          refurbishers. PRSPARES stocks factory-direct iPad battery cells covering iPad Pro 12.9&quot; (2015–2021),
          iPad Pro 11&quot; (2018–2021), iPad Pro 10.5&quot;, iPad Air 3/4/5 and Air 11&quot; (2024), iPad 7/8/9 and
          iPad mini 4/5/6/7. Send your model number and quantity for tier pricing.
          Battery-only orders start at 20 pieces. Mixed orders with screens start at 10 pieces.
        </p>

        <CatalogSearch placeholder="Model or capacity" />
        <div className="mt-4 overflow-x-auto rounded-lg border border-[#dbe1dd]">
          <table className="w-full max-md:block md:min-w-[760px] border-collapse text-left text-sm">
            <thead className="max-md:sr-only">
              <tr className="bg-[#090d0d] text-white">
                <th className="px-4 py-3 font-bold">Model</th>
                <th className="px-4 py-3 font-bold">Fits (Apple model no.)</th>
                <th className="px-4 py-3 font-bold">Capacity</th>
                <th className="px-4 py-3 font-bold">Type</th>
                <th className="px-4 py-3 text-right font-bold">Quote</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((row, i) => (
                <tr key={row.sku} className={`max-md:grid max-md:grid-cols-6 max-md:items-center max-md:gap-y-2 max-md:p-3 max-md:[&>td]:p-0 ${i % 2 ? 'bg-[#f4f6f4]' : 'bg-white'}`}>
                  <td className="md:whitespace-nowrap max-md:col-span-3 px-4 py-3 font-bold text-[#101816]">{row.model}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#5c6964] max-md:col-span-6">{row.fits}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[#54645b] max-md:col-span-3">{row.capacity}</td>
                  <td className="px-4 py-3 max-md:col-span-3 max-md:text-right">
                    <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${TYPE_BADGE[row.type] || 'bg-[#edf1ee] text-[#54645b]'}`}>
                      {row.type}
                    </span>
                  </td>
                  <td className="whitespace-nowrap max-md:col-span-3 max-md:col-start-4 max-md:row-start-1 px-4 py-3 text-right">
                    <Link prefetch={false} href={quoteHref(row)} className="font-semibold text-[#116b44] hover:underline">Get quote →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-5 text-[#5c6964]">
          Capacity shown where listed on the source sheet. Final quote confirms stock, batch QC and shipping route —
          iPad batteries are Class 9 dangerous goods and require UN38.3-compliant freight handling. Older iPad models
          and capacities not listed here can be sourced on request.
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
