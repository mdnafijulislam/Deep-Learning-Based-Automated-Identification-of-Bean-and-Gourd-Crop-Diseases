// Finds one leaf, pod or fruit that is small in the photo, so that the model can look at it from close by.
// Works for a plant on a plain surface (cloth, paper, ground): the rim of the photo tells the colour of the surface, and what
// differs from it is the plant. When anything is doubtful, find() returns null and the photo is used as it is.
import { resizeBox, INPUT, MID } from "./image.js?v=289d780cdd3b";

const N = 192;                    // the search runs on a copy with this short side
/** A plant smaller than this share of the model's square is brought closer. Larger ones look like the training photos already. */
export const SMALL = 0.6;
const FILL = 0.92;                // share of the square that it takes then

const LINEAR = Float64Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
const cube = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
/** CIELAB values of an RGB image, three per pixel. */
function toLab({ data, width, height }) {
  const out = new Float64Array(width * height * 3);
  for (let i = 0; i < out.length; i += 3) {
    const r = LINEAR[data[i]], g = LINEAR[data[i + 1]], b = LINEAR[data[i + 2]];
    const x = cube((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = cube(0.2126 * r + 0.7152 * g + 0.0722 * b), z = cube((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    out[i] = 116 * y - 16; out[i + 1] = 500 * (x - y); out[i + 2] = 200 * (y - z);
  }
  return out;
}
function median(a) {
  const s = Float64Array.from(a).sort(), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
/** How much every pixel differs from the rim, smoothed and cut off at 12. */
function difference(lab, w, h) {
  const b = 8, rim = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const times = (y < b) + (y >= h - b) + (x < b) + (x >= w - b);      // corner pixels count twice
    for (let k = 0; k < times; k++) rim.push((y * w + x) * 3);
  }
  const mid = [0, 1, 2].map((c) => median(rim.map((i) => lab[i + c])));
  const spread = [6, 2.5, 2.5].map((least, c) => median(rim.map((i) => Math.abs(lab[i + c] - mid[c]))) * 1.5 + least);
  let d = new Float64Array(w * h);
  for (let i = 0; i < d.length; i++) {
    const [l, a, bb] = [0, 1, 2].map((c) => (lab[i * 3 + c] - mid[c]) / spread[c]);
    d[i] = Math.sqrt(0.5 * l * l + a * a + bb * bb);
  }
  const g = [-3, -2, -1, 0, 1, 2, 3].map((k) => Math.exp((-k * k) / 2)), sum = g.reduce((p, q) => p + q, 0);
  for (const [step, size, at] of [[w, h, (x, y) => y], [1, w, (x) => x]]) {
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, p = at(x, y);
      for (let k = -3; k <= 3; k++) out[i] += (g[k + 3] / sum) * d[i + (Math.min(Math.max(p + k, 0), size - 1) - p) * step];
    }
    d = out;
  }
  return d.map((v) => Math.min(v, 12));
}
/** Otsu's limit, and how well it separates two groups (0 to 1). */
function otsu(v) {
  let lo = Infinity, hi = -Infinity, mean = 0, square = 0;
  for (const x of v) { lo = Math.min(lo, x); hi = Math.max(hi, x); mean += x / v.length; }
  for (const x of v) square += (x - mean) ** 2 / v.length;
  const bins = 64, size = (hi - lo) / bins || 1, count = new Float64Array(bins);
  for (const x of v) count[Math.min(bins - 1, Math.floor((x - lo) / size))]++;
  const middle = (i) => lo + (i + 0.5) * size;
  const total = count.reduce((s, c, i) => s + c * middle(i), 0), n = v.length;
  let best = 0, limit = hi, w = 0, m = 0;
  for (let i = 0; i < bins - 1; i++) {
    w += count[i]; m += count[i] * middle(i);
    if (w > 0 && w < n) { const b = ((total * w) / n - m) ** 2 / (w * (n - w)); if (b > best) { best = b; limit = lo + (i + 1) * size; } }
  }
  return { limit, quality: best / Math.max(square, 1e-9) };
}
/** Grow (on = 1) or shrink (on = 0) the marked area by one pixel to four sides, `times` times. Outside the image nothing is marked. */
function morph(m, w, h, on, times) {
  for (; times > 0; times--) {
    const out = m.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if ((x > 0 ? m[i - 1] : 0) === on || (x < w - 1 ? m[i + 1] : 0) === on || (y > 0 ? m[i - w] : 0) === on || (y < h - 1 ? m[i + w] : 0) === on) out[i] = on;
    }
    m = out;
  }
  return m;
}
/** Connected areas: pixels, box, pixels on the photo's edge, and pixels weighted by closeness to the centre. */
function areas(m, w, h) {
  const seen = new Uint8Array(m.length), found = [];
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || seen[s]) continue;
    const a = { size: 0, x0: w, y0: h, x1: 0, y1: 0, edge: 0, weight: 0 }, todo = [s];
    seen[s] = 1;
    while (todo.length) {
      const i = todo.pop(), x = i % w, y = (i - x) / w;
      a.size++;
      a.x0 = Math.min(a.x0, x); a.x1 = Math.max(a.x1, x + 1); a.y0 = Math.min(a.y0, y); a.y1 = Math.max(a.y1, y + 1);
      a.edge += (x === 0) + (x === w - 1) + (y === 0) + (y === h - 1);
      a.weight += Math.exp(-4 * (((y + 0.5 - h / 2) / h) ** 2 + ((x + 0.5 - w / 2) / w) ** 2));
      for (const [ok, j] of [[x > 0, i - 1], [x < w - 1, i + 1], [y > 0, i - w], [y < h - 1, i + w]]) if (ok && m[j] && !seen[j]) { seen[j] = 1; todo.push(j); }
    }
    found.push(a);
  }
  return found;
}

/** Box {x0, y0, x1, y1} of the plant in pixels of the photo (RGBA), or null. */
export function find(photo) {
  const k = N / Math.min(photo.width, photo.height), w = Math.round(photo.width * k), h = Math.round(photo.height * k);
  const d = difference(toLab(resizeBox(photo, w, h, { x0: 0, y0: 0, x1: w, y1: h }, "box")), w, h), { limit, quality } = otsu(d);
  if (quality < 0.6) return null;                          // no clear difference between plant and surface
  const open = morph(morph(Uint8Array.from(d, (v) => v > limit), w, h, 0, 2), w, h, 1, 2);
  const p = 6, pw = w + 2 * p, ph = h + 2 * p, wide = new Uint8Array(pw * ph);
  for (let y = 0; y < h; y++) wide.set(open.subarray(y * w, (y + 1) * w), (y + p) * pw + p);
  const closed = morph(morph(wide, pw, ph, 1, 4), pw, ph, 0, 4), mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) mask.set(closed.subarray((y + p) * pw + p, (y + p) * pw + p + w), y * w);
  const all = areas(mask, w, h).sort((a, b) => b.weight - a.weight), a = all[0];
  if (!a || a.size < 0.005 * w * h || a.size > 0.85 * w * h) return null;
  if (a.edge > 0.35 * 2 * (w + h)) return null;            // it is rather the surface
  if (all.some((b) => b !== a && b.size > 0.5 * a.size)) return null;       // several things: which one is meant?
  return { x0: a.x0 / k, y0: a.y0 / k, x1: a.x1 / k, y1: a.y1 / k };
}

/** The square part of the photo to use when the plant is small, or null: use the whole photo. The model sees its middle 7/8. */
export function closeUp(photo) {
  const b = find(photo), { width, height } = photo;
  if (!b) return null;
  const size = Math.max(b.x1 - b.x0, b.y1 - b.y0);
  if (size >= SMALL * Math.min(width, height) * (INPUT / MID)) return null;
  const side = Math.round(((size / FILL) * MID) / INPUT);
  const start = (from, to, whole) => Math.trunc(Math.min(Math.max(0, (from + to) / 2 - side / 2), whole - side));
  return { x: start(b.x0, b.x1, width), y: start(b.y0, b.y1, height), side };
}
/** A square part of an RGBA photo. */
export function cut({ data, width }, { x, y, side }) {
  const out = new Uint8ClampedArray(side * side * 4);
  for (let r = 0; r < side; r++) out.set(data.subarray(((y + r) * width + x) * 4, ((y + r) * width + x + side) * 4), r * side * 4);
  return { data: out, width: side, height: side, channels: 4 };
}
