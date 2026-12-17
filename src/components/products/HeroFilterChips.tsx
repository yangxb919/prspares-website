'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { QuoteLine } from '@/data/product-category-pages';

type HeroFilterRow = {
  model: string;
  category: string;
  value: string;
};

type HeroFilterSet = {
  label: string;
  rows: HeroFilterRow[];
};

type HeroFilterConfig = {
  eyebrow: string;
  filters: HeroFilterSet[];
};

const heroFilterConfigs: Record<string, HeroFilterConfig> = {
  screens: {
    eyebrow: 'Choose a screen grade',
    filters: [
      {
        label: 'Soft OLED',
        rows: [
          { model: 'iPhone 15 Pro Max', category: 'Soft OLED assembly', value: '10+ · 50+ · 200+' },
          { model: 'iPhone 14 Pro', category: 'Soft OLED assembly', value: '10+ · 50+ · 200+' },
          { model: 'Samsung Galaxy S23', category: 'Service pack OLED', value: '10+ · 50+ · 200+' },
        ],
      },
      {
        label: 'Hard OLED',
        rows: [
          { model: 'iPhone 14', category: 'Hard OLED assembly', value: '10+ · 50+ · 200+' },
          { model: 'iPhone 13', category: 'Hard OLED assembly', value: '10+ · 50+ · 200+' },
          { model: 'iPhone 12', category: 'Hard OLED assembly', value: '10+ · 50+ · 200+' },
        ],
      },
      {
        label: 'Incell',
        rows: [
          { model: 'iPhone 11', category: 'Incell LCD', value: '10+ · 50+ · 200+' },
          { model: 'iPhone XR', category: 'Incell LCD', value: '10+ · 50+ · 200+' },
          { model: 'iPhone SE (2020)', category: 'Incell LCD', value: '10+ · 50+ · 200+' },
        ],
      },
    ],
  },
};

function filtersFromCatalog(lines: readonly QuoteLine[]): HeroFilterConfig {
  const categories = Array.from(new Set(lines.map(line => line.category)));
  return {
    eyebrow: 'Choose a part',
    filters: categories.map(label => ({
      label,
      rows: lines.filter(line => line.category === label).map(line => ({
        model: line.model, category: line.name, value: 'Get quote',
      })),
    })),
  };
}

export default function HeroFilterChips({
  pageSlug,
  fallbackLines,
}: {
  pageSlug: string;
  fallbackLines: readonly QuoteLine[];
}) {
  const config = heroFilterConfigs[pageSlug] ?? filtersFromCatalog(fallbackLines);
  const [activeLabel, setActiveLabel] = useState(config.filters[0]?.label);
  const activeRows = config.filters.find(filter => filter.label === activeLabel)?.rows ?? [];

  return (
    <div className="mt-4">
      {config && (
        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-white/70">{config.eyebrow}</div>
          <div className="mb-4 flex flex-wrap gap-2">
            {config.filters.map((filter) => {
              const active = filter.label === activeLabel;
              return (
                <button
                  key={filter.label}
                  aria-pressed={active}
                  type="button"
                  onClick={() => setActiveLabel(filter.label)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#95f28e] bg-[#95f28e] text-[#0c2413]'
                      : 'border-white/20 bg-white/[0.04] text-white/70 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {activeRows.map((line) => (
          <Link
            key={`${activeLabel}-${line.model}-${line.category}`}
            prefetch={false}
            href={`/wholesale-inquiry?product=${encodeURIComponent(`${line.model} — ${line.category}`)}`}
            className="group grid grid-cols-[1fr_auto] items-center gap-4 border border-white/20 bg-white/[0.07] p-3 transition hover:border-[#95f28e] hover:bg-white/[0.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#95f28e]"
          >
            <div>
              <div className="text-sm font-semibold text-white">{line.model}</div>
              <div className="mt-1 text-xs text-slate-300">{line.category}</div>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-[#95f28e]">
              {line.value}
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
