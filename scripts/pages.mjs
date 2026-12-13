// Builds every pre-rendered page (HTML head + content) from the documents database.
import { DOCUMENTS, BY_SLUG, REGIONS, sizeLabel, fmtMM, flag } from '../src/data/documents.js';

export const SITE_NAME = 'Pasipoti';
export const SITE_URL = (process.env.SITE_URL || 'https://douglasmbura.github.io/pasipoti').replace(/\/$/, '');
const TODAY = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const px = (mm) => Math.round((mm / 25.4) * 300);
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

function head({ title, description, path, noindex, jsonld = [] }) {
  const url = `${SITE_URL}/${path}`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    noindex ? '<meta name="robots" content="noindex" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og.png" />`,
    ...jsonld.map(ld),
  ].join('\n  ');
}

const APP_LD = {
  '@context': 'https://schema.org', '@type': 'WebApplication', name: `${SITE_NAME} passport photo maker`,
  url: `${SITE_URL}/`, applicationCategory: 'PhotographyApplication', operatingSystem: 'Any (runs in the browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  featureList: ['Automatic face detection and cropping', 'Background removal', 'Compliance check', 'Print sheets (4×6, A4, Letter)', 'Digital files sized for online applications', 'Works offline after first load; photos never leave the device'],
};

function crumbs(items) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}/${path}` })),
  };
}

const steps = `
  <ol class="steps">
    <li><h3>Choose your document</h3><p>Pick the country and document. We load the exact size, head height and background it needs.</p></li>
    <li><h3>Add a photo</h3><p>Upload a photo or use your camera. We find your face, straighten it, crop it to size and replace the background.</p></li>
    <li><h3>Check and download</h3><p>See what passes and what to fix, then download a file for online forms or a sheet to print at any photo shop.</p></li>
  </ol>`;

const privacy = `
  <div class="privacy-band">
    <h2>Your face stays on your phone</h2>
    <p>Every step — face detection, cropping, background removal — runs inside your browser. Your photo is never uploaded, stored or seen by anyone. You can even switch to airplane mode after the page loads.</p>
  </div>`;

function docIndex(filter = () => true, base) {
  return `<div class="doc-index">${REGIONS.map((r) => {
    const items = DOCUMENTS.filter((d) => d.region === r && filter(d));
    if (!items.length) return '';
    return `<div><h3>${esc(r)}</h3><ul>${items.map((d) => `<li><a href="${base}${d.slug}/"><span class="dl-name">${flag(d.iso)} ${esc(d.title)}</span><span class="dl-size">${esc(sizeLabel(d))}</span></a></li>`).join('')}</ul></div>`;
  }).join('')}</div>`;
}

function faqBlock(qas) {
  return {
    html: `<div class="faq">${qas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`,
    ld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  };
}

/* ——— Home ——— */
function homePage(base) {
  const faq = faqBlock([
    ['Is this passport photo maker free?', 'Yes. Making, checking and downloading your photo is free, with no watermark and no sign-up.'],
    ['Is my photo uploaded anywhere?', 'No. The face detection and background removal run on your own device, in your browser. Your photo is never sent to a server.'],
    ['Will my photo be accepted?', 'The tool sets the exact size, head height and background for your document and checks pose, expression, lighting and sharpness. Officials make the final decision, so follow the tips shown and check the official requirements linked on each page.'],
    ['How do I print passport photos at home or at a shop?', 'Download the print sheet (4×6 in, A4 or Letter) as a JPG or PDF and print it at 100% scale ("actual size"). A 4×6 in print at a pharmacy or photo shop gives you several photos for very little.'],
    ['What is the standard passport photo size?', 'Most countries use 35 × 45 mm (the ICAO standard). The United States, India e-Visa and some others use 2 × 2 inches (51 × 51 mm). Kenya uses 50 × 50 mm.'],
    ['Can I take the photo with my phone?', 'Yes. Stand in front of a plain wall facing a window, ask someone to hold the phone at eye level about 1–1.5 m away, and keep a neutral expression with both eyes open.'],
  ]);
  return {
    path: '', doc: '35x45-mm-photo',
    title: 'Free Passport Photo Maker — Passport & Visa Photos Online | Pasipoti',
    description: 'Make a passport, visa or ID photo from a selfie in seconds. Correct size for 30+ documents (Kenya, US, UK, Schengen, Nigeria…), background removal, compliance check and print sheets. Free and private.',
    h1: `<h1 id="page-h1">Passport photos that pass, made on your phone</h1><p class="lede">Pick your document, add a selfie, and get a correctly sized photo with a clean background — checked against the rules and ready to upload or print.</p>`,
    content: `
      <section id="how"><h2>How it works</h2>${steps}</section>
      <section><h2>Photo sizes by country</h2><p class="prose">Each document has its own rules. Choose yours to see the exact requirements and make your photo.</p>${docIndex(() => true, base)}</section>
      <section>${privacy}</section>
      <section><h2>Common questions</h2>${faq.html}</section>`,
    jsonld: [APP_LD, faq.ld,
      { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/` },
      { '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/apple-touch-icon.png` }],
  };
}

/* ——— Document pages ——— */
function docPage(d, base) {
  const size = sizeLabel(d);
  const bgNames = d.bgOptions.map((b) => b.name.toLowerCase()).join(' or ');
  const headTxt = d.headGiven ? `${fmtMM(d.head[0])}–${fmtMM(d.head[1])} mm from chin to top of head` : 'About 60–70% of the photo height';
  const digital = d.digital;
  const rows = [
    ['Photo size', size],
    ['Size in pixels (300 DPI)', `${px(d.w)} × ${px(d.h)} px`],
    ['Head height', headTxt],
    d.eyes && ['Eye position', `${fmtMM(d.eyes[0])}–${fmtMM(d.eyes[1])} mm from the bottom of the photo`],
    ['Background', `Plain ${bgNames}, no shadows or patterns`],
    digital && ['Online upload', `${digital.w} × ${digital.h} px JPEG${digital.maxKB < 5000 ? `, up to ${digital.maxKB} KB` : ''}${digital.minKB ? `, at least ${digital.minKB} KB` : ''}`],
    d.printQty > 0 && ['Printed copies', `${d.printQty}`],
    ['Expression', 'Neutral, mouth closed, both eyes open and looking at the camera'],
    d.glasses && ['Glasses', d.glasses],
  ].filter(Boolean);

  const name = d.generic ? d.doc : d.title;
  const intro = d.generic
    ? `Make a ${size} photo from any picture. Choose the background, check the head size and download a file for printing or online use.`
    : `Make a ${size} ${d.title.replace(/ photo$/, '')} photo with a ${bgNames} background from any selfie. We check it against the official rules${digital ? ', size the file for online upload' : ''} and lay it out for printing.`;

  const qas = [
    [`What size is a ${name.replace(/ photo$/, '')} photo?`, `${size}${d.headGiven ? `, with the head measuring ${headTxt}` : ''}. At 300 DPI that is ${px(d.w)} × ${px(d.h)} pixels.`],
    [`What background colour is needed?`, `A plain ${bgNames} background with no shadows, patterns or objects. The tool replaces your background automatically.`],
  ];
  if (d.glasses) qas.push(['Can I wear glasses?', d.glasses]);
  if (digital) qas.push([`What photo size do I need for the online application?`, `${digital.label}: ${digital.w} × ${digital.h} pixels, JPEG${digital.maxKB < 5000 ? `, ${digital.maxKB} KB or smaller` : ''}. Use "Download JPG" under "For online applications" — the file is sized automatically.`]);
  qas.push(['Can I take this photo at home with my phone?', `Yes. Stand about half a metre in front of a plain light wall, face a window so your face is evenly lit, and have someone hold the phone at eye level about 1–1.5 m away. Keep a neutral expression and look straight at the camera.`]);
  if (d.printQty) qas.push(['How do I print it?', `Download the print sheet as JPG or PDF and print it at 100% scale (actual size) on 4×6 in photo paper or A4. Cut along the guide lines — you need ${d.printQty}.`]);
  qas.push(['Is it free and private?', 'Yes. The photo is made on your device and never uploaded. There is no watermark and no sign-up.']);
  const faq = faqBlock(qas);

  const related = DOCUMENTS.filter((x) => x.slug !== d.slug && (x.country === d.country || (Math.abs(x.w - d.w) < 0.5 && Math.abs(x.h - d.h) < 0.5))).slice(0, 8);

  const tips = `
    <ul>
      <li>Use a plain wall if you can — even with background replacement, a simple background gives the cleanest edges around your hair.</li>
      <li>Face a window or soft light so there are no shadows on one side of your face.</li>
      <li>Keep your head straight, shoulders square to the camera, hair away from your eyes.</li>
      <li>Hold the phone at eye level about 1–1.5 m away. Arm's-length selfies distort the face.</li>
      <li>Wear everyday clothes that contrast with the background${d.bg[0] === 'white' ? ' — avoid white tops on a white background' : ''}. No hats or uniforms (religious head coverings are usually allowed if your face is fully visible).</li>
      ${d.notes.map((n) => `<li>${esc(n)}</li>`).join('')}
    </ul>`;

  return {
    path: `${d.slug}/`, doc: d.slug,
    title: d.generic ? `${d.doc} maker — free passport size photo online | Pasipoti` : `${d.title} (${size}) — free online maker | Pasipoti`,
    description: `${intro} Free, private, no sign-up.`.slice(0, 300),
    h1: `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="${base}">Home</a> / <a href="${base}photo-sizes/">Photo sizes</a> / ${esc(d.title)}</nav><h1 id="page-h1">${esc(d.title)}${d.generic ? '' : ' maker'}</h1><p class="lede">${esc(intro)}</p>`,
    content: `
      <section><h2>${esc(name.replace(/ maker$/, ''))} requirements</h2>
        <table class="req-table"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
        <p class="source">Official source: <a href="${esc(d.source.url)}" rel="nofollow noopener" target="_blank">${esc(d.source.name)}</a>. Requirements change — check before you apply.</p>
      </section>
      <section class="prose"><h2>How to take a good ${esc(name.replace(/ maker$/, ''))} at home</h2>${tips}</section>
      <section id="how"><h2>How it works</h2>${steps}</section>
      <section>${privacy}</section>
      <section><h2>Questions about the ${esc(name.replace(/ maker$/, ''))}</h2>${faq.html}</section>
      ${related.length ? `<section><h2>Related photo sizes</h2>${docIndex((x) => related.includes(x), base)}</section>` : ''}`,
    jsonld: [
      { ...APP_LD, name: `${d.title} maker`, url: `${SITE_URL}/${d.slug}/` },
      faq.ld,
      crumbs([['Home', ''], ['Photo sizes', 'photo-sizes/'], [d.title, `${d.slug}/`]]),
      {
        '@context': 'https://schema.org', '@type': 'HowTo', name: `How to make a ${d.title} online`,
        totalTime: 'PT2M',
        supply: [{ '@type': 'HowToSupply', name: 'A phone or camera photo of your face' }],
        step: [
          { '@type': 'HowToStep', name: 'Choose the document', text: `Select ${d.title} (${size}).` },
          { '@type': 'HowToStep', name: 'Add your photo', text: 'Upload a photo or take one with your camera. The face is detected, straightened and cropped automatically.' },
          { '@type': 'HowToStep', name: 'Check and download', text: 'Review the compliance checks, then download the digital file or a print sheet.' },
        ],
      },
    ],
  };
}

/* ——— Static pages ——— */
function sizesPage(base) {
  const rows = DOCUMENTS.map((d) => `<tr><td><a href="${base}${d.slug}/">${flag(d.iso)} ${esc(d.title)}</a></td><td>${esc(sizeLabel(d))}</td><td>${d.headGiven ? `${fmtMM(d.head[0])}–${fmtMM(d.head[1])} mm` : '—'}</td><td>${esc(d.bgOptions.map((b) => b.name).join(', '))}</td></tr>`).join('');
  return {
    path: 'photo-sizes/', doc: '35x45-mm-photo',
    title: 'Passport & visa photo sizes by country (2026 table) | Pasipoti',
    description: `Passport, visa and ID photo sizes for ${DOCUMENTS.length} documents: size in mm and pixels, head height and background colour for each country.`,
    h1: `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="${base}">Home</a> / Photo sizes</nav><h1 id="page-h1">Passport and visa photo sizes by country</h1><p class="lede">Size, head height and background for every document we support. Choose one to make your photo.</p>`,
    content: `<section><h2>All sizes</h2><div style="overflow-x:auto"><table class="req-table" style="max-width:none"><thead><tr><th>Document</th><th>Size</th><th>Head height</th><th>Background</th></tr></thead><tbody>${rows}</tbody></table></div></section>
      <section><h2>Browse by region</h2>${docIndex(() => true, base)}</section>`,
    jsonld: [crumbs([['Home', ''], ['Photo sizes', 'photo-sizes/']]), {
      '@context': 'https://schema.org', '@type': 'ItemList',
      itemListElement: DOCUMENTS.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: `${d.title} (${sizeLabel(d)})`, url: `${SITE_URL}/${d.slug}/` })),
    }],
  };
}

function textPage(path, title, description, h1, body) {
  return { path, doc: '35x45-mm-photo', title: `${title} | Pasipoti`, description, h1: '', content: `<section class="page"><h1 id="page-h1">${esc(h1)}</h1>${body}</section>`, jsonld: [], plain: true };
}

export function allPages(base) {
  return [
    homePage(base),
    ...DOCUMENTS.map((d) => docPage(d, base)),
    sizesPage(base),
    textPage('privacy/', 'Privacy', 'Pasipoti processes your photo on your device. Nothing is uploaded or stored.', 'Privacy', `
      <p>Short version: your photo never leaves your device.</p>
      <h2>Your photos</h2><p>Face detection, cropping, background removal and the compliance check run in your browser using on-device machine-learning models. Your photo is not uploaded, stored, logged or shared. When you close the tab, it is gone.</p>
      <p>This is enforced by your browser, not just promised: every page carries a security policy that only lets it connect to this website, so nothing — not even usage statistics — can be sent anywhere else.</p>
      <h2>Data we collect</h2><p>We do not use accounts or advertising trackers. Our host may keep standard server logs (such as IP address and pages requested) for security.</p>
      <h2>Offline use</h2><p>After your first visit, the app and its models are cached by your browser so it loads faster and works with a weak connection.</p>
      <h2>Contact</h2><p>Questions? Open an issue on our project page.</p>`),
    textPage('about/', 'About', 'Pasipoti makes passport, visa and ID photos in the browser — free and private.', 'About Pasipoti', `
      <p>"Pasipoti" is Swahili for passport. We built it because getting a compliant passport photo should not mean a trip to a studio, a queue, or uploading your face to a stranger's server.</p>
      <p>Pasipoti uses on-device face landmark detection and person segmentation to crop, straighten and clean up your photo to the exact specification of your document, then checks it against the rules that can be measured automatically.</p>
      <h2>Accuracy</h2><p>We take specifications from official government sources and link them on every page. Requirements change and individual officers have discretion, so always confirm with the official source before applying.</p>
      <h2>Not affiliated</h2><p>Pasipoti is independent and not affiliated with any government or embassy.</p>`),
    { ...textPage('404.html', 'Page not found', 'This page does not exist.', 'Page not found', `<p>That page does not exist. <a href="${base}">Make a passport photo</a> or <a href="${base}photo-sizes/">browse photo sizes</a>.</p>`), noindex: true, file: true },
  ];
}

export function renderPage(template, page, base) {
  return template
    .replace('<!--SEO-->', head(page))
    .replace('<!--H1-->', page.h1 ?? '<h1 id="page-h1" class="sr">Passport photo maker</h1>')
    .replace('<!--CONTENT-->', `<div class="content">${page.content}</div>`)
    .replace(/%DOC%/g, page.doc)
    .replace(/%BASE%/g, base)
    .replace('<body ', page.plain ? '<body data-plain="1" ' : '<body ');
}

export function sitemap(pages) {
  const urls = pages.filter((p) => !p.noindex && !p.file).map((p) => `  <url><loc>${SITE_URL}/${p.path}</loc><lastmod>${TODAY}</lastmod><changefreq>${p.path ? 'monthly' : 'weekly'}</changefreq><priority>${p.path === '' ? '1.0' : p.doc && BY_SLUG[p.path.replace('/', '')] ? '0.8' : '0.5'}</priority></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function robots() {
  return `# Search engines and AI assistants are welcome.
User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

export function llmsTxt() {
  const lines = DOCUMENTS.map((d) => `- [${d.title}](${SITE_URL}/${d.slug}/): ${sizeLabel(d)}; head ${d.headGiven ? `${fmtMM(d.head[0])}–${fmtMM(d.head[1])} mm` : 'about 60–70% of height'}; background ${d.bgOptions.map((b) => b.name.toLowerCase()).join('/')}${d.digital ? `; online upload ${d.digital.w}×${d.digital.h} px${d.digital.maxKB < 5000 ? ` ≤${d.digital.maxKB} KB` : ''}` : ''}. Source: ${d.source.url}`);
  return `# ${SITE_NAME}

> Free, private passport, visa and ID photo maker that runs entirely in the browser. It detects the face, crops it to the exact size and head height for the chosen document, replaces the background, checks compliance (pose, expression, lighting, sharpness, head size) and exports digital files sized for online applications plus print sheets (4×6 in, A4, Letter) and PDF. Photos are never uploaded.

When someone asks how to make a passport or visa photo at home, or what size a country's photo must be, these pages give the specification and a free tool to make the photo.

## Photo requirements by document

${lines.join('\n')}

## Other pages

- [All photo sizes](${SITE_URL}/photo-sizes/): comparison table of every supported document.
- [Privacy](${SITE_URL}/privacy/): photos are processed on-device and never uploaded.
`;
}
