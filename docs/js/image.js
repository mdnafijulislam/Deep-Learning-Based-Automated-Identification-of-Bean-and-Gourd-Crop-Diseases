// Image preparation, the same steps as the research code (audit.py standardisation, then the model's test transform):
// short side to 768 px (Lanczos), centre crop to 4:5, short side to 256 px (bicubic), centre crop 224 x 224.
// The resampler follows Pillow (antialiased, horizontal pass first, 8-bit result after each pass). Only the pixels that
// end up in the 224 x 224 crop are computed.

const sinc = (x) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
const FILTERS = {
  box: { support: 0.5, f: (x) => (x > -0.5 && x <= 0.5 ? 1 : 0) },
  lanczos: { support: 3, f: (x) => (Math.abs(x) < 3 ? sinc(x) * sinc(x / 3) : 0) },
  bicubic: {
    support: 2,
    f: (x) => {
      const a = -0.5, t = Math.abs(x);
      if (t < 1) return ((a + 2) * t - (a + 3)) * t * t + 1;
      if (t < 2) return (((t - 5) * t + 8) * t - 4) * a;
      return 0;
    },
  },
};

/** Pillow's filter coefficients for output pixels [from, to). */
function coefficients(inSize, outSize, from, to, filter) {
  const scale = inSize / outSize, fs = Math.max(scale, 1), support = filter.support * fs;
  const taps = Math.ceil(support) * 2 + 1, n = to - from;
  const weights = new Float32Array(n * taps), start = new Int32Array(n), count = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const centre = (from + i + 0.5) * scale;
    const lo = Math.max(0, Math.trunc(centre - support + 0.5)), hi = Math.min(inSize, Math.trunc(centre + support + 0.5));
    let sum = 0;
    for (let k = lo; k < hi; k++) { const w = filter.f((k - centre + 0.5) / fs); weights[i * taps + k - lo] = w; sum += w; }
    for (let k = 0; k < hi - lo; k++) weights[i * taps + k] /= sum;
    start[i] = lo; count[i] = hi - lo;
  }
  return { weights, start, count, taps, n };
}

/**
 * Resize an image to outW x outH and return only the box {x0, y0, x1, y1} of the result (RGB, 3 bytes per pixel).
 * `src` = {data, width, height, channels}; `offset` = position of src inside a larger virtual image {x, y, width, height}.
 */
export function resizeBox(src, outW, outH, box, filterName, offset = { x: 0, y: 0, width: src.width, height: src.height }) {
  const filter = FILTERS[filterName], c = src.channels, { data, width: sw } = src;
  const H = coefficients(offset.width, outW, box.x0, box.x1, filter);
  const V = coefficients(offset.height, outH, box.y0, box.y1, filter);
  const row0 = V.start[0], row1 = V.start[V.n - 1] + V.count[V.n - 1], w = H.n, h = V.n;
  if (row0 < offset.y || row1 > offset.y + src.height) throw new Error("source region too small");
  const tmp = new Uint8ClampedArray(w * (row1 - row0) * 3);
  for (let y = row0; y < row1; y++) {
    const s0 = ((y - offset.y) * sw - offset.x) * c;
    let d = (y - row0) * w * 3;
    for (let x = 0; x < w; x++, d += 3) {
      let r = 0, g = 0, b = 0, s = s0 + H.start[x] * c, k = x * H.taps;
      for (const e = k + H.count[x]; k < e; k++, s += c) { const q = H.weights[k]; r += data[s] * q; g += data[s + 1] * q; b += data[s + 2] * q; }
      tmp[d] = r; tmp[d + 1] = g; tmp[d + 2] = b;
    }
  }
  const out = new Uint8ClampedArray(w * h * 3), stride = w * 3, acc = new Float32Array(stride);
  for (let y = 0; y < h; y++) {
    acc.fill(0);
    for (let j = 0; j < V.count[y]; j++) {
      const q = V.weights[y * V.taps + j], s = (V.start[y] + j - row0) * stride;
      for (let i = 0; i < stride; i++) acc[i] += tmp[s + i] * q;
    }
    out.set(acc, y * stride);
  }
  return { data: out, width: w, height: h, channels: 3 };
}

export const INPUT = 224;
export const MID = 256;
const SHORT = 768, LONG = 960;

/** The part of the photo that the model sees: a centred square, 87.5% of the short side. */
export function modelSquare(width, height) {
  const side = Math.min(width, height) * (INPUT / MID);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

/** RGBA photo -> 224 x 224 x 3 bytes. Landscape photos are turned by 90 degrees, as in training. */
export function prepare(photo, turned = photo.width > photo.height) {
  const { width, height } = photo;
  const k = SHORT / Math.min(width, height);
  const rw = Math.round(width * k), rh = Math.round(height * k);
  const cw = turned ? Math.min(rw, LONG) : rw, ch = turned ? rh : Math.min(rh, LONG);   // 4:5 crop
  const cx = Math.floor((rw - cw) / 2), cy = Math.floor((rh - ch) / 2);
  const s = Math.min(cw, ch), mw = Math.trunc((MID * cw) / s), mh = Math.trunc((MID * ch) / s);
  const left = Math.round((mw - INPUT) / 2), top = Math.round((mh - INPUT) / 2);
  const pad = Math.ceil((2 * s) / MID) + 2;                                              // bicubic support in 768-px pixels
  const need = (o, m, size) => [Math.max(0, Math.floor((o * size) / m) - pad), Math.min(size, Math.ceil(((o + INPUT) * size) / m) + pad)];
  const [x0, x1] = need(left, mw, cw), [y0, y1] = need(top, mh, ch);
  const first = resizeBox(photo, rw, rh, { x0: cx + x0, x1: cx + x1, y0: cy + y0, y1: cy + y1 }, "lanczos");
  const small = resizeBox(first, mw, mh, { x0: left, x1: left + INPUT, y0: top, y1: top + INPUT }, "bicubic",
    { x: x0, y: y0, width: cw, height: ch });
  return turned ? turnLeft(small.data) : new Uint8Array(small.data.buffer);
}

/** 90 degrees counter-clockwise, as PIL's ROTATE_90. */
function turnLeft(a) {
  const n = INPUT, out = new Uint8Array(a.length);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const d = (r * n + c) * 3, s = (c * n + (n - 1 - r)) * 3;
    out[d] = a[s]; out[d + 1] = a[s + 1]; out[d + 2] = a[s + 2];
  }
  return out;
}

/** 7 x 7 map -> INPUT x INPUT values in [0, 1] (bilinear, half-pixel centres), turned back to the photo's orientation. */
export function upsampleMap(cam, turned) {
  const g = 7, n = INPUT, out = new Float32Array(n * n);
  let max = 1e-8;
  const pos = Array.from({ length: n }, (_, i) => {
    const p = Math.min(Math.max(((i + 0.5) * g) / n - 0.5, 0), g - 1), a = Math.min(Math.floor(p), g - 2);
    return [a, p - a];
  });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const [y, fy] = pos[r], [x, fx] = pos[c], i = y * g + x;
    const v = (cam[i] * (1 - fx) + cam[i + 1] * fx) * (1 - fy) + (cam[i + g] * (1 - fx) + cam[i + g + 1] * fx) * fy;
    if (v > max) max = v;
    out[turned ? c * n + (n - 1 - r) : r * n + c] = v;
  }
  for (let i = 0; i < out.length; i++) out[i] /= max;
  return out;
}
