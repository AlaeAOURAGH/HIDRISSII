# HIDRISSI — Catalogue trottinettes électriques (FR / AR)

## CMS et publication

Le catalogue modifiable est désormais `data/products.json`. Consultez `README-CMS.md` pour installer `/admin`, connecter GitHub et configurer Cloudflare Pages ou Netlify. `README-ADMIN.md` contient les instructions du propriétaire. Lancez `npm run build` et publiez `dist/`. Le fichier `products.json` à la racine est généré pour compatibilité ; les instructions historiques ci-dessous décrivent l'ancien pipeline d'import des photos, qui ne doit pas remplacer les modifications CMS.

Bilingual (French / Arabic, RTL) electric-scooter catalog for HIDRISSI (Morocco).
No online payment: orders go through WhatsApp with cash on delivery. Every order
is also captured server-side (Google Sheet) so no lead is lost.

## What ships

```
store/                Storefront (vanilla ES modules, no framework, no CDN runtime)
  catalog.js          Catalog engine: normalization, filters, facets, sort, search, pagination
  cart.js             Cart (localStorage) — limits match the order API (5 models, 3 per model)
  views.js            HTML views shared by the browser and the build-time prerender
  app.js              Routing (?modele=, ?vue=boutique|commande|confirmation), events, checkout
  i18n.js             All copy, French + Arabic (RTL). Only claims the business can verify.
  store.css           Design system ("Ink & Current"): tokens, layout, components, RTL
  index.template.html Page shell; scripts/build-store.mjs fills in SEO, JSON-LD and the home page
data/catalogue.json   Product entries edited by the CMS (/admin)            ← edit this
data/products.json    Catalog envelope (WhatsApp number, metadata)
img/, uploads/        Product photos; build generates responsive WebP in dist/media/
assets/               Logos, hero photo, og-cover.jpg
api/order-new.js      POST /api/order → validates, re-prices server-side, stores in Vercel Blob
api/orders.js         Private order list for /admin/orders (GitHub-token protected)
admin/                Sveltia CMS + order dashboard
scripts/build.js      npm run build → dist/
```

The storefront reads `/data/products.json` at runtime, so every CMS change
(price, stock, photos, new model) appears after the next build with no code
change. Optional product fields the storefront understands when present:
`old_price`, `colors`, `battery`, `weight`, `charge_time`, `condition`
(`new` / `used` / `refurbished`), `featured`, `added_at`. Filters for a spec
only appear once at least two models have that value.

The older design source (`*.dc.html`, root CSS, `support.js`, root
`index.html`) is no longer deployed; it stays for the photo-ingest scripts.

## Image pipeline

Source photos are HEIC (many with a misleading `.jpg` extension) and multi-MB
JPEGs at 3024×4032. They are converted **once, at ingest** — never in the browser
(libheif was removed). 293 MB → ~16 MB.

```bash
npm install
npm run build:images        # convert uploads/ → img/*.webp, regenerate products.json
FORCE=1 npm run build:images # force reconvert everything
```

`sharp` can't decode HEIC (its prebuilt binary omits the HEVC plugin), so HEIC
bytes go through `heic-convert` first, then `sharp` for the resize + WebP encode.
Every `<img>` gets explicit `width`/`height` + `loading="lazy"` to prevent layout
shift; the aspect-ratio wrappers keep the grid stable.

### Editing the catalog

Use `/admin` (see `README-ADMIN.md`). Every model, price, stock flag and
photo comes from `data/catalogue.json`; `npm run build` validates it (unique
IDs, valid prices, existing images) and regenerates `dist/`.

## Order capture

On submit the client fires `POST /api/order` (fire-and-forget, `keepalive`) **then**
opens the pre-filled `wa.me` link. The lead is stored even if the customer never
hits send in WhatsApp.

`/api/order` appends a row to a Google Sheet: `timestamp, name, phone, city,
product, qty, price, address, note, lang`. Spam protection: a hidden honeypot
field + a per-IP rate limit (6 / 10 min).

### Google Sheet setup

1. Google Cloud Console → new project → enable **Google Sheets API**.
2. Create a **Service Account**, add a **JSON key**.
3. Create a Google Sheet, tab named **Orders**, header row:
   `timestamp | name | phone | city | product | qty | price | address | note | lang`.
4. Share the sheet with the service account's `client_email` (Editor).
5. Set env vars (below) from the JSON key + the sheet ID.

If the Google env vars are absent, `/api/order` logs the lead to the function
console and returns without crashing — the WhatsApp hand-off still works.

## Environment variables

See `.env.example`. Set these in **Vercel → Settings → Environment Variables**
(and in `.env.local` for `vercel dev`):

| Var | Purpose |
|-----|---------|
| `WA_NUMBER` | WhatsApp number (country code, no `+`). Served via `/api/config`. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Service account `client_email`. |
| `GOOGLE_PRIVATE_KEY` | Service account private key (keep the `\n`). |
| `GOOGLE_SHEET_ID` | ID from the sheet URL. |
| `GOOGLE_SHEET_RANGE` | Optional, default `Orders!A:J`. |

## Deploy (Vercel)

```bash
npm i -g vercel
vercel            # first run links the project
vercel --prod
```

Zero-config: static files serve from the repo root, `api/*.js` become serverless
functions. Then add a **custom domain** (e.g. `hidrissi.ma`) in the Vercel
dashboard — SSL is automatic.

## SEO / Analytics

- `scripts/build-store.mjs` writes the `<title>`, description, canonical, Open
  Graph tags, `Store` + `Product` JSON-LD (price and stock from the catalog),
  a prerendered home page and a no-JS product list into `dist/index.html`.
- Analytics are inert until configured: edit the IDs in the
  `window.HIDRISSI_ANALYTICS = { ga4: 'G-XXXX…', metaPixel: 'XXXX…' }` line in
  `store/index.template.html`. They only load once the `X` placeholders are replaced.

## Local preview

```bash
npm install
npm run build              # → dist/
npm test                   # order API, cart, catalog engine, views, image pipeline
vercel dev                 # full stack incl. /api routes  (needs env in .env.local)
# or static-only (orders will show the "could not be saved" message):
npx serve dist
```
