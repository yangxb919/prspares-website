import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { LANDING_PAGE_PATH, WHOLESALE_INQUIRY_PATH, readSource, sliceBalanced } from './rfq-form-contract.mjs';

const notify = sliceBalanced(readSource('src/lib/rfq-client.ts'), /function notifyRfqByEmail/);
const submit = sliceBalanced(readSource(WHOLESALE_INQUIRY_PATH), /const handleSubmit = async/);
const landing = readSource(LANDING_PAGE_PATH);
const icons = sliceBalanced(landing, /function renderIcons/);
const send = sliceBalanced(landing, /async function handleFormSubmit/);
const event = { preventDefault() {} };

function landingForm(fetch, { brokenIcons = false, brokenTracking = false } = {}) {
  const events = [];
  const btn = { disabled: false, classList: { add() {} } };
  const status = { classList: { add() {} } };
  const form = { classList: { add() {}, remove() {} }, reset() { events.push('reset'); } };
  const elements = { 'lp-form': form, 'submit-btn': btn, 'form-status': status };
  const location = { href: '/lp/' };
  const submit = runInNewContext(`function renderIcons() ${icons}; (async function(e) ${send})`, {
    window: {
      location,
      lucide: brokenIcons ? { createIcons() { throw Error('icons unavailable'); } } : undefined,
      dataLayer: { push(item) {
        if (brokenTracking) throw Error('tracking unavailable');
        events.push(item.event);
      } },
    },
    document: { getElementById: id => elements[id] },
    FormData: class { get(key) { return key; } },
    LP_CONFIG: { apiEndpoint: '/api/lp-inquiry' }, LP_UTM: {},
    setTimeout: run => run(), fetch,
  });
  return { send: () => submit(event), events, btn, status, location };
}

for (const [name, fetch] of [
  ['HTML 200', async () => new Response('<html>Unavailable</html>')],
  ['negative result', async () => Response.json({ success: false, dbOk: true })],
  ['missing capture flags', async () => Response.json({ success: true })],
  ['non-boolean flags', async () => Response.json({ success: true, dbOk: 'false', emailOk: 1 })],
  ['ack only', async () => Response.json({ success: true, dbOk: false, emailOk: false, customerAckOk: true })],
  ['gateway timeout', async () => new Response(null, { status: 504 })],
  ['network failure', async () => { throw Error('offline'); }],
]) {
  test(`RFQ: ${name} does not confirm receipt or clear the draft`, async () => {
    await assert.rejects(runInNewContext(`(async () => ${notify})()`, { fetch, payload: {} }), /confirm receipt/);
    const lp = landingForm(fetch, { brokenIcons: true });
    await lp.send();
    assert.match(lp.status.textContent, /confirm receipt/);
    assert.deepEqual(lp.events, []);
    assert.equal(lp.btn.disabled, false);
    assert.equal(lp.location.href, '/lp/');
  });
}

for (const channel of ['dbOk', 'emailOk']) {
  test(`RFQ: ${channel} alone confirms receipt even when acknowledgement fails`, async () => {
    const fetch = async () => Response.json({ success: true, [channel]: true, customerAckOk: false });
    await runInNewContext(`(async () => ${notify})()`, { fetch, payload: {} });
    const lp = landingForm(fetch);
    await Promise.all([lp.send(), lp.send()]);
    assert.deepEqual(lp.events, ['reset', 'generate_lead', 'ads_conversion']);
    assert.equal(lp.btn.disabled, true);
    assert.equal(lp.location.href, '/thank-you');
  });
}

test('LP: a failed attempt can be retried and a confirmed inquiry stays locked', async () => {
  let attempts = 0;
  const lp = landingForm(async () => ++attempts === 1
    ? Response.json({ error: 'Failed to record inquiry' }, { status: 500 })
    : Response.json({ success: true, emailOk: true }), { brokenIcons: true, brokenTracking: true });
  await lp.send();
  assert.equal(lp.btn.disabled, false);
  assert.deepEqual(lp.events, []);
  await lp.send();
  await lp.send();
  assert.equal(attempts, 2);
  assert.equal(lp.location.href, '/thank-you');
  assert.deepEqual(lp.events, ['reset']);
});

test('Wholesale: tracking and navigation failures cannot reopen a confirmed inquiry', async () => {
  const states = [];
  const context = {
    submitState: 'idle', reviewRef: { current: { open: true } }, validate: () => true,
    formData: { name: '', email: '', company: '', phone: '' }, productName: '', selectedProductLine: null,
    buildRfqMessage: () => '', buildProductInterest: () => '', window: { location: {} },
    honeypotRef: {}, turnstileToken: undefined,
    setSubmitState: state => states.push(state), setSubmitError: message => assert.equal(message, ''),
    submitRfqAndNotify: async () => states.push('request'),
    trackEvent() { throw Error('tracking unavailable'); },
    router: { push() { states.push('redirect'); throw Error('navigation unavailable'); } },
  };
  await runInNewContext(`(async (e) => ${submit})`, context)(event);
  assert.deepEqual(states, ['sending', 'request', 'received', 'redirect']);
});
