'use client';

import { getAttribution, type Attribution } from '@/lib/attribution';

export interface RfqInput {
  name: string;
  email: string;
  message: string;
  company?: string;
  phone?: string;
  productInterest?: string;
  pageUrl?: string;
  ip?: string;
  submittedAt?: string;
  /** Cloudflare Turnstile token from the widget. Required in production. */
  turnstileToken?: string;
  /** Honeypot field — must be empty. Bots tend to fill every input. */
  honeypot?: string;
  /** First-touch content attribution. Auto-captured if omitted. */
  attribution?: Attribution;
}

export interface RfqPayload {
  requestId?: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  productInterest: string;
  message: string;
  pageUrl: string;
  ip: string;
  submittedAt: string;
  turnstileToken?: string;
  honeypot?: string;
  attribution?: Attribution;
}

function normalizeIp(ip?: string): string {
  if (!ip) return '';
  const normalized = ip.trim();
  if (!normalized) return '';
  if (normalized.toLowerCase() === 'unknown' || normalized.toLowerCase() === 'unable to get') {
    return '';
  }
  return normalized;
}

function validate(payload: RfqPayload) {
  if (!payload.name) {
    throw new Error('Name is required');
  }
  if (!payload.email || !/^\S+@\S+\.\S+$/.test(payload.email)) {
    throw new Error('A valid email is required');
  }
  if (!payload.message) {
    throw new Error('Message is required');
  }
}

export async function notifyRfqByEmail(payload: RfqPayload): Promise<void> {
  const response = await fetch('/api/send-rfq-email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => null);

  const result = await response?.json().catch(() => null);
  if (response?.ok && result?.success === true && (result.dbOk === true || result.emailOk === true)) {
    return;
  }
  if (response?.status === 429) throw new Error('Please wait a minute before trying again.');
  if (response?.status === 400 || response?.status === 403) {
    throw new Error('We could not validate your inquiry. Please check your details and try again.');
  }
  if (response?.status === 500 && result?.error === 'Failed to record inquiry') {
    throw new Error('We could not receive your inquiry. Please try again or contact us directly.');
  }
  throw new Error('We could not confirm receipt. Please check with us before sending again.');
}

const sending = new Map<string, Promise<RfqPayload>>();
const pendingIds = new Map<string, string>();

function newRequestId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return crypto.randomUUID();
  if (typeof globalThis.crypto?.getRandomValues !== 'function') return;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

async function sendDraft(payload: RfqPayload, draft: string): Promise<RfqPayload> {
  // Persist only a digest and an opaque ID. Storage may be blocked in embedded browsers.
  let storageKey: string | undefined;
  let saved: string | null = null;
  try {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(draft));
    storageKey = 'prspares:rfq:' + Array.from(new Uint8Array(hash)).join('.');
    saved = window.sessionStorage.getItem(storageKey);
  } catch {}

  const key = storageKey || draft;
  const requestId = pendingIds.get(key) ||
    (saved && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved)
      ? saved : newRequestId());
  if (requestId) {
    payload.requestId = requestId;
    pendingIds.set(key, requestId);
    try { if (storageKey) window.sessionStorage.setItem(storageKey, requestId); } catch {}
  }

  await notifyRfqByEmail(payload);
  pendingIds.delete(key);
  try { if (storageKey) window.sessionStorage.removeItem(storageKey); } catch {}
  return payload;
}

export async function submitRfqAndNotify(input: RfqInput): Promise<RfqPayload> {
  const payload: RfqPayload = {
    name: input.name.trim(),
    email: input.email.trim(),
    company: input.company?.trim() || '',
    phone: input.phone?.trim() || '',
    productInterest: input.productInterest?.trim() || '',
    message: input.message.trim(),
    pageUrl: input.pageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
    ip: normalizeIp(input.ip),
    submittedAt: input.submittedAt || new Date().toISOString(),
    turnstileToken: input.turnstileToken,
    honeypot: input.honeypot,
    // First-touch content attribution: which page/referrer brought the buyer
    // in. Auto-captured from the first-party cookie so every RFQ entry point
    // (wholesale-inquiry, quote modals, SEA LPs) is covered without per-form wiring.
    attribution: input.attribution || getAttribution(),
  };

  validate(payload);

  const draft = JSON.stringify([
    payload.name, payload.email, payload.company, payload.phone, payload.productInterest, payload.message,
  ]);
  const active = sending.get(draft);
  if (active) return active;
  const attempt = sendDraft(payload, draft).finally(() => sending.delete(draft));
  sending.set(draft, attempt);
  return attempt;
}
