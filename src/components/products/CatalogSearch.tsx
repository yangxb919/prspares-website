'use client';

import { Search } from 'lucide-react';
import { useRef, useState } from 'react';
import s from '@/app/products/products.module.css';

export default function CatalogSearch({ prices = false, placeholder = 'Search model or grade' }: { prices?: boolean; placeholder?: string }) {
  const search = useRef<HTMLInputElement>(null);
  const [priced, setPriced] = useState(false);
  const [result, setResult] = useState('');

  function filter(onlyPriced: boolean) {
    const input = search.current;
    if (!input) return;
    const rows = input.closest('section')?.querySelectorAll('tbody tr');
    if (!rows) return;
    const words = input.value.trim().toLowerCase().split(/\s+/);
    let matches = 0;
    rows.forEach(row => {
      const text = Array.from(row.children, cell => cell.textContent).join(' ').toLowerCase();
      const show = (!onlyPriced || row.hasAttribute('data-priced')) && words.every(word => text.includes(word));
      row.toggleAttribute('hidden', !show);
      if (show) matches++;
    });
    setResult(!onlyPriced && !input.value.trim() ? '' : matches ? `${matches} of ${rows.length} parts` : 'No matches. Try a different model or grade.');
  }

  return (
    <div className={s.search}>
      <label><Search size={18} aria-hidden />
        <input id="search-parts" type="search" ref={search} placeholder={placeholder} aria-label={placeholder}
          autoComplete="off" onChange={() => filter(priced)} />
      </label>
      {prices && <button type="button" aria-pressed={priced} onClick={() => {
        setPriced(!priced);
        filter(!priced);
      }}>Priced only</button>}
      <span role="status">{result}</span>
    </div>
  );
}
