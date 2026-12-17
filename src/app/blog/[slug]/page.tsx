import { createPublicClient } from '@/utils/supabase-public';
import { BLOG_LIST_REDIRECT_SOURCE_SLUGS } from '@/lib/blog-301-candidates';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, ChevronDown, List } from 'lucide-react';
import Link from 'next/link';
import { Metadata } from 'next';
import { Post, Profile } from '@/types/blog';
import TableOfContents from '@/components/features/TableOfContents';
import RelatedPosts from '@/components/features/RelatedPosts';
import SafeImage from '@/components/SafeImage';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import ReadingProgress from '@/components/ReadingProgress';
import { BlogInlineCTA, BlogStickyCTA, BlogSidebarCTA } from '@/components/blog/BlogCTA';
import { getBlogCtaContext, wholesaleInquiryHref } from '@/lib/blog-cta-context';
import { TrackedLink } from '@/components/TrackedLink';
import { extractFAQs, buildFaqSchema } from '@/lib/extract-faqs';
import { extractHowToSteps, buildHowToSchema } from '@/lib/extract-howto';
import { pickRelatedByTitle } from '@/lib/related-posts';
import { pickPostDescription } from '@/lib/post-description';
import { guideCover } from '../guide-cover';
import s from '../blog.module.css';

export const revalidate = 3600;
export const dynamicParams = true;
// 🔴 这里以前有 export const fetchCache = 'force-no-store'（2026-04-21 946f37a 加的，
// 为了解决「Next.js 跨构建复用 .next/cache/fetch-cache 里的旧 Supabase 响应，
// 导致部署后 HTML 还是旧标题」）。但它的副作用是把整条 /blog/[slug] 打回动态渲染 ——
// 146 篇文章每次请求都真打一次库、响应 1.6 秒，ISR 完全没生效。
// 陈旧问题改由部署流程解决：deploy.yml 在构建前删掉 .next/cache/fetch-cache，
// 效果一样但不牺牲 ISR。

export async function generateStaticParams() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) return [];
  try {
    const supabase = createPublicClient();
    // 只预渲染最近 30 篇。VPS 只有 957MB 内存、构建上限 720MB，
    // 把 146 篇全部预渲染会把构建打爆。其余文章靠 dynamicParams=true
    // 按需生成，首次访问后同样按 revalidate 缓存 1 小时。
    const { data } = await supabase
      .from('posts')
      .select('slug')
      .eq('status', 'publish')
      .not('slug', 'is', null)
      .order('published_at', { ascending: false })
      .limit(30);
    return (data || [])
      .map((row: any) => row?.slug)
      .filter((s: any): s is string => typeof s === 'string' && s.length > 0)
      .map((slug: string) => ({ slug }));
  } catch {
    return [];
  }
}

// 定义Meta类型
interface PostMeta {
  seo?: {
    title?: string;
    description?: string;
    keywords?: string[];
  };
  open_graph?: any;
  twitter?: any;
  cover_image?: string;
  canonical?: string;
}

// 定义查询返回的Post类型
interface QueryPost {
  title: string;
  excerpt: string | null;
  meta: any;
}

// 定义RelatedPost类型
interface RelatedPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  published_at: string;
  meta?: {
    cover_image?: string;
  };
}

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function normalizeToSiteUrl(value: unknown, fallbackPath: string): string {
  const fallbackUrl = `${SITE_URL}${fallbackPath}`;
  if (typeof value !== 'string') return fallbackUrl;

  const input = value.trim();
  if (!input) return fallbackUrl;
  if (input.startsWith('/')) return `${SITE_URL}${input}`;

  try {
    const parsed = new URL(input);
    return `${SITE_URL}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallbackUrl;
  }
}

function normalizeMetaImage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const image = value.trim();
  if (!image) return undefined;
  if (image.startsWith('/')) return `${SITE_URL}${image}`;

  try {
    const parsed = new URL(image);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return undefined;
    }

    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'phonerepairspares.com' ||
      hostname === 'www.phonerepairspares.com' ||
      hostname === 'prspares.com' ||
      hostname === 'www.prspares.com'
    ) {
      return `${SITE_URL}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }

    return parsed.toString();
  } catch {
    return undefined;
  }
}

// Generate dynamic metadata
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) {
    return {
      title: 'Guide - PRSPARES',
      description: 'Repair guide details'
    };
  }

  const supabase = createPublicClient();

  try {
    const { data: postData } = await supabase
      .from('posts')
      .select('title,excerpt,meta')
      .eq('slug', params.slug)
      .eq('status', 'publish')
      .single();

    if (!postData) {
      return {
        title: 'Guide Not Found - PRSPARES',
        description: 'Sorry, the repair guide or article you requested does not exist.'
      };
    }

    // 类型断言确保数据类型正确
    const post = postData as QueryPost;

    // 使用存储的SEO数据（如果有）
    const meta = post.meta as PostMeta | null;
    const seoData = meta?.seo;
    const openGraphData = meta?.open_graph;
    const twitterData = meta?.twitter;
    const articlePath = `/blog/${params.slug}`;
    const metadataTitle = seoData?.title || `${post.title} - PRSPARES Repair Guides`;
    const metadataDescription = seoData?.description || post.excerpt || `Read our expert guide on ${post.title}`;
    const canonicalUrl = normalizeToSiteUrl(meta?.canonical || post.meta?.canonical, articlePath);
    const openGraphUrl = normalizeToSiteUrl(openGraphData?.url, articlePath);
    const fallbackImage = `${SITE_URL}/PRSPARES1.png`;
    const openGraphImage =
      normalizeMetaImage(openGraphData?.image || meta?.cover_image) || fallbackImage;
    const twitterImage = normalizeMetaImage(twitterData?.image) || openGraphImage;

    // DB-stored og:title / og:description from older posts have known
    // pathologies: titles truncated mid-word with "..." (the editor's
    // 60-char auto-cutter ran on title input), and descriptions that are
    // template fragments like "iphone: ... Learn more from PRSPARES experts".
    // We treat both as untrustworthy and fall back to metadataTitle / -Description
    // unless the OG value clearly looks intentional.
    const isHealthyOgTitle = (s: unknown): s is string => {
      if (typeof s !== 'string') return false;
      const v = s.trim();
      if (v.length < 10) return false;
      // Trailing ellipsis = mid-word truncation artifact
      if (/[…]$|\.\.\.$/.test(v)) return false;
      return true;
    };
    const TEMPLATE_DESCRIPTION_FRAGMENTS = [
      'Learn more from PRSPARES experts',
      'Read our expert guide on',
    ];
    const isHealthyOgDescription = (s: unknown): s is string => {
      if (typeof s !== 'string') return false;
      const v = s.trim();
      if (v.length < 50) return false;
      if (TEMPLATE_DESCRIPTION_FRAGMENTS.some((frag) => v.includes(frag))) return false;
      return true;
    };

    const ogTitle = isHealthyOgTitle(openGraphData?.title) ? (openGraphData!.title as string) : metadataTitle;
    const ogDescription = isHealthyOgDescription(openGraphData?.description)
      ? (openGraphData!.description as string)
      : metadataDescription;
    const twTitle = isHealthyOgTitle(twitterData?.title) ? (twitterData!.title as string) : metadataTitle;
    const twDescription = isHealthyOgDescription(twitterData?.description)
      ? (twitterData!.description as string)
      : metadataDescription;

    return {
      title: metadataTitle,
      description: metadataDescription,
      keywords: seoData?.keywords?.join(', '),
      openGraph: {
        title: ogTitle,
        description: ogDescription,
        type: 'article',
        url: openGraphUrl,
        images: openGraphImage ? [{ url: openGraphImage }] : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: twTitle,
        description: twDescription,
        images: twitterImage ? [twitterImage] : undefined,
      },
      alternates: {
        canonical: canonicalUrl
      }
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Guide - PRSPARES',
      description: 'Repair guide details'
    };
  }
}

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) {
    // 配置缺失是基础设施故障，不是「这篇文章不存在」。返回 404 会让 Google
    // 把已收录的文章移出索引（2026-08-10 Supabase 停服时全站 137 篇就是这么
    // 丢的），5xx 才是「暂时不可用，别动我的索引」。
    throw new Error('Supabase env vars missing — refusing to serve a 404 for a real post');
  }
  const supabase = createPublicClient();
  
  try {
    // First, fetch the post without the relationship
    const { data: postData, error } = await supabase
      .from('posts')
      .select(`
        id,
        title,
        slug,
        content,
        excerpt,
        status,
        published_at,
        meta,
        author_id
      `)
      .eq('slug', params.slug)
      .eq('status', 'publish')
      .single();

    if (error) {
      // PGRST116 = .single() 查到 0 行，也就是「这个 slug 确实没有已发布的文章」。
      // 这是真 404，不是故障 —— 必须走 notFound()，否则任何不存在的 /blog/* 路径
      // 都返回 500，爬虫扫一批就能让 Google 判定整站不稳定并放慢抓取。
      // 其余错误（连接失败、402 超额、超时）才是基础设施故障，保持上抛成 5xx，
      // 让搜索引擎按「临时不可用」处理并保留索引（2026-08-10 事故的教训）。
      if ((error as { code?: string }).code === 'PGRST116') {
        notFound();
      }
      console.error('Error fetching post:', error);
      throw error;
    }

    if (!postData) {
      notFound();
    }

    const typedPost = postData as unknown as Post;

    // Then fetch the author profile separately if author_id exists
    let authorProfile: Profile | null = null;
    if (typedPost.author_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .eq('id', typedPost.author_id)
        .single();
      authorProfile = profile as Profile | null;
    }

    // Attach the profile to the post object for compatibility
    if (authorProfile) {
      (typedPost as any).profiles = authorProfile;
    }

    const wordCount = typedPost.content ? typedPost.content.split(/\s+/).length : 0;
    const readTimeMin = Math.max(1, Math.ceil(wordCount / 200));
    const publishDate = typedPost.published_at ? new Date(typedPost.published_at).toLocaleDateString('en-US') : '';
    const coverImageRaw = typedPost.meta?.cover_image || guideCover(typedPost.title, typedPost.meta?.category);
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const origin = (() => { try { return base ? new URL(base).origin : ''; } catch { return ''; } })();
    const supabaseHost = (() => { try { return base ? new URL(base).hostname : ''; } catch { return ''; } })();
    const normalizeCover = (input: string) => {
      let url = String(input || '').trim();
      if (!url) return url;
      if (url.startsWith('//')) url = `https:${url}`;
      if (url.startsWith('http://')) url = `https://${url.slice(7)}`;
      if (/^\/?storage\/v1\//i.test(url) && origin) url = `${origin}/${url.replace(/^\//,'')}`;
      if (/^\/?post-images\//i.test(url) && origin) url = `${origin}/storage/v1/object/public/${url.replace(/^\//,'')}`;
      try { url = encodeURI(url); } catch {}
      return url;
    };
    const coverImageNormalized = normalizeCover(coverImageRaw);
    const shouldProxyCover = (input: string) => {
      try {
        const url = new URL(input);
        if (
          (supabaseHost && url.hostname === supabaseHost) ||
          url.hostname === 'eiikisplpnbeiscunkap.supabase.co'
        ) {
          return url.pathname.startsWith('/storage/v1/object/public/');
        }
      } catch {}
      return false;
    };
    const coverImage = shouldProxyCover(coverImageNormalized)
      ? `/api/proxy-image?url=${encodeURIComponent(coverImageNormalized)}`
      : coverImageNormalized;
    const authorName = authorProfile?.display_name || 'PRSPARES Team';
    const authorAvatar = authorProfile?.avatar_url;

    // Pull a wider candidate set so we can pick by topic similarity (title
    // keyword overlap) instead of just the newest 3 posts.
    const { data: candidateData } = await supabase
      .from('posts')
      .select('id, title, slug, excerpt, published_at, meta')
      .eq('status', 'publish')
      .neq('id', typedPost.id)
      .order('published_at', { ascending: false })
      .limit(60);

    // Prefer meta.seo.description over raw excerpt for card previews — some
    // legacy posts have Chinese excerpts despite English SEO descriptions.
    // Skip posts that 301 to a pillar — linking them costs a redirect hop and
    // can even point back to the post being read.
    const candidatePosts = (candidateData || [])
      .filter((c: any) => !BLOG_LIST_REDIRECT_SOURCE_SLUGS.has(c.slug))
      .map((c: any) => ({
      ...c,
      excerpt: pickPostDescription(c.meta, c.excerpt),
    }));

    const relatedPosts = pickRelatedByTitle(
      typedPost.title,
      candidatePosts as RelatedPost[],
      3,
      typedPost.meta?.category || null,
    );
    
    // 结构化数据：以代码计算的 defaultArticleLd 为权威基线，从 meta.structured_data
    // 仅 cherry-pick 安全的扩展字段。DB 中编辑器存的 structured_data 历史上含
    // 不可信数据（blob: image URL、旧 slug 残留、CN 地址等），不能整体覆盖。
    const customStructuredData = typedPost.meta?.structured_data as Record<string, unknown> | undefined;
    const articleUrl = `${SITE_URL}/blog/${typedPost.slug}`;
    const articleImage =
      normalizeMetaImage(typedPost.meta?.cover_image) ||
      `${SITE_URL}${guideCover(typedPost.title, typedPost.meta?.category)}`;
    const defaultArticleLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: typedPost.title,
      description: pickPostDescription(typedPost.meta as any, typedPost.excerpt),
      image: articleImage ? [articleImage] : undefined,
      datePublished: typedPost.published_at || undefined,
      dateModified: (typedPost as any).updated_at || typedPost.published_at || undefined,
      author: {
        '@type': 'Person',
        name: authorName,
      },
      publisher: {
        '@type': 'Organization',
        name: 'PRSPARES',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/PRSPARES1.png`,
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': articleUrl,
      },
      url: articleUrl,
      wordCount: wordCount || undefined,
      inLanguage: 'en',
    };

    // Safe cherry-pick from customStructuredData. Anything that affects URL
    // identity, image rendering, publisher identity, or schema type is OFF the
    // safe list — those must come from defaultArticleLd to avoid SERP-breaking
    // legacy values (e.g. blob: image URLs, slug-rename leftovers).
    const STRUCTURED_DATA_SAFE_KEYS = new Set([
      'about',
      'articleSection',
      'isPartOf',
      'keywords',
      'mentions',
      'wordCount',
      'inLanguage',
      'timeRequired',
    ]);
    const articleLd: Record<string, unknown> = { ...defaultArticleLd };
    if (customStructuredData && typeof customStructuredData === 'object') {
      for (const [k, v] of Object.entries(customStructuredData)) {
        if (STRUCTURED_DATA_SAFE_KEYS.has(k) && v != null) {
          articleLd[k] = v;
        }
      }
    }
    const breadcrumbLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: typedPost.title, item: articleUrl },
      ],
    };

    const faqs = extractFAQs(typedPost.content);
    const faqSchema = buildFaqSchema(faqs);
    // HowTo 仅对正文含 <!-- schema:howto --> 标记、且紧跟连续 `## Step N:` 标题的文章输出，
    // step 文本逐字取自可见正文，避免 schema 与页面内容不一致。
    const howToSchema = buildHowToSchema({
      name: typedPost.title,
      description: pickPostDescription(typedPost.meta as any, typedPost.excerpt),
      url: articleUrl,
      steps: extractHowToSteps(typedPost.content),
    });

    // Blog CTA 上下文（腿1 转化漏桶）：按 category/tags/title 推断品类，做上下文文案 + 预填深链
    const ctaCtx = getBlogCtaContext(
      typedPost.meta?.category as string | undefined,
      (typedPost.meta?.tags as string[] | undefined) || null,
      typedPost.title,
    );

    return (
      <>
        {/* 阅读进度条 */}
        <ReadingProgress />

        {/* 结构化数据：Article + Breadcrumb（DB 自定义字段已被 sanitize） */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(articleLd),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
        {faqSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
          />
        )}
        {howToSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
          />
        )}


        <main className={s.blog}>
          <section className={s.articleHead} aria-labelledby="guide-heading">
            <div className={s.wrap}>
              <div>
                <nav className={s.breadcrumb} aria-label="Breadcrumb">
                  <Link href="/">Home</Link><Link href="/blog">Guides</Link>
                  <span aria-current="page">{typedPost.title}</span>
                </nav>
                <h1 id="guide-heading">{typedPost.title}</h1>
                <div className={s.author}>
                  <div className={s.avatar} aria-hidden>
                    {authorName.charAt(0)}
                    {authorAvatar && <SafeImage src={authorAvatar} alt="" width={44} height={44} />}
                  </div>
                  <div>
                    <strong>{authorName}</strong>
                    <div className={s.byline}>
                      {publishDate && <span>{publishDate}</span>}
                      <span>{readTimeMin} min read</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className={s.cover}>
                <SafeImage src={coverImage} alt={typedPost.title} fill priority
                  sizes="(max-width: 690px) 89vw, (max-width: 1600px) 36vw, 570px" />
              </div>
            </div>
          </section>

          <div className={`${s.wrap} ${s.reading}`}>
            <article>
              <MarkdownRenderer
                className={s.prose}
                content={typedPost.content || 'Content not available.'}
                articleTitle={typedPost.title}
                demoteH1ToH2
                inlineCta={<BlogInlineCTA ctx={ctaCtx} />}
              />
              {Array.isArray(typedPost.meta?.tags) && typedPost.meta.tags.length > 0 && (
                <div className={s.tags}>
                  <h2>Related tags</h2>
                  {typedPost.meta.tags.map((tag: string) => (
                    <Link key={tag} href={`/blog?tag=${encodeURIComponent(tag.toLowerCase())}`}>#{tag}</Link>
                  ))}
                </div>
              )}
            </article>

            <aside className={s.rail}>
              <div className={s.contents}>
                <details className={s.toggle}>
                  <summary aria-controls="guide-contents">
                    <List aria-hidden /> Table of contents <ChevronDown aria-hidden />
                  </summary>
                </details>
                <div id="guide-contents" className={s.toc}>
                  <TableOfContents content={typedPost.content?.match(/^#{1,6}\s+.+$/gm)?.join('\n') || ''} />
                </div>
              </div>
              <div className={s.sidebarQuote}>
                <BlogSidebarCTA ctx={{
                  ...ctaCtx,
                  headline: 'What to send for a quote',
                  sub: 'List the models, parts, grades, quantities and delivery country.',
                }} />
              </div>
            </aside>
          </div>

          {relatedPosts.length > 0 && (
            <div className={`${s.wrap} ${s.related}`}>
              <RelatedPosts posts={relatedPosts} />
            </div>
          )}

          <section className={s.quote} aria-labelledby="quote-heading">
            <div className={s.wrap}>
              <div>
                <h2 id="quote-heading">{ctaCtx.headline}</h2>
                <p>{ctaCtx.sub}</p>
              </div>
              <div className={s.actions}>
                <TrackedLink
                  href={wholesaleInquiryHref(ctaCtx.product)}
                  event="quote_cta_click"
                  params={{ event_label: 'Blog Bottom CTA', product: ctaCtx.product || '(generic)' }}
                  className={s.primary}
                >
                  Request a quote <ArrowRight aria-hidden />
                </TrackedLink>
                <Link href="/products" className={s.plain}>Browse products <ArrowUpRight aria-hidden /></Link>
              </div>
            </div>
          </section>

          <div className={s.mobileQuote}><BlogStickyCTA ctx={ctaCtx} /></div>
        </main>
      </>
    );
  } catch (error) {
    // notFound() / redirect() 靠抛特殊错误实现，必须原样放行，否则真正的
    // 「文章不存在」会被当成故障。
    const digest = (error as { digest?: unknown })?.digest;
    const isNavigationSignal =
      typeof digest === 'string' &&
      (digest === 'NEXT_NOT_FOUND' || digest.startsWith('NEXT_REDIRECT'));
    if (isNavigationSignal) throw error;

    console.error('Guide page rendering error:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    // 🔴 这里以前是 notFound()。任何一次 Supabase 故障都会把全站文章变成 404，
    // Google 连抓几天就会把它们移出索引（2026-08-10 事故：137 篇全 404 持续 7 天）。
    // 基础设施故障必须上抛成 5xx —— 搜索引擎按「临时不可用」处理并保留索引。
    throw error;
  }
}
