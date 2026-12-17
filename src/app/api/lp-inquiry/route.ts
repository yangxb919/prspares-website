import { NextRequest, NextResponse } from 'next/server';
import { receiveRfq } from '@/lib/rfq-receipt';
import { RfqDeliveryUnknownError, sendRfqEmail, sendRfqCustomerAck } from '@/lib/email/sendRfqEmail';
import { verifyTurnstileToken } from '@/lib/security/verifyTurnstile';
import { checkSubmission } from '@/lib/security/spam-checks';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

interface LpInquiryPayload {
  requestId?: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  productInterest?: string;
  message?: string;
  /** Optional qualifiers mirroring /wholesale-inquiry — never required (06-17 leak lesson). */
  monthlyVolume?: string;
  heardAbout?: string;
  pageUrl?: string;
  source?: string;
  turnstileToken?: string;
  honeypot?: string;
  /** First-touch content attribution captured client-side (best-effort). */
  attribution?: Record<string, unknown> | null;
}

function isValidEmail(email: string): boolean {
  return /^\S+@\S+\.\S+$/.test(email);
}

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  if (forwarded) return forwarded.split(',')[0].trim();
  if (realIP) return realIP;
  if (cfConnectingIP) return cfConnectingIP;
  return request.ip || 'unknown';
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<LpInquiryPayload>;
    const ip = getClientIP(request);

    // Rate limit, honeypot/content, then captcha — fail fast before DB/email work.
    const rl = checkRateLimit(`lp:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many submissions, please try again in a minute.' },
        { status: 429 }
      );
    }

    const spam = checkSubmission({
      honeypot: body.honeypot,
      email: body.email,
      message: body.message,
    });
    if (!spam.ok) {
      console.warn('[LP Inquiry] spam check rejected:', spam.reason, 'ip:', ip);
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }

    const turnstile = await verifyTurnstileToken(body.turnstileToken, ip);

    const name = body.name?.trim();
    const email = body.email?.trim();
    if (!name || !email) {
      return NextResponse.json({ error: 'name and email are required' }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const userAgent = request.headers.get('user-agent') || '';
    const message = body.message?.trim() || '';
    const source = body.source?.trim() || '';
    const pageUrl = body.pageUrl?.trim() || '';
    const company = body.company?.trim() || '';
    const phone = body.phone?.trim() || '';
    const productInterest = body.productInterest?.trim() || '';
    const monthlyVolume = body.monthlyVolume?.trim() || '';
    const heardAbout = body.heardAbout?.trim() || '';
    const attribution =
      body.attribution && typeof body.attribution === 'object' ? body.attribution : null;

    // Preserve the legacy admin message, but exclude the timestamp from the receipt fingerprint.
    const structuredMessage = [
      message || `[Landing Page Inquiry] ${source || pageUrl}`,
      '',
      '--- Lead details ---',
      `company: ${company || 'N/A'}`,
      `phone: ${phone || 'N/A'}`,
      `productInterest: ${productInterest || 'N/A'}`,
      `monthly purchase volume: ${monthlyVolume || 'N/A'}`,
      `heard about us: ${heardAbout || 'N/A'}`,
      `source: ${source || 'N/A'}`,
      `pageUrl: ${pageUrl || 'N/A'}`,
      `submittedAt: ${now}`,
    ].join('\n');

    const receipt = await receiveRfq(body.requestId, turnstile, {
      name,
      email,
      message: structuredMessage, // keep structured text for back-compat
      company: company || null,
      phone: phone || null,
      product_interest: productInterest || null,
      source: source || null,
      page_url: pageUrl || null,
      ip_address: ip || null,
      user_agent: userAgent || null,
      attribution,
    }, ['lp', name, email, company, phone, productInterest, message, source, monthlyVolume, heardAbout]);
    if ('response' in receipt) return receipt.response;

    const { dbOk } = receipt;
    let emailOk = false;
    let deliveryUnknown = false;
    try {
      await sendRfqEmail({
        requestId: body.requestId,
        name,
        email,
        company,
        phone,
        productInterest: productInterest || source,
        // 邮件正文也带上两个限定字段——买家规模信号要在收件箱直接可见（大单插队判断依赖它）
        message: [
          message || `Landing page inquiry from: ${source || pageUrl}`,
          monthlyVolume ? `Monthly purchase volume: ${monthlyVolume}` : '',
          heardAbout ? `Heard about us: ${heardAbout}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        pageUrl,
        ip,
        submittedAt: now,
      });
      emailOk = true;
      await receipt.record('sales');
    } catch (err) {
      deliveryUnknown = err instanceof RfqDeliveryUnknownError;
      await receipt.record('sales', err);
      console.error('[RFQ] Sales notification', deliveryUnknown ? 'unconfirmed' : 'failed');
    }

    if (!dbOk && !emailOk) {
      return deliveryUnknown
        ? NextResponse.json({ error: 'Receipt not confirmed' }, { status: 503 })
        : NextResponse.json({ error: 'Failed to record inquiry' }, { status: 500 });
    }

    // Buyer acknowledgement — NOT a capture channel. Only attempted once the lead
    // is safely captured (dbOk || emailOk true here). Echo only the buyer's own
    // message and their selected productInterest — never the internal `source`
    // fallback or the structured admin message. Failure is logged but never
    // downgrades a captured RFQ, and it is tracked separately from emailOk.
    let customerAckOk = false;
    if (dbOk || emailOk) {
      try {
        await sendRfqCustomerAck({ name, email, productInterest, message });
        customerAckOk = true;
        await receipt.record('ack');
      } catch (customerAckError) {
        await receipt.record('ack', customerAckError);
        console.error('[RFQ] Customer acknowledgement not confirmed');
      }
    }

    return NextResponse.json({ success: true, dbOk, emailOk, customerAckOk });
  } catch (error) {
    console.error('[LP Inquiry] Failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process inquiry' },
      { status: 500 }
    );
  }
}
