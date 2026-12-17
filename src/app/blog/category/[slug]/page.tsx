import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/utils/supabase-public';
import GuideIndex from '../../GuideIndex';
import JsonLd from '@/components/JsonLd';
import {
  BLOG_CATEGORIES,
  getCategoryBySlug,
} from '@/lib/blog-categories';
import { BLOG_LIST_REDIRECT_SOURCE_SLUGS } from '@/lib/blog-301-candidates';
import { pickPostDescription } from '@/lib/post-description';
import { guideCover } from '../../guide-cover';
import type { ArticleCard } from '@/types/blog';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`;
}

export const revalidate = 3600;

export function generateStaticParams() {
  return BLOG_CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const cat = getCategoryBySlug(params.slug);
  if (!cat) return { title: 'Category Not Found | PRSPARES' };

  const canonical = `/blog/category/${cat.slug}`;
  return {
    title: cat.title,
    description: cat.description,
    alternates: { canonical },
    openGraph: {
      title: cat.title,
      description: cat.description,
      type: 'website',
      url: canonical,
      siteName: 'PRSPARES',
      images: ['/PRSPARES1.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: cat.title,
      description: cat.description,
      images: ['/PRSPARES1.png'],
    },
  };
}

function normalizeCoverImage(input: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  let origin = '';
  try {
    origin = base ? new URL(base).origin : '';
  } catch {}
  let url = String(input || '').trim();
  if (!url) return url;
  if (url.startsWith('//')) url = `https:${url}`;
  if (url.startsWith('http://')) url = `https://${url.slice(7)}`;
  if (/^\/?storage\/v1\//i.test(url) && origin)
    url = `${origin}/${url.replace(/^\//, '')}`;
  if (/^\/?post-images\//i.test(url) && origin)
    url = `${origin}/storage/v1/object/public/${url.replace(/^\//, '')}`;
  try {
    url = encodeURI(url);
  } catch {}
  return url;
}

export default async function BlogCategoryPage({
  params,
}: {
  params: { slug: string };
}) {
  const cat = getCategoryBySlug(params.slug);
  if (!cat) notFound();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) notFound();

  const supabase = createPublicClient();
  const { data: postsDataRaw } = await supabase
    .from('posts')
    .select(
      // 不 select content：5 个分类页各自拉一遍全文会成倍放大 Supabase egress
      // （2026-08-10 停服事故的同一根因）。正文只在 /blog/[slug] 按需取。
      'id, title, slug, excerpt, published_at, meta, author_id',
    )
    .eq('status', 'publish')
    .contains('meta', JSON.stringify({ category: cat.slug }))
    .order('published_at', { ascending: false })
    .limit(100);

  const postsData: any[] = (postsDataRaw || []).filter(
    (post: any) => !BLOG_LIST_REDIRECT_SOURCE_SLUGS.has(post.slug),
  );

  // Attach author display names
  const authorIds = Array.from(
    new Set(postsData.map((p: any) => p.author_id).filter(Boolean)),
  );
  const profileMap = new Map<string, any>();
  if (authorIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .in('id', authorIds);
    (profiles as any[] | null)?.forEach((p: any) => profileMap.set(p.id, p));
  }

  const articles: ArticleCard[] = postsData.map((post: any) => {
    // 字数只取 meta 里现成的；列表页不再拉正文，取不到就不显示阅读时长。
    const wordCount = Number(
      post.meta?.word_count ?? post.meta?.structured_data?.wordCount ?? 0,
    );
    const readTimeMin = wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 200)) : 0;
    const publishDate = post.published_at
      ? new Date(post.published_at).toLocaleDateString('en-US')
      : '';
    const coverRaw = post.meta?.cover_image || guideCover(post.title, post.meta?.category);
    const authorProfile = profileMap.get(post.author_id);
    return {
      id: String(post.id),
      slug: post.slug,
      title: post.title,
      excerpt: pickPostDescription(post.meta, post.excerpt, ''),
      category: post.meta?.category || cat.slug,
      author: authorProfile?.display_name || 'PRSPARES Team',
      date: publishDate,
      readTime: readTimeMin > 0 ? `${readTimeMin} min read` : '',
      imageSrc: normalizeCoverImage(coverRaw),
    };
  });

  const categoryJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: cat.h1,
      url: absoluteUrl(`/blog/category/${cat.slug}`),
      description: cat.description,
      isPartOf: {
        '@type': 'Blog',
        name: 'PRSPARES Blog',
        url: absoluteUrl('/blog'),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: absoluteUrl('/blog'),
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: cat.label,
          item: absoluteUrl(`/blog/category/${cat.slug}`),
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${cat.label} articles`,
      itemListElement: articles.slice(0, 24).map((article, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: article.title,
        url: absoluteUrl(`/blog/${article.slug}`),
      })),
    },
  ];

  return (
    <>
      <JsonLd data={categoryJsonLd} />
      <GuideIndex articles={articles} category={cat} />
    </>
  );
}
