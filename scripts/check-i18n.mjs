// Verifies every translation has all English keys and the same {placeholders}.
import en from '../src/i18n/en.js';
import { LANGS } from '../src/i18n/langs.js';
let bad = 0;
for (const { code } of LANGS) {
  if (code === 'en') continue;
  const d = (await import(`../src/i18n/${code}.js`)).default;
  const missing = Object.keys(en).filter((k) => !(k in d) && !k.endsWith('1'));
  const extra = Object.keys(d).filter((k) => !(k in en));
  const norm = (x) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => (m[1] === 'titleLc' ? 'title' : m[1])).sort().join();
  const ph = Object.keys(d).filter((k) => k in en && norm(en[k]) !== norm(d[k]) && !k.endsWith('1'));
  if (missing.length || extra.length || ph.length) bad++;
  console.log(`${code}: ${Object.keys(d).length} keys, missing ${missing.length}${missing.length ? ` (${missing.slice(0, 6).join(', ')}…)` : ''}, extra ${extra.length}${extra.length ? ` (${extra.join(', ')})` : ''}, placeholder mismatches ${ph.length}${ph.length ? ` (${ph.join(', ')})` : ''}`);
}
process.exit(bad ? 1 : 0);
