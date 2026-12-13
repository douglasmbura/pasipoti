// Compositing, exports (JPEG at exact size / file-size limits), print sheets and PDF.
import { pxPerMM, DPI } from './geometry.js';

/** Build a cut-out of the person (source resolution) with a soft, refined alpha edge. */
export function buildPersonLayer(work, mask) {
  // 1. Mask → canvas at mask resolution, alpha from confidence with an edge-sharpening curve.
  const mc = document.createElement('canvas');
  mc.width = mask.width; mc.height = mask.height;
  const mctx = mc.getContext('2d');
  const id = mctx.createImageData(mask.width, mask.height);
  for (let i = 0; i < mask.data.length; i++) {
    const v = mask.data[i];
    const a = v <= 0.3 ? 0 : v >= 0.7 ? 1 : (v - 0.3) / 0.4;
    const s = a * a * (3 - 2 * a); // smoothstep
    id.data[i * 4 + 3] = Math.round(s * 255);
  }
  mctx.putImageData(id, 0, 0);

  // 2. Upscale mask to work size with smoothing and a gentle feather.
  const layer = document.createElement('canvas');
  layer.width = work.width; layer.height = work.height;
  const ctx = layer.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const feather = Math.max(0.6, work.width / 1400);
  ctx.filter = `blur(${feather.toFixed(2)}px)`;
  ctx.drawImage(mc, 0, 0, work.width, work.height);
  ctx.filter = 'none';
  // 3. Keep source pixels only where the mask is.
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(work, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  return layer;
}

/**
 * Draw the photo into ctx (W×H). opts: { T, bg, removeBg, work, person, adjust:{brightness,contrast} }
 */
export function drawPhoto(ctx, W, H, opts) {
  const { T, bg, removeBg, work, person, adjust } = opts;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const c = Math.cos(T.angle) * T.scale, s = Math.sin(T.angle) * T.scale;
  ctx.setTransform(c, s, -s, c, T.tx, T.ty);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const b = adjust?.brightness ?? 100, k = adjust?.contrast ?? 100;
  if (b !== 100 || k !== 100) ctx.filter = `brightness(${b}%) contrast(${k}%)`;
  ctx.drawImage(removeBg && person ? person : work, 0, 0);
  ctx.restore();
}

export function renderToCanvas(W, H, opts) {
  const c = document.createElement('canvas');
  c.width = Math.round(W); c.height = Math.round(H);
  drawPhoto(c.getContext('2d'), c.width, c.height, opts);
  return c;
}

/** Map a print-frame transform onto a different pixel frame (digital upload size). */
export function retargetTransform(T, fromW, fromH, toW, toH) {
  const k = toW / fromW;
  const dy = (toH - fromH * k) / 2;
  return { scale: T.scale * k, angle: T.angle, tx: T.tx * k, ty: T.ty * k + dy };
}

const toBlob = (canvas, q) => new Promise((r) => canvas.toBlob(r, 'image/jpeg', q));

/** Write DPI into the JFIF header so the file prints at its true physical size. */
export async function setJpegDpi(blob, dpi = DPI) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  // JFIF APP0: FF D8 FF E0 len(2) 'JFIF\0' ver(2) units(1) xd(2) yd(2)
  if (buf[2] === 0xff && buf[3] === 0xe0 && buf[6] === 0x4a && buf[7] === 0x46) {
    buf[13] = 1; buf[14] = dpi >> 8; buf[15] = dpi & 255; buf[16] = dpi >> 8; buf[17] = dpi & 255;
  }
  return new Blob([buf], { type: 'image/jpeg' });
}

/** Encode JPEG, searching quality to fit within [minKB, maxKB]. */
export async function encodeJpeg(canvas, { maxKB = Infinity, minKB = 0, dpi = DPI } = {}) {
  let lo = 0.4, hi = 0.95, best = null;
  let blob = await toBlob(canvas, hi);
  if (blob.size / 1024 <= maxKB) best = blob;
  else {
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      const b = await toBlob(canvas, mid);
      if (b.size / 1024 <= maxKB) { best = b; lo = mid; } else hi = mid;
    }
    if (!best) {
      // Still too big at low quality: shrink dimensions as a last resort.
      const c2 = document.createElement('canvas');
      c2.width = Math.round(canvas.width * 0.8); c2.height = Math.round(canvas.height * 0.8);
      c2.getContext('2d').drawImage(canvas, 0, 0, c2.width, c2.height);
      return encodeJpeg(c2, { maxKB, minKB, dpi });
    }
  }
  if (best.size / 1024 < minKB) best = await toBlob(canvas, 1.0);
  return setJpegDpi(best, dpi);
}

export const SHEETS = {
  '4x6': { name: '4 × 6 in (10 × 15 cm) photo paper', w: 152.4, h: 101.6 },
  a4: { name: 'A4 paper', w: 210, h: 297 },
  letter: { name: 'US Letter paper', w: 215.9, h: 279.4 },
};

/** Lay out as many copies as fit (up to max) with cut guides. */
export function renderSheet(photo, spec, sheetKey, max = 12) {
  const sheet = SHEETS[sheetKey];
  const k = pxPerMM();
  const W = Math.round(sheet.w * k), H = Math.round(sheet.h * k);
  const gap = 3 * k, margin = 5 * k;
  const pw = spec.w * k, ph = spec.h * k;
  const cols = Math.max(1, Math.floor((W - 2 * margin + gap) / (pw + gap)));
  const rows = Math.max(1, Math.floor((H - 2 * margin - 6 * k + gap) / (ph + gap)));
  const count = Math.min(cols * rows, max);
  const usedCols = Math.min(cols, count);
  const usedRows = Math.ceil(count / usedCols);
  const gridW = usedCols * pw + (usedCols - 1) * gap;
  const gridH = usedRows * ph + (usedRows - 1) * gap;
  const ox = (W - gridW) / 2, oy = (H - gridH) / 2;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingQuality = 'high';
  for (let i = 0; i < count; i++) {
    const x = ox + (i % usedCols) * (pw + gap), y = oy + Math.floor(i / usedCols) * (ph + gap);
    ctx.drawImage(photo, x, y, pw, ph);
    ctx.strokeStyle = '#b9bec6';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(x - 0.5, y - 0.5, pw + 1, ph + 1);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#7a8291';
  ctx.font = `${Math.round(2.4 * k)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`${spec.title} · ${spec.w} × ${spec.h} mm · print at 100% / actual size`, W / 2, H - 3 * k);
  return { canvas: c, count, sheet };
}

/** Minimal single-page PDF that embeds a JPEG at an exact physical size. */
export async function jpegToPdf(jpegBlob, pxW, pxH, mmW, mmH) {
  const jpg = new Uint8Array(await jpegBlob.arrayBuffer());
  const ptW = (mmW / 25.4) * 72, ptH = (mmH / 25.4) * 72;
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let pos = 0;
  const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); pos += b.length; };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const obj = (n, body) => { offsets[n] = pos; push(`${n} 0 obj\n${body}\nendobj\n`); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = pos;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
  push(jpg);
  push('\nendstream\nendobj\n');
  const content = `q ${ptW.toFixed(2)} 0 0 ${ptH.toFixed(2)} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = pos;
  let x = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) x += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(x);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
