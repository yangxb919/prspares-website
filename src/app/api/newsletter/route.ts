import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { checkSubmission } from '@/lib/security/spam-checks';
import { checkRateLimit } from '@/lib/rate-limit';

type NewsletterSource = 'footer' | 'blog' | 'unknown';

interface NewsletterSubscriptionPayload {
  email?: string;
  source?: string;
  honeypot?: string;
}

const NEWSLETTER_SOURCES: NewsletterSource[] = ['footer', 'blog', 'unknown'];

const normalizeSource = (source?: string): NewsletterSource => {
  if (typeof source !== 'string') return 'unknown';
  const normalized = source.trim().toLowerCase() as NewsletterSource;
  return NEWSLETTER_SOURCES.includes(normalized) ? normalized : 'unknown';
};

const resolveClientIP = (request: NextRequest): string => {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  const realIP = request.headers.get('x-real-ip');
  if (realIP) return realIP.trim();

  const cfIP = request.headers.get('cf-connecting-ip');
  if (cfIP) return cfIP.trim();

  const clientIP = request.headers.get('x-client-ip');
  if (clientIP) return clientIP.trim();

  if (process.env.NODE_ENV === 'development') {
    return '127.0.0.1 (localhost)';
  }

  return 'unknown';
};

const noStore = { 'Cache-Control': 'no-store' };
const accepted = () => NextResponse.json({
  success: true,
  message: 'Thank you for subscribing! You will receive our latest updates and guides.',
}, { headers: noStore });

const failed = () => NextResponse.json(
  { error: 'Subscription failed. Please try again.' },
  { status: 500, headers: noStore }
);

export async function POST(request: NextRequest) {
  try {
    const clientIP = resolveClientIP(request);

    // Newsletter is lower-value to spam (no email is sent to admins on subscribe),
    // but still gate it to keep the table clean and stop drive-by bots.
    const rl = checkRateLimit(`newsletter:${clientIP}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many subscriptions, please try again in a minute.' },
        { status: 429 }
      );
    }

    const body: NewsletterSubscriptionPayload | null = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        (body.honeypot != null && typeof body.honeypot !== 'string')) {
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const source = normalizeSource(body.source);
    const spam = checkSubmission({ honeypot: body.honeypot, email });
    if (!spam.ok) {
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }

    // Validate email
    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get('user-agent') || 'unknown';
    const supabase = getAdminClient();
    const subscriptions = () => supabase.from('newsletter_subscriptions');
    const { data, error: lookupError } = await subscriptions()
      .select('id, status, source').eq('email', email).maybeSingle();
    if (lookupError) return failed();

    let existing = data;
    let storedEmail = email;
    if (!existing) {
      const { error } = await subscriptions().insert([{
        email,
        status: 'active',
        source,
        ip_address: clientIP,
        user_agent: userAgent,
        subscribed_at: new Date().toISOString(),
      }]);
      if (!error) return accepted();
      if (error.code !== '23505') return failed();

      // The unique index is on lower(email). Confirm the actual row after a concurrent
      // insert or a collision with a legacy mixed-case address.
      const conflict = await subscriptions().select('id, email, status, source')
        .ilike('email', email.replace(/[\\%_]/g, '\\$&'))
        .maybeSingle();
      if (conflict.error || conflict.data?.email?.toLowerCase() !== email) return failed();
      existing = conflict.data;
      storedEmail = conflict.data.email;
    }

    if (existing.status === 'active') {
      if (existing.source === 'unknown' && source !== 'unknown') {
        const { error } = await subscriptions().update({ source })
          .eq('id', existing.id).eq('email', storedEmail).eq('status', 'active').eq('source', 'unknown');
        if (error) return failed();
      }
      return accepted();
    }
    if (existing.status !== 'unsubscribed') return failed();

    const { data: updated, error } = await subscriptions().update({
      status: 'active',
      resubscribed_at: new Date().toISOString(),
      ip_address: clientIP,
      user_agent: userAgent,
      source,
    }).eq('id', existing.id).eq('email', storedEmail).eq('status', 'unsubscribed').select('id').maybeSingle();
    if (error) return failed();
    if (!updated) {
      // Another request may have reactivated the row while this one was in flight.
      const current = await subscriptions().select('status').eq('id', existing.id).eq('email', storedEmail).maybeSingle();
      if (current.error || current.data?.status !== 'active') return failed();
    }
    return accepted();
  } catch {
    return failed();
  }
}

export function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405, headers: { ...noStore, Allow: 'POST' } }
  );
}
