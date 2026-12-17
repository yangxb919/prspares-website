import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import JsonLd from '@/components/JsonLd';
import { HomeWordmark } from './StoreNavigation';
import { productMenuCategories } from '@/data/product-taxonomy';
import { PRICE_CHECK_DATE, PUBLIC_PRICES } from '@/data/public-prices';
import HomeCatalog from './HomeCatalog';
import styles from './home-catalog.module.css';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`;
}

export const metadata: Metadata = {
  title: 'Wholesale Phone Repair Parts Supplier in China | PRSPARES',
  description:
    'PRSPARES supplies wholesale mobile phone repair parts from Shenzhen: LCD and OLED screens, batteries, small parts, IC chips and repair tools for B2B buyers.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Wholesale Phone Repair Parts Supplier in China | PRSPARES',
    description:
      'Wholesale mobile phone repair parts from Shenzhen for repair shops, wholesalers and sourcing teams.',
    type: 'website',
    url: '/',
    images: ['/hero/display-assembly.webp'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wholesale Phone Repair Parts Supplier in China | PRSPARES',
    description:
      'Wholesale mobile phone repair parts from Shenzhen for repair shops, wholesalers and sourcing teams.',
    images: ['/hero/display-assembly.webp'],
  },
};

const productCategories = [
  ...productMenuCategories.map(({ name, path }) => ({ name, href: path })),
  { name: 'iPad Batteries', href: '/products/ipad-battery-replacement-factory' },
  { name: 'iPhone Rear Cameras', href: '/products/iphone-rear-camera-wholesale' },
];

const homeJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Wholesale Phone Repair Parts Supplier in China | PRSPARES',
    url: SITE_URL,
    description: metadata.description,
    primaryImageOfPage: absoluteUrl('/hero/display-assembly.webp'),
    about: [
      'wholesale phone repair parts',
      'iPhone and Samsung replacement screens',
      'phone batteries',
      'mobile repair tools',
    ],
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
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'PRSPARES wholesale phone repair parts categories',
    itemListElement: productCategories.map((category, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: category.name,
      url: absoluteUrl(category.href),
    })),
  },
];

const guides = [
  { href: '/blog/top-10-phone-parts-suppliers-in-china', title: 'Compare phone parts suppliers in China' },
  { href: '/blog/moq-sample-orders-lead-time-wholesale', title: 'Order minimums, samples and lead times' },
  { href: '/faq', title: 'Payments, shipping and warranty' },
];

const prices = PUBLIC_PRICES.map(({ model, category, spec, p10, p50, p200 }) => ({
  model, category, spec, amounts: [p10, p50, p200],
}));

export default function Home() {
  return (
    <div className={styles.home} id="top">
      <JsonLd data={homeJsonLd} />
      <HomeCatalog
        families={productMenuCategories.map(({ name, path, icon }) => ({ name, href: path, icon }))}
        prices={prices}
        checked={PRICE_CHECK_DATE}
        guides={guides.map(({ href, title }) => (
          <Link key={href} href={href} prefetch={false}>{title} <ArrowUpRight aria-hidden="true" /></Link>
        ))}
        logo={
          <a className={styles.logo} data-home-logo href="#top" aria-label="PRSPARES home">
            <HomeWordmark loading="eager" />
          </a>
        }
        assembly={
          <>
            <Image src="/hero/display-assembly.webp" width={1536} height={1024} priority quality={72}
              sizes="(max-width: 535px) 89vw, (max-width: 740px) 475px, (max-width: 1584px) 53vw, 840px"
              alt="Exploded view of a phone display with cover glass, panel and flex cable" />
            <svg viewBox="0 0 1536 1024" className={styles.wires} aria-hidden="true">
              <path d="M375 155 478 307M1235 846 1174 566" />
            </svg>
          </>
        }
      >
        <section className={styles.feature} id="quality">
          <div className={`${styles.featureIn} ${styles.wrap}`}>
            <Image src="/images/optimized/category-screens-800w.webp" width={800} height={600}
              alt="Phone display assemblies on a workbench" unoptimized loading="lazy" />
            <div>
              <div className={styles.eyebrow}>Screen grade guide</div>
              <h2>Which screen fits the repair?</h2>
              <p>Compare Original, Soft OLED, Hard OLED and Incell panels before you choose a grade for your customers.</p>
              <Link href="/products/screens-grade-guide" prefetch={false}>
                Compare screen grades <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </HomeCatalog>
    </div>
  );
}
