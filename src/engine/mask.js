// Mask clean-up: keep only the person attached to the chosen face, and fill enclosed holes
// (e.g. a white shirt collar misread as background). Works at mask resolution (≤ 768 px).

export function cleanMask(mask, seed) {
  const { width: w, height: h, data } = mask;
  const n = w * h;
  const on = new Uint8Array(n);
  for (let i = 0; i < n; i++) on[i] = data[i] >= 0.5 ? 1 : 0;

  // 1. Flood-fill the person component from the face seed.
  const sx = Math.min(w - 1, Math.max(0, Math.round(seed.x / mask.scale)));
  const sy = Math.min(h - 1, Math.max(0, Math.round(seed.y / mask.scale)));
  const keep = new Uint8Array(n);
  const stack = new Int32Array(n);
  let top = 0;
  let start = sy * w + sx;
  if (!on[start]) {
    // Seed fell on a gap: search a small neighbourhood for a person pixel.
    let found = -1;
    for (let r = 1; r < 12 && found < 0; r++) for (let dy = -r; dy <= r && found < 0; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = sx + dx, y = sy + dy;
      if (x >= 0 && y >= 0 && x < w && y < h && on[y * w + x]) { found = y * w + x; break; }
    }
    if (found < 0) return mask;
    start = found;
  }
  stack[top++] = start; keep[start] = 1;
  while (top) {
    const i = stack[--top];
    const x = i % w, y = (i / w) | 0;
    if (x > 0 && on[i - 1] && !keep[i - 1]) { keep[i - 1] = 1; stack[top++] = i - 1; }
    if (x < w - 1 && on[i + 1] && !keep[i + 1]) { keep[i + 1] = 1; stack[top++] = i + 1; }
    if (y > 0 && on[i - w] && !keep[i - w]) { keep[i - w] = 1; stack[top++] = i - w; }
    if (y < h - 1 && on[i + w] && !keep[i + w]) { keep[i + w] = 1; stack[top++] = i + w; }
  }

  // 2. Background reachable from the top, left and right edges stays background;
  //    anything else not kept is an enclosed hole → person. (The bottom edge is usually the body.)
  const outside = new Uint8Array(n);
  top = 0;
  const pushBg = (i) => { if (!keep[i] && !outside[i]) { outside[i] = 1; stack[top++] = i; } };
  for (let x = 0; x < w; x++) pushBg(x);
  for (let y = 0; y < h; y++) { pushBg(y * w); pushBg(y * w + w - 1); }
  while (top) {
    const i = stack[--top];
    const x = i % w, y = (i / w) | 0;
    if (x > 0) pushBg(i - 1);
    if (x < w - 1) pushBg(i + 1);
    if (y > 0) pushBg(i - w);
    if (y < h - 1) pushBg(i + w);
  }

  // Only small enclosed regions count as holes; big ones (e.g. a gap between arm and body
  // that opens onto the bottom edge) stay background.
  const seen = new Uint8Array(n);
  const maxHole = n * 0.015;
  for (let s = 0; s < n; s++) {
    if (keep[s] || outside[s] || seen[s]) continue;
    const comp = [];
    top = 0; stack[top++] = s; seen[s] = 1;
    while (top) {
      const i = stack[--top];
      comp.push(i);
      const x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && !keep[j] && !outside[j] && !seen[j]) { seen[j] = 1; stack[top++] = j; }
      }
    }
    if (comp.length > maxHole) for (const i of comp) outside[i] = 1;
  }

  // 3. Rebuild a soft mask: keep the soft edge near the person, drop stray blobs, fill holes.
  const out = new Float32Array(n);
  const grown = dilate(keep, w, h, 2);
  for (let i = 0; i < n; i++) {
    if (keep[i]) out[i] = Math.max(data[i], 0.5);
    else if (!outside[i]) out[i] = 1; // enclosed hole
    else out[i] = grown[i] ? data[i] : 0; // soft edge only next to the person
  }
  return { ...mask, data: out };
}

function dilate(src, w, h, r) {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!src[y * w + x]) continue;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) out[yy * w + xx] = 1;
    }
  }
  return out;
}
