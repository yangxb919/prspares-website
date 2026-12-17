import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown,
  Layers3, PackageCheck, Store, Truck, Wrench, type LucideIcon,
} from 'lucide-react';
import SafeImage from '@/components/SafeImage';
import BlogNewsletterSubscribe from '@/components/features/BlogNewsletterSubscribe';
import { BLOG_CATEGORIES, getCategoryBySlug, type BlogCategory } from '@/lib/blog-categories';
import type { ArticleCard } from '@/types/blog';
import s from './blog.module.css';

const topics: Record<string, { icon: LucideIcon; image: string }> = {
  all: { icon: BookOpen, image: '/hero/products.jpg' },
  'repair-guides': { icon: Wrench, image: '/hero/products-repair-tools.jpg' },
  'parts-knowledge': { icon: Layers3, image: '/hero/about/screen-assembly.webp' },
  'sourcing-suppliers': { icon: PackageCheck, image: '/hero/about/inspection.webp' },
  'business-tips': { icon: Truck, image: '/hero/trust-packing.jpg' },
  'industry-insights': { icon: Store, image: '/hero/about/sourcing-team.webp' },
};

function Topics({ active }: { active?: BlogCategory }) {
  const CurrentIcon = topics[active?.slug || 'all'].icon;
  return (
    <nav className={s.topics} aria-label="Guide topics">
      <h2>Browse topics</h2>
      <details className={s.toggle}>
        <summary aria-controls="guide-topics">
          <CurrentIcon aria-hidden /> {active?.label || 'All guides'} <ChevronDown aria-hidden />
        </summary>
      </details>
      <div id="guide-topics" className={s.topicList}>
        {[{ slug: 'all', label: 'All guides', card: '' }, ...BLOG_CATEGORIES].map(({ slug, label, card }) => {
          const Icon = topics[slug].icon;
          const current = (active?.slug || 'all') === slug;
          return (
            <Link
              key={slug} href={slug === 'all' ? '/blog' : `/blog/category/${slug}`}
              aria-current={current ? 'page' : undefined} prefetch={false}
            >
              <Icon aria-hidden />
              <span>{label}{card && <small>{card}</small>}</span>
              {current ? <Check aria-hidden /> : <ArrowUpRight aria-hidden />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

type GuideIndexProps = {
  articles: ArticleCard[];
  category?: BlogCategory;
  selected?: string;
  unavailable?: boolean;
};

export default function GuideIndex({ articles, category, selected, unavailable }: GuideIndexProps) {
  const active = category || getCategoryBySlug(selected || '');
  const photo = topics[active?.slug || 'all'].image;

  return (
    <main className={s.blog}>
      <section className={s.hero} aria-labelledby="guide-heading">
        <div className={s.scene}>
          <Image src={photo} alt="" fill sizes="(max-width: 690px) 100vw, (max-width: 2000px) 63vw, 1280px" priority />
        </div>
        <div className={s.wrap}>
          <div className={category ? s.categoryIntro : s.intro}>
            {category ? (
              <nav className={s.breadcrumb} aria-label="Breadcrumb">
                <Link href="/">Home</Link><Link href="/blog">Blog</Link>
                <span aria-current="page">{category.label}</span>
              </nav>
            ) : <div className={s.eyebrow}>Sourcing guides</div>}
            <h1 id="guide-heading">
              {category?.h1 || <>Phone repair guides<br />for wholesale buyers</>}<span>.</span>
            </h1>
            <p>{category?.intro || 'Compare screen grades, check battery quality and plan your next parts order with practical advice for repair shops and distributors.'}</p>
            {!category && (
              <div className={s.actions}>
                <a href="#latest-guides" className={s.primary}>Latest guides <ArrowDown aria-hidden /></a>
                <Link href="/products" className={s.plain}>Browse products <ArrowUpRight aria-hidden /></Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <div id="latest-guides" className={`${s.wrap} ${s.archive}`}>
        <Topics active={active} />
        <section aria-labelledby="guides-title">
          <div className={s.sectionHead}>
            <h2 id="guides-title">{active?.label || 'Latest guides'}</h2>
            {!unavailable && <span>{articles.length} {articles.length === 1 ? 'article' : 'articles'}</span>}
          </div>
          {articles.length === 0 ? (
            <div className={s.empty}>
              <h3>{unavailable ? 'Guides are temporarily unavailable' : 'No guides in this topic yet'}</h3>
              <p>{unavailable ? 'Please try again later or browse the parts catalog.' : 'Explore another topic or browse the parts catalog.'}</p>
              <Link className={s.plain} href={active ? '/blog' : '/products'}>
                {active ? 'View all guides' : 'Browse products'} <ArrowRight aria-hidden />
              </Link>
            </div>
          ) : articles.map((article, index) => (
            <article key={article.id} className={s.story}>
              <Link href={`/blog/${article.slug}`} prefetch={false}>
                <div className={s.thumb}>
                  <SafeImage
                    src={article.imageSrc || photo} alt="" fill
                    sizes={index === 0
                      ? '(max-width: 690px) 89vw, (max-width: 1024px) 38vw, (max-width: 1600px) 28vw, 450px'
                      : '(max-width: 690px) 28vw, (max-width: 1024px) 27vw, (max-width: 1600px) 19vw, 295px'}
                  />
                </div>
                <div>
                  <div className={s.meta}>
                    <span>{getCategoryBySlug(article.category)?.label || article.category}</span>
                    {article.readTime && <span>{article.readTime}</span>}
                  </div>
                  <h3>{article.title}</h3>
                  {article.excerpt && <p>{article.excerpt}</p>}
                  <div className={s.byline}>
                    <span>{article.author}</span>
                    {article.date && <span>{article.date}</span>}
                  </div>
                </div>
                <ArrowUpRight aria-hidden />
              </Link>
            </article>
          ))}
        </section>
      </div>

      {!category && (
        <section className={s.newsletter} aria-labelledby="subscribe-heading">
          <div className={s.wrap}>
            <div>
              <h2 id="subscribe-heading">Buyer notes by email<span>.</span></h2>
              <p>Get new repair guides, quality checklists and parts sourcing tips.</p>
            </div>
            <BlogNewsletterSubscribe />
          </div>
        </section>
      )}

      <section className={s.quote} aria-labelledby="quote-heading">
        <div className={s.wrap}>
          <div>
            <h2 id="quote-heading">Send us your parts list<span>.</span></h2>
            <p>Include the models, grades, quantities and delivery country for a wholesale quote.</p>
          </div>
          <div className={s.actions}>
            <Link className={s.primary} href="/wholesale-inquiry">Request a quote <ArrowRight aria-hidden /></Link>
            <Link className={s.plain} href="/products">Browse products <ArrowUpRight aria-hidden /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
