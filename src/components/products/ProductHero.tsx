import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { StoreCategories } from '@/app/StoreNavigation';
import { productMenuCategories } from '@/data/product-taxonomy';
import home from '@/app/home-catalog.module.css';
import s from '@/app/products/products.module.css';

const art = {
  group: 'parts-group',
  screens: 'parts-screens',
  batteries: 'parts-batteries',
  'small-parts': 'parts-small-parts',
  assembly: 'display-assembly',
  'repair-tools': 'tools',
  'tablet-watch': 'tabletWatch',
};

type Props = {
  image: keyof typeof art;
  title: string;
  label: string;
  description: React.ReactNode;
  children: React.ReactNode;
  parent?: { name: string; href: string };
};

export default function ProductHero({ image, title, label, description, children, parent }: Props) {
  const active = image === 'assembly' ? 'screens' : image;
  const cutout = image === 'repair-tools' || image === 'tablet-watch';
  return (
    <>
      <section className={s.hero}>
        <div className={s.stage}>
          <div className={s.intro}>
            <nav aria-label="Breadcrumb" className={s.trail}>
              {image === 'group' ? <Link href="/">Home</Link> : <Link href="/products">Products</Link>}
              {parent && <><ChevronRight /><Link href={parent.href}>{parent.name}</Link></>}
              <ChevronRight /><span aria-current="page">{label}</span>
            </nav>
            <h1>{title}<span>.</span></h1>
            <p>{description}</p>
          </div>
          <div aria-hidden="true" className={s.art}>
            {cutout ? (
              <div className={s.cutout} data-part={art[image]}>
                <Image src="/hero/catalog-components.webp" alt="" width={2172} height={724} priority quality={82}
                  sizes="(max-width: 448px) 242vw, (max-width: 720px) 1087px, (max-width: 960px) 119vw, (max-width: 1590px) 129vw, 2041px" />
              </div>
            ) : (
              <Image src={`/hero/${art[image]}.webp`} alt="" width={1350} height={900} priority quality={82}
                sizes="(max-width: 448px) 88vw, (max-width: 720px) 395px, (max-width: 960px) 44vw, (max-width: 1580px) 47vw, 742px" />
            )}
          </div>
          <div className={s.actions}>{children}</div>
        </div>
      </section>
      <div className={home.home}>
        <StoreCategories active={`/products/${active}`}
          families={productMenuCategories.map(({ name, path, icon }) => ({ name, href: path, icon }))} />
      </div>
    </>
  );
}
