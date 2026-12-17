'use client';

import { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import type QuoteModalComponent from '@/components/QuoteModal';
import { trackEvent } from '@/lib/analytics';

let loadingModal = false;

interface iPadBatteryQuoteButtonProps {
  label?: string;
  product?: string;
  eventLabel?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'float' | 'footer' | 'footer-wa';
  className?: string;
}

export default function IPadBatteryQuoteButton({
  label = 'Request Quote',
  product = 'iPad Batteries',
  eventLabel = 'iPad Battery CTA',
  variant = 'primary',
  className = '',
}: iPadBatteryQuoteButtonProps) {
  const [QuoteModal, setQuoteModal] = useState<typeof QuoteModalComponent | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'open' | 'error'>('idle');

  if (variant === 'footer-wa') {
    return (
      <a
        href={`https://wa.me/85363902425?text=Hi,%20I'm%20interested%20in%20wholesale%20iPad%20batteries`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('whatsapp_click', { event_label: eventLabel })}
        className={className}
      >
        {label}
      </a>
    );
  }

  const baseStyles: Record<string, string> = {
    primary: 'inline-flex items-center justify-center gap-2 bg-[#95f28e] hover:bg-[#b5ffae] text-[#0c2413] font-bold py-3 px-7 rounded-lg transition-all',
    secondary: 'inline-flex items-center justify-center gap-2 bg-[#090d0d] hover:bg-[#116b44] text-white font-semibold py-2.5 px-6 rounded-lg transition-all text-sm',
    outline: 'inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold py-3 px-7 rounded-lg border border-white/20 transition-all',
    float: 'inline-flex items-center gap-2 bg-[#95f28e] hover:bg-[#b5ffae] text-[#0c2413] font-bold py-3 px-5 rounded-full shadow-lg shadow-black/15 hover:shadow-xl transition-all hover:-translate-y-0.5 text-sm',
    footer: 'inline-flex items-center justify-center gap-2 bg-[#95f28e] hover:bg-[#b5ffae] text-[#0c2413] font-bold py-3.5 px-8 rounded-lg text-lg shadow-lg transition-all hover:-translate-y-0.5',
  };

  return (
    <>
      <button
        type="button"
        disabled={status === 'loading'}
        aria-busy={status === 'loading'}
        onClick={async () => {
          if (loadingModal) return;
          trackEvent('quote_cta_click', { event_label: eventLabel });
          if (!QuoteModal) {
            loadingModal = true;
            setStatus('loading');
            try {
              const modal = await import('@/components/QuoteModal');
              setQuoteModal(() => modal.default);
            } catch {
              setStatus('error');
              return;
            } finally {
              loadingModal = false;
            }
          }
          setStatus('open');
        }}
        className={className || baseStyles[variant] || baseStyles.primary}
      >
        {(variant === 'primary' || variant === 'float' || variant === 'footer') && <MessageSquare className="w-5 h-5" />}
        {variant === 'secondary' && <MessageSquare className="w-4 h-4" />}
        {status === 'loading' ? 'Loading…' : status === 'error' ? 'Retry quote' : label}
      </button>
      {QuoteModal && (
        <QuoteModal
          isOpen={status === 'open'}
          onClose={() => setStatus('idle')}
          productName={product}
        />
      )}
    </>
  );
}
