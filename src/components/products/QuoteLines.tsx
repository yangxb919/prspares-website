import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { QuoteLine } from '@/data/product-category-pages';
import s from '@/app/products/products.module.css';

type Line = Pick<QuoteLine, 'model' | 'category' | 'name' | 'source' | 'image'>;

function lineId(line: Line) {
  return `line-${`${line.model}-${line.category}-${line.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90)}`;
}

function quoteCategory(line: Line, fallback: string) {
  if (/screen/i.test(line.category)) return 'LCD/OLED Screens';
  if (/battery/i.test(line.category)) return 'Batteries';
  if (/ic|tool|programmer|screwdriver/i.test(`${line.category} ${line.source}`)) return 'IC Chips & Repair Tools';
  return /small/i.test(fallback) ? 'Small Parts' : fallback;
}

export default function QuoteLines({ lines, slug, category = 'Small Parts' }: {
  lines: readonly Line[];
  slug?: string;
  category?: string;
}) {
  return (
    <div className={s.parts}>
      {lines.map(line => {
        const id = lineId(line);
        const params = new URLSearchParams({
          product: `${line.model} - ${line.name}`,
          category: quoteCategory(line, category),
          productUrl: `/products${slug ? '/' + slug : ''}#${id}`,
        });
        return (
          <Link key={id} id={id} href={`/wholesale-inquiry?${params.toString()}#quote-form`} prefetch={false}>
            {line.image && (
              <span className={s.photo}><Image src={line.image} alt="" fill unoptimized className="object-contain" /></span>
            )}
            <span><small>{line.category}</small><strong>{line.model}</strong>{line.name}
              <span className={s.more}>Request a quote <ArrowUpRight size={16} /></span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
