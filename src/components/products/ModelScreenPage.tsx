import ProductHero from '@/components/products/ProductHero';
import s from '@/app/products/products.module.css';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { PRICE_CHECK_DATE, priceExample, publicOffer } from '@/data/public-prices';
import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import WholesaleScreenTable from '@/components/products/WholesaleScreenTable';
import WaQuickLink from '@/components/products/WaQuickLink';
import { waProductPrefill } from '@/lib/whatsapp';
import { IPHONE_SCREEN_CATALOG } from '@/data/screen-catalog';
import { GRADE_TAXONOMY } from '@/data/grade-taxonomy';
import { B2B_FACTS } from '@/data/b2b-facts';
import { SCREEN_MODEL_PAGE_BY_SLUG, type ScreenModelPage } from '@/data/screen-model-pages';

// Model-level screen page (category → model, grades as sections). Same
// zero-fake contract as the brand pages: every price, count and stock state is
// computed from the live catalog at build time; per-model facts come from
// screen-model-pages.ts with their sources; FAQ text and FAQPage schema render
// from one array.

const SITE = 'https://www.phonerepairspares.com';
const money = (n: number) => `$${n.toFixed(2)}`;
const fact = (label: string) => B2B_FACTS.find((f) => f.label === label)?.value ?? '';

export function modelRows(model: string) {
  return IPHONE_SCREEN_CATALOG.filter((r) => r.model === model);
}

export default function ModelScreenPage({ page }: { page: ScreenModelPage }) {
  const rows = modelRows(page.model);
  const example = rows.find((r) => r.price);
  const pricing = example?.price
    ? priceExample(example.price) + '. Request a quote for other specifications.'
    : 'Send your grade, panel brand and quantity for a wholesale quote.';
  const url = `${SITE}/products/screens/${page.slug}`;

  const grades = GRADE_TAXONOMY.filter((g) => rows.some((r) => r.grade === g.label)).map((g) => {
    const gr = rows.filter((r) => r.grade === g.label);
    return {
      def: g,
      count: gr.length,
      brands: [...new Set(gr.map((r) => r.brand).filter(Boolean))],
      price: gr.find((r) => r.price)?.price,
    };
  });

  const faqs: { q: string; a: string }[] = [
    {
      q: `How much is a wholesale ${page.model} screen?`,
      a: pricing,
    },
    {
      q: `Is there a minimum order for ${page.model} screens?`,
      a: fact('MOQ'),
    },
    { q: 'What warranty applies?', a: fact('Warranty') },
    { q: 'How do I pay and how is it shipped?', a: `${fact('Payment')} ${fact('Shipping')}` },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Products', item: `${SITE}/products` },
      { '@type': 'ListItem', position: 3, name: 'Phone Screens', item: `${SITE}/products/screens` },
      { '@type': 'ListItem', position: 4, name: `${page.model} Screens`, item: url },
    ],
  };
  // Only prices visible in the table on this page; no brand, no ratings.
  const productSchema = example?.price && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: page.model + ' ' + example.price.spec + ' screen',
    category: 'Phone Replacement Screens',
    image: example.image,
    url,
    offers: { ...publicOffer(example.price), url },
  };

  const related = page.related.map((s) => SCREEN_MODEL_PAGE_BY_SLUG[s]).filter(Boolean);

  return (
    <main className="bg-white">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={faqSchema} />
      {productSchema && <JsonLd data={productSchema} />}

      <ProductHero image={page.model === 'iPhone 13' ? 'screens' : 'assembly'} label={page.model}
        parent={{ name: 'Screens', href: '/products/screens' }} title={`${page.model} screens`}
        description={<>Compare {rows.length} screen assemblies across {grades.length} {grades.length === 1 ? 'grade' : 'grades'}.
          {' '}{example?.price ? `${example.price.spec} at $${example.price.p10.toFixed(2)} per unit for 10+ pcs, checked ${PRICE_CHECK_DATE}.` : pricing}</>}>
        <a href="#price-list" className={s.primary}>View options <ArrowDown /></a>
        <Link className={s.secondary}
          href={`/wholesale-inquiry?${new URLSearchParams({ product: `${page.model} Screen Assembly`, category: 'LCD/OLED Screens' })}#quote-form`}>
          Get a quote <ArrowUpRight />
        </Link>
      </ProductHero>

      {/* Grade sections — anchors double as deep links from brand pages / the grade guide */}
      <section className="bg-[#f4f6f4] py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">{page.model} Screens by Grade</h2>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
            Grade names follow our{' '}
            <Link href="/products/screens-grade-guide" className="font-bold text-[#116b44] underline decoration-2 underline-offset-2">
              four-grade standard
            </Link>
            . Request a quote for grades without a published price.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {grades.map((g) => (
              <div key={g.def.key} id={g.def.key} className="scroll-mt-24 rounded-lg border border-[#dbe1dd] bg-white p-6">
                <h3 className="text-xl font-semibold text-[#101816]">
                  {page.model} {g.def.label}
                </h3>
                <p className="mt-3 text-sm leading-6 text-[#54645b]">
                  {g.def.note}.
                  {page.gradeAdvice[g.def.label] ? ` ${page.gradeAdvice[g.def.label]}` : ''}
                </p>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold text-[#101816]">Listed SKUs</dt>
                    <dd className="text-[#54645b]">
                      {g.count}{g.brands.length ? ` · ${g.brands.join(' / ')}` : ''}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-bold text-[#101816]">10+ / 200+</dt>
                    <dd className="font-mono font-bold text-[#116b44]">
                      {g.price ? g.price.spec + ' · ' + money(g.price.p10) + ' / ' + money(g.price.p200) : 'On request'}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5">
                  <WaQuickLink
                    message={waProductPrefill(`${page.model} ${g.def.label} screens`)}
                    eventLabel={`Model Page WA: ${page.model} ${g.def.label}`}
                    className="text-sm font-bold text-[#116b44] hover:text-[#1f7a52]"
                  >
                    WhatsApp for {page.model} {g.def.label} stock
                  </WaQuickLink>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WholesaleScreenTable model={page.model} />

      {(page.facts.length > 0 || page.afterInstall.length > 0) && (
        <section className="bg-[#f4f6f4] py-14 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">{page.model} Display: What Repair Shops Should Know</h2>
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              {[
                { title: 'Original display and compatibility', items: page.facts },
                { title: 'After fitting a non-Apple screen', items: page.afterInstall },
              ]
                .filter((b) => b.items.length)
                .map((b) => (
                  <div key={b.title} className="rounded-lg border border-[#dbe1dd] bg-white p-6">
                    <h3 className="text-lg font-semibold text-[#101816]">{b.title}</h3>
                    <dl className="mt-4 space-y-4 text-sm">
                      {b.items.map((f) => (
                        <div key={f.label}>
                          <dt className="font-bold text-[#101816]">{f.label}</dt>
                          <dd className="mt-1 leading-6 text-[#54645b]">
                            {f.value}{' '}
                            <a
                              href={f.sourceUrl}
                              target="_blank"
                              rel="nofollow noopener noreferrer"
                              className="text-xs font-bold text-[#116b44] underline"
                            >
                              source
                            </a>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold text-[#101816] md:text-4xl">{page.model} Screen Buying Questions</h2>
          <div className="mt-8 space-y-6">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-lg border border-[#dbe1dd] bg-white p-6">
                <h3 className="text-lg font-bold text-[#101816]">{f.q}</h3>
                <p className="mt-3 text-sm leading-6 text-[#54645b]">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-sm leading-6 text-[#54645b]">
            Also see:{' '}
            {related.map((r) => (
              <span key={r.slug}>
                <Link href={`/products/screens/${r.slug}`} className="font-bold text-[#116b44] hover:text-[#116b44]">
                  {r.model} screens
                </Link>
                {' · '}
              </span>
            ))}
            <Link href="/products/screens#price-list" className="font-bold text-[#116b44] hover:text-[#116b44]">
              all iPhone screen options
            </Link>
            {' · '}
            <Link href="/products/batteries" className="font-bold text-[#116b44] hover:text-[#116b44]">
              iPhone batteries
            </Link>
            {' · '}
            <Link href="/products/screens-grade-guide" className="font-bold text-[#116b44] hover:text-[#116b44]">
              grade guide
            </Link>
          </p>
          <p className="mt-6 text-xs leading-5 text-[#5c6964]">
            Apple and iPhone are trademarks of Apple Inc. PRSPARES is an independent wholesale supplier, not affiliated
            with Apple; model names identify part compatibility only.
          </p>
        </div>
      </section>
    </main>
  );
}
