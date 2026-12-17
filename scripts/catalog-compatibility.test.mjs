import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const local = createRequire(import.meta.url);

function load(path, modules) {
  const source = readFileSync(new URL('../src/' + path + (path.endsWith('.tsx') ? '' : '.ts'), import.meta.url), 'utf8');
  const js = ts.transpileModule(source, {
    fileName: path.endsWith('.tsx') ? path : 'test.ts',
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(js, {
    exports, URL, URLSearchParams, Buffer,
    require(name) { assert.ok(Object.hasOwn(modules, name), name); return modules[name]; },
  });
  return exports;
}

function catalog(result, unavailable = false) {
  const calls = [];
  const query = {
    then(resolve, reject) { return result instanceof Error ? reject(result) : resolve(result); },
  };
  for (const method of ['from', 'select', 'order', 'limit', 'eq', 'or', 'ilike']) {
    query[method] = (...args) => { calls.push([method, ...args]); return query; };
  }
  const reader = load('lib/product-catalog.server', {
    'server-only': {},
    '@/lib/supabase/admin': {
      getAdminClient() {
        if (unavailable) throw new Error('PRIVATE configuration details');
        return query;
      },
    },
  });
  const { GET } = load('app/api/products/route', {
    'next/server': { NextResponse: Response },
    '@/lib/product-catalog.server': reader,
  });
  return { calls, reader, get: (params = '') => GET({ url: 'https://example.invalid/api/products?' + params }) };
}

test('catalog uses the server client and returns inquiry rows without underlying prices', async () => {
  const row = {
    id: 'fixture', brand: 'Apple', model: 'iPhone 11', series: '11', product_title: 'iPhone 11 Screen',
    product_type: 'Screen', image_url: '/screen.webp', created_at: '2026-01-01',
    sku: 'IP110061B', price: 789.99, currency: 'USD', description: 'PRIVATE', meta: { note: 'PRIVATE' },
  };
  const { calls, get } = catalog({ data: [row], error: null });
  const response = await get('brand=Apple&model=iPhone+11&series=11&search=Screen');
  assert.equal(response.status, 200);
  const { products } = await response.json();
  assert.equal(products.length, 1);
  assert.equal(products[0].title, row.product_title);
  assert.deepEqual(products[0].images, [row.image_url]);
  assert.equal(products[0].specs.price, null);
  assert.doesNotMatch(JSON.stringify(products), /789\.99|PRIVATE|USD|IP110061B/);
  assert.deepEqual(calls.slice(0, 2), [
    ['from', 'prices'], ['select', 'id,brand,model,series,product_title,product_type,image_url,created_at'],
  ]);
  assert.equal(calls[2][1], 'created_at');
  assert.equal(calls[2][2].ascending, false);
  assert.deepEqual(calls.slice(3), [
    ['limit', 100], ['eq', 'brand', 'Apple'], ['eq', 'model', 'iPhone 11'],
    ['ilike', 'series', '%11%'], ['ilike', 'product_title', '%Screen%'],
  ]);
});

test('a real empty search succeeds and the Pro Max variant filter still applies', async () => {
  const { calls, get } = catalog({ data: [], error: null });
  const response = await get('model=iPhone15+Pro+Max');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { products: [] });
  assert.equal(calls.at(-1)[0], 'or');
  assert.match(calls.at(-1)[1], /iPhone15\*Pro\*Max/);
});

test('missing service configuration and failed queries never look like an empty catalog', async () => {
  const failed = [
    catalog(null, true),
    catalog({ data: [], error: { message: 'PRIVATE database details' } }),
    catalog({ data: null, error: null }),
    catalog(new Error('PRIVATE transport details')),
  ];
  for (const [index, fixture] of failed.entries()) {
    const response = await fixture.get();
    const body = await response.json();
    assert.equal(response.status, index === 0 ? 503 : 502);
    assert.equal(body.code, index === 0 ? 'CATALOG_UNAVAILABLE' : 'CATALOG_QUERY_FAILED');
    assert.equal('products' in body, false);
    assert.doesNotMatch(JSON.stringify(body), /PRIVATE/);
  }
  assert.deepEqual(failed[0].calls, []);
});

function recorder() {
  return {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
}

test('retired endpoints authorize first, never process the CSV and never forward it', async () => {
  for (const name of ['import', 'import-simple']) {
    const { default: handler, config } = load('pages/api/admin/prices/' + name, {
      '@/lib/admin/server': {
        async requirePriceAdmin(req, res) {
          if (req.allowed) return true;
          res.status(403).json({ error: 'Forbidden' });
          return false;
        },
      },
    });
    assert.equal(config.api.bodyParser, false);
    for (const allowed of [true, false]) {
      for (const method of ['GET', 'POST']) {
        const res = recorder();
        await handler({ allowed, method, get body() { assert.fail('CSV parsed'); } }, res);
        assert.equal(res.code, allowed ? 410 : 403);
        assert.equal(res.body.code, allowed ? 'PRICE_IMPORT_RETIRED' : undefined);
      }
    }
  }
});

test('the active administrator upload still inserts a valid CSV row into prices', async () => {
  const inserts = [];
  const client = {
    from(table) {
      assert.equal(table, 'prices');
      return {
        select() { return this; },
        limit() { return { error: null }; },
        insert(row) { inserts.push(row); return this; },
        single() { return { error: null }; },
      };
    },
  };
  const { default: handler } = load('pages/api/admin/prices/import-robust', {
    '@/lib/admin/server': { requirePriceAdmin: async () => true },
    '@/lib/supabase/admin': { getAdminClient: () => client },
    'csv-parse/sync': local('csv-parse/sync'), 'iconv-lite': local('iconv-lite'),
  });
  const base64 = Buffer.from('brand,model,product_title,price\nFixture,Test,Local sample,1.25\n').toString('base64');
  const res = recorder();
  await handler({ method: 'POST', body: { files: [{ name: 'fixture.csv', base64 }] } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.total, 1);
  assert.equal(inserts.length, 1);
  assert.equal(inserts[0].price, 1.25);
});

test('pricing first render requires a confirmed user and shares the filtered API projection', async () => {
  let user = null;
  const item = { id: 'test', product_title: 'Test item', description: 'PRIVATE', price: 99 };
  const valid = catalog({ data: [item], error: null });
  const render = reader => load('app/pricing/page.tsx', {
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
    './RedirectToLogin': { RedirectToLogin: 'login' },
    './PricingClient': { default: 'catalog' },
    '@/lib/product-catalog.server': reader,
  }).default();
  assert.equal((await render(valid.reader)).type, 'login');
  user = { id: 'buyer' };
  assert.equal((await render(valid.reader)).type, 'login');
  assert.equal(valid.calls.length, 0);
  user.email_confirmed_at = '2026-01-01';
  const { type, props } = await render(valid.reader);
  assert.equal(type, 'catalog');
  assert.equal(props.error, null);
  assert.deepEqual(JSON.parse(JSON.stringify(props.products)), (await (await valid.get()).json()).products);
  assert.doesNotMatch(JSON.stringify(props.products), /PRIVATE|99/);
  const failed = await render(catalog(null, true).reader);
  assert.equal(failed.props.products, null);
  assert.ok(failed.props.error);
});
