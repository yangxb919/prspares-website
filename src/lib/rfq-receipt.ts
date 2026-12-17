import { createHash, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { RfqDeliveryUnknownError } from '@/lib/email/sendRfqEmail';
import type { VerifyTurnstileResult } from '@/lib/security/verifyTurnstile';

type Channel = 'sales' | 'ack';
type Receipt =
  | { response: NextResponse }
  | { dbOk: boolean; record: (channel: Channel, error?: unknown) => Promise<void> };

const noRecord = async () => {};
const unavailable = { dbOk: false, record: noRecord };
const unconfirmed = () => ({
  response: NextResponse.json({ error: 'Receipt not confirmed' }, { status: 503 }),
});

export async function receiveRfq(
  requestId: string | undefined,
  turnstile: VerifyTurnstileResult,
  submission: Record<string, unknown>,
  businessFields: string[],
): Promise<Receipt> {
  if (requestId !== undefined && (typeof requestId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))) {
    return { response: NextResponse.json({ error: 'Invalid request ID' }, { status: 400 }) };
  }
  const denied = () => ({
    response: NextResponse.json({ error: turnstile.reason || 'Captcha verification failed' }, { status: 403 }),
  });
  // A replay can carry an already consumed token. It may only read a matching receipt.
  if (!turnstile.ok && (!requestId || !turnstile.reason?.includes('timeout-or-duplicate'))) return denied();

  let db: ReturnType<typeof getAdminClient>;
  try {
    db = getAdminClient();
  } catch {
    console.error('[RFQ] Storage client unavailable');
    return turnstile.ok ? unavailable : denied();
  }

  // Older pages have no stable ID; preserve their original storage and email fallback.
  if (!requestId) {
    try {
      let { error } = await db.from('contact_submissions').insert(submission);
      if (error && /attribution/i.test(error.message)) {
        const { attribution, ...core } = submission;
        ({ error } = await db.from('contact_submissions').insert(core));
      }
      if (!error) return { dbOk: true, record: noRecord };
    } catch {}
    console.error('[RFQ] Legacy insert failed');
    return unavailable;
  }

  const fingerprint = createHash('sha256').update(JSON.stringify(businessFields)).digest('hex');
  const attemptId = randomUUID();
  const receive = async (lookup: boolean) => db.rpc('receive_rfq', {
    p_request_id: requestId,
    p_attempt_id: attemptId,
    p_fingerprint: fingerprint,
    p_submission: lookup ? null : submission,
  }).abortSignal(AbortSignal.timeout(5000));

  let result = turnstile.ok ? await receive(false).catch(() => null) : null;
  if (result?.error) {
    // Never treat a conflicting insert or a lost commit response as an email-only order.
    const { status, error } = result;
    const disconnected = /\b(ENOTFOUND|ECONNREFUSED|EAI_AGAIN)\b/.test(
      [error.code, error.message, error.details].join(' '),
    );
    if (error.code !== '23505' && ([400, 401, 403, 404, 422].includes(status) || disconnected)) {
      console.error('[RFQ] Storage rejected submission', status);
      return unavailable;
    }
  }
  const lookup = !result || !!result.error;
  if (lookup) result = await receive(true).catch(() => null);
  const data = result?.error ? null : result?.data;
  if (data?.outcome === 'received') {
    return { response: NextResponse.json({
      success: true, dbOk: true, emailOk: data.emailOk === true, customerAckOk: data.customerAckOk === true,
    }) };
  }
  if (!turnstile.ok) return denied();
  if (data?.outcome === 'conflict') {
    return { response: NextResponse.json({ error: 'Request ID conflict' }, { status: 409 }) };
  }
  if (data?.outcome !== (lookup ? 'owned' : 'created')) return unconfirmed();

  return {
    dbOk: true,
    async record(channel, failure) {
      const state = failure === undefined ? 'accepted' :
        failure instanceof RfqDeliveryUnknownError ? 'unknown' : 'failed';
      try {
        const saved = await db.rpc('record_rfq_delivery', {
          p_request_id: requestId, p_channel: channel, p_result: state,
        }).abortSignal(AbortSignal.timeout(2500));
        if (!saved.error && saved.data === true) return;
      } catch {}
      // The contact was committed. Never send again to repair a status write.
      console.error('[RFQ] Delivery status unconfirmed', channel);
    },
  };
}
