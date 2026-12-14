// Pasipoti payment API — a tiny Cloudflare Worker.
// The photo never comes here: this only starts and verifies Paystack payments.
//
//   POST /init    { product: 'photo'|'sheet', email }  → { access_code, reference }
//   POST /verify  { reference }                         → { ok, product, paidAt }
//
// Prices are fixed HERE, on the server, so they cannot be changed in the browser.

export const PRODUCTS = {
  photo: { amount: 65000, currency: 'KES', label: 'Passport photo — digital file + single photo' },
  sheet: { amount: 130000, currency: 'KES', label: 'Passport photo — print pack (sheet, PDF, digital file)' },
};

const PAYSTACK = 'https://api.paystack.co';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

async function paystack(env, path, init = {}) {
  const res = await fetch(`${PAYSTACK}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${String(env.PAYSTACK_SECRET_KEY).trim()}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export async function handle(request, env) {
  const origin = request.headers.get('Origin') || '';
  const h = cors(origin, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (!h['Access-Control-Allow-Origin'] || h['Access-Control-Allow-Origin'] !== origin) return json({ error: 'origin_not_allowed' }, 403, h);
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, h);
  if (!env.PAYSTACK_SECRET_KEY) return json({ error: 'not_configured' }, 503, h);

  const url = new URL(request.url);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400, h); }

  if (url.pathname === '/init') {
    const product = PRODUCTS[body.product];
    const email = String(body.email || '').trim().toLowerCase();
    if (!product) return json({ error: 'bad_product' }, 400, h);
    if (!EMAIL_RE.test(email)) return json({ error: 'bad_email' }, 400, h);
    const { res, data } = await paystack(env, '/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email,
        amount: product.amount,
        currency: product.currency,
        metadata: { product: body.product, site: 'pasipoti', custom_fields: [{ display_name: 'Item', variable_name: 'item', value: product.label }] },
      }),
    });
    if (!res.ok || !data.status) return json({ error: 'paystack_init_failed', detail: data.message || '' }, 502, h);
    return json({ access_code: data.data.access_code, reference: data.data.reference }, 200, h);
  }

  if (url.pathname === '/verify') {
    const ref = String(body.reference || '');
    if (!/^[A-Za-z0-9_.=-]{6,100}$/.test(ref)) return json({ error: 'bad_reference' }, 400, h);
    const { res, data } = await paystack(env, `/transaction/verify/${encodeURIComponent(ref)}`);
    if (!res.ok || !data.status) return json({ ok: false, error: 'not_found' }, 404, h);
    const t = data.data;
    const productKey = t.metadata?.product;
    const product = PRODUCTS[productKey];
    // Fulfil only if paid in full, in the expected currency, for a known product.
    const ok = t.status === 'success' && !!product && t.currency === product.currency && Number(t.amount) >= product.amount;
    if (!ok) return json({ ok: false, status: t.status }, 402, h);
    return json({ ok: true, product: productKey, paidAt: t.paid_at || t.paidAt || null }, 200, h);
  }

  return json({ error: 'not_found' }, 404, h);
}

export default { fetch: (request, env) => handle(request, env) };
