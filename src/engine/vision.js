// Loads MediaPipe (self-hosted wasm + models) and analyses a photo entirely in the browser.
import { FilesetResolver, FaceLandmarker, ImageSegmenter } from '@mediapipe/tasks-vision';

const BASE = import.meta.env.BASE_URL;
let loading = null;

async function create(Cls, fileset, opts) {
  try {
    return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'GPU' } });
  } catch (e) {
    return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'CPU' } });
  }
}

export function loadVision(onProgress = () => {}) {
  if (loading) return loading;
  loading = (async () => {
    onProgress('Loading the photo engine (first time only)');
    const fileset = await FilesetResolver.forVisionTasks(`${BASE}wasm`);
    const [landmarker, segmenter] = await Promise.all([
      create(FaceLandmarker, fileset, {
        baseOptions: { modelAssetPath: `${BASE}models/face_landmarker.task` },
        runningMode: 'IMAGE',
        numFaces: 4,
        minFaceDetectionConfidence: 0.5,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      }),
      create(ImageSegmenter, fileset, {
        baseOptions: { modelAssetPath: `${BASE}models/selfie_multiclass_256x256.tflite` },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      }),
    ]);
    return { landmarker, segmenter };
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

/** Downscale a bitmap/image to a canvas no larger than maxSide. */
export function toCanvas(img, maxSide) {
  const s = Math.min(1, maxSide / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Analyse the working canvas.
 * Returns faces (landmarks in canvas pixels), blendshapes, and a person-confidence mask.
 */
export async function analyse(work, onProgress = () => {}) {
  const { landmarker, segmenter } = await loadVision(onProgress);
  onProgress('Finding your face');
  const res = landmarker.detect(work);
  const faces = (res.faceLandmarks || []).map((lm, i) => {
    const pts = lm.map((p) => ({ x: p.x * work.width, y: p.y * work.height, z: p.z * work.width }));
    const shapes = {};
    (res.faceBlendshapes?.[i]?.categories || []).forEach((c) => { shapes[c.categoryName] = c.score; });
    const matrix = res.facialTransformationMatrixes?.[i]?.data || null;
    return { pts, shapes, matrix };
  });

  onProgress('Separating you from the background');
  // Segment on a smaller copy for speed; mask is upscaled when compositing.
  const segSrc = toCanvas(work, 768);
  const seg = segmenter.segment(segSrc);
  const masks = seg.confidenceMasks || [];
  const n = segSrc.width * segSrc.height;
  const bg = masks[0] ? masks[0].getAsFloat32Array() : new Float32Array(n);
  const hair = masks[1] ? masks[1].getAsFloat32Array() : new Float32Array(n);
  // Category 5 = "others (accessories)": glasses frames usually land here.
  const acc = masks[5] ? Float32Array.from(masks[5].getAsFloat32Array()) : new Float32Array(n);
  const person = new Float32Array(n);
  const hairM = new Float32Array(n);
  for (let i = 0; i < n; i++) { person[i] = 1 - bg[i]; hairM[i] = hair[i]; }
  if (seg.close) seg.close();
  return {
    faces,
    mask: { data: person, hair: hairM, acc, width: segSrc.width, height: segSrc.height, scale: work.width / segSrc.width },
  };
}
