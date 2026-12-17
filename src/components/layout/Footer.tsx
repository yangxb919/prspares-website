'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import Image from 'next/image';
import { ArrowRight, ArrowUp, ArrowUpRight, Mail, Phone, MapPin, Check } from 'lucide-react';
import { HomeWordmark } from '@/app/StoreNavigation';
import home from '@/app/home-catalog.module.css';
import s from './footer.module.css';
import { useNewsletterSubscription } from '@/hooks/useNewsletterSubscription';
import Honeypot from '@/components/common/Honeypot';

const productCategoryLinks = [
  { label: 'Screens', href: '/products/screens' },
  { label: 'Screen grade guide', href: '/products/screens-grade-guide' },
  { label: 'Batteries', href: '/products/batteries' },
  { label: 'Small parts', href: '/products/small-parts' },
  { label: 'IC & tools', href: '/products/repair-tools' },
  { label: 'Tablet & Watch', href: '/products/tablet-watch' },
  { label: 'iPhone rear camera', href: '/products/iphone-rear-camera-wholesale' },
  { label: 'iPad battery', href: '/products/ipad-battery-replacement-factory' },
] as const;

const Footer = () => {
  const isHome = usePathname() === '/';
  const {
    email,
    setEmail,
    isSubmitting,
    isSubscribed,
    errorMessage,
    submit: submitNewsletter,
  } = useNewsletterSubscription({ source: 'footer' });

  const honeypotRef = useRef<HTMLInputElement>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    await submitNewsletter(e, { honeypot: honeypotRef.current?.value });
  };

  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <div className={s.columns}>
          <div className={s.brand}>
            <Link href="/" className={home.logo} data-home-logo={isHome || undefined} aria-label="PRSPARES home">
              {isHome ? <HomeWordmark loading="lazy" /> : (
                <Image src="/hero/prspares-wordmark.webp" width={460} height={131} unoptimized alt="PRSPARES" />
              )}
            </Link>
            <address>
              <span><MapPin aria-hidden />Huaqiangbei, Shenzhen, China</span>
              <a href="mailto:service.team@phonerepairspares.com"><Mail aria-hidden />service.team@phonerepairspares.com</a>
              <a href="tel:+8618312589439"><Phone aria-hidden />+86 183 1258 9439</a>
            </address>
          </div>
          <nav aria-label="Product categories">
            <h2><Link href="/products">Products <ArrowUpRight aria-hidden /></Link></h2>
            {productCategoryLinks.map(({ label, href }) => (
              <Link key={href} href={href} prefetch={false}>{label}</Link>
            ))}
          </nav>
          <nav aria-label="Buyer support">
            <h2>Buyer support</h2>
            <Link href="/wholesale-inquiry">Request a quote</Link>
            <Link href="/blog" prefetch={false}>Sourcing guides</Link>
            <Link href="/faq">Wholesale FAQ</Link>
            <Link href="/warranty-and-rma">Warranty &amp; returns</Link>
            <Link href="/about">About us</Link>
            <Link href="/contact">Contact us</Link>
          </nav>
          <div className={s.updates}>
            <h2>Product updates</h2>
            <p>Get new parts and sourcing guides by email.</p>
            {isSubscribed ? (
              <p className={s.success} role="status"><Check aria-hidden />Subscribed!</p>
            ) : (
              <form onSubmit={handleSubscribe} noValidate aria-label="Newsletter">
                <Honeypot ref={honeypotRef} />
                <div className={s.field}>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="Your email" aria-label="Email address for newsletter" autoComplete="email" required />
                  <button type="submit" disabled={isSubmitting} aria-label={isSubmitting ? 'Subscribing' : 'Subscribe'}>
                    <ArrowRight aria-hidden />
                  </button>
                </div>
                {errorMessage && <p role="alert">{errorMessage}</p>}
              </form>
            )}
          </div>
        </div>
        <div className={s.bottom}>
          <p>© {new Date().getFullYear()} PRSPARES Mobile Repair Parts. All rights reserved.</p>
          <Link href="/privacy-policy">Privacy policy</Link>
          <a href="#top">Back to top <ArrowUp aria-hidden /></a>
        </div>
        <p className={s.disclaimer}>
          PRSPARES is an independent B2B parts supplier based in Shenzhen. Apple, iPhone, Samsung and other
          brand names are used only to identify compatible replacement parts. PRSPARES is not affiliated
          with or authorized by these manufacturers.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
