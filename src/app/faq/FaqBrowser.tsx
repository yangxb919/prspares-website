'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft, ArrowUpRight, Building2, Check, ChevronDown, ClipboardList, Landmark,
  LayoutGrid, ListMinus, ListPlus, Minus, Plus, ScanLine, Search, ShieldCheck, Truck, X,
} from 'lucide-react';
import s from './faq.module.css';

const icons = { Building2, ClipboardList, Landmark, ScanLine, ShieldCheck, Truck };

export type Topic = {
  id: string;
  title: string;
  icon: keyof typeof icons;
  items: {
    id: string;
    question: string;
    answer: string;
    terms: string;
    minimums?: Record<string, number>;
    link?: { label: string; href: string };
  }[];
};

function words(text: string) {
  return text.toLowerCase()
    .replace(/\bt\s*\/\s*t\b/g, 'tt')
    .replace(/\bbatteries\b/g, 'battery')
    .replace(/\bshipping\b/g, 'ship')
    .replace(/\b(prices|pricing)\b/g, 'price')
    .split(/[^a-z0-9]+/).filter(Boolean);
}

const exact = /^(moq|rfq|doa|rma|tt|pi|ic|qc|\d+)$/;

function TopicPicker({ topics, current, searching, onPick }: {
  topics: Topic[];
  current: Topic;
  searching: boolean;
  onPick: (topic: Topic) => void;
}) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const picker = useRef<HTMLButtonElement>(null);
  const Icon = open ? LayoutGrid : icons[current.icon];

  useEffect(() => {
    const compact = window.matchMedia('(max-width: 1024px)');
    function onResize() {
      setOpen(false);
      if (nav.current?.contains(document.activeElement)) {
        const next = compact.matches ? picker.current : nav.current.querySelector<HTMLButtonElement>('[aria-pressed=true]');
        next?.focus({ preventScroll: true });
      }
    }
    compact.addEventListener('change', onResize);
    return () => compact.removeEventListener('change', onResize);
  }, []);

  useEffect(() => {
    if (!open || !nav.current) return;
    const box = nav.current.getBoundingClientRect();
    if (box.bottom > window.innerHeight - 12 || box.top < 0) nav.current.scrollIntoView({ block: 'start' });
    function dismiss(event: Event) {
      if (event.target instanceof Element && !nav.current?.contains(event.target)
        && (event.type === 'click' || event.target.matches(':focus-visible'))) setOpen(false);
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('click', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  function onKey(event: KeyboardEvent<HTMLElement>) {
    if (!picker.current?.offsetWidth) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      picker.current.focus({ preventScroll: true });
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-topic]'));
    if (event.target === picker.current) {
      setOpen(true);
      requestAnimationFrame(() => buttons[topics.indexOf(current)]?.focus());
      return;
    }
    const cols = buttons[0].offsetTop === buttons[1].offsetTop ? 2 : 1;
    const delta: Record<string, number> = { ArrowDown: cols, ArrowUp: -cols, ArrowRight: 1, ArrowLeft: -1 };
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (index + delta[event.key] + buttons.length) % buttons.length;
    buttons[next].focus();
  }

  return (
    <nav ref={nav} className={s.topics} aria-label="FAQ topics" onKeyDown={onKey}>
      <h2>Browse topics</h2>
      <button ref={picker} type="button" className={s.pick} id="topic-picker" aria-controls="topic-list"
        aria-expanded={open} onClick={() => setOpen(!open)}
        aria-label={open ? 'Browse topics, close menu' : 'Browse topics, current topic ' + current.title}>
        <span className={s.topicSymbol}><Icon aria-hidden /></span>
        <span id="topic-name">{open ? 'Browse topics' : current.title}</span>
        <span className={s.pointer}><ChevronDown aria-hidden /></span>
      </button>
      <div className={s.choices} id="topic-list">
        {topics.map(topic => {
          const Symbol = icons[topic.icon];
          return (
            <button key={topic.id} type="button" aria-pressed={!searching && topic.id === current.id}
              data-topic={topic.id} aria-controls="answers" onClick={() => {
                setOpen(false);
                onPick(topic);
                if (picker.current?.offsetWidth) picker.current.focus({ preventScroll: true });
                if (nav.current && nav.current.getBoundingClientRect().top < 0) nav.current.scrollIntoView();
              }}>
              <Symbol aria-hidden />{topic.title}
              <span className={s.total}>{topic.items.length}</span>
              <span className={s.check}><Check aria-hidden /></span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default function FaqBrowser({ topics }: { topics: Topic[] }) {
  const [topicId, setTopicId] = useState(topics[0].id);
  const [query, setQuery] = useState('');
  const [toggled, setToggled] = useState<string[]>([]);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);
  const current = topics.find(topic => topic.id === topicId) ?? topics[0];
  const all = useMemo(() => topics.flatMap(topic => topic.items.map(item => ({
    ...item, topic, index: words([topic.title, item.terms, item.question, item.answer].join(' ')),
  }))), [topics]);

  const searching = query.trim().length > 0;
  const keys = words(query);
  const visible = all.filter(item => searching
    ? keys.length > 0 && keys.every(key => exact.test(key) ? item.index.includes(key) : item.index.some(word => word.startsWith(key)))
    : item.topic === current);
  const title = searching ? visible.length + (visible.length === 1 ? ' result' : ' results') : current.title;
  const defaultOpen = (id: string) => searching || id === visible[0]?.id;
  const isOpen = (id: string) => defaultOpen(id) !== toggled.includes(id);
  const expanded = visible.every(item => isOpen(item.id));

  function filter(value: string) {
    setQuery(value);
    setToggled([]);
  }

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]')) return;
      event.preventDefault();
      search.current?.focus();
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  return (
    <>
      <section className={s.hero} aria-labelledby="intro">
        <div className={`${s.wrap} ${s.stage}`}>
          <div className={s.scene}>
            <Image src="/hero/trust-qc-bench.jpg" width={1600} height={1200} alt="" priority
              sizes="(max-width: 690px) 76vw, (max-width: 2050px) 60vw, 1240px" />
          </div>
          <div className={s.headline}>
            <div className={s.eyebrow}>Buyer support</div>
            <h1 id="intro">Wholesale FAQ<span>.</span></h1>
            <div className={s.search} role="search">
              <Search aria-hidden />
              <input ref={search} id="query" type="search" aria-label="Search all questions"
                placeholder="Search MOQ, shipping, warranty…" autoComplete="off" spellCheck={false}
                enterKeyHint="search" aria-controls="answers" value={query}
                onChange={e => filter(e.target.value)} onKeyDown={e => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === 'Escape') filter('');
                  if (e.key === 'Enter' && visible.length) {
                    e.preventDefault();
                    results.current?.querySelector<HTMLElement>('details:not([hidden]) summary')?.focus({ preventScroll: true });
                    results.current?.scrollIntoView();
                  }
                }} />
              {query ? (
                <button type="button" className={s.icon} aria-label="Clear search" id="clear"
                  onClick={() => { filter(''); search.current?.focus(); }}><X aria-hidden /></button>
              ) : <kbd aria-hidden>/</kbd>}
            </div>
          </div>
        </div>
      </section>
      <div className={`${s.wrap} ${s.workspace} ${searching ? s.filtering : ''}`}>
        <TopicPicker topics={topics} current={current} searching={searching} onPick={topic => { setTopicId(topic.id); filter(''); }} />
        <section ref={results} className={`${s.results} ${searching ? s.searching : ''}`} aria-labelledby="title">
          <div className={`${s.heading} ${s.between}`}>
            <h2 id="title">{title}</h2>
            <span className={s.quantity} aria-hidden>{visible.length} questions</span>
            {visible.length > 1 && (
              <button type="button" id="expand" className={`${s.plain} ${s.expand}`} aria-controls="answers"
                onClick={() => setToggled(visible.filter(item => defaultOpen(item.id) === expanded).map(item => item.id))}>
                {expanded ? <ListMinus aria-hidden /> : <ListPlus aria-hidden />}
                <span>{expanded ? 'Collapse all' : 'Expand all'}</span>
              </button>
            )}
          </div>
          <span role="status" className={s.sr}>
            {searching ? title + ' for ' + query.trim() : title + ', ' + visible.length + ' questions'}
          </span>
          <div id="answers" className={s.answers}>
            {all.map(item => {
              const open = visible.includes(item) && isOpen(item.id);
              return (
                <details key={item.id} id={item.id} data-group={item.topic.id} hidden={!visible.includes(item)} open={open}>
                  <summary onClick={event => {
                    event.preventDefault();
                    setToggled(ids => ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id]);
                  }}>
                    <span><small hidden={!searching}>{item.topic.title}</small>{item.question}</span>
                    {open ? <Minus aria-hidden /> : <Plus aria-hidden />}
                  </summary>
                  <div className={s.answer}>
                    <p>{item.answer.split('**').map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part)}</p>
                    {item.minimums && (
                      <div className={s.minimum}>
                        <p>When ordering a single category</p>
                        <dl>{Object.entries(item.minimums).map(([part, count]) => (
                          <div key={part}><dt>{part}</dt><dd>{count} pcs</dd></div>
                        ))}</dl>
                      </div>
                    )}
                    {item.link && <Link className={s.plain} href={item.link.href}>{item.link.label} <ArrowUpRight aria-hidden /></Link>}
                  </div>
                </details>
              );
            })}
          </div>
          {!visible.length && (
            <div id="empty" className={s.empty}>
              <h3>No matching questions</h3>
              <p>Try a keyword like {['MOQ', 'OLED', 'warranty'].map((term, i) => (
                <span key={term}>{['', ', ', ' or '][i]}<button type="button" onClick={() => {
                  filter(term);
                  search.current?.focus();
                }}>{term}</button></span>
              ))}.</p>
              <button id="reset" type="button" className={`${s.plain} ${s.reset}`} onClick={() => {
                filter('');
                requestAnimationFrame(() => {
                  const picker = document.getElementById('topic-picker');
                  const control = picker?.offsetWidth ? picker : document.querySelector<HTMLElement>('[data-topic][aria-pressed=true]');
                  control?.focus();
                });
              }}><ArrowLeft aria-hidden /> Back to topics</button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
