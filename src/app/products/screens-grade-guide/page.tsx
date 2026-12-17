import ProductHero from '@/components/products/ProductHero';
import s from '@/app/products/products.module.css';
import { ArrowUpRight } from 'lucide-react';
import { priceExample } from '@/data/public-prices';
import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import ScreenGradeTable, { computeGradeStats } from '@/components/products/ScreenGradeTable';
import WaQuickLink from '@/components/products/WaQuickLink';
import { waProductPrefill } from '@/lib/whatsapp';
import { IPHONE_SCREEN_CATALOG } from '@/data/screen-catalog';
import { GRADE_TAXONOMY } from '@/data/grade-taxonomy';
import { SCREEN_MODEL_PAGES } from '@/data/screen-model-pages';

// W2 grade hub (Notion plan 点二 / execution plan 2.1). Canonical explainer for
// the four screen grades; all prices and counts computed from the live catalog.

const metaTitle = 'iPhone Screen Grades: Original vs Soft OLED vs Hard OLED vs Incell | PRSPARES';
const metaDescription =
  'Compare all four iPhone replacement screen grades — Original (refurbished original panel), Soft OLED, Hard OLED and Incell — with selected wholesale prices, True Tone notes and grade-by-grade buying guidance for repair shops and distributors.';

export const metadata: Metadata = {
  title: metaTitle,
  description: metaDescription,
  keywords:
    'iphone screen grades, soft oled vs hard oled, incell vs oled iphone screen, original iphone screen wholesale, aftermarket iphone screen quality, screen grade comparison',
  openGraph: {
    title: metaTitle,
    description: metaDescription,
    type: 'website',
    url: '/products/screens-grade-guide',
    images: [{ url: '/PRSPARES1.png', width: 1200, height: 630, alt: 'iPhone Screen Grade Guide - PRSPARES' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: metaTitle,
    description: metaDescription,
    images: ['/PRSPARES1.png'],
  },
  alternates: {
    canonical: '/products/screens-grade-guide',
  },
};


function quoteHref(gradeLabel: string) {
  const params = new URLSearchParams({
    product: `${gradeLabel} iPhone Screen Assemblies`,
    category: 'LCD/OLED Screens',
  });
  return `/wholesale-inquiry?${params.toString()}#quote-form`;
}

export default function ScreenGradeGuidePage() {
  const stats = computeGradeStats();
  const totalSkus = IPHONE_SCREEN_CATALOG.length;
  const gradeSummary = GRADE_TAXONOMY.map((g) => g.definition).join(' ');

  // Visible FAQ and FAQPage schema are generated from this single array so the
  // markup can never drift from the on-page answers.
  const faqs: { q: string; a: string }[] = [
    {
      q: 'What is the difference between Original, Soft OLED, Hard OLED and Incell iPhone screens?',
      a: gradeSummary,
    },
    {
      q: 'Are Original grade iPhone screens brand new?',
      a: 'No. Original grade is a refurbished original panel: the factory OLED cell is kept and fitted with new glass, so brightness, color and True Tone match the stock display. It is not a sealed factory Service Pack — we state this openly so buyers know exactly what they are pricing.',
    },
    {
      q: 'Which iPhone screen grade is best for a repair shop?',
      a: 'Soft OLED is the most popular balance of quality and margin for customer-facing repairs, at roughly 90-95% of original display quality. Price-sensitive markets and trade-in refurbishing usually run Incell, while insurance and warranty jobs specify Original grade. Most wholesale orders start at 10-50 units and mix grades in one shipment.',
    },
    {
      q: 'Do aftermarket OLED screens support True Tone?',
      a: 'Yes. True Tone data lives on the original screen IC, and Original, Soft OLED and Hard OLED screens all accept a True Tone transfer using a programmer such as JC V1SE, i2C or JCID. On Incell SKUs True Tone support varies by batch, so confirm it with us before ordering.',
    },
    {
      q: 'How can I compare Incell and Original prices?',
      a: 'Request both grades for the same model and quantity. The examples below cover different models, so their price difference does not measure the cost of a grade upgrade.',
    },
    {
      q: 'Can I mix screen grades and models in one wholesale order?',
      a: 'Yes. There is no single-model MOQ — combine any models, grades and product categories in one order, and the 10+ tier applies once the order totals 10 pcs. Mixed-grade orders are the norm: shops typically pair Soft OLED for premium repairs with Incell for budget jobs. Freight is quoted separately.',
    },
    {
      q: 'What warranty applies to each screen grade?',
      a: 'All four grades — Original, Soft OLED, Hard OLED and Incell — ship with a 12-month warranty and RMA support. Every batch passes outgoing QC (touch, brightness, True Tone where applicable) before dispatch.',
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.phonerepairspares.com' },
      { '@type': 'ListItem', position: 2, name: 'Products', item: 'https://www.phonerepairspares.com/products' },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'Screen Grade Guide',
        item: 'https://www.phonerepairspares.com/products/screens-grade-guide',
      },
    ],
  };

  return (
    <main className="bg-white">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={faqSchema} />

      {/* Hero + short answer */}
      <ProductHero image="assembly" label="Grade guide" parent={{ name: 'Screens', href: '/products/screens' }}
        title="iPhone screen grades"
        description={<>Compare Original, Soft OLED, Hard OLED and Incell displays across {totalSkus} screen assemblies. Check panel construction, color and fit before ordering.</>}>
        <Link className={s.primary} href="/products/screens#price-list">Browse screens <ArrowUpRight /></Link>
        <Link className={s.secondary} href="/wholesale-inquiry#quote-form">Get a quote <ArrowUpRight /></Link>
      </ProductHero>

      {/* Comparison matrix */}
      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-bold text-[#116b44]">Side-by-side comparison</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#101816] md:text-4xl">The Four Grades at a Glance</h2>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
            One standard, used everywhere on this site: every SKU in our{' '}
            <Link href="/products/screens" className="font-bold text-[#116b44] underline decoration-2 underline-offset-2">
              screen catalog
            </Link>{' '}
            is labeled with exactly one of these four grades. Prices below are computed from the current wholesale
            sheet, not typed in by hand.
          </p>
          <div className="mt-8">
            <ScreenGradeTable />
          </div>
          <p className="mt-4 text-xs leading-5 text-[#5c6964]">
            USD examples apply to the named models and specifications only. Confirm
            live pricing before ordering — wholesale rates move frequently.
          </p>
          {SCREEN_MODEL_PAGES.length > 0 && (
            <p className="mt-4 text-sm leading-6 text-[#54645b]">
              Compare all four grades for one model:{' '}
              {SCREEN_MODEL_PAGES.map((p, i) => (
                <span key={p.slug}>
                  {i > 0 && ' · '}
                  <Link href={`/products/screens/${p.slug}`} className="font-bold text-[#116b44] hover:text-[#116b44]">
                    {p.model} screens
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      </section>

      {/* Per-grade detail */}
      <section className="bg-[#f4f6f4] py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">Grade-by-Grade Details</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {stats.map(({ def, skuCount, modelCount, example }) => (
              <div key={def.key} className="rounded-lg border border-[#dbe1dd] bg-white p-6">
                <h3 className="text-xl font-semibold text-[#101816]">{def.label}</h3>
                <p className="mt-3 text-sm leading-6 text-[#54645b]">{def.definition}</p>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold text-[#101816]">Best for</dt>
                    <dd className="text-right text-[#54645b]">{def.bestFor}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold text-[#101816]">Catalog</dt>
                    <dd className="text-[#54645b]">
                      {skuCount} SKUs · {modelCount} iPhone models
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold text-[#101816]">Price (10+ units)</dt>
                    <dd className="font-mono font-bold text-[#116b44]">
                      {example ? priceExample(example) : 'On request'}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 flex items-center gap-4">
                  <Link href={quoteHref(def.label)} className="text-sm font-bold text-[#116b44] hover:text-[#116b44]">
                    Quote {def.label} →
                  </Link>
                  <WaQuickLink
                    message={waProductPrefill(`${def.label} iPhone screens`)}
                    eventLabel={`Grade Guide WA: ${def.label}`}
                    className="text-sm font-bold text-[#116b44] hover:text-[#1f7a52]"
                  >
                    WhatsApp
                  </WaQuickLink>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to choose */}
      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">How Buyers Match Grades to Jobs</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-lg border border-[#dbe1dd] p-6">
              <h3 className="text-lg font-semibold text-[#101816]">Independent repair shops</h3>
              <p className="mt-3 text-sm leading-6 text-[#54645b]">
                Stock Soft OLED for customer-facing repairs and Incell for budget quotes. Most of our wholesale orders
                start at 10–50 units and mix both in one shipment.
              </p>
            </div>
            <div className="rounded-lg border border-[#dbe1dd] p-6">
              <h3 className="text-lg font-semibold text-[#101816]">Refurbishers &amp; trade-in</h3>
              <p className="mt-3 text-sm leading-6 text-[#54645b]">
                Incell keeps unit economics working on older models; step up to Hard OLED where resale price supports
                it. Tiered 200+ pricing applies per line.
              </p>
            </div>
            <div className="rounded-lg border border-[#dbe1dd] p-6">
              <h3 className="text-lg font-semibold text-[#101816]">Insurance &amp; warranty work</h3>
              <p className="mt-3 text-sm leading-6 text-[#54645b]">
                Original grade matches stock brightness, color and True Tone — the spec-first choice when the job sheet
                requires original display quality.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ — visible content mirrors FAQPage schema exactly */}
      <section className="bg-[#f4f6f4] py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">Frequently Asked Questions</h2>
          <div className="mt-8 space-y-6">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-lg border border-[#dbe1dd] bg-white p-6">
                <h3 className="text-lg font-bold text-[#101816]">{f.q}</h3>
                <p className="mt-3 text-sm leading-6 text-[#54645b]">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">Ready to Price Your Grade Mix?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#54645b]">
            Send your model list and quantities — we quote all four grades side by side with live 10/50/200 tier
            pricing, batch QC and a 12-month warranty.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/wholesale-inquiry#quote-form"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#95f28e] px-6 py-3 text-base font-bold text-[#0c2413] transition hover:bg-[#b5ffae]"
            >
              Get a Wholesale Quote
            </Link>
            <Link
              href="/products/screens#price-list"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#dbe1dd] bg-white px-6 py-3 text-base font-bold text-[#101816] transition hover:border-[#116b44]"
            >
              Browse the Live Price List
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
