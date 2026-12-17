import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const address = 'reader@example.invalid'
const ip = '192.0.2.40'
const agent = 'synthetic client'
const accepted = {
  success: true,
  message: 'Thank you for subscribing! You will receive our latest updates and guides.',
}
const privateError = { code: 'PGRST205', message: 'private storage diagnostic' }
const source = name => readFileSync(new URL('../src/' + name + '.ts', import.meta.url), 'utf8')
const compile = name => ts.transpileModule(source(name), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const route = compile('app/api/newsletter/route')
const hook = compile('hooks/useNewsletterSubscription')
const guard = compile('lib/security/spam-checks')
const limit = compile('lib/rate-limit')

function load(code, modules = {}, globals = {}) {
  const exports = {}
  runInNewContext(code, {
    exports, ...globals,
    require(name) {
      assert.ok(Object.hasOwn(modules, name), name)
      return modules[name]
    },
  })
  return exports
}

function fixture(initial = []) {
  const s = { rows: structuredClone(initial), calls: [], logs: [], writes: 0, clients: 0 }
  const db = {
    from(table) {
      assert.equal(table, 'newsletter_subscriptions')
      let operation = 'read', changes, columns
      const filters = {}
      let folded
      async function execute() {
        s.calls.push(operation)
        if (s.fail === operation) return { error: privateError }
        if (operation === 'insert') {
          if (s.conflict || s.rows.some(row => row.email.toLowerCase() === changes.email)) {
            return { error: { code: '23505', message: 'private conflict diagnostic' } }
          }
          s.rows.push({ ...changes, id: s.rows.length + 1 })
          s.writes++
          return { error: null }
        }
        const row = s.rows.find(row => Object.entries(filters).every(([k, v]) => row[k] === v) &&
          (!folded || row.email.toLowerCase() === folded))
        if (operation === 'update' && row) {
          if (s.zeroRows) return { data: null, error: null }
          Object.assign(row, changes)
          s.writes++
        }
        const data = row && columns ? Object.fromEntries(columns.split(',').map(k => [k.trim(), row[k.trim()]])) : null
        // Hold read snapshots until the other handler has read the same pre-write state.
        if (operation === 'read') await new Promise(resolve => setImmediate(resolve))
        return { data, error: null }
      }
      return {
        select(fields) { columns = fields; return this },
        eq(key, value) { filters[key] = value; return this },
        ilike(key, value) {
          assert.equal(key, 'email')
          s.pattern = value
          folded = value.replace(/\\([\\%_])/g, '$1')
          return this
        },
        update(values) { operation = 'update'; changes = values; return this },
        insert([values]) { operation = 'insert'; changes = values; return this },
        maybeSingle: execute,
        then(resolve, reject) { return execute().then(resolve, reject) },
      }
    },
  }
  const api = load(route, {
    'next/server': { NextResponse: Response },
    '@/lib/security/spam-checks': load(guard),
    '@/lib/rate-limit': load(limit),
    '@/lib/supabase/admin': {
      getAdminClient() {
        s.clients++
        if (s.fail === 'throw') throw Error('private exception')
        return db
      },
    },
  }, {
    process: { env: { NODE_ENV: 'development' } },
    console: new Proxy({}, { get: () => () => s.logs.push('unexpected log') }),
  })
  s.post = (body = { email: address, source: 'blog' }) => api.POST({
    headers: new Headers({ 'x-forwarded-for': ip, 'user-agent': agent, 'x-fixture': 'private header' }),
    json: async () => body,
  })
  s.get = api.GET
  return s
}

async function expectAccepted(response) {
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), accepted)
}

test('GET returns the same non-cacheable refusal without consulting subscriptions', async () => {
  const s = fixture([{ email: address, status: 'active' }])
  for (const email of [address, 'unknown@example.invalid', '']) {
    const response = await s.get({ url: 'https://example.invalid/api/newsletter?email=' + email })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'POST')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await response.json(), { error: 'Method not allowed' })
  }
  assert.equal(s.clients, 0)
  assert.deepEqual(s.logs, [])
})

test('new and active subscriptions share a response and preserve the initial details', async () => {
  const s = fixture()
  await expectAccepted(await s.post({ email: ' Reader@Example.Invalid ', source: ' Footer ' }))
  const first = structuredClone(s.rows[0])
  assert.equal(first.email, address)
  assert.equal(first.status, 'active')
  assert.equal(first.source, 'footer')
  assert.equal(first.ip_address, ip)
  assert.equal(first.user_agent, agent)
  assert.ok(first.subscribed_at)
  await expectAccepted(await s.post())
  assert.deepEqual(s.rows, [first])
  assert.equal(s.writes, 1)
  assert.deepEqual(s.logs, [])
})

test('a previously unknown source can be filled once without overwriting attribution', async () => {
  const s = fixture()
  await expectAccepted(await s.post({ email: address, source: 'other' }))
  assert.equal(s.rows[0].source, 'unknown')
  const replies = await Promise.all([s.post(), s.post({ email: address, source: 'footer' })])
  for (const response of replies) await expectAccepted(response)
  assert.equal(s.writes, 2)
  assert.equal(s.rows[0].source, 'blog')
  assert.deepEqual(s.logs, [])
})

test('concurrent first submissions confirm the unique row, with no duplicate created', async () => {
  const s = fixture()
  const replies = await Promise.all([s.post(), s.post()])
  for (const response of replies) await expectAccepted(response)
  assert.equal(s.calls.filter(op => op === 'insert').length, 2)
  assert.equal(s.rows.length, 1)
  assert.equal(s.writes, 1)
  assert.deepEqual(s.logs, [])
})

test('concurrent reactivation preserves prior dates and only one update succeeds', async () => {
  const s = fixture([{ id: 7, email: address, source: 'footer', status: 'unsubscribed',
    subscribed_at: '2026-01-01', unsubscribed_at: '2026-01-02' }])
  const replies = await Promise.all([s.post(), s.post()])
  for (const response of replies) await expectAccepted(response)
  assert.equal(s.writes, 1)
  assert.equal(s.rows.length, 1)
  assert.deepEqual(s.rows[0], {
    id: 7, email: address, source: 'blog', status: 'active', ip_address: ip, user_agent: agent,
    subscribed_at: '2026-01-01', unsubscribed_at: '2026-01-02', resubscribed_at: s.rows[0].resubscribed_at,
  })
  assert.ok(s.rows[0].resubscribed_at)
  assert.deepEqual(s.logs, [])
})

test('a mixed-case legacy email is matched literally after a uniqueness conflict', async () => {
  const email = 'sample_50%@example.invalid'
  const s = fixture([{ id: 8, email: email.toUpperCase(), status: 'unsubscribed' }])
  await expectAccepted(await s.post({ email, source: 'blog' }))
  assert.equal(s.pattern, 'sample\\_50\\%@example.invalid')
  assert.equal(s.rows[0].status, 'active')
  assert.equal(s.rows.length, 1)
  assert.deepEqual(s.logs, [])
})

test('exceptions, read failures, unconfirmed writes and unrelated conflicts are generic failures', async () => {
  for (const option of [{ fail: 'throw' }, { fail: 'read' }, { fail: 'insert' },
    { conflict: true }, { fail: 'update' }, { zeroRows: true }]) {
    const existing = option.zeroRows || option.fail === 'update'
    const s = Object.assign(fixture(existing ? [{ id: 1, email: address, status: 'unsubscribed' }] : []), option)
    const res = await s.post()
    assert.equal(res.status, 500)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await res.json(), { error: 'Subscription failed. Please try again.' })
    assert.deepEqual(s.logs, [])
    assert.equal(s.writes, 0)
  }
})

test('validation, honeypot, disposable-domain rejection and the five-request limit stay active', async () => {
  const s = fixture()
  for (const body of [null, {}, { email: 'bad' }, { email: address, honeypot: 'filled' }, { email: 'a@mailinator.com' }]) {
    assert.equal((await s.post(body)).status, 400)
  }
  assert.equal((await s.post()).status, 429)
  assert.equal(s.clients, 0)
  assert.deepEqual(s.logs, [])
})

test('the hook only clears the draft on confirmed success, without logging network errors', async () => {
  for (const result of [null, 'invalid', { success: false }, accepted]) {
    const states = [address], logs = []
    let i = 0
    const { useNewsletterSubscription } = load(hook, {
      react: { useState(initial) {
        const index = i++
        states[index] ??= initial
        return [states[index], v => { states[index] = v }]
      } },
    }, {
      console: { error: () => logs.push('unexpected log') }, setTimeout: () => {},
      fetch: async (path, request) => {
        if (!result) throw Error('private exception')
        return result === 'invalid' ? new Response('not JSON') : Response.json(result)
      },
    })
    const ok = await useNewsletterSubscription({ source: 'blog' }).submit({ honeypot: '' })
    assert.equal(ok, result === accepted)
    assert.equal(states[0], ok ? '' : address)
    assert.equal(states[1], false)
    assert.equal(states[2], ok)
    assert.deepEqual(logs, [])
  }
})
