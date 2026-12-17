import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Plus, X } from 'lucide-react';
import JsonLd from '@/components/JsonLd';
import home from '../home-catalog.module.css';
import s from './warranty.module.css';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

const metaTitle = 'Warranty & After-Sales Standard — 12-Month Coverage | PRSPARES';
const metaDescription =
  'PRSPARES backs wholesale screens, batteries and small parts with a 12-month warranty from receipt of goods (zero-cycle diagnostic batteries and tools: 30 days) and a sub-1% RMA target. See what is covered, what is not, the per-model screen coverage list, and the RMA claim process.';

export const metadata: Metadata = {
  title: metaTitle,
  description: metaDescription,
  alternates: { canonical: '/warranty-and-rma' },
  openGraph: {
    title: metaTitle,
    description: metaDescription,
    type: 'website',
    url: '/warranty-and-rma',
    images: ['/hero/trust-qc-bench.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: metaTitle,
    description: metaDescription,
    images: ['/hero/trust-qc-bench.jpg'],
  },
};

// Covered (manufacturing / DOA / functional) vs not covered (physical / accidental).
const COVERED = [
  'Dead on arrival (DOA) — no power, no display out of the box',
  'No display, abnormal display, or bright line from an internal panel defect',
  'Touch not registering due to a manufacturing fault',
  'Flex connector or IC failure not caused by physical force',
  'Frame loose while the assembly is otherwise functional',
];
const NOT_COVERED = [
  'Cracked or shattered glass / OLED from impact, drops, or pressure',
  'Flex cable torn or burst during installation or mishandling',
  'Liquid or moisture damage from misuse',
  'Frame bent or deformed by drops or crushing',
  'Damage from incorrect installation or use of non-standard tools',
  'Parts installed without testing first, or with QC labels removed',
  'Normal battery capacity wear from use',
];

// Representative subset of the screen catalog the 12-month warranty applies to.
// Model / grade / size are real catalog data; coverage is PRSPARES's standard terms.
const MODEL_ROWS: [string, string, string][] = [
  ['iPhone 11 Pro', 'Hard OLED', '5.8 in'],
  ['iPhone 11 Pro Max', 'Hard OLED', '6.5 in'],
  ['iPhone 12 Pro', 'Hard OLED', '6.1 in'],
  ['iPhone 12 Pro Max', 'Hard OLED', '6.7 in'],
  ['iPhone 13', 'Hard OLED', '6.1 in'],
  ['iPhone 13 Pro Max', 'Soft OLED', '6.7 in'],
  ['iPhone 14', 'Hard OLED', '6.1 in'],
  ['iPhone 14 Pro Max', 'Soft OLED', '6.7 in'],
  ['iPhone 15 Pro', 'Soft OLED', '6.1 in'],
  ['iPhone 15 Pro Max', 'Soft OLED', '6.7 in'],
  ['iPhone 16 Pro', 'Hard OLED', '6.1 in'],
  ['iPhone 16 Pro Max', 'Soft OLED', '6.7 in'],
];

const RMA_STEPS = [
  {
    title: 'Report the fault',
    text: 'Send photos or a short video of the fault with your order or batch number within the coverage period for that part. Report units that arrive faulty within 7 days of receipt so we can isolate the batch.',
  },
  {
    title: 'We check the defect',
    text: 'We check the fault against the coverage terms and look for similar issues in the same batch. If several parts from one batch have the same problem, we investigate them together.',
  },
  {
    title: 'Replacement or credit',
    text: 'For a covered fault, we ship a replacement with your next order or credit that order. You won’t pay to send faulty parts back to China. For defective batteries, photos are enough and no return is needed.',
  },
];

const FAQ = [
  {
    q: 'How long is the PRSPARES warranty and when does it start?',
    a: 'Screens, standard batteries and small parts carry a 12-month warranty that starts from the date you receive the goods, not the order date. Zero-cycle diagnostic batteries carry a 30-day warranty and can be returned or exchanged within 30 days of receipt. Tools carry a 30-day warranty. Our target RMA rate across all grades is under 1%.',
  },
  {
    q: 'Do I need to test parts before installation?',
    a: 'Yes. Connect and power on every part with the protective film still on before you fit it. A part damaged during installation is not covered, so testing first protects your claim.',
  },
  {
    q: 'What screen defects are covered under warranty?',
    a: 'The warranty covers manufacturing and functional defects: dead-on-arrival units, no or abnormal display, bright lines from an internal panel fault, touch failure from a manufacturing fault, and flex-connector or IC failure not caused by physical force. A loose frame on an otherwise functional assembly is repaired free.',
  },
  {
    q: 'What is not covered?',
    a: 'Physical and accidental damage is not covered: cracked or shattered glass/OLED from impact, flex cable torn during installation, liquid or moisture damage, a bent frame, and damage from incorrect installation. These are outside any screen warranty because they are caused after the part leaves QC.',
  },
  {
    q: 'How do I file an RMA claim as a wholesale buyer?',
    a: 'Within the warranty period for your part, send photos or video of the defect with your order or batch number. We verify the defect type, then resolve covered units by replacement or credit on your next order. Batch-concentrated defects are handled together.',
  },
  {
    q: 'Does the warranty apply to all screen grades?',
    a: 'Yes. Coverage applies across every grade we supply — Original, Soft OLED, Hard OLED (including DD-brand panels), and Incell — under the same 12-month standard.',
  },
];

const trustPhotos = [
  { image: '/hero/trust-qc-bench.jpg', alt: 'Phone screen quality inspection bench before shipment', caption: 'Display, touch and fit-check on every batch before it ships' },
  { image: '/hero/trust-packing.jpg', alt: 'B2B export packing station with anti-static phone parts', caption: 'Anti-static + UN38.3 packaging for screens and batteries' },
  { image: '/hero/trust-huaqiangbei.jpg', alt: 'Shenzhen Huaqiangbei electronics market sourcing aisle', caption: 'Factory-direct sourcing from Shenzhen Huaqiangbei' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'PRSPARES Warranty & After-Sales Standard',
    url: `${SITE_URL}/warranty-and-rma`,
    description: metaDescription,
    primaryImageOfPage: `${SITE_URL}/hero/trust-qc-bench.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Warranty & After-Sales', item: `${SITE_URL}/warranty-and-rma` },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
];

export default function WarrantyPage() {
  return (
    <main className={`${home.home} ${s.warranty}`}>
      <JsonLd data={jsonLd} />

      <section className={s.hero} aria-labelledby="warranty-title">
        <div className={`${home.wrap} ${s.stage}`}>
          <div className={s.scene}>
            <Image src="/hero/about/inspection.webp" alt="" fill unoptimized priority />
          </div>
          <div className={s.intro}>
            <div className={home.eyebrow}>After-sales support</div>
            <h1 id="warranty-title">Warranty &amp; returns<span>.</span></h1>
            <p>Coverage starts the day you receive your parts. Check the terms for your order or find out how to report a fault.</p>
            <div className={`${home.row} ${home.actions} ${s.actions}`}>
              <a className={home.action} href="#coverage">Check coverage <ArrowDown aria-hidden /></a>
              <a className={home.quietLink} href="#claim">How to file a claim <ArrowDown aria-hidden /></a>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Warranty periods and reporting deadlines" className={s.deadlines}>
        <dl className={home.wrap}>
          <div>
            <dt>12 months</dt>
            <dd>All screen grades, standard batteries and small parts</dd>
          </div>
          <div>
            <dt>30 days</dt>
            <dd>Tools and zero-cycle diagnostic batteries</dd>
          </div>
          <div>
            <dt>7 days</dt>
            <dd>To report parts that are dead on arrival (DOA)</dd>
          </div>
        </dl>
      </section>

      <section className={`${home.wrap} ${s.coverage}`} id="coverage" aria-labelledby="coverage-title">
        <h2 id="coverage-title">What’s covered?</h2>
        <p>Before installation, connect and power on each part with the protective film still in place. Keep the QC labels intact.</p>
        <div className={s.comparison}>
          <div>
            <h3>Covered</h3>
            <ul>
              {COVERED.map(item => <li key={item}><Check aria-hidden />{item}</li>)}
            </ul>
          </div>
          <div>
            <h3>Not covered</h3>
            <ul>
              {NOT_COVERED.map(item => <li key={item}><X aria-hidden />{item}</li>)}
            </ul>
          </div>
        </div>
        <details className={s.models}>
          <summary>Screen coverage by model <ChevronDown aria-hidden /></summary>
          <p>
            Every screen grade carries 12 months of coverage from receipt for manufacturing and functional defects.
            This includes IC Transplanted assemblies with the original IC reballed onto a refurbished panel.
          </p>
          <table>
            <caption className="sr-only">Selected iPhone screens covered for 12 months from receipt</caption>
            <thead>
              <tr><th scope="col">Model</th><th scope="col">Grade</th><th scope="col">Size</th></tr>
            </thead>
            <tbody>
              {MODEL_ROWS.map(([model, grade, size]) => (
                <tr key={model + grade}>
                  <th scope="row">{model}</th>
                  <td>{grade}</td>
                  <td>{size}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/products/screens" className={home.quietLink}>Browse all screens <ArrowUpRight aria-hidden /></Link>
        </details>
      </section>

      <section className={s.claim} id="claim" aria-labelledby="claim-title">
        <div className={`${home.wrap} ${s.split}`}>
          <div>
            <h2 id="claim-title">How to file an RMA claim</h2>
            <Link href="/contact" className={home.quietLink}>Contact order support <ArrowUpRight aria-hidden /></Link>
          </div>
          <ol>
            {RMA_STEPS.map(({ title, text }, i) => (
              <li key={title}>
                <span aria-hidden>0{i + 1}</span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${home.wrap} ${s.inspection}`} aria-labelledby="inspection-title">
        <h2 id="inspection-title">Before your parts ship</h2>
        <div className={s.photos}>
          {trustPhotos.map(photo => (
            <figure key={photo.image}>
              <Image src={photo.image} alt={photo.alt} width={1600} height={1200}
                sizes="(max-width: 650px) 89vw, (max-width: 1600px) 30vw, 450px" />
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={`${home.wrap} ${s.split} ${s.questions}`} aria-labelledby="questions-title">
        <h2 id="questions-title">Warranty questions</h2>
        <div>
          {FAQ.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}<Plus aria-hidden /></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={s.quote} aria-labelledby="quote-title">
        <div className={home.wrap}>
          <div>
            <h2 id="quote-title">Planning your next order<span>?</span></h2>
            <p>Send a parts list to check prices, stock and shipping.</p>
          </div>
          <div className={`${home.row} ${home.actions} ${s.actions}`}>
            <Link href="/wholesale-inquiry" className={home.action}>Request a quote <ArrowRight aria-hidden /></Link>
            <Link href="/products" className={home.quietLink}>Browse products <ArrowUpRight aria-hidden /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
