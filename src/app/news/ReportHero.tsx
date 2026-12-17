import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronDown, List } from 'lucide-react';
import { reports } from '@/data/reports';
import s from './reports.module.css';

const covers: Record<string, string> = {
  '/news': '/hero/about/inspection.webp',
  '/industry-insights': '/hero/about/screen-assembly.webp',
  '/news/lcd-oled-whitepaper': '/hero/display-assembly.webp',
  '/news/phone-repair-parts-buying-guide': '/hero/parts-group.webp',
  '/news/mobile-phone-battery-guide': '/hero/parts-batteries.webp',
  '/news/complete-guide-to-buying-phone-repair-parts': '/hero/trust-qc-bench.jpg',
};

export function reportCover(path: string, fallback: string) {
  return covers[path] ?? fallback;
}

export function publicationDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

export function ReportHero({ path, title, summary, children }: {
  path: string;
  title: string;
  summary: string;
  children?: ReactNode;
}) {
  const report = reports.find(item => item.path === path);
  return (
    <section className={s.hero} aria-labelledby="report-title">
      <div className={s.scene}>
        <Image src={reportCover(path, '/hero/parts-group.webp')} alt="" fill priority
          sizes="(max-width: 700px) 95vw, (max-width: 1920px) 56vw, 1100px" />
      </div>
      <div className={s.wrap}>
        <nav className={s.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden>/</span>
          {report ? <Link href="/news">News</Link> : <span aria-current="page">News</span>}
        </nav>
        <h1 id="report-title">{title}<span>.</span></h1>
        <p>{summary}</p>
        {report && (
          <div className={s.meta}>
            <time dateTime={report.date}>{publicationDate(report.date)}</time>
            <span>{report.readTime} min read</span>
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function ReportContents({ children }: { children: ReactNode }) {
  return (
    <aside className={s.toc}>
      <h2>Contents</h2>
      <details>
        <summary aria-controls="report-contents">
          <List aria-hidden /> Table of contents <ChevronDown aria-hidden />
        </summary>
      </details>
      <nav id="report-contents" aria-label="Table of contents">
        {children}
      </nav>
    </aside>
  );
}
