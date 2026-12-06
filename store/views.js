// View layer: pure functions from state to HTML strings. Shared by the
// browser (app.js) and the build (prerendered home page for first paint/SEO).
// Layout follows marketplace conventions: persistent search, category bar,
// left-hand facets, dense product cards with price/stock/delivery, and a
// three-column product page with a buy box.
import { STRINGS, ACC_CATS } from './i18n.js';
import { COLLECTIONS, RANGE_KEYS, facets, query, similar, text, fold } from './catalog.js';
import { MAX_QTY, validate } from './cart.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = lang => STRINGS[lang] || STRINGS.fr;
// U+202F groups digits and stays one number inside Arabic (RTL) text.
const NNBSP = String.fromCharCode(0x202f), NBSP = String.fromCharCode(0xa0);
export const money = (n, lang) => Number(n || 0).toLocaleString('fr-FR').replace(/[\s,]/g, NNBSP) + NBSP + t(lang).currency;
const tx = (v, lang) => esc(text(v, lang));

const svg = (d, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  back: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  bag: svg('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  zoom: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5M11 8.5v5M8.5 11h5"/>'),
  left: svg('<path d="m15 5-7 7 7 7"/>'),
  right: svg('<path d="m9 5 7 7-7 7"/>'),
  chev: svg('<path d="m9 6 6 6-6 6"/>', 'i chev'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  filter: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  home: svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  grid: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  bolt: svg('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'),
  gauge: svg('<path d="M4.5 17a8 8 0 1 1 15 0"/><path d="m12 13 3.5-4"/>'),
  battery: svg('<rect x="3" y="7.5" width="16" height="9" rx="2"/><path d="M21 11v2M6.5 10.5v3M9.5 10.5v3"/>'),
  route: svg('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>'),
  truck: svg('<path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>'),
  cash: svg('<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v.01M17.5 14.5v.01"/>'),
  shield: svg('<path d="M12 3 5 6v5.5c0 4.3 3 7.6 7 9.5 4-1.9 7-5.2 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>'),
  tool: svg('<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z"/>'),
  pin: svg('<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  store: svg('<path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12v8h13v-8"/><path d="M10 20v-4.5h4V20"/>'),
  wa: '<svg class="i i-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2A9.7 9.7 0 0 0 3.7 17l-1.4 4.8 5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.9 2c0 1.2.9 2.4 1 2.5.1.2 1.7 2.7 4.2 3.8 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.2Z"/></svg>'
};
export const icon = I;
const TRUST_ICONS = [I.truck, I.cash, I.shield, I.store];

// Responsive product image: 480w preview + 960w display variants from the build.
export function pic(img, alt, { sizes = '(min-width: 1200px) 22vw, (min-width: 700px) 30vw, 50vw', eager = false, cls = '', label = '' } = {}) {
  if (!img) return `<div class="ph ${cls}"><img class="ph-mark" src="/assets/hidrissi-mark.svg" width="56" height="56" alt="" aria-hidden="true">${label ? `<span>${esc(label)}</span>` : ''}</div>`;
  const set = img.small !== img.display ? ` srcset="${esc(img.small)} 480w, ${esc(img.display)} 960w" sizes="${sizes}"` : '';
  return `<img class="${cls}" src="${esc(img.small)}"${set} width="${img.w}" height="${img.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high" loading="eager"' : 'loading="lazy"'} decoding="async">`;
}

function specText(p, key, lang) {
  if (lang === 'ar' && p[key + 'I18n'] && p[key + 'I18n'].ar && p[key + 'I18n'].fr === p[key]) return p[key + 'I18n'].ar;
  return p[key];
}
const href = (params) => '/' + (Object.keys(params).length ? '?' + new URLSearchParams(params) : '');
export const productHref = p => href({ modele: p.id });
export const shopHref = (extra = {}) => href({ vue: 'boutique', ...extra });
export const accHref = (extra = {}) => href({ vue: 'accessoires', ...extra });
const SC_CATS = ['perf', 'city', 'compact'];
const catHref = p => p.kind === 'accessory' ? accHref({ cat: p.category }) : shopHref({ cat: p.category });
const pct = p => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

function priceBlock(p, lang, cls = '') {
  if (p.onRequest) return `<span class="price on-request ${cls}"><b>${esc(t(lang).m.onRequest)}</b></span>`;
  return `<span class="price ${cls}"><b>${money(p.price, lang)}</b>${p.oldPrice ? `<s>${money(p.oldPrice, lang)}</s>` : ''}</span>`;
}
const specChips = (p, lang) => [[I.bolt, p.power], [I.gauge, specText(p, 'speed', lang)], [I.route, specText(p, 'range', lang)]]
  .filter(([, v]) => v).map(([ic, v]) => `<li>${ic}${esc(v)}</li>`).join('');

// ---------- Product card ----------
export function card(p, lang, { eager = false, sizes } = {}) {
  const L = t(lang), M = L.m, off = pct(p);
  return `<article class="pcard${p.inStock || p.onRequest ? '' : ' is-out'}">
  <a class="pcard-media plate" href="${productHref(p)}" data-nav tabindex="-1" aria-hidden="true">${pic(p.images[0], '', { eager, sizes, label: p.images.length ? '' : M.noPhoto })}</a>
  <div class="pcard-tags">${off ? `<span class="tag tag-sale">${esc(M.off(off))}</span>` : ''}${p.badge ? `<span class="tag">${tx(p.badge, lang)}</span>` : ''}</div>
  <div class="pcard-body">
    <span class="pcard-brand">${esc(p.brand)}</span>
    <h3 class="pcard-name"><a href="${productHref(p)}" data-nav>${esc(p.name)}</a></h3>
    ${p.kind === 'accessory' ? `<p class="pcard-compat">${p.compatible ? `${I.check}${esc(M.compatible)} : ${esc(p.compatible)}` : esc(L.cats[p.category] || '')}</p>` : `<ul class="pcard-specs">${specChips(p, lang)}</ul>`}
    <div class="pcard-foot">
      ${priceBlock(p, lang)}
      <p class="pcard-ship ${p.inStock || p.onRequest ? 'ok' : 'no'}">${p.inStock || p.onRequest ? I.truck + esc(M.freeDelivery) : esc(L.product.outOfStock)}</p>
      ${p.inStock
        ? `<button class="btn btn-cta btn-sm wide" type="button" data-add="${esc(p.id)}" aria-label="${esc(L.product.add)} — ${esc(p.name)}">${I.bag}<span class="lbl-long">${esc(L.product.add)}</span><span class="lbl-short" aria-hidden="true">${esc(M.addShort)}</span></button>`
        : `<a class="btn btn-outline btn-sm wide" href="${productHref(p)}" data-nav>${esc(p.onRequest ? M.askPrice : M.viewModel)}</a>`}
    </div>
  </div>
</article>`;
}

const shelf = (id, title, items, lang, more) => items.length ? `
<section class="wrap block" aria-labelledby="${id}">
  <header class="block-head"><h2 id="${id}" class="h2">${esc(title)}</h2>${more ? `<a class="see-all" href="${more}" data-nav>${esc(t(lang).m.seeAll)} ${I.chev}</a>` : ''}</header>
  <div class="shelf">${items.map(p => card(p, lang)).join('')}</div>
</section>` : '';

// ---------- Home ----------
// Lifestyle photos for the "shop by use" tiles; other collections fall back to a model photo.
const COLLECTION_PHOTOS = { performance: 'ride-coast', urban: 'city-tram', longRange: 'desert-road', lightweight: 'fold-backpack', value: 'fold-backpack' };

// Category photos for accessories (acc-other has none and falls back to a product photo).
const ACC_PHOTOS = { 'acc-helmet': 'helmet', 'acc-safety': 'safety', 'acc-parts': 'parts', 'acc-tires': 'tires', 'acc-charge': 'charge', 'acc-lock': 'lock', 'acc-bags': 'bags' };
const accPhoto = c => ACC_PHOTOS[c] ? `<img src="/assets/deco/acc-${ACC_PHOTOS[c]}-480.webp" width="480" height="480" alt="" loading="lazy" decoding="async">` : '';
// Before any accessory is listed: one tile per category, each opening a WhatsApp request for it.
function accRequestTiles(s) {
  const L = t(s.lang), M = L.m;
  return `<ul class="acc-req">${ACC_CATS.filter(c => ACC_PHOTOS[c]).map(c => `<li><a href="${esc(s.waLink(M.accAsk + ' : ' + L.cats[c]))}" target="_blank" rel="noopener"><span class="acc-req-img">${accPhoto(c)}</span><b>${esc(L.cats[c])}</b><small>${I.wa} ${esc(M.accAsk)}</small></a></li>`).join('')}</ul>`;
}
const banner = kind => `<div class="wrap"><div class="shop-banner"><img src="/assets/deco/banner-${kind}-2064.webp" srcset="/assets/deco/banner-${kind}-1032.webp 1032w, /assets/deco/banner-${kind}-2064.webp 2064w" sizes="(min-width: 1320px) 1272px, 100vw" width="2064" height="512" alt="" decoding="async"></div></div>`;

export function home(s) {
  const L = t(s.lang), M = L.m, lang = s.lang, P = s.products;
  const ranked = query(P, { kind: 'scooter', sort: 'recommended', pageSize: 999 }).all;
  const accs = query(P, { kind: 'accessory', sort: 'recommended', pageSize: 999 }).all;
  const accCats = ACC_CATS.filter(c => accs.some(p => p.category === c));
  const inStock = ranked.filter(p => p.inStock);
  const minPrice = inStock.length ? Math.min(...inStock.map(p => p.price)) : 0;
  const cheap = [...inStock].sort((a, b) => a.price - b.price);
  const perf = inStock.filter(COLLECTIONS.performance);
  const value = inStock.filter(COLLECTIONS.value);
  const cols = Object.keys(COLLECTIONS).map(k => ({ k, items: P.filter(COLLECTIONS[k]) })).filter(c => c.items.length);
  const usedImg = new Set();
  const brands = [...new Set(ranked.map(p => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)).map(b => [b, ranked.filter(p => p.brand === b).length]);
  const tile = (k, [title, sub], items) => items.length ? `<a class="tile" href="${shopHref({ selection: k })}" data-nav>
      <span class="tile-text"><b>${esc(title)}</b><span>${esc(sub)}</span><small>${esc(M.from(money(Math.min(...items.map(p => p.price)), lang)))}</small><span class="tile-cta">${esc(M.tileCta)} ${I.chev}</span></span>
      <span class="tile-img">${pic((items.find(p => !usedImg.has(p.id) && usedImg.add(p.id)) || items[0]).images[0], '', { sizes: '200px' })}</span></a>` : '';
  return `
<section class="wrap home-top" aria-labelledby="hero-title">
  <div class="hero">
    <picture><source media="(max-width: 767px)" srcset="/assets/deco/hero-night-m-800.webp" width="800" height="993"><img class="hero-img" src="/assets/deco/hero-night-1376.webp" srcset="/assets/deco/hero-night-640.webp 640w, /assets/deco/hero-night-1376.webp 1376w" sizes="(min-width: 1024px) 66vw, 100vw" width="1376" height="768" alt="" fetchpriority="high" decoding="async"></picture>
    <div class="hero-text">
      <p class="hero-kicker">${esc(M.heroKicker)}</p>
      <h1 id="hero-title" class="hero-title">${esc(M.heroTitle)}</h1>
      <p class="hero-lead">${esc(M.heroLead)}</p>
      <div class="hero-cta"><a class="btn btn-cta btn-lg" href="${shopHref()}" data-nav>${esc(M.heroCta)} ${I.arrow}</a>${minPrice ? `<span class="hero-from">${esc(M.from(money(minPrice, lang)))}</span>` : ''}</div>
    </div>
  </div>
  <div class="tiles">${tile('value', M.tileValue, value)}${tile('performance', M.tilePerf, perf)}</div>
</section>

<section class="wrap" aria-label="${esc(L.why.kicker)}">
  <ul class="trustbar">${L.trust.map(([a, b], i) => `<li>${TRUST_ICONS[i]}<span><b>${esc(a)}</b><small>${esc(b)}</small></span></li>`).join('')}</ul>
</section>

${cols.length ? `<section class="wrap block" aria-labelledby="cats-title">
  <header class="block-head"><h2 id="cats-title" class="h2">${esc(M.shopBy)}</h2></header>
  <ul class="cat-tiles">${cols.map(c => {
    // Each tile shows a different model so the row reads as distinct choices.
    const [name, desc] = L.collections[c.k], photo = !usedImg.has(COLLECTION_PHOTOS[c.k]) && COLLECTION_PHOTOS[c.k]; if (photo) usedImg.add(photo);
    let media;
    if (photo) media = `<img src="/assets/deco/${photo}-640.webp" width="640" height="478" alt="" loading="lazy" decoding="async">`;
    else { const pick = c.items.find(p => p.inStock && !usedImg.has(p.id)) || c.items.find(p => !usedImg.has(p.id)) || c.items[0]; usedImg.add(pick.id); media = pic(pick.images[0], '', { sizes: '220px' }); }
    return `<li><a class="cat-tile${photo ? ' photo' : ''}" href="${shopHref({ selection: c.k })}" data-nav><span class="cat-img">${media}</span><b>${esc(name)}</b><small>${esc(desc)}</small><span class="cat-count">${esc(M.models(c.items.length))}</span></a></li>`;
  }).join('')}</ul>
</section>` : ''}

${shelf('stock-title', M.inStockNow, inStock.slice(0, 10), lang, shopHref({ stock: '1' }))}
${shelf('cheap-title', M.bestPrices, cheap.slice(0, 10), lang, shopHref({ stock: '1', tri: 'priceAsc' }))}

${accessoriesBlock(s, accs, accCats)}

${brands.length ? `<section class="wrap block" aria-labelledby="brands-title">
  <header class="block-head"><h2 id="brands-title" class="h2">${esc(M.brands)}</h2></header>
  <ul class="brand-list">${brands.map(([b, n]) => `<li><a href="${shopHref({ marque: b })}" data-nav><b>${esc(b)}</b><small>${esc(M.models(n))}</small></a></li>`).join('')}</ul>
</section>` : ''}

<section class="wrap block" id="showroom" aria-labelledby="sr-title">
  <div class="showroom">
    <img src="/assets/showroom-real-masked-800.webp" srcset="/assets/showroom-real-masked-800.webp 800w, /assets/showroom-real-masked-1600.webp 1600w" sizes="(min-width: 900px) 40vw, 100vw" width="1600" height="2133" alt="Showroom HIDRISSI" loading="lazy" decoding="async">
    <div class="showroom-text">
      <p class="eyebrow">${esc(M.showroomKicker)}</p>
      <h2 id="sr-title" class="h2">${esc(M.showroomTitle)}</h2>
      <p>${esc(M.showroomText)}</p>
      <ul class="checklist">${L.why.items.map(([a]) => `<li>${I.check}${esc(a)}</li>`).join('')}</ul>
      <div class="row-btns"><a class="btn btn-dark" href="https://share.google/KK0zyXkLZF3piDKKC" target="_blank" rel="noopener">${I.pin} ${esc(M.directions)}</a><a class="btn btn-outline" href="${esc(s.waLink(L.waIntro))}" target="_blank" rel="noopener">${I.wa} WhatsApp</a></div>
    </div>
  </div>
</section>

<section class="wrap block" aria-labelledby="all-title">
  <header class="block-head"><h2 id="all-title" class="h2">${esc(M.allModels)}</h2><a class="see-all" href="${shopHref()}" data-nav>${esc(M.seeAll)} ${I.chev}</a></header>
  <div class="grid">${ranked.slice(0, 8).map(p => card(p, lang)).join('')}</div>
  ${ranked.length > 8 ? `<div class="center-row"><a class="btn btn-outline btn-lg" href="${shopHref()}" data-nav>${esc(M.seeAllN(ranked.length))}</a></div>` : ''}
</section>`;
}

// ---------- Catalog ----------
function crumbs(L, items) {
  return `<nav class="wrap crumbs" aria-label="Fil d’Ariane"><ol><li><a href="/" data-nav>${esc(L.nav.home)}</a></li>${items.map(([label, url], i) => `<li>${I.chev}${url && i < items.length - 1 ? `<a href="${url}" data-nav>${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`}</li>`).join('')}</ol></nav>`;
}

export function catalog(s) {
  const L = t(s.lang), M = L.m, lang = s.lang, q = s.query;
  const res = query(s.products, q), f = facets(s.products, q);
  const allBrands = [...new Set(s.products.filter(p => q.kind === 'all' || p.kind === q.kind).map(p => p.brand))].filter(Boolean).sort((a, b) => a.localeCompare(b));
  const present = c => s.products.some(p => p.category === c);
  const kindCats = q.kind === 'accessory' ? ACC_CATS.filter(present) : q.kind === 'scooter' ? SC_CATS.filter(present) : [...SC_CATS, ...ACC_CATS].filter(present);
  const cats = ['all', ...kindCats];
  const isAcc = q.kind === 'accessory', noAcc = isAcc && !s.products.some(p => p.kind === 'accessory');
  const chips = activeChips(s);
  const shown = res.items.length;
  const base = isAcc ? M.accTitle : q.kind === 'all' ? M.allResults : M.catTitle;
  const title = q.collection !== 'all' && L.collections[q.collection] ? L.collections[q.collection][0] : q.category !== 'all' ? L.cats[q.category] : base;
  const trail = [isAcc ? [M.accessories, accHref()] : [L.nav.shop, shopHref()]]; if (title !== base) trail.push([title]);
  const top = q.kind === 'all' ? '' : banner(isAcc ? 'acc' : 'shop');
  if (noAcc) return `${crumbs(L, trail)}${top}<section class="wrap page-pad acc-soon" aria-labelledby="shop-title"><h1 id="shop-title" class="h1">${esc(M.accTitle)}</h1><p class="muted">${esc(M.accLead)}</p><div class="empty"><span class="empty-mark">${I.tool}</span><h2 class="h3">${esc(M.accEmpty)}</h2><p class="muted">${esc(M.accEmptyHint)}</p><a class="btn btn-wa" href="${esc(s.waLink(M.accAsk))}" target="_blank" rel="noopener">${I.wa} ${esc(M.accAsk)}</a></div>${accRequestTiles(s)}</section>`;
  return `
${crumbs(L, trail)}
${top}
<section class="wrap shop" aria-labelledby="shop-title">
  <aside class="filters" id="filters" aria-label="${esc(L.catalog.filters)}">
    <div class="filters-head"><strong>${esc(L.catalog.filters)}</strong><button type="button" class="icon-btn" data-close-filters aria-label="${esc(L.nav.close)}">${I.close}</button></div>
    <div class="filters-scroll">
      <fieldset class="fgroup"><legend>${esc(M.categories)}</legend>
        <ul class="cat-list">${cats.map(c => {
          const n = c === 'all' ? Object.values(f.categories).reduce((a, b) => a + b, 0) : (f.categories[c] || 0);
          return `<li><button type="button" class="${q.category === c ? 'on' : ''}" data-cat="${c}" aria-pressed="${q.category === c}">${esc(c === 'all' ? (isAcc ? M.accessories : q.kind === 'scooter' ? M.scooters : M.allProducts) : L.cats[c])}<span>${n}</span></button></li>`;
        }).join('')}</ul></fieldset>
      <fieldset class="fgroup"><legend>${esc(L.catalog.availability)}</legend>
        <label class="switch"><input type="checkbox" data-stock${q.inStockOnly ? ' checked' : ''}><span></span>${esc(L.catalog.inStockOnly)}</label></fieldset>
      <fieldset class="fgroup"><legend>${esc(L.catalog.brand)}</legend>
        <div class="checks">${allBrands.map(b => `<label class="check${f.brands[b] ? '' : ' dim'}"><input type="checkbox" data-brand="${esc(b)}"${q.brands.includes(b) ? ' checked' : ''}><span>${esc(b)}</span><i>${f.brands[b] || 0}</i></label>`).join('')}</div></fieldset>
      <fieldset class="fgroup"><legend>${esc(L.catalog.price)}</legend>
        <div class="minmax"><label><span>${esc(L.catalog.min)}</span><input type="number" inputmode="numeric" min="0" step="100" data-price="min" value="${q.priceMin ?? ''}" placeholder="${f.price.min}"></label><label><span>${esc(L.catalog.max)}</span><input type="number" inputmode="numeric" min="0" step="100" data-price="max" value="${q.priceMax ?? ''}" placeholder="${f.price.max}"></label></div></fieldset>
      ${RANGE_KEYS.filter(k => f.bounds[k]).map(k => `<fieldset class="fgroup"><legend>${esc(L.spec[k])} <small>(${esc(L.units[k])})</small></legend>
        <div class="minmax"><label><span>${esc(L.catalog.min)}</span><input type="number" inputmode="numeric" min="0" data-spec="${k}" data-bound="min" value="${q.min[k] ?? ''}" placeholder="${f.bounds[k].min}"></label><label><span>${esc(L.catalog.max)}</span><input type="number" inputmode="numeric" min="0" data-spec="${k}" data-bound="max" value="${q.max[k] ?? ''}" placeholder="${f.bounds[k].max}"></label></div></fieldset>`).join('')}
      ${f.hasConditions ? `<fieldset class="fgroup"><legend>${esc(L.catalog.condition)}</legend><div class="checks">${['all', 'new', 'used', 'refurbished'].map(c => `<label class="check"><input type="radio" name="condition" data-condition="${c}"${q.condition === c ? ' checked' : ''}><span>${esc(c === 'all' ? L.catalog.all : L.catalog.conditions[c])}</span></label>`).join('')}</div></fieldset>` : ''}
    </div>
    <div class="filters-foot"><button type="button" class="btn btn-outline" data-reset>${esc(L.catalog.reset)}</button><button type="button" class="btn btn-dark" data-close-filters>${esc(L.catalog.apply(res.total))}</button></div>
  </aside>
  <div class="results">
    <header class="shop-head"><h1 id="shop-title" class="h1">${esc(title)}</h1><p class="muted" aria-live="polite">${esc(M.results(res.total))}</p></header>
    <div class="toolbar">
      <label class="tool-search">${I.search}<span class="sr">${esc(L.nav.search)}</span><input type="search" name="q" value="${esc(q.q)}" placeholder="${esc(L.search.placeholder)}" autocomplete="off" data-shop-search></label>
      <button type="button" class="btn btn-outline tool-filter" data-open-filters>${I.filter}<span>${esc(L.catalog.filters)}</span>${chips.length ? `<i class="count">${chips.length}</i>` : ''}</button>
      <label class="tool-sort"><span>${esc(M.sortBy)}</span><select data-sort>${Object.entries(L.catalog.sorts).map(([k, v]) => `<option value="${k}"${q.sort === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
    </div>
    ${chips.length ? `<div class="chips">${chips.map(c => `<button type="button" class="chip" data-unset="${esc(c.key)}">${esc(c.label)} ${I.close}</button>`).join('')}<button type="button" class="chip-clear link" data-reset>${esc(L.catalog.reset)}</button></div>` : ''}
    ${res.total ? `<div class="grid">${res.items.map((p, i) => card(p, lang, { eager: i < 2 && q.page === 1 })).join('')}</div>
    <div class="more">
      <p>${esc(L.catalog.shown(shown, res.total))}</p>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${res.total}" aria-valuenow="${shown}"><span style="width:${Math.round(shown / res.total * 100)}%"></span></div>
      ${res.page < res.pages ? `<button type="button" class="btn btn-outline" data-more>${esc(L.catalog.loadMore)}</button>` : ''}
    </div>` : `<div class="empty"><span class="empty-mark">${I.search}</span><h2 class="h3">${esc(L.catalog.empty)}</h2><p class="muted">${esc(L.catalog.emptyHint)}</p><button type="button" class="btn btn-dark" data-reset>${esc(L.catalog.reset)}</button></div>`}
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
function keySpecs(p, lang) {
  const L = t(lang);
  return [[I.bolt, 'power', p.power], [I.gauge, 'speed', specText(p, 'speed', lang)], [I.route, 'range', specText(p, 'range', lang)], [I.battery, 'battery', p.battery]]
    .filter(r => r[2]).map(([ic, k, v]) => `<div>${ic}<dt>${esc(L.spec[k])}</dt><dd>${esc(v)}</dd></div>`).join('');
}

export function product(s, p) {
  const L = t(s.lang), M = L.m, lang = s.lang;
  if (!p) return `<section class="wrap empty page-pad"><h1 class="h2">${esc(L.product.notFound)}</h1><a class="btn btn-dark" href="${shopHref()}" data-nav>${esc(L.product.back)}</a></section>`;
  const img = s.image % Math.max(1, p.images.length);
  const near = similar(s.products, p, 3);
  const features = p.features && text(p.features, lang) ? (p.features[lang] && p.features[lang].length ? p.features[lang] : p.features.fr) : [];
  const specRows = fullSpecs(p, lang);
  const desc = text(p.desc, lang);
  const off = pct(p);
  const wa = s.waLink((lang === 'ar' ? 'مرحباً، لدي سؤال حول ' : 'Bonjour, j’ai une question sur le modèle ') + p.name);
  return `
${crumbs(L, [p.kind === 'accessory' ? [M.accessories, accHref()] : [L.nav.shop, shopHref()], [L.cats[p.category] || p.category, catHref(p)], [p.name]])}
<section class="wrap pdp" aria-labelledby="pdp-name">
  <div class="gallery${p.images.length > 1 ? '' : ' single'}">
    ${p.images.length > 1 ? `<div class="thumbs" role="list">${p.images.map((im, i) => `<button type="button" role="listitem" class="thumb${i === img ? ' on' : ''}" data-goto="${i}" aria-label="${esc(L.product.photo(i + 1, p.images.length))}"${i === img ? ' aria-current="true"' : ''}><img src="${esc(im.thumb)}" alt="" width="64" height="80" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}
    <div class="stage" data-stage>
      ${p.images.length ? p.images.map((im, i) => `<figure class="slide${i === img ? ' on' : ''}" ${i === img ? '' : 'aria-hidden="true"'}>${pic(im, p.name + ' — ' + (i + 1), { sizes: '(min-width: 1100px) 40vw, 100vw', eager: i === img })}</figure>`).join('') : pic(null, '', { label: M.noPhoto })}
      ${off ? `<span class="tag tag-sale stage-tag">${esc(M.off(off))}</span>` : ''}
      ${p.images.length > 1 ? `<button class="nav-btn prev" type="button" data-img="-1" aria-label="${esc(L.product.prev)}">${I.left}</button><button class="nav-btn next" type="button" data-img="1" aria-label="${esc(L.product.next)}">${I.right}</button>` : ''}
      ${p.images.length ? `<button class="icon-btn zoom-btn" type="button" data-zoom aria-label="${esc(L.product.zoom)}">${I.zoom}</button>
      <span class="counter" aria-live="polite">${esc(L.product.photo(img + 1, p.images.length))}</span>` : ''}
    </div>
  </div>

  <div class="pdp-info">
    <a class="pdp-brand" href="${shopHref({ marque: p.brand })}" data-nav>${esc(p.brand)}</a>
    <h1 id="pdp-name" class="pdp-name">${esc(p.name)}</h1>
    <div class="pdp-meta">${p.badge ? `<span class="tag">${tx(p.badge, lang)}</span>` : ''}<span class="muted">${esc(L.cats[p.category] || p.category)}</span></div>
    <div class="pdp-price-inline">${priceBlock(p, lang, 'price-l')}</div>
    ${p.shortDesc && text(p.shortDesc, lang) ? `<p class="pdp-lead">${tx(p.shortDesc, lang)}</p>` : ''}
    ${p.compatible ? `<p class="pdp-compat">${I.check}<span><b>${esc(M.compatible)} :</b> ${esc(p.compatible)}</span></p>` : ''}
    ${keySpecs(p, lang) ? `<h2 class="h4">${esc(M.quickSpecs)}</h2><dl class="keyspecs">${keySpecs(p, lang)}</dl>` : ''}
    ${features.length ? `<ul class="bullets">${features.slice(0, 6).map(f => `<li>${I.check}<span>${esc(f)}</span></li>`).join('')}</ul>` : ''}
    <a class="link-more" href="#fiche" data-scroll>${esc(M.seeSpecs)} ${I.chev}</a>
  </div>

  <aside class="buybox" aria-label="${esc(L.product.add)}">
    <div class="buybox-price">${priceBlock(p, lang, 'price-xl')}${p.oldPrice ? `<span class="save">${esc(L.product.save(money(p.oldPrice - p.price, lang)))}</span>` : ''}</div>
    <ul class="perks">
      <li class="ok">${I.truck}<span><b>${esc(M.shipLong)}</b></span></li>
      <li>${I.cash}<span>${esc(M.codLong)}</span></li>
    </ul>
    ${p.onRequest ? '' : `<p class="stock ${p.inStock ? 'ok' : 'no'}"><span class="dot"></span>${esc(p.inStock ? L.product.inStock : L.product.outOfStock)}</p>`}
    ${p.colors.length ? `<fieldset class="colors"><legend>${esc(L.product.color)}</legend>${p.colors.map(c => `<label class="color"><input type="radio" name="color" value="${esc(c)}"${(s.color || p.colors[0]) === c ? ' checked' : ''} data-color><span>${esc(c)}</span></label>`).join('')}</fieldset>` : ''}
    ${p.inStock ? `<div class="qty-row"><span>${esc(M.qtyLabel)}</span><div class="stepper" role="group" aria-label="${esc(L.cart.qty)}"><button type="button" data-pqty="-1" aria-label="−">${I.minus}</button><output aria-live="polite">${s.qty}</output><button type="button" data-pqty="1" aria-label="+">${I.plus}</button></div></div>
    <button type="button" class="btn btn-cta btn-lg wide" data-add-current>${I.bag} ${esc(L.product.add)}</button>
    <button type="button" class="btn btn-buy btn-lg wide" data-buy-now>${esc(L.product.buy)}</button>` : p.onRequest ? `<p class="out-hint">${esc(M.onRequestHint)}</p>
    <a class="btn btn-wa btn-lg wide" href="${esc(s.waLink(M.askPrice + ' : ' + p.name))}" target="_blank" rel="noopener">${I.wa} ${esc(M.askPrice)}</a>` : `<p class="out-hint">${esc(L.product.outHint)}</p>`}
    ${p.onRequest ? '' : `<a class="btn btn-outline wide" href="${esc(wa)}" target="_blank" rel="noopener">${I.wa} ${esc(L.product.ask)}</a>`}
    <dl class="seller"><div><dt>${esc(M.soldBy)}</dt><dd>${I.store} ${esc(M.seller)}</dd></div><div><dt>${I.shield}</dt><dd>${esc(M.warranty)}</dd></div><div><dt>${I.pin}</dt><dd>${esc(L.footer.place)}</dd></div></dl>
  </aside>
</section>

<nav class="pdp-tabs" aria-label="${esc(p.name)}"><div class="wrap">${desc || features.length ? `<a href="#desc" data-scroll>${esc(M.description)}</a>` : ''}<a href="#fiche" data-scroll>${esc(L.product.specs)}</a>${near.length ? `<a href="#comparer" data-scroll>${esc(L.product.compare)}</a>` : ''}</div></nav>

<div class="wrap pdp-sections">
  ${desc || features.length ? `<section class="panel" id="desc" aria-labelledby="desc-t"><h2 id="desc-t" class="h3">${esc(M.description)}</h2>${desc ? `<p class="prose">${esc(desc)}</p>` : ''}${features.length ? `<h3 class="h4">${esc(L.product.highlights)}</h3><ul class="bullets cols">${features.map(f => `<li>${I.check}<span>${esc(f)}</span></li>`).join('')}</ul>` : ''}</section>` : ''}
  <section class="panel" id="fiche" aria-labelledby="fiche-t"><h2 id="fiche-t" class="h3">${esc(L.product.specs)}</h2><table class="spec-table"><tbody>${specRows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>
  ${near.length ? `<section class="panel" id="comparer" aria-labelledby="cmp-title">
    <h2 id="cmp-title" class="h3">${esc(L.product.compareTitle)}</h2>
    <div class="table-scroll" tabindex="0"><table class="cmp">
      <thead><tr><th scope="col"><span class="sr">${esc(L.spec.price)}</span></th>${[p, ...near].map((m, i) => `<th scope="col" class="${i ? '' : 'me'}"><a href="${productHref(m)}" data-nav><span class="cmp-img">${pic(m.images[0], '', { sizes: '140px' })}</span><span>${esc(m.name)}</span></a></th>`).join('')}</tr></thead>
      <tbody>${[['price', m => money(m.price, lang)], ['power', m => m.power || '—'], ['speed', m => specText(m, 'speed', lang) || '—'], ['range', m => specText(m, 'range', lang) || '—'], ['battery', m => m.battery || '—']]
        .filter(([k]) => k === 'price' || [p, ...near].some(m => m[k])).map(([k, fn]) => `<tr><th scope="row">${esc(L.spec[k])}</th>${[p, ...near].map((m, i) => `<td class="${i ? '' : 'me'}">${esc(fn(m))}</td>`).join('')}</tr>`).join('')}
        <tr><th scope="row">${esc(L.catalog.availability)}</th>${[p, ...near].map((m, i) => `<td class="${i ? '' : 'me'}"><span class="stock ${m.inStock ? 'ok' : 'no'}"><span class="dot"></span>${esc(m.inStock ? M.inStock : L.product.outOfStock)}</span></td>`).join('')}</tr>
      </tbody></table></div>
  </section>` : ''}
</div>
${p.kind === 'scooter' ? shelf('acc-fit-title', M.accFit, compatibleAccessories(s.products, p), lang, accHref()) : ''}
${shelf('rel-title', L.product.related, similar(s.products, p, 10), lang, catHref(p))}

${p.inStock ? `<div class="buybar" role="region" aria-label="${esc(L.product.add)}"><div>${priceBlock(p, lang)}<small>${esc(M.freeDelivery)} · ${esc(M.cod)}</small></div><button type="button" class="btn btn-cta" data-add-current>${I.bag} ${esc(L.product.add)}</button></div>` : ''}`;
}

function fullSpecs(p, lang) {
  const L = t(lang), rows = [];
  const seen = new Set();
  const push = (k, v) => { if (v && !seen.has(k)) { seen.add(k); rows.push([k, v]); } };
  push(L.spec.brand, p.brand);
  push(L.spec.category, L.cats[p.category] || p.category);
  push(t(lang).m.compatible, p.compatible);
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
  const L = t(s.lang), M = L.m, lang = s.lang;
  const c = validate(s.cart, s.byId);
  return `
<div class="drawer-head"><h2 class="h3" id="cart-title">${esc(L.cart.title)} ${c.count ? `<span class="muted">(${c.count})</span>` : ''}</h2><button type="button" class="icon-btn" data-close-cart aria-label="${esc(L.nav.close)}">${I.close}</button></div>
${c.valid.length ? `<p class="drawer-perk">${I.truck} ${esc(M.shipLong)}</p>` : ''}
<div class="drawer-body">
  ${c.unavailable.map(l => `<p class="notice">${esc(l.product.name)} — ${esc(L.cart.unavailable)} <button type="button" class="link" data-remove="${esc(l.id + '|' + (l.color || ''))}">${esc(L.cart.remove)}</button></p>`).join('')}
  ${c.valid.length ? `<ul class="lines">${c.valid.map(l => `<li class="line">
    <a href="${productHref(l.product)}" data-nav class="line-img">${pic(l.product.images[0], '', { sizes: '96px' })}</a>
    <div class="line-info"><a href="${productHref(l.product)}" data-nav class="line-name">${esc(l.product.name)}</a><span class="muted small">${esc(l.product.brand)}${l.color ? ' · ' + esc(l.color) : ''}</span>
      <span class="line-unit">${money(l.product.price, lang)}</span>
      <div class="line-row"><div class="stepper sm" role="group" aria-label="${esc(L.cart.qty)}"><button type="button" data-qty="${esc(l.key)}" data-delta="-1" aria-label="−"${l.qty <= 1 ? ' disabled' : ''}>${I.minus}</button><output>${l.qty}</output><button type="button" data-qty="${esc(l.key)}" data-delta="1" aria-label="+"${l.qty >= MAX_QTY ? ' disabled' : ''}>${I.plus}</button></div>
      <button type="button" class="link" data-remove="${esc(l.key)}">${esc(L.cart.remove)}</button></div></div>
    <b class="line-total">${money(l.lineTotal, lang)}</b></li>`).join('')}</ul>`
    : `<div class="empty small"><span class="empty-mark">${I.bag}</span><p>${esc(L.cart.empty)}</p><a class="btn btn-dark" href="${shopHref()}" data-nav>${esc(L.cart.emptyCta)}</a></div>`}
</div>
${c.valid.length ? `<div class="drawer-foot">
  <dl class="sums"><div><dt>${esc(L.cart.subtotal)}</dt><dd>${money(c.total, lang)}</dd></div><div><dt>${esc(L.cart.delivery)}</dt><dd class="free">${esc(L.cart.free)}</dd></div><div class="tot"><dt>${esc(L.cart.total)}</dt><dd>${money(c.total, lang)}</dd></div></dl>
  <a class="btn btn-cta btn-lg wide" href="/?vue=commande" data-nav>${esc(L.cart.checkout)} ${I.arrow}</a>
  <p class="muted small center">${I.cash} ${esc(L.cart.cod)}</p>
</div>` : ''}`;
}

// ---------- Checkout ----------
const stepper = (M, at) => `<ol class="steps-bar">${M.steps.map((x, i) => `<li class="${i < at ? 'done' : i === at ? 'on' : ''}"><span>${i < at ? I.check : i + 1}</span>${esc(x)}</li>`).join('')}</ol>`;

export function checkout(s) {
  const L = t(s.lang), M = L.m, lang = s.lang, C = L.checkout, f = s.form, e = s.errors || {};
  const c = validate(s.cart, s.byId);
  if (!c.valid.length) return `<section class="wrap empty page-pad"><span class="empty-mark">${I.bag}</span><h1 class="h2">${esc(L.cart.empty)}</h1><a class="btn btn-dark" href="${shopHref()}" data-nav>${esc(L.cart.emptyCta)}</a></section>`;
  const field = (name, label, input) => `<label class="field${e[name] ? ' bad' : ''}"><span>${esc(label)}</span>${input}${e[name] ? `<em id="err-${name}" class="err">${esc(e[name])}</em>` : ''}</label>`;
  const aria = n => e[n] ? ` aria-invalid="true" aria-describedby="err-${n}"` : '';
  return `
<section class="wrap checkout page-pad" aria-labelledby="co-title">
  ${stepper(M, 1)}
  <h1 id="co-title" class="h1">${esc(C.title)}</h1>
  <div class="co-grid">
    <form class="co-form" novalidate data-checkout>
      <fieldset class="panel"><legend><span class="num">1</span>${esc(C.step1)}</legend>
        <div class="row2">${field('name', C.name, `<input name="name" autocomplete="name" maxlength="120" value="${esc(f.name)}" placeholder="${esc(C.phName)}" required${aria('name')}>`)}
        ${field('phone', C.phone, `<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(f.phone)}" placeholder="${esc(C.phPhone)}" dir="ltr" required${aria('phone')}>`)}</div>
      </fieldset>
      <fieldset class="panel"><legend><span class="num">2</span>${esc(C.step2)}</legend>
        ${field('city', C.city, `<select name="city" autocomplete="address-level2" required${aria('city')}><option value="">—</option>${L.cities.map(x => `<option${f.city === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`)}
        ${field('address', C.address, `<input name="address" autocomplete="street-address" maxlength="300" value="${esc(f.address)}" placeholder="${esc(C.phAddress)}" required${aria('address')}>`)}
        ${field('note', C.note, `<textarea name="note" rows="2" maxlength="500" placeholder="${esc(C.phNote)}">${esc(f.note)}</textarea>`)}
        <input class="hp" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true" value="">
      </fieldset>
      <fieldset class="panel"><legend><span class="num">3</span>${esc(C.step3)}</legend>
        <div class="pay-card"><span class="pay-radio" aria-hidden="true"></span>${I.cash}<div><strong>${esc(C.payTitle)}</strong><p>${esc(C.payText)}</p></div></div>
      </fieldset>
      ${s.orderError ? `<p class="alert" role="alert">${esc(s.orderError)}</p>` : ''}
      <button class="btn btn-cta btn-lg wide" type="submit"${s.submitting ? ' disabled aria-busy="true"' : ''}>${esc(s.submitting ? C.sending : C.submit)} ${s.submitting ? '<span class="spin"></span>' : I.arrow}</button>
      <p class="muted small center">${I.shield} ${esc(M.secure)} · ${esc(M.noOnlinePay)}</p>
      <p class="muted small">${esc(C.legal)}</p>
    </form>
    <aside class="co-summary panel" aria-label="${esc(C.summary)}">
      <div class="summary-head"><h2 class="h3">${esc(C.summary)}</h2><button type="button" class="link" data-open-cart>${esc(C.edit)}</button></div>
      ${c.unavailable.length ? `<p class="notice">${esc(C.errStock)}</p>` : ''}
      <ul class="lines compact">${c.valid.map(l => `<li class="line"><span class="line-img">${pic(l.product.images[0], '', { sizes: '72px' })}<i class="qty-badge">${l.qty}</i></span><div class="line-info"><span class="line-name">${esc(l.product.name)}</span><span class="muted small">${l.color ? esc(l.color) + ' · ' : ''}${l.qty} × ${money(l.product.price, lang)}</span></div><b class="line-total">${money(l.lineTotal, lang)}</b></li>`).join('')}</ul>
      <dl class="sums"><div><dt>${esc(L.cart.subtotal)}</dt><dd>${money(c.total, lang)}</dd></div><div><dt>${esc(L.cart.delivery)}</dt><dd class="free">${esc(L.cart.free)}</dd></div><div class="tot"><dt>${esc(L.cart.total)}</dt><dd>${money(c.total, lang)}</dd></div></dl>
      <ul class="perks small">${L.trust.slice(0, 3).map(([a], i) => `<li>${TRUST_ICONS[i]}<span>${esc(a)}</span></li>`).join('')}</ul>
    </aside>
  </div>
</section>`;
}

export function confirmation(s) {
  const L = t(s.lang), D = L.done, o = s.lastOrder;
  if (!o) return `<section class="wrap empty page-pad"><a class="btn btn-dark" href="${shopHref()}" data-nav>${esc(D.back)}</a></section>`;
  return `
<section class="wrap done page-pad" aria-labelledby="done-title">
  ${stepper(L.m, 3)}
  <div class="panel done-card">
    <span class="done-mark" aria-hidden="true">${I.check}</span>
    <h1 id="done-title" class="h1" tabindex="-1">${esc(D.title)}</h1>
    <p class="lead">${esc(D.lead)}</p>
    <p class="ref">${esc(D.ref)} : <b>${esc(o.ref)}</b></p>
    <ol class="steps">${D.next.map(([a, b], i) => `<li><span class="num">${i + 1}</span><div><strong>${esc(a)}</strong><span>${esc(b)}</span></div></li>`).join('')}</ol>
    <div class="row-btns"><a class="btn btn-wa" href="${esc(o.waLink)}" target="_blank" rel="noopener">${I.wa} ${esc(D.wa)}</a><a class="btn btn-outline" href="${shopHref()}" data-nav>${esc(D.back)}</a></div>
    <p class="muted small">${esc(D.waHint)}</p>
  </div>
</section>`;
}

export function searchResults(s, items) {
  const L = t(s.lang);
  if (!s.searchTerm) return '';
  if (!items.length) return `<p class="muted sr-none">${esc(L.search.none)}</p>`;
  return `<ul role="listbox" id="search-list" class="suggest">${items.map((it, i) => it.type === 'model'
    ? `<li role="option" id="opt-${i}" aria-selected="${s.searchIndex === i}" class="${s.searchIndex === i ? 'on' : ''}" data-suggest="${i}"><span class="sug-img">${pic(it.image, '', { sizes: '56px' })}</span><span class="sug-name">${esc(it.label)}<small>${esc(it.brand)}</small></span><b>${money(it.price, s.lang)}</b></li>`
    : `<li role="option" id="opt-${i}" aria-selected="${s.searchIndex === i}" class="${s.searchIndex === i ? 'on' : ''}" data-suggest="${i}"><span class="sug-img brand">${I.grid}</span><span class="sug-name">${esc(it.label)}<small>${esc(L.search.brand)}</small></span></li>`).join('')}</ul>
  <p class="muted small sug-hint">${esc(L.search.hint)}</p>`;
}

// ---------- Chrome: header, footer, mobile tab bar ----------
export function header(s) {
  const L = t(s.lang), M = L.m, count = validate(s.cart, s.byId).count;
  const v = s.route.view, q = s.query || {};
  const inShop = v === 'shop';
  const nav = [
    [M.allProducts, shopHref(), inShop && q.kind !== 'accessory' && q.category === 'all' && q.collection === 'all' && !q.inStockOnly && q.sort !== 'newest'],
    [L.cats.perf, shopHref({ cat: 'perf' }), inShop && q.category === 'perf'],
    [L.cats.city, shopHref({ cat: 'city' }), inShop && q.category === 'city'],
    [M.accessories, accHref(), inShop && q.kind === 'accessory'],
    [M.inStock, shopHref({ stock: '1' }), inShop && q.inStockOnly && q.category === 'all'],
    [M.deals, shopHref({ selection: 'value' }), inShop && q.collection === 'value'],
    [M.longRange, shopHref({ selection: 'longRange' }), inShop && q.collection === 'longRange'],
    [M.newest, shopHref({ tri: 'newest' }), inShop && q.sort === 'newest' && q.category === 'all'],
    [L.nav.showroom, '/#showroom', false]
  ];
  return `<div class="topbar"><div class="wrap topbar-row">
    <ul class="utility">${M.utility.slice(0, 3).map((u, i) => `<li>${TRUST_ICONS[i]}${esc(u)}</li>`).join('')}</ul>
    <div class="topbar-end"><a href="${esc(s.waLink(L.waIntro))}" target="_blank" rel="noopener">${I.wa} WhatsApp</a><button type="button" class="lang" data-lang lang="${s.lang === 'fr' ? 'ar' : 'fr'}">${esc(L.switchLang)}</button></div>
  </div></div>
  <div class="mainbar"><div class="wrap mainbar-row">
    <a class="brand" href="/" data-nav aria-label="HIDRISSI — ${esc(L.nav.home)}"><img src="/assets/logo-dark.png" width="961" height="206" alt="HIDRISSI"></a>
    <button type="button" class="hsearch" data-open-search aria-label="${esc(L.nav.search)}">${I.search}<span>${esc(M.searchPh)}</span><kbd>/</kbd><i class="hsearch-go">${I.search}</i></button>
    <a class="hlink" href="/#showroom" data-nav>${I.pin}<span><small>${esc(L.nav.showroom)}</small><b>${esc(L.footer.place)}</b></span></a>
    <button type="button" class="lang lang-m" data-lang lang="${s.lang === 'fr' ? 'ar' : 'fr'}">${esc(s.lang === 'fr' ? 'ع' : 'FR')}</button>
    <button type="button" class="hcart" data-open-cart aria-label="${esc(L.nav.cart)}${count ? ' (' + count + ')' : ''}"><span class="hcart-ic">${I.bag}<span class="cart-count${count ? '' : ' zero'}" data-cart-count>${count}</span></span><span class="hcart-label">${esc(L.nav.cart)}</span></button>
  </div></div>
  <nav class="catnav" aria-label="${esc(M.categories)}"><div class="wrap catnav-row">${nav.map(([label, url, on], i) => `<a href="${url}" data-nav${on ? ' aria-current="page"' : ''}>${i === 0 ? I.menu : ''}${esc(label)}</a>`).join('')}</div></nav>`;
}

export function tabbar(s) {
  const L = t(s.lang), count = validate(s.cart, s.byId).count, v = s.route.view;
  const item = (hrefOrAttr, ic, label, on) => `<${hrefOrAttr.startsWith('/') ? `a href="${hrefOrAttr}" data-nav` : `button type="button" ${hrefOrAttr}`} class="tab${on ? ' on' : ''}"${on ? ' aria-current="page"' : ''}>${ic}<span>${esc(label)}</span></${hrefOrAttr.startsWith('/') ? 'a' : 'button'}>`;
  return item('/', I.home, L.nav.home, v === 'home') + item(shopHref(), I.grid, L.nav.shop, v === 'shop') + item('data-open-search', I.search, L.nav.search, false)
    + `<button type="button" class="tab" data-open-cart>${I.bag}<span>${esc(L.nav.cart)}</span>${count ? `<i class="tab-badge">${count}</i>` : ''}</button>`;
}

export function footer(s) {
  const L = t(s.lang), F = L.footer, M = L.m;
  const cats = ['perf', 'city', 'compact'].filter(c => s.products.some(p => p.category === c));
  return `<div class="foot-trust"><ul class="wrap">${L.trust.map(([a, b], i) => `<li>${TRUST_ICONS[i]}<span><b>${esc(a)}</b><small>${esc(b)}</small></span></li>`).join('')}</ul></div>
<div class="wrap foot-grid">
  <div class="foot-brand"><img src="/assets/logo-white.png" width="961" height="206" alt="HIDRISSI" loading="lazy"><p>${esc(F.tagline)}</p><p>${I.pin} ${esc(F.place)}</p></div>
  <nav aria-label="${esc(F.shop)}"><h2>${esc(F.shop)}</h2><ul><li><a href="${shopHref()}" data-nav>${esc(M.allProducts)}</a></li>${cats.map(c => `<li><a href="${shopHref({ cat: c })}" data-nav>${esc(L.cats[c])}</a></li>`).join('')}<li><a href="${shopHref({ selection: 'value' })}" data-nav>${esc(M.deals)}</a></li><li><a href="${accHref()}" data-nav>${esc(M.accessories)}</a></li></ul></nav>
  <nav aria-label="${esc(F.service)}"><h2>${esc(F.service)}</h2><ul>${L.trust.map(([a]) => `<li>${esc(a)}</li>`).join('')}</ul></nav>
  <div><h2>Contact</h2><ul><li><a href="${esc(s.waLink(L.waIntro))}" target="_blank" rel="noopener">${I.wa} ${esc(F.wa)}</a></li><li><a href="https://share.google/KK0zyXkLZF3piDKKC" target="_blank" rel="noopener">${I.pin} ${esc(F.maps)}</a></li></ul></div>
</div>
<div class="wrap foot-base"><span>${esc(F.rights)}</span><span>${esc(M.noOnlinePay)} · ${esc(M.cod)}</span><button type="button" class="lang" data-lang>${esc(L.switchLang)}</button></div>`;
}

// Accessories whose "compatible" text names this scooter's model or brand.
function compatibleAccessories(products, p) {
  const name = fold(p.name), brand = fold(p.brand || '~');
  return products.filter(a => a.kind === 'accessory' && a.compatible && (fold(a.compatible).includes(name) || fold(a.compatible).includes(brand) || /tous|toutes|universel|all/i.test(a.compatible))).slice(0, 10);
}

// Home: accessories department teaser. With no accessories yet it stays honest
// ("coming soon" + WhatsApp request) instead of linking to empty categories.
function accessoriesBlock(s, accs, cats) {
  const L = t(s.lang), M = L.m, lang = s.lang;
  if (!accs.length) return `<section class="wrap block" aria-labelledby="acc-title">
  <div class="acc-banner"><span class="acc-ic">${I.tool}</span><div><h2 id="acc-title" class="h2">${esc(M.accTitle)}</h2><p>${esc(M.accLead)} ${esc(M.accEmpty)}</p></div>
  <a class="btn btn-wa" href="${esc(s.waLink(M.accAsk))}" target="_blank" rel="noopener">${I.wa} ${esc(M.accAsk)}</a></div>
  ${accRequestTiles(s)}
</section>`;
  return `<section class="wrap block" aria-labelledby="acc-title">
  <header class="block-head"><h2 id="acc-title" class="h2">${esc(M.accTitle)}</h2><a class="see-all" href="${accHref()}" data-nav>${esc(M.seeAll)} ${I.chev}</a></header>
  ${cats.length > 1 ? `<ul class="acc-cats">${cats.map(c => { const n = accs.filter(p => p.category === c); return `<li><a href="${accHref({ cat: c })}" data-nav><span class="acc-cat-img">${accPhoto(c) || pic(n[0].images[0], '', { sizes: '96px' })}</span><span><b>${esc(L.cats[c])}</b><small>${esc(M.items(n.length))}</small></span></a></li>`; }).join('')}</ul>` : ''}
  <div class="shelf">${accs.slice(0, 10).map(p => card(p, lang)).join('')}</div>
</section>`;
}
