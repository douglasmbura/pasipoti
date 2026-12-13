import { defineConfig } from 'vite';
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { allPages, renderPage, sitemap, robots, llmsTxt } from './scripts/pages.mjs';

const base = process.env.BASE_PATH || '/';

// Self-host the MediaPipe wasm runtime (no third-party CDN at runtime).
const wasmSrc = resolve('node_modules/@mediapipe/tasks-vision/wasm');
if (existsSync(wasmSrc)) {
  mkdirSync(resolve('public/wasm'), { recursive: true });
  for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(join(wasmSrc, f), resolve('public/wasm', f));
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
      const template = readFileSync(join(outDir, 'index.html'), 'utf8');
      const pages = allPages(base);
      for (const page of pages) {
        const file = page.file ? join(outDir, page.path) : join(outDir, page.path, 'index.html');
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
