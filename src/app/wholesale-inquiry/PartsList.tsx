import Image from 'next/image';
import { useRef, useState, type ReactNode } from 'react';
import { Check, ClipboardList, Copy, Minus, Package, Plus, Search, Trash2, X, ArrowRight } from 'lucide-react';
import { catalogParts } from '@/data/catalog-parts';
import { PUBLIC_PRICES } from '@/data/public-prices';
import s from './inquiry.module.css';

type Choice = { model: string; description: string; image: string | null };
export type Part = { name: string; qty: number | ''; fromLink?: boolean };

const choices = new Map<string, Choice>();
for (const { model, name, image } of Object.values(catalogParts)) {
  const shortModel = model.replace(/^Apple (?=iPhone)/, '');
  const description = name.startsWith(shortModel + ' ') ? name.slice(shortModel.length + 1) : name;
  choices.set(model + ' - ' + name, { model: shortModel, description, image });
}
for (const { model, spec, category } of PUBLIC_PRICES) {
  choices.set([model, spec, category].join(' '), { model, description: spec + ' ' + category, image: null });
}

export function parseParts(value: string, fromLink = false): Part[] {
  // Links use the homepage's explicit "× 10 pcs" format. Keep model names such as Vivo X100 intact.
  return value.split(/\r?\n|\s+·\s+(?=[^·]+×\s*\d+\s*pcs)/i).map(line => line.trim()).filter(Boolean).map(line => {
    const match = fromLink
      ? line.match(/^(.+?)\s+×\s+(\d+)\s+pcs$/i)
      : line.match(/^(.+?)(?:\s*[×*]\s*|\s+x\s*|\s+X\s+|\t+)(\d+)(?:\s*(?:pcs?|pieces?))?$/)
        ?? line.match(/^(.+?)\s+(\d+)\s*(?:pcs?|pieces?)$/i);
    const qty = Number(match?.[2]);
    if (!match || !Number.isSafeInteger(qty) || qty < 1) return { name: line, qty: '', fromLink };
    return { name: match[1].trim(), qty, fromLink };
  });
}

export function partText(part: Part) {
  return part.qty ? part.name + ' × ' + part.qty + ' pcs' : part.name;
}

function PartLabel({ name }: { name: string }) {
  const choice = choices.get(name);
  return (
    <>
      <span className={s.pic}>
        {choice?.image ? <Image unoptimized alt="" width={68} height={68} src={choice.image} /> : <Package aria-hidden />}
      </span>
      <span className={s.rowCopy}>
        <strong>{choice?.model ?? name}</strong>
        {choice && <small>{choice.description}</small>}
      </span>
    </>
  );
}

function appendParts(current: Part[], incoming: Part[]) {
  const next = [...current];
  for (const item of incoming) {
    const index = next.findIndex(part => part.name === item.name);
    const existing = next[index];
    if (existing && item.qty && Number.isSafeInteger(Number(existing.qty) + item.qty)) {
      next[index] = { ...existing, qty: Number(existing.qty) + item.qty };
    } else {
      next.push(item);
    }
  }
  return next;
}

type Props = {
  parts: Part[];
  onChange: (next: Part[], action?: 'remove' | 'replace' | 'paste') => void;
  goToForm: () => void;
  children: ReactNode;
};

export default function PartsList({ parts, onChange, goToForm, children }: Props) {
  const picker = useRef<HTMLDialogElement>(null);
  const paste = useRef<HTMLDialogElement>(null);
  const lines = useRef<HTMLDivElement>(null);
  const [showChoices, setShowChoices] = useState(false);
  const [query, setQuery] = useState('');
  const [bulk, setBulk] = useState('');
  const [manual, setManual] = useState(false);
  const [replace, setReplace] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = showChoices ? Array.from(choices.keys()).filter(name => terms.every(term => name.toLowerCase().includes(term))) : [];
  const total = parts.reduce((sum, part) => sum + Number(part.qty), 0);
  const complete = parts.every(part => part.qty);
  const list = parts.map(partText).join('\n');

  const updateQty = (index: number, qty: number) => {
    if (!Number.isSafeInteger(qty) || qty < 0) return;
    onChange(parts.map((part, i) => i === index ? { ...part, qty: qty || '' } : part));
  };

  const add = (name: string) => {
    const next = appendParts(parts, [{ name, qty: 1 }]);
    onChange(next);
    picker.current?.close();
    requestAnimationFrame(() => {
      const input = lines.current?.querySelectorAll('input')[next.findIndex(part => part.name === name)];
      input?.focus();
      input?.select();
    });
  };

  const openPaste = (enterManually: boolean) => {
    picker.current?.close();
    setManual(enterManually);
    setBulk(enterManually ? query : '');
    setReplace(false);
    paste.current?.showModal();
    paste.current?.querySelector('textarea')?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(list);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 1800);
    } catch {
      setCopyState('manual');
    }
  };

  return (
    <section aria-labelledby="partHeading" onChange={() => setCopyState('idle')}>
      <div className={s.heading}>
        <h2 id="partHeading">Your parts list</h2>
        <button type="button" className={s.text} onClick={() => {
          setQuery('');
          setShowChoices(true);
          picker.current?.showModal();
          picker.current?.querySelector('input')?.focus();
        }}><Plus aria-hidden /> Add part</button>
      </div>
      <div className={s.lines} ref={lines}>
        {parts.length === 0 && (
          <div className={s.empty}>
            <p>Add parts here or describe your order in the inquiry form.</p>
            <button type="button" className={s.text} onClick={goToForm}>Go to inquiry form <ArrowRight aria-hidden /></button>
          </div>
        )}
        {parts.map((part, i) => (
          <div className={s.row} key={i + part.name}>
            <PartLabel name={part.name} />
            <div className={s.step}>
              <button type="button" disabled={Number(part.qty) <= 1} aria-label={'Decrease quantity for ' + part.name}
                onClick={() => updateQty(i, Number(part.qty) - 1)}><Minus aria-hidden /></button>
              <input className={s.qty} type="text" inputMode="numeric" placeholder="Qty"
                aria-label={'Quantity for ' + part.name} value={part.qty} onFocus={event => event.target.select()}
                onChange={event => { if (/^\d*$/.test(event.target.value)) updateQty(i, Number(event.target.value)); }} />
              <button type="button" aria-label={'Increase quantity for ' + part.name}
                onClick={() => updateQty(i, Number(part.qty) + 1)}><Plus aria-hidden /></button>
            </div>
            <button type="button" className={s.remove} aria-label={'Remove ' + part.name}
              onClick={() => onChange(parts.filter((_, index) => i !== index), 'remove')}><Trash2 aria-hidden /></button>
          </div>
        ))}
      </div>
      {parts.length > 0 && (
        <div className={s.listFoot}>
          <strong aria-live="polite">{parts.length} {parts.length === 1 ? 'part' : 'parts'}
            {complete && <> &nbsp;·&nbsp; {total.toLocaleString('en-US')} {total === 1 ? 'piece' : 'pieces'}</>}
          </strong>
          <button type="button" className={s.plain} onClick={() => onChange([], 'remove')}>Clear list</button>
        </div>
      )}
      <div className={s.actions}>
        <button type="button" className={s.plain} onClick={() => openPaste(false)}><ClipboardList aria-hidden /> Paste a list</button>
        {parts.length > 0 && (
          <button type="button" className={s.text} onClick={copy}>
            {copyState === 'copied' ? <><Check aria-hidden /> Copied</> : <><Copy aria-hidden /> Copy list</>}
          </button>
        )}
      </div>
      {copyState === 'manual' && parts.length > 0 && (
        <textarea className={s.copyFallback} readOnly autoFocus onFocus={event => event.target.select()}
          aria-label="Select and copy the parts list" value={list} />
      )}
      {children}

      <dialog ref={picker} aria-labelledby="addTitle" onClose={() => setShowChoices(false)}
        onClick={e => { if (e.target === e.currentTarget) picker.current?.close(); }}>
        <section>
          <div className={s.modalHead}>
            <h2 id="addTitle">Add a part</h2>
            <button type="button" className={s.icon} aria-label="Close" onClick={() => picker.current?.close()}><X /></button>
          </div>
          <div className={s.field}>
            <Search aria-hidden />
            <input type="search" placeholder="Search models or parts" aria-label="Search models or parts"
              value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <div className={s.matches}>
            {matches.map(name => (
              <button type="button" className={s.match} key={name} onClick={() => add(name)}>
                <PartLabel name={name} />
                {parts.some(part => part.name === name) ? <span className={s.tag}>Add 1</span> : <Plus aria-hidden />}
              </button>
            ))}
            {!matches.length && <p className={s.hint}>No exact match. Enter the model and quantity below.</p>}
          </div>
          <button type="button" className={s.text} onClick={() => openPaste(true)}><Plus /> Enter a different part</button>
        </section>
      </dialog>
      <dialog ref={paste} aria-labelledby="pasteTitle" onClick={e => { if (e.target === e.currentTarget) paste.current?.close(); }}>
        <section>
          <div className={s.modalHead}>
            <h2 id="pasteTitle">{manual ? 'Enter a part' : 'Paste a parts list'}</h2>
            <button type="button" className={s.icon} aria-label="Close" onClick={() => paste.current?.close()}><X /></button>
          </div>
          <label className={s.lbl} htmlFor="bulk">One part per line, with the quantity at the end.</label>
          <textarea id="bulk" rows={6} value={bulk} onChange={e => setBulk(e.target.value)}
            placeholder={'iPhone 13 JK Soft OLED Screen × 20 pcs\niPhone 14 Battery x30'} />
          <p className={s.hint}>If you leave out a quantity, you can enter it in the list.</p>
          {parts.length > 0 && <label className={s.check}>
            <input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} /> Replace current list
          </label>}
          <button type="button" className={s.review} disabled={!bulk.trim()} onClick={() => {
            onChange(appendParts(replace ? [] : parts, parseParts(bulk)), replace ? 'replace' : 'paste');
            paste.current?.close();
          }}>Add to list <ArrowRight /></button>
        </section>
      </dialog>
    </section>
  );
}
