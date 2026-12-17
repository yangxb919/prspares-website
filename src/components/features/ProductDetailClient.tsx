'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import InquiryModal from '@/components/InquiryModalLazy';
import WaQuickLink from '@/components/products/WaQuickLink';
import s from '@/app/products/products.module.css';

export interface ClientProduct {
  name: string;
  sku?: string;
  description?: string;
  price?: number;
  images: string[];
  stock_status?: string;
}

export default function ProductDetailClient({ product }: { product: ClientProduct }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const images = product.images.filter(src => !failed.includes(src));
  const current = index % (images.length || 1);
  const message = `Hi, I'm interested in wholesale ${product.name}${product.sku ? ` (SKU: ${product.sku})` : ''}. Please send your current tier pricing.`;

  return (
    <>
      <section className={s.dark}>
        <div className={s.detail} data-empty={!images.length || undefined}>
          <nav className={s.trail} aria-label="Breadcrumb">
            <Link href="/">Home</Link><ChevronRight /><Link href="/products">Products</Link>
            <ChevronRight /><span aria-current="page">{product.sku || product.name}</span>
          </nav>
          {images.length > 0 && <div className={s.gallery}>
            <div className={s.mainImage}>
              <Image src={images[current]} alt={product.name} fill priority sizes="(max-width: 720px) 90vw, 44vw"
                className="object-contain p-4" onError={() => setFailed(prev => [...prev, images[current]])} />
              {images.length > 1 && (
                <>
                  <button className={s.prev} aria-label="Previous image" onClick={() => setIndex(current + images.length - 1)}><ChevronLeft /></button>
                  <button className={s.next} aria-label="Next image" onClick={() => setIndex(current + 1)}><ChevronRight /></button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className={s.thumbs}>
                {images.map((src, i) => (
                  <button key={src} aria-label={`View image ${i + 1}`} aria-pressed={i === current} onClick={() => setIndex(i)}>
                    <Image src={src} alt="" width={64} height={64} className="object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>}
          <div className={s.summary}>
            <p className={s.kicker}>Wholesale repair parts</p>
            <h1>{product.name}<span>.</span></h1>
            {product.description && <p>{product.description}</p>}
            <div className={s.price}>
              {product.price !== undefined ? <><strong>${product.price.toFixed(2)}</strong> USD per unit · 10+ pcs</> : <strong>Price on request</strong>}
              <span>{product.stock_status === 'outofstock' ? 'Out of stock' :
                product.stock_status === 'instock' ? 'In stock' : 'Confirm availability with your quote'}</span>
            </div>
            <div className={s.actions}>
              <button className={s.primary} onClick={() => setOpen(true)}>{images.length ? 'Request a quote' : 'Request photos & pricing'} <ArrowUpRight /></button>
              <WaQuickLink className={s.secondary} message={message} eventLabel={`PDP WA: ${product.name}`}>WhatsApp <ArrowUpRight /></WaQuickLink>
            </div>
            <Link className={s.policy} href="/warranty-and-rma">Warranty &amp; returns</Link>
          </div>
        </div>
      </section>
      {open && <InquiryModal isOpen onClose={() => setOpen(false)} defaultMessage={images.length ? message : `Please send product photos and pricing for ${product.name} ${product.sku ?? ''}.`} />}
    </>
  );
}
