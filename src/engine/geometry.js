// Face measurements and the source → photo transform.
// A transform T = { scale, angle, tx, ty } maps a source point p to
// out = scale · R(angle) · p + (tx, ty)

export const DPI = 300;
export const pxPerMM = (dpi = DPI) => dpi / 25.4;

const LM = { forehead: 10, chin: 152, irisA: 468, irisB: 473, sideA: 234, sideB: 454, nose: 1, eyeA: 33, eyeB: 263 };

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
const len = (a) => Math.hypot(a.x, a.y);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const dot = (a, b) => a.x * b.x + a.y * b.y;

function maskAt(mask, p) {
  const x = Math.round(p.x / mask.scale), y = Math.round(p.y / mask.scale);
  if (x < 0 || y < 0 || x >= mask.width || y >= mask.height) return -1; // outside image
  return mask.data[y * mask.width + x];
}

/** Measure the key geometry of one face (source pixel coordinates). */
export function measureFace(face, mask) {
  const P = face.pts;
  let eL = P[LM.irisA] || P[LM.eyeA], eR = P[LM.irisB] || P[LM.eyeB];
  if (eL.x > eR.x) [eL, eR] = [eR, eL];
  const roll = Math.atan2(eR.y - eL.y, eR.x - eL.x); // radians, + = clockwise tilt in image
  const chin = P[LM.chin];
  const forehead = P[LM.forehead];
  const up = norm(sub(forehead, chin));
  const across = { x: -up.y, y: up.x };
  const faceLen = len(sub(forehead, chin));
  const sideA = P[LM.sideA], sideB = P[LM.sideB];
  const faceWidth = Math.abs(dot(sub(sideB, sideA), across));
  const faceCenter = mul(add(sideA, sideB), 0.5);

  // Find the crown (top of hair) by walking up the person mask from the forehead.
  let best = 0, cutOff = false, found = false;
  const step = Math.max(1, mask.scale);
  for (const off of [-0.3, -0.15, 0, 0.15, 0.3]) {
    const start = add(forehead, mul(across, off * faceWidth));
    let t = 0, last = 0;
    const maxT = faceLen * 0.9;
    while (t < maxT) {
      const v = maskAt(mask, add(start, mul(up, t)));
      if (v === -1) { cutOff = true; last = t; break; }
      if (v < 0.5) break;
      last = t;
      t += step;
    }
    if (last > 0) found = true;
    best = Math.max(best, last);
  }
  // Sanity limits relative to the face: hair adds 8%–60% of forehead→chin length.
  const minT = faceLen * 0.08, maxT = faceLen * 0.6;
  let crownT = found ? Math.min(Math.max(best, minT), maxT) : faceLen * 0.22;
  const crown = add(forehead, mul(up, crownT));
  const headPx = dot(sub(crown, chin), up);
  const eyeMid = mul(add(eL, eR), 0.5);

  return { roll, chin, crown, forehead, eyeMid, eL, eR, faceWidth, faceCenter, headPx, faceLen, cutOff, up };
}

export function apply(T, p) {
  const c = Math.cos(T.angle), s = Math.sin(T.angle);
  return { x: T.scale * (c * p.x - s * p.y) + T.tx, y: T.scale * (s * p.x + c * p.y) + T.ty };
}

/** Compute the automatic transform that places the head per the document spec. */
export function autoTransform(m, spec, W, H) {
  const k = pxPerMM();
  const angle = -m.roll;
  const targetHead = ((spec.head[0] + spec.head[1]) / 2) * k;
  const scale = targetHead / m.headPx;
  const T0 = { scale, angle, tx: 0, ty: 0 };
  const crown = apply(T0, m.crown);
  const chin = apply(T0, m.chin);
  const center = apply(T0, m.faceCenter);
  const eyes = apply(T0, m.eyeMid);
  const headH = chin.y - crown.y;
  let topY;
  if (spec.eyes) {
    const eyeTarget = H - ((spec.eyes[0] + spec.eyes[1]) / 2) * k;
    topY = eyeTarget - (eyes.y - crown.y);
    topY = Math.max(topY, H * 0.04);
  } else {
    topY = Math.max((H - headH) * 0.42, H * 0.04);
  }
  return { scale, angle, tx: W / 2 - center.x, ty: topY - crown.y };
}

export function zoomAround(T, factor, pivot) {
  return { ...T, scale: T.scale * factor, tx: pivot.x + (T.tx - pivot.x) * factor, ty: pivot.y + (T.ty - pivot.y) * factor };
}

export function rotateAround(T, d, pivot) {
  const c = Math.cos(d), s = Math.sin(d);
  const dx = T.tx - pivot.x, dy = T.ty - pivot.y;
  return { ...T, angle: T.angle + d, tx: pivot.x + c * dx - s * dy, ty: pivot.y + s * dx + c * dy };
}

/** Geometry of the face inside the output photo, in millimetres. */
export function outputMetrics(m, T, W, H) {
  const k = pxPerMM();
  const crown = apply(T, m.crown), chin = apply(T, m.chin), center = apply(T, m.faceCenter), eyes = apply(T, m.eyeMid);
  return {
    crown, chin, center, eyes,
    headMM: Math.hypot(chin.x - crown.x, chin.y - crown.y) / k,
    topGapMM: crown.y / k,
    chinGapMM: (H - chin.y) / k,
    eyesFromBottomMM: (H - eyes.y) / k,
    centerOffset: (center.x - W / 2) / W,
    tiltDeg: ((m.roll + T.angle) * 180) / Math.PI,
    upscale: T.scale,
  };
}
