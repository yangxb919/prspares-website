import type { Metadata } from 'next';
import { ArrowUp, ChevronDown, List } from 'lucide-react';
import home from '../home-catalog.module.css';
import s from './privacy.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy - PRSPARES',
  description: 'Learn how PRSPARES collects, uses, and protects your personal data.',
  alternates: {
    canonical: '/privacy-policy',
  },
};

const sections = [
  {
    id: 'collection',
    title: 'Information We Collect',
    text: 'We may collect contact details (name, email, phone), business details, inquiry content, and technical data such as device information and IP address when you use our website.',
  },
  {
    id: 'use',
    title: 'How We Use Your Information',
    text: 'We use your information to respond to inquiries, provide quotations, deliver support, improve website performance, and send service updates or marketing messages where permitted.',
  },
  {
    id: 'sharing',
    title: 'Data Sharing',
    text: 'We do not sell personal information. We may share data with trusted service providers (e.g., hosting, analytics, email delivery) strictly for operating our business and website.',
  },
  {
    id: 'cookies',
    title: 'Cookies and Analytics',
    text: 'We use cookies and similar technologies to understand traffic and improve user experience. You can manage cookie preferences in your browser settings.',
  },
  {
    id: 'security',
    title: 'Data Security',
    text: 'We apply reasonable technical and organizational measures to protect your information. No internet transmission or storage method can be guaranteed 100% secure.',
  },
  {
    id: 'rights',
    title: 'Your Rights',
    text: 'Depending on your location, you may have rights to access, correct, or delete your personal data, and to object to certain processing activities.',
  },
  {
    id: 'contact',
    title: 'Contact Us',
    text: <>For privacy-related questions, contact us at{' '}
      <a href="mailto:service.team@phonerepairspares.com">service.team@phonerepairspares.com</a>.</>,
  },
];

export default function PrivacyPolicyPage() {
  const contents = (
    <ol>
      {sections.map(({ id, title }, i) => (
        <li key={id}><a href={`#${id}`}><span>0{i + 1}</span>{title}</a></li>
      ))}
    </ol>
  );

  return (
    <main className={home.home} id="privacy-policy">
      <section className={s.hero} aria-labelledby="policy-title">
        <div className={`${home.wrap} ${s.stage}`}>
          <div className={s.heading}>
            <div className={home.eyebrow}>Legal</div>
            <h1 id="policy-title">Privacy Policy<span>.</span></h1>
            <p>Last updated <time dateTime="2026-02-26">February 26, 2026</time></p>
          </div>
          <svg className={s.circuit} viewBox="0 0 610 240" aria-hidden="true" fill="none" stroke="currentColor">
            <defs>
              <pattern id="privacy-dot" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="currentColor" stroke="none" />
              </pattern>
              <g id="privacy-traces" strokeLinejoin="round">
                <path d="M0 12h148l52 52h34l32 32h42M65 120h243M87 193h100l49-49h72M200 223h26l55-55h27" />
                <path d="M23 93h134l27 27M108 157h58l37-37M284 0v32l43 43M244 0v14l30 30" opacity=".55" />
                <circle cx="65" cy="120" r="3" /><circle cx="200" cy="223" r="3" />
                <circle cx="87" cy="193" r="3" /><circle cx="274" cy="44" r="3" />
              </g>
            </defs>
            <rect width="610" height="240" fill="url(#privacy-dot)" stroke="none" opacity=".15" />
            <g opacity=".38">
              <use href="#privacy-traces" />
              <use href="#privacy-traces" transform="translate(726 0) scale(-1 1)" />
            </g>
            <g strokeWidth="2" strokeLinejoin="round">
              <path d="M329 96V76a34 34 0 1 1 68 0v20h-10V76a24 24 0 1 0-48 0v20Z" />
              <rect x="308" y="96" width="110" height="88" rx="11" fill="#11251c" />
              <circle cx="363" cy="134" r="8" />
              <path d="M363 142v13" strokeWidth="4" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </section>

      <div className={`${home.wrap} ${s.body}`}>
        <nav aria-label="Privacy policy sections" className={s.index}>
          <div>
            <h2>On this page</h2>
            {contents}
          </div>
          <details>
            <summary><List aria-hidden />On this page<ChevronDown aria-hidden /></summary>
            {contents}
          </details>
        </nav>
        <div className={s.terms}>
          {sections.map(({ id, title, text }, i) => (
            <section key={id} id={id} aria-labelledby={`heading-${id}`}>
              <h2 id={`heading-${id}`}><span>0{i + 1}</span>{title}</h2>
              <p>{text}</p>
            </section>
          ))}
          <a href="#privacy-policy" className={home.quietLink}>Back to top <ArrowUp aria-hidden /></a>
        </div>
      </div>
    </main>
  );
}
