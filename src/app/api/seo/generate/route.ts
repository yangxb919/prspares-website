// SEO生成API - 为文章内容生成SEO数据

import { NextRequest } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin/server';
import { generateAutoSEO, validateSEOData } from '@/utils/auto-seo-generator';

export async function POST(request: NextRequest) {
  const access = await authorizeAdminRequest(request, true);
  if ('denied' in access) return access.denied;
  try {
    const body = await request.json();
    const { title, content, slug, excerpt, coverImage, author, publishedAt } = body;

    // 验证必需字段
    if (!title || !content) {
      return access.respond(
        { error: 'Title and content are required' },
        400
      );
    }

    // 生成SEO数据
    const seoData = generateAutoSEO(
      title,
      content,
      slug || '',
      excerpt,
      coverImage,
      author,
      publishedAt
    );

    // 验证生成的SEO数据
    const validation = validateSEOData(seoData);

    return access.respond({
      success: true,
      data: seoData,
      validation
    });

  } catch (error) {

    return access.respond(
      { error: 'Failed to generate SEO data' },
      500
    );
  }
}

// 预览SEO数据
export async function GET(request: NextRequest) {
  const access = await authorizeAdminRequest(request, true);
  if ('denied' in access) return access.denied;
  const { searchParams } = new URL(request.url);
  const title = searchParams.get('title');
  const content = searchParams.get('content');
  const slug = searchParams.get('slug');

  if (!title || !content) {
    return access.respond(
      { error: 'Title and content parameters are required' },
      400
    );
  }

  try {
    const seoData = generateAutoSEO(title, content, slug || '');
    const validation = validateSEOData(seoData);

    return access.respond({
      success: true,
      preview: {
        title: seoData.seo.title,
        description: seoData.seo.description,
        keywords: seoData.seo.keywords.slice(0, 5),
        score: seoData.seo.score,
        suggestions: seoData.seo.suggestions
      },
      validation
    });

  } catch (error) {

    return access.respond(
      { error: 'Failed to generate SEO preview' },
      500
    );
  }
}
