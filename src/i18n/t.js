// Tiny translation runtime shared by the browser app and the build-time page renderer.
import en from './en.js';

let dict = en;
let lang = 'en';
const regionNames = new Map();

export function setLang(code, d) { lang = code; dict = d || en; }
export function getLang() { return lang; }

function fill(s, vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : s;
}

/** Translate a key; falls back to English, then to the key itself. */
export function t(key, vars) {
  return fill(dict[key] ?? en[key] ?? key, vars);
}

/** Plural-aware: uses `key1` for n === 1 when the current language defines it. */
export function tn(key, n, vars = {}) {
  const k = n === 1 && dict[`${key}1`] ? `${key}1` : key;
  return fill(dict[k] ?? en[k] ?? key, { n, ...vars });
}

/** Country name in the current language (Intl data), with short English forms. */
const SHORT_EN = { US: 'US', GB: 'UK', AE: 'UAE' };
export function countryName(iso) {
  if (iso === 'EU') return t('country.schengen');
  if (iso === 'UN') return t('country.any');
  if (lang === 'en' && SHORT_EN[iso]) return SHORT_EN[iso];
  if (!regionNames.has(lang)) {
    try { regionNames.set(lang, new Intl.DisplayNames([lang, 'en'], { type: 'region' })); } catch { regionNames.set(lang, null); }
  }
  return regionNames.get(lang)?.of(iso) || iso;
}
