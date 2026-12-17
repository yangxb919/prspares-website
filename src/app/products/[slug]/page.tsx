import { publicPrice, publicOffer } from '@/data/public-prices';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Metadata } from 'next';
import { Product } from '@/types/product';
import s from '../products.module.css';
import { createPublicClient } from '@/utils/supabase-public';
import { ArrowUpRight } from 'lucide-react';
import ProductDetailClient, { ClientProduct } from '@/components/features/ProductDetailClient';
import ProductInfoTabs, { InfoTabsProduct } from '@/components/features/ProductInfoTabs';
import JsonLd from '@/components/JsonLd';

type DetailProduct = Pick<Product, 'name' | 'sku' | 'short_desc' | 'description' | 'type' | 'stock_status'> & {
  images: unknown;
  attributes: unknown;
};

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://www.phonerepairspares.com'
).replace(/\/$/, '');

function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

function getProductSeoDescription(product: Pick<Product, 'name' | 'short_desc'>) {
  const shortDescription = product.short_desc?.trim();
  if (shortDescription && shortDescription.length >= 120 && shortDescription.length <= 155) {
    return shortDescription;
  }

  return `Wholesale ${product.name} from PRSPARES. B2B phone repair parts with model compatibility, batch QC, MOQ support and fast quote from Shenzhen.`;
}

function partImages(images: unknown) {
  if (!Array.isArray(images)) return [];
  const sources = images.filter(image => image?.visible !== false)
    .map(image => typeof image === 'string' ? image : image?.url)
    .filter((src): src is string => typeof src === 'string' && !!src.trim())
    .map(src => /^(?:https?:\/\/|\/)/i.test(src) ? src : '/' + src);
  return Array.from(new Set(sources));
}

function convertToClientProduct(product: DetailProduct): ClientProduct {
  return {
    name: product.name,
    sku: product.sku,
    description: product.short_desc,
    price: publicPrice(product.sku)?.p10,
    images: partImages(product.images),
    stock_status: product.stock_status,
  };
}

function convertToInfoTabsProduct(product: DetailProduct): InfoTabsProduct {
  return {
    name: product.name,
    sku: product.sku,
    description: product.description || product.short_desc,
    category: product.type,
    specs: (Array.isArray(product.attributes) ? product.attributes : []).flatMap(attribute => {
      if (attribute?.visible === false || typeof attribute?.name !== 'string' || !attribute.name.trim()) return [];
      const label = attribute.name.trim().replace(/[_-]/g, ' ');
      if (/price|pricing|cost|discount|currency|msrp|wholesale|\btax\b|\bmeta(?:data)?\b|private|internal|价格|单价|售价|成本|折扣|货币|内部|元数据/i.test(label)) return [];
      const value = attribute.value ?? (Array.isArray(attribute.options)
        ? attribute.options.filter((option: unknown) => typeof option === 'string' || typeof option === 'number').join(', ')
        : '');
      if (typeof value !== 'string' && typeof value !== 'number') return [];
      return String(value).trim() ? [{ name: attribute.name, value: String(value) }] : [];
    }),
  };
}

// 2026-09-02：原本是 revalidate = 0（每个请求都直接打 Supabase）。
// 这条动态路由排在 /products/screens 等静态路由之后，也就是说凡是命中不到的
// 路径都会落到这里、各打一次库 —— 爬虫扫一批不存在的 URL 就能把库打满，
// 而 08-10 那次全站 404 的根因正是 Supabase 出站流量撑爆额度。
// 放宽爬虫闸之前必须先堵上。缓存 1 小时，与 /blog 系列保持一致。
export const revalidate = 3600;

// Function to get related products from database
async function getRelatedProducts(currentProductId: string | number, limit: number = 3): Promise<{ id: string; slug: string; name: string; imageSrc?: string }[]> {
  const supabase = createPublicClient();

  try {
    const { data: products, error } = await supabase
      .from('catalog_products')
      .select('id, name, slug, images')
      .eq('status', 'publish')
      .neq('id', currentProductId) // Exclude current product
      .order('created_at', { ascending: false }) // Get latest products
      .limit(limit);

    if (error) {
      console.error('Error fetching related products');
      return [];
    }

    return products?.map((product: any) => ({
      id: String(product.id),
      slug: String(product.slug),
      name: String(product.name),
      imageSrc: partImages(product.images)[0],
    })) || [];
  } catch {
    console.error('Error fetching related products');
    return [];
  }
}

// 生成动态元数据
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const supabase = createPublicClient();
  
  const { data: productData } = await supabase
    .from('catalog_products')
    .select('name, short_desc')
    .eq('slug', params.slug)
    .eq('status', 'publish')
    .single();

  if (!productData) {
    return {
      title: 'Product Not Found - PRSPARES',
      description: 'Sorry, the mobile repair part you are looking for does not exist.'
    };
  }

  const description = getProductSeoDescription(productData);

  return {
    title: `${productData.name} - PRSPARES Mobile Parts`,
    description,
    alternates: {
      canonical: `/products/${params.slug}`,
    },
    openGraph: {
      title: `${productData.name} - PRSPARES Mobile Parts`,
      description,
      type: 'website',
      url: `/products/${params.slug}`,
    },
  };
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const supabase = createPublicClient();
  
  try {
    const { data: product, error } = await supabase
      .from('catalog_products')
      .select('id, name, slug, sku, short_desc, description, type, stock_status, images, attributes')
      .eq('slug', params.slug)
      .eq('status', 'publish')
      .single();

    if (error) throw error;
    if (!product) notFound();

    const relatedProducts = await getRelatedProducts(product.id, 3);
    const productDescription = getProductSeoDescription(product);
    const productSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: productDescription,
      sku: product.sku,
      image: partImages(product.images).map(src => /^https?:\/\//i.test(src) ? src : absoluteUrl(src)),
      brand: {
        '@type': 'Brand',
        name: 'PRSPARES',
      },
      category: product.type || 'Mobile Phone Repair Parts',
      url: absoluteUrl(`/products/${product.slug}`),
    };

    const productPrice = publicPrice(product.sku);
    if (productPrice) {
      productSchema.offers = {
        ...publicOffer(productPrice),
        availability:
          product.stock_status === 'outofstock'
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
        seller: {
          '@type': 'Organization',
          name: 'PRSPARES',
        },
      };
    }

    const productJsonLd = [
      productSchema,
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
            name: 'Products',
            item: absoluteUrl('/products'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: absoluteUrl(`/products/${product.slug}`),
          },
        ],
      },
    ];

    return (
      <main>
        <JsonLd data={productJsonLd} />
        <ProductDetailClient key={product.slug} product={convertToClientProduct(product)} />
        <ProductInfoTabs key={product.id} product={convertToInfoTabsProduct(product)} />
        {relatedProducts.length > 0 && (
          <section className={s.tint}>
            <div className={s.block}>
              <p className={s.kicker}>More from the catalog</p>
              <h2>Related parts</h2>
              <div className={s.parts}>
                {relatedProducts.map(related => (
                  <Link key={related.id} href={`/products/${related.slug}`}>
                    {related.imageSrc && <span className={s.photo}>
                      <Image src={related.imageSrc} alt="" fill sizes="104px" className="object-contain" />
                    </span>}
                    <span><strong>{related.name}</strong><span className={s.more}>View details <ArrowUpRight /></span></span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    );
  } catch {
    console.error('Product detail page unavailable');
    notFound();
  }
} 
