'use client';

import { useState, KeyboardEvent } from 'react';
import dynamic from 'next/dynamic';
import Image, { ImageProps } from 'next/image';
import 'yet-another-react-lightbox/styles.css';

type ViewerProps = { src: string; alt: string; close: () => void };

const Viewer = dynamic<ViewerProps>(async () => {
  const modules = await Promise.all([
    import('yet-another-react-lightbox'),
    import('yet-another-react-lightbox/plugins/zoom'),
  ]).catch(() => null);

  if (!modules) {
    return function ViewerFallback({ src, close }: ViewerProps) {
      return (
        <span role="status" className="flex flex-wrap items-center gap-4 text-sm">
          <a href={src} target="_blank" rel="noopener noreferrer" className="underline">Open full image</a>
          <button type="button" onClick={close}>Close</button>
        </span>
      );
    };
  }

  const [{ default: Lightbox }, { default: Zoom }] = modules;
  return function Viewer({ src, alt, close }: ViewerProps) {
    return (
      <Lightbox
        open
        close={close}
        slides={[{ src, alt }]}
        plugins={[Zoom]}
        carousel={{ finite: true }}
        controller={{ closeOnBackdropClick: true }}
        render={{ buttonPrev: () => null, buttonNext: () => null }}
      />
    );
  };
}, { ssr: false });

export function toCloudinaryHighRes(url: string): string {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  if (/w_\d+/.test(url)) return url.replace(/w_\d+/g, 'w_1600');
  return url.replace('/upload/', '/upload/w_1600/');
}

interface LightboxImageProps extends Omit<ImageProps, 'onClick' | 'src'> {
  src: string;
  hiResSrc?: string;
  native?: boolean;
}

export default function LightboxImage({ hiResSrc, alt, style, src, native, ...rest }: LightboxImageProps) {
  const [open, setOpen] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const altText = alt || '';
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen(true);
    }
  };

  if (native && failedSrc === src) {
    return (
      <span className="block bg-gray-200 rounded-lg p-8 text-center text-gray-500 my-4">
        <svg className="w-16 h-16 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="block text-sm">Image failed to load</span>
        <span className="block text-xs text-gray-400 mt-1 break-all">{altText}</span>
      </span>
    );
  }

  const Photo = native ? 'img' : Image;
  return (
    <>
      <Photo
        {...rest}
        src={src}
        alt={altText}
        role="button"
        tabIndex={0}
        ref={native ? (img) => {
          if (img?.complete && !img.naturalWidth) setFailedSrc(src);
        } : undefined}
        aria-label={`Click to enlarge: ${altText || 'image'}`}
        onClick={() => setOpen(true)}
        onKeyDown={onKey}
        onError={native ? () => setFailedSrc(src) : rest.onError}
        style={{ cursor: 'zoom-in', ...style }}
      />
      {open && <Viewer src={hiResSrc || toCloudinaryHighRes(src) || src} alt={altText} close={() => setOpen(false)} />}
    </>
  );
}
