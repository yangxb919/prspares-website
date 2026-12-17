import Image from 'next/image';
import Link from 'next/link';
import { StoreHeader } from '../StoreNavigation';
import { productMenuCategories } from '@/data/product-taxonomy';
import home from '../home-catalog.module.css';
import s from './products.module.css';

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.catalog}>
      <div className={home.home}>
        <StoreHeader families={productMenuCategories.map(({ name, path, icon }) => ({ name, href: path, icon }))}
          logo={<Link className={home.logo} href="/" aria-label="PRSPARES home">
            <Image src="/hero/prspares-wordmark.webp" width={460} height={131} alt="PRSPARES" unoptimized loading="eager" />
          </Link>} />
      </div>
      {children}
    </div>
  );
}
