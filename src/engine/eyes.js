// Eye openness, gaze and glasses detection from face landmarks + pixels.
// Thresholds were calibrated on a set of labelled faces (open/smiling/squinting eyes,
// thick and thin frames, no glasses).

const dist = (P, a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);

/** Eye aspect ratio: lid opening ÷ eye width. Open ≈ 0.22–0.43, closed < 0.13. */
function ear(P, side) {
  return side === 'a'
    ? (dist(P, 159, 145) + dist(P, 158, 153)) / (2 * dist(P, 33, 133))
    : (dist(P, 386, 374) + dist(P, 385, 380)) / (2 * dist(P, 362, 263));
}

export function eyeState(face) {
  const P = face.pts, s = face.shapes;
  const eyes = [
    { ear: ear(P, 'a'), blink: s.eyeBlinkRight || 0 }, // image-left eye = subject's right
    { ear: ear(P, 'b'), blink: s.eyeBlinkLeft || 0 },
  ];
  const closed = eyes.map((e) => e.blink > 0.55 || e.ear < 0.13);
  const half = eyes.map((e) => e.blink > 0.42 || e.ear < 0.17);

  // Gaze: blendshapes report where each iris points. Both eyes must agree.
  const lookH = Math.max(
    Math.min(s.eyeLookInLeft || 0, s.eyeLookOutRight || 0),
    Math.min(s.eyeLookOutLeft || 0, s.eyeLookInRight || 0),
  );
  const lookUp = Math.min(s.eyeLookUpLeft || 0, s.eyeLookUpRight || 0);
  const lookDown = Math.min(s.eyeLookDownLeft || 0, s.eyeLookDownRight || 0);

  let open;
  if (closed[0] && closed[1]) open = { status: 'fail', detail: 'Your eyes are closed. Retake with both eyes open.' };
  else if (closed[0] || closed[1]) open = { status: 'fail', detail: 'One eye looks closed. Retake with both eyes fully open.' };
  else if (half[0] || half[1]) open = { status: 'warn', detail: 'Your eyes look half-closed or squinting. Relax your face and open your eyes naturally.' };
  else open = { status: 'pass', detail: 'Both eyes are open.' };

  let gaze;
  if (lookH > 0.45) gaze = { status: 'warn', detail: 'You are looking to the side. Look straight into the camera lens.' };
  else if (lookUp > 0.62) gaze = { status: 'warn', detail: 'You are looking up. Look straight into the camera lens.' };
  else if (lookDown > 0.62) gaze = { status: 'warn', detail: 'You are looking down. Hold the camera at eye level and look into the lens.' };
  else gaze = { status: 'pass', detail: 'Looking into the camera.' };

  return { open, gaze, ear: eyes.map((e) => +e.ear.toFixed(3)) };
}

/**
 * Glasses detection. Frames leave a dark curve at a steady distance around each eye
 * and a horizontal edge across the bridge of the nose. Reliable for dark/thick frames;
 * thin or rimless frames are not reliably visible, so callers should also ask the user.
 */
export function detectGlasses(face, work) {
  const P = face.pts;
  const eyeDist = dist(P, 33, 263);
  if (eyeDist < 60) return { detected: false, score: 0, glare: 0, reliable: false };
  const ang = Math.atan2(P[263].y - P[33].y, P[263].x - P[33].x);
  const ux = { x: Math.cos(ang), y: Math.sin(ang) }, uy = { x: -Math.sin(ang), y: Math.cos(ang) };
  const k = eyeDist / 100; // face-normalised units: 100 = outer-corner to outer-corner
  const o = { x: (P[33].x + P[263].x) / 2, y: (P[33].y + P[263].y) / 2 };

  // Read only the pixels around the eyes.
  const R = 80 * k;
  const bx = Math.max(0, Math.floor(o.x - R)), by = Math.max(0, Math.floor(o.y - R * 0.7));
  const bw = Math.min(work.width - bx, Math.ceil(2 * R)), bh = Math.min(work.height - by, Math.ceil(R * 1.6));
  const img = work.getContext('2d', { willReadFrequently: true }).getImageData(bx, by, bw, bh).data;
  const at = (u, v) => {
    const x = Math.round(o.x + ux.x * u * k + uy.x * v * k) - bx;
    const y = Math.round(o.y + ux.y * u * k + uy.y * v * k) - by;
    if (x < 0 || y < 0 || x >= bw || y >= bh) return 0;
    const i = (y * bw + x) * 4;
    return 0.2126 * img[i] + 0.7152 * img[i + 1] + 0.0722 * img[i + 2];
  };
  const rowEdge = (u0, u1, v) => { let t = 0, n = 0; for (let u = u0; u <= u1; u++) { t += Math.abs(at(u, v + 1.2) - at(u, v - 1.2)); n++; } return t / n; };
  const maxRow = (u0, u1, v0, v1) => { let m = 0; for (let v = v0; v <= v1; v += 0.5) m = Math.max(m, rowEdge(u0, u1, v)); return m; };

  let base = 0, bn = 0;
  for (let v = 32; v <= 46; v += 2) { base += rowEdge(-40, -22, v) + rowEdge(22, 40, v); bn += 2; }
  base = base / bn + 2;
  const bridge = maxRow(-7, 7, -18, 6) / base;

  const ring = (cx) => {
    const depths = [];
    for (let deg = -20; deg <= 200; deg += 10) {
      const t = (deg * Math.PI) / 180, cu = Math.cos(t), cv = Math.sin(t);
      const prof = [];
      for (let r = 10; r <= 40; r += 0.5) prof.push(at(cx + cu * r, cv * r * 0.8));
      let best = 0;
      for (let i = 8; i < prof.length - 8; i++) {
        let lo = 0, hi = 0;
        for (let j = 4; j <= 8; j++) { lo = Math.max(lo, prof[i - j]); hi = Math.max(hi, prof[i + j]); }
        best = Math.max(best, Math.min(lo, hi) - prof[i]);
      }
      depths.push(best);
    }
    depths.sort((a, b) => a - b);
    return depths[depths.length >> 1];
  };
  const ringMed = (ring(-33) + ring(33)) / 2;
  const score = ringMed / 40 + bridge / 4;

  // Glare: near-white pixels on the lens area around (not inside) the eye opening.
  let bright = 0, tot = 0;
  for (const cx of [-33, 33]) {
    for (let v = -16; v <= 16; v += 1) for (let u = -24; u <= 24; u += 1) {
      const e = (u / 15) ** 2 + (v / 7) ** 2; // skip the eye opening itself (catchlights are normal)
      if (e < 1.3) continue;
      tot++;
      if (at(cx + u, v) > 246) bright++;
    }
  }
  return { detected: score >= 2.2, score: +score.toFixed(2), glare: bright / tot, reliable: eyeDist >= 90 };
}
