import { PRICES, CURRENCY, formatPrice } from '../src/prices.js';
// Builds every pre-rendered page in every language (head, content, hreflang, JSON-LD),
// plus sitemap, robots.txt and llms.txt.
import { DOCUMENTS, BY_SLUG, REGIONS, sizeLabel, fmtMM, docTitle, docTitleLc, bgList, bgName, glassesText, digitalLabel, flagCode, flagImg } from '../src/data/documents.js';
import { LANGS, LANG, langPrefix } from '../src/i18n/langs.js';
import { setLang, t } from '../src/i18n/t.js';
import en from '../src/i18n/en.js';
import zh from '../src/i18n/zh.js';
import hi from '../src/i18n/hi.js';
import es from '../src/i18n/es.js';
import fr from '../src/i18n/fr.js';
import ar from '../src/i18n/ar.js';
import bn from '../src/i18n/bn.js';
import pt from '../src/i18n/pt.js';
import ru from '../src/i18n/ru.js';
import ur from '../src/i18n/ur.js';
import sw from '../src/i18n/sw.js';

const DICTS = { en, zh, hi, es, fr, ar, bn, pt, ru, ur, sw };
// Payments are on when the site is built with the payment server's URL.
export const PAY_API = (process.env.VITE_PAY_API || '').replace(/\/$/, '');
export const PAID = !!PAY_API;
let curLang = 'en';
/** Use the paid wording for a key when payments are on. */
const tk = (k) => (PAID && en[`paid.${k}`] ? `paid.${k}` : k);
const money = (n) => formatPrice(n, curLang);
const prices = () => ({ photo: money(PRICES.photo), sheet: money(PRICES.sheet) });
export const SITE_NAME = 'Pasipot';
export const SITE_URL = (process.env.SITE_URL || 'https://douglasmbura.github.io/pasipoti').replace(/\/$/, '');
const TODAY = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const px = (mm) => Math.round((mm / 25.4) * 300);
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const use = (code) => { curLang = code; setLang(code, DICTS[code]); };
const url = (code, path) => `${SITE_URL}/${langPrefix(code)}${path}`;

function head(page) {
  const { title, description, path, noindex, jsonld = [], lang } = page;
  const L = LANG[lang];
  const alternates = noindex ? [] : [
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${url(l.code, path)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${url('en', path)}" />`,
  ];
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url(lang, path)}" />`,
    ...alternates,
    noindex ? '<meta name="robots" content="noindex" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="${L.og}" />`,
    ...LANGS.filter((l) => l.code !== lang).map((l) => `<meta property="og:locale:alternate" content="${l.og}" />`),
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url(lang, path)}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og.png" />`,
    ...jsonld.map(ld),
  ].join('\n  ');
}

const appLd = (lang, name, path) => ({
  '@context': 'https://schema.org', '@type': 'WebApplication', name, url: url(lang, path), inLanguage: LANG[lang].hreflang,
  applicationCategory: 'PhotographyApplication', operatingSystem: 'Any',
  offers: { '@type': 'Offer', price: PAID ? String(PRICES.photo) : '0', priceCurrency: PAID ? CURRENCY : 'USD' },
  featureList: [t('how.1h'), t('how.2h'), t('how.3h'), t('chk.title'), t('dl.sheet'), t('priv.h')],
});

function crumbs(lang, items) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(lang, path) })),
  };
}

const steps = () => `
  <ol class="steps">
    <li><h3>${esc(t('how.1h'))}</h3><p>${esc(t('how.1p'))}</p></li>
    <li><h3>${esc(t('how.2h'))}</h3><p>${esc(t('how.2p'))}</p></li>
    <li><h3>${esc(t('how.3h'))}</h3><p>${esc(t('how.3p'))}</p></li>
  </ol>`;

const privacy = () => `
  <div class="privacy-band">
    <h2>${esc(t('priv.h'))}</h2>
    <p>${esc(t('priv.p'))}</p>
  </div>`;

function docIndex(filter, home, base) {
  return `<div class="doc-index">${REGIONS.map((r) => {
    const items = DOCUMENTS.filter((d) => d.region === r && filter(d));
    if (!items.length) return '';
    return `<div><h3>${esc(t(`region.${r}`))}</h3><ul>${items.map((d) => `<li><a href="${home}${d.slug}/"><span class="dl-name">${flagImg(flagCode(d.iso), base)}<span>${esc(docTitle(d))}</span></span><span class="dl-size" dir="ltr">${esc(sizeLabel(d))}</span></a></li>`).join('')}</ul></div>`;
  }).join('')}</div>`;
}

function faqBlock(qas) {
  return {
    html: `<div class="faq">${qas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`,
    ld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  };
}

const breadcrumb = (home, items) => `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="${home}">${esc(t('nav.home'))}</a>${items.map(([n, h]) => ` / ${h ? `<a href="${home}${h}">${esc(n)}</a>` : esc(n)}`).join('')}</nav>`;

/* ——— Home ——— */
function homePage(lang, home, base) {
  const faq = faqBlock([1, 2, 3, 4, 5, 6].map((i) => [t(tk(`hfaq.${i}q`)), t(tk(`hfaq.${i}a`), prices())]));
  return {
    path: '', doc: 'us-passport-photo',
    title: t(tk('meta.homeTitle')),
    description: t(tk('meta.homeDesc'), prices()),
    h1: `<h1 id="page-h1">${esc(t('home.h1'))}</h1><p class="lede">${esc(t('home.lede'))}</p>`,
    content: `
      <section id="how"><h2>${esc(t('how.h'))}</h2>${steps()}</section>
      <section><h2>${esc(t('home.sizesH'))}</h2><p class="prose">${esc(t('home.sizesP'))}</p>${docIndex(() => true, home, base)}</section>
      <section>${privacy()}</section>
      <section><h2>${esc(t('home.faqH'))}</h2>${faq.html}</section>`,
    jsonld: [appLd(lang, SITE_NAME, ''), faq.ld,
      { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, alternateName: 'Pasipot.com', url: url(lang, ''), inLanguage: LANG[lang].hreflang },
      { '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/icon-512.png` }],
  };
}

/* ——— Document pages ——— */
function docPage(d, lang, home, base) {
  const size = sizeLabel(d);
  const title = docTitle(d);
  const titleLc = docTitleLc(d);
  const bgs = bgList(d).toLowerCase();
  const headTxt = d.headGiven ? t('doc.row.headMM', { min: fmtMM(d.head[0]), max: fmtMM(d.head[1]) }) : t('sp.headAuto');
  const dg = d.digital;
  const kb = dg ? [dg.maxKB < 5000 && t('doc.row.maxKB', { kb: dg.maxKB }), dg.minKB && t('doc.row.minKB', { kb: dg.minKB })].filter(Boolean).join(', ') : '';
  const rows = [
    ['doc.row.size', size],
    ['doc.row.px', `${px(d.w)} × ${px(d.h)} px`],
    ['doc.row.head', headTxt],
    d.eyes && ['doc.row.eyes', t('doc.row.eyesMM', { min: fmtMM(d.eyes[0]), max: fmtMM(d.eyes[1]) })],
    ['doc.row.bg', t('doc.row.bgVal', { bg: bgs })],
    dg && ['doc.row.upload', `${digitalLabel(dg)}: ${t('doc.row.uploadVal', { w: dg.w, h: dg.h })}${kb ? `, ${kb}` : ''}`],
    d.printQty > 0 && ['doc.row.copies', String(d.printQty)],
    ['doc.row.expr', t('doc.row.exprVal')],
    ['doc.row.glasses', glassesText(d)],
  ].filter(Boolean);

  const intro = d.generic ? t('doc.introGeneric', { size }) : t('doc.intro', { size, title, titleLc, bg: bgs });

  const qas = [
    [t('dfaq.sizeQ', { title, titleLc }), d.headGiven ? t('dfaq.sizeAHead', { size, head: headTxt, px: `${px(d.w)} × ${px(d.h)}` }) : t('dfaq.sizeA', { size, px: `${px(d.w)} × ${px(d.h)}` })],
    [t('dfaq.bgQ'), t('dfaq.bgA', { bg: bgs })],
    [t('dfaq.glassesQ'), glassesText(d)],
  ];
  if (dg) qas.push([t('dfaq.uploadQ'), t('dfaq.uploadA', { label: digitalLabel(dg), w: dg.w, h: dg.h, kb: kb ? `, ${kb}` : '' })]);
  qas.push([t('dfaq.phoneQ'), t('dfaq.phoneA')]);
  if (d.printQty) qas.push([t('dfaq.printQ'), t('dfaq.printA', { n: d.printQty })]);
  qas.push([t(tk('dfaq.freeQ')), t(tk('dfaq.freeA'), prices())]);
  const faq = faqBlock(qas);

  const related = DOCUMENTS.filter((x) => x.slug !== d.slug && (x.iso === d.iso || (Math.abs(x.w - d.w) < 0.5 && Math.abs(x.h - d.h) < 0.5))).slice(0, 8);
  const tips = `<ul>${[1, 2, 3, 4, 5].map((i) => `<li>${esc(t(`doc.tip${i}`))}</li>`).join('')}${d.notes.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ul>`;

  return {
    path: `${d.slug}/`, doc: d.slug,
    title: t(tk('meta.docTitle'), { title, titleLc, size }),
    description: `${intro} ${t(tk('meta.docSuffix'))}`.slice(0, 300),
    h1: `${breadcrumb(home, [[t('nav.sizes'), 'photo-sizes/'], [title]])}<h1 id="page-h1">${esc(t('doc.h1', { title, titleLc }))}</h1><p class="lede">${esc(intro)}</p>`,
    content: `
      <section><h2>${esc(t('doc.reqH', { title, titleLc }))}</h2>
        <table class="req-table"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(t(k))}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
        <p class="source">${esc(t('doc.source'))} <a href="${esc(d.source.url)}" rel="nofollow noopener" target="_blank">${esc(d.source.name)}</a>. ${esc(t('doc.sourceNote'))}</p>
      </section>
      <section class="prose"><h2>${esc(t('doc.tipsH', { title, titleLc }))}</h2>${tips}</section>
      <section id="how"><h2>${esc(t('how.h'))}</h2>${steps()}</section>
      <section>${privacy()}</section>
      <section><h2>${esc(t('doc.faqH', { title, titleLc }))}</h2>${faq.html}</section>
      ${related.length ? `<section><h2>${esc(t('doc.relatedH'))}</h2>${docIndex((x) => related.includes(x), home, base)}</section>` : ''}`,
    jsonld: [
      appLd(lang, t('doc.h1', { title, titleLc }), `${d.slug}/`),
      faq.ld,
      crumbs(lang, [[t('nav.home'), ''], [t('nav.sizes'), 'photo-sizes/'], [title, `${d.slug}/`]]),
      {
        '@context': 'https://schema.org', '@type': 'HowTo', name: t('howto.name', { title, titleLc }), inLanguage: LANG[lang].hreflang, totalTime: 'PT2M',
        supply: [{ '@type': 'HowToSupply', name: t('howto.supply') }],
        step: [1, 2, 3].map((i) => ({ '@type': 'HowToStep', name: t(`how.${i}h`), text: t(`how.${i}p`) })),
      },
    ],
  };
}

/* ——— Static pages ——— */
function sizesPage(lang, home, base) {
  // One collapsible section per region, each with its own horizontally scrollable table.
  const regionBlocks = REGIONS.map((r, i) => {
    const docs = DOCUMENTS.filter((d) => d.region === r);
    if (!docs.length) return '';
    const rows = docs.map((d) => `<tr><td><a href="${home}${d.slug}/" class="dl-name">${flagImg(flagCode(d.iso), base)}<span>${esc(docTitle(d))}</span></a></td><td class="num" dir="ltr">${esc(sizeLabel(d))}</td><td class="num" dir="ltr">${d.headGiven ? `${fmtMM(d.head[0])}–${fmtMM(d.head[1])} mm` : '—'}</td><td>${esc(d.bg.map(bgName).join(', '))}</td></tr>`).join('');
    return `<details class="region"${i < 2 ? ' open' : ''}>
        <summary><span class="region-name">${esc(t(`region.${r}`))}</span><span class="region-count">${esc(t('sizes.count', { n: docs.length }))}</span></summary>
        <div class="table-scroll" tabindex="0" role="region" aria-label="${esc(t(`region.${r}`))}"><table class="size-table"><thead><tr><th scope="col">${esc(t('sizes.col.doc'))}</th><th scope="col">${esc(t('sizes.col.size'))}</th><th scope="col">${esc(t('sizes.col.head'))}</th><th scope="col">${esc(t('sizes.col.bg'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      </details>`;
  }).join('');
  return {
    path: 'photo-sizes/', doc: 'us-passport-photo',
    title: t('sizes.title'),
    description: t('sizes.desc', { n: DOCUMENTS.length }),
    h1: `${breadcrumb(home, [[t('nav.sizes')]])}<h1 id="page-h1">${esc(t('sizes.h1'))}</h1><p class="lede">${esc(t('sizes.lede'))}</p>`,
    content: `<section><h2>${esc(t('sizes.allH'))}</h2><div class="regions">${regionBlocks}</div></section>`,
    jsonld: [crumbs(lang, [[t('nav.home'), ''], [t('nav.sizes'), 'photo-sizes/']]), {
      '@context': 'https://schema.org', '@type': 'ItemList',
      itemListElement: DOCUMENTS.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: `${docTitle(d)} (${sizeLabel(d)})`, url: url(lang, `${d.slug}/`) })),
    }],
  };
}

function textPage(path, titleKey, descKey, h1Key, parts) {
  const body = parts.map(([tag, key]) => `<${tag}>${esc(t(tk(key)))}</${tag}>`).join('\n');
  return { path, doc: 'us-passport-photo', title: `${t(titleKey)} | Pasipot`, description: t(tk(descKey)), h1: '', content: `<section class="page"><h1 id="page-h1">${esc(t(h1Key))}</h1>${body}</section>`, jsonld: [], plain: true };
}

function langMenu(lang, path, base) {
  const cur = LANG[lang];
  return `<details class="lang" id="lang-menu">
      <summary aria-label="${esc(t('nav.language'))}: ${esc(cur.name)}">${flagImg(cur.flag, base)}<span class="lang-name">${esc(cur.name)}</span><svg class="pk-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></summary>
      <ul class="lang-list">${LANGS.map((l) => `<li><a href="${base}${langPrefix(l.code)}${path}" hreflang="${l.hreflang}" lang="${l.code}" dir="${l.dir}"${l.code === lang ? ' aria-current="true"' : ''}>${flagImg(l.flag, base)}<span>${esc(l.name)}</span></a></li>`).join('')}</ul>
    </details>`;
}

/** All pages for all languages. */
export function allPages(base) {
  const out = [];
  for (const L of LANGS) {
    use(L.code);
    const home = `${base}${langPrefix(L.code)}`;
    const pages = [
      homePage(L.code, home, base),
      ...DOCUMENTS.map((d) => docPage(d, L.code, home, base)),
      sizesPage(L.code, home, base),
      textPage('privacy/', 'privacy.title', 'privacy.desc', 'privacy.title', [['p', 'privacy.p1'], ['h2', 'privacy.h2'], ['p', 'privacy.p2'], ['p', 'privacy.p3'], ['h2', 'privacy.h3'], ['p', 'privacy.p4'], ['h2', 'privacy.h4'], ['p', 'privacy.p5']]),
      textPage('about/', 'about.title', 'about.desc', 'about.h1', [['p', 'about.p1'], ['p', 'about.p2'], ['h2', 'about.h2'], ['p', 'about.p3'], ['h2', 'about.h3'], ['p', 'about.p4']]),
    ];
    for (const p of pages) out.push({ ...p, lang: L.code, home });
  }
  use('en');
  out.push({
    ...textPage('404.html', 'nf.title', 'nf.p', 'nf.title', [['p', 'nf.p']]), lang: 'en', home: base, noindex: true, file: true,
    content: `<section class="page"><h1 id="page-h1">${esc(t('nf.title'))}</h1><p>${esc(t('nf.p'))} <a href="${base}">${esc(t('nf.make'))}</a> · <a href="${base}photo-sizes/">${esc(t('nf.browse'))}</a></p></section>`,
  });
  return out;
}

export function renderPage(template, page, base) {
  use(page.lang);
  const L = LANG[page.lang];
  const footDocs = ['us-passport-photo', 'uk-passport-photo', 'schengen-visa-photo', 'canada-passport-photo']
    .map((s) => `<a href="${page.home}${s}/">${esc(docTitle(BY_SLUG[s]))}</a>`).join('\n        ');
  const html = template
    .replace('<!--SEO-->', head(page))
    .replace('<!--H1-->', page.h1 || `<h1 id="page-h1" class="sr">${esc(t(tk('meta.homeTitle')))}</h1>`)
    .replace('<!--CONTENT-->', `<div class="content">${page.content}</div>`)
    .replace('<!--LANGMENU-->', page.file ? '' : langMenu(page.lang, page.path, base))
    .replace('<!--FOOTDOCS-->', footDocs)
    .replace(/\{\{([\w.]+)\}\}/g, (_, k) => esc(t(tk(k))))
    .replace(/%DOC%/g, page.doc)
    .replace(/%HOME%/g, page.home)
    .replace(/%PATH%/g, page.file ? '' : page.path)
    .replace(/%LANG%/g, page.lang)
    .replace(/%DIR%/g, L.dir)
    .replace(/%BASE%/g, base)
    .replace(/%YEAR%/g, String(new Date().getFullYear()))
    .replace('<body ', page.plain ? '<body data-plain="1" ' : '<body ');
  use('en');
  return html;
}

export function sitemap(pages) {
  const indexable = pages.filter((p) => !p.noindex && !p.file);
  const urls = indexable.map((p) => {
    const alts = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${url(l.code, p.path)}"/>`).join('\n');
    const pri = p.path === '' ? '1.0' : BY_SLUG[p.path.replace('/', '')] ? '0.8' : '0.5';
    return `  <url>\n    <loc>${url(p.lang, p.path)}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <priority>${pri}</priority>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${url('en', p.path)}"/>\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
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
  use('en');
  const lines = DOCUMENTS.map((d) => `- [${docTitle(d)}](${SITE_URL}/${d.slug}/): ${sizeLabel(d)}; head ${d.headGiven ? `${fmtMM(d.head[0])}–${fmtMM(d.head[1])} mm` : 'about 60–70% of height'}; background ${d.bg.map(bgName).join('/').toLowerCase()}${d.digital ? `; online upload ${d.digital.w}×${d.digital.h} px${d.digital.maxKB < 5000 ? ` ≤${d.digital.maxKB} KB` : ''}` : ''}; glasses: ${glassesText(d)} Source: ${d.source.url}`);
  return `# ${SITE_NAME}

> Free, private passport, visa and ID photo maker that runs entirely in the browser. It detects the face, crops it to the exact size and head height for the chosen document, replaces the background, checks compliance (head size and position, pose, eyes open, gaze, expression, glasses, lighting, sharpness) and exports digital files sized for online applications plus print sheets (4×6 in, A4, Letter) and PDF. Photos are never uploaded.

Available in ${LANGS.length} languages: ${LANGS.map((l) => `${l.name} (${SITE_URL}/${langPrefix(l.code)})`).join(', ')}.

When someone asks how to make a passport or visa photo at home, or what size a country's photo must be, these pages give the specification and a free tool to make the photo.

## Photo requirements by document

${lines.join('\n')}

## Other pages

- [All photo sizes](${SITE_URL}/photo-sizes/): comparison table of every supported document.
- [Privacy](${SITE_URL}/privacy/): photos are processed on-device and never uploaded.
`;
}
