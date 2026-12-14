// Unit tests for the payment worker with a mocked Paystack API. Run: node worker/test.mjs
import { handle } from './src/index.js';
import assert from 'node:assert/strict';

const env = { PAYSTACK_SECRET_KEY: 'sk_test_x', ALLOWED_ORIGINS: 'https://site.test' };
let paystackReply = null, lastCall = null;
globalThis.fetch = async (url, init) => { lastCall = { url, init }; return new Response(JSON.stringify(paystackReply.body), { status: paystackReply.status }); };
const req = (path, body, origin = 'https://site.test', method = 'POST') => new Request(`https://api.test${path}`, { method, headers: { Origin: origin, 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body) : undefined });

// init: price set by server
paystackReply = { status: 200, body: { status: true, data: { access_code: 'AC1', reference: 'REF123' } } };
let r = await handle(req('/init', { product: 'sheet', email: 'A@b.co', amount: 1 }), env);
assert.equal(r.status, 200);
const sent = JSON.parse(lastCall.init.body);
assert.equal(sent.amount, 130000); assert.equal(sent.currency, 'KES'); assert.equal(sent.email, 'a@b.co');
assert.equal(lastCall.init.headers.Authorization, 'Bearer sk_test_x');
assert.deepEqual(await r.json(), { access_code: 'AC1', reference: 'REF123' });

// init: validation
assert.equal((await handle(req('/init', { product: 'free', email: 'a@b.co' }), env)).status, 400);
assert.equal((await handle(req('/init', { product: 'photo', email: 'nope' }), env)).status, 400);
// origin check
assert.equal((await handle(req('/init', { product: 'photo', email: 'a@b.co' }, 'https://evil.test'), env)).status, 403);
// preflight
assert.equal((await handle(req('/init', null, 'https://site.test', 'OPTIONS'), env)).status, 204);

// verify: success
paystackReply = { status: 200, body: { status: true, data: { status: 'success', amount: 65000, currency: 'KES', metadata: { product: 'photo' }, paid_at: '2026-12-14T10:00:00Z' } } };
r = await handle(req('/verify', { reference: 'REF123' }), env);
assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true, product: 'photo', paidAt: '2026-12-14T10:00:00Z' });
// verify: underpaid sheet is refused
paystackReply = { status: 200, body: { status: true, data: { status: 'success', amount: 65000, currency: 'KES', metadata: { product: 'sheet' } } } };
assert.equal((await handle(req('/verify', { reference: 'REF124' }), env)).status, 402);
// verify: wrong currency refused
paystackReply = { status: 200, body: { status: true, data: { status: 'success', amount: 130000, currency: 'USD', metadata: { product: 'photo' } } } };
assert.equal((await handle(req('/verify', { reference: 'REF125' }), env)).status, 402);
// verify: abandoned
paystackReply = { status: 200, body: { status: true, data: { status: 'abandoned', amount: 65000, currency: 'KES', metadata: { product: 'photo' } } } };
assert.equal((await handle(req('/verify', { reference: 'REF126' }), env)).status, 402);
// verify: bad reference format
assert.equal((await handle(req('/verify', { reference: '../../x' }), env)).status, 400);
// not configured
assert.equal((await handle(req('/init', { product: 'photo', email: 'a@b.co' }), { ALLOWED_ORIGINS: 'https://site.test' })).status, 503);
console.log('worker tests passed');
