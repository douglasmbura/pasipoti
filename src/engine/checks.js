import { eyeState } from './eyes.js';

// Compliance checks. Each returns { id, label, status: 'pass'|'warn'|'fail'|'info', detail }.

/** Lighting, sharpness and background statistics from the source image. */
export function imageStats(work, m, mask) {
  const pad = m.faceWidth * 0.05;
  const xs = [m.eL.x, m.eR.x, m.faceCenter.x - m.faceWidth / 2, m.faceCenter.x + m.faceWidth / 2];
  const x0 = Math.max(0, Math.min(...xs) + pad), x1 = Math.min(work.width, Math.max(...xs) - pad);
  const y0 = Math.max(0, m.forehead.y), y1 = Math.min(work.height, m.chin.y);
  const w = Math.max(8, Math.round(x1 - x0)), h = Math.max(8, Math.round(y1 - y0));
  const S = 160 / Math.max(w, h);
  const c = document.createElement('canvas');
  c.width = Math.max(8, Math.round(w * S)); c.height = Math.max(8, Math.round(h * S));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(work, x0, y0, w, h, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const L = new Float32Array(c.width * c.height);
  let sum = 0, left = 0, right = 0, nl = 0, nr = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    L[p] = l; sum += l;
    const x = p % c.width;
    if (x < c.width * 0.4) { left += l; nl++; } else if (x > c.width * 0.6) { right += l; nr++; }
  }
  const mean = sum / L.length;
  const lm = left / (nl || 1), rm = right / (nr || 1);
  const evenness = Math.abs(lm - rm) / Math.max(lm, rm, 1);
  // Sharpness: variance of the Laplacian.
  let ls = 0, ls2 = 0, n = 0;
  for (let y = 1; y < c.height - 1; y++) for (let x = 1; x < c.width - 1; x++) {
    const i = y * c.width + x;
    const v = 4 * L[i] - L[i - 1] - L[i + 1] - L[i - c.width] - L[i + c.width];
    ls += v; ls2 += v * v; n++;
  }
  const lapVar = ls2 / n - (ls / n) ** 2;

  // Background uniformity in the original photo.
  const bc = document.createElement('canvas');
  bc.width = mask.width; bc.height = mask.height;
  const bctx = bc.getContext('2d', { willReadFrequently: true });
  bctx.drawImage(work, 0, 0, bc.width, bc.height);
  const bd = bctx.getImageData(0, 0, bc.width, bc.height).data;
  let bs = 0, bs2 = 0, bn = 0;
  for (let i = 0; i < mask.data.length; i += 3) {
    if (mask.data[i] < 0.15) {
      const l = 0.2126 * bd[i * 4] + 0.7152 * bd[i * 4 + 1] + 0.0722 * bd[i * 4 + 2];
      bs += l; bs2 += l * l; bn++;
    }
  }
  const bgMean = bn ? bs / bn : 255;
  const bgStd = bn ? Math.sqrt(Math.max(0, bs2 / bn - bgMean ** 2)) : 0;
  return { mean, evenness, lapVar, bgMean, bgStd, bgShare: bn / (mask.data.length / 3) };
}

function yawPitch(matrix) {
  if (!matrix) return { yaw: 0, pitch: 0 };
  // Column-major 4×4 rotation part.
  const r20 = matrix[2], r21 = matrix[6], r22 = matrix[10];
  const yaw = Math.atan2(-r20, Math.hypot(r21, r22)) * 180 / Math.PI;
  const pitch = Math.atan2(r21, r22) * 180 / Math.PI;
  return { yaw, pitch };
}

export function runChecks({ faces, m, stats, metrics, spec, removeBg, srcScale, glasses, glassesAnswer }) {
  const out = [];
  const add = (id, label, status, detail, actions) => out.push({ id, label, status, detail, actions });

  if (!faces.length) {
    add('face', 'Face found', 'fail', 'No face found. Use a clear, front-facing photo with your whole face visible.');
    return out;
  }
  add('face', 'One person in the photo', faces.length === 1 ? 'pass' : 'fail',
    faces.length === 1 ? 'Exactly one face found.' : `${faces.length} faces found. Use a photo with only you in it — we used the largest face.`);

  // Head size
  const [hMin, hMax] = spec.head;
  const hs = metrics.headMM;
  const headOk = hs >= hMin - 0.3 && hs <= hMax + 0.3;
  add('head', 'Head size', headOk ? 'pass' : spec.headGiven ? 'fail' : 'warn',
    `Chin to crown is ${hs.toFixed(1)} mm (${spec.headGiven ? 'required' : 'recommended'} ${hMin.toFixed(0)}–${hMax.toFixed(0)} mm).${headOk ? '' : ' Use Zoom to adjust.'}`);

  // Position
  const top = metrics.topGapMM;
  const centred = Math.abs(metrics.centerOffset) < 0.04;
  let posStatus = centred && top > 0.5 ? 'pass' : 'warn';
  let posDetail = centred ? 'Head is centred.' : 'Head is off-centre — drag the photo to centre it.';
  if (top <= 0.5) { posStatus = 'fail'; posDetail = 'The top of the head touches or leaves the frame. Zoom out or move the photo down.'; }
  if (spec.eyes) {
    const e = metrics.eyesFromBottomMM;
    const eyeOk = e >= spec.eyes[0] - 0.4 && e <= spec.eyes[1] + 0.4;
    if (!eyeOk && posStatus === 'pass') { posStatus = 'warn'; }
    posDetail += ` Eyes are ${e.toFixed(1)} mm from the bottom (required ${spec.eyes[0].toFixed(1)}–${spec.eyes[1].toFixed(1)} mm).`;
  }
  add('position', 'Head position', posStatus, posDetail);

  if (m.cutOff) add('crown', 'Top of head visible', 'warn', 'The top of your head may be cut off in the original. Use a photo with space above your hair.');

  // Pose
  const tilt = Math.abs(metrics.tiltDeg);
  const origRoll = Math.abs(m.roll * 180 / Math.PI);
  add('tilt', 'Head straight', tilt < 3 ? 'pass' : 'warn',
    tilt < 3 ? (origRoll > 1.5 ? `Straightened automatically (was tilted ${origRoll.toFixed(0)}°).` : 'Eyes are level.') : `Head is tilted ${tilt.toFixed(0)}°. Use Rotate or Auto-fit.`);

  const { yaw, pitch } = yawPitch(faces[0].matrix);
  const facing = Math.abs(yaw) < 9 && Math.abs(pitch) < 12;
  add('facing', 'Head facing forward', facing ? 'pass' : 'fail',
    facing ? 'Looking straight at the camera.' : `Your head is turned (${Math.abs(yaw) >= 9 ? `${Math.abs(yaw).toFixed(0)}° sideways` : `${Math.abs(pitch).toFixed(0)}° up or down`}). Retake facing the camera squarely.`);

  // Expression
  const eyes = eyeState(faces[0]);
  add('eyes', 'Eyes open', eyes.open.status, eyes.open.detail);
  add('gaze', 'Eyes on the camera', eyes.gaze.status, eyes.gaze.detail);
  const s = faces[0].shapes;
  const smile = ((s.mouthSmileLeft || 0) + (s.mouthSmileRight || 0)) / 2;
  const jaw = s.jawOpen || 0;
  const neutral = smile < 0.35 && jaw < 0.2;
  add('expression', 'Neutral expression', neutral ? 'pass' : 'warn',
    neutral ? 'Neutral expression, mouth closed.' : smile >= 0.35 ? 'You are smiling. Most countries require a neutral expression with your mouth closed.' : 'Your mouth is open. Close your mouth for the photo.');

  // Lighting
  const bright = stats.mean;
  let lightStatus = 'pass', lightDetail = 'Face is evenly lit.';
  if (bright < 70) { lightStatus = 'warn'; lightDetail = 'The face is dark. Face a window or light source.'; }
  else if (bright > 215) { lightStatus = 'warn'; lightDetail = 'The face is overexposed. Move away from direct light.'; }
  else if (stats.evenness > 0.28) { lightStatus = 'warn'; lightDetail = 'One side of your face is in shadow. Face the light evenly.'; }
  add('lighting', 'Lighting', lightStatus, lightDetail);

  add('sharp', 'Sharp focus', stats.lapVar > 40 ? 'pass' : 'warn', stats.lapVar > 40 ? 'The photo is in focus.' : 'The photo looks blurry. Hold the camera steady and tap to focus.');

  const up = metrics.upscale * (1 / srcScale);
  add('resolution', 'Resolution', up < 1.25 ? 'pass' : up < 2 ? 'warn' : 'fail',
    up < 1.25 ? 'Enough detail for 300 DPI printing.' : 'Your photo is low resolution and will look soft when printed. Use the original camera photo, not a screenshot.');

  // Background
  if (removeBg) add('background', 'Background', 'pass', `Replaced with a plain ${spec.bgName.toLowerCase()} background.`);
  else {
    const ok = stats.bgStd < 14;
    add('background', 'Background', ok ? 'pass' : 'fail', ok ? 'Background looks plain.' : 'Background is not plain. Turn on "Replace background".');
  }

  add('glasses', 'Glasses', ...glassesCheck(spec, glasses, glassesAnswer));
  return out;
}

function glassesCheck(spec, g = {}, answer = null) {
  const rule = spec.glassesRule || 'discouraged';
  const wearing = answer === 'yes' || (answer !== 'no' && g.detected);
  const how = answer === 'yes' ? 'You told us you are wearing glasses.' : 'Glasses detected.';
  if (wearing) {
    const undo = answer === 'yes'
      ? [{ id: 'no', label: 'No glasses after all' }]
      : [{ id: 'no', label: "I'm not wearing glasses" }];
    if (rule === 'banned') return ['fail', `${how} ${spec.shortCountry || 'This document'} does not accept glasses — take them off and retake the photo.`, undo];
    if (g.glare > 0.012) return ['fail', `${how} There is glare on the lenses. Tilt the glasses slightly down or take them off.`, undo];
    if (rule === 'discouraged') return ['warn', `${how} They are discouraged for this document — taking them off is safest.`, undo];
    return ['warn', `${how} Allowed if your eyes are fully visible with no glare or tint.`, undo];
  }
  if (answer === 'no') return ['pass', 'No glasses.', [{ id: 'yes', label: 'Actually, I am' }]];
  // Not detected and not answered: thin or rimless frames can be missed, so ask.
  return ['ask', 'Are you wearing glasses? Thin and rimless frames can be hard to spot.',
    [{ id: 'no', label: 'No glasses' }, { id: 'yes', label: 'Yes, I am' }]];
}

export function summarise(checks) {
  const fails = checks.filter((c) => c.status === 'fail').length;
  const warns = checks.filter((c) => c.status === 'warn' || c.status === 'ask').length;
  if (fails) return { status: 'fail', text: `${fails} problem${fails > 1 ? 's' : ''} to fix` };
  if (warns) return { status: 'warn', text: `Looks good — ${warns} thing${warns > 1 ? 's' : ''} to review` };
  return { status: 'pass', text: 'Ready — meets the requirements we can check' };
}
