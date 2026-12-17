import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load(path, modules = {}) {
  const source = readFileSync(new URL('../src/' + path + '.ts', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  runInNewContext(output.outputText, {
    exports, Response, process: { env: {} },
    require(name) { assert.ok(Object.hasOwn(modules, name), name); return modules[name]; },
  });
  return exports;
}

const access = load('lib/admin/access');
const author = { role: 'author', id: 'writer' };
const admin = { role: 'admin', id: 'manager' };

function fixture(role) {
  const state = { role, calls: [] };
  const client = {
    auth: {
      getUser: async () => ({
        data: { user: state.role === 'anonymous' ? null : { id: 'writer', user_metadata: { role: 'admin' } } },
      }),
    },
    from(table) {
      const filters = {};
      state.calls.push({ table, filters });
      return {
        select() { return this; },
        eq(key, value) { filters[key] = value; return this; },
        async maybeSingle() {
          if (state.role === 'unavailable') return { error: { message: 'private diagnostic' } };
          if (table === 'profiles') return { data: state.role == null ? null : { role: state.role } };
          return { data: { author_id: filters.id === '12' ? 'writer' : 'other' } };
        },
      };
    },
  };
  const server = load('lib/admin/server', {
    './access': access,
    '@supabase/ssr': { createServerClient: () => client },
    '@supabase/supabase-js': { createClient: () => client },
  });
  return { state, client, server };
}

test('admin access uses the current verified profile, never a metadata or missing-role fallback', async () => {
  const { client, state } = fixture('admin');
  for (const [role, status] of [['admin', 200], ['author', 200], ['buyer', 403], [null, 403],
    ['unknown', 403], ['unavailable', 503], ['anonymous', 401]]) {
    state.role = role;
    state.calls.length = 0;
    const result = await access.verifyAdmin(client);
    assert.equal(result.status, status);
    assert.equal(result.actor?.role, status === 200 ? role : undefined);
    assert.deepEqual(state.calls, role === 'anonymous' ? [] : [{ table: 'profiles', filters: { id: 'writer' } }]);
  }
  client.auth.getUser = () => { throw new Error('offline'); };
  assert.equal((await access.verifyAdmin(client)).status, 503);
});

test('authors can only open their own content and may not access global tools or customer records', async () => {
  const { client, state } = fixture('author');
  for (const suffix of ['', '/', '/articles', '/articles/new', '/products', '/products/new']) {
    assert.equal(await access.mayOpenAdminPage(client, author, '/admin' + suffix), true);
  }
  for (const suffix of ['contacts', 'newsletter', 'prices', 'prices/test-table', 'seo', 'users',
    'products/image-upload', 'products/image-helper', 'products/bulk-upload', 'products/image-upload-helper']) {
    const path = '/admin/' + suffix;
    assert.equal(await access.mayOpenAdminPage(client, author, path), false, path);
    assert.equal(await access.mayOpenAdminPage(client, admin, path), true, path);
  }
  assert.equal(state.calls.length, 0);
  for (const [prefix, suffix, table] of [['articles', '', 'posts'], ['articles', '/seo', 'posts'], ['products', '', 'author_products']]) {
    for (const id of ['11', '12']) {
      const path = '/admin/' + prefix + '/' + id + suffix;
      assert.equal(await access.mayOpenAdminPage(client, author, path), id === '12');
      assert.deepEqual(state.calls.at(-1), { table, filters: { id, author_id: author.id } });
    }
  }
  state.role = 'unavailable';
  assert.equal(await access.mayOpenAdminPage(client, author, '/admin/articles/12'), false);
});

function responseRecorder() {
  return {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
}

for (const endpoint of ['check-table', 'diagnose', 'simple-diagnose', 'import', 'import-simple', 'import-robust']) {
  test('price API restricts privileged access and checks roles on every request - ' + endpoint, async () => {
    const { state, server } = fixture('admin');
    let privileged = 0;
    const handler = load('pages/api/admin/prices/' + endpoint, {
      '@/lib/admin/server': server,
      '@/lib/supabase/admin': {
        getAdminClient() {
          privileged++;
          return { from: () => ({
            select: (_, options) => {
              assert.equal(options.head, true);
              return { count: 2, error: null };
            },
          }) };
        },
      },
      'csv-parse/sync': {}, 'iconv-lite': {},
    }).default;
    const method = endpoint.startsWith('import') ? 'POST' : 'GET';
    const retired = endpoint === 'import' || endpoint === 'import-simple';
    const res = responseRecorder();
    await handler({ headers: {}, body: {}, method }, res);
    assert.equal(res.code, retired ? 410 : method === 'GET' ? 200 : 400);
    assert.equal(privileged, retired ? 0 : 1);
    for (const [role, status] of [['author', 403], [null, 403], ['buyer', 403], ['anonymous', 401], ['unavailable', 503]]) {
      state.role = role;
      for (const method of ['GET', 'POST']) {
        const denied = responseRecorder();
        await handler({ method, headers: {}, body: {} }, denied);
        assert.equal(denied.code, status);
        assert.doesNotMatch(JSON.stringify(denied.body), /private diagnostic/);
      }
    }
    assert.equal(privileged, retired ? 0 : 1);
  });
}

test('a malformed authorization header cannot fall back to a different signed-in identity', async () => {
  const { state, server } = fixture('admin');
  const res = responseRecorder();
  await server.requirePriceAdmin({ headers: { authorization: 'invalid' } }, res);
  assert.equal(res.code, 401);
  assert.equal(state.calls.length, 0);
});

test('upload and SEO routes check roles before processing input and deny cross-author uploads', async () => {
  const { server, state } = fixture('anonymous');
  let storageCalls = 0;
  const modules = {
    '@/lib/admin/server': server,
    '@/lib/supabase/admin': { getAdminClient() { storageCalls++; } },
    '@/utils/auto-seo-generator': {}, sharp: {},
  };
  const upload = load('app/api/admin/upload-image/route', modules);
  const generate = load('app/api/seo/generate/route', modules);
  const batch = load('app/api/seo/batch-optimize/route', modules);
  const request = { headers: new Headers() };
  for (const [role, status] of [['anonymous', 401], ['buyer', 403], [null, 403], ['unavailable', 503]]) {
    state.role = role;
    for (const route of [upload.POST, generate.POST, generate.GET, batch.GET, batch.POST]) {
      const result = await route(request);
      assert.equal(result.status, status);
      assert.match(result.headers.get('cache-control'), /no-store/);
      assert.doesNotMatch(await result.text(), /private diagnostic/);
    }
  }
  state.role = 'author';
  assert.equal((await batch.POST(request)).status, 403);
  assert.equal((await batch.GET(request)).status, 403);
  assert.equal((await generate.POST({ ...request, json: async () => ({}) })).status, 400);
  for (const [bucket, path, status] of [['post-images', 'other/file.webp', 403],
    ['product-images', 'writer/../file.webp', 400], ['private', 'writer/file.webp', 400]]) {
    const formData = async () => new Map(Object.entries({ bucket, path, file: {} }));
    assert.equal((await upload.POST({ ...request, formData })).status, status);
  }
  assert.equal(storageCalls, 0);
});

test('product routes select only the current staff view and fail closed for other roles', () => {
  assert.equal(access.managedProducts('admin'), 'admin_products');
  assert.equal(access.managedProducts('author'), 'author_products');
  for (const role of ['buyer', 'editor', null, undefined]) {
    assert.throws(() => access.managedProducts(role), /access denied/);
  }
  for (const page of ['index', 'products/index', 'products/new', 'products/[id]', 'products/bulk-upload']) {
    const source = readFileSync(new URL('../src/pages/admin/' + page + '.tsx', import.meta.url), 'utf8');
    assert.match(source, /managedProducts\(actor\.role\)/);
    assert.doesNotMatch(source, /\.from\(['"]products['"]\)/);
  }
});
