// Catalog engine: normalises CMS entries and answers every catalog query
// (filters, facets, search, sort, pagination). Pure functions, no DOM, so the
// same code runs in the browser and in Node tests. Designed for thousands of
// products: one normalisation pass, then cheap array scans per query.

const num = s => {
  const m = String(s ?? '').replace(',', '.').match(/\d+(?:\.\d+)?/g);
  return m ? m.map(Number) : [];
};

// "2×1000W" → 2000, "2000W MAX" → 2000, "500w" → 500
export function parsePower(value) {
  const s = String(value ?? '');
  const twin = s.match(/(\d+)\s*[×x*]\s*(\d+(?:[.,]\d+)?)/i);
  if (twin) return Number(twin[1]) * Number(twin[2].replace(',', '.'));
  const n = num(s);
  return n.length ? Math.max(...n) : null;
}

// Ranges are advertised as "40-65 km" or "20-50 km/h": filter on the upper bound.
export function parseUpper(value) {
  const n = num(value);
  return n.length ? Math.max(...n) : null;
}

// "48V 20Ah" → 960 Wh; "36V / 10,5Ah" → 378 Wh; "900Wh" → 900
export function parseBatteryWh(value) {
  const s = String(value ?? '').replace(',', '.');
  const wh = s.match(/(\d+(?:\.\d+)?)\s*wh/i);
  if (wh) return Math.round(Number(wh[1]));
  const v = s.match(/(\d+(?:\.\d+)?)\s*v/i), ah = s.match(/(\d+(?:\.\d+)?)\s*ah/i);
  return v && ah ? Math.round(Number(v[1]) * Number(ah[1])) : null;
}

const text = (v, lang = 'fr') => v == null ? '' : typeof v === 'object' ? (v[lang] || v.fr || '') : String(v);
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function specValue(specs, pattern) {
  const hit = (specs || []).find(s => pattern.test(text(s.label, 'fr')));
  return hit ? text(hit.value, 'fr') : '';
}

// Tidy free-typed CMS values for display ("45km" → "45 km/h" for speed).
function tidy(value, unit) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  if (/^\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*(?:km(?:\/h)?|kmh)?$/i.test(s)) return s.replace(/\s*(km\/h|kmh|km)$/i, '').trim() + ' ' + unit;
  return s;
}

export function normalizeProduct(p, index = 0) {
  const images = (p.images || []).filter((src, i, all) => src && all.indexOf(src) === i);
  const meta = p.image_meta || {};
  const battery = p.battery || specValue(p.specs, /batter/i);
  const product = {
    id: String(p.id || p.name || index),
    name: String(p.name || '').trim(),
    brand: String(p.brand || '').trim(),
    // Accessories come from data/accessoires.json (type: 'accessory') and use acc-* categories.
    kind: p.type === 'accessory' || String(p.category || '').startsWith('acc-') ? 'accessory' : 'scooter',
    category: p.category || (p.type === 'accessory' ? 'acc-other' : 'city'),
    compatible: String(p.compatible || '').trim(),
    categoryLabel: p.category_label || null,
    price: Number(p.price) > 0 ? Number(p.price) : 0,
    // No price yet (0 or empty in the CMS): shown as "price on request", never orderable.
    onRequest: !(Number(p.price) > 0),
    oldPrice: Number(p.old_price) > Number(p.price) ? Number(p.old_price) : null,
    inStock: p.in_stock !== false && Number(p.price) > 0,
    condition: p.condition || null,
    featured: p.featured === true,
    addedAt: p.added_at ? Date.parse(p.added_at) || 0 : 0,
    order: index,
    badge: p.badge && (p.badge.fr || p.badge.ar) ? p.badge : null,
    shortDesc: p.short_desc || null,
    desc: p.desc || null,
    features: p.features || null,
    colors: Array.isArray(p.colors) ? p.colors.filter(Boolean) : [],
    power: String(p.power || '').trim(),
    speed: tidy(p.speed, 'km/h'),
    range: tidy(p.range, 'km'),
    speedI18n: p.speed_i18n || null,
    rangeI18n: p.range_i18n || null,
    battery: String(battery || '').trim(),
    weight: String(p.weight || '').trim(),
    chargeTime: String(p.charge_time || '').trim(),
    specs: Array.isArray(p.specs) ? p.specs : [],
    images: images.map(src => {
      const m = meta[src] || {};
      return { src, thumb: m.thumb || src, small: m.small || m.card || src, display: m.display || src, full: m.full || src, w: m.w || 960, h: m.h || 1280 };
    })
  };
  product.n = {
    power: parsePower(product.power),
    speed: parseUpper(product.speed),
    range: parseUpper(product.range),
    battery: parseBatteryWh(product.battery),
    weight: parseUpper(product.weight),
    chargeTime: parseUpper(product.chargeTime)
  };
  product.haystack = fold([product.name, product.brand, product.category, text(product.categoryLabel), text(product.badge), text(product.shortDesc), product.power, product.compatible].join(' '));
  return product;
}

export function normalizeCatalog(data) {
  const list = Array.isArray(data) ? data : (data && data.products) || [];
  return list.map(normalizeProduct).filter(p => p.name);
}

// Numeric specifications that can be filtered. A filter only appears when at
// least two products carry a value, so empty CMS fields never create dead UI.
export const RANGE_KEYS = ['power', 'speed', 'range', 'battery', 'weight', 'chargeTime'];

export const DEFAULT_QUERY = Object.freeze({
  q: '', kind: 'all', category: 'all', brands: [], priceMin: null, priceMax: null,
  min: {}, max: {}, inStockOnly: false, condition: 'all', collection: 'all',
  sort: 'recommended', page: 1, pageSize: 12
});

// Curated collections derived from real data (no hand-maintained lists).
// Scooter-only: an accessory never lands in "under 3,500 dh" or "performance".
const sc = fn => p => p.kind === 'scooter' && fn(p);
export const COLLECTIONS = {
  performance: sc(p => p.category === 'perf' || (p.n.power || 0) >= 1500),
  urban: sc(p => p.category === 'city'),
  longRange: sc(p => (p.n.range || 0) >= 55),
  lightweight: sc(p => p.category === 'compact' || ((p.n.weight || 99) <= 16)),
  value: sc(p => p.price > 0 && p.price <= 3500)
};

function matches(p, q, skip) {
  if (q.kind !== 'all' && p.kind !== q.kind) return false;
  if (skip !== 'category' && q.category !== 'all' && p.category !== q.category) return false;
  if (skip !== 'brands' && q.brands.length && !q.brands.includes(p.brand)) return false;
  if (skip !== 'price' && (q.priceMin != null || q.priceMax != null) && p.onRequest) return false;
  if (skip !== 'price' && q.priceMin != null && p.price < q.priceMin) return false;
  if (skip !== 'price' && q.priceMax != null && p.price > q.priceMax) return false;
  if (q.inStockOnly && !p.inStock) return false;
  if (q.condition !== 'all' && (p.condition || 'new') !== q.condition) return false;
  if (q.collection !== 'all' && COLLECTIONS[q.collection] && !COLLECTIONS[q.collection](p)) return false;
  for (const k of RANGE_KEYS) {
    if (skip === k) continue;
    const lo = q.min[k], hi = q.max[k], v = p.n[k];
    if ((lo != null || hi != null) && v == null) return false;
    if (lo != null && v < lo) return false;
    if (hi != null && v > hi) return false;
  }
  if (q.q) {
    const terms = fold(q.q).split(/\s+/).filter(Boolean);
    if (!terms.every(t => p.haystack.includes(t))) return false;
  }
  return true;
}

const score = p => (p.inStock ? 1000 : 0) + (p.featured ? 300 : 0) + (p.badge ? 40 : 0) + Math.min(p.images.length, 8) * 5 + (p.oldPrice ? 60 : 0) - p.order * 0.01;

export const SORTS = {
  recommended: (a, b) => score(b) - score(a),
  priceAsc: (a, b) => a.onRequest - b.onRequest || a.price - b.price || a.order - b.order,
  priceDesc: (a, b) => a.onRequest - b.onRequest || b.price - a.price || a.order - b.order,
  newest: (a, b) => (b.addedAt - a.addedAt) || (Number(isUuid(b.id)) - Number(isUuid(a.id))) || a.order - b.order
};
// CMS-created entries get UUID references; the original 2026 catalogue used slugs.
function isUuid(id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id); }

export function query(products, input = {}) {
  const q = { ...DEFAULT_QUERY, ...input, min: { ...(input.min || {}) }, max: { ...(input.max || {}) }, brands: [...(input.brands || [])] };
  const items = products.filter(p => matches(p, q)).sort(SORTS[q.sort] || SORTS.recommended);
  const pages = Math.max(1, Math.ceil(items.length / q.pageSize));
  const page = Math.min(Math.max(1, q.page), pages);
  return { total: items.length, page, pages, items: items.slice(0, page * q.pageSize), all: items };
}

// Facet counts are computed with the facet's own filter removed, so options
// stay selectable (standard faceted-search behaviour).
export function facets(products, input = {}) {
  const q = { ...DEFAULT_QUERY, ...input, min: { ...(input.min || {}) }, max: { ...(input.max || {}) }, brands: [...(input.brands || [])] };
  const count = (skip, key) => {
    const out = {};
    for (const p of products) if (matches(p, q, skip)) { const v = key(p); out[v] = (out[v] || 0) + 1; }
    return out;
  };
  // Spec ranges, prices and conditions describe the current department only.
  const pool = products.filter(p => q.kind === 'all' || p.kind === q.kind);
  const bounds = {};
  for (const k of RANGE_KEYS) {
    const vals = pool.map(p => p.n[k]).filter(v => v != null);
    if (vals.length >= 2 && Math.min(...vals) !== Math.max(...vals)) bounds[k] = { min: Math.min(...vals), max: Math.max(...vals) };
  }
  const prices = pool.map(p => p.price).filter(Boolean);
  return {
    categories: count('category', p => p.category),
    brands: count('brands', p => p.brand),
    conditions: count('condition', p => p.condition || 'new'),
    hasConditions: pool.some(p => p.condition && p.condition !== 'new'),
    price: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 },
    bounds
  };
}

// Autocomplete: models first (prefix beats substring), then brands.
export function suggest(products, input, limit = 6) {
  const term = fold(String(input || '').trim());
  if (!term) return [];
  const rank = p => { const n = fold(p.name); return n.startsWith(term) ? 0 : fold(p.brand).startsWith(term) ? 1 : n.includes(term) ? 2 : 3; };
  const models = products.filter(p => p.haystack.includes(term)).sort((a, b) => rank(a) - rank(b) || score(b) - score(a)).slice(0, limit).map(p => ({ type: 'model', id: p.id, label: p.name, brand: p.brand, price: p.price, image: p.images[0], inStock: p.inStock }));
  const brands = [...new Set(products.map(p => p.brand))].filter(b => b && fold(b).includes(term)).slice(0, 3).map(b => ({ type: 'brand', label: b }));
  return [...models, ...brands];
}

// Similar models for comparison/related: same category first, closest price.
export function similar(products, product, limit = 3) {
  return products.filter(p => p.id !== product.id && p.kind === product.kind)
    .sort((a, b) => (Number(b.category === product.category) - Number(a.category === product.category)) || (Number(b.inStock) - Number(a.inStock)) || Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
    .slice(0, limit);
}

export { text, fold };
