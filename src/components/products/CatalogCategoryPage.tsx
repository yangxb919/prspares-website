import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import B2BFactsTable from './B2BFactsTable';
import HeroFilterChips from './HeroFilterChips';
import WaQuickLink from './WaQuickLink';
import ProductHero from './ProductHero';
import QuoteLines from './QuoteLines';
import type { ProductCategoryPageData } from '@/data/product-category-pages';
import s from '@/app/products/products.module.css';

const categories = {
  screens: ['iPhone & Samsung screens', 'Compare OLED, LCD and Incell assemblies by model, grade and frame option. Check volume prices for selected iPhone screens.'],
  batteries: ['Replacement phone batteries', 'Find batteries for iPhone, Samsung, Huawei and more. Compare standard and high-capacity options for your next order.'],
  'small-parts': ['Cameras, ports & flex cables', 'Match replacement modules, charging ports and flex cables to your device. Include a photo of the connector when variants look alike.'],
  'iphone-rear-camera-wholesale': ['iPhone camera modules', 'Source rear cameras, lens glass and brackets by iPhone model. Check the lens position and flex connector before ordering.'],
  'repair-tools': ['IC chips & repair tools', 'Find precision tools, programmers, test cables and IC chips for your repair bench.'],
  'tablet-watch': ['Tablet & watch parts', 'Source displays, batteries and flex cables for iPad, Galaxy Tab and smartwatches. Match each part by model number.'],
} as const;

export default function CatalogCategoryPage({ data, children }: { data: ProductCategoryPageData; children?: ReactNode }) {
  const slug = data.slug as keyof typeof categories;
  const [title, description] = categories[slug];
  const camera = slug === 'iphone-rear-camera-wholesale';
  const quote = `/wholesale-inquiry?product=${encodeURIComponent(data.quoteProduct)}#quote-form`;

  return (
    <main>
      <ProductHero image={camera ? 'small-parts' : slug} title={title} label={data.eyebrow} description={description}>
        <a className={s.primary} href={children ? '#price-list' : '#catalog-skus'}>{slug === 'repair-tools' ? 'Browse tools' : 'Browse models'} <ArrowDown /></a>
        <Link className={s.secondary} href={quote}>Get a quote <ArrowUpRight /></Link>
      </ProductHero>
      {children}
      <section className={s.block} id="catalog-skus">
        <p className={s.kicker}>Selected parts</p>
        <h2>Request a quote by model</h2>
        <QuoteLines lines={data.quoteLines} slug={slug} category={data.quoteProduct} />
      </section>
      <section className={s.dark}>
        <div className={`${s.block} ${s.split}`}>
          <div>
            <p className={s.kicker}>Wholesale inquiries</p>
            <h2>Need a different part?</h2>
            <p>Send the model, part number and quantity. A photo of the original part helps us confirm a match.</p>
            <div className={s.actions}>
              <Link className={s.primary} href={quote}>Send a parts list <ArrowUpRight /></Link>
              <WaQuickLink className={s.secondary}
                message={`Hi, I'm interested in wholesale ${data.quoteProduct}. Please send your current 10/50/200+ tier price list.`}
                eventLabel={`Category Hero WA: ${data.quoteProduct}`}>WhatsApp <ArrowUpRight /></WaQuickLink>
            </div>
          </div>
          <HeroFilterChips pageSlug={slug} fallbackLines={data.quoteLines} />
        </div>
      </section>
      <section className={s.block}>
        <p className={s.kicker}>Product range</p>
        <h2>Available options</h2>
        <div className={s.list}>
          {data.coverage.map(item => <div key={item.title}><strong>{item.title}</strong><span>{item.value}</span></div>)}
        </div>
        {slug === 'small-parts' && <Link className={s.more} href="/products/iphone-rear-camera-wholesale">iPhone camera modules <ArrowUpRight /></Link>}
        {['batteries', 'tablet-watch'].includes(slug) && <Link className={s.more} href="/products/ipad-battery-replacement-factory">iPad batteries <ArrowUpRight /></Link>}
        <details className={s.expand}>
          <summary>Ordering and compatibility notes</summary>
          <ul>{data.buyingNotes.map(note => <li key={note}>{note}</li>)}</ul>
          <div className={s.list}>{data.workflow.map(step => <div key={step.title}><strong>{step.title}</strong><span>{step.text}</span></div>)}</div>
        </details>
      </section>
      <B2BFactsTable showScreenGrades={slug === 'screens'} />
    </main>
  );
}
