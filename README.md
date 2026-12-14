# Pasipoti — passport & visa photo maker

Make a compliant passport, visa or ID photo from a selfie, entirely in the browser. *Pasipoti* is Swahili for passport.

- **Automatic**: finds the face, straightens head tilt, crops to the exact size and head height for the chosen document, and replaces the background.
- **Checked**: head size, position, eye line, head turn, eyes open (blink + eye-aspect-ratio), gaze, neutral expression, glasses (frame detection plus a one-tap question for thin or rimless frames, judged against each document's glasses rule), lighting, sharpness, resolution, background and other people in the photo.
- **Ready to use**: digital JPEGs sized for online portals (pixel size and KB limits, e.g. DS-160 ≤ 240 KB), a 300 DPI single photo, print sheets (4×6 in, A4, Letter) as JPG or true-size PDF, and direct printing.
- **Private**: MediaPipe models run on the device. Photos are never uploaded, and a Content-Security-Policy limits the page to its own origin. This also blocks MediaPipe's built-in usage logging. A service worker caches the engine, so later visits are fast and work on weak connections.
- **11 languages**: English, 中文, हिन्दी, Español, Français, العربية (RTL), বাংলা, Português, Русский, اردو (RTL) and Kiswahili. Each language has its own URLs (`/fr/…`), linked with hreflang in each page and in the sitemap. A flag menu switches language, and visitors whose browser prefers another language get a gentle suggestion, never a forced redirect.
- **Built for search and AI assistants**: 441 pre-rendered pages (40 per language, one per document plus a size table) with unique copy, requirement tables, FAQ / HowTo / Breadcrumb / WebApplication JSON-LD, canonical and Open Graph tags, `sitemap.xml`, a `robots.txt` that welcomes AI crawlers, and `llms.txt`.

## Documents

36 documents across Africa, the Americas, Europe, Asia, the Middle East and Oceania, plus generic sizes (35×45 mm, 2×2 in, 5×5 cm, 4×6 cm, 3×4 cm). They are all defined in [`src/data/documents.js`](src/data/documents.js). Each entry links its official source.

To add a document, add one object to `RAW` in that file. Its page, sitemap entry, picker option and `llms.txt` line are generated automatically.

## Translations

Strings live in `src/i18n/<lang>.js`; English (`en.js`) is the source. Country names come from the browser's built-in `Intl.DisplayNames`. `npm run check:i18n` fails if a language is missing a key or breaks a `{placeholder}`, and it runs before every build. To add a language, add it to `src/i18n/langs.js`, create its dictionary, and register it in `src/main.js` and `scripts/pages.mjs`.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/ with every page pre-rendered
npm run preview
```

Requires Node 20+. The MediaPipe wasm runtime is copied from `node_modules` into `public/wasm` automatically. The models are kept in `public/models` (Apache-2.0, from Google MediaPipe).

## Deploy

Every push to `main` builds and deploys to GitHub Pages using `.github/workflows/deploy.yml`.

**Custom domain**: add a `CNAME` file in `public/` and set these repository variables (Settings → Secrets and variables → Actions → Variables):

| Variable | Example |
|---|---|
| `BASE_PATH` | `/` |
| `SITE_URL` | `https://pasipoti.com` |

The site is static, so it also runs on Netlify, Vercel or Cloudflare Pages: build with `npm run build` and publish `dist/` (set `BASE_PATH=/` and `SITE_URL`).

## Project layout

```
index.html               page template (tool + placeholders filled per page)
scripts/pages.mjs        SEO pages, JSON-LD, sitemap, robots, llms.txt
src/data/documents.js    photo specifications database
src/engine/vision.js     MediaPipe face landmarks + person segmentation
src/engine/geometry.js   crown/chin measurement, auto-crop transform
src/engine/mask.js       keeps the main person, fills small holes
src/engine/checks.js     compliance checks
src/engine/render.js     compositing, JPEG size fitting, DPI, print sheets, PDF
src/ui/                  editor, document picker, camera, specimen
```

## Payments

Making and checking a photo is free. Downloading costs **$5** (digital file + single photo) or **$10** (print pack: everything, plus print sheets, PDF and printing). The on-screen preview is watermarked until purchase. One purchase covers retakes and re-downloads for 1 hour on that device.

- **Paystack** handles checkout (cards and Apple Pay, charged in KES — Kenyan shillings, so M-Pesa is offered too; set in `src/prices.js` and `worker/src/index.js`). The photo is never sent; checkout only sees the buyer's email and card.
- **`worker/`** is a Cloudflare Worker that starts each transaction, so the price is set on the server, and verifies it with Paystack before a download unlocks. It refuses underpayment, the wrong currency, and requests from other sites. Tests: `node worker/test.mjs`.
- When the site is built **without** `PAY_API_URL`, payments are off: downloads stay free and the copy says "free".

### Turning payments on

1. **Cloudflare:** create a free account. Under *My Profile → API Tokens*, create a token from the **Edit Cloudflare Workers** template. Copy your **Account ID** from the dashboard sidebar.
2. **GitHub → Settings → Secrets and variables → Actions → Secrets**, add:
   - `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
   - `PAYSTACK_SECRET_KEY`: start with your **test** key (`sk_test_…`)
3. **Actions → Deploy payment server → Run workflow.** The log shows the server URL, e.g. `https://pasipoti-pay.<you>.workers.dev`.
4. **Settings → Secrets and variables → Actions → Variables**: add `PAY_API_URL` with that URL. Then re-run **Deploy to GitHub Pages**.
5. Test a purchase with a [Paystack test card](https://paystack.com/docs/payments/test-payments/). Then replace the secret with your **live** key (`sk_live_…`) and re-run the payment server workflow.
6. In the Paystack dashboard, the account charges in KES by default. To charge in USD instead, ask Paystack to enable USD, then change the currency and amounts in `src/prices.js` and `worker/src/index.js`.

On a custom domain, add it to `ALLOWED_ORIGINS` in `worker/wrangler.toml`.

## Next steps toward revenue

1. **Custom domain** (e.g. `.com` or `.co.ke`), then submit the sitemap in Google Search Console and Bing Webmaster Tools.
2. **More paid options**: a human expert review, printed photos delivered in Nairobi, family or agency bundles, or KES pricing so M-Pesa can be offered.
3. **More documents**: Uganda, Tanzania, Rwanda, Ethiopia, Egypt, Ireland, New Zealand, Brazil, Mexico. Check every spec against an official source.
4. **Content**: guides for common rejections ("eCitizen photo rejected", "DS-160 photo failed") that link to the tool.

## Disclaimer

Not affiliated with any government. Specifications come from official sources and change over time. Officials decide whether a photo is accepted.
