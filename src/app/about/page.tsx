import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUp, ArrowUpRight } from 'lucide-react';
import JsonLd from '@/components/JsonLd';
import { productMenuCategories } from '@/data/product-taxonomy';
import { StoreHeader } from '../StoreNavigation';
import home from '../home-catalog.module.css';
import AboutShowcase from './AboutShowcase';
import s from './about.module.css';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`;
}

export const metadata: Metadata = {
  title: 'About PRSPARES | Shenzhen Phone Parts Supplier',
  description:
    'PRSPARES is a B2B wholesale phone repair parts supplier based in Shenzhen Huaqiangbei. Stock, QC, packing and global logistics support for repair businesses.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About PRSPARES — Shenzhen Wholesale Phone Parts Supplier',
    description:
      'A Shenzhen phone repair parts sourcing partner built around stock, QC, packing and fast B2B support.',
    type: 'website',
    url: '/about',
    images: ['/hero/about.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About PRSPARES — Shenzhen Wholesale Phone Parts Supplier',
    description:
      'A Shenzhen phone repair parts sourcing partner built around stock, QC, packing and fast B2B support.',
    images: ['/hero/about.jpg'],
  },
};

const aboutJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About PRSPARES',
    url: absoluteUrl('/about'),
    description: metadata.description,
    primaryImageOfPage: absoluteUrl('/hero/about.jpg'),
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
        name: 'About',
        item: absoluteUrl('/about'),
      },
    ],
  },
];

export default function AboutPage() {
  const logo = (
    <Link className={home.logo} href="/" aria-label="PRSPARES home">
      <Image src="/hero/prspares-wordmark.webp" width={460} height={131} alt="PRSPARES" unoptimized loading="eager" />
    </Link>
  );

  return (
    <>
      <JsonLd data={aboutJsonLd} />
      <div id="top" className={`${home.home} ${s.header}`}>
        <StoreHeader families={productMenuCategories.map(({ name, path, icon }) => ({ name, href: path, icon }))} logo={logo} />
      </div>
      <div className={s.about}>
        <main>
          <AboutShowcase />
          <section className={s.quote} aria-labelledby="send">
            <div className={s.wrap}>
              <div>
                <h2 id="send">Send us your parts list<span>.</span></h2>
                <p>Include the models, quantities and delivery country for a wholesale quote.</p>
              </div>
              <div className={s.tools}>
                <Link href="/wholesale-inquiry" className={s.primary}>Request a quote <ArrowRight aria-hidden /></Link>
                <Link href="/contact" className={s.plain}>Contact us <ArrowUpRight aria-hidden /></Link>
              </div>
            </div>
          </section>
        </main>
        <footer>
          <div className={s.wrap}>
            {logo}
            <a className={s.plain} href="#top">Back to top <ArrowUp aria-hidden /></a>
          </div>
        </footer>
      </div>
    </>
  );
}
