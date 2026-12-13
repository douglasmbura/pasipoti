import { eyeState } from './eyes.js';
import { t, tn } from '../i18n/t.js';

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

export function runChecks({ faces, m, stats, metrics, spec, removeBg, srcScale, glasses, glassesAnswer, bgLabel }) {
  const out = [];
  const add = (id, labelKey, status, detail, actions) => out.push({ id, label: t(labelKey), status, detail, actions });
  const f1 = (v) => v.toFixed(1), f0 = (v) => v.toFixed(0);

  if (!faces.length) {
    add('face', 'c.face', 'fail', t('c.face.none'));
    return out;
  }
  add('face', 'c.one', faces.length === 1 ? 'pass' : 'fail', faces.length === 1 ? t('c.one.pass') : t('c.one.fail', { n: faces.length }));

  // Head size
  const [hMin, hMax] = spec.head;
  const hs = metrics.headMM;
  const headOk = hs >= hMin - 0.3 && hs <= hMax + 0.3;
  add('head', 'c.head', headOk ? 'pass' : spec.headGiven ? 'fail' : 'warn',
    t(spec.headGiven ? 'c.head.detail' : 'c.head.detailRec', { mm: f1(hs), min: f0(hMin), max: f0(hMax) }) + (headOk ? '' : ` ${t('c.head.fix')}`));

  // Position
  const top = metrics.topGapMM;
  const centred = Math.abs(metrics.centerOffset) < 0.04;
  let posStatus = centred && top > 0.5 ? 'pass' : 'warn';
  let posDetail = t(centred ? 'c.pos.centred' : 'c.pos.off');
  if (top <= 0.5) { posStatus = 'fail'; posDetail = t('c.pos.top'); }
  if (spec.eyes) {
    const e = metrics.eyesFromBottomMM;
    const eyeOk = e >= spec.eyes[0] - 0.4 && e <= spec.eyes[1] + 0.4;
    if (!eyeOk && posStatus === 'pass') posStatus = 'warn';
    posDetail += ` ${t('c.pos.eyes', { mm: f1(e), min: f1(spec.eyes[0]), max: f1(spec.eyes[1]) })}`;
  }
  add('position', 'c.pos', posStatus, posDetail);

  if (m.cutOff) add('crown', 'c.crown', 'warn', t('c.crown.cut'));

  // Pose
  const tilt = Math.abs(metrics.tiltDeg);
  const origRoll = Math.abs((m.roll * 180) / Math.PI);
  add('tilt', 'c.tilt', tilt < 3 ? 'pass' : 'warn',
    tilt < 3 ? (origRoll > 1.5 ? t('c.tilt.fixed', { deg: f0(origRoll) }) : t('c.tilt.level')) : t('c.tilt.warn', { deg: f0(tilt) }));

  const { yaw, pitch } = yawPitch(faces[0].matrix);
  const facing = Math.abs(yaw) < 9 && Math.abs(pitch) < 12;
  add('facing', 'c.facing', facing ? 'pass' : 'fail',
    facing ? t('c.facing.pass') : Math.abs(yaw) >= 9 ? t('c.facing.side', { deg: f0(Math.abs(yaw)) }) : t('c.facing.vert', { deg: f0(Math.abs(pitch)) }));

  // Eyes & expression
  const eyes = eyeState(faces[0]);
  add('eyes', 'c.eyes', eyes.open.status, t(eyes.open.key));
  add('gaze', 'c.gaze', eyes.gaze.status, t(eyes.gaze.key));
  const s = faces[0].shapes;
  const smile = ((s.mouthSmileLeft || 0) + (s.mouthSmileRight || 0)) / 2;
  const jaw = s.jawOpen || 0;
  const neutral = smile < 0.35 && jaw < 0.2;
  add('expression', 'c.expr', neutral ? 'pass' : 'warn', t(neutral ? 'c.expr.pass' : smile >= 0.35 ? 'c.expr.smile' : 'c.expr.open'));

  // Lighting
  const bright = stats.mean;
  let lightStatus = 'pass', lightKey = 'c.light.pass';
  if (bright < 70) { lightStatus = 'warn'; lightKey = 'c.light.dark'; }
  else if (bright > 215) { lightStatus = 'warn'; lightKey = 'c.light.bright'; }
  else if (stats.evenness > 0.28) { lightStatus = 'warn'; lightKey = 'c.light.shadow'; }
  add('lighting', 'c.light', lightStatus, t(lightKey));

  add('sharp', 'c.sharp', stats.lapVar > 40 ? 'pass' : 'warn', t(stats.lapVar > 40 ? 'c.sharp.pass' : 'c.sharp.warn'));

  const up = metrics.upscale * (1 / srcScale);
  add('resolution', 'c.res', up < 1.25 ? 'pass' : up < 2 ? 'warn' : 'fail', t(up < 1.25 ? 'c.res.pass' : 'c.res.warn'));

  // Background
  if (removeBg) add('background', 'c.bg', 'pass', t('c.bg.replaced', { name: bgLabel }));
  else {
    const ok = stats.bgStd < 14;
    add('background', 'c.bg', ok ? 'pass' : 'fail', t(ok ? 'c.bg.plain' : 'c.bg.busy'));
  }

  add('glasses', 'c.glasses', ...glassesCheck(spec, glasses, glassesAnswer));
  return out;
}

function glassesCheck(spec, g = {}, answer = null) {
  const rule = spec.glassesRule || 'discouraged';
  const wearing = answer === 'yes' || (answer !== 'no' && g.detected);
  const how = t(answer === 'yes' ? 'c.gl.told' : 'c.gl.detected');
  const act = (id, key) => ({ id, label: t(key) });
  if (wearing) {
    const undo = [act('no', answer === 'yes' ? 'c.gl.btnNoAfterAll' : 'c.gl.btnNotWearing')];
    if (rule === 'banned') return ['fail', `${how} ${t('c.gl.banned')}`, undo];
    if (g.glare > 0.012) return ['fail', `${how} ${t('c.gl.glare')}`, undo];
    if (rule === 'discouraged') return ['warn', `${how} ${t('c.gl.discouraged')}`, undo];
    return ['warn', `${how} ${t('c.gl.allowed')}`, undo];
  }
  if (answer === 'no') return ['pass', t('c.gl.none'), [act('yes', 'c.gl.btnActually')]];
  // Not detected and not answered: thin or rimless frames can be missed, so ask.
  return ['ask', t('c.gl.ask'), [act('no', 'c.gl.btnNo'), act('yes', 'c.gl.btnYes')]];
}

export function summarise(checks) {
  const fails = checks.filter((c) => c.status === 'fail').length;
  const warns = checks.filter((c) => c.status === 'warn' || c.status === 'ask').length;
  if (fails) return { status: 'fail', text: tn('chk.verdictFail', fails) };
  if (warns) return { status: 'warn', text: tn('chk.verdictWarn', warns) };
  return { status: 'pass', text: t('chk.verdictPass') };
}
