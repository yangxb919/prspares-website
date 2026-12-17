import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import JsonLd from '@/components/JsonLd';
import FeaturedWholesaleTable from '@/components/products/FeaturedWholesaleTable';
import ProductHero from '@/components/products/ProductHero';
import QuoteLines from '@/components/products/QuoteLines';
import { brandCatalogs, categoryLanes, modelDepthRows, sampleWholesaleLines } from '@/data/product-catalog-summary';
import s from './products.module.css';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`;
}

const productsMetaTitle = 'Cell Phone Parts Wholesale — China Factory-Direct Catalog | PRSPARES';
const productsMetaDescription =
  'Cell phone parts wholesale, factory-direct from Shenzhen: 23,374 repair-part SKUs across screens, batteries, small parts, IC chips and tools. Tiered 10/50/200 pricing, 12-month warranty, 24h quote.';

export const metadata: Metadata = {
  title: productsMetaTitle,
  description: productsMetaDescription,
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    title: productsMetaTitle,
    description: productsMetaDescription,
    type: 'website',
    url: '/products',
    images: ['/hero/products.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: productsMetaTitle,
    description: productsMetaDescription,
    images: ['/hero/products.jpg'],
  },
};

const productsJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Cell Phone Parts Wholesale Catalog',
    url: absoluteUrl('/products'),
    description: metadata.description,
    primaryImageOfPage: absoluteUrl('/hero/products.jpg'),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: absoluteUrl('/products'),
      },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'PRSPARES wholesale repair parts categories',
    itemListElement: categoryLanes.map((category, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: category.name,
      url: absoluteUrl(category.href.startsWith('/wholesale-inquiry') ? '/wholesale-inquiry' : category.href),
    })),
  },
];

export default function ProductsPage() {
  return (
    <main>
      <JsonLd data={productsJsonLd} />
      <ProductHero image="group" label="Products" title="Wholesale phone parts"
        description="Find replacement screens, batteries and components by model. Compare volume prices or send a mixed parts list for a quote.">
        <a className={s.primary} href="#featured-prices">Browse parts <ArrowDown /></a>
        <Link className={s.secondary} href="/wholesale-inquiry#quote-form">Send a parts list <ArrowUpRight /></Link>
      </ProductHero>
      <FeaturedWholesaleTable />
      <section className={s.tint} id="catalog">
        <div className={s.block}>
          <p className={s.kicker}>Product range</p>
          <h2>Browse by category</h2>
          <div className={s.list}>
            {categoryLanes.map(category => (
              <Link href={category.href} key={category.href}>
                <strong>{category.name}</strong><span>{category.range}</span><ArrowUpRight />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className={s.block}>
        <p className={s.kicker}>More from the catalog</p>
        <h2>Request a quote by part</h2>
        <QuoteLines lines={sampleWholesaleLines} />
      </section>
      <section className={s.tint}>
        <div className={s.block}>
          <p className={s.kicker}>Compatibility</p>
          <h2>Brands &amp; model families</h2>
          <div className={s.list}>
            {brandCatalogs.map(brand => <div key={brand.name}><strong>{brand.name}</strong><span>{brand.lead}</span></div>)}
          </div>
          <details className={s.expand}>
            <summary>View parts by series</summary>
            <div className={s.list}>
              {modelDepthRows.map(([model, , , parts]) => <div key={model}><strong>{model}</strong><span>{parts}</span></div>)}
            </div>
          </details>
        </div>
      </section>
      <section className={s.block}>
        <p className={s.kicker}>Ordering</p>
        <h2>Plan your order</h2>
        <div className={s.list}>
          {[
            ['MOQ, samples and lead time', '/blog/moq-sample-orders-lead-time-wholesale'],
            ['Choosing suppliers in China', '/blog/top-10-phone-parts-suppliers-in-china'],
            ['Order terms', '/faq'],
            ['Warranty and returns', '/warranty-and-rma'],
          ].map(([label, href]) => <Link key={href} href={href}><strong>{label}</strong><ArrowUpRight /></Link>)}
        </div>
        <div className={s.actions}>
          <Link className={s.primary} href="/wholesale-inquiry#quote-form">Send a parts list <ArrowUpRight /></Link>
        </div>
      </section>
    </main>
  );
}
