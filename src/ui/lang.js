// Language menu behaviour and a gentle "view in your language" suggestion.
// We never auto-redirect: every language has its own URL, which is better for search engines
// and lets people share a link in the language they chose.
import { LANGS, LANG, langPrefix } from '../i18n/langs.js';

export function setupLangMenu() {
  const menu = document.getElementById('lang-menu');
  if (!menu) return;
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  // Remember an explicit choice so we stop suggesting.
  menu.querySelectorAll('a[lang]').forEach((a) => a.addEventListener('click', () => store('pasipoti-lang', a.getAttribute('lang'))));
}

function store(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
function read(k) { try { return localStorage.getItem(k); } catch { return null; } }

export function suggestLanguage() {
  const box = document.getElementById('suggest');
  const current = document.documentElement.lang;
  if (!box || read('pasipoti-lang') || read('pasipoti-suggest-dismissed')) return;
  const prefs = (navigator.languages || [navigator.language || '']).map((l) => l.toLowerCase().split('-')[0]);
  const match = prefs.find((p) => LANG[p]);
  if (!match || match === current) return;
  const L = LANG[match];
  const base = document.body.dataset.base || '/';
  const path = document.body.dataset.path || '';
  box.innerHTML = '';
  box.lang = L.code;
  box.dir = L.dir;
  const a = document.createElement('a');
  a.href = `${base}${langPrefix(L.code)}${path}`;
  a.innerHTML = `<img class="flag" src="${base}flags/${L.flag}.svg" alt="" width="20" height="15" />`;
  a.append(document.createTextNode(L.suggest));
  a.addEventListener('click', () => store('pasipoti-lang', L.code));
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'suggest-x';
  close.setAttribute('aria-label', '×');
  close.textContent = '×';
  close.addEventListener('click', () => { box.hidden = true; store('pasipoti-suggest-dismissed', '1'); });
  box.append(a, close);
  box.hidden = false;
}

export { LANGS };
