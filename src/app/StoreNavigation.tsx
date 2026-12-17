'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import s from './home-catalog.module.css';

type Family = { name: string; href: string; icon: string };

const categoryPhotos: Record<string, string> = {
  screens: '16-pro-max-oled',
  batteries: '15-pro-max-battery',
  smallParts: '16-pro-max-rear-camera',
  tools: 'precision-driver-set',
  tabletWatch: 'galaxy-tab-display',
};

const links = [
  { name: 'Screen grades', href: '#quality' },
  { name: 'Sourcing guides', href: '/blog' },
  { name: 'About us', href: '/about' },
  { name: 'Contact', href: '/contact' },
];

const categoryLabels: Record<string, { label: ReactNode; detail: string; filter?: string }> = {
  '/products/screens': { label: 'Screens', detail: 'OLED & LCD', filter: 'Screen' },
  '/products/batteries': { label: 'Batteries', detail: 'Phone batteries', filter: 'Battery' },
  '/products/small-parts': { label: 'Small parts', detail: 'Cameras & flex cables' },
  '/products/repair-tools': { label: <><span className={s.fwide}>IC &amp; </span>Tools</>, detail: 'Bench equipment' },
  '/products/tablet-watch': { label: <>Tablet<span className={s.fwide}> &amp; Watch</span></>, detail: 'Displays & batteries' },
};

export function HomeWordmark({ loading }: { loading: 'eager' | 'lazy' }) {
  const image = {
    src: '/hero/prspares-wordmark.webp', width: 460, height: 131, loading,
    sizes: '(max-width: 740px) 128px, 159px', quality: 85,
  };
  return (
    <>
      <Image {...image} alt="PRSPARES" />
      <Image {...image} className={s.wordmarkText} alt="" />
    </>
  );
}

export function StoreHeader({ families, logo, quote, onSearch, onReset }: {
  families: Family[];
  logo: ReactNode;
  quote?: ReactNode;
  onSearch?: () => void;
  onReset?: () => void;
}) {
  const [menu, setMenu] = useState<'products' | 'mobile' | null>(null);
  const close = () => setMenu(null);

  useEffect(() => {
    if (!menu) return;
    function dismiss(event: Event) {
      if (!(event.target instanceof Element) || !event.target.closest('header [data-toggle]')) {
        setMenu(null);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (menu) document.querySelector<HTMLButtonElement>(`[aria-controls="home-${menu}"]`)?.focus();
        setMenu(null);
      }
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', dismiss);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const catalogLinks = [{ name: 'All products', href: '/products' }, ...families].map(({ href, name }) => (
    <Link href={href} key={href} onClick={close} prefetch={false}>{name} <ArrowUpRight aria-hidden /></Link>
  ));
  const navLinks = links.map(({ href, name }) => (
    <Link key={href} onClick={close} href={!onSearch && href === '#quality' ? '/products/screens-grade-guide' : href} prefetch={false}>{name}</Link>
  ));

  return (
    <header className={s.bar}>
      <div className={`${s.wrap} ${s.top}`}>
        {logo}
        <nav aria-label="Primary" className={s.links}>
          <div className={s.nav}>
            <button data-toggle aria-expanded={menu === 'products'} aria-controls="home-products"
              onClick={() => setMenu(menu === 'products' ? null : 'products')}>
              Products <ChevronDown aria-hidden />
            </button>
            <div id="home-products" className={s.menu} hidden={menu !== 'products'}>{catalogLinks}</div>
          </div>
          {navLinks}
        </nav>
        <div className={`${s.topright} ${s.row}`}>
          {onSearch ? (
            <button className={s.searchBtn} aria-label="Search parts" onClick={onSearch}><Search aria-hidden /></button>
          ) : (
            <Link className={s.searchBtn} aria-label="Search parts" href="/products#search-parts" onClick={event => {
              close();
              const input = document.getElementById('search-parts');
              if (input) {
                event.preventDefault();
                input.scrollIntoView({ block: 'center' });
                input.focus({ preventScroll: true });
              }
            }}><Search aria-hidden /></Link>
          )}
          {quote ?? (
            <Link className={s.action} href="/wholesale-inquiry#quote-form" prefetch={false} onClick={() => {
              close();
              trackEvent('quote_cta_click', { event_label: window.innerWidth <= 960 ? 'Header Mobile' : 'Header Desktop' });
            }}>Request a quote <ArrowUpRight aria-hidden /></Link>
          )}
          <button className={s.burger} data-toggle aria-label="Toggle menu" aria-expanded={menu === 'mobile'}
            aria-controls="home-mobile" onClick={() => setMenu(menu === 'mobile' ? null : 'mobile')}>
            {menu === 'mobile' ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
        <nav className={s.mobilemenu} id="home-mobile" aria-label="Mobile" hidden={menu !== 'mobile'}>
          <Link href={onSearch ? '#catalog' : '/products#featured-prices'} onClick={() => { close(); onReset?.(); }}>
            Featured prices <ArrowDown aria-hidden />
          </Link>
          {catalogLinks}
          {navLinks}
        </nav>
      </div>
    </header>
  );
}

export function StoreCategories({ families, filter, active }: {
  families: Family[];
  filter?: (value: string) => void;
  active?: string;
}) {
  return (
    <section className={s.families} aria-label="Browse by category">
      <div className={`${s.wrap} ${s.familyrow}`}>
        {families.map(({ href, name, icon }) => {
          const entry = categoryLabels[href];
          const photo = categoryPhotos[icon];
          return (
            <Link key={href} className={s.family} aria-current={active === href ? 'location' : undefined}
              href={filter && entry?.filter ? '#catalog' : href} prefetch={false}
              onClick={() => { if (entry?.filter) filter?.(entry.filter); }}>
              <span aria-hidden="true" className={s.partPhoto} data-part={icon}>
                {photo && <Image src={`/images/catalog-parts/${photo}.webp`} alt="" width={384} height={384}
                  sizes="(max-width: 960px) 48px, clamp(50px, 4.35vw, 70px)" quality={82} />}
                {icon === 'tabletWatch' && <Image src="/images/catalog-parts/galaxy-watch-display.webp" alt=""
                  width={384} height={384} sizes="(max-width: 960px) 25px, 37px" quality={82} />}
              </span>
              <span>{entry?.label ?? name}<small>{entry?.detail}</small></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
