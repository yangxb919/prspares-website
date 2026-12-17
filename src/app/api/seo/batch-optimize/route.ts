// 批量SEO优化API - 为现有文章批量生成SEO数据

import { NextRequest } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin/server';
import { batchGenerateSEO } from '@/utils/auto-seo-generator';

// 定义Post类型
interface Post {
  id: number;
  title: string;
  content: string;
  slug: string;
  excerpt?: string;
  meta?: any;
}

export async function POST(request: NextRequest) {
  const access = await authorizeAdminRequest(request);
  if ('denied' in access) return access.denied;
  try {
    const supabase = access.client;
    
    // 获取所有已发布的文章（没有SEO数据的）
    const { data: postsData, error: fetchError } = await supabase
      .from('posts')
      .select('id, title, content, slug, excerpt, meta')
      .eq('status', 'publish')
      .is('meta->seo', null);

    if (fetchError) {

      return access.respond(
        { error: 'Failed to fetch posts' },
        500
      );
    }

    if (!postsData || postsData.length === 0) {
      return access.respond({
        success: true,
        message: 'No posts need SEO optimization',
        processed: 0
      });
    }

    // 类型断言确保数据类型正确
    const posts: Post[] = postsData as Post[];

    // 批量生成SEO数据
    const seoResults = await batchGenerateSEO(posts);
    
    // 批量更新数据库
    const updatePromises = seoResults.map(async ({ id, seoData }) => {
      const post = posts.find(p => p.id === id);
      if (!post) return null;

      const updatedMeta = {
        ...post.meta,
        seo: seoData.seo,
        structured_data: seoData.structuredData,
        open_graph: seoData.openGraph,
        twitter: seoData.twitter,
        canonical: seoData.canonical
      };

      // NOTE: current generated Supabase Database types do not include `posts`,
      // so this update call is narrowed to `never` in strict build mode.
      const { error } = await (supabase
        .from('posts') as any)
        .update({ meta: updatedMeta })
        .eq('id', id)
        .select('id').single();

      if (error) {

        return { id, success: false, error: 'Update failed' };
      }

      return { id, success: true };
    });

    const updateResults = await Promise.all(updatePromises);
    const successful = updateResults.filter(r => r?.success).length;
    const failed = updateResults.filter(r => r && !r.success);

    return access.respond({
      success: true,
      message: `Processed ${posts.length} posts`,
      results: {
        total: posts.length,
        successful,
        failed: failed.length,
        errors: failed
      }
    });

  } catch (error) {

    return access.respond(
      { error: 'Failed to perform batch SEO optimization' },
      500
    );
  }
}

// 获取需要SEO优化的文章统计
export async function GET(request: NextRequest) {
  const access = await authorizeAdminRequest(request);
  if ('denied' in access) return access.denied;
  try {
    const supabase = access.client;
    
    // 统计需要SEO优化的文章
    const { count: needsOptimization } = await supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'publish')
      .is('meta->seo', null);

    // 统计已优化的文章
    const { count: optimized } = await supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'publish')
      .not('meta->seo', 'is', null);

    // 统计总文章数
    const { count: total } = await supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'publish');

    return access.respond({
      success: true,
      stats: {
        total: total || 0,
        optimized: optimized || 0,
        needsOptimization: needsOptimization || 0,
        optimizationRate: total ? Math.round(((optimized || 0) / total) * 100) : 0
      }
    });

  } catch (error) {

    return access.respond(
      { error: 'Failed to get SEO statistics' },
      500
    );
  }
}
