// Builds dist/index.html for the storefront: prerenders the home page with the
// same view code the browser uses (fast first paint, crawlable content), and
// injects SEO metadata, Product structured data and a no-JS product list.
// Input: dist/data/products.json (written by scripts/build.js, with image variants).
import { readFile, writeFile, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeCatalog } from '../store/catalog.js';
import { STRINGS } from '../store/i18n.js';
import * as V from '../store/views.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.hidrissi.com';
const data = JSON.parse(await readFile(path.join(ROOT, 'dist/data/products.json'), 'utf8'));
const products = normalizeCatalog(data);
const state = {
  lang: 'fr', products, byId: new Map(products.map(p => [p.id, p])), cart: [], route: { view: 'home' },
  waLink: msg => 'https://wa.me/' + (data.waNumberDefault || '212660895187') + '?text=' + encodeURIComponent(msg)
};

const esc = V.esc;
const inStock = products.filter(p => p.inStock);
const prices = (inStock.length ? inStock : products).map(p => p.price).filter(Boolean);
const min = Math.min(...prices), max = Math.max(...prices);
const dh = n => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0,]/g, ' ');
const title = `Trottinette & scooter électrique Maroc — dès ${dh(min)} dh | HIDRISSI`;
const desc = `${inStock.length} trottinettes et scooters électriques en stock, de ${dh(min)} à ${dh(max)} dh. Livraison offerte partout au Maroc, paiement à la livraison, garantie 12 mois, atelier et SAV.`;
const brands = [...new Set(products.map(p => p.brand))].filter(Boolean).slice(0, 8).join(', ');

const seo = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="keywords" content="trottinette électrique Maroc, scooter électrique Maroc, trottinette électrique Rabat, trottinette électrique Casablanca, paiement à la livraison, ${esc(brands)}">
<link rel="canonical" href="${SITE}/">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="icon" type="image/svg+xml" href="/assets/hidrissi-mark.svg?v=scooter1">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/hidrissi-mark-32.png?v=scooter1">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/hidrissi-mark-180.png?v=scooter1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="HIDRISSI">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/assets/og-cover.jpg">
<meta property="og:url" content="${SITE}/">
<meta property="og:locale" content="fr_MA"><meta property="og:locale:alternate" content="ar_MA">
<meta name="twitter:card" content="summary_large_image">`;

const abs = src => SITE + encodeURI(src);
const graph = [
  { '@type': 'Store', '@id': SITE + '/#store', name: 'HIDRISSI', url: SITE + '/', image: SITE + '/assets/og-cover.jpg', logo: SITE + '/assets/icon-512.png', address: { '@type': 'PostalAddress', addressLocality: 'Aïn Aouda', addressRegion: 'Rabat-Salé-Kénitra', addressCountry: 'MA' }, currenciesAccepted: 'MAD', paymentAccepted: 'Cash' },
  ...products.map(p => ({
    '@type': 'Product', '@id': SITE + '/?modele=' + encodeURIComponent(p.id), name: p.name,
    description: (p.desc && p.desc.fr) || (p.shortDesc && p.shortDesc.fr) || `${p.name} — trottinette électrique ${p.brand}`,
    image: p.images.slice(0, 4).map(im => abs(im.src)), brand: { '@type': 'Brand', name: p.brand || 'HIDRISSI' },
    ...(p.onRequest ? {} : { offers: { '@type': 'Offer', priceCurrency: 'MAD', price: p.price, availability: 'https://schema.org/' + (p.inStock ? 'InStock' : 'OutOfStock'), url: SITE + '/?modele=' + encodeURIComponent(p.id), seller: { '@id': SITE + '/#store' } } })
  }))
];
const jsonld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
const noscript = `<noscript><section class="wrap page-pad"><h2>${esc(STRINGS.fr.catalog.title)}</h2><ul>${products.map(p => `<li><a href="/?modele=${encodeURIComponent(p.id)}">${esc(p.name)}</a> — ${p.inStock ? dh(p.price) + ' dh' : p.onRequest ? 'Prix sur demande' : 'Rupture de stock'} · ${esc(p.power)} · ${esc(p.range)}</li>`).join('')}</ul><p>WhatsApp : +${esc(data.waNumberDefault || '212660895187')}</p></section></noscript>`;

const build = Date.now().toString(36);
let html = await readFile(path.join(ROOT, 'store/index.template.html'), 'utf8');
const put = (marker, value) => { if (!html.includes(marker)) throw new Error('template marker missing: ' + marker); html = html.replace(marker, () => value); };
put('<!--SEO-->', seo);
put('<!--JSONLD-->', jsonld);
put('<!--HEADER-->', V.header(state));
put('<!--VIEW-->', V.home(state));
put('<!--FOOTER-->', V.footer(state));
put('<!--TABBAR-->', V.tabbar(state));
put('<!--NOSCRIPT-->', noscript);
html = html.replaceAll('__BUILD__', build);

await mkdir(path.join(ROOT, 'dist'), { recursive: true });
await writeFile(path.join(ROOT, 'dist/index.html'), html);
await cp(path.join(ROOT, 'store'), path.join(ROOT, 'dist/store'), { recursive: true, filter: src => !src.endsWith('.template.html') });
// Sitemap and robots follow the live domain and list every model page.
const urls = ['/', '/?vue=boutique', ...(products.some(p => p.kind === 'accessory') ? ['/?vue=accessoires'] : []), ...products.map(p => '/?modele=' + encodeURIComponent(p.id))];
const xmlEsc = s => s.replace(/&/g, '&amp;');
await writeFile(path.join(ROOT, 'dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${xmlEsc(SITE + u)}</loc><changefreq>weekly</changefreq><priority>${u === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`);
await writeFile(path.join(ROOT, 'dist/robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Storefront: ${products.length} products (${inStock.length} in stock), ${(html.length / 1024).toFixed(0)} KB index.html`);
