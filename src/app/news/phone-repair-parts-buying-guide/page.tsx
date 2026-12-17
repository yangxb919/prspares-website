import Link from 'next/link';
import { ReportContents, ReportHero } from '../ReportHero';
import s from '../reports.module.css';
import fs from 'fs';
import path from 'path';

// Static, script-free migration (English only)
// No <script>, no inline events, no inline styles.

export const metadata = {
  title: 'Phone Repair Parts Buying Guide',
  description:
    'How to select, verify quality, and source phone repair parts across screens, batteries, and camera modules with practical QA and sourcing tips.',
};

export default function PhoneRepairPartsBuyingGuidePage() {
  const baseDir = path.join(process.cwd(), 'src', 'app', 'news', 'phone-repair-parts-buying-guide');
  const enPath = path.join(baseDir, 'sanitized.en.html');
  const zhPath = path.join(baseDir, 'sanitized.html');
  const pick = fs.existsSync(enPath) ? enPath : zhPath;
  const sanitizedRaw = fs.existsSync(pick) ? fs.readFileSync(pick, 'utf8') : '';
  // Remove non-body decorative sections from source (navbar/hero) to match requested view
  const sanitizedHtml = sanitizedRaw
    // strip top navbar
    .replace(/<nav[^>]*class=["'][^"']*\bnavbar\b[^"']*["'][\s\S]*?<\/nav>/gi, '')
    // strip hero section
    .replace(/<section[^>]*class=["'][^"']*\bhero\b[^"']*["'][\s\S]*?<\/section>/gi, '')
    .replace('src="/images/news/repair-market-overview.jpg" alt="Mobile phone repair accessories market overview"', 'src="/hero/about/inspection.webp" alt="A technician checking parts at the repair bench"')
    // Leave unavailable comparison images and the orphaned caption out of this archived guide.
    .replace(/<img src="\/images\/news\/original-vs-third-party-battery\.jpg"[^>]*>\s*<p[^>]*>[^<]*<\/p>/gi, '')
    .replace(/<img src="\/images\/news\/fake-parts-identification\.jpg"[^>]*>/gi, '')
    .replace(/<img /gi, '<img loading="lazy" decoding="async" ');
  return (
    <main className={s.reports}>
      <ReportHero path="/news/phone-repair-parts-buying-guide" title="Phone Repair Parts Buying Guide"
        summary="Practical guidance for selecting screens, batteries, and camera modules — from key specs and compatibility checks to supplier vetting, batch QA, pricing, and warranties." />

      <div className={s.wrap}>
        <div className={s.reading}>
          <ReportContents>
            <a href="#introduction">Overview</a>
            <a href="#screen-parts">Screen Assemblies</a>
            <a href="#battery-parts">Batteries</a>
            <a href="#camera-parts">Cameras & Sensors</a>
            <a href="#comparison">OEM vs Compatible</a>
            <a href="#pricing">Pricing Factors</a>
            <a href="#suppliers">Recommended Suppliers</a>
            <a href="#guide">Pitfalls to Avoid</a>
          </ReportContents>

          <div className={s.content}>
            {/* Inject sanitized full body (footer removed) */}
            <section className={s.guide}>
              <div dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
            </section>

            {/* CTA (footer) */}
            <section className={s.cta}>
              <div className="text-center max-w-3xl mx-auto">
                <h3 className="text-2xl md:text-3xl font-bold mb-3">Ready to source with confidence?</h3>
                <p className="opacity-90 mb-6">Get model compatibility lists and QA templates tailored to your needs.</p>
                <Link href="/products" className="inline-flex px-6 py-3 bg-white text-emerald-700 rounded-lg font-semibold hover:bg-gray-100">Browse Catalog</Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
