'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import { StoreCategories, StoreHeader } from './StoreNavigation';
import s from './home-catalog.module.css';

type Family = { name: string; href: string; icon: string };
type Price = { model: string; category: string; spec: string; amounts: number[] };
type Props = {
  families: Family[];
  prices: Price[];
  checked: string;
  guides: ReactNode;
  logo: ReactNode;
  assembly: ReactNode;
  children: ReactNode;
};

const normalize = (v: string) => v.toLowerCase().replace(/[\s,./_-]/g, '');
const partName = (part: Price) => `${part.model} ${part.spec} ${part.category}`;
const formUrl = '/wholesale-inquiry#quote-form';

export default function HomeCatalog({ families, prices, checked, guides, logo, assembly, children }: Props) {
  const [tip, setTip] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [copyStatus, setCopyStatus] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = prices.filter(row => partName(row) in quantities);
  const list = selected.map(row => `${partName(row)} × ${quantities[partName(row)]} pcs`);
  const terms = query.trim().split(/\s+/).map(normalize);
  const matches = prices.filter(row => {
    const description = normalize(`${partName(row)} ${row.category === 'Screen' ? 'screens display assembly' : 'batteries'}`);
    return (!category || row.category === category) && terms.every(term => description.includes(term));
  });

  useEffect(() => {
    if (!tip) return;
    function dismiss(event: Event) {
      if (!(event.target instanceof Element) || !event.target.closest('figure [data-toggle]')) {
        setTip('');
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setTip('');
      }
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', dismiss);
      document.removeEventListener('keydown', onKey);
    };
  }, [tip]);

  function filter(value = '') {
    setCategory(value);
    setQuery('');
  }

  function update(name: string, value?: string) {
    setCopyStatus('');
    setQuantities(prev => {
      const next = { ...prev };
      if (value === undefined) delete next[name];
      else next[name] = value;
      return next;
    });
  }

  function review() {
    setCopyStatus('');
    dialog.current?.showModal();
  }

  function quote(label: string, eventLabel: string, className = s.action) {
    return selected.length ? (
      <button className={className} onClick={review}>
        {label === 'Request a quote' ? `Parts list (${selected.length})` : 'Review parts list'} <ArrowUpRight aria-hidden />
      </button>
    ) : (
      <Link className={className} href={formUrl} prefetch={false} onClick={() => {
        const event_label = eventLabel === 'Header' ? (window.innerWidth <= 960 ? 'Header Mobile' : 'Header Desktop') : eventLabel;
        trackEvent('quote_cta_click', { event_label });
      }}>
        {label} <ArrowUpRight aria-hidden />
      </Link>
    );
  }

  async function copyParts() {
    if (!dialog.current?.querySelector('form')?.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(list.join('\n'));
      setCopyStatus('List copied.');
    } catch {
      setCopyStatus('Select and copy the list below.');
    }
  }

  return (
    <>
      <StoreHeader families={families} logo={logo} quote={quote('Request a quote', 'Header')}
        onReset={filter} onSearch={() => {
          filter();
          document.getElementById('catalog')?.scrollIntoView();
          search.current?.focus({ preventScroll: true });
        }} />
      <main>
        <section className={s.showcase}>
          <div className={`${s.stage} ${s.wrap}`}>
            <div className={s.copy}>
              <div className={s.eyebrow}>Shenzhen, China</div>
              <h1>Wholesale phone<br />repair parts<span>.</span></h1>
              <p className={s.summary}>Screens, batteries and small parts for repair shops and distributors. Compare grades and volume pricing.</p>
              <div className={`${s.row} ${s.actions}`}>
                {quote('Send a parts list', 'Home Hero CTA')}
                <a className={s.quietLink} href="#catalog" onClick={() => filter()}>Browse catalog <ArrowDown aria-hidden /></a>
              </div>
            </div>
            <figure className={s.render} aria-label="Concept illustration of a display assembly">
              {assembly}
              {[
                ['Cover glass', 'The outer layer protects the display. Check the glass and frame fit for each model.', s.one],
                ['Flex cable', 'Match the ribbon connector and flex layout to the exact phone model.', s.two],
              ].map(([name, text, position]) => (
                <button key={name} className={`${s.call} ${position}`} data-toggle aria-expanded={tip === name}
                  onClick={() => { setTip(tip === name ? '' : name); }}>
                  {name}<span className={s.caption}>{text}</span>
                </button>
              ))}
            </figure>
          </div>
        </section>
        <StoreCategories families={families} filter={filter} />
        <section id="catalog" className={`${s.wrap} ${s.market}`} aria-label="Featured wholesale prices">
          <div className={s.heading}>
            <h2 id="featured-prices">Featured wholesale prices</h2>
            <div className={`${s.row} ${s.filters}`}>
              <label className={s.query}>
                <Search aria-hidden />
                <input type="search" ref={search} value={query} onChange={event => setQuery(event.target.value)}
                  placeholder="Model or grade" aria-label="Search model or grade" autoComplete="off" />
              </label>
              <label className={s.select}>
                <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
                  <option value="">All categories</option>
                  <option value="Screen">Screens</option>
                  <option value="Battery">Batteries</option>
                </select>
                <ChevronDown aria-hidden />
              </label>
            </div>
          </div>
          <table className={s.table} aria-label="Wholesale unit prices in US dollars">
            <thead>
              <tr>
                <th>Model / Part</th><th>Specification</th>
                <th>10+ pcs</th><th>50+ pcs</th><th>200+ pcs</th><th>Quote list</th>
              </tr>
            </thead>
            <tbody>
              {matches.map(row => {
                const name = partName(row);
                const added = name in quantities;
                return (
                  <tr key={name}>
                    <th scope="row" className={s.item}>
                      {row.model}<small>{row.category === 'Screen' ? 'Display assembly' : 'Battery'}</small>
                    </th>
                    <td className={s.spec}>{row.spec}</td>
                    {row.amounts.map((value, index) => (
                      <td key={index} className={s.number}>
                        <small>{[10, 50, 200][index]}+ pcs</small>${value.toFixed(2)}
                      </td>
                    ))}
                    <td>
                      <button className={s.add} aria-pressed={added} aria-label={`${added ? 'Remove' : 'Add'} ${name}`}
                        onClick={() => update(name, added ? undefined : row.category === 'Battery' ? '20' : '10')}>
                        {added ? <Check aria-hidden /> : <Plus aria-hidden />} {added ? 'Added' : 'Add'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <span className="sr-only" role="status">{matches.length} matching parts. {selected.length} selected.</span>
          {matches.length === 0 && (
            <div className={s.empty}>
              <h3>No matching parts in this selection</h3>
              <p className={s.fine}>Send the model and quantity for a custom quote.</p>
              <button className={s.textbutton} onClick={() => filter()}>Clear filters</button>
              <Link className={s.textbutton} href={formUrl} prefetch={false}>Request a quote</Link>
            </div>
          )}
          <div className={s.footnote}>
            <p className={s.fine}>USD per unit · Checked {checked}. Battery-only orders start at 20 pcs.
              Mixed orders with screens start at 10 pcs.</p>
            <Link className={s.quietLink} prefetch={false}
              href={category === 'Screen' ? '/products/screens' : category === 'Battery' ? '/products/batteries' : '/products'}>
              {category === 'Screen' ? 'All screens' : category === 'Battery' ? 'All batteries' : 'Full catalog'} <ArrowRight aria-hidden />
            </Link>
          </div>
          {selected.length > 0 && (
            <div className={s.listbar}>
              <b>{selected.length} {selected.length === 1 ? 'part' : 'parts'} selected</b>
              <button className={s.action} onClick={review}>Review parts list <ArrowRight aria-hidden /></button>
            </div>
          )}
        </section>
        {children}
        <section className={`${s.wrap} ${s.guides}`} aria-label="Buying guides">
          <div>
            <h2>Buying guides</h2>
            {quote('Request a quote', 'Home Bottom CTA', s.quietLink)}
          </div>
          <div>{guides}</div>
        </section>
      </main>
      <dialog ref={dialog} className={s.request} aria-labelledby="quote-title" onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <form action={formUrl} method="get" onSubmit={() => {
          trackEvent('quote_cta_click', { event_label: 'Home Fast Stock CTA' });
        }}>
          <div className={s.mhead}>
            <h2 id="quote-title">Your parts list</h2>
            <button className={s.close} type="button" aria-label="Close list" onClick={() => dialog.current?.close()}>
              <X aria-hidden />
            </button>
          </div>
          {selected.map(row => {
            const name = partName(row);
            return (
              <div className={s.listrow} key={name}>
                <div><b>{row.model}</b><small>{row.category} · {row.spec}</small></div>
                <div className={s.row}>
                  <input aria-label={`Quantity for ${name}`} type="number" min="1" step="1" required
                    value={quantities[name]} onChange={event => update(name, event.target.value)} />
                  <button type="button" aria-label={`Remove ${name} from list`} onClick={() => {
                    update(name);
                    if (selected.length === 1) dialog.current?.close();
                  }}><X aria-hidden /></button>
                </div>
              </div>
            );
          })}
          <input type="hidden" name="product" value={list.join(' · ')} />
          <p className={s.fine}>Quantities in pieces. You can add other models and instructions on the inquiry form.</p>
          <button className={s.action} type="submit">Continue to inquiry <ArrowRight aria-hidden /></button>
          <button className={s.textbutton} type="button" onClick={copyParts}>Copy list</button>
          <p className={s.fine} role="status">{copyStatus}</p>
          {copyStatus.startsWith('Select') && <textarea readOnly aria-label="Parts to copy" value={list.join('\n')} />}
        </form>
      </dialog>
    </>
  );
}
