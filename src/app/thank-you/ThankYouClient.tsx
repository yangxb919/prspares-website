'use client';
import Link from 'next/link';
import Image from 'next/image';
import Script from 'next/script';
import { Check, ArrowRight, ArrowUpRight, Mail, Phone } from 'lucide-react';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trackEvent } from '@/lib/analytics';
import home from '../home-catalog.module.css';
import s from './thank-you.module.css';

export default function ThankYouClient() {
  const searchParams = useSearchParams();
  // Permit 'en' | 'id' | 'th' from ?lang= query — set by SEA wholesale pages on submit.
  const rawLang = searchParams?.get('lang') ?? '';
  const lang = ['id', 'th', 'en'].includes(rawLang) ? rawLang : 'en';
  const pageType = lang === 'id' || lang === 'th' ? 'sea_wholesale' : 'default';

  useEffect(() => {
    // Track thank-you page view via trackEvent (NOT direct dataLayer push).
    // Going through trackEvent ensures this event uses the same engagement
    // gates as generate_lead, so funnel counts can be compared apples to
    // apples. Previously bot traffic that bypassed the form (deep links to
    // /thank-you, prefetches, etc.) inflated thank_you_page_view independent
    // of generate_lead — hence the 54 vs 57 reverse delta that Codex flagged.
    window.dataLayer = window.dataLayer || [];
    trackEvent('thank_you_page_view', {
      page_path: '/thank-you',
      lang,
      page_type: pageType,
    });

    // Google Ads conversion tracking — via GTM dataLayer
    // (Kept for forward-compatibility with future GTM container config; gtag
    //  de-dupes same send_to within 30s, so the inline gtag fallback below is
    //  the actual transport today.)
    window.dataLayer.push({
      event: 'ads_conversion',
      send_to: 'AW-18045108063/Ev3VCLzXwZAcEN_-yZxD',
      value: 725.0,
      currency: 'CNY',
      lang,
      page_type: pageType,
    });
  }, [lang, pageType]);

  return (
    <>
      {/* Inline gtag fallback for Google Ads WEBPAGE_CODELESS conversion
          (id 7550823356 "提交潜在客户表单"). GTM container is loaded site-wide
          via layout.tsx but currently has no tag bound to send Ads conversions,
          so we fire gtag directly here. Auto-tagging is enabled at account
          level, so GCLID is preserved through the URL. */}
      <Script
        id="aw-gtag-loader"
        src="https://www.googletagmanager.com/gtag/js?id=AW-18045108063"
        strategy="afterInteractive"
      />
      <Script id="aw-gtag-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'AW-18045108063');
          gtag('event', 'conversion', {
            'send_to': 'AW-18045108063/Ev3VCLzXwZAcEN_-yZxD',
            'value': 725.0,
            'currency': 'CNY'
          });
        `}
      </Script>
      <main className={home.home}>
        <section className={s.hero} aria-labelledby="thank-you">
          <div className={`${home.wrap} ${s.stage}`}>
            <div className={s.scene}>
              <Image src="/hero/about/shenzhen.webp" alt="" fill priority
                sizes="(max-width: 690px) 100vw, (max-width: 2050px) 64vw, 1320px" />
            </div>
            <div className={s.message}>
              <p className={s.status}><Check aria-hidden /> Inquiry received</p>
              <h1 id="thank-you">Thank you<span>.</span></h1>
              <p className={s.response}>Our team will review your inquiry and reply by email within <strong>24 hours</strong>.</p>
              <div className={`${home.row} ${home.actions} ${s.actions}`}>
                <Link href="/products" className={home.action}>Browse products <ArrowRight aria-hidden /></Link>
                <Link href="/" className={home.quietLink}>Back to home <ArrowUpRight aria-hidden /></Link>
              </div>
            </div>
          </div>
        </section>

        <div className={`${home.wrap} ${s.followUp}`}>
          <section aria-labelledby="email">
            <Mail aria-hidden />
            <div>
              <h2 id="email">Check your inbox</h2>
              <p>Look for a confirmation email with your inquiry details. If you don’t see it, check your spam folder.</p>
            </div>
          </section>
          <section aria-labelledby="phone">
            <Phone aria-hidden />
            <div>
              <h2 id="phone">Need help sooner?</h2>
              <a href="tel:+8618312589439">+86 183 1258 9439 <ArrowUpRight aria-hidden /></a>
              <p>Mon–Fri, 09:00–18:00 · Shenzhen time (UTC+8)</p>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
