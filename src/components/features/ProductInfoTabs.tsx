'use client';

import { useState } from 'react';
import Link from 'next/link';
import s from '@/app/products/products.module.css';

export interface InfoTabsProduct {
  name: string;
  sku?: string;
  description?: string;
  category?: string;
  specs: { name: string; value: string }[];
}

export default function ProductInfoTabs({ product }: { product: InfoTabsProduct }) {
  const [specs, setSpecs] = useState(false);
  return (
    <section className={s.block} aria-label="Product information">
      <div className={s.tabs}>
        <button aria-pressed={!specs} onClick={() => setSpecs(false)}>Product details</button>
        <button aria-pressed={specs} onClick={() => setSpecs(true)}>Specifications</button>
      </div>
      {specs ? (
        <dl className={s.specs}>
          <div><dt>Product</dt><dd>{product.name}</dd></div>
          {product.sku && <div><dt>SKU</dt><dd>{product.sku}</dd></div>}
          {product.category && <div><dt>Type</dt><dd>{product.category}</dd></div>}
          {product.specs.map((spec, index) => <div key={index}><dt>{spec.name}</dt><dd>{spec.value}</dd></div>)}
          <div><dt>Warranty</dt><dd><Link href="/warranty-and-rma">Check coverage for this part</Link></dd></div>
        </dl>
      ) : (
        <div className={s.description}>
          {product.description && <p>{product.description}</p>}
          <p>Include your device model, part number and quantity when requesting a quote. For help matching a part, send a photo of the original connector.</p>
        </div>
      )}
    </section>
  );
}
