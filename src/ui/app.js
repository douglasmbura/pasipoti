import { DOCUMENTS, BY_SLUG, DEFAULT_SLUG, REGIONS, sizeLabel, docTitle, bgName, flagCode, flagImg, digitalLabel } from '../data/documents.js';
import { t } from '../i18n/t.js';
// The vision engine (~150 KB + models) loads only when needed.
const vision = () => import('../engine/vision.js');
const loadVision = (cb) => vision().then((v) => v.loadVision(cb));
const analyse = (...a) => vision().then((v) => v.analyse(...a));
import { measureFace, autoTransform, zoomAround, rotateAround, outputMetrics, pxPerMM, apply } from '../engine/geometry.js';
import { buildPersonLayer, drawPhoto, renderToCanvas, retargetTransform, encodeJpeg, renderSheet, jpegToPdf, download, SHEETS } from '../engine/render.js';
import { imageStats, runChecks, summarise } from '../engine/checks.js';
import { cleanMask } from '../engine/mask.js';
import { detectGlasses } from '../engine/eyes.js';
import { PAY_ENABLED, has, purchase, price, minutesLeft, ownedProduct } from '../pay.js';
import { renderSpecimen } from './specimen.js';
import { setupCamera } from './camera.js';

const $ = (id) => document.getElementById(id);
const BASE = document.body.dataset.base || '/';
const HOME = document.body.dataset.home || BASE; // base + language prefix, for page links

const S = {
  spec: null, work: null, faces: [], mask: null, m: null, stats: null, person: null,
  T: null, autoT: null, W: 0, H: 0, bgKey: null, removeBg: true,
  adjust: { brightness: 100, contrast: 100 }, guides: true, compare: false, zoomBase: 1, rotBase: 0,
};

/* ——— Document picker ——— */
const fold = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Search matches the title in the current language and in English, plus the size.
const EN_COUNTRY = new Intl.DisplayNames(['en'], { type: 'region' });
function searchText(d) {
  if (!d._search) d._search = fold(`${docTitle(d)} ${d.iso === 'UN' || d.iso === 'EU' ? '' : EN_COUNTRY.of(d.iso)} ${d.slug.replace(/-/g, ' ')} ${sizeLabel(d)} ${sizeLabel(d).replace(/ /g, '')}`);
  return d._search;
}
function setSpec(slug, { keepPhoto = true } = {}) {
  const spec = BY_SLUG[slug] || BY_SLUG[DEFAULT_SLUG];
  S.spec = spec;
  S.bgKey = spec.bgOptions[0].key;
  $('pk-flag').innerHTML = flagImg(flagCode(spec.iso), BASE, 'flag flag-lg');
  $('pk-title').textContent = docTitle(spec);
  $('pk-size').textContent = sizeLabel(spec);
  renderSpecimen(spec, BASE);
  renderSwatches();
  if (keepPhoto && S.m) { layout(true); }
}

function buildPicker() {
  const btn = $('picker-btn'), pop = $('picker-pop'), list = $('picker-list'), search = $('picker-search');
  function fill(q = '') {
    const qq = fold(q.trim());
    list.innerHTML = '';
    for (const region of REGIONS) {
      const items = DOCUMENTS.filter((d) => d.region === region && (!qq || searchText(d).includes(qq)));
      if (!items.length) continue;
      const h = document.createElement('p');
      h.className = 'pk-group';
      h.textContent = t(`region.${region}`);
      list.appendChild(h);
      for (const d of items) {
        const o = document.createElement('button');
        o.type = 'button';
        o.className = 'pk-opt';
        o.setAttribute('role', 'option');
        o.setAttribute('aria-selected', String(d.slug === S.spec.slug));
        o.dataset.slug = d.slug;
        o.innerHTML = `<span class="pk-flag">${flagImg(flagCode(d.iso), BASE)}</span><span class="pk-text"><span class="pk-title"></span><span class="pk-size" dir="ltr">${sizeLabel(d)}</span></span>`;
        o.querySelector('.pk-title').textContent = docTitle(d);
        list.appendChild(o);
      }
    }
    if (!list.children.length) { const p = document.createElement('p'); p.className = 'pk-empty'; p.textContent = t('picker.empty'); list.appendChild(p); }
  }
  const open = (v) => {
    pop.hidden = !v;
    btn.setAttribute('aria-expanded', String(v));
    if (v) { fill(); search.value = ''; search.focus(); list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'center' }); }
  };
  btn.addEventListener('click', () => open(pop.hidden));
  search.addEventListener('input', () => fill(search.value));
  search.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); list.querySelector('.pk-opt')?.focus(); }
    if (e.key === 'Enter') { e.preventDefault(); list.querySelector('.pk-opt')?.click(); }
  });
  list.addEventListener('keydown', (e) => {
    const opts = [...list.querySelectorAll('.pk-opt')];
    const i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(i + 1, opts.length - 1)]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i <= 0 ? search : opts[i - 1]).focus(); }
  });
  list.addEventListener('click', (e) => {
    const o = e.target.closest('.pk-opt');
    if (!o) return;
    open(false);
    btn.focus();
    const slug = o.dataset.slug;
    if (!S.m && slug !== document.body.dataset.doc) {
      // No photo yet: go to that document's page (it has the full requirements guide).
      location.href = `${HOME}${slug}/`;
      return;
    }
    setSpec(slug);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { open(false); btn.focus(); } });
  document.addEventListener('click', (e) => { if (!pop.hidden && !$('picker').contains(e.target)) open(false); });
}

/* ——— Loading a photo ——— */
function busy(key) {
  $('busy').hidden = !key;
  if (key) $('busy-text').textContent = t(key);
}

async function loadImage(source) {
  if (source instanceof HTMLCanvasElement) return source;
  if (source.type && !source.type.startsWith('image/')) throw new Error('err.notImage');
  try {
    return await createImageBitmap(source, { imageOrientation: 'from-image' });
  } catch {
    return await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error('err.format'));
      img.src = URL.createObjectURL(source);
    });
  }
}

async function handlePhoto(source) {
  $('workspace').hidden = false;
  document.body.classList.add('editing');
  $('workspace').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  stopScan();
  busy('busy.opening');
  $('checks').innerHTML = '';
  $('verdict').textContent = '';
  try {
    const img = await loadImage(source);
    S.work = (await vision()).toCanvas(img, 2400);
    const res = await analyse(S.work, busy);
    S.faces = res.faces;
    S.mask = res.mask;
    if (!S.faces.length) {
      S.m = null;
      drawEmpty();
      renderChecks(runChecks({ faces: [] }));
      busy(null);
      return;
    }
    // Use the largest face.
    S.faces.sort((a, b) => faceSize(b) - faceSize(a));
    const rawMask = S.mask;
    S.mask = cleanMask(S.mask, S.faces[0].pts[1]);
    S.m = measureFace(S.faces[0], S.mask);
    S.stats = imageStats(S.work, S.m, rawMask);
    S.glasses = detectGlasses(S.faces[0], S.work);
    S.glassesAnswer = null;
    busy('busy.cutout');
    await new Promise((r) => setTimeout(r, 0));
    S.person = buildPersonLayer(S.work, S.mask);
    S.adjust = { brightness: 100, contrast: 100 };
    $('brightness').value = 100; $('contrast').value = 100;
    S.scanning = true; // hold live re-checks until the scan has revealed every result
    layout(true);
    busy(null);
    await runScan();
  } catch (err) {
    console.error(err);
    busy(null);
    S.m = null;
    drawEmpty();
    $('verdict').className = 'verdict fail';
    $('verdict').textContent = t(err.message?.startsWith('err.') ? err.message : 'err.engine');
  }
}

function faceSize(f) {
  let x0 = Infinity, x1 = -Infinity;
  for (const p of f.pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
  return x1 - x0;
}

/* ——— Layout & rendering ——— */
function layout(resetTransform) {
  const k = pxPerMM();
  S.W = Math.round(S.spec.w * k);
  S.H = Math.round(S.spec.h * k);
  const c = $('preview');
  c.width = S.W; c.height = S.H;
  $('stage').style.aspectRatio = `${S.spec.w} / ${S.spec.h}`;
  if (resetTransform) {
    S.autoT = autoTransform(S.m, S.spec, S.W, S.H);
    S.T = { ...S.autoT };
    $('zoom').value = 100; $('rotate').value = 0;
  }
  updateMeta();
  draw();
}

function opts(T = S.T) {
  const bg = S.spec.bgOptions.find((b) => b.key === S.bgKey) || S.spec.bgOptions[0];
  return { T, bg: bg.hex, bgKey: bg.key, removeBg: S.removeBg, work: S.work, person: S.person, adjust: S.adjust };
}

function drawEmpty() {
  const c = $('preview');
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7ecee';
  ctx.fillRect(0, 0, c.width, c.height);
  $('overlay').innerHTML = '';
}

let raf = 0, checkTimer = 0;
function draw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const ctx = $('preview').getContext('2d');
    const o = opts();
    if (S.compare) o.removeBg = false;
    drawPhoto(ctx, S.W, S.H, S.compare ? { ...o, adjust: null } : o);
    if (PAY_ENABLED && !has('photo')) drawWatermark(ctx);
    drawOverlay();
  });
  clearTimeout(checkTimer);
  checkTimer = setTimeout(recheck, 90);
}

function drawOverlay() {
  const svg = $('overlay');
  if (!S.guides || !S.m) { svg.innerHTML = ''; return; }
  const k = pxPerMM();
  const mt = outputMetrics(S.m, S.T, S.W, S.H);
  const [hMin, hMax] = S.spec.head;
  const ok = mt.headMM >= hMin - 0.3 && mt.headMM <= hMax + 0.3;
  const x = S.W - 7 * k / 3.2;
  svg.setAttribute('viewBox', `0 0 ${S.W} ${S.H}`);
  const sw = S.W / 260;
  const eyes = S.spec.eyes ? `<rect x="0" y="${S.H - S.spec.eyes[1] * k}" width="${S.W}" height="${(S.spec.eyes[1] - S.spec.eyes[0]) * k}" class="ov-band"/>` : '';
  svg.innerHTML = `
    ${eyes}
    <line x1="${S.W / 2}" y1="0" x2="${S.W / 2}" y2="${S.H}" class="ov-centre" stroke-width="${sw}"/>
    <line x1="0" y1="${mt.crown.y}" x2="${S.W}" y2="${mt.crown.y}" class="ov-line" stroke-width="${sw}"/>
    <line x1="0" y1="${mt.chin.y}" x2="${S.W}" y2="${mt.chin.y}" class="ov-line" stroke-width="${sw}"/>
    <path d="M${x - 8 * sw} ${mt.crown.y} H${x} V${mt.chin.y} H${x - 8 * sw}" class="ov-br ${ok ? 'ok' : 'bad'}" stroke-width="${sw * 2}"/>
    <g transform="translate(${x - 12 * sw} ${(mt.crown.y + mt.chin.y) / 2})">
      <rect x="${-62 * sw}" y="${-11 * sw}" width="${62 * sw}" height="${22 * sw}" rx="${4 * sw}" class="ov-tag ${ok ? 'ok' : 'bad'}"/>
      <text x="${-31 * sw}" y="0" font-size="${12 * sw}" text-anchor="middle" dominant-baseline="central" class="ov-text">${mt.headMM.toFixed(1)} mm</text>
    </g>`;
}

function computeChecks() {
  const o = opts();
  const metrics = outputMetrics(S.m, S.T, S.W, S.H);
  return runChecks({
    faces: S.faces, m: S.m, stats: S.stats, metrics, removeBg: S.removeBg, srcScale: 1,
    spec: S.spec, bgLabel: bgName(o.bgKey), glasses: S.glasses, glassesAnswer: S.glassesAnswer,
  });
}

function recheck() {
  if (!S.m || S.scanning) return;
  renderChecks(computeChecks());
}

/* ——— Scan sequence: a line sweeps the photo, face points light up, checks resolve one by one ——— */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STATUS_WORD = { pass: 'chk.passed', fail: 'chk.problem', warn: 'chk.review', info: 'chk.note', ask: 'chk.question' };
let scanToken = 0;

function checkItem(c) {
  const li = document.createElement('li');
  li.className = 'check pending';
  li.innerHTML = '<span class="ck-icon" aria-hidden="true"></span><span><strong></strong><span class="ck-d"></span></span>';
  li.querySelector('.ck-d').textContent = t('scan.pending');
  li.querySelector('strong').textContent = c.label;
  return li;
}

function resolveItem(li, c, animate) {
  li.className = `check ${c.status}${animate ? ' just' : ''}`;
  li.dataset.id = c.id;
  li.querySelector('.ck-d').textContent = c.detail;
  li.setAttribute('aria-label', `${c.label}: ${t(STATUS_WORD[c.status])}. ${c.detail}`);
  li.querySelector('.ck-actions')?.remove();
  if (c.actions?.length) {
    const box = document.createElement('span');
    box.className = 'ck-actions';
    for (const a of c.actions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ck-btn';
      b.dataset.check = c.id;
      b.dataset.answer = a.id;
      b.textContent = a.label;
      box.appendChild(b);
    }
    li.querySelector('.ck-d').after(box);
  }
}

function drawMesh() {
  const svg = $('mesh');
  svg.setAttribute('viewBox', `0 0 ${S.W} ${S.H}`);
  const r = S.W / 230;
  let dots = '';
  const pts = S.faces[0].pts;
  for (let i = 0; i < Math.min(pts.length, 468); i += 3) {
    const p = apply(S.T, pts[i]);
    if (p.x < 0 || p.y < 0 || p.x > S.W || p.y > S.H) continue;
    // Each point lights up as the scan line passes over it on the first sweep down.
    dots += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(2)}" style="animation-delay:${((p.y / S.H) * 1.1).toFixed(2)}s"/>`;
  }
  svg.innerHTML = dots;
}

async function runScan() {
  const token = ++scanToken;
  const checks = computeChecks();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) { S.scanning = false; renderChecks(checks); return; }

  const stage = $('stage'), scan = $('scan'), panel = $('export-panel');
  S.scanning = true;
  stage.classList.add('scanning');
  scan.hidden = false;
  panel.classList.add('locked');
  panel.setAttribute('aria-busy', 'true');
  drawMesh();

  $('verdict').className = 'verdict scanning';
  $('verdict').textContent = t('scan.checking');
  const ul = $('checks');
  ul.innerHTML = '';
  const items = checks.map((c) => { const li = checkItem(c); ul.appendChild(li); return li; });

  await sleep(900); // let the first sweep reach the face
  const step = Math.max(260, Math.min(420, 3400 / checks.length));
  for (let i = 0; i < checks.length; i++) {
    if (token !== scanToken) return;
    $('scan-text').textContent = t('scan.item', { label: checks[i].label });
    items[i].classList.add('active');
    await sleep(step);
    if (token !== scanToken) return;
    resolveItem(items[i], checks[i], true);
  }
  await sleep(350);
  if (token !== scanToken) return;

  stage.classList.remove('scanning');
  stage.classList.add('scanned');
  scan.hidden = true;
  setTimeout(() => { stage.classList.remove('scanned'); $('mesh').innerHTML = ''; }, 700);
  panel.classList.remove('locked');
  panel.removeAttribute('aria-busy');
  S.scanning = false;
  const v = summarise(checks);
  $('verdict').className = `verdict ${v.status} reveal`;
  $('verdict').textContent = v.text;
  recheck(); // pick up any edits made during the scan
}

function stopScan() {
  scanToken++;
  S.scanning = false;
  $('stage').classList.remove('scanning', 'scanned');
  $('scan').hidden = true;
  $('mesh').innerHTML = '';
  $('export-panel').classList.remove('locked');
  $('export-panel').removeAttribute('aria-busy');
}

function renderChecks(checks) {
  const v = summarise(checks);
  $('verdict').className = `verdict ${v.status}`;
  $('verdict').textContent = v.text;
  const ul = $('checks');
  ul.innerHTML = '';
  for (const c of checks) {
    const li = checkItem(c);
    resolveItem(li, c, false);
    ul.appendChild(li);
  }
}

function setupCheckActions() {
  $('checks').addEventListener('click', (e) => {
    const b = e.target.closest('.ck-btn');
    if (!b || S.scanning) return;
    if (b.dataset.check === 'glasses') S.glassesAnswer = b.dataset.answer;
    recheck();
    $('checks').querySelector('[data-id="glasses"] .ck-btn')?.focus();
  });
}

function renderSwatches() {
  const box = $('swatches');
  box.innerHTML = '';
  for (const b of S.spec.bgOptions) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'swatch';
    el.setAttribute('role', 'radio');
    el.setAttribute('aria-checked', String(b.key === S.bgKey));
    el.setAttribute('aria-label', t('ed.bgSwatch', { name: bgName(b.key) }));
    el.title = bgName(b.key);
    el.style.setProperty('--c', b.hex);
    el.addEventListener('click', () => { S.bgKey = b.key; renderSwatches(); if (S.m) draw(); });
    box.appendChild(el);
  }
}

function updateMeta() {
  const d = S.spec.digital;
  $('export-digital').hidden = !d;
  if (d) $('digital-meta').textContent = `${digitalLabel(d)} · ${d.w} × ${d.h} px${d.maxKB < 5000 ? ` · ${t('dl.underKB', { kb: d.maxKB })}` : ''}`;
  $('single-meta').textContent = t('dl.singleMeta', { size: sizeLabel(S.spec) });
  const sheet = SHEETS[$('sheet').value];
  $('sheet-meta').textContent = t('dl.sheetMeta', { paper: t(sheet.key) });
}

/* ——— Interactions ——— */
function stagePoint(e) {
  const r = $('preview').getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * S.W, y: ((e.clientY - r.top) / r.height) * S.H };
}

function setupStage() {
  const stage = $('stage');
  const pointers = new Map();
  let last = null, pinch = null;
  stage.addEventListener('pointerdown', (e) => {
    if (!S.m) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, stagePoint(e));
    last = stagePoint(e);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const p = stagePoint(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      S.T = zoomAround(S.T, d / pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      pinch = d;
      syncZoom();
    } else if (pointers.size === 1 && last) {
      S.T = { ...S.T, tx: S.T.tx + p.x - last.x, ty: S.T.ty + p.y - last.y };
    }
    last = p;
    draw();
  });
  const end = (e) => { pointers.delete(e.pointerId); pinch = null; last = pointers.size ? [...pointers.values()][0] : null; };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('wheel', (e) => {
    if (!S.m) return;
    e.preventDefault();
    S.T = zoomAround(S.T, Math.exp(-e.deltaY * 0.0015), stagePoint(e));
    syncZoom();
    draw();
  }, { passive: false });
  stage.tabIndex = 0;
  stage.setAttribute('aria-label', t('ed.stageLabel'));
  stage.addEventListener('keydown', (e) => {
    if (!S.m) return;
    const step = e.shiftKey ? 10 : 2;
    const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (mv) { e.preventDefault(); S.T = { ...S.T, tx: S.T.tx + mv[0], ty: S.T.ty + mv[1] }; draw(); }
    if (e.key === '+' || e.key === '=') { S.T = zoomAround(S.T, 1.02, { x: S.W / 2, y: S.H / 2 }); syncZoom(); draw(); }
    if (e.key === '-') { S.T = zoomAround(S.T, 0.98, { x: S.W / 2, y: S.H / 2 }); syncZoom(); draw(); }
  });
}

function syncZoom() { $('zoom').value = Math.round((S.T.scale / S.autoT.scale) * 100); }

function setupTools() {
  $('zoom').addEventListener('input', (e) => {
    if (!S.m) return;
    const target = (e.target.value / 100) * S.autoT.scale;
    S.T = zoomAround(S.T, target / S.T.scale, { x: S.W / 2, y: S.H * 0.45 });
    draw();
  });
  $('rotate').addEventListener('input', (e) => {
    if (!S.m) return;
    const target = S.autoT.angle + (e.target.value * Math.PI) / 180;
    const mt = outputMetrics(S.m, S.T, S.W, S.H);
    S.T = rotateAround(S.T, target - S.T.angle, mt.center);
    draw();
  });
  $('autofit').addEventListener('click', () => { if (S.m) layout(true); });
  $('guides-toggle').addEventListener('click', (e) => {
    S.guides = !S.guides;
    e.currentTarget.setAttribute('aria-pressed', String(S.guides));
    drawOverlay();
  });
  $('compare').addEventListener('click', (e) => {
    S.compare = !S.compare;
    e.currentTarget.setAttribute('aria-pressed', String(S.compare));
    if (S.m) draw();
  });
  $('remove-bg').addEventListener('change', (e) => { S.removeBg = e.target.checked; $('swatches').classList.toggle('off', !S.removeBg); if (S.m) draw(); });
  for (const id of ['brightness', 'contrast']) {
    $(id).addEventListener('input', (e) => { S.adjust[id] = Number(e.target.value); if (S.m) draw(); });
  }
  $('sheet').addEventListener('change', updateMeta);
  $('restart').addEventListener('click', () => { $('file-input').value = ''; $('file-input').click(); });
}

/* ——— Exports ——— */
const fname = (suffix, ext) => `${S.spec.slug}-${suffix}.${ext}`;

function printPhoto() { return renderToCanvas(S.W, S.H, opts()); }

async function withButton(btn, fn) {
  if (!S.m) return;
  const original = btn.innerHTML; // keep icons and price tags
  btn.disabled = true;
  btn.textContent = t('dl.preparing');
  try { await fn(); btn.textContent = t('dl.saved'); } catch (e) { console.error(e); btn.textContent = t('dl.retry'); }
  setTimeout(() => { btn.innerHTML = original; btn.disabled = false; }, 1400);
}

/* ——— Payments ——— */
function toast(key, vars) {
  const el = $('toast');
  el.textContent = t(key, vars);
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 5000);
}

function refreshOwnership() {
  document.querySelectorAll('[data-price]').forEach((el) => {
    el.textContent = PAY_ENABLED && !has(el.dataset.price) ? price(el.dataset.price) : '';
  });
  const owned = ownedProduct();
  const note = $('unlocked');
  note.hidden = !PAY_ENABLED || !owned;
  if (owned && PAY_ENABLED) note.textContent = t('pay.unlocked', { what: t(owned === 'sheet' ? 'pay.sheet' : 'pay.photo'), mins: minutesLeft() });
  if (S.m) draw();
}

// Intercept paid buttons before their own handlers run.
function setupPaywall() {
  if (!PAY_ENABLED) { document.body.classList.add('no-pay'); return; }
  refreshOwnership();
  setInterval(refreshOwnership, 60000); // keeps the "minutes left" note and expiry current
  $('export-panel').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-product]');
    if (!btn || !S.m || has(btn.dataset.product)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const bought = await purchase(btn.dataset.product);
    refreshOwnership();
    if (!bought) return;
    if (!has(btn.dataset.product)) { toast('pay.doneOther'); return; }
    // Sharing and printing need a fresh tap; plain downloads start straight away.
    if (btn.id === 'share' || btn.id === 'print') toast('pay.doneTap');
    else { toast('pay.done'); btn.click(); }
  }, true);
}

/** Diagonal "PREVIEW" watermark on the on-screen photo until it is paid for. */
function drawWatermark(ctx) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fs = Math.round(S.W / 11);
  ctx.font = `700 ${fs}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(S.W / 2, S.H / 2);
  ctx.rotate(-Math.PI / 6);
  const label = `PASIPOTI · ${t('pay.watermark')}`;
  for (let y = -S.H; y <= S.H; y += fs * 2.6) {
    ctx.fillStyle = 'rgba(255,255,255,.38)';
    ctx.fillText(label, 0, y);
    ctx.lineWidth = Math.max(1, fs / 28);
    ctx.strokeStyle = 'rgba(18,48,74,.22)';
    ctx.strokeText(label, 0, y);
  }
  ctx.restore();
}

function setupExports() {
  $('dl-digital').addEventListener('click', (e) => withButton(e.currentTarget, async () => {
    const d = S.spec.digital;
    const T = retargetTransform(S.T, S.W, S.H, d.w, d.h);
    const c = renderToCanvas(d.w, d.h, opts(T));
    const blob = await encodeJpeg(c, { maxKB: d.maxKB, minKB: d.minKB || 0, dpi: Math.round(d.w / (S.spec.w / 25.4)) });
    download(blob, fname(`${d.w}x${d.h}`, 'jpg'));
    $('digital-meta').textContent = `${digitalLabel(d)} · ${d.w} × ${d.h} px · ${t('dl.savedKB', { kb: Math.ceil(blob.size / 1024) })}`;
  }));
  $('dl-single').addEventListener('click', (e) => withButton(e.currentTarget, async () => {
    download(await encodeJpeg(printPhoto()), fname('300dpi', 'jpg'));
  }));
  const sheet = () => renderSheet(printPhoto(), { ...S.spec, titleText: docTitle(S.spec) }, $('sheet').value);
  $('dl-sheet').addEventListener('click', (e) => withButton(e.currentTarget, async () => {
    const s = sheet();
    download(await encodeJpeg(s.canvas), fname(`sheet-${$('sheet').value}`, 'jpg'));
  }));
  $('dl-pdf').addEventListener('click', (e) => withButton(e.currentTarget, async () => {
    const s = sheet();
    const jpg = await encodeJpeg(s.canvas);
    download(await jpegToPdf(jpg, s.canvas.width, s.canvas.height, s.sheet.w, s.sheet.h), fname(`sheet-${$('sheet').value}`, 'pdf'));
  }));
  // Native share sheet (save to Photos, send on WhatsApp…) where the browser supports sharing files.
  try {
    const probe = new File([new Blob(['x'], { type: 'image/jpeg' })], 'x.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [probe] })) $('export-share').hidden = false;
  } catch { /* sharing unsupported */ }
  $('share').addEventListener('click', (e) => withButton(e.currentTarget, async () => {
    const d = S.spec.digital;
    let blob, name;
    if (d) {
      const T = retargetTransform(S.T, S.W, S.H, d.w, d.h);
      blob = await encodeJpeg(renderToCanvas(d.w, d.h, opts(T)), { maxKB: d.maxKB, minKB: d.minKB || 0 });
      name = fname(`${d.w}x${d.h}`, 'jpg');
    } else {
      blob = await encodeJpeg(printPhoto());
      name = fname('300dpi', 'jpg');
    }
    const file = new File([blob], name, { type: 'image/jpeg' });
    try { await navigator.share({ files: [file], title: docTitle(S.spec) }); } catch (err) { if (err.name !== 'AbortError') throw err; }
  }));
  $('print').addEventListener('click', (e) => withButton(e.currentTarget, async () => {
    const s = sheet();
    const url = URL.createObjectURL(await encodeJpeg(s.canvas));
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    f.srcdoc = `<style>@page{size:${s.sheet.w}mm ${s.sheet.h}mm;margin:0}html,body{margin:0}img{width:${s.sheet.w}mm;height:${s.sheet.h}mm;display:block}</style><img src="${url}">`;
    document.body.appendChild(f);
    await new Promise((r) => { f.onload = r; });
    await new Promise((r) => { const im = f.contentDocument.querySelector('img'); im.complete ? r() : (im.onload = r); });
    f.contentWindow.focus();
    f.contentWindow.print();
    setTimeout(() => { f.remove(); URL.revokeObjectURL(url); }, 60000);
  }));
}

/* ——— Input: file, drop, paste ——— */
function setupInputs() {
  $('file-input').addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) handlePhoto(f); e.target.removeAttribute('capture'); });
  let depth = 0;
  window.addEventListener('dragenter', (e) => { if (e.dataTransfer?.types?.includes('Files')) { depth++; document.body.classList.add('dragging'); } });
  window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) document.body.classList.remove('dragging'); });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault(); depth = 0; document.body.classList.remove('dragging');
    const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) handlePhoto(f);
  });
  window.addEventListener('paste', (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) handlePhoto(item.getAsFile());
  });
}

export function start() {
  const slug = document.body.dataset.doc;
  setSpec(BY_SLUG[slug] ? slug : DEFAULT_SLUG, { keepPhoto: false });
  buildPicker();
  setupInputs();
  setupStage();
  setupTools();
  setupPaywall();
  setupExports();
  setupCheckActions();
  setupCamera((canvas) => handlePhoto(canvas));
  // Warm up the engine as soon as the visitor shows intent (saves mobile data for readers).
  const warm = () => loadVision().catch(() => {});
  for (const ev of ['pointerenter', 'focusin', 'touchstart']) $('tool').addEventListener(ev, warm, { once: true, passive: true });
  window.__pasipoti = S; // handy for debugging & automated tests
}
