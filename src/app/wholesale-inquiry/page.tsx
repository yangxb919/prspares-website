'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, ChevronDown, Mail, MessageCircle, Phone, Plus, Send, X,
} from 'lucide-react';
import { useTurnstile } from '@/components/common/Turnstile';
import Honeypot from '@/components/common/Honeypot';
import { markAsHumanVerified, trackEvent } from '@/lib/analytics';
import { waLink, WA_PREFILL } from '@/lib/whatsapp';
import { submitRfqAndNotify } from '@/lib/rfq-client';

import { productMenuCategories } from '@/data/product-taxonomy';
import { StoreHeader } from '../StoreNavigation';
import home from '../home-catalog.module.css';
import PartsList, { parseParts, partText, type Part } from './PartsList';
import s from './inquiry.module.css';

interface FormData {
  company: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  // `products` is the routing category. Its dropdown was removed in the V2 form
  // pass, but the field stays: a `?product=`/`?category=` deep link still writes
  // the category here so sales keeps the product source. It just no longer has a
  // buyer-facing control.
  products: string;
  models: string;
  heardAbout: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

type SelectedProductLine = {
  name: string;
  url: string;
};

const REQUIREMENT_PLACEHOLDER = `iPhone 13 Soft OLED x20
iPhone 14 battery x30
Ship to London, UK`;

const REQUIREMENT_CHIPS = [
  { label: 'Compare grades', snippet: 'Please compare Original / OEM / aftermarket grades.' },
  { label: 'Ship to', snippet: 'Ship to: ' },
  { label: 'Models & qty', snippet: 'Models & qty:\n- ' },
  { label: 'Current supplier', snippet: 'Currently buying from: ' },
  { label: 'My business', snippet: 'My business: ' },
];

const faqItems = [
  {
    q: 'How should a repair business choose a wholesale phone parts supplier in China?',
    a: 'Before comparing only unit price, buyers should check model coverage, available quality grades, stock confirmation process, defect handling, shipping route options and how clearly the supplier can quote mixed-model lists.',
  },
  {
    q: 'What information should I prepare before requesting a wholesale phone parts quote?',
    a: 'Prepare the phone models, part categories, estimated quantity range, target quality grade, destination country and any packing or shipping requirements. This lets the supplier confirm stock, alternatives and freight constraints faster.',
  },
  {
    q: 'How do I compare screen or battery quality grades before a bulk order?',
    a: 'Ask the supplier to separate original, premium aftermarket and standard aftermarket options instead of mixing them in one quote. Compare compatibility, warranty handling, visible defects, packaging and route limitations for batteries.',
  },
  {
    q: 'What should I check before placing a first order with a phone parts wholesaler?',
    a: 'Start by confirming exact model compatibility, replacement policy, test process, shipping route and whether the supplier can quote the same SKU list repeatedly. A sample or smaller first batch can reduce procurement risk.',
  },
  {
    q: 'When is a mixed-model order better than a single-SKU wholesale order?',
    a: 'Mixed-model orders fit repair shops and distributors that need coverage across common repairs. They help test supplier responsiveness and stock breadth before committing to deeper volume on one model or grade.',
  },
];

function normalizeProductUrl(value: string | null) {
  if (!value || typeof window === 'undefined') return '';

  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin) return '';
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '';
  }
}

function absoluteProductUrl(value: string) {
  if (!value || typeof window === 'undefined') return '';
  return new URL(value, window.location.origin).toString();
}

/** `?product=` / `?category=` values that are category aliases, not product lines. */
const DEEP_LINK_CATEGORY_MAP: Record<string, string> = {
  Screens: 'LCD/OLED Screens',
  Screen: 'LCD/OLED Screens',
  'LCD/OLED Screens': 'LCD/OLED Screens',
  'LCD and OLED Screens': 'LCD/OLED Screens',
  'Screen Assembly': 'LCD/OLED Screens',
  'Screen Assembly with Frame': 'LCD/OLED Screens',
  Batteries: 'Batteries',
  Battery: 'Batteries',
  'Phone Batteries': 'Batteries',
  'iPad Batteries': 'Batteries',
  'Small Parts': 'Small Parts',
  'Rear Camera': 'Small Parts',
  'Charging Port': 'Small Parts',
  'Repair Tools': 'IC Chips & Repair Tools',
  'Repair Tools and IC Chips': 'IC Chips & Repair Tools',
  Multiple: 'Multiple Categories',
  'Multiple Categories': 'Multiple Categories',
  'IC Chips & Repair Tools': 'IC Chips & Repair Tools',
};

type DeepLinkResolution = {
  category: string;
  selectedProduct: SelectedProductLine | null;
};

/**
 * Resolve an inbound `?product=` / `?category=` / `?productUrl=` deep link.
 *
 * `productUrl` is OPTIONAL and only ever becomes a "view source" link. Most live
 * deep links carry no productUrl at all (e.g.
 * `?product=iPhone+13+Pro+Max+OLED+Screen+Assembly&category=LCD%2FOLED+Screens`),
 * and gating the product name on productUrl silently dropped it for those.
 *
 * A `product` value that is itself a category alias is only a category hint;
 * anything else names a real product line and must survive.
 *
 * Kept as a plain, side-effect-free function so scripts/rfq-form-contract.mjs
 * can extract and execute this exact code against real inbound URLs.
 */
function resolveDeepLink(productParam: string, categoryParam: string, productUrl: string): DeepLinkResolution {
  // URLSearchParams has already decoded spaces. A remaining "+" belongs to the product name.
  const cleaned = productParam.trim();
  const cleanedCategory = categoryParam.trim();
  const category = cleanedCategory
    ? DEEP_LINK_CATEGORY_MAP[cleanedCategory] || cleanedCategory
    : DEEP_LINK_CATEGORY_MAP[cleaned] || '';
  const isCategoryAlias = Boolean(cleaned) && Boolean(DEEP_LINK_CATEGORY_MAP[cleaned]);
  const selectedProduct = cleaned && !isCategoryAlias ? { name: cleaned, url: productUrl } : null;
  return { category, selectedProduct };
}

/** Remove only RFQ selection params while preserving attribution and the hash. */
function clearDeepLinkParams(currentUrl: string): string {
  const url = new URL(currentUrl);
  url.searchParams.delete('product');
  url.searchParams.delete('category');
  url.searchParams.delete('productUrl');
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Build the `productInterest` payload field from the routing category and the
 * selected product line. Joins only the non-empty parts with ` | `, so a
 * product-only deep link (a selected product with no category) yields exactly
 * the product name — never a leading `" | "` separator — while category +
 * product stays `Category | Product`. Removing the Products dropdown made the
 * category empty for such links, which the old `${category} | ${name}` template
 * would have turned into a stray leading separator.
 *
 * Kept as a plain, side-effect-free function so scripts/rfq-form-contract.mjs
 * can extract and execute this exact code.
 */
function buildProductInterest(category: string, productName: string): string {
  return [category, productName].filter(Boolean).join(' | ');
}

/** Assemble the admin message with one deterministic newline between sections. */
function buildRfqMessage(
  category: string,
  productName: string,
  productUrl: string,
  models: string,
  country: string,
  heardAbout: string,
  buyerMessage: string,
): string {
  return [
    '[Wholesale Inquiry]',
    productName ? `Selected product: ${productName}` : '',
    productUrl ? `Product source: ${productUrl}` : '',
    category ? `Products: ${category}` : '',
    models ? `Models/Brands: ${models}` : '',
    country ? `Country: ${country}` : '',
    heardAbout ? `Heard about us: ${heardAbout}` : '',
    buyerMessage ? `Details: ${buyerMessage}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export default function WholesaleInquiryPage() {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const [formData, setFormData] = useState<FormData>({
    company: '',
    name: '',
    email: '',
    phone: '',
    country: '',
    products: '',
    models: '',
    heardAbout: '',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitState, setSubmitState] = useState<'idle' | 'sending' | 'received'>('idle');
  const isSubmitting = submitState === 'sending';
  const received = submitState === 'received';
  const [submitError, setSubmitError] = useState('');
  const [formStarted, setFormStarted] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const reviewRef = useRef<HTMLDialogElement>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [previousList, setPreviousList] = useState<{
    parts: Part[];
    source: SelectedProductLine | null;
    category: string;
    url: string;
  } | null>(null);
  const productName = parts.map(partText).join(' · ');
  const [selectedProductLine, setSelectedProductLine] = useState<SelectedProductLine | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const { category, selectedProduct } = resolveDeepLink(
      url.searchParams.get('product') || '',
      url.searchParams.get('category') || '',
      normalizeProductUrl(url.searchParams.get('productUrl')),
    );

    // The product name is kept whether or not a productUrl came with it.
    if (selectedProduct) {
      setSelectedProductLine(selectedProduct);
      setParts(parseParts(selectedProduct.name, true));
    }

    // A deep link may pre-select the routing category, and nothing else. It must
    // never write into `models` or `message`: a box that already contains words
    // stops the buyer writing their own, which is how RFQs used to arrive with a
    // canned sentence and mutually contradictory fields. The chosen product line
    // still reaches sales through `productInterest` and the summary panel below.
    if (category) {
      setFormData((prev) => ({ ...prev, products: category }));
    }
  }, []);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const {
    token: turnstileToken,
    isVerified: isTurnstileVerified,
    TurnstileWidget,
  } = useTurnstile(turnstileSiteKey);
  const honeypotRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isTurnstileVerified) markAsHumanVerified();
  }, [isTurnstileVerified]);

  const scrollToForm = () => {
    document.getElementById('name')?.focus({ preventScroll: true });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    trackEvent('quote_cta_click', {
      event_label: 'Wholesale Inquiry Hero CTA',
      from_page: '/wholesale-inquiry',
      slot: 'hero_primary',
    });
  };

  const markFormStarted = () => {
    if (formStarted) return;
    setFormStarted(true);
    trackEvent('begin_form', { form_name: 'wholesale_inquiry' });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormData]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (submitError) setSubmitError('');
    markFormStarted();
  };

  const clearDeepLinkSelection = () => {
    setPreviousList(null);
    setParts(current => current.filter(part => !part.fromLink));
    setSelectedProductLine(null);
    setFormData((prev) => ({ ...prev, products: '' }));
    window.history.replaceState(window.history.state, '', clearDeepLinkParams(window.location.href));
  };

  const updateParts = (next: Part[], action?: 'remove' | 'replace' | 'paste') => {
    const previousUrl = window.location.href;
    if (selectedProductLine) {
      // Only update products that were already in the URL. Pasted and manual rows stay private.
      const linked = next.filter(part => part.fromLink).map(partText).join(' · ');
      if (!linked) {
        clearDeepLinkSelection();
      } else if (linked !== selectedProductLine.name) {
        const url = new URL(previousUrl);
        url.searchParams.set('product', linked);
        window.history.replaceState(window.history.state, '', url);
        setSelectedProductLine({ ...selectedProductLine, name: linked });
      }
    }
    setParts(next);
    setPreviousList(action ? {
      parts, source: selectedProductLine, category: formData.products, url: previousUrl,
    } : null);
  };

  const undo = () => {
    if (!previousList) return;
    setParts(previousList.parts);
    setSelectedProductLine(previousList.source);
    setFormData(current => ({ ...current, products: previousList.category }));
    window.history.replaceState(window.history.state, '', previousList.url);
    setPreviousList(null);
  };

  const insertRequirementSnippet = (snippet: string) => {
    markFormStarted();
    setErrors(prev => ({ ...prev, message: undefined }));
    setFormData((prev) => {
      const base = prev.message.replace(/\s+$/, '');
      return { ...prev, message: base ? `${base}\n${snippet}` : snippet };
    });
    requestAnimationFrame(() => {
      const field = messageRef.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    });
  };

  // Gate on exactly what the server gates on: /api/send-rfq-email:70 rejects a
  // submission unless name, email AND message are present, and rfq-client's own
  // validate() throws 'Message is required' before that.
  //
  // The catch: this page always prefixes the payload with '[Wholesale Inquiry]',
  // so a buyer who typed nothing still satisfied the server's `!message` check
  // with system-generated text. Validating `formData.message` — the buyer's own
  // words — is what makes the client gate honest rather than stricter: without
  // it the requirement box is decorative and RFQs arrive with nothing to quote.
  //
  // Only name, email and the buyer-authored message block submission. The five
  // retained lower fields (company, country, phone, models, heardAbout) are
  // optional context and never gate; the four V2-deleted dropdowns are gone.
  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!formData.email.trim()) errs.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) errs.email = 'Please enter a valid email';
    if (!formData.message.trim()) errs.message = 'Please tell us what you need so we can quote';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const reviewInquiry = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitState !== 'idle') return;
    if (!validate()) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setSubmitError('');
    reviewRef.current?.showModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState !== 'idle' || !reviewRef.current?.open || !validate()) return;

    // Do NOT hard-block on isTurnstileVerified here. With appearance
    // 'interaction-only' the token is issued silently for legit users, but a
    // fast submit can fire before it resolves. The server (verifyTurnstile)
    // already verifies a real token when present and accepts a missing one by
    // design (honeypot + rate limit + content checks are the real bot gate),
    // so we pass whatever token exists through and let the server decide —
    // matching the server's own "don't hard-block legit users" stance. The
    // previous client gate here was the begin_form→generate_lead leak.

    // NOTE: Do NOT pre-verify the Turnstile token here. Cloudflare tokens are
    // single-use — calling /api/turnstile/verify consumes it, and the
    // subsequent verifyTurnstileToken() inside /api/send-rfq-email then gets
    // back `timeout-or-duplicate` and 403s the submission. That double-verify
    // is exactly why begin_form → generate_lead was leaking 75% in GA4
    // (2026-05-08..14). The token is passed through to send-rfq-email below
    // and verified server-side once.

    setSubmitState('sending');
    setSubmitError('');

    try {
      const msgParts = buildRfqMessage(
        formData.products,
        productName,
        selectedProductLine?.url ? absoluteProductUrl(selectedProductLine.url) : '',
        formData.models,
        formData.country,
        formData.heardAbout,
        formData.message,
      );

      await submitRfqAndNotify({
        name: formData.name.trim(),
        email: formData.email.trim(),
        company: formData.company.trim(),
        phone: formData.phone.trim(),
        productInterest: buildProductInterest(formData.products, productName),
        message: msgParts,
        pageUrl: window.location.href,
        submittedAt: new Date().toISOString(),
        turnstileToken: turnstileToken || undefined,
        honeypot: honeypotRef.current?.value,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'We could not confirm receipt. Please check with us before sending again.');
      setSubmitState('idle');
      return;
    }

    setSubmitState('received');
    try {
      trackEvent('generate_lead', {
        currency: 'USD',
        value: 100,
        heard_about: formData.heardAbout || '(not set)',
      });
    } catch {
      // Tracking must not change the result of a confirmed inquiry.
    }
    try {
      router.push('/thank-you');
    } catch {
      // The confirmation link remains available if client navigation fails.
    }
  };

  const contactUrl = waLink(productName
    ? `Hi, I'd like a wholesale quote for ${productName}. Please send tier pricing and MOQ.`
    : WA_PREFILL.wholesaleInquiry);
  const logo = (
    <Link className={home.logo} href="/" aria-label="PRSPARES home">
      <Image src="/hero/prspares-wordmark.webp" width={460} height={131} alt="PRSPARES" unoptimized loading="eager" />
    </Link>
  );
  const chips = (start: number, end: number) => (
    <div className={s.chips}>
      {REQUIREMENT_CHIPS.slice(start, end).map(({ label, snippet }) => (
        <button type="button" key={label} className={s.chip} onClick={() => insertRequirementSnippet(snippet)}>
          <Plus aria-hidden /> {label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div id="top" className={home.home}>
        <StoreHeader
          families={productMenuCategories.map(({ name, path, icon }) => ({ name, href: path, icon }))}
          logo={logo}
          quote={<a className={home.action} href={contactUrl} target="_blank" rel="noopener noreferrer"
            onClick={() => trackEvent('whatsapp_click', {
              event_label: 'Wholesale Hero WhatsApp', from_page: '/wholesale-inquiry', slot: 'hero_whatsapp',
            })}>WhatsApp <ArrowUpRight aria-hidden /></a>}
        />
      </div>
      <div className={s.inquiry}>
        <main>
          <section className={s.hero}>
            <div className={`${s.wrap} ${s.stage}`}>
              <Image className={s.heroArt} src="/hero/parts-small-parts.webp" width={1350} height={900} alt="" priority quality={82}
                sizes="(max-width: 590px) 330px, (max-width: 690px) 56vw, (max-width: 980px) 48vw, (max-width: 1170px) 42vw, (max-width: 1590px) 40vw, 630px" />
              <div className={s.headline}>
                <div className={s.eyebrow}>Wholesale inquiry</div>
                <h1>Request a quote<span>.</span></h1>
                <p>Get pricing, availability and shipping options for your parts list.</p>
              </div>
            </div>
          </section>

          <div id="quote-form" className={`${s.workspace} ${s.wrap}`}>
            <PartsList parts={parts} onChange={updateParts} goToForm={scrollToForm}>
              {(selectedProductLine || formData.products) && (
                <div className={s.origin}>
                  {formData.products && <span>{selectedProductLine ? 'Category' : 'Selected category'} · {formData.products}</span>}
                  {selectedProductLine?.url && (
                    <a href={selectedProductLine.url} target="_blank" rel="noopener noreferrer">View product source <ArrowUpRight /></a>
                  )}
                  {(formData.products || selectedProductLine?.url || parts.some(part => !part.fromLink)) && (
                    <button type="button" className={s.plain} onClick={clearDeepLinkSelection}>
                      <X aria-hidden /> {selectedProductLine ? 'Remove linked parts' : 'Remove category'}
                    </button>
                  )}
                </div>
              )}
              {previousList && <div className={s.notice} role="status">
                List updated. <button type="button" onClick={undo}>Undo</button>
              </div>}
            </PartsList>

            <div className={s.box} ref={formRef}>
              <div className={s.heading}>
                <h2 id="contactHeading">Your details</h2>
                <span className={s.required}><span className={s.req}>*</span> Required</span>
              </div>
              <form aria-labelledby="contactHeading" onSubmit={reviewInquiry} noValidate>
                <Honeypot ref={honeypotRef} />
                <div className={s.fields}>
                  <div>
                    <label htmlFor="name">Full name <span className={s.req}>*</span></label>
                    <input id="name" name="name" autoComplete="name" required placeholder="Your name"
                      value={formData.name} onChange={handleChange} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
                    {errors.name && <p id="name-error" role="alert">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="email">Email <span className={s.req}>*</span></label>
                    <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@company.com"
                      value={formData.email} onChange={handleChange} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} />
                    {errors.email && <p id="email-error" role="alert">{errors.email}</p>}
                  </div>
                </div>
                <div className={s.message}>
                  <label htmlFor="message">What do you need? <span className={s.req}>*</span></label>
                  <textarea id="message" name="message" ref={messageRef} rows={3} aria-required="true"
                    value={formData.message} onChange={handleChange} aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'message-error' : undefined}
                    placeholder={parts.length ? 'Tell us about preferred grades, delivery location or any other parts you need.' : REQUIREMENT_PLACEHOLDER} />
                  {errors.message && <p id="message-error" role="alert">{errors.message}</p>}
                  {chips(0, 3)}
                </div>
                <div className={s.opt}>
                  <button type="button" aria-expanded={showOptional} aria-controls="wholesale-optional-details"
                    onClick={() => setShowOptional(current => !current)}>
                    <span>Additional details <small>(optional)</small></span><ChevronDown aria-hidden />
                  </button>
                  <div className={s.fields} id="wholesale-optional-details" hidden={!showOptional}>
                    <div>
                      <label htmlFor="company">Company</label>
                      <input id="company" name="company" autoComplete="organization" value={formData.company} onChange={handleChange} placeholder="Business name" />
                    </div>
                    <div>
                      <label htmlFor="phone">WhatsApp or phone</label>
                      <input type="tel" id="phone" name="phone" autoComplete="tel" value={formData.phone} onChange={handleChange} placeholder="Include country code" />
                    </div>
                    <div>
                      <label htmlFor="country">Destination country</label>
                      <input id="country" name="country" autoComplete="country-name" value={formData.country} onChange={handleChange} placeholder="Country or region" />
                    </div>
                    <div>
                      <label htmlFor="models">Other models</label>
                      <input id="models" name="models" value={formData.models} onChange={handleChange} placeholder="Models or brands" />
                    </div>
                    <div className={s.wide}>
                      <label htmlFor="heardAbout">How did you hear about us?</label>
                      <select id="heardAbout" name="heardAbout" value={formData.heardAbout} onChange={handleChange}>
                        <option value="">Select a source</option>
                        <option value="Google Search">Google Search</option>
                        <option value="ChatGPT / AI assistant">ChatGPT or another AI assistant</option>
                        <option value="YouTube">YouTube</option>
                        <option value="Reddit / Forums">Reddit or forums</option>
                        <option value="Referral">Referral / word of mouth</option>
                        <option value="Returning customer">I&apos;ve ordered before</option>
                        <option value="Other">Other</option>
                      </select>
                      {chips(3, 5)}
                    </div>
                  </div>
                </div>
                {turnstileSiteKey && <TurnstileWidget />}
                {received ? (
                  <a className={s.review} href="/thank-you">View confirmation <ArrowRight aria-hidden /></a>
                ) : (
                  <>
                    <button className={s.review} type="submit" disabled={isSubmitting}>Review inquiry <ArrowRight aria-hidden /></button>
                    <p className={s.fine}>You can review and edit your inquiry before sending.</p>
                  </>
                )}
              </form>
            </div>
          </div>

          <section className={`${s.wrap} ${s.contact}`}>
            <h2>Prefer to talk to sales?</h2>
            <div>
              <a className={s.text} href={contactUrl} target="_blank" rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', {
                  event_label: 'Inquiry Side WhatsApp', from_page: '/wholesale-inquiry', slot: 'form_sidebar_whatsapp',
                })}><MessageCircle aria-hidden /> WhatsApp <ArrowUpRight aria-hidden /></a>
              <a className={s.text} href="mailto:service.team@phonerepairspares.com"
                onClick={() => trackEvent('email_click', { placement: 'wholesale_inquiry_sidebar' })}>
                <Mail aria-hidden /> service.team@phonerepairspares.com <ArrowUpRight aria-hidden />
              </a>
              <a className={s.text} href="tel:+8618312589439"
                onClick={() => trackEvent('phone_click', { placement: 'wholesale_inquiry_sidebar' })}>
                <Phone aria-hidden /> +86 183 1258 9439 <ArrowUpRight aria-hidden />
              </a>
            </div>
          </section>
          <details className={`${s.wrap} ${s.faq}`}>
            <summary>Wholesale inquiry FAQ <ChevronDown aria-hidden /></summary>
            {faqItems.map(item => (
              <details key={item.q}>
                <summary>{item.q}<ChevronDown aria-hidden /></summary>
                <p>{item.a}</p>
              </details>
            ))}
          </details>
        </main>
        <footer>
          <div className={s.wrap}>{logo}<a className={s.plain} href="#top">Back to top <ArrowUp aria-hidden /></a></div>
        </footer>

        <dialog ref={reviewRef} aria-labelledby="reviewTitle" onCancel={e => { if (isSubmitting) e.preventDefault(); }}
          onClick={e => { if (e.target === e.currentTarget && !isSubmitting) reviewRef.current?.close(); }}>
          <section>
            <div className={s.modalHead}>
              <h2 id="reviewTitle">{received ? 'Inquiry received' : 'Review inquiry'}</h2>
              <button type="button" disabled={isSubmitting} className={s.icon} aria-label="Close" onClick={() => reviewRef.current?.close()}><X /></button>
            </div>
            <div className={s.reviewBody}>
              <h3>Your details</h3>
              <p>{[formData.name.trim(), formData.email.trim(), formData.company, formData.phone, formData.country].filter(Boolean).join('\n')}</p>
              {(parts.length > 0 || formData.products || formData.models) && (
                <>
                  <h3>Your parts list</h3>
                  <p>{[formData.products, ...parts.map(partText), formData.models].filter(Boolean).join('\n')}</p>
                </>
              )}
              <h3>What you need</h3>
              <p>{formData.message}</p>
              {formData.heardAbout && <><h3>How you heard about us</h3><p>{formData.heardAbout}</p></>}
            </div>
            {submitError && <p role="alert">{submitError}</p>}
            {received ? (
              <div className={s.modalFoot} role="status">
                <a className={s.btn} href="/thank-you">View confirmation <ArrowRight aria-hidden /></a>
              </div>
            ) : (
              <form className={s.modalFoot} onSubmit={handleSubmit}>
                <button type="button" disabled={isSubmitting} className={s.plain} onClick={() => reviewRef.current?.close()}>
                  <ArrowLeft aria-hidden /> Edit inquiry
                </button>
                <button type="submit" className={s.btn} disabled={isSubmitting}>
                  {isSubmitting ? 'Sending…' : 'Send inquiry'} <Send aria-hidden />
                </button>
              </form>
            )}
          </section>
        </dialog>
      </div>
    </>
  );
}
