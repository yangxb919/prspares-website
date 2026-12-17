import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUp, ArrowUpRight, ClipboardList, Clock3, Mail, MapPin, Phone } from 'lucide-react';
import { TrackedLink } from '@/components/TrackedLink';
import JsonLd from '@/components/JsonLd';
import { productMenuCategories } from '@/data/product-taxonomy';
import { waLink, WA_PREFILL, WHATSAPP_NUMBER } from '@/lib/whatsapp';
import { StoreHeader } from '../StoreNavigation';
import home from '../home-catalog.module.css';
import { ContactValue, OfficeClock } from './ContactControls';
import s from './contact.module.css';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`;
}

export const metadata: Metadata = {
  title: 'Contact PRSPARES — Phone Repair Parts Wholesale Support',
  description:
    'Contact PRSPARES for wholesale phone repair parts inquiries, order support, stock checks and quote support. Shenzhen Huaqiangbei sourcing team.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact PRSPARES — Phone Repair Parts Wholesale Support',
    description:
      'Reach PRSPARES for wholesale parts inquiries, stock checks, order support and technical questions.',
    type: 'website',
    url: '/contact',
    images: ['/hero/contact.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact PRSPARES — Phone Repair Parts Wholesale Support',
    description:
      'Reach PRSPARES for wholesale parts inquiries, stock checks, order support and technical questions.',
    images: ['/hero/contact.jpg'],
  },
};

const email = 'service.team@phonerepairspares.com';
const officeNumber = '+86 183 1258 9439';
const officePhone = officeNumber.replaceAll(' ', '');
const salesNumber = '+' + WHATSAPP_NUMBER.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1 $2 $3');

const contactJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact PRSPARES',
    url: absoluteUrl('/contact'),
    description: metadata.description,
    primaryImageOfPage: absoluteUrl('/hero/contact.jpg'),
    mainEntity: {
      '@type': 'Organization',
      name: 'PRSPARES',
      email,
      telephone: officePhone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Huaqiangbei, Futian District',
        addressLocality: 'Shenzhen',
        addressRegion: 'Guangdong',
        addressCountry: 'CN',
      },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'sales',
          telephone: '+' + WHATSAPP_NUMBER,
          email,
          availableLanguage: ['English', 'Chinese'],
        },
      ],
    },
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
        name: 'Contact',
        item: absoluteUrl('/contact'),
      },
    ],
  },
];

function Skyline() {
  return (
    <svg className={s.skyline} viewBox="0 0 560 134" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <pattern id="contact-fins" width="3.25" height="10" patternUnits="userSpaceOnUse"><path d="M1 0v10" stroke="#438762" strokeOpacity=".42" strokeWidth=".7"/></pattern>
        <pattern id="contact-floors" width="10" height="3.2" patternUnits="userSpaceOnUse"><path d="M0 1h10" stroke="#498362" strokeOpacity=".4" strokeWidth=".7"/></pattern>
        <pattern id="contact-panes" width="4.25" height="4.25" patternUnits="userSpaceOnUse"><path d="M0 1h4.25M1 0v4.25" stroke="#498362" strokeOpacity=".38" strokeWidth=".56"/></pattern>
        <linearGradient id="contact-light" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#f3f8f4" />
          <stop offset="1" stopColor="#d4e9dd" />
        </linearGradient>
      </defs>
      <g strokeLinejoin="round" strokeLinecap="round">
        <g stroke="#bddaca" strokeWidth=".8">
          <path d="M-2 90l14-6 19-14 7 1 16-10 13 3 17 13 12 1 4 5 17 3 17-6 18-11 8 4 7-3 12 8 10 3 18 12 24-6 27 8 29-21 12-6 14 8 23 6 7-3 12 4 25-17 23 6 8-4 27 6 36 19 22-11 10-1 19-16 15-5 15 6 10-3 10-5 16-4v90H0Z" fill="#e9f4eb"/>
          <path d="M0 95l12-4 25-15 15-6 14 5 13 10 26 8 38-10 20 1 33 11 53-4 41-13 27 12 65-4 40-8 55 21 16-8 36-15 24-6 19-15" />
          <path d="M42 50h49m-22-6h36m171 4h40m-14 5h35m129-22h28m-44 6h30"/>
        </g>
        <g fill="#dfefe4" stroke="#94c3ab" strokeWidth=".85">
          <path d="M-3 82H6V69h14v39h5V88h8V67h11v36h7V90h15v8h9V65h8v6h9v30h8V86h15V61h12v39h19V84h13V54h10v25h8v-9h12v22h15V79h16v11h24V66h13v25h9V77h7v-8h10v16h13V60h15v15h6v31h12V76h18V60h15v31h20V76h20v26h40V84h26V67h8V51h10v35h10V67h13v31h13V80h14v16h16V75h13v16h14V71h12v54H-3Z"/>
          <path d="M0 96h46V79h13v27h19V89h21v18h18V77h9v12h9v18h10V90h17v19h60V89h20v14h41V83h12v23h14V89h34v19h35V95h44V73h9v28h34V86h11v13h41V88h17v16h13V90h18v39H0Z" fill="url(#contact-fins)"/>
        </g>
        <g stroke="#599878" strokeWidth=".95" fill="url(#contact-light)">
          <path d="M28 118V79l8-5 10 4v40m5 0V92h12v26m8 0V82h8V64h5v-3h10v6h3v51m6 0V73l9-2 8 2v45"/>
          <path d="M36 75v41m-8-36h8v36H28Zm43 10h8v25h-8zm9-22h14v50H80Zm23 6h17v44h-17Z" fill="url(#contact-floors)"/>
          <path d="M123 118V64l3-7V43l4-3h10l3 4v12l3 7v55Z"/>
          <path d="M126 58h17m-20 6h23m-20 2h17v49h-17Zm4-25v15m9-15v15m-4-17V30" fill="url(#contact-panes)"/>
          <path d="M152 118V78h16v40m5 0V68l13-9 9 5v54m9 0V82h16v36"/>
          <path d="M173 68l13-9v57h-13Zm-20 11h14v36h-14Z" fill="url(#contact-fins)"/>
          <path d="M224 118V64l2-14 5-13 5-7 5 8 4 13 2 14v53Z"/>
          <path d="M225 105l17-56m-17 37 14-45m-14 26 11-32m10 74-19-52m19 32-16-44m16 25-14-31m4-8v84" fill="none" strokeWidth=".7"/>
          <path d="M254 118V82h18v36m7 0V58l10-6 8 5v61m9 0V73h17v45m8 0V55l11-4 11 4v63m6 0V69h11v49"/>
          <path d="M279 59h10v55h-10Zm27 16h17v40h-17Zm25-20h22v59h-22Zm10-3v62m-86-30h17v26h-17Z" fill="url(#contact-panes)"/>
          <path d="M377 118l3-41 4-44 11-30 11 30 4 44 3 41Z" stroke="#448565" strokeWidth="1.2"/>
          <path d="M380 116l7-83 8-28 8 28 7 83h-30Zm15-110v109m-10-2 4-79 6-30 6 30 4 79m-23-54 6-6h14l6 6m-28 29 7-6h16l7 6m-25-54 5-5h10l6 5" fill="url(#contact-fins)" strokeWidth=".78"/>
          <path d="M417 116V77l9-5 8 5v39m6 0V48l12-9 10 7v70m5 0V86h11v30m5 0V67l4-3v-6h13v6l5 3v49m8 0V84h21v32m7 0V73h10v43"/>
          <path d="M440 48l12-9v76h-12Zm-23 31h17v35h-17Zm67-12h20v49h-20Zm4-6h12m-7 6v49m20-31h21v28h-21Z" fill="url(#contact-floors)"/>
          <path d="M-2 112V99h18v-4h21v17h18v-11h19v12h24v-7h14V90h22v7h16v15h18v-10h17v10h16V96h27v8h22V91h11v14h23v-9h19v17h18v-12h18v12h13V86h22v17h22v8h21V95h26v17h18v-10h18v11h22v-12h15v9h13V95h27v18h22v20H-2Z" fill="#e2f0e7"/>
          <path d="M1 103h33v8H1zm112-11h20v20h-20Zm88 6h27v12h-27Zm151-10h22v25h-22Zm65 9h26v14h-26Z" fill="url(#contact-panes)" strokeWidth=".62"/>
        </g>
        <path d="M-2 122q54-7 97-5t60 5q34-5 73-5h50l64 3q64 3 116-2t103-7v25H-2Z" fill="#d7ebde" stroke="#669d81"/>
        <g fill="none" stroke="#538c6c" strokeWidth="1">
          <path d="M-4 127h156q29-29 73-29t71 29h268M167 127q27-24 58-24t55 24M-2 130h567"/>
          <path d="M182 117v9m9-14v14m10-18v18m11-21v21m12-23v23m11-22v22m11-18v18m10-15v15m10-9v9M302 125h51m13 0h68m24-2h72m-494-1h53" strokeWidth=".7"/>
        </g>
      </g>
    </svg>
  );
}

export default function ContactPage() {
  const logo = (
    <Link className={home.logo} href="/" aria-label="PRSPARES home">
      <Image src="/hero/prspares-wordmark.webp" width={460} height={131} alt="PRSPARES" unoptimized loading="eager" />
    </Link>
  );
  const salesChat = waLink(WA_PREFILL.contact);

  return (
    <>
      <JsonLd data={contactJsonLd} />
      <div id="top" className={`${home.home} ${s.header}`}>
        <StoreHeader families={productMenuCategories.map(({ name, path, icon }) => ({ name, href: path, icon }))} logo={logo} />
      </div>
      <div className={s.contact}>
        <main>
          <section className={s.hero} aria-labelledby="intro">
            <div className={`${s.wrap} ${s.stage}`}>
              <div className={s.photo}>
                <Image src="/hero/contact.jpg" alt="" fill priority
                  sizes="(max-width: 580px) 380px, (max-width: 980px) 64vw, (max-width: 2000px) 58vw, 1160px" />
              </div>
              <div className={s.headline}>
                <div className={s.eyebrow}>Contact PRSPARES</div>
                <h1 id="intro">Talk to our team<span>.</span></h1>
                <p>Get wholesale pricing, check stock or follow up on an order.</p>
              </div>
            </div>
          </section>

          <div className={`${s.wrap} ${s.content}`}>
            <section className={s.channels} aria-labelledby="channels-title">
              <h2 id="channels-title">How can we help?</h2>
              <div className={s.channel}>
                <div className={s.mark}><ClipboardList aria-hidden /></div>
                <div className={s.info}>
                  <h3>Wholesale quotes</h3>
                  <p>Share your models, quantities and destination.</p>
                </div>
                <TrackedLink className={s.primary} href="/wholesale-inquiry" event="quote_cta_click"
                  params={{ event_label: 'Contact Inquiry Form' }}>
                  Request a quote <ArrowRight aria-hidden />
                </TrackedLink>
              </div>
              <div className={s.channel}>
                <div className={s.mark}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="none" stroke="currentColor" strokeLinejoin="round" d="M3.8 17.1a9.35 9.35 0 1 1 3.37 3.14L2 21.77Z"/>
                    <path fill="currentColor" d="M9.1 6.83c-.24-.5-.46-.5-.69-.5h-.56c-.23 0-.52.1-.75.34-.32.35-1.05 1.02-1.05 2.48 0 1.47 1.08 2.86 1.2 3.04.16.21 2.13 3.36 5.25 4.55 2.54.99 3.06.77 3.63.71.56-.06 1.82-.75 2.06-1.48.25-.73.25-1.33.18-1.46-.07-.13-.27-.19-.56-.34l-2.11-1.01c-.31-.14-.53-.21-.73.1-.19.3-.8 1.01-.98 1.2-.18.2-.36.24-.67.09a8.14 8.14 0 0 1-2.44-1.48 9.12 9.12 0 0 1-1.67-2.04c-.18-.32-.02-.47.13-.62.15-.17.36-.39.49-.54.13-.17.22-.34.3-.52.11-.21.06-.4-.01-.55Z"/>
                  </svg>
                </div>
                <div className={s.info}>
                  <h3>Stock &amp; compatibility</h3>
                  <ContactValue label="WhatsApp number" href={salesChat} value={salesNumber} />
                </div>
                <TrackedLink className={s.go} href={salesChat} target="_blank" rel="noopener noreferrer"
                  event="whatsapp_click" params={{ event_label: 'Contact WhatsApp' }}>
                  WhatsApp sales <ArrowUpRight aria-hidden />
                </TrackedLink>
              </div>
              <div className={s.channel}>
                <div className={s.mark}><Mail aria-hidden /></div>
                <div className={s.info}>
                  <h3>Orders &amp; returns</h3>
                  <ContactValue label="email address" href={`mailto:${email}`} value={email} />
                </div>
                <TrackedLink className={s.go} href={`mailto:${email}`} event="email_click" params={{ event_label: 'Contact Email' }}>
                  Email support <ArrowUpRight aria-hidden />
                </TrackedLink>
              </div>
            </section>

            <section className={s.office} id="office" aria-labelledby="office-title">
              <div className={s.officeTitle}>
                <h2 id="office-title">Shenzhen office</h2>
                <OfficeClock />
              </div>
              <address>
                <div className={s.data}>
                  <MapPin aria-hidden />
                  <div>
                    <p>Huaqiangbei, Futian District<br />Shenzhen, Guangdong, China</p>
                    <small>Visits by appointment</small>
                  </div>
                </div>
                <div className={s.data}>
                  <Clock3 aria-hidden />
                  <div>
                    <p>Mon–Fri, 09:00–18:00</p>
                    <small>China Standard Time (UTC+8)</small>
                  </div>
                </div>
                <div className={s.data}>
                  <Phone aria-hidden />
                  <ContactValue label="office phone number" href={`tel:${officePhone}`} value={officeNumber} />
                </div>
              </address>
              <Skyline />
            </section>
          </div>

          <section className={`${s.wrap} ${s.resources}`} aria-labelledby="guides">
            <h2 id="guides">Buyer resources</h2>
            <nav aria-label="Buyer resources">
              <Link className={s.go} href="/products/screens-grade-guide">Screen grades <ArrowUpRight aria-hidden /></Link>
              <Link className={s.go} href="/faq">Payment &amp; shipping <ArrowUpRight aria-hidden /></Link>
              <Link className={s.go} href="/warranty-and-rma">Warranty &amp; returns <ArrowUpRight aria-hidden /></Link>
            </nav>
          </section>
        </main>
        <footer>
          <div className={s.wrap}>
            {logo}
            <a className={s.back} href="#top">Back to top <ArrowUp aria-hidden /></a>
          </div>
        </footer>
      </div>
    </>
  );
}
