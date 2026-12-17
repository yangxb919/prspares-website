import type { Metadata } from 'next';
import { createPublicClient } from '@/utils/supabase-public';
import type { ArticleCard } from '@/types/blog';
import GuideIndex from './GuideIndex';
import { BLOG_LIST_REDIRECT_SOURCE_SLUGS } from '@/lib/blog-301-candidates';
import { pickPostDescription } from '@/lib/post-description';
import { guideCover } from './guide-cover';

const baseMetadata: Metadata = {
  title: 'Phone Repair Guides & Wholesale Parts Sourcing Tips | PRSPARES',
  description: 'Phone repair guides, wholesale sourcing tips, and parts quality insights for repair shops and distributors — from a Shenzhen factory-direct supplier.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'Phone Repair Guides & Wholesale Parts Sourcing Tips | PRSPARES',
    description: 'Phone repair guides, wholesale sourcing tips, and parts quality insights for repair shops and distributors — from a Shenzhen factory-direct supplier.',
    type: 'website',
    url: '/blog',
    siteName: 'PRSPARES',
    images: ['/hero/products.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Phone Repair Guides & Wholesale Parts Sourcing Tips | PRSPARES',
    description: 'Phone repair guides, wholesale sourcing tips, and parts quality insights for repair shops and distributors — from a Shenzhen factory-direct supplier.',
    images: ['/hero/products.jpg'],
  },
};

type BlogSearchParams = {
  category?: string;
  tag?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: BlogSearchParams;
}): Promise<Metadata> {
  const hasArchiveFilter = Boolean(searchParams?.category || searchParams?.tag);

  if (!hasArchiveFilter) {
    return baseMetadata;
  }

  return {
    ...baseMetadata,
    robots: {
      index: false,
      follow: true,
      googleBot: {
        index: false,
        follow: true,
      },
    },
  };
}

// ISR: regenerate the list page at most every hour
export const revalidate = 3600;
// fetchCache = 'force-no-store' 已移除：它让 /blog 列表页退回动态渲染。
// 构建缓存的陈旧问题改由 deploy.yml 在构建前清 .next/cache/fetch-cache 解决。

// Get article data from Supabase
export default async function BlogPage({
  searchParams,
}: {
  searchParams: BlogSearchParams;
}) {
  // Gracefully handle missing Supabase envs in local dev to avoid runtime crash
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) {
    return <GuideIndex articles={[]} unavailable />;
  }

  const supabase = createPublicClient();
  const category = searchParams.category;

  console.log('Starting repair guides data query...');

  let postsData: any[] = [];
  let error: any = null;

  try {
    // 🔴 绝不要在列表查询里 select content。这个页面读了 searchParams，Next.js
    // 会强制动态渲染，`export const revalidate` 对它不生效 —— 也就是每一次
    // /blog 请求都会真的打一次数据库。带上 content 就是每次拉全部 142 篇正文
    // （实测均 17.1 KB/篇 ≈ 2.4 MB/次），按 ~300 次/天算就是 ~21 GB/月，直接
    // 撑爆 Supabase egress 配额（2026-08-10 项目被停服、全站博客 404 的根因）。
    // 列表只需要卡片字段；正文由 /blog/[slug] 单篇按需取。
    let query = supabase
      .from('posts') // Assuming 'posts' table is used for guides/articles
      .select(`
        id,
        title,
        slug,
        excerpt,
        status,
        published_at,
        created_at,
        meta,
        author_id
      `)
      .eq('status', 'publish')
      .order('published_at', { ascending: false })
      .limit(200);

    if (category && category !== 'all') {
      query = query.contains('meta', JSON.stringify({ category: category }));
    }

    console.log('Query conditions:', { category });

    const result = await query;
    postsData = (result.data || []).filter(
      (post: any) => !BLOG_LIST_REDIRECT_SOURCE_SLUGS.has(post.slug),
    );
    error = result.error;

    // Fetch author profiles separately for all posts
    if (postsData && postsData.length > 0) {
      const authorIds = [...new Set(postsData.map((p: any) => p.author_id).filter(Boolean))];
      if (authorIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, display_name, avatar_url')
          .in('id', authorIds);

        // Create a map of profiles by id
        const profileMap = new Map((profiles as any[] | null)?.map((p: any) => [p.id, p]) || []);

        // Attach profiles to posts
        postsData = postsData.map((post: any) => ({
          ...post,
          profiles: profileMap.get(post.author_id) || null
        }));
      }
    }

    console.log('Query completed:', { success: !error, dataCount: postsData?.length || 0 });

    if (postsData && postsData.length > 0) {
      console.log('Raw guide data retrieved:', postsData.map((p: any) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        status: p.status,
        published_at: p.published_at
      })));
    } else {
      console.log('No guide data retrieved.');
    }
  } catch (err) {
    console.error('Guide data query exception:', err);
    error = err;
  }

  // 数据库出错时绝不渲染一个「No repair guides found」的 200 空页 —— 那是软 404，
  // Google 会照样降权/去索引。抛出去变成 5xx，让搜索引擎按「临时不可用」重试。
  // 注意区分：查询成功但确实一篇都没有，仍然正常渲染空状态。
  if (error) {
    throw error instanceof Error
      ? error
      : new Error(`Blog list query failed: ${JSON.stringify(error)}`);
  }

  const articles: ArticleCard[] = postsData.map((post: any) => {
    // 字数只从 meta 里取现成的（正文页写入的 wordCount）。列表页不再拉 content，
    // 取不到就不显示阅读时长 —— ArticleCard 对空值做了条件渲染。
    const wordCount = Number(
      post.meta?.word_count ?? post.meta?.structured_data?.wordCount ?? 0,
    );
    const readTimeMin = wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 200)) : 0;
    const publishDate = post.published_at ? new Date(post.published_at).toLocaleDateString('en-US') : '';
    const coverImageRaw = post.meta?.cover_image || guideCover(post.title, post.meta?.category);
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const origin = (() => { try { return base ? new URL(base).origin : ''; } catch { return ''; } })();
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
    const coverImage = normalizeCover(coverImageRaw);
    const authorProfile = post.profiles as any;
    const authorName = authorProfile?.display_name || 'PRSPARES Team';

    return {
      id: post.id.toString(),
      slug: post.slug,
      title: post.title,
      excerpt: pickPostDescription(post.meta, post.excerpt, ''),
      category: post.meta?.category || 'parts-knowledge',
      author: authorName,
      date: publishDate,
      readTime: readTimeMin > 0 ? `${readTimeMin} min read` : '',
      imageSrc: coverImage,
    };
  });

  return <GuideIndex articles={articles} selected={category} />;
}
