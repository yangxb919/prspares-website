'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { reports, reportCategories } from '@/data/reports';
import { ReportHero, publicationDate, reportCover } from './ReportHero';
import s from './reports.module.css';

export default function NewsPage() {
  const [selectedCategory, setSelectedCategory] = useState('All Reports');
  const filteredReports = reports
    .filter(report => selectedCategory === 'All Reports' || report.category === selectedCategory)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <main className={s.reports}>
      <ReportHero path="/news" title="Industry news & reports"
        summary="Market analysis, display testing and parts buying guides for phone repair professionals." />

      <div className={s.wrap}>
        <div className={s.filters} role="group" aria-label="Filter reports">
          {reportCategories.map(category => (
            <button key={category} type="button" onClick={() => setSelectedCategory(category)}
              aria-pressed={selectedCategory === category} aria-controls="reports">
              {category}
            </button>
          ))}
        </div>
        <div className={s.feed} id="reports">
          <div className={s.count} role="status">
            {filteredReports.length} {filteredReports.length === 1 ? 'report' : 'reports'}
          </div>
          {filteredReports.length === 0 && <Link href="/">Return to Home</Link>}
          {filteredReports.map(report => (
            <article key={report.id}>
              <Link href={report.path} className={s.story}>
                <div className={s.photo}>
                  <Image src={reportCover(report.path, report.image)} alt="" fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1170px) 32vw, 360px" />
                </div>
                <div className={s.teaser}>
                  <span className={s.label}>{report.category}</span>
                  <h2>{report.title}</h2>
                  <p>{report.excerpt}</p>
                  <div className={s.meta}>
                    <time dateTime={report.date}>{publicationDate(report.date)}</time>
                    <span>{report.readTime} min read</span>
                  </div>
                </div>
                <ArrowUpRight aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
