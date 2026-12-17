'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Check, Copy } from 'lucide-react';
import s from './contact.module.css';

const shenzhenTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function OfficeClock() {
  const [time, setTime] = useState('');

  useEffect(() => {
    let timer: number;
    function update() {
      const now = new Date();
      setTime(shenzhenTime.format(now));
      timer = window.setTimeout(update, 60000 - now.getTime() % 60000);
    }
    update();
    return () => window.clearTimeout(timer);
  }, []);

  const [hours, minutes] = time ? time.split(':').map(Number) : [0, 0];
  return (
    <span className={s.localTime}>
      <span className={s.clockIcon} aria-hidden="true">
        <i style={{ transform: `rotate(${hours * 30 + minutes / 2}deg)` }} />
        <i style={{ transform: `rotate(${minutes * 6}deg)` }} />
      </span>
      {time ? <time dateTime={time} aria-label={`Shenzhen local time ${time}`}>{time}</time> : 'UTC+8'}
    </span>
  );
}

export function ContactValue({ label, href, value }: { label: string; href: string; value: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  const timeout = useRef<number>();
  const [status, setStatus] = useState<'copied' | 'manual' | null>(null);
  const isChat = href.startsWith('https://');
  const isPhone = href.startsWith('tel:');

  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    button.focus({ preventScroll: true });
    try {
      await navigator.clipboard.writeText(value);
      if (document.activeElement !== button) return;
      setStatus('copied');
    } catch {
      if (document.activeElement !== button) return;
      if (link.current) {
        const range = document.createRange();
        range.selectNodeContents(link.current);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setStatus('manual');
    }
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setStatus(null), 2600);
  }

  return (
    <div className={isPhone ? s.phone : s.value}>
      <a href={href} ref={link} aria-label={`${label} ${value}`}
        target={isChat ? '_blank' : undefined} rel={isChat ? 'noopener noreferrer' : undefined}>
        {value}
      </a>
      <button className={s.copy} type="button" aria-label={`Copy ${label}`} title={`Copy ${label}`}
        onClick={copy} onBlur={() => setStatus(null)}>
        {status === 'copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
      </button>
      {status && (
        <span className={s.toast} role="status">
          {status === 'copied' ? <><Check aria-hidden /> {label} copied</> : 'Select and copy the highlighted details.'}
        </span>
      )}
    </div>
  );
}
