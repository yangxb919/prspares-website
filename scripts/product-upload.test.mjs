import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import sharp from 'sharp'
import ts from 'typescript'

const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
function load(file, modules, globals = {}) {
  const exports = {}
  const { outputText } = ts.transpileModule(source(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  runInNewContext(outputText, {
    exports, FormData, Buffer, crypto: { randomUUID }, ...globals,
    require(name) {
      assert.ok(Object.hasOwn(modules, name), name)
      return modules[name]
    },
  })
  return exports
}

const author = { id: '00000000-0000-4000-8000-000000000001', role: 'author' }
const admin = { id: '00000000-0000-4000-8000-000000000002', role: 'admin' }
const png = await sharp({ create: { width: 4, height: 3, channels: 4, background: '#123456' } }).png().toBuffer()
const image = () => new File([png], 'local.png', { type: 'image/png' })
const origin = 'https://example.invalid'
const endpoint = '/api/admin/upload-image'

function setup(actor = author) {
  const s = {
    browser: actor, actor, currentRole: actor.role, calls: [], uploads: [], privileged: 0,
  }
  const client = {
    from(table) {
      assert.equal(table, 'profiles')
      return {
        select(columns) { assert.equal(columns, 'role'); return this },
        eq(column, value) { assert.equal(column, 'id'); assert.equal(value, s.actor.id); return this },
        async maybeSingle() {
          return { data: { role: s.currentRole }, error: s.roleError }
        },
      }
    },
  }
  const api = load('app/api/admin/upload-image/route.ts', {
    sharp: { default: sharp },
    '@/lib/admin/server': {
      async authorizeAdminRequest(req, allowAuthor) {
        assert.equal(allowAuthor, true)
        if (s.deny) return { denied: Response.json({}, { status: s.deny }) }
        return {
          actor: s.actor, client,
          respond: (data, status = 200) => Response.json(data, { status }),
        }
      },
    },
    '@/lib/supabase/admin': {
      getAdminClient() {
        s.privileged++
        return { storage: { from(bucket) {
          return {
            async upload(path, buffer, options) {
              s.uploads.push({ bucket, path, buffer, options })
              return s.storageError ? { error: new Error('internal detail') } :
                { data: { path: s.wrongPath ? 'unconfirmed' : path } }
            },
            getPublicUrl(path) {
              return { data: { publicUrl: origin + '/storage/v1/object/public/' + bucket + '/' + path } }
            },
          }
        } } }
      },
    },
  })
  s.post = (values, headers = {}) => {
    const body = new FormData()
    for (const [key, value] of Object.entries(values)) body.set(key, value)
    return api.POST(new Request(origin + endpoint, { method: 'POST', headers, body }))
  }
  const helper = load('lib/admin/upload-product-images.ts', {
    './actor': { getAdminActor: async () => s.browser },
    '@/utils/imageCompression': {
      COMPRESSION_PRESETS: { webp: {} },
      async compressImage() { s.compressed = true; return { file: image() } },
    },
  }, {
    async fetch(url, init) {
      assert.equal(url, endpoint)
      assert.equal(init.credentials, 'same-origin')
      assert.equal(init.redirect, 'error')
      assert.equal(init.body.get('path'), null)
      assert.equal(init.body.get('expectedActorId'), actor.id)
      assert.equal(init.body.get('expectedRole'), actor.role)
      s.calls.push(url)
      if (s.afterRequest) s.afterRequest()
      return s.response ?? api.POST(new Request(origin + url, init))
    },
  })
  s.upload = (files = [image()]) => helper.uploadProductImages(files, actor)
  return s
}

test('both product pages use the upload helper, never browser Storage', () => {
  for (const file of ['new', '[id]']) {
    const page = source('pages/admin/products/' + file + '.tsx')
    assert.match(page, /await uploadProductImages\(Array.from\(input.files\), user\)/)
    assert.doesNotMatch(page, /\.storage\b|\.upload\(/)
  }
})

for (const actor of [author, admin]) {
  test(actor.role + ' can upload new WebP images to a verified UUID prefix without overwriting', async () => {
    const s = setup(actor)
    const urls = await s.upload([image(), image()])
    assert.equal(s.calls.length, 2)
    assert.equal(new Set(urls).size, 2)
    for (const [index, { bucket, path, options, buffer }] of s.uploads.entries()) {
      assert.equal(bucket, 'product-images')
      assert.match(path, new RegExp('^' + actor.id + '/[a-f0-9-]{36}[.]webp$'))
      assert.ok(urls[index].endsWith('/' + bucket + '/' + path))
      assert.equal(options.upsert, false)
      assert.equal(options.contentType, 'image/webp')
      assert.equal(Object.hasOwn(options, 'owner_id'), false)
      assert.equal((await sharp(buffer).metadata()).format, 'webp')
    }
  })
}

test('a changed account or revoked role blocks submission before Storage', async () => {
  for (const browser of [null, admin, { ...author, role: 'admin' }]) {
    const s = setup()
    s.browser = browser
    await assert.rejects(s.upload())
    assert.equal(s.calls.length, 0)
  }
  for (const delta of [{ actor: admin }, { actor: { ...author, role: 'admin' } },
    { currentRole: 'buyer' }, { currentRole: null }, { roleError: true }, { deny: 401 }, { deny: 403 }]) {
    const s = Object.assign(setup(), delta)
    await assert.rejects(s.upload())
    assert.equal(s.privileged, 0)
  }
  const s = setup()
  s.afterRequest = () => { s.browser = null }
  await assert.rejects(s.upload([image(), image()]))
  assert.equal(s.uploads.length, 1)
  const switched = setup()
  switched.afterRequest = () => { switched.browser = admin }
  await assert.rejects(switched.upload(), /permissions have changed/)
  assert.equal(switched.uploads.length, 1)
})

test('the article editor and admin batch uploader keep their existing request formats', async () => {
  const s = setup()
  const path = author.id + '/original.webp'
  const article = await s.post({ bucket: 'post-images', file: image(), path })
  assert.equal(article.status, 200)
  const asset = await article.json()
  assert.notEqual(asset.fileName, path)
  assert.ok(asset.url.endsWith('/post-images/' + asset.fileName))
  const batch = setup(admin)
  const res = await batch.post({ bucket: 'product-images', file: image() })
  assert.equal(res.status, 200)
  assert.ok((await res.json()).fileName.startsWith(admin.id + '/'))
})

test('invalid upload requests are rejected without privileged Storage access', async () => {
  const s = setup()
  const values = { bucket: 'product-images', expectedActorId: author.id, expectedRole: author.role, file: image() }
  for (const [change, code] of [
    [{ bucket: 'other' }, 400], [{ path: admin.id + '/image.webp' }, 403],
    [{ path: 'invalid' }, 400], [{ file: 'not a file' }, 400],
    [{ file: new File([], 'empty.png', { type: 'image/png' }) }, 400],
    [{ file: new File(['invalid'], 'invalid.png', { type: 'image/png' }) }, 400],
    [{ file: new File([png], 'wrong.jpg', { type: 'image/jpeg' }) }, 415],
    [{ file: new File([png], 'text.txt', { type: 'text/plain' }) }, 415],
  ]) {
    assert.equal((await s.post({ ...values, ...change })).status, code)
  }
  assert.equal((await s.post(values, { 'sec-fetch-site': 'cross-site' })).status, 403)
  assert.equal((await s.post(values, { 'content-length': '12000000' })).status, 413)
  assert.equal(s.privileged, 0)
})

test('large images are compressed before sending and oversized inputs are refused', async () => {
  const s = setup()
  const large = size => new File([new Uint8Array(size)], 'large.png', { type: 'image/png' })
  await assert.rejects(s.upload([large(10 * 1024 * 1024 + 1)]))
  assert.equal(s.calls.length, 0)
  await s.upload([large(1024 * 1024)])
  assert.ok(s.compressed)
  assert.equal(s.uploads.length, 1)
})

test('upload failures and unexpected response paths never produce a successful attachment', async () => {
  for (const delta of [{ storageError: true }, { wrongPath: true }, { response: new Response('not JSON') },
    { response: Response.json({ url: origin, fileName: admin.id + '/' + randomUUID() + '.webp' }) }]) {
    await assert.rejects(Object.assign(setup(), delta).upload(), error => !error.message.includes('internal detail'))
  }
})
