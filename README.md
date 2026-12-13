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

## Next steps toward revenue

1. **Custom domain** (e.g. `.com` or `.co.ke`), then submit the sitemap in Google Search Console and Bing Webmaster Tools.
2. **Paid extras**, while keeping the basic download free: a human expert review ("verified by a person within 1 hour"), printed photos delivered by courier in Nairobi, or a bundle for families or agencies. Paystack (M-Pesa and cards) and Stripe both have hosted checkouts that work with a static site.
3. **More documents**: Uganda, Tanzania, Rwanda, Ethiopia, Egypt, Ireland, New Zealand, Brazil, Mexico. Check every spec against an official source.
4. **Content**: guides for common rejections ("eCitizen photo rejected", "DS-160 photo failed") that link to the tool.

## Disclaimer

Not affiliated with any government. Specifications come from official sources and change over time. Officials decide whether a photo is accepted.
