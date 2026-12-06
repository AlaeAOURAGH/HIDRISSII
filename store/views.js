// View layer: pure functions from state to HTML strings. Shared by the
// browser (app.js) and the build (prerendered home page for first paint/SEO).
import { STRINGS } from './i18n.js';
import { COLLECTIONS, RANGE_KEYS, facets, query, similar, text } from './catalog.js';
import { MAX_QTY, validate } from './cart.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = lang => STRINGS[lang] || STRINGS.fr;
// U+202F groups digits and stays one number inside Arabic (RTL) text.
const NNBSP = String.fromCharCode(0x202f), NBSP = String.fromCharCode(0xa0);
export const money = (n, lang) => Number(n || 0).toLocaleString('fr-FR').replace(/[\s,]/g, NNBSP) + NBSP + t(lang).currency;
const tx = (v, lang) => esc(text(v, lang));

const I = {
  arrow: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  close: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  search: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  bag: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
  zoom: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  left: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  filter: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  home: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg>',
  grid: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5"/></svg>',
  bolt: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 14h6l-1 7 8-11h-6z"/></svg>',
  wa: '<svg class="i i-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2A9.7 9.7 0 0 0 3.7 17l-1.4 4.8 5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.9 2c0 1.2.9 2.4 1 2.5.1.2 1.7 2.7 4.2 3.8 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.2Z"/></svg>'
};
export const icon = I;

// Responsive product image: 480w preview + 960w display variants from the build.
export function pic(img, alt, { sizes = '(min-width: 1100px) 30vw, (min-width: 700px) 45vw, 50vw', eager = false, cls = '' } = {}) {
  if (!img) return `<div class="ph ${cls}" aria-hidden="true">${I.bolt}</div>`;
  const set = img.small !== img.display ? ` srcset="${esc(img.small)} 480w, ${esc(img.display)} 960w" sizes="${sizes}"` : '';
  return `<img class="${cls}" src="${esc(img.small)}"${set} width="${img.w}" height="${img.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high" loading="eager"' : 'loading="lazy"'} decoding="async">`;
}

const specLine = (p, lang) => [p.power, specText(p, 'speed', lang), specText(p, 'range', lang)].filter(Boolean).map(esc).join('<i>/</i>');
function specText(p, key, lang) {
  if (lang === 'ar' && p[key + 'I18n'] && p[key + 'I18n'].ar && p[key + 'I18n'].fr === p[key]) return p[key + 'I18n'].ar;
  return p[key];
}
const href = (params) => '/' + (Object.keys(params).length ? '?' + new URLSearchParams(params) : '');
export const productHref = p => href({ modele: p.id });
export const shopHref = (extra = {}) => href({ vue: 'boutique', ...extra });

function priceBlock(p, lang, cls = '') {
  return `<span class="price ${cls}">${p.oldPrice ? `<s>${money(p.oldPrice, lang)}</s>` : ''}<b>${money(p.price, lang)}</b></span>`;
}

export function card(p, lang, { eager = false, sizes } = {}) {
  const L = t(lang);
  return `<article class="card${p.inStock ? '' : ' is-out'}">
  <a class="card-link" href="${productHref(p)}" data-nav aria-label="${esc(p.name)} — ${esc(money(p.price, lang))}">
    <div class="plate">${pic(p.images[0], p.name, { eager, sizes })}
      ${p.badge ? `<span class="tag">${tx(p.badge, lang)}</span>` : ''}
      ${p.inStock ? '' : `<span class="tag tag-out">${esc(L.product.outOfStock)}</span>`}
    </div>
    <div class="card-body">
      <span class="eyebrow">${esc(p.brand)}</span>
      <h3 class="card-name">${esc(p.name)}</h3>
      <p class="spec-line">${specLine(p, lang)}</p>
      ${priceBlock(p, lang)}
    </div>
  </a>
  ${p.inStock ? `<button class="quick-add" type="button" data-add="${esc(p.id)}" aria-label="${esc(L.product.add)} — ${esc(p.name)}">${I.plus}</button>` : ''}
</article>`;
}

// ---------- Home ----------
export function home(s) {
  const L = t(s.lang), lang = s.lang, P = s.products;
  const inStock = P.filter(p => p.inStock);
  const minPrice = inStock.length ? Math.min(...inStock.map(p => p.price)) : 0;
  const ranked = query(P, { sort: 'recommended', pageSize: 999 }).all;
  const featured = (P.some(p => p.featured) ? ranked.filter(p => p.featured) : ranked.filter(p => p.inStock)).slice(0, 7);
  const [lead, ...rail] = featured;
  const cols = Object.keys(COLLECTIONS).map(k => ({ k, items: P.filter(COLLECTIONS[k]) })).filter(c => c.items.length);
  return `
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-media">
    <img src="/assets/hero-studio-v3.webp" width="1536" height="1024" alt="" fetchpriority="high" decoding="async">
  </div>
  <div class="hero-inner wrap">
    <p class="kicker reveal"><span class="dot"></span>${esc(L.hero.kicker)}</p>
    <h1 id="hero-title" class="hero-title">${L.hero.title.map((w, i) => `<span class="hl" style="--d:${i * 90}ms"><span>${esc(w)}</span></span>`).join(' ')}</h1>
    <p class="hero-lead reveal">${esc(L.hero.lead)}</p>
    <div class="hero-cta reveal">
      <a class="btn btn-volt" href="${shopHref()}" data-nav>${esc(L.hero.shop)} ${I.arrow}</a>
      <a class="btn btn-line-light" href="#models" data-scroll>${esc(L.hero.explore)}</a>
    </div>
  </div>
  <div class="hero-meta wrap">
    <span class="mono"><b>${String(inStock.length).padStart(2, '0')}</b> ${esc(L.hero.inStock(inStock.length).replace(/^\d+\s*/, ''))}</span>
    ${minPrice ? `<span class="mono">${esc(L.hero.from(money(minPrice, lang)))}</span>` : ''}
    <span class="mono hide-s">${esc(L.trust[0][0])} · ${esc(L.trust[1][0])}</span>
  </div>
</section>

<section class="trust" aria-label="${esc(L.why.kicker)}">
  <ol class="wrap trust-grid">${L.trust.map(([a, b], i) => `<li><span class="mono idx">0${i + 1}</span><strong>${esc(a)}</strong><span>${esc(b)}</span></li>`).join('')}</ol>
</section>

${lead ? `<section class="featured" id="models" aria-labelledby="featured-title">
  <header class="wrap section-head">
    <div><p class="kicker">${esc(L.featured.kicker)}</p><h2 id="featured-title" class="h2">${esc(L.featured.title)}</h2></div>
    <a class="link-arrow" href="${shopHref()}" data-nav>${esc(L.featured.all)} ${I.arrow}</a>
  </header>
  <article class="wrap spotlight">
    <a class="spot-media" href="${productHref(lead)}" data-nav aria-label="${esc(lead.name)}">${pic(lead.images[0], lead.name, { sizes: '(min-width: 900px) 55vw, 100vw' })}</a>
    <div class="spot-info">
      <span class="eyebrow">${esc(lead.brand)}${lead.badge ? ' · ' + tx(lead.badge, lang) : ''}</span>
      <h3 class="spot-name">${esc(lead.name)}</h3>
      ${lead.shortDesc ? `<p class="muted">${tx(lead.shortDesc, lang)}</p>` : ''}
      <dl class="bigspecs">${bigSpecs(lead, lang, 3)}</dl>
      <div class="spot-buy">${priceBlock(lead, lang, 'price-l')}
        <a class="btn btn-ink" href="${productHref(lead)}" data-nav>${esc(L.featured.discover)} ${I.arrow}</a>
      </div>
    </div>
  </article>
  ${rail.length ? `<div class="rail-wrap"><div class="rail wrap" tabindex="0" aria-label="${esc(L.featured.title)}">${rail.map(p => card(p, lang, { sizes: '(min-width: 900px) 24vw, 70vw' })).join('')}</div></div>` : ''}
</section>` : ''}

${cols.length ? `<section class="collections" aria-labelledby="col-title">
  <header class="wrap section-head"><div><p class="kicker">${esc(L.collections.kicker)}</p><h2 id="col-title" class="h2">${esc(L.collections.title)}</h2></div></header>
  <ul class="wrap col-list">${cols.map((c, i) => {
    const [name, desc] = L.collections[c.k]; const img = (c.items.find(p => p.inStock) || c.items[0]).images[0];
    return `<li><a class="col-row" href="${shopHref({ selection: c.k })}" data-nav>
      <span class="mono idx">${String(i + 1).padStart(2, '0')}</span>
      <span class="col-name">${esc(name)}</span>
      <span class="col-desc">${esc(desc)}</span>
      <span class="mono col-count">${esc(L.collections.count(c.items.length))}</span>
      <span class="col-thumb" aria-hidden="true">${pic(img, '', { sizes: '240px' })}</span>
      <span class="col-go">${I.arrow}</span></a></li>`;
  }).join('')}</ul>
</section>` : ''}

<section class="why" id="showroom" aria-labelledby="why-title">
  <div class="wrap why-grid">
    <figure class="why-media"><img src="/assets/showroom-real-masked-800.webp" srcset="/assets/showroom-real-masked-800.webp 800w, /assets/showroom-real-masked-1600.webp 1600w" sizes="(min-width: 900px) 40vw, 100vw" width="1600" height="2133" alt="Showroom HIDRISSI" loading="lazy" decoding="async"><figcaption class="mono">${esc(L.footer.place)}</figcaption></figure>
    <div>
      <p class="kicker">${esc(L.why.kicker)}</p>
      <h2 id="why-title" class="h2">${esc(L.why.title)}</h2>
      <ol class="why-list">${L.why.items.map(([a, b], i) => `<li class="reveal"><span class="mono idx">0${i + 1}</span><div><strong>${esc(a)}</strong><p>${esc(b)}</p></div></li>`).join('')}</ol>
    </div>
  </div>
</section>

<section class="closing" aria-labelledby="close-title">
  <div class="wrap closing-inner">
    <h2 id="close-title" class="closing-title">${esc(L.closing.title)}</h2>
    <p class="mono">${esc(L.closing.lead)}</p>
    <div class="hero-cta">
      <a class="btn btn-volt" href="${shopHref()}" data-nav>${esc(L.closing.cta)} ${I.arrow}</a>
      <a class="btn btn-line-light" href="${esc(s.waLink(L.waIntro))}" target="_blank" rel="noopener">${I.wa} ${esc(L.closing.wa)}</a>
    </div>
  </div>
</section>`;
}

function bigSpecs(p, lang, max = 4) {
  const L = t(lang);
  const rows = [['power', p.n.power, L.units.power], ['speed', p.n.speed, L.units.speed], ['range', p.n.range, L.units.range], ['battery', p.n.battery, L.units.battery]]
    .filter(r => r[1]).slice(0, max);
  return rows.map(([k, v, u]) => `<div><dt>${esc(L.spec[k])}</dt><dd><b>${esc(v)}</b><small>${esc(u)}</small></dd></div>`).join('');
}

// ---------- Catalog ----------
export function catalog(s) {
  const L = t(s.lang), lang = s.lang, q = s.query;
  const res = query(s.products, q), f = facets(s.products, q);
  const brands = Object.keys(f.brands).sort((a, b) => a.localeCompare(b));
  const allBrands = [...new Set(s.products.map(p => p.brand))].filter(Boolean).sort((a, b) => a.localeCompare(b));
  const cats = ['all', ...['perf', 'city', 'compact'].filter(c => s.products.some(p => p.category === c))];
  const chips = activeChips(s);
  const shown = res.items.length;
  return `
<section class="shop wrap" aria-labelledby="shop-title">
  <header class="shop-head">
    <div><h1 id="shop-title" class="h1">${esc(L.catalog.title)}</h1><p class="mono muted">${esc(L.catalog.lead)}</p></div>
    <nav class="seg" aria-label="${esc(L.catalog.category)}">${cats.map(c => {
      const n = c === 'all' ? Object.values(f.categories).reduce((a, b) => a + b, 0) : (f.categories[c] || 0);
      return `<button type="button" class="seg-btn${q.category === c ? ' on' : ''}" data-cat="${c}" aria-pressed="${q.category === c}">${esc(L.cats[c])}<sup>${n}</sup></button>`;
    }).join('')}</nav>
  </header>
  <div class="toolbar" role="region" aria-label="${esc(L.catalog.filters)}">
    <label class="tool-search">${I.search}<span class="sr">${esc(L.nav.search)}</span><input type="search" name="q" value="${esc(q.q)}" placeholder="${esc(L.search.placeholder)}" autocomplete="off" data-shop-search></label>
    <button type="button" class="btn btn-line tool-filter" data-open-filters>${I.filter} ${esc(L.catalog.filters)}${chips.length ? `<span class="count">${chips.length}</span>` : ''}</button>
    <label class="tool-sort"><span class="sr">${esc(L.catalog.sort)}</span><select data-sort>${Object.entries(L.catalog.sorts).map(([k, v]) => `<option value="${k}"${q.sort === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
    <p class="mono tool-count" aria-live="polite">${esc(L.catalog.results(res.total))}</p>
  </div>
  ${chips.length ? `<div class="chips">${chips.map(c => `<button type="button" class="chip" data-unset="${esc(c.key)}">${esc(c.label)} ${I.close}</button>`).join('')}<button type="button" class="chip chip-clear" data-reset>${esc(L.catalog.reset)}</button></div>` : ''}
  <div class="shop-body">
    <aside class="filters" id="filters" aria-label="${esc(L.catalog.filters)}">
      <div class="filters-head"><strong>${esc(L.catalog.filters)}</strong><button type="button" class="icon-btn" data-close-filters aria-label="${esc(L.nav.close)}">${I.close}</button></div>
      <div class="filters-scroll">
        <fieldset class="fgroup"><legend>${esc(L.catalog.availability)}</legend>
          <label class="switch"><input type="checkbox" data-stock${q.inStockOnly ? ' checked' : ''}><span></span>${esc(L.catalog.inStockOnly)}</label></fieldset>
        <fieldset class="fgroup"><legend>${esc(L.catalog.brand)}</legend>
          <div class="checks">${allBrands.map(b => `<label class="check${f.brands[b] ? '' : ' dim'}"><input type="checkbox" data-brand="${esc(b)}"${q.brands.includes(b) ? ' checked' : ''}><span>${esc(b)}</span><i class="mono">${f.brands[b] || 0}</i></label>`).join('')}</div></fieldset>
        <fieldset class="fgroup"><legend>${esc(L.catalog.price)}</legend>
          <div class="minmax"><label><span>${esc(L.catalog.min)}</span><input type="number" inputmode="numeric" min="0" step="100" data-price="min" value="${q.priceMin ?? ''}" placeholder="${f.price.min}"></label><label><span>${esc(L.catalog.max)}</span><input type="number" inputmode="numeric" min="0" step="100" data-price="max" value="${q.priceMax ?? ''}" placeholder="${f.price.max}"></label></div></fieldset>
        ${RANGE_KEYS.filter(k => f.bounds[k]).map(k => `<fieldset class="fgroup"><legend>${esc(L.spec[k])} <span class="mono muted">(${esc(L.units[k])})</span></legend>
          <div class="minmax"><label><span>${esc(L.catalog.min)}</span><input type="number" inputmode="numeric" min="0" data-spec="${k}" data-bound="min" value="${q.min[k] ?? ''}" placeholder="${f.bounds[k].min}"></label><label><span>${esc(L.catalog.max)}</span><input type="number" inputmode="numeric" min="0" data-spec="${k}" data-bound="max" value="${q.max[k] ?? ''}" placeholder="${f.bounds[k].max}"></label></div></fieldset>`).join('')}
        ${f.hasConditions ? `<fieldset class="fgroup"><legend>${esc(L.catalog.condition)}</legend><div class="checks">${['all', 'new', 'used', 'refurbished'].map(c => `<label class="check"><input type="radio" name="condition" data-condition="${c}"${q.condition === c ? ' checked' : ''}><span>${esc(c === 'all' ? L.catalog.all : L.catalog.conditions[c])}</span></label>`).join('')}</div></fieldset>` : ''}
      </div>
      <div class="filters-foot"><button type="button" class="btn btn-line" data-reset>${esc(L.catalog.reset)}</button><button type="button" class="btn btn-ink" data-close-filters>${esc(L.catalog.apply(res.total))}</button></div>
    </aside>
    <div class="results">
      ${res.total ? `<div class="grid">${res.items.map((p, i) => card(p, lang, { eager: i < 2 && q.page === 1 })).join('')}</div>
      <div class="more">
        <p class="mono">${esc(L.catalog.shown(shown, res.total))}</p>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${res.total}" aria-valuenow="${shown}"><span style="width:${Math.round(shown / res.total * 100)}%"></span></div>
        ${res.page < res.pages ? `<button type="button" class="btn btn-line" data-more>${esc(L.catalog.loadMore)}</button>` : ''}
      </div>` : `<div class="empty"><span class="empty-mark">${I.search}</span><h2 class="h3">${esc(L.catalog.empty)}</h2><p class="muted">${esc(L.catalog.emptyHint)}</p><button type="button" class="btn btn-ink" data-reset>${esc(L.catalog.reset)}</button></div>`}
    </div>
  </div>
</section>`;
}

export function activeChips(s) {
  const L = t(s.lang), q = s.query, out = [];
  if (q.collection !== 'all' && L.collections[q.collection]) out.push({ key: 'collection', label: L.collections[q.collection][0] });
  if (q.q) out.push({ key: 'q', label: '« ' + q.q + ' »' });
  q.brands.forEach(b => out.push({ key: 'brand:' + b, label: b }));
  if (q.priceMin != null) out.push({ key: 'priceMin', label: '≥ ' + money(q.priceMin, s.lang) });
  if (q.priceMax != null) out.push({ key: 'priceMax', label: '≤ ' + money(q.priceMax, s.lang) });
  for (const k of RANGE_KEYS) {
    if (q.min[k] != null) out.push({ key: 'min:' + k, label: L.spec[k] + ' ≥ ' + q.min[k] + ' ' + L.units[k] });
    if (q.max[k] != null) out.push({ key: 'max:' + k, label: L.spec[k] + ' ≤ ' + q.max[k] + ' ' + L.units[k] });
  }
  if (q.inStockOnly) out.push({ key: 'stock', label: L.catalog.inStockOnly });
  if (q.condition !== 'all') out.push({ key: 'condition', label: L.catalog.conditions[q.condition] || q.condition });
  return out;
}

// ---------- Product ----------
export function product(s, p) {
  const L = t(s.lang), lang = s.lang;
  if (!p) return `<section class="wrap empty page-pad"><h1 class="h2">${esc(L.product.notFound)}</h1><a class="btn btn-ink" href="${shopHref()}" data-nav>${esc(L.product.back)}</a></section>`;
  const img = s.image % Math.max(1, p.images.length);
  const near = similar(s.products, p, 3);
  const features = p.features && text(p.features, lang) ? (p.features[lang] && p.features[lang].length ? p.features[lang] : p.features.fr) : [];
  const specRows = fullSpecs(p, lang);
  const desc = text(p.desc, lang);
  return `
<nav class="wrap crumbs mono" aria-label="Fil d’Ariane"><a href="/" data-nav>${esc(L.nav.home)}</a><i>/</i><a href="${shopHref()}" data-nav>${esc(L.nav.shop)}</a><i>/</i><span aria-current="page">${esc(p.name)}</span></nav>
<section class="wrap pdp" aria-labelledby="pdp-name">
  <div class="gallery">
    <div class="stage" data-stage>
      ${p.images.length ? p.images.map((im, i) => `<figure class="slide${i === img ? ' on' : ''}" ${i === img ? '' : 'aria-hidden="true"'}>${pic(im, p.name + ' — ' + (i + 1), { sizes: '(min-width: 1000px) 58vw, 100vw', eager: i === img })}</figure>`).join('') : pic(null)}
      ${p.images.length > 1 ? `<button class="nav-btn prev" type="button" data-img="-1" aria-label="${esc(L.product.prev)}">${I.left}</button><button class="nav-btn next" type="button" data-img="1" aria-label="${esc(L.product.next)}">${I.right}</button>` : ''}
      <button class="icon-btn zoom-btn" type="button" data-zoom aria-label="${esc(L.product.zoom)}">${I.zoom}</button>
      <span class="mono counter" aria-live="polite">${esc(L.product.photo(img + 1, Math.max(1, p.images.length)))}</span>
    </div>
    ${p.images.length > 1 ? `<div class="thumbs" role="list">${p.images.map((im, i) => `<button type="button" role="listitem" class="thumb${i === img ? ' on' : ''}" data-goto="${i}" aria-label="${esc(L.product.photo(i + 1, p.images.length))}"${i === img ? ' aria-current="true"' : ''}><img src="${esc(im.thumb)}" alt="" width="80" height="100" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}
  </div>
  <div class="buy">
    <div class="buy-sticky">
      <span class="eyebrow">${esc(p.brand)} · ${esc(L.cats[p.category] || p.category)}</span>
      <h1 id="pdp-name" class="pdp-name">${esc(p.name)}</h1>
      ${p.badge ? `<span class="tag tag-inline">${tx(p.badge, lang)}</span>` : ''}
      ${p.shortDesc && text(p.shortDesc, lang) ? `<p class="lead">${tx(p.shortDesc, lang)}</p>` : ''}
      <div class="pdp-price">${priceBlock(p, lang, 'price-xl')}${p.oldPrice ? `<span class="save mono">${esc(L.product.save(money(p.oldPrice - p.price, lang)))}</span>` : ''}</div>
      <p class="stock ${p.inStock ? 'ok' : 'no'}"><span class="dot"></span>${esc(p.inStock ? L.product.inStock : L.product.outOfStock)}</p>
      ${p.colors.length ? `<fieldset class="colors"><legend class="mono">${esc(L.product.color)}</legend>${p.colors.map((c, i) => `<label class="color"><input type="radio" name="color" value="${esc(c)}"${(s.color || p.colors[0]) === c ? ' checked' : ''} data-color><span>${esc(c)}</span></label>`).join('')}</fieldset>` : ''}
      ${p.inStock ? `<div class="buy-row">
        <div class="stepper" role="group" aria-label="${esc(L.cart.qty)}"><button type="button" data-pqty="-1" aria-label="−">${I.minus}</button><output aria-live="polite">${s.qty}</output><button type="button" data-pqty="1" aria-label="+">${I.plus}</button></div>
        <button type="button" class="btn btn-volt grow" data-add-current>${I.bag} ${esc(L.product.add)}</button>
      </div>
      <button type="button" class="btn btn-ink wide" data-buy-now>${esc(L.product.buy)} ${I.arrow}</button>` : `<p class="muted">${esc(L.product.outHint)}</p>`}
      <a class="btn btn-ghost wide" href="${esc(s.waLink((lang === 'ar' ? 'مرحباً، لدي سؤال حول ' : 'Bonjour, j’ai une question sur le modèle ') + p.name))}" target="_blank" rel="noopener">${I.wa} ${esc(L.product.ask)}</a>
      <ul class="assure">${L.product.deliveryItems.map(([a, b]) => `<li>${I.check}<div><strong>${esc(a)}</strong><span>${esc(b)}</span></div></li>`).join('')}</ul>
    </div>
  </div>
</section>

${bigSpecs(p, lang) ? `<section class="spec-band" aria-label="${esc(L.product.specs)}"><dl class="wrap bigspecs bigspecs-xl">${bigSpecs(p, lang)}</dl></section>` : ''}

<section class="wrap pdp-details">
  ${features.length ? `<div class="detail-block"><h2 class="h3">${esc(L.product.highlights)}</h2><ul class="feature-list">${features.map(f => `<li>${I.bolt}<span>${esc(f)}</span></li>`).join('')}</ul></div>` : ''}
  <div class="detail-block"><h2 class="h3">${esc(L.product.specs)}</h2><table class="spec-table"><tbody>${specRows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>
  ${desc ? `<div class="detail-block"><h2 class="h3">${esc(L.product.about)}</h2><p class="prose">${esc(desc)}</p></div>` : ''}
</section>

${near.length ? `<section class="compare wrap" aria-labelledby="cmp-title">
  <h2 id="cmp-title" class="h2">${esc(L.product.compareTitle)}</h2>
  <div class="table-scroll" tabindex="0"><table class="cmp">
    <thead><tr><th scope="col"><span class="sr">${esc(L.spec.price)}</span></th>${[p, ...near].map((m, i) => `<th scope="col" class="${i ? '' : 'me'}"><a href="${productHref(m)}" data-nav>${pic(m.images[0], '', { sizes: '160px' })}<span>${esc(m.name)}</span></a></th>`).join('')}</tr></thead>
    <tbody>${[['price', m => money(m.price, lang)], ['power', m => m.power || '—'], ['speed', m => specText(m, 'speed', lang) || '—'], ['range', m => specText(m, 'range', lang) || '—'], ['battery', m => m.battery || '—']]
      .filter(([k]) => k === 'price' || [p, ...near].some(m => m[k])).map(([k, fn]) => `<tr><th scope="row">${esc(L.spec[k])}</th>${[p, ...near].map((m, i) => `<td class="${i ? '' : 'me'}">${esc(fn(m))}</td>`).join('')}</tr>`).join('')}
      <tr><th scope="row"><span class="sr">${esc(L.product.outOfStock)}</span></th>${[p, ...near].map((m, i) => `<td class="${i ? '' : 'me'}">${m.inStock ? `<span class="stock ok"><span class="dot"></span>${esc(L.product.inStock.split('·')[0])}</span>` : `<span class="stock no"><span class="dot"></span>${esc(L.product.outOfStock)}</span>`}</td>`).join('')}</tr>
    </tbody></table></div>
</section>
<section class="related" aria-labelledby="rel-title"><header class="wrap section-head"><h2 id="rel-title" class="h2">${esc(L.product.related)}</h2><a class="link-arrow" href="${shopHref({ cat: p.category })}" data-nav>${esc(L.featured.all)} ${I.arrow}</a></header>
  <div class="rail-wrap"><div class="rail wrap">${similar(s.products, p, 8).map(m => card(m, lang, { sizes: '(min-width: 900px) 24vw, 70vw' })).join('')}</div></div></section>` : ''}

${p.inStock ? `<div class="buybar" role="region" aria-label="${esc(L.product.add)}"><div>${priceBlock(p, lang)}<span class="mono">${esc(p.name)}</span></div><button type="button" class="btn btn-volt" data-add-current>${I.bag} ${esc(L.product.add)}</button></div>` : ''}`;
}

function fullSpecs(p, lang) {
  const L = t(lang), rows = [];
  const seen = new Set();
  const push = (k, v) => { if (v && !seen.has(k)) { seen.add(k); rows.push([k, v]); } };
  push(L.spec.brand, p.brand);
  push(L.spec.category, L.cats[p.category] || p.category);
  push(L.spec.power, p.power);
  push(L.spec.speed, specText(p, 'speed', lang));
  push(L.spec.range, specText(p, 'range', lang));
  push(L.spec.battery, p.battery);
  push(L.spec.weight, p.weight);
  push(L.spec.chargeTime, p.chargeTime);
  for (const sp of p.specs) {
    const label = text(sp.label, lang);
    if (/moteur|puissance|vitesse|autonomie|batter/i.test(text(sp.label, 'fr'))) continue;
    push(label, text(sp.value, lang));
  }
  return rows;
}

// ---------- Cart drawer ----------
export function cartDrawer(s) {
  const L = t(s.lang), lang = s.lang;
  const c = validate(s.cart, s.byId);
  return `
<div class="drawer-head"><h2 class="h3" id="cart-title">${esc(L.cart.title)} <span class="mono muted">${c.count || ''}</span></h2><button type="button" class="icon-btn" data-close-cart aria-label="${esc(L.nav.close)}">${I.close}</button></div>
<div class="drawer-body">
  ${c.unavailable.map(l => `<p class="notice">${esc(l.product.name)} — ${esc(L.cart.unavailable)} <button type="button" class="link" data-remove="${esc(l.id + '|' + (l.color || ''))}">${esc(L.cart.remove)}</button></p>`).join('')}
  ${c.valid.length ? `<ul class="lines">${c.valid.map(l => `<li class="line">
    <a href="${productHref(l.product)}" data-nav class="line-img">${pic(l.product.images[0], '', { sizes: '96px' })}</a>
    <div class="line-info"><a href="${productHref(l.product)}" data-nav class="line-name">${esc(l.product.name)}</a><span class="mono muted">${esc(l.product.brand)}${l.color ? ' · ' + esc(l.color) : ''}</span>
      <div class="line-row"><div class="stepper sm" role="group" aria-label="${esc(L.cart.qty)}"><button type="button" data-qty="${esc(l.key)}" data-delta="-1" aria-label="−"${l.qty <= 1 ? ' disabled' : ''}>${I.minus}</button><output>${l.qty}</output><button type="button" data-qty="${esc(l.key)}" data-delta="1" aria-label="+"${l.qty >= MAX_QTY ? ' disabled' : ''}>${I.plus}</button></div><b class="mono">${money(l.lineTotal, lang)}</b></div>
      <button type="button" class="link" data-remove="${esc(l.key)}">${esc(L.cart.remove)}</button></div></li>`).join('')}</ul>`
    : `<div class="empty small"><span class="empty-mark">${I.bag}</span><p>${esc(L.cart.empty)}</p><a class="btn btn-ink" href="${shopHref()}" data-nav>${esc(L.cart.emptyCta)}</a></div>`}
</div>
${c.valid.length ? `<div class="drawer-foot">
  <dl class="sums"><div><dt>${esc(L.cart.subtotal)}</dt><dd>${money(c.total, lang)}</dd></div><div><dt>${esc(L.cart.delivery)}</dt><dd>${esc(L.cart.free)}</dd></div><div class="tot"><dt>${esc(L.cart.total)}</dt><dd>${money(c.total, lang)}</dd></div></dl>
  <a class="btn btn-volt wide" href="/?vue=commande" data-nav>${esc(L.cart.checkout)} ${I.arrow}</a>
  <p class="mono muted center">${esc(L.cart.cod)}</p>
</div>` : ''}`;
}

// ---------- Checkout ----------
export function checkout(s) {
  const L = t(s.lang), lang = s.lang, C = L.checkout, f = s.form, e = s.errors || {};
  const c = validate(s.cart, s.byId);
  if (!c.valid.length) return `<section class="wrap empty page-pad"><span class="empty-mark">${I.bag}</span><h1 class="h2">${esc(L.cart.empty)}</h1><a class="btn btn-ink" href="${shopHref()}" data-nav>${esc(L.cart.emptyCta)}</a></section>`;
  const field = (name, label, input) => `<label class="field${e[name] ? ' bad' : ''}"><span>${esc(label)}</span>${input}${e[name] ? `<em id="err-${name}" class="err">${esc(e[name])}</em>` : ''}</label>`;
  const aria = n => e[n] ? ` aria-invalid="true" aria-describedby="err-${n}"` : '';
  return `
<section class="wrap checkout page-pad" aria-labelledby="co-title">
  <a class="back mono" href="${shopHref()}" data-nav>${I.back} ${esc(L.cart.continue)}</a>
  <h1 id="co-title" class="h1">${esc(C.title)}</h1>
  <div class="co-grid">
    <form class="co-form" novalidate data-checkout>
      <fieldset><legend><span class="mono idx">01</span>${esc(C.step1)}</legend>
        <div class="row2">${field('name', C.name, `<input name="name" autocomplete="name" maxlength="120" value="${esc(f.name)}" placeholder="${esc(C.phName)}" required${aria('name')}>`)}
        ${field('phone', C.phone, `<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(f.phone)}" placeholder="${esc(C.phPhone)}" dir="ltr" required${aria('phone')}>`)}</div>
      </fieldset>
      <fieldset><legend><span class="mono idx">02</span>${esc(C.step2)}</legend>
        ${field('city', C.city, `<select name="city" autocomplete="address-level2" required${aria('city')}><option value="">—</option>${L.cities.map(x => `<option${f.city === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`)}
        ${field('address', C.address, `<input name="address" autocomplete="street-address" maxlength="300" value="${esc(f.address)}" placeholder="${esc(C.phAddress)}" required${aria('address')}>`)}
        ${field('note', C.note, `<textarea name="note" rows="2" maxlength="500" placeholder="${esc(C.phNote)}">${esc(f.note)}</textarea>`)}
        <input class="hp" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true" value="">
      </fieldset>
      <fieldset><legend><span class="mono idx">03</span>${esc(C.step3)}</legend>
        <div class="pay-card"><span class="pay-radio" aria-hidden="true"></span><div><strong>${esc(C.payTitle)}</strong><p>${esc(C.payText)}</p></div></div>
      </fieldset>
      ${s.orderError ? `<p class="alert" role="alert">${esc(s.orderError)}</p>` : ''}
      <button class="btn btn-volt wide xl" type="submit"${s.submitting ? ' disabled aria-busy="true"' : ''}>${esc(s.submitting ? C.sending : C.submit)} ${s.submitting ? '<span class="spin"></span>' : I.arrow}</button>
      <p class="mono muted small">${esc(C.legal)}</p>
    </form>
    <aside class="co-summary" aria-label="${esc(C.summary)}">
      <div class="summary-head"><h2 class="h3">${esc(C.summary)}</h2><button type="button" class="link" data-open-cart>${esc(C.edit)}</button></div>
      ${c.unavailable.length ? `<p class="notice">${esc(C.errStock)}</p>` : ''}
      <ul class="lines compact">${c.valid.map(l => `<li class="line"><span class="line-img">${pic(l.product.images[0], '', { sizes: '72px' })}<i class="mono qty-badge">${l.qty}</i></span><div class="line-info"><span class="line-name">${esc(l.product.name)}</span><span class="mono muted">${l.color ? esc(l.color) + ' · ' : ''}${l.qty} × ${money(l.product.price, lang)}</span></div><b class="mono">${money(l.lineTotal, lang)}</b></li>`).join('')}</ul>
      <dl class="sums"><div><dt>${esc(L.cart.subtotal)}</dt><dd>${money(c.total, lang)}</dd></div><div><dt>${esc(L.cart.delivery)}</dt><dd>${esc(L.cart.free)}</dd></div><div class="tot"><dt>${esc(L.cart.total)}</dt><dd>${money(c.total, lang)}</dd></div></dl>
    </aside>
  </div>
</section>`;
}

export function confirmation(s) {
  const L = t(s.lang), D = L.done, o = s.lastOrder;
  if (!o) return `<section class="wrap empty page-pad"><a class="btn btn-ink" href="${shopHref()}" data-nav>${esc(D.back)}</a></section>`;
  return `
<section class="wrap done page-pad" aria-labelledby="done-title">
  <span class="done-mark" aria-hidden="true">${I.check}</span>
  <h1 id="done-title" class="h1" tabindex="-1">${esc(D.title)}</h1>
  <p class="lead">${esc(D.lead)}</p>
  <p class="mono ref">${esc(D.ref)} · <b>${esc(o.ref)}</b></p>
  <ol class="steps">${D.next.map(([a, b], i) => `<li><span class="mono idx">0${i + 1}</span><strong>${esc(a)}</strong><span>${esc(b)}</span></li>`).join('')}</ol>
  <div class="done-cta"><a class="btn btn-ink" href="${esc(o.waLink)}" target="_blank" rel="noopener">${I.wa} ${esc(D.wa)}</a><a class="btn btn-line" href="${shopHref()}" data-nav>${esc(D.back)}</a></div>
  <p class="mono muted small">${esc(D.waHint)}</p>
</section>`;
}

export function searchResults(s, items) {
  const L = t(s.lang);
  if (!s.searchTerm) return '';
  if (!items.length) return `<p class="muted sr-none">${esc(L.search.none)}</p>`;
  return `<ul role="listbox" id="search-list" class="suggest">${items.map((it, i) => it.type === 'model'
    ? `<li role="option" id="opt-${i}" aria-selected="${s.searchIndex === i}" class="${s.searchIndex === i ? 'on' : ''}" data-suggest="${i}"><span class="sug-img">${pic(it.image, '', { sizes: '56px' })}</span><span class="sug-name">${esc(it.label)}<small class="mono">${esc(it.brand)}</small></span><span class="mono">${money(it.price, s.lang)}</span></li>`
    : `<li role="option" id="opt-${i}" aria-selected="${s.searchIndex === i}" class="${s.searchIndex === i ? 'on' : ''}" data-suggest="${i}"><span class="sug-img brand">${I.grid}</span><span class="sug-name">${esc(it.label)}<small class="mono">${esc(L.search.brand)}</small></span></li>`).join('')}</ul>
  <p class="mono muted small">${esc(L.search.hint)}</p>`;
}

// ---------- Chrome: header, footer, mobile tab bar ----------
export function header(s) {
  const L = t(s.lang), count = validate(s.cart, s.byId).count;
  const cur = s.route.view;
  return `<div class="wrap head-row">
  <a class="brand" href="/" data-nav aria-label="HIDRISSI — ${esc(L.nav.home)}"><img src="/assets/logo-white.png" width="961" height="206" alt="HIDRISSI"></a>
  <nav class="main-nav" aria-label="Navigation">
    <a href="${shopHref()}" data-nav${cur === 'shop' ? ' aria-current="page"' : ''}>${esc(L.nav.shop)}</a>
    <a href="${shopHref({ cat: 'perf' })}" data-nav>${esc(L.cats.perf)}</a>
    <a href="${shopHref({ cat: 'city' })}" data-nav>${esc(L.cats.city)}</a>
    <a href="/#showroom" data-nav>${esc(L.nav.showroom)}</a>
  </nav>
  <div class="head-tools">
    <button type="button" class="icon-btn" data-open-search aria-label="${esc(L.nav.search)}">${I.search}<kbd class="mono hide-s">/</kbd></button>
    <button type="button" class="lang mono" data-lang lang="${s.lang === 'fr' ? 'ar' : 'fr'}">${esc(L.switchLang)}</button>
    <button type="button" class="icon-btn cart-btn" data-open-cart aria-label="${esc(L.nav.cart)}${count ? ' (' + count + ')' : ''}">${I.bag}<span class="cart-count${count ? '' : ' zero'}" data-cart-count>${count}</span></button>
  </div>
</div>`;
}

export function tabbar(s) {
  const L = t(s.lang), count = validate(s.cart, s.byId).count, v = s.route.view;
  const item = (hrefOrAttr, ic, label, on) => `<${hrefOrAttr.startsWith('/') ? `a href="${hrefOrAttr}" data-nav` : `button type="button" ${hrefOrAttr}`} class="tab${on ? ' on' : ''}"${on ? ' aria-current="page"' : ''}>${ic}<span>${esc(label)}</span></${hrefOrAttr.startsWith('/') ? 'a' : 'button'}>`;
  return item('/', I.home, L.nav.home, v === 'home') + item(shopHref(), I.grid, L.nav.shop, v === 'shop') + item('data-open-search', I.search, L.nav.search, false)
    + `<button type="button" class="tab" data-open-cart>${I.bag}<span>${esc(L.nav.cart)}</span>${count ? `<i class="tab-badge mono">${count}</i>` : ''}</button>`;
}

export function footer(s) {
  const L = t(s.lang), F = L.footer;
  const cats = ['perf', 'city', 'compact'].filter(c => s.products.some(p => p.category === c));
  return `<div class="wrap foot-grid">
  <div class="foot-brand"><img src="/assets/logo-white.png" width="961" height="206" alt="HIDRISSI" loading="lazy"><p>${esc(F.tagline)}</p><p class="mono">${esc(F.place)}</p></div>
  <nav aria-label="${esc(F.shop)}"><h2 class="mono">${esc(F.shop)}</h2><ul><li><a href="${shopHref()}" data-nav>${esc(L.featured.all)}</a></li>${cats.map(c => `<li><a href="${shopHref({ cat: c })}" data-nav>${esc(L.cats[c])}</a></li>`).join('')}</ul></nav>
  <nav aria-label="${esc(F.service)}"><h2 class="mono">${esc(F.service)}</h2><ul>${L.trust.map(([a]) => `<li>${esc(a)}</li>`).join('')}</ul></nav>
  <div><h2 class="mono">Contact</h2><ul><li><a href="${esc(s.waLink(L.waIntro))}" target="_blank" rel="noopener">${I.wa} ${esc(F.wa)}</a></li><li><a href="https://share.google/KK0zyXkLZF3piDKKC" target="_blank" rel="noopener">${esc(F.maps)} ↗</a></li></ul></div>
</div>
<div class="wrap foot-base mono"><span>${esc(F.rights)}</span><button type="button" class="lang" data-lang>${esc(L.switchLang)}</button></div>`;
}
