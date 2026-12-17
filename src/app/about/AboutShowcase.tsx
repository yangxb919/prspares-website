'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Maximize2, Play, X } from 'lucide-react';
import s from './about.module.css';

const stories = [
  {
    title: 'Our sourcing team',
    text: 'From our office in Huaqiangbei, we check stock and pricing with local suppliers so you can combine different models in one order.',
    photo: '/hero/about/sourcing-team.webp',
    height: 596,
    alt: 'The PRSPARES sourcing team working at desks in Shenzhen',
  },
  {
    title: 'Screen selection',
    text: 'For iPhone repairs, we help you compare refurbished original screens, Soft OLED, Hard OLED and Incell LCD by cost and performance.',
    photo: '/hero/about/screen-assembly.webp',
    height: 572,
    alt: 'Technicians handling individual phone screens on an assembly line',
  },
  {
    title: 'Quality control',
    text: 'We inspect each batch before packing. We test display quality and touch response on screens, and check battery capacity and voltage.',
    photo: '/hero/about/inspection.webp',
    height: 596,
    alt: 'A technician inspecting a component under a microscope',
  },
];

export default function AboutShowcase() {
  const viewer = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [active, setActive] = useState<number | 'film' | null>(null);
  const [filmError, setFilmError] = useState(false);
  const photo = typeof active === 'number' ? stories[active] : null;

  function open(item: number | 'film') {
    setFilmError(false);
    setActive(item);
    viewer.current?.showModal();
  }

  function move(step: number) {
    if (typeof active === 'number') setActive((active + step + stories.length) % stories.length);
  }

  return (
    <>
      <section className={s.hero} aria-labelledby="intro">
        <div className={`${s.wrap} ${s.stage}`}>
          <div className={s.view}>
            <Image src="/hero/about/shenzhen.webp" width={1440} height={688} alt="" priority
              sizes="(max-width: 690px) 106vw, (max-width: 2050px) 68vw, 1560px" />
          </div>
          <div className={s.headline}>
            <div className={s.eyebrow}>About PRSPARES</div>
            <h1 id="intro">Phone repair parts <br />from Shenzhen<span>.</span></h1>
            <p>We supply screens, batteries and small parts in bulk to repair shops, distributors and refurbishers.</p>
            <div className={s.actions}>
              <Link className={s.primary} href="/products">Browse products <ArrowRight aria-hidden /></Link>
              <button type="button" className={s.play} aria-haspopup="dialog" onClick={() => open('film')}
                aria-label="Watch the 20-second company film">
                <span className={s.playIcon}><Play aria-hidden /></span>Watch film <span className={s.length}>0:20</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={`${s.wrap} ${s.inside}`} aria-labelledby="inside">
        <div className={s.sectionHead}>
          <h2 id="inside">Inside PRSPARES</h2>
          <Link className={s.place} href="/contact#office">
            <MapPin aria-hidden /> Huaqiangbei, Shenzhen <ArrowUpRight aria-hidden />
          </Link>
        </div>
        <div className={s.stories}>
          {stories.map(({ title, text, photo, height, alt }, i) => (
            <article key={title}>
              <button type="button" className={s.zoom} aria-haspopup="dialog" aria-label={`Enlarge ${title.toLowerCase()} photo`}
                onClick={() => open(i)}>
                <Image src={photo} alt={alt} width={1060} height={height} unoptimized />
                <span><Maximize2 aria-hidden /></span>
              </button>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <dialog ref={viewer} className={s.viewer} aria-labelledby="media-title"
        onClose={() => setActive(null)}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const b = event.currentTarget.getBoundingClientRect();
          if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) {
            event.currentTarget.close();
          }
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') move(-1);
          if (event.key === 'ArrowRight') move(1);
        }}>
        <div className={s.toolbar}>
          <div>
            {typeof active === 'number' && <span className={s.index} aria-hidden>{active + 1} / {stories.length}</span>}
            <h2 id="media-title" aria-live="polite">{photo?.title ?? 'Inside PRSPARES'}</h2>
          </div>
          <div className={s.controls}>
            {photo && (
              <>
                <button type="button" aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft aria-hidden /></button>
                <button type="button" aria-label="Next photo" onClick={() => move(1)}><ChevronRight aria-hidden /></button>
              </>
            )}
            <button type="button" aria-label="Close" onClick={() => viewer.current?.close()}><X aria-hidden /></button>
          </div>
        </div>
        {photo && (
          <div className={s.media}
            onTouchStart={({ touches }) => {
              touchStart.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
            }}
            onTouchEnd={({ changedTouches }) => {
              const start = touchStart.current;
              touchStart.current = null;
              if (!start) return;
              const dx = changedTouches[0].clientX - start.x;
              const dy = changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? -1 : 1);
            }}>
            <Image key={photo.photo} src={photo.photo} alt={photo.alt} width={1060} height={photo.height}
              loading="eager" unoptimized />
          </div>
        )}
        {active === 'film' && (filmError ? (
          <p className={s.unavailable} role="status">
            Video unavailable. <button type="button" onClick={() => setActive(0)}>View the photos</button>
          </p>
        ) : (
          <video className={s.film} controls playsInline muted autoPlay src="/hero/about/inside-prspares.mp4"
            aria-label="Silent footage of Shenzhen, the sourcing office, phone screen assembly and a technician inspecting parts under a microscope"
            onError={() => setFilmError(true)} />
        ))}
      </dialog>
    </>
  );
}
