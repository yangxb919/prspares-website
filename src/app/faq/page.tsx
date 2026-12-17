import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import JsonLd from '@/components/JsonLd';
import FaqBrowser, { type Topic } from './FaqBrowser';
import s from './faq.module.css';

const SITE = 'https://www.phonerepairspares.com';
const metaTitle = 'PRSPARES Official FAQ — Catalog, MOQ, Warranty, Payment & Shipping';
const metaDescription =
  'Find PRSPARES order minimums, wholesale pricing, screen grades, payment details, delivery estimates and warranty terms for phone repair parts.';

export const metadata: Metadata = {
  title: metaTitle,
  description: metaDescription,
  keywords:
    'prspares faq, prspares moq, prspares warranty, prspares payment terms, phone parts wholesale faq, shenzhen phone parts supplier faq',
  openGraph: {
    title: metaTitle,
    description: metaDescription,
    type: 'website',
    url: '/faq',
    images: [{ url: '/PRSPARES1.png', width: 1200, height: 630, alt: 'PRSPARES Official FAQ' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: metaTitle,
    description: metaDescription,
    images: ['/PRSPARES1.png'],
  },
  alternates: { canonical: '/faq' },
};

const topics: Topic[] = [
  {
    id: 'ordering', title: 'Ordering & pricing', icon: 'ClipboardList',
    items: [
      {
        id: 'minimum-order', question: "What is the minimum order quantity?",
        answer: "An order that includes screens starts at **10 pieces in total**. You can mix models, grades and part types. There’s no minimum per model.",
        terms: 'MOQ minimums quantities mixed orders single category per model pieces pcs screen battery batteries small parts repair tools 5 10 20',
        minimums: { Screens: 10, 'Batteries or small parts': 20, 'Repair tools': 5 },
      },
      {
        id: 'request-quote', question: "How do I get a wholesale quote?",
        answer: "Send the models, part names, grades, quantities and delivery country in one list. Your quote will show stock availability, unit prices and lead times.",
        terms: 'RFQ parts list inquiry bulk estimate quotation list order purchasing how to order',
        link: { label: 'Request a quote', href: '/wholesale-inquiry' },
      },
      {
        id: 'pricing', question: "How do volume prices work?",
        answer: "Selected items show unit prices for **10+, 50+ and 200+ pieces**. For a mixed order of at least 10 pieces that includes screens, the 10+ tier applies to each line. We confirm your final tier and price in writing.",
        terms: 'wholesale price breaks discounts tiers mix quantity 10 50 200',
      },
      {
        id: 'price-missing', question: "Why do some parts have no listed price?",
        answer: "We publish prices for selected models and grades. For other parts, send us the model and quantity so we can check stock, available grades and current pricing.",
        terms: 'catalogue catalog cost rates pricing quote request only',
        link: { label: 'Browse products', href: '/products' },
      },
      {
        id: 'compare', question: "How can I compare quotes from different suppliers?",
        answer: "Ask each supplier to quote the same part, grade, quantity and destination. Compare stock, dispatch dates, warranty terms and the full cost including freight.",
        terms: 'suppliers china quotes comparison landed costs',
      },
    ],
  },
  {
    id: 'quality', title: 'Products & quality', icon: 'ScanLine',
    items: [
      {
        id: 'parts', question: "Which parts can I order?",
        answer: "We supply phone screens, batteries, cameras, charging ports, flex cables, IC chips and repair tools, plus parts for tablets and smartwatches. Send a model list to check availability.",
        terms: 'product catalog range brands iPhone Samsung iPad watch spares',
        link: { label: 'Explore the catalog', href: '/products' },
      },
      {
        id: 'screen-grades', question: "What’s the difference between iPhone screen grades?",
        answer: "**Original** uses a refurbished original panel with new glass. **Soft OLED** uses a flexible aftermarket OLED panel. **Hard OLED** uses a rigid one. **Incell** uses an aftermarket LCD panel. Check which grades are available for your model.",
        terms: 'replacement display refurbished OEM LCD options genuine soft hard oled',
        link: { label: 'Compare screen grades', href: '/products/screens-grade-guide' },
      },
      {
        id: 'quality-control', question: "How are parts checked before shipping?",
        answer: "We inspect incoming parts by batch. For screens, we check display quality, touch response and fit. For batteries, we check capacity, voltage and the control IC.",
        terms: 'QC quality control inspection testing defect test battery',
      },
    ],
  },
  {
    id: 'payment', title: 'Payment', icon: 'Landmark',
    items: [
      {
        id: 'payment-methods', question: "Which payment methods do you accept?",
        answer: "We accept **bank transfer (T/T) only**. Use the payment instructions on the proforma invoice issued for your order.",
        terms: 'payment method wire bank account TT T/T pay transfer',
      },
      {
        id: 'invoice', question: "What should I check on the proforma invoice?",
        answer: "Match each model, grade, quantity and unit price to your quote. Check the beneficiary details, stock, freight, courier and dispatch date before sending payment. Contact us if anything differs.",
        terms: 'PI invoice deposit quotation details',
        link: { label: 'Contact our team', href: '/contact' },
      },
    ],
  },
  {
    id: 'shipping', title: 'Shipping', icon: 'Truck',
    items: [
      {
        id: 'delivery', question: "Which couriers do you use and how long does delivery take?",
        answer: "We test and dispatch orders the day after payment arrives. We ship by **DHL, FedEx or UPS**. Express transit typically takes **3–7 days** after dispatch. Timing varies by destination and customs clearance.",
        terms: 'delivery times courier transit express route logistics shipping time 3-7 days lead days',
      },
      {
        id: 'freight', question: "Is shipping included in the listed price?",
        answer: "We quote parts **EXW Shenzhen**. Freight is separate and depends on the destination. Include your delivery country and quantities so we can confirm the shipping cost.",
        terms: 'shipping fee cost postage freight incoterms prices rates charges how much shipping cost delivery charges',
      },
      {
        id: 'battery-shipping', question: "Can you ship batteries with other parts?",
        answer: "Include the battery models, quantities and delivery country in your inquiry. We’ll check the available shipping routes and packing requirements for your order before confirming the quote.",
        terms: 'lithium battery transport shipment batteries mixed order shipping',
        link: { label: 'Ask about a shipment', href: '/wholesale-inquiry' },
      },
    ],
  },
  {
    id: 'warranty', title: 'Warranty & returns', icon: 'ShieldCheck',
    items: [
      {
        id: 'coverage', question: "How long is the warranty?",
        answer: "Coverage starts when you receive the goods. Screens of all grades, standard batteries and small parts carry a **12-month warranty**. Tools and zero-cycle diagnostic batteries carry a **30-day warranty**. Zero-cycle diagnostic batteries can be returned or exchanged within those 30 days.",
        terms: 'RMA returns 12 months 30 days repair tools standard battery exchange 0 cycle',
        link: { label: 'Read the warranty policy', href: '/warranty-and-rma' },
      },
      {
        id: 'before-installation', question: "Should I test parts before installation?",
        answer: "Yes. Test the part with its protective film and QC labels in place before fitting it. Keep the labels intact if you need to make a claim.",
        terms: 'quality test inspect check fitting installing installation labels',
      },
      {
        id: 'exclusions', question: "Which defects are covered?",
        answer: "Coverage includes manufacturing and functional faults, such as a faulty display or touch response. Damage from impact, liquid or installation is excluded, including cracked panels, bent frames and torn flex cables.",
        terms: 'defects damage exclusions screen warranty claim',
      },
      {
        id: 'report-fault', question: "How do I report a faulty part?",
        answer: "Send photos or a short video of the fault with your order or batch number. Report dead-on-arrival (DOA) units **within 7 days of receipt**. For a confirmed covered fault, we send a replacement with your next order or credit that order.",
        terms: 'RMA returns faulty defect damaged dead on arrival DOA return process support evidence after sales claim 7 days',
        link: { label: 'Contact order support', href: '/contact' },
      },
    ],
  },
  {
    id: 'company', title: 'About PRSPARES', icon: 'Building2',
    items: [
      {
        id: 'location', question: "Where is PRSPARES based?",
        answer: "Our office is in Huaqiangbei, Futian District, Shenzhen, China. We source parts directly from suppliers and handle incoming checks, stock, packing and export orders. Ask us for manufacturer details for a specific part.",
        terms: 'address supplier location visit factory factories manufacturing Shenzhen sourcing',
        link: { label: 'View our office details', href: '/contact#office' },
      },
      {
        id: 'verification', question: "How can I verify a supplier before ordering?",
        answer: "Ask for a written quote and compare it with the proforma invoice before payment. Check part numbers, screen grades, stock, freight and warranty terms. On arrival, inspect the parts against your order.",
        terms: 'reliable reliability trust independent verification supplier checks',
        link: { label: 'About PRSPARES', href: '/about' },
      },
      {
        id: 'reviews', question: "Does PRSPARES publish independent customer ratings?",
        answer: "We don’t publish a verified total of independent reviews. You can check the terms for your own order in the written quote and proforma invoice.",
        terms: 'reputation reviews trust ratings testimonials feedback',
      },
    ],
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': `${SITE}/faq#faq`,
  mainEntity: topics.flatMap(({ items }) => items.map(({ question, answer, minimums }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: answer.replaceAll('**', '') + (minimums
        ? ' When ordering a single category: ' + Object.entries(minimums)
          .map(([part, count]) => `${part} ${count} pcs`).join(', ') + '.'
        : ''),
    },
  }))),
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
    { '@type': 'ListItem', position: 2, name: 'FAQ', item: `${SITE}/faq` },
  ],
};

export default function FaqPage() {
  return (
    <main className={s.faq}>
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={faqSchema} />
      <FaqBrowser topics={topics} />
      <section className={s.help} aria-labelledby="help-heading">
        <div className={`${s.wrap} ${s.between}`}>
          <div>
            <h2 id="help-heading">Still have a question<span>?</span></h2>
            <p>Ask our team about a specific part, a shipment or an existing order.</p>
          </div>
          <div className={s.linksOut}>
            <Link className={s.btn} href="/contact">Contact us <ArrowUpRight aria-hidden /></Link>
            <Link className={s.plain} href="/wholesale-inquiry">Request a quote <ArrowRight aria-hidden /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
