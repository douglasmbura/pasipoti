// Payments: free to make and check, pay once to download.
//   photo ($5): digital upload file + single 300 DPI photo (+ share)
//   sheet ($10): everything, including print sheets, PDF and printing
// Prices are enforced by the payment server (worker/); these are for display only.
// The photo is never sent anywhere — checkout only involves the email and card.
import { t, getLang } from './i18n/t.js';

const API = (import.meta.env.VITE_PAY_API || '').replace(/\/$/, '');
export const PAY_ENABLED = !!API;
const PRICES = { photo: 5, sheet: 10 };
const KEY = 'pasipoti-purchase';
const WINDOW_MS = 60 * 60 * 1000; // a purchase covers retakes for 1 hour on this device

export const price = (product) => new Intl.NumberFormat(getLang(), { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(PRICES[product]);

function load() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    return p && Date.now() - p.at < WINDOW_MS ? p : null;
  } catch { return null; }
}
let current = load();

/** Does the visitor own this product (sheet includes photo)? */
export function has(product) {
  if (!PAY_ENABLED) return true;
  current = load() || current;
  if (!current || Date.now() - current.at >= WINDOW_MS) return false;
  return current.product === 'sheet' || current.product === product;
}

export function minutesLeft() {
  return current ? Math.max(0, Math.ceil((WINDOW_MS - (Date.now() - current.at)) / 60000)) : 0;
}
export const ownedProduct = () => (has('sheet') ? 'sheet' : has('photo') ? 'photo' : null);

function save(product, reference) {
  current = { product, reference, at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* memory only */ }
}

async function post(path, body) {
  const res = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

let popLoader = null;
function loadPaystack() {
  if (window.PaystackPop) return Promise.resolve(window.PaystackPop);
  if (!popLoader) {
    popLoader = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://js.paystack.co/v2/inline.js';
      s.onload = () => resolve(window.PaystackPop);
      s.onerror = () => { popLoader = null; reject(new Error('paystack_load')); };
      document.head.appendChild(s);
    });
  }
  return popLoader;
}

async function verify(reference, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const { ok, data } = await post('/verify', { reference }).catch(() => ({ ok: false, data: {} }));
    if (ok && data.ok) return data.product;
    if (i < tries - 1) await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
}

/* ——— Dialog ——— */
const $ = (id) => document.getElementById(id);
let resolver = null;
let inCheckout = false; // our dialog is closed while Paystack's checkout overlay is open

function setStatus(key, vars, kind = '') {
  const el = $('pay-status');
  el.textContent = key ? t(key, vars) : '';
  el.className = `pay-status ${kind}`;
}

function busy(on) {
  $('pay-go').disabled = on;
  $('pay-email').disabled = on;
  document.querySelectorAll('#pay input[name="pay-product"]').forEach((r) => { r.disabled = on; });
}

function selected() { return document.querySelector('#pay input[name="pay-product"]:checked')?.value || 'photo'; }
function updateButton() { $('pay-go').textContent = t('pay.btn', { price: price(selected()) }); }

function finish(result) {
  const r = resolver;
  resolver = null;
  busy(false);
  if (result) $('pay').close();
  if (r) r(result);
}

async function pay() {
  const product = selected();
  const email = $('pay-email').value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setStatus('pay.badEmail', null, 'error'); $('pay-email').focus(); return; }
  try { localStorage.setItem('pasipoti-email', email); } catch { /* ignore */ }
  busy(true);
  setStatus('pay.starting');
  let init;
  try {
    const [PaystackPop, res] = await Promise.all([loadPaystack(), post('/init', { product, email })]);
    if (!res.ok) throw new Error(res.data.error || 'init');
    init = res.data;
    const popup = new PaystackPop();
    // A modal <dialog> sits above everything, including Paystack's overlay — step aside.
    inCheckout = true;
    $('pay').close();
    const back = () => { inCheckout = false; if (!$('pay').open) $('pay').showModal(); };
    popup.resumeTransaction(init.access_code, {
      onSuccess: async (tx) => {
        back();
        busy(true);
        setStatus('pay.checking');
        const owned = await verify(tx?.reference || init.reference);
        if (owned) { save(owned, init.reference); setStatus(null); finish(owned); }
        else { busy(false); setStatus('pay.failed', { ref: init.reference }, 'error'); }
      },
      onCancel: async () => {
        back();
        // The customer may have paid and then closed the window: double-check once.
        const owned = await verify(init.reference, 1);
        if (owned) { save(owned, init.reference); finish(owned); return; }
        busy(false);
        setStatus('pay.cancelled');
      },
      onError: () => { back(); busy(false); setStatus('pay.error', null, 'error'); },
    });
  } catch (e) {
    console.error(e);
    busy(false);
    setStatus('pay.error', null, 'error');
  }
}

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  $('pay-photo-price').textContent = price('photo');
  $('pay-sheet-price').textContent = price('sheet');
  document.querySelectorAll('#pay input[name="pay-product"]').forEach((r) => r.addEventListener('change', updateButton));
  $('pay-form').addEventListener('submit', (e) => { e.preventDefault(); pay(); });
  $('pay-email').addEventListener('input', () => { if ($('pay-status').classList.contains('error')) setStatus(null); });
  $('pay-close').addEventListener('click', () => { $('pay').close(); });
  $('pay').addEventListener('close', () => { if (resolver && !inCheckout) finish(null); });
}

/**
 * Ask the visitor to buy `product` (pre-selected; they can switch to the other).
 * Resolves with the product bought, or null.
 */
export function purchase(product) {
  wire();
  return new Promise((resolve) => {
    resolver = resolve;
    document.querySelector(`#pay input[value="${product}"]`).checked = true;
    try { $('pay-email').value = $('pay-email').value || localStorage.getItem('pasipoti-email') || ''; } catch { /* ignore */ }
    setStatus(null);
    busy(false);
    updateButton();
    $('pay').showModal();
    loadPaystack().catch(() => {}); // warm up checkout while they type
  });
}
