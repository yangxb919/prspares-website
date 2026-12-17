import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const site = 'https://example.invalid';
const empty = () => null;
const modules = {
  react: React,
  'react/jsx-runtime': jsx,
  'next/image': { default: ({ src, alt }) => jsx.jsx('img', { src, alt }) },
  'next/link': { default: 'a' },
  'next/navigation': { notFound() { throw new Error('NOT_FOUND'); } },
  'lucide-react': { ArrowUpRight: empty, ChevronRight: empty, ChevronLeft: empty },
  '@/components/InquiryModalLazy': { default: empty },
  '@/components/products/WaQuickLink': { default: ({ children }) => children },
  '@/app/products/products.module.css': { default: {} },
  '../products.module.css': { default: {} },
};

function load(path, extra = {}) {
  const source = readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  const dependencies = { ...modules, ...extra };
  runInNewContext(js, {
    exports, process: { env: { NEXT_PUBLIC_SITE_URL: site } },
    require(name) { assert.ok(Object.hasOwn(dependencies, name), name); return dependencies[name]; },
  });
  return exports;
}

const pricing = load('data/public-prices.ts');
modules['@/data/public-prices'] = pricing;
modules['@/components/JsonLd'] = load('components/JsonLd.tsx');
modules['@/components/features/ProductDetailClient'] = load('components/features/ProductDetailClient.tsx');
modules['@/components/features/ProductInfoTabs'] = load('components/features/ProductInfoTabs.tsx');

function fixture(changes = {}) {
  const product = {
    id: 123, name: 'Test screen', slug: 'test-part', sku: 'unlisted', type: 'Screen',
    short_desc: 'Public summary. '.repeat(8).trim(), description: 'Public details', stock_status: 'instock',
    images: ['photo.webp', { url: '/second.webp', meta: 'PRIVATE' }, { url: '/PRIVATE.webp', visible: false }],
    attributes: [
      { name: 'Size', value: 6, meta: 'PRIVATE' }, { name: 'Color', options: ['Black', { meta: 'PRIVATE' }] },
      { name: 'Hidden', value: 'PRIVATE', visible: false }, { name: 'regular_price', value: 'PRIVATE' },
      { name: 'Meta', value: 'PRIVATE' },
    ],
    // An over-complete response must not carry unrelated fields into HTML, JSON-LD or client props.
    regular_price: 90876.54, sale_price: 90876.53, meta: { notes: 'PRIVATE' }, author_id: 'PRIVATE',
    ...changes,
  };
  const queries = [];
  const client = {
    from(table) {
      const call = { table, filters: {} };
      queries.push(call);
      return {
        select(columns) { call.columns = columns.split(',').map(s => s.trim()).sort(); return this; },
        eq(field, value) { call.filters[field] = value; return this; },
        neq(field, value) { call.excluded = [field, value]; return this; },
        order(field, options) { call.order = [field, options.ascending]; return this; },
        single() { return { data: changes.missing ? null : product }; },
        limit(n) { call.limit = n; return { data: [{ ...product, id: 456, slug: 'related' }] }; },
      };
    },
  };
  const page = load('app/products/[slug]/page.tsx', {
    '@/utils/supabase-public': { createPublicClient: () => client },
  });
  return { page, queries, product, args: { params: { slug: product.slug } } };
}

test('published detail, metadata and related parts select only their public fields', async () => {
  const { page, args, queries, product } = fixture();
  const metadata = await page.generateMetadata(args);
  const tree = await page.default(args);
  const html = renderToStaticMarkup(tree);
  const [ld, detail, tabs] = tree.props.children;
  const [schema] = ld.props.data;
  const filters = { slug: product.slug, status: 'publish' };
  assert.deepEqual(queries, [
    { table: 'catalog_products', filters, columns: ['name', 'short_desc'] },
    { table: 'catalog_products', filters, columns: ['attributes', 'description', 'id', 'images', 'name', 'short_desc', 'sku', 'slug', 'stock_status', 'type'] },
    { table: 'catalog_products', filters: { status: 'publish' }, columns: ['id', 'images', 'name', 'slug'], excluded: ['id', 123], order: ['created_at', false], limit: 3 },
  ]);
  assert.equal(metadata.description, product.short_desc);
  assert.equal(metadata.alternates.canonical, '/products/test-part');
  assert.equal(schema.url, site + '/products/test-part');
  assert.deepEqual(Array.from(schema.image), [site + '/photo.webp', site + '/second.webp']);
  assert.deepEqual(Array.from(detail.props.product.images), ['/photo.webp', '/second.webp']);
  assert.deepEqual(Array.from(tabs.props.product.specs, s => [s.name, s.value]), [['Size', '6'], ['Color', 'Black']]);
  assert.doesNotMatch(html + JSON.stringify([metadata, ld.props, detail.props, tabs.props]), /PRIVATE|90876|regular_price|sale_price|author_id/);
  assert.equal(schema.offers, undefined);
  assert.equal(detail.props.product.price, undefined);
  assert.match(html, /Price on request/);
  assert.match(html, /Request a quote/);
  assert.match(html, /href="\/products\/related"/);
});

test('only the six verified SKUs receive their local 10+ price and offer', async () => {
  assert.equal(new Set(pricing.PUBLIC_PRICES.map(row => row.sku)).size, 6);
  for (const row of pricing.PUBLIC_PRICES) {
    const { page, args } = fixture({ sku: row.sku, name: row.model, stock_status: 'outofstock' });
    const tree = await page.default(args);
    const [ld, detail] = tree.props.children;
    const offer = ld.props.data[0].offers;
    assert.equal(detail.props.product.price, row.p10);
    assert.equal(offer.price, row.p10.toFixed(2));
    assert.equal(offer.priceCurrency, 'USD');
    assert.equal(offer.eligibleQuantity.minValue, 10);
    assert.equal(offer.availability, 'https://schema.org/OutOfStock');
    const html = renderToStaticMarkup(tree);
    assert.ok(html.includes('$' + row.p10.toFixed(2)));
    assert.doesNotMatch(html, /PRIVATE|90876/);
  }
});

test('catalog view image URLs and flattened specification values retain their order', async () => {
  const images = ['/images/part.webp', 'https://cdn.example.invalid/part.webp'];
  const attributes = [{ name: 'Color', value: 'Black, Blue' }, { name: 'Size', value: '6' }];
  const { page, args } = fixture({ images, attributes });
  const [ld, detail, tabs] = (await page.default(args)).props.children;
  assert.deepEqual(Array.from(detail.props.product.images), images);
  assert.deepEqual(Array.from(ld.props.data[0].image), [site + images[0], images[1]]);
  assert.deepEqual(Array.from(tabs.props.product.specs, ({ name, value }) => ({ name, value })), attributes);
});

test('missing SKU, photos and specifications keep the inquiry path available', async () => {
  const { page, args } = fixture({ sku: null, images: null, attributes: null });
  const html = renderToStaticMarkup(await page.default(args));
  assert.match(html, /Request photos &amp; pricing/);
  assert.match(html, /Price on request/);
  assert.doesNotMatch(html, /"offers"|90876/);
});

test('missing products do not render a detail page or recommendations', async () => {
  const { page, args, queries } = fixture({ missing: true });
  assert.match((await page.generateMetadata(args)).title, /Product Not Found/);
  await assert.rejects(page.default(args), /NOT_FOUND/);
  assert.equal(queries.length, 2);
});
