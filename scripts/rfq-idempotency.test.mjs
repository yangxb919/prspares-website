import assert from 'node:assert/strict';
import { createHash, randomUUID, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load(path, modules, globals = {}) {
  const source = readFileSync(new URL('../src/' + path + '.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(js, {
    exports, AbortSignal, console: { error() {}, warn() {} },
    require(name) { assert.ok(name in modules, name); return modules[name]; },
    ...globals,
  });
  return exports;
}

test('an unconfirmed draft survives reload without persisting raw buyer fields', async () => {
  const storage = new Map();
  const sent = [];
  const draft = { name: 'QA', email: 'qa@example.invalid', message: 'Test screens' };
  const client = () => load('lib/rfq-client', { '@/lib/attribution': { getAttribution() {} } }, {
    crypto: webcrypto, TextEncoder,
    window: { location: {}, sessionStorage: {
      getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k),
    } },
    fetch: async (_, { body }) => {
      sent.push(JSON.parse(body).requestId);
      if (sent.length < 3) throw Error('connection lost');
      return Response.json({ success: true, dbOk: true });
    },
  }).submitRfqAndNotify;
  const send = client();
  await Promise.all([assert.rejects(send(draft)), assert.rejects(send(draft))]);
  assert.equal(sent.length, 1);
  assert.match(sent[0], /^[a-f0-9-]{36}$/);
  assert.doesNotMatch(JSON.stringify([...storage]), /example|screens/);
  await assert.rejects(client()({ ...draft, message: 'Test batteries' }));
  assert.notEqual(sent[1], sent[0]);
  await client()({ ...draft, submittedAt: 'retry', turnstileToken: 'test' });
  assert.equal(sent[2], sent[0]);
  await client()(draft);
  assert.notEqual(sent[3], sent[0]);
});

class RfqDeliveryUnknownError extends Error {}
const buyer = { name: 'QA', email: 'qa@example.invalid', message: 'Test request' };
const stored = outcome => ({ data: { outcome }, error: null, status: 200 });

function scenario(route, options = {}) {
  const log = { calls: [], deliveries: [], sales: 0, ack: 0, inserts: 0 };
  const db = {
    from: () => ({ insert: async () => { log.inserts++; return { error: null }; } }),
    rpc: (name, args) => ({ abortSignal: async () => {
      if (name === 'receive_rfq') {
        log.calls.push(args);
        return options.receive?.(args) ?? stored('created');
      }
      assert.equal(name, 'record_rfq_delivery');
      log.deliveries.push([args.p_channel, args.p_result]);
      if (options.statusFailure) throw Error('interrupted');
      return { data: true };
    } }),
  };
  const modules = {
    'next/server': { NextResponse: Response },
    'node:crypto': { createHash, randomUUID },
    '@/lib/email/sendRfqEmail': {
      RfqDeliveryUnknownError,
      sendRfqEmail: async () => { log.sales++; if (options.salesError) throw options.salesError; },
      sendRfqCustomerAck: async () => { log.ack++; if (options.ackError) throw options.ackError; },
    },
    '@/lib/supabase/admin': { getAdminClient: () => db },
    '@/lib/security/verifyTurnstile': { verifyTurnstileToken: async () => options.captcha ?? { ok: true } },
    '@/lib/security/spam-checks': { checkSubmission: () => ({ ok: true }) },
    '@/lib/rate-limit': { checkRateLimit: () => ({ allowed: true }) },
  };
  modules['@/lib/rfq-receipt'] = load('lib/rfq-receipt', modules);
  const { POST } = load('app/api/' + route + '/route', modules);
  const requestId = randomUUID();
  return { log, post: (extra = {}) => POST({ json: async () => ({ ...buyer, requestId, ...extra }), headers: new Headers() }) };
}

for (const route of ['send-rfq-email', 'lp-inquiry']) {
  test(route + ': only the owner sends both emails, volatile fields do not change identity', async () => {
    let owner;
    const { post, log } = scenario(route, { receive: ({ p_fingerprint }) => {
      if (!owner) { owner = p_fingerprint; return stored('created'); }
      return stored(owner === p_fingerprint ? 'received' : 'conflict');
    } });
    const responses = await Promise.all([post(), post({ pageUrl: '/retry', attribution: {}, submittedAt: 'later' })]);
    assert.deepEqual(responses.map(r => r.status), [200, 200]);
    assert.equal((await post({ message: 'Different quantity' })).status, 409);
    assert.deepEqual(log.deliveries, [['sales', 'accepted'], ['ack', 'accepted']]);
    assert.deepEqual([log.sales, log.ack, log.inserts], [1, 1, 0]);
  });

  test(route + ': lost database response is checked read-only, never blindly resent', async () => {
    for (const outcome of ['received', 'missing']) {
      const { post, log } = scenario(route, { receive: ({ p_submission }) => {
        if (p_submission) throw Error('timeout');
        return stored(outcome);
      } });
      assert.equal((await post()).status, outcome === 'received' ? 200 : 503);
      assert.equal(log.calls[1].p_submission, null);
      assert.deepEqual([log.sales, log.ack, log.inserts], [0, 0, 0]);
    }
  });

  test(route + ': the original handler can recover its lost commit before sending, a replay cannot', async () => {
    let owner;
    const { post, log } = scenario(route, { receive: ({ p_submission, p_attempt_id }) => {
      if (p_submission) {
        owner ??= p_attempt_id;
        throw Error('commit response lost');
      }
      return stored(owner === p_attempt_id ? 'owned' : 'received');
    } });
    const fromClient = randomUUID();
    assert.equal((await post({ attemptId: fromClient })).status, 200);
    assert.ok(owner && owner !== fromClient);
    assert.deepEqual([log.sales, log.ack], [1, 1]);
    assert.equal((await post({ attemptId: owner })).status, 200);
    assert.notEqual(log.calls[2].p_attempt_id, owner);
    assert.deepEqual([log.sales, log.ack], [1, 1]);
  });

  test(route + ': consumed challenge may only confirm a matching prior receipt', async () => {
    for (const outcome of ['received', 'missing', 'conflict']) {
      const { post, log } = scenario(route, {
        captcha: { ok: false, reason: 'timeout-or-duplicate' }, receive: () => stored(outcome),
      });
      assert.equal((await post()).status, outcome === 'received' ? 200 : 403);
      assert.equal(log.calls[0].p_submission, null);
      assert.equal(log.sales + log.ack + log.inserts, 0);
    }
  });

  test(route + ': invalid IDs cannot silently degrade, old forms still work', async () => {
    const { post, log } = scenario(route);
    assert.equal((await post({ requestId: 'invalid' })).status, 400);
    assert.equal((await post({ requestId: undefined })).status, 200);
    assert.deepEqual([log.inserts, log.sales, log.ack, log.calls.length], [1, 1, 1, 0]);
  });

  test(route + ': storage refusal keeps sales fallback but no ack after dual failure', async () => {
    for (const fail of [true, false]) {
      const { post, log } = scenario(route, { receive: () => ({ status: 401, error: { code: 'PGRST' } }),
        salesError: fail && Error('not sent') });
      const response = await post();
      assert.equal(response.status, fail ? 500 : 200);
      assert.deepEqual([log.sales, log.ack], [1, fail ? 0 : 1]);
      if (!fail) assert.equal((await response.json()).dbOk, false);
    }
  });

  test(route + ': mail uncertainty and failed status writes cannot undo a saved inquiry', async () => {
    const { post, log } = scenario(route, {
      statusFailure: true, salesError: new RfqDeliveryUnknownError(), ackError: Error('refused'),
    });
    assert.deepEqual(await (await post()).json(), { success: true, dbOk: true, emailOk: false, customerAckOk: false });
    assert.deepEqual(log.deliveries, [['sales', 'unknown'], ['ack', 'failed']]);
  });
}
