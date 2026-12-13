import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource-variable/public-sans';
// Script fallbacks: each font is split by Unicode range, so a page only downloads what it shows.
import '@fontsource-variable/noto-sans/wdth.css'; // Cyrillic
import '@fontsource-variable/noto-sans-devanagari';
import '@fontsource-variable/noto-sans-bengali';
import '@fontsource-variable/noto-sans-arabic';
import '@fontsource-variable/noto-nastaliq-urdu';
import '@fontsource-variable/noto-sans-sc';
import './styles.css';
import { setLang } from './i18n/t.js';
import { start } from './ui/app.js';
import { setupLangMenu, suggestLanguage } from './ui/lang.js';

// Each language's strings load as their own small chunk.
const DICTS = {
  zh: () => import('./i18n/zh.js'), hi: () => import('./i18n/hi.js'), es: () => import('./i18n/es.js'),
  fr: () => import('./i18n/fr.js'), ar: () => import('./i18n/ar.js'), bn: () => import('./i18n/bn.js'),
  pt: () => import('./i18n/pt.js'), ru: () => import('./i18n/ru.js'), ur: () => import('./i18n/ur.js'),
  sw: () => import('./i18n/sw.js'),
};

(async () => {
  const lang = document.documentElement.lang || 'en';
  if (DICTS[lang]) {
    try { setLang(lang, (await DICTS[lang]()).default); } catch { /* fall back to English strings */ }
  }
  setupLangMenu();
  start();
  suggestLanguage();
})();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
