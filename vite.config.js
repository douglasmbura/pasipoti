import { defineConfig } from 'vite';
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { allPages, renderPage, sitemap, robots, llmsTxt } from './scripts/pages.mjs';
import { langPrefix } from './src/i18n/langs.js';

const base = process.env.BASE_PATH || '/';

// Self-host the MediaPipe wasm runtime (no third-party CDN at runtime).
const wasmSrc = resolve('node_modules/@mediapipe/tasks-vision/wasm');
if (existsSync(wasmSrc)) {
  mkdirSync(resolve('public/wasm'), { recursive: true });
  for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(join(wasmSrc, f), resolve('public/wasm', f));
}

// SVG flags for the documents and languages we use (flag-icons, MIT). Emoji flags do not render on Windows.
const flagSrc = resolve('node_modules/flag-icons/flags/4x3');
if (existsSync(flagSrc)) {
  const { DOCUMENTS } = await import('./src/data/documents.js');
  const { LANGS } = await import('./src/i18n/langs.js');
  const codes = new Set([...DOCUMENTS.map((d) => d.iso.toLowerCase()), ...LANGS.map((l) => l.flag)]);
  codes.delete('un');
  mkdirSync(resolve('public/flags'), { recursive: true });
  for (const c of codes) cpSync(join(flagSrc, `${c}.svg`), resolve('public/flags', `${c}.svg`));
  writeFileSync(resolve('public/flags/globe.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#12304a"/><g fill="none" stroke="#e9eef0" stroke-width="22"><circle cx="320" cy="240" r="150"/><path d="M170 240h300M320 90c-70 90-70 210 0 300M320 90c70 90 70 210 0 300"/></g></svg>');
}

function pasipoti() {
  let outDir = 'dist';
  return {
    name: 'pasipoti-pages',
    configResolved(c) { outDir = c.build.outDir; },
    // Dev server: render the home page through the same pipeline.
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (ctx.server) return renderPage(html, allPages(base)[0], base);
        return html.replace(/%BASE%/g, base);
      },
    },
    // Build: pre-render every page, plus sitemap, robots and llms.txt.
    closeBundle() {
      // Browser-enforced privacy: the page may only connect to its own origin. This also stops
      // the MediaPipe library's built-in usage logging to Google (it never sends photos, but we
      // promise that nothing leaves the device).
      // With payments on, the page may also reach the payment server and Paystack — never with the photo.
      const payApi = (process.env.VITE_PAY_API || '').replace(/\/$/, '');
      const extra = payApi ? ` ${new URL(payApi).origin} https://*.paystack.co https://*.paystack.com` : '';
      const csp = `<meta http-equiv="Content-Security-Policy" content="connect-src 'self' blob: data:${extra}; object-src 'none'; base-uri 'self'" />`;
      const template = readFileSync(join(outDir, 'index.html'), 'utf8').replace('<!--SEO-->', `${csp}\n  <!--SEO-->`);
      const pages = allPages(base);
      for (const page of pages) {
        const rel = langPrefix(page.lang) + page.path;
        const file = page.file ? join(outDir, rel) : join(outDir, rel, 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, renderPage(template, page, base));
      }
      writeFileSync(join(outDir, 'sitemap.xml'), sitemap(pages));
      writeFileSync(join(outDir, 'robots.txt'), robots());
      writeFileSync(join(outDir, 'llms.txt'), llmsTxt());
      console.log(`pasipoti: pre-rendered ${pages.length} pages`);
    },
  };
}

export default defineConfig({
  base,
  plugins: [pasipoti()],
  build: { target: 'es2020', assetsInlineLimit: 0 },
  optimizeDeps: { exclude: ['@mediapipe/tasks-vision'] },
});
