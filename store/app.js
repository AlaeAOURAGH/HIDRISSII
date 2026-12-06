// Browser controller: routing (query-string routes, so old ?modele= links keep
// working), state, events, and DOM updates. Rendering lives in views.js.
import { STRINGS } from './i18n.js';
import { DEFAULT_QUERY, RANGE_KEYS, normalizeCatalog, suggest, text } from './catalog.js';
import * as Cart from './cart.js';
import * as V from './views.js';

const $ = (sel, root = document) => root.querySelector(sel);
const store = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; } })();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  lang: (() => { const u = new URLSearchParams(location.search).get('lang'); if (u === 'ar' || u === 'fr') return u; try { return store.getItem('hidrissi-lang') === 'ar' ? 'ar' : 'fr'; } catch { return 'fr'; } })(),
  products: [], byId: new Map(), loaded: false, loadError: false,
  cart: Cart.load(store),
  route: { view: 'home' }, query: { ...DEFAULT_QUERY }, image: 0, qty: 1, color: '',
  form: { name: '', phone: '', city: '', address: '', note: '' }, errors: {}, orderError: '', submitting: false, orderId: '', orderPrint: '',
  lastOrder: (() => { try { return JSON.parse(sessionStorage.getItem('hidrissi-last-order') || 'null'); } catch { return null; } })(),
  wa: '212606555567', searchTerm: '', searchIndex: -1, suggestions: []
};
S.waLink = msg => 'https://wa.me/' + S.wa + '?text=' + encodeURIComponent(msg);
const L = () => STRINGS[S.lang];

// ---------- Routing ----------
function parseRoute() {
  const u = new URLSearchParams(location.search);
  if (u.get('modele')) return { view: 'product', id: u.get('modele') };
  const v = u.get('vue');
  if (v === 'boutique' || v === 'accessoires') return { view: 'shop' };
  if (v === 'commande') return { view: 'checkout' };
  if (v === 'confirmation') return { view: 'done' };
  return { view: 'home' };
}
function queryFromUrl() {
  const u = new URLSearchParams(location.search), q = { ...DEFAULT_QUERY, min: {}, max: {}, brands: [] };
  const n = k => { const v = u.get(k); return v === null || v === '' || isNaN(+v) ? null : +v; };
  // Departments: /?vue=boutique = scooters, /?vue=accessoires = accessories, &type=tout = both (search).
  q.kind = u.get('vue') === 'accessoires' ? 'accessory' : u.get('type') === 'tout' ? 'all' : 'scooter';
  q.q = u.get('q') || ''; q.category = u.get('cat') || 'all'; q.sort = u.get('tri') || 'recommended';
  q.brands = u.getAll('marque'); q.inStockOnly = u.get('stock') === '1'; q.collection = u.get('selection') || 'all';
  q.condition = u.get('etat') || 'all'; q.priceMin = n('prixmin'); q.priceMax = n('prixmax'); q.page = Math.max(1, n('page') || 1);
  for (const k of RANGE_KEYS) { q.min[k] = n('min_' + k); q.max[k] = n('max_' + k); if (q.min[k] == null) delete q.min[k]; if (q.max[k] == null) delete q.max[k]; }
  return q;
}
function urlFromQuery(q) {
  const u = new URLSearchParams({ vue: q.kind === 'accessory' ? 'accessoires' : 'boutique' });
  if (q.kind === 'all') u.set('type', 'tout');
  if (q.q) u.set('q', q.q); if (q.category !== 'all') u.set('cat', q.category); if (q.sort !== 'recommended') u.set('tri', q.sort);
  q.brands.forEach(b => u.append('marque', b)); if (q.inStockOnly) u.set('stock', '1'); if (q.collection !== 'all') u.set('selection', q.collection);
  if (q.condition !== 'all') u.set('etat', q.condition); if (q.priceMin != null) u.set('prixmin', q.priceMin); if (q.priceMax != null) u.set('prixmax', q.priceMax);
  for (const k of RANGE_KEYS) { if (q.min[k] != null) u.set('min_' + k, q.min[k]); if (q.max[k] != null) u.set('max_' + k, q.max[k]); }
  if (q.page > 1) u.set('page', q.page);
  return '/?' + u;
}
function go(url, { replace = false, keepScroll = false } = {}) {
  const target = new URL(url, location.origin);
  if (target.origin !== location.origin) { location.href = url; return; }
  history[replace ? 'replaceState' : 'pushState']({}, '', target.pathname + target.search + target.hash);
  onRoute({ keepScroll, hash: target.hash });
}
function onRoute({ keepScroll = false, hash = location.hash } = {}) {
  const prev = S.route;
  S.route = parseRoute();
  if (S.route.view === 'shop') S.query = queryFromUrl();
  if (S.route.view === 'product' && prev.id !== S.route.id) { S.image = 0; S.qty = 1; S.color = ''; }
  render();
  if (hash && hash.length > 1) { const el = document.getElementById(hash.slice(1)); if (el) { el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); return; } }
  if (!keepScroll) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  const h = $('#view h1'); if (h && prev.view !== S.route.view && !keepScroll) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}

// ---------- Rendering ----------
// The prerendered home tags are the defaults; each view replaces them so a
// product URL has its own title, description and canonical.
const metaEl = (sel, make) => document.head.querySelector(sel) || document.head.appendChild(make());
const HOME_META = { title: document.title, desc: document.querySelector('meta[name="description"]')?.content || '' };
function setMeta() {
  document.documentElement.lang = S.lang; document.documentElement.dir = L().dir;
  const v = S.route.view, p = v === 'product' && S.byId.get(S.route.id);
  const base = 'HIDRISSI', site = 'https://www.hidrissi.com';
  document.title = p ? `${p.name} — ${p.onRequest ? STRINGS[S.lang].m.onRequest : V.money(p.price, S.lang)} | ${base}`
    : v === 'shop' && S.query.kind === 'accessory' ? `${L().m.accTitle} — ${L().m.accLead} | ${base}`
    : v === 'shop' ? `${L().catalog.title} — ${L().catalog.lead} | ${base}`
    : v === 'checkout' ? `${L().checkout.title} | ${base}`
    : v === 'done' ? `${L().done.title} | ${base}` : HOME_META.title;
  const desc = p ? [text(p.shortDesc, S.lang), p.power, p.speed, p.range, p.onRequest ? STRINGS[S.lang].m.onRequest : V.money(p.price, S.lang)].filter(Boolean).join(' · ') : HOME_META.desc;
  metaEl('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' })).content = desc;
  metaEl('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })).href =
    site + (p ? V.productHref(p) : v === 'shop' ? (S.query.kind === 'accessory' ? '/?vue=accessoires' : '/?vue=boutique') : '/');
  metaEl('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' })).content =
    v === 'checkout' || v === 'done' ? 'noindex' : 'index, follow, max-image-preview:large';
  document.body.dataset.view = v;
}
function render() {
  setMeta();
  $('#site-header').innerHTML = V.header(S);
  $('#tabbar').innerHTML = V.tabbar(S);
  $('#site-footer').innerHTML = V.footer(S);
  const view = $('#view');
  if (!S.loaded) { view.innerHTML = `<div class="wrap page-pad loading" aria-busy="true"><span class="spin"></span>${L().loading}</div>`; return; }
  if (S.loadError) { view.innerHTML = `<div class="wrap page-pad empty"><p>${L().loadError}</p><button class="btn btn-ink" data-retry>${L().retry}</button></div>`; return; }
  const r = S.route;
  view.innerHTML = r.view === 'shop' ? V.catalog(S) : r.view === 'product' ? V.product(S, S.byId.get(r.id)) : r.view === 'checkout' ? V.checkout(S) : r.view === 'done' ? V.confirmation(S) : V.home(S);
  renderCart();
  observeReveals();
}
function renderCart() { $('#cart-panel').innerHTML = V.cartDrawer(S); const c = $('[data-cart-count]'); if (c) { const n = Cart.validate(S.cart, S.byId).count; c.textContent = n; c.classList.toggle('zero', !n); } }
function patchShop() {
  const y = scrollY; $('#site-header').innerHTML = V.header(S); $('#view').innerHTML = V.catalog(S); observeReveals(); window.scrollTo(0, y);
  if (document.body.classList.contains('filters-open')) document.body.classList.add('filters-open');
}

// ---------- Data ----------
async function load() {
  S.loaded = false; S.loadError = false; render();
  try {
    const r = await fetch('/data/products.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    S.products = normalizeCatalog(data);
    S.byId = new Map(S.products.map(p => [p.id, p]));
    if (data.waNumberDefault && S.wa === '212606555567') S.wa = String(data.waNumberDefault);
    S.loaded = true;
  } catch { S.loaded = true; S.loadError = true; }
  onRoute({ keepScroll: true });
}
fetch('/api/config', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(c => { if (c && /^\d{8,15}$/.test(c.waNumber || '')) { S.wa = c.waNumber; } }).catch(() => {});

// ---------- Shop interactions ----------
function setQuery(patch, { resetPage = true } = {}) {
  S.query = { ...S.query, ...patch, ...(resetPage ? { page: 1 } : {}) };
  history.replaceState({}, '', urlFromQuery(S.query));
  patchShop();
}
let searchTimer;

// ---------- Cart ----------
function addToCart(id, qty = 1, color = '') {
  const p = S.byId.get(id); if (!p || !p.inStock) return;
  const res = Cart.add(S.cart, id, qty, color);
  if (!res.ok) { toast(L().cart.maxLines, true); return; }
  S.cart = res.lines; Cart.save(store, S.cart);
  render_keep();
  toast(res.capped ? L().cart.max : L().cart.added, false, p);
  const badge = $('[data-cart-count]'); if (badge && !reduceMotion) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
}
function render_keep() { $('#site-header').innerHTML = V.header(S); $('#tabbar').innerHTML = V.tabbar(S); renderCart(); if (S.route.view === 'checkout') { const y = scrollY; $('#view').innerHTML = V.checkout(S); scrollTo(0, y); } }
function openPanel(id, focusSel) {
  const panel = $(id); panel.hidden = false; document.body.classList.add('locked');
  requestAnimationFrame(() => panel.classList.add('open'));
  lastFocus = document.activeElement;
  setTimeout(() => { const f = focusSel ? $(focusSel, panel) : panel.querySelector('button, a, input'); f && f.focus(); }, 30);
}
function closePanel(id) {
  const panel = $(id); if (panel.hidden) return; panel.classList.remove('open'); document.body.classList.remove('locked');
  setTimeout(() => { panel.hidden = true; }, reduceMotion ? 0 : 260);
  lastFocus && lastFocus.focus && lastFocus.focus();
}
let lastFocus = null;

let toastTimer;
function toast(msg, warn = false, p = null) {
  const el = $('#toast');
  el.innerHTML = `${p && p.images[0] ? `<img src="${V.esc(p.images[0].thumb)}" alt="" width="40" height="50">` : ''}<span>${V.esc(msg)}${p ? `<small class="mono">${V.esc(p.name)}</small>` : ''}</span>${!warn ? `<button type="button" class="link" data-open-cart>${V.esc(L().cart.view)}</button>` : ''}`;
  el.className = 'toast show' + (warn ? ' warn' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

// ---------- Search ----------
function renderSearch() {
  S.suggestions = suggest(S.products, S.searchTerm);
  $('#search-results').innerHTML = V.searchResults(S, S.suggestions);
  const input = $('#search-input');
  input.setAttribute('aria-expanded', S.suggestions.length ? 'true' : 'false');
  if (S.searchIndex >= 0) input.setAttribute('aria-activedescendant', 'opt-' + S.searchIndex); else input.removeAttribute('aria-activedescendant');
}
function pickSuggestion(i) {
  const it = S.suggestions[i]; closePanel('#search');
  if (!it) return go(urlFromQuery({ ...DEFAULT_QUERY, kind: 'all', q: S.searchTerm }));
  if (it.type === 'model') go(V.productHref({ id: it.id })); else go(urlFromQuery({ ...DEFAULT_QUERY, kind: 'all', brands: [it.label] }));
}

// ---------- Gallery & lightbox ----------
function showImage(i) {
  const p = S.byId.get(S.route.id); if (!p || !p.images.length) return;
  S.image = (i + p.images.length) % p.images.length;
  document.querySelectorAll('.slide').forEach((el, k) => { el.classList.toggle('on', k === S.image); el.toggleAttribute('aria-hidden', k !== S.image); });
  document.querySelectorAll('.thumb').forEach((el, k) => { el.classList.toggle('on', k === S.image); k === S.image ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'); });
  const c = $('.counter'); if (c) c.textContent = L().product.photo(S.image + 1, p.images.length);
  const active = $('.thumb.on'); active && active.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  if ($('#lightbox').classList.contains('open')) lightboxImage();
}
function lightboxImage() {
  const p = S.byId.get(S.route.id); const im = p.images[S.image];
  const box = $('#lightbox'); const img = $('img', box);
  box.classList.remove('zoomed'); img.style.transformOrigin = '';
  box.classList.add('busy'); img.onload = () => box.classList.remove('busy'); img.onerror = () => { box.classList.remove('busy'); };
  img.src = im.display; img.alt = p.name + ' — ' + (S.image + 1);
  $('.lb-count', box).textContent = L().product.photo(S.image + 1, p.images.length);
}
function openLightbox() { lightboxImage(); openPanel('#lightbox', '.lb-close'); }

// Touch swipe on the product stage and the lightbox (horizontal only; small moves ignored).
let touchX = null, touchY = null;
document.addEventListener('touchstart', e => { if (e.target.closest('[data-stage], #lightbox')) { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; } }, { passive: true });
document.addEventListener('touchend', e => {
  if (touchX == null) return; const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY; touchX = null;
  if ($('#lightbox').classList.contains('zoomed')) return;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) showImage(S.image + ((dx < 0) === (L().dir === 'ltr') ? 1 : -1));
}, { passive: true });

// ---------- Checkout ----------
const PHONE = /^[+\d][\d\s().-]{7,19}$/;
function validateForm(f) {
  const C = L().checkout, e = {};
  if (!f.name.trim()) e.name = C.errName;
  if (!PHONE.test(f.phone.trim())) e.phone = C.errPhone;
  if (!f.city) e.city = C.errCity;
  if (!f.address.trim()) e.address = C.errAddress;
  return e;
}
async function submitOrder(form) {
  if (S.submitting) return;
  const fd = new FormData(form);
  S.form = { name: fd.get('name') || '', phone: fd.get('phone') || '', city: fd.get('city') || '', address: fd.get('address') || '', note: fd.get('note') || '' };
  S.errors = validateForm(S.form); S.orderError = '';
  const c = Cart.validate(S.cart, S.byId);
  if (c.unavailable.length) S.orderError = L().checkout.errStock;
  if (Object.keys(S.errors).length || S.orderError || !c.valid.length) { rerenderCheckout(); const bad = $('[aria-invalid="true"], .alert'); bad && bad.focus(); return; }
  // Keep one request ID per identical order so retries cannot create duplicates.
  const items = c.valid.map(l => ({ id: l.product.id, product: l.product.name, qty: l.qty, ...(l.color ? { color: l.color } : {}) }));
  const print = JSON.stringify([S.form, items, S.lang]);
  if (S.orderPrint !== print) { S.orderPrint = print; S.orderId = Date.now() + '-' + crypto.randomUUID(); }
  S.submitting = true; rerenderCheckout();
  try {
    const res = await fetch('/api/order', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ ...S.form, items, product: items[0].product, qty: items[0].qty, lang: S.lang, hp: fd.get('hp') || '', orderId: S.orderId })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) throw new Error(body.error || 'order_failed');
    const ref = String(body.id || S.orderId).slice(-8).toUpperCase();
    const lines = c.valid.map(l => `• ${l.product.name}${l.color ? ' (' + l.color + ')' : ''} × ${l.qty} — ${V.money(l.lineTotal, S.lang)}`).join('\n');
    const msg = S.lang === 'ar'
      ? `مرحباً هدريسي،\nأؤكد طلبي رقم ${ref}:\n${lines}\nالمجموع: ${V.money(c.total, S.lang)}\nالاسم: ${S.form.name}\nالهاتف: ${S.form.phone}\nالمدينة: ${S.form.city}\nالعنوان: ${S.form.address}${S.form.note ? '\nملاحظة: ' + S.form.note : ''}`
      : `Bonjour HIDRISSI,\nJe confirme ma commande ${ref} :\n${lines}\nTotal : ${V.money(c.total, S.lang)}\nNom : ${S.form.name}\nTéléphone : ${S.form.phone}\nVille : ${S.form.city}\nAdresse : ${S.form.address}${S.form.note ? '\nNote : ' + S.form.note : ''}`;
    S.lastOrder = { ref, waLink: S.waLink(msg) };
    try { sessionStorage.setItem('hidrissi-last-order', JSON.stringify(S.lastOrder)); } catch {}
    S.cart = []; Cart.save(store, S.cart); S.submitting = false; S.orderPrint = ''; S.form = { name: '', phone: '', city: '', address: '', note: '' };
    go('/?vue=confirmation', { replace: true });
    const h = $('#done-title'); h && h.focus();
  } catch {
    S.submitting = false; S.orderError = L().checkout.errSend; rerenderCheckout(); const a = $('.alert'); a && a.focus();
  }
}
function rerenderCheckout() { const y = scrollY; $('#view').innerHTML = V.checkout(S); scrollTo(0, y); const a = $('.alert'); if (a) a.setAttribute('tabindex', '-1'); }

// ---------- Motion ----------
let io;
function observeReveals() {
  if (reduceMotion || !('IntersectionObserver' in window)) { document.querySelectorAll('.reveal').forEach(el => el.classList.add('in')); return; }
  io = io || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal:not(.in)').forEach(el => io.observe(el));
}
const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });

// ---------- Event delegation ----------
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-nav]');
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault(); closePanel('#cart'); closePanel('#search');
    const url = new URL(a.href);
    if (url.pathname + url.search === location.pathname + location.search && url.hash) { const el = document.getElementById(url.hash.slice(1)); el && el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); return; }
    go(a.getAttribute('href')); return;
  }
  const t = e.target.closest('button, a[data-scroll], [data-suggest]'); if (!t) return;
  const d = t.dataset;
  if (t.matches('a[data-scroll]')) { e.preventDefault(); const el = document.querySelector(t.getAttribute('href')); el && el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); return; }
  if ('add' in d) { e.preventDefault(); addToCart(d.add); return; }
  if ('addCurrent' in d) { addToCart(S.route.id, S.qty, S.color || (S.byId.get(S.route.id).colors[0] || '')); return; }
  if ('buyNow' in d) { addToCart(S.route.id, S.qty, S.color || (S.byId.get(S.route.id).colors[0] || '')); go('/?vue=commande'); return; }
  if ('pqty' in d) { S.qty = Math.min(Cart.MAX_QTY, Math.max(1, S.qty + Number(d.pqty))); document.querySelectorAll('.stepper output').forEach(o => { if (!o.closest('.drawer')) o.textContent = S.qty; }); return; }
  if ('openCart' in d) { closePanel('#search'); renderCart(); openPanel('#cart'); return; }
  if ('closeCart' in d) { closePanel('#cart'); return; }
  if ('qty' in d) { const line = S.cart.find(l => Cart.lineKey(l) === d.qty); if (line) { S.cart = Cart.setQty(S.cart, d.qty, line.qty + Number(d.delta)); Cart.save(store, S.cart); render_keep(); } return; }
  if ('remove' in d) { S.cart = Cart.remove(S.cart, d.remove); Cart.save(store, S.cart); render_keep(); return; }
  if ('openSearch' in d) { closePanel('#cart'); S.searchTerm = ''; S.searchIndex = -1; $('#search-input').value = ''; renderSearch(); openPanel('#search', '#search-input'); return; }
  if ('closeSearch' in d) { closePanel('#search'); return; }
  if ('suggest' in d) { pickSuggestion(Number(d.suggest)); return; }
  if ('lang' in d) { S.lang = S.lang === 'fr' ? 'ar' : 'fr'; try { store.setItem('hidrissi-lang', S.lang); } catch {} render(); $('#search [data-i18n-title]').textContent = L().search.title; $('#search-input').placeholder = L().search.placeholder; return; }
  if ('cat' in d) { setQuery({ category: d.cat }); return; }
  if ('more' in d) { setQuery({ page: S.query.page + 1 }, { resetPage: false }); return; }
  if ('reset' in d) { S.query = { ...DEFAULT_QUERY, min: {}, max: {}, brands: [], sort: S.query.sort, kind: S.query.kind }; history.replaceState({}, '', urlFromQuery(S.query)); patchShop(); return; }
  if ('unset' in d) {
    const k = d.unset, q = { ...S.query, min: { ...S.query.min }, max: { ...S.query.max } };
    if (k.startsWith('brand:')) q.brands = q.brands.filter(b => b !== k.slice(6));
    else if (k.startsWith('min:')) delete q.min[k.slice(4)]; else if (k.startsWith('max:')) delete q.max[k.slice(4)];
    else if (k === 'q') q.q = ''; else if (k === 'stock') q.inStockOnly = false; else if (k === 'collection') q.collection = 'all';
    else if (k === 'condition') q.condition = 'all'; else q[k] = null;
    setQuery(q); return;
  }
  if ('openFilters' in d) { document.body.classList.add('filters-open', 'locked'); lastFocus = t; setTimeout(() => { const f = $('.filters input'); f && f.focus(); }, 50); return; }
  if ('closeFilters' in d) { document.body.classList.remove('filters-open', 'locked'); lastFocus && lastFocus.focus(); return; }
  if ('img' in d) { showImage(S.image + Number(d.img)); return; }
  if ('goto' in d) { showImage(Number(d.goto)); return; }
  if ('zoom' in d) { openLightbox(); return; }
  if ('lbClose' in d) { closePanel('#lightbox'); return; }
  if ('lbStep' in d) { showImage(S.image + Number(d.lbStep)); return; }
  if ('retry' in d) { load(); return; }
});
// Click to zoom inside the lightbox, then pan with the pointer.
document.addEventListener('click', e => {
  const img = e.target.closest('#lightbox .lb-stage img'); if (!img) return;
  const box = $('#lightbox'), r = img.getBoundingClientRect();
  if (box.classList.toggle('zoomed')) img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
});
document.addEventListener('pointermove', e => {
  const box = $('#lightbox'); if (!box.classList.contains('zoomed') || e.pointerType === 'touch') return;
  const img = $('.lb-stage img', box), r = $('.lb-stage', box).getBoundingClientRect();
  img.style.transformOrigin = `${Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100))}% ${Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100))}%`;
});
// Main photo click opens the zoom view.
document.addEventListener('click', e => { if (e.target.closest('.slide.on img')) openLightbox(); });

document.addEventListener('change', e => {
  const el = e.target, d = el.dataset;
  if ('sort' in d) setQuery({ sort: el.value });
  else if ('stock' in d) setQuery({ inStockOnly: el.checked });
  else if ('brand' in d) setQuery({ brands: el.checked ? [...S.query.brands, d.brand] : S.query.brands.filter(b => b !== d.brand) });
  else if ('price' in d) setQuery({ [d.price === 'min' ? 'priceMin' : 'priceMax']: el.value === '' ? null : Math.max(0, +el.value) });
  else if ('spec' in d) { const side = d.bound === 'min' ? 'min' : 'max'; const obj = { ...S.query[side] }; if (el.value === '') delete obj[d.spec]; else obj[d.spec] = +el.value; setQuery({ [side]: obj }); }
  else if ('condition' in d) setQuery({ condition: d.condition });
  else if ('color' in d) S.color = el.value;
  else if (el.closest('[data-checkout]') && S.errors[el.name]) { S.errors = { ...S.errors }; delete S.errors[el.name]; el.removeAttribute('aria-invalid'); el.closest('.field').classList.remove('bad'); const m = el.closest('.field').querySelector('.err'); m && m.remove(); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if ('shopSearch' in el.dataset) { clearTimeout(searchTimer); searchTimer = setTimeout(() => { const pos = el.selectionStart; setQuery({ q: el.value.trim() }); const n = $('[data-shop-search]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 220); }
  if (el.id === 'search-input') { S.searchTerm = el.value; S.searchIndex = -1; renderSearch(); }
  if (el.closest('[data-checkout]') && el.name in S.form) S.form[el.name] = el.value;
});
document.addEventListener('submit', e => {
  if (e.target.matches('[data-checkout]')) { e.preventDefault(); submitOrder(e.target); }
  if (e.target.id === 'search-form') { e.preventDefault(); pickSuggestion(S.searchIndex); }
});
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === '/' && !typing) { e.preventDefault(); $('[data-open-search]').click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('[data-open-search]').click(); return; }
  if (e.key === 'Escape') {
    if ($('#lightbox').classList.contains('open')) closePanel('#lightbox');
    else if (!$('#search').hidden) closePanel('#search');
    else if (!$('#cart').hidden) closePanel('#cart');
    else if (document.body.classList.contains('filters-open')) { document.body.classList.remove('filters-open', 'locked'); }
    return;
  }
  if (document.activeElement.id === 'search-input' && S.suggestions.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault(); const n = S.suggestions.length, i = S.searchIndex;
    S.searchIndex = e.key === 'ArrowDown' ? (i + 1 >= n ? -1 : i + 1) : (i - 1 < -1 ? n - 1 : i - 1);
    renderSearch(); return;
  }
  if (S.route.view === 'product' && !typing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (e.target.closest('.gallery') || $('#lightbox').classList.contains('open'))) {
    showImage(S.image + ((e.key === 'ArrowRight') === (L().dir === 'ltr') ? 1 : -1));
  }
  // Focus trap inside open dialogs.
  if (e.key === 'Tab') {
    const open = ['#lightbox', '#search', '#cart'].map(id => $(id)).find(p => !p.hidden) || (document.body.classList.contains('filters-open') && $('.filters'));
    if (!open) return;
    const f = [...open.querySelectorAll('a[href], button:not([disabled]), input, select, textarea')].filter(x => x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});
document.addEventListener('click', e => { if (e.target.matches('.scrim')) { closePanel('#cart'); closePanel('#search'); document.body.classList.remove('filters-open', 'locked'); } });
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && !e.target.dataset.failed) { e.target.dataset.failed = '1'; e.target.closest('.plate, .slide, .line-img, .tile-img, .cat-img')?.classList.add('img-failed'); } }, true);
addEventListener('popstate', () => onRoute({ keepScroll: false }));
addEventListener('storage', e => { if (e.key === 'hidrissi-cart-v1') { S.cart = Cart.load(store); render_keep(); } });

onScroll();
load();
