// Storefront logic (browser ES modules, also used by the prerender).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePower, parseUpper, parseBatteryWh, normalizeCatalog, query, facets, suggest, similar, DEFAULT_QUERY } from '../store/catalog.js';
import * as Cart from '../store/cart.js';
import { money, product, catalog, home, card } from '../store/views.js';

const raw = JSON.parse(readFileSync(new URL('../data/catalogue.json', import.meta.url)));
const products = normalizeCatalog({ products: raw });
const byId = new Map(products.map(p => [p.id, p]));
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('spec parsing reads combined motors, advertised upper ranges and battery energy', () => {
  assert.equal(parsePower('2×1000W'), 2000);
  assert.equal(parsePower('1000W'), 1000);
  assert.equal(parseUpper('30-35 km/h'), 35);
  assert.equal(parseUpper('45km'), 45);
  assert.equal(parseBatteryWh('48V 20Ah'), 960);
});

test('every catalogue entry normalizes with an id, a price and at least one image', () => {
  assert.equal(products.length, raw.length);
  for (const p of products) { assert.ok(p.id); assert.ok(Number.isFinite(p.price)); assert.ok(p.images.length >= 1); }
});

test('filters combine, totals stay consistent and pages slice without losing items', () => {
  const all = query(products, {});
  assert.equal(all.total, products.length);
  const stock = query(products, { inStockOnly: true });
  assert.ok(stock.all.every(p => p.inStock));
  const cheap = query(products, { priceMax: 4000, sort: 'priceAsc' });
  assert.ok(cheap.all.every(p => p.price <= 4000));
  assert.deepEqual(cheap.all.map(p => p.price), [...cheap.all.map(p => p.price)].sort((a, b) => a - b));
  const fast = query(products, { min: { speed: 50 } });
  assert.ok(fast.all.every(p => p.n.speed >= 50));
  const paged = query(products, { pageSize: 4, page: 2 });
  assert.equal(paged.items.length, Math.min(8, products.length));
  assert.equal(paged.pages, Math.ceil(products.length / 4));
});

test('facet counts exclude their own filter so other brands stay selectable', () => {
  const brand = products[0].brand;
  const f = facets(products, { brands: [brand] });
  const others = Object.keys(f.brands).filter(b => b !== brand);
  assert.ok(others.length > 0);
  assert.equal(Object.values(f.brands).reduce((a, b) => a + b, 0), products.length);
});

test('search is accent and case insensitive and suggests models before brands', () => {
  const p = products[0];
  const hits = suggest(products, p.name.slice(0, 3).toLowerCase());
  assert.equal(hits[0].type, 'model');
  assert.ok(query(products, { q: p.name.toUpperCase() }).all.some(x => x.id === p.id));
});

test('similar models never include the product itself', () => {
  for (const p of products) assert.ok(!similar(products, p).some(x => x.id === p.id));
});

test('cart respects order limits, merges lines and drops deleted or sold-out models', () => {
  const [a, b] = products.filter(p => p.inStock);
  let lines = Cart.add([], a.id, 2).lines;
  const capped = Cart.add(lines, a.id, 5);
  assert.equal(capped.capped, true); lines = capped.lines;
  assert.equal(lines.length, 1); assert.equal(lines[0].qty, Cart.MAX_QTY);
  lines = Cart.add(lines, b.id, 1).lines;
  let full = lines; for (const p of products.slice(0, 8)) full = Cart.add(full, p.id + '-x', 1).lines;
  assert.equal(full.length, Cart.MAX_LINES);
  const out = products.find(p => !p.inStock);
  const withGone = [...lines, { id: 'deleted-model', qty: 1, color: '' }, ...(out ? [{ id: out.id, qty: 1, color: '' }] : [])];
  const v = Cart.validate(withGone, byId);
  assert.equal(v.valid.length, 2);
  assert.equal(v.total, a.price * Cart.MAX_QTY + b.price);
  assert.equal(v.unavailable.length, out ? 1 : 0);
  const s = memory(); Cart.save(s, lines); assert.deepEqual(Cart.load(s), lines);
  const bad = memory(); bad.setItem('hidrissi-cart-v1', '{oops'); assert.deepEqual(Cart.load(bad), []);
});

test('prices keep digit groups together in Arabic (RTL) text', () => {
  assert.equal(money(12980, 'fr'), '12\u202f980\u00a0dh');
  assert.ok(money(6490, 'ar').startsWith('6\u202f490\u00a0'));
});

test('views escape catalogue text and never claim a sold-out model is orderable', () => {
  const s = { lang: 'fr', products, byId, cart: [], route: { view: 'home' }, query: { ...DEFAULT_QUERY }, image: 0, qty: 1, color: '', waLink: m => 'https://wa.me/1?text=' + encodeURIComponent(m) };
  const evil = { ...products[0], id: 'x', name: '<img src=x onerror=alert(1)>' };
  const html = product({ ...s, products: [evil, ...products] }, evil);
  assert.ok(!html.includes('<img src=x onerror'));
  const out = products.find(p => !p.inStock);
  if (out) { const page = product(s, out); assert.ok(!page.includes('data-add-current') && !page.includes('data-buy-now') && !page.includes('class="buybar"')); }
  assert.ok(product(s, products.find(p => p.inStock)).includes('data-buy-now'));
  assert.ok(home(s).includes('<h1'));
  assert.ok(catalog(s).length > 1000);
});

test('accessories live in their own department and never leak into scooter lists', () => {
  const scooter = products[0];
  const accs = normalizeCatalog({ products: [
    { id: 'acc-1', name: 'Casque test', price: 350, in_stock: true, type: 'accessory', category: 'acc-helmet', compatible: scooter.name, images: [{ src: '/img/x.jpg' }] },
    { id: 'acc-2', name: 'Antivol test', price: 220, in_stock: true, category: 'acc-lock', images: [{ src: '/img/y.jpg' }] }
  ] });
  assert.deepEqual(accs.map(a => a.kind), ['accessory', 'accessory']);
  const all = [...products, ...accs];
  assert.equal(query(all, { ...DEFAULT_QUERY, kind: 'scooter' }).total, products.length);
  assert.equal(query(all, { ...DEFAULT_QUERY, kind: 'accessory' }).total, 2);
  assert.equal(query(all, { ...DEFAULT_QUERY, kind: 'all' }).total, all.length);
  assert.ok(similar(all, accs[0]).every(p => p.kind === 'accessory'));
  assert.ok(similar(all, scooter).every(p => p.kind === 'scooter'));
  const state = { lang: 'fr', products: all, byId: new Map(all.map(p => [p.id, p])), cart: [], route: { view: 'product', id: scooter.id }, waLink: m => 'https://wa.me/1?text=' + encodeURIComponent(m) };
  assert.match(product(state, scooter), /Casque test/);
  assert.match(card(accs[0], 'fr'), /Compatible/);
  assert.match(home({ ...state, route: { view: 'home' } }), /Antivol test/);
});

test('with no accessories yet the site offers a WhatsApp request instead of an empty grid', () => {
  const state = { lang: 'fr', products, byId, cart: [], route: { view: 'home' }, waLink: m => 'https://wa.me/1?text=' + encodeURIComponent(m) };
  assert.match(home(state), /acc-banner/);
});

test('a model without a price is shown as "price on request" and can never be ordered', () => {
  const [p] = normalizeCatalog({ products: [{ id: 'x-req', name: 'Sur demande', price: 0, in_stock: true, images: [{ src: '/img/x.jpg' }] }] });
  assert.equal(p.onRequest, true);
  assert.equal(p.inStock, false);
  const html = card(p, 'fr');
  assert.match(html, /Prix sur demande/);
  assert.doesNotMatch(html, /data-add=/);
  assert.doesNotMatch(html, /0\s*dh/);
  const sorted = query([...products, p], { ...DEFAULT_QUERY, kind: 'scooter', sort: 'priceAsc', pageSize: 999 }).all;
  const firstReq = sorted.findIndex(m => m.onRequest);
  assert.ok(firstReq > 0 && sorted.slice(firstReq).every(m => m.onRequest));
  assert.ok(query([...products, p], { ...DEFAULT_QUERY, priceMax: 3500 }).all.every(m => !m.onRequest));
});
