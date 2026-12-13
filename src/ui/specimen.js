// The "passport data page" specimen shown in the hero: photo slot with ICAO guides,
// spec fields and a machine-readable zone (MRZ) generated from the chosen document.
import { sizeLabel, fmtMM, docTitle, bgList, flagCode, flagImg, digitalLabel } from '../data/documents.js';
import { t } from '../i18n/t.js';

const NS = 'http://www.w3.org/2000/svg';

export function drawGuilloche(g) {
  if (!g || g.childNodes.length) return;
  let d = '';
  for (let k = 0; k < 14; k++) {
    const R = 70 + k * 3, r = 13 + k * 0.6, p = 9 + k * 0.4;
    for (let t = 0; t <= 360; t += 2) {
      const a = (t * Math.PI) / 180;
      const x = 100 + (R - r) * Math.cos(a) + p * Math.cos(((R - r) / r) * a);
      const y = 100 + (R - r) * Math.sin(a) - p * Math.sin(((R - r) / r) * a);
      d += `${t ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  g.appendChild(path);
}

function mrzLine(s) {
  return (s.toUpperCase().replace(/[^A-Z0-9]+/g, '<') + '<'.repeat(44)).slice(0, 44);
}

const ISO3 = { KE: 'KEN', NG: 'NGA', ZA: 'ZAF', GH: 'GHA', US: 'USA', CA: 'CAN', GB: 'GBR', EU: 'EUE', DE: 'D<<', FR: 'FRA', IT: 'ITA', ES: 'ESP', NL: 'NLD', IN: 'IND', CN: 'CHN', JP: 'JPN', PH: 'PHL', AE: 'ARE', SA: 'SAU', AU: 'AUS', UN: 'UNO' };

export function renderSpecimen(spec, base) {
  const photo = document.getElementById('dp-photo');
  const guides = document.getElementById('dp-guides');
  const fields = document.getElementById('dp-fields');
  const mrz = document.getElementById('mrz');
  drawGuilloche(document.getElementById('guilloche'));

  photo.style.aspectRatio = `${spec.w} / ${spec.h}`;
  photo.style.setProperty('--bg', spec.bgOptions[0].hex);
  // Silhouette + head-height brackets in a viewBox measured in mm.
  const W = spec.w, H = spec.h;
  const head = (spec.head[0] + spec.head[1]) / 2;
  const top = spec.eyes ? H - (spec.eyes[0] + spec.eyes[1]) / 2 - head * 0.48 : (H - head) * 0.42;
  const cx = W / 2, chin = top + head;
  const fw = head * 0.58;
  guides.setAttribute('viewBox', `0 0 ${W} ${H}`);
  guides.innerHTML = `
    <path class="sil" d="M${cx - fw * 0.5} ${top + head * 0.42}
      C${cx - fw * 0.52} ${top + head * 0.05}, ${cx + fw * 0.52} ${top + head * 0.05}, ${cx + fw * 0.5} ${top + head * 0.42}
      C${cx + fw * 0.5} ${top + head * 0.78}, ${cx + fw * 0.2} ${chin}, ${cx} ${chin}
      C${cx - fw * 0.2} ${chin}, ${cx - fw * 0.5} ${top + head * 0.78}, ${cx - fw * 0.5} ${top + head * 0.42}Z
      M${cx - fw * 0.28} ${chin - head * 0.08} L${cx - fw * 0.3} ${chin + head * 0.06} C${cx - W * 0.45} ${chin + head * 0.12}, ${cx - W * 0.5} ${H}, ${cx - W * 0.5} ${H + 2}
      L${cx + W * 0.5} ${H + 2} C${cx + W * 0.5} ${H}, ${cx + W * 0.45} ${chin + head * 0.12}, ${cx + fw * 0.3} ${chin + head * 0.06} L${cx + fw * 0.28} ${chin - head * 0.08}"/>
    <g class="br">
      <path d="M${W - 3.2} ${top} h2 M${W - 2.2} ${top} V${chin} M${W - 3.2} ${chin} h2"/>
      <path class="dash" d="M2 ${top} H${W - 4} M2 ${chin} H${W - 4}"/>
    </g>
    <text class="br-label" x="${W - 3.6}" y="${(top + chin) / 2}" text-anchor="end" dominant-baseline="middle">${spec.headGiven ? `${fmtMM(spec.head[0])}–${fmtMM(spec.head[1])} mm` : ''}</text>`;

  const d = spec.digital;
  const digital = d ? `${d.w} × ${d.h} px${d.maxKB < 2000 ? `, ${t('sp.maxKB', { kb: d.maxKB })}` : ''}` : t('sp.printOnly');
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  fields.innerHTML = `
    <div><dt>${esc(t('sp.document'))}</dt><dd>${flagImg(flagCode(spec.iso), base)} <span>${esc(docTitle(spec))}</span></dd></div>
    <div><dt>${esc(t('sp.size'))}</dt><dd dir="ltr">${sizeLabel(spec)}</dd></div>
    <div><dt>${esc(t('sp.head'))}</dt><dd>${spec.headGiven ? `<span dir="ltr">${fmtMM(spec.head[0])}–${fmtMM(spec.head[1])} mm</span>` : esc(t('sp.headAuto'))}</dd></div>
    <div><dt>${esc(t('sp.bg'))}</dt><dd><span class="sw" style="background:${spec.bgOptions[0].hex}"></span>${esc(spec.generic ? t('sp.anyLight') : bgList(spec))}</dd></div>
    <div><dt>${esc(t('sp.upload'))}</dt><dd>${esc(digital)}</dd></div>`;

  const code = ISO3[spec.iso] || 'UNO';
  // The MRZ is always Latin capitals, like a real passport.
  const l1 = mrzLine(`P<${code}${spec.slug.replace(/-/g, ' ')} ${fmtMM(spec.w)}X${fmtMM(spec.h)}MM`);
  const l2 = mrzLine(`${spec.bg[0]} BACKGROUND MADE ON DEVICE`);
  mrz.replaceChildren(...[l1, l2].map((t) => Object.assign(document.createElement('span'), { textContent: t })));
}
