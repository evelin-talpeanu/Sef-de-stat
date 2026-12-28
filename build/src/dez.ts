// MODUL dez.js
type Vec3 = [number, number, number];
type VecFn = (lon: number, lat: number) => Vec3;
type ScrFn = (v: Vec3) => Vec3;
type AddLineFn = (c: CanvasRenderingContext2D, pts: Float32Array) => void;

interface Insets {
  l: number;
  r: number;
  t: number;
  b: number;
}

interface DezItem {
  id?: number | string | null;
  k: string;
  p: number[][];
  r?: number;
  s?: number;
  n?: string;
  c?: string[];
}

interface DezOpts {
  k: number;
  vec: VecFn;
  scr: ScrFn;
  addLine: AddLineFn;
  W: number;
  H: number;
  ins?: Insets | null;
  sat?: boolean;
  dz?: DezItem[] | null;
  t?: number;
}

interface TrackSlot {
  c: number[];
  ci: number;
  past: Float32Array | null;
  fut: Float32Array | null;
}

interface PlacedHit {
  x: number;
  y: number;
  r: number;
  s: number;
  key: string;
  h: string;
}

interface VisTrack {
  key: string;
  h: string;
  p: number[];
  n: number;
}

interface HitResult {
  key: string;
  h: string;
}
const RAD = Math.PI / 180;
const STEP = 2 * RAD;
const TAU = Math.PI * 2;
const FONT = '700 14px Figtree, sans-serif';
const OC = '#06101d';
const OL = '#06101dcc';
const SPIN_W = 0.0007;
const GOLD = 2.399963229728653;

const KN: Record<string, string> = {
  uragan: 'Uragan',
  taifun: 'Taifun',
  seceta: 'Secetă',
  incendii: 'Incendii',
  inund: 'Inundații',
  canicula: 'Caniculă',
  viscol: 'Viscol',
  cutremur: 'Cutremur',
  eruptie: 'Erupție'
};

export const LGD = [
  ['#7ce4ff', 'furtună'],
  ['#e0b85a', 'secetă'],
  ['#ff7b3b', 'incendii'],
  ['#4aa8ff', 'inundații'],
  ['#ff884d', 'căldură și ger'],
  ['#ff5c6c', 'cutremur sau vulcan']
];

// Puncte normalizate pentru spirala cu două brațe a cicloanelor
const SP_N = 28;
const SP_R = new Float32Array(SP_N);
const SP_A = new Float32Array(SP_N);
for (let i = 0; i < SP_N; i++) {
  const u = i / (SP_N - 1);
  SP_R[i] = 0.22 + 0.78 * u;
  SP_A[i] = u * 1.9 * Math.PI;
}

const JAG_X = [-1, -0.66, -0.38, -0.1, 0.16, 0.44, 0.7, 1];
const JAG_Y = [0, -0.34, 0.54, -1, 0.96, -0.48, 0.3, 0];

const PLUME = [
  [0, -0.26, 0.17],
  [0.11, -0.47, 0.21],
  [0.29, -0.66, 0.25],
  [0.51, -0.78, 0.22]
];

const DASH_PAST = [5, 5];
const DASH_FUT = [7, 4];
const DASH_HZ = [4, 4];
const DASH_NONE: number[] = [];

const placed: PlacedHit[] = [];
let placedN = 0;
const visP: VisTrack[] = [];
let visPN = 0;
const lbls: number[] = [];
const order: number[] = [];
const trackCache: TrackSlot[] = [];
const tmp: Vec3 = [0, 0, 0];
const rng = { s: 1 };

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

const esc = (s: string) => String(s).replace(/[&<>"']/g, ch =>
  ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
);

const isCyc = (k: string) => k === 'uragan' || k === 'taifun';

const titleOf = (ev: DezItem) => {
  const kn = KN[ev.k];
  if (isCyc(ev.k)) return ev.n ? `${kn} ${ev.n}` : kn;
  return kn || (ev.n ? String(ev.n) : 'Dezastru');
};

const tipOf = (ev: DezItem, str: number) => `<b>${esc(titleOf(ev))}</b><br>grad ${str} din 5`;

// Generator determinist pornind din coordonatele centrului
const seedAt = (lon: number, lat: number) => {
  let x = Math.imul(Math.round(lon * 1000) | 0, 374761393) ^
          Math.imul(Math.round(lat * 1000) | 0, 668265263);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  rng.s = ((x ^ (x >>> 16)) >>> 0) || 1;
};

const nextR = () => {
  rng.s = (Math.imul(rng.s, 1664525) + 1013904223) >>> 0;
  return rng.s / 4294967296;
};

// Reșantionare pe cercul mare (~2 grade per pas), ca în ener.js
const gcSeg = (out: number[], ax: number, ay: number, az: number, bx: number, by: number, bz: number, skip0: boolean) => {
  const dot = clamp(ax * bx + ay * by + az * bz, -1, 1);
  const ang = Math.acos(dot);
  const n = Math.max(1, Math.ceil(ang / STEP));
  const sa = Math.sin(ang);
  for (let i = skip0 ? 1 : 0; i <= n; i++) {
    const t = i / n;
    if (sa < 1e-6) {
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const z = az + (bz - az) * t;
      const len = Math.hypot(x, y, z) || 1;
      out.push(x / len, y / len, z / len);
    } else {
      const w0 = Math.sin((1 - t) * ang) / sa;
      const w1 = Math.sin(t * ang) / sa;
      out.push(w0 * ax + w1 * bx, w0 * ay + w1 * by, w0 * az + w1 * bz);
    }
  }
};

const buildSlice = (pts: number[][], i0: number, i1: number, vec: VecFn) => {
  if (i1 <= i0) return null;
  const out: number[] = [];
  let prev = vec(pts[i0][0], pts[i0][1]);
  for (let i = i0 + 1; i <= i1; i++) {
    const cur = vec(pts[i][0], pts[i][1]);
    gcSeg(out, prev[0], prev[1], prev[2], cur[0], cur[1], cur[2], i > i0 + 1);
    prev = cur;
  }
  return new Float32Array(out);
};

const samePts = (slot: TrackSlot, pts: number[][], ci: number) => {
  const c = slot.c;
  if (slot.ci !== ci || c.length !== pts.length * 2) return false;
  for (let i = 0; i < pts.length; i++) {
    if (c[i * 2] !== pts[i][0] || c[i * 2 + 1] !== pts[i][1]) return false;
  }
  return true;
};

const getTrack = (slotIdx: number, pts: number[][], ci: number, vec: VecFn) => {
  let slot = trackCache[slotIdx];
  if (slot && samePts(slot, pts, ci)) return slot;
  if (!slot) slot = trackCache[slotIdx] = { c: [], ci: -1, past: null, fut: null };
  slot.c.length = pts.length * 2;
  for (let i = 0; i < pts.length; i++) {
    slot.c[i * 2] = pts[i][0];
    slot.c[i * 2 + 1] = pts[i][1];
  }
  slot.ci = ci;
  slot.past = buildSlice(pts, 0, ci, vec);
  slot.fut = buildSlice(pts, ci, pts.length - 1, vec);
  return slot;
};

const pxRadius = (lon: number, lat: number, rDeg: number | undefined, x: number, y: number, vec: VecFn, scr: ScrFn) => {
  const d = Math.max(0.5, +rDeg! || 4);
  const lat2 = clamp(lat >= 0 ? lat - d : lat + d, -89.5, 89.5);
  const s2 = scr(vec(lon, lat2));
  return clamp(Math.hypot(s2[0] - x, s2[1] - y), 10, 90);
};

const pushHit = (x: number, y: number, r: number, s: number, key: string, h: string) => {
  let slot = placed[placedN];
  if (!slot) slot = placed[placedN] = { x: 0, y: 0, r: 0, s: 0, key: '', h: '' };
  slot.x = x;
  slot.y = y;
  slot.r = r;
  slot.s = s;
  slot.key = key;
  slot.h = h;
  placedN++;
};

const appendVisP = (dst: number[], n: number, pts: Float32Array, scr: ScrFn, skip0: boolean) => {
  let on = n > 0 && dst[n - 1] === dst[n - 1];
  const start = skip0 ? 3 : 0;
  for (let i = start; i < pts.length; i += 3) {
    tmp[0] = pts[i];
    tmp[1] = pts[i + 1];
    tmp[2] = pts[i + 2];
    const s = scr(tmp);
    if (s[2] < 0.12) {
      if (on) {
        dst[n++] = NaN;
        dst[n++] = NaN;
        on = false;
      }
    } else {
      dst[n++] = s[0];
      dst[n++] = s[1];
      on = true;
    }
  }
  return n;
};

const saveTrackHit = (past: Float32Array | null, fut: Float32Array | null, scr: ScrFn, key: string, h: string) => {
  if (!past && !fut) return;
  let slot = visP[visPN];
  if (!slot) slot = visP[visPN] = { key: '', h: '', p: [], n: 0 };
  slot.key = key;
  slot.h = h;
  let n = 0;
  if (past) n = appendVisP(slot.p, n, past, scr, false);
  if (fut) n = appendVisP(slot.p, n, fut, scr, !!past);
  slot.n = n;
  if (n >= 4) visPN++;
};

const fits = (x0: number, y0: number, x1: number, y1: number, l: number, t: number, r: number, b: number) => {
  if (x0 < l || x1 > r || y0 < t || y1 > b) return false;
  for (let i = 0; i < lbls.length; i += 4) {
    if (x0 < lbls[i + 2] && x1 > lbls[i] && y0 < lbls[i + 3] && y1 > lbls[i + 1]) return false;
  }
  lbls.push(x0, y0, x1, y1);
  return true;
};

const drawLbl = (c: CanvasRenderingContext2D, text: string, x: number, y: number, botOff: number, topOff: number, sideOff: number, l: number, t: number, r: number, b: number) => {
  const tw = c.measureText(text).width;
  const hw = tw * 0.5 + 2;
  const cands = [
    [x, y + botOff],
    [x, y - topOff],
    [x + sideOff + hw, y],
    [x - sideOff - hw, y]
  ];
  let lx = 0;
  let ly = 0;
  let ok = false;
  for (let i = 0; i < cands.length; i++) {
    const cx = cands[i][0];
    const cy = cands[i][1];
    if (fits(cx - hw, cy - 9, cx + hw, cy + 9, l, t, r, b)) {
      lx = cx;
      ly = cy;
      ok = true;
      break;
    }
  }
  if (!ok) return;
  c.lineWidth = 3.5;
  c.strokeStyle = OL;
  c.strokeText(text, lx, ly);
  c.fillStyle = '#fff';
  c.fillText(text, lx, ly);
};

const drawArrow = (c: CanvasRenderingContext2D, pts: Float32Array | null, scr: ScrFn, col: string) => {
  if (!pts || pts.length < 6) return;
  const li = pts.length - 3;
  tmp[0] = pts[li];
  tmp[1] = pts[li + 1];
  tmp[2] = pts[li + 2];
  const e = scr(tmp);
  if (e[2] < 0.12) return;
  const ex = e[0];
  const ey = e[1];
  let px = ex;
  let py = ey;
  let found = false;
  for (let i = li - 3; i >= 0; i -= 3) {
    tmp[0] = pts[i];
    tmp[1] = pts[i + 1];
    tmp[2] = pts[i + 2];
    const p = scr(tmp);
    if (p[2] < 0.12) continue;
    if (Math.hypot(ex - p[0], ey - p[1]) >= 3) {
      px = p[0];
      py = p[1];
      found = true;
      break;
    }
  }
  if (!found) return;
  const dx = ex - px;
  const dy = ey - py;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const al = 8.5;
  const aw = 4.8;
  c.beginPath();
  c.moveTo(ex, ey);
  c.lineTo(ex - ux * al + nx * aw, ey - uy * al + ny * aw);
  c.lineTo(ex - ux * al - nx * aw, ey - uy * al - ny * aw);
  c.closePath();
  c.setLineDash(DASH_NONE);
  c.lineWidth = 2.6;
  c.strokeStyle = OL;
  c.stroke();
  c.fillStyle = col;
  c.fill();
};

const drawCyclone = (c: CanvasRenderingContext2D, x: number, y: number, sR: number, str: number, lat: number, tMs: number, col: string) => {
  const dir = lat >= 0 ? -1 : 1; // nord: antiorar (-), sud: orar (+)
  const flip = -dir;
  const g = c.createRadialGradient(x, y, sR * 0.12, x, y, sR * 1.15);
  g.addColorStop(0, 'rgba(6,16,29,0.42)');
  g.addColorStop(0.7, 'rgba(6,16,29,0.2)');
  g.addColorStop(1, 'rgba(6,16,29,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, sR * 1.15, 0, TAU);
  c.fill();

  const lw = clamp(1.5 + str * 0.34, 1.6, Math.min(3.5, sR * 0.15));
  c.save();
  c.translate(x, y);
  c.rotate(dir * tMs * SPIN_W);

  // Două brațe spiralate
  c.beginPath();
  for (let arm = 0; arm < 2; arm++) {
    const base = arm * Math.PI;
    for (let i = 0; i < SP_N; i++) {
      const rr = SP_R[i] * sR;
      const a = base + flip * SP_A[i];
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
  }
  c.lineCap = 'round';
  c.strokeStyle = OL;
  c.lineWidth = lw + 3.2;
  c.stroke();
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.stroke();

  // Accente luminoase aproape de centrul furtunii
  const innerN = Math.ceil(SP_N * 0.48);
  c.beginPath();
  for (let arm = 0; arm < 2; arm++) {
    const base = arm * Math.PI;
    for (let i = 0; i < innerN; i++) {
      const rr = SP_R[i] * sR;
      const a = base + flip * SP_A[i];
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
  }
  c.strokeStyle = '#eafbff';
  c.lineWidth = Math.max(1, lw * 0.46);
  c.stroke();

  // Ochiul furtunii
  const er = Math.max(2.6, sR * 0.21);
  c.beginPath();
  c.arc(0, 0, er, 0, TAU);
  c.fillStyle = 'rgba(6,16,29,0.65)';
  c.fill();
  c.lineWidth = 2.6;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 1.4;
  c.strokeStyle = '#eafbff';
  c.stroke();
  c.restore();
};

const drawDrought = (c: CanvasRenderingContext2D, x: number, y: number, rad: number) => {
  const g = c.createRadialGradient(x, y, rad * 0.08, x, y, rad);
  g.addColorStop(0, 'rgba(224,184,90,0.42)');
  g.addColorStop(0.68, 'rgba(224,184,90,0.22)');
  g.addColorStop(1, 'rgba(224,184,90,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fill();

  c.save();
  c.beginPath();
  c.arc(x, y, rad * 0.86, 0, TAU);
  c.clip();
  const step = clamp(rad / 4.2, 6, 11);
  const span = rad * 1.4;
  c.beginPath();
  for (let d = -span; d <= span; d += step) {
    c.moveTo(x + d - rad, y + rad);
    c.lineTo(x + d + rad, y - rad);
  }
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(6,16,29,0.58)';
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = '#e0b85a';
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
};

const drawFlame = (c: CanvasRenderingContext2D, fx: number, fy: number, fs: number) => {
  c.beginPath();
  c.moveTo(fx, fy + fs * 0.52);
  c.bezierCurveTo(fx - fs * 0.62, fy + fs * 0.34, fx - fs * 0.56, fy - fs * 0.24, fx, fy - fs * 0.72);
  c.bezierCurveTo(fx + fs * 0.14, fy - fs * 0.3, fx + fs * 0.58, fy - fs * 0.18, fx + fs * 0.44, fy + fs * 0.34);
  c.bezierCurveTo(fx + fs * 0.32, fy + fs * 0.52, fx + fs * 0.12, fy + fs * 0.54, fx, fy + fs * 0.52);
  c.closePath();
  c.strokeStyle = OL;
  c.lineWidth = 2.6;
  c.stroke();
  c.fillStyle = '#ff6a2b';
  c.fill();

  c.beginPath();
  c.moveTo(fx, fy + fs * 0.42);
  c.bezierCurveTo(fx - fs * 0.26, fy + fs * 0.28, fx - fs * 0.22, fy - fs * 0.04, fx, fy - fs * 0.28);
  c.bezierCurveTo(fx + fs * 0.2, fy - fs * 0.04, fx + fs * 0.26, fy + fs * 0.28, fx, fy + fs * 0.42);
  c.closePath();
  c.fillStyle = '#ffd55e';
  c.fill();
};

const drawFires = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, str: number, lon: number, lat: number) => {
  const g = c.createRadialGradient(x, y, rad * 0.1, x, y, rad);
  g.addColorStop(0, 'rgba(255,106,43,0.28)');
  g.addColorStop(0.7, 'rgba(255,106,43,0.12)');
  g.addColorStop(1, 'rgba(255,106,43,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fill();

  seedAt(lon, lat);
  const count = 4 + str;
  const baseFs = clamp(rad * 0.28, 6.2, 12.5);
  const maxR = rad * 0.7;
  const a0 = nextR() * TAU;
  for (let i = 0; i < count; i++) {
    let fx = x;
    let fy = y;
    let fs = baseFs * 1.15;
    if (i > 0) {
      const a = a0 + i * GOLD + (nextR() - 0.5) * 0.5;
      const rr = maxR * Math.sqrt((i + nextR() * 0.35) / count);
      fx = x + Math.cos(a) * rr;
      fy = y + Math.sin(a) * rr;
      fs = baseFs * (0.78 + nextR() * 0.32);
    }
    drawFlame(c, fx, fy, fs);
  }
};

const drawFlood = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, str: number) => {
  const dr = rad * 0.88;
  c.beginPath();
  c.arc(x, y, dr, 0, TAU);
  c.fillStyle = 'rgba(38,118,210,0.38)';
  c.fill();
  c.lineWidth = 3.4;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 1.6;
  c.strokeStyle = '#5fb8ff';
  c.stroke();

  const amp = Math.max(2.1, dr * 0.11);
  const lw = clamp(1.7 + str * 0.2, 1.8, 2.7);
  c.beginPath();
  for (let k = -1; k <= 1; k++) {
    const oy = k * dr * 0.34;
    const wy = y + oy;
    const hw = Math.sqrt(Math.max(0, dr * dr - oy * oy)) * 0.72;
    const wx0 = x - hw;
    const seg = (hw * 2) / 4;
    c.moveTo(wx0, wy);
    for (let j = 0; j < 4; j++) {
      const sx = wx0 + j * seg;
      const sy = j % 2 === 0 ? wy - amp : wy + amp;
      c.quadraticCurveTo(sx + seg * 0.5, sy, sx + seg, wy);
    }
  }
  c.lineCap = 'round';
  c.strokeStyle = OL;
  c.lineWidth = lw + 2.8;
  c.stroke();
  c.strokeStyle = '#8ad4ff';
  c.lineWidth = lw;
  c.stroke();
};

const drawHeat = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, str: number) => {
  const g = c.createRadialGradient(x, y, rad * 0.08, x, y, rad);
  g.addColorStop(0, 'rgba(255,110,48,0.26)');
  g.addColorStop(0.75, 'rgba(255,90,40,0.08)');
  g.addColorStop(1, 'rgba(255,90,40,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fill();

  const rings = str >= 4 ? 4 : 3;
  for (let i = 0; i < rings; i++) {
    const rr = rad * (0.28 + (0.64 * i) / (rings - 1));
    c.beginPath();
    c.arc(x, y, rr, 0, TAU);
    c.lineWidth = 3.2;
    c.strokeStyle = OL;
    c.stroke();
    c.lineWidth = 1.5;
    c.strokeStyle = i === 0 ? '#ffb347' : i === 1 ? '#ff8342' : '#ff5630';
    c.stroke();
  }
};

const drawSnow = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, str: number) => {
  const sr = clamp(rad * 0.88, 12, 64);
  const g = c.createRadialGradient(x, y, sr * 0.1, x, y, sr * 1.15);
  g.addColorStop(0, 'rgba(6,16,29,0.36)');
  g.addColorStop(0.7, 'rgba(6,16,29,0.16)');
  g.addColorStop(1, 'rgba(6,16,29,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, sr * 1.15, 0, TAU);
  c.fill();

  const lw = clamp(1.6 + str * 0.22, 1.8, 2.8);
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    c.moveTo(x, y);
    c.lineTo(x + ca * sr, y + sa * sr);

    const b1x = x + ca * sr * 0.56;
    const b1y = y + sa * sr * 0.56;
    const l1 = sr * 0.27;
    c.moveTo(b1x + Math.cos(a + 0.78) * l1, b1y + Math.sin(a + 0.78) * l1);
    c.lineTo(b1x, b1y);
    c.lineTo(b1x + Math.cos(a - 0.78) * l1, b1y + Math.sin(a - 0.78) * l1);

    if (sr >= 18) {
      const b2x = x + ca * sr * 0.8;
      const b2y = y + sa * sr * 0.8;
      const l2 = sr * 0.15;
      c.moveTo(b2x + Math.cos(a + 0.78) * l2, b2y + Math.sin(a + 0.78) * l2);
      c.lineTo(b2x, b2y);
      c.lineTo(b2x + Math.cos(a - 0.78) * l2, b2y + Math.sin(a - 0.78) * l2);
    }
  }
  c.lineCap = 'round';
  c.strokeStyle = OL;
  c.lineWidth = lw + 3;
  c.stroke();
  c.strokeStyle = '#e3f6ff';
  c.lineWidth = lw;
  c.stroke();

  c.beginPath();
  c.arc(x, y, Math.max(2, sr * 0.09), 0, TAU);
  c.fillStyle = '#e3f6ff';
  c.fill();
  c.lineWidth = 1.6;
  c.strokeStyle = OL;
  c.stroke();
};

const drawQuake = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, str: number) => {
  const g = c.createRadialGradient(x, y, rad * 0.08, x, y, rad);
  g.addColorStop(0, 'rgba(255,92,108,0.26)');
  g.addColorStop(0.75, 'rgba(255,92,108,0.08)');
  g.addColorStop(1, 'rgba(255,92,108,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fill();

  const r1 = rad * 0.5;
  const r2 = rad * 0.9;
  c.beginPath();
  c.arc(x, y, r1, 0, TAU);
  c.lineWidth = 3.6;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 1.9;
  c.strokeStyle = '#ff5c6c';
  c.stroke();

  c.beginPath();
  c.arc(x, y, r2, 0, TAU);
  c.lineWidth = 3.1;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 1.5;
  c.strokeStyle = '#ff7b88';
  c.stroke();

  const zw = rad * 0.78;
  const zh = clamp(rad * 0.34, 6, 19);
  const lw = clamp(1.8 + str * 0.2, 1.9, 2.8);
  c.beginPath();
  for (let i = 0; i < JAG_X.length; i++) {
    const px = x + JAG_X[i] * zw;
    const py = y + JAG_Y[i] * zh;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.lineCap = 'round';
  c.strokeStyle = OL;
  c.lineWidth = lw + 3;
  c.stroke();
  c.strokeStyle = '#fff0f2';
  c.lineWidth = lw;
  c.stroke();
};

const drawVolcano = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, str: number) => {
  const g = c.createRadialGradient(x, y, rad * 0.08, x, y, rad);
  g.addColorStop(0, 'rgba(255,95,75,0.28)');
  g.addColorStop(0.75, 'rgba(255,95,75,0.1)');
  g.addColorStop(1, 'rgba(255,95,75,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fill();

  if (rad >= 20) {
    c.beginPath();
    c.arc(x, y, rad * 0.92, 0, TAU);
    c.setLineDash(DASH_HZ);
    c.lineWidth = 2.6;
    c.strokeStyle = OL;
    c.stroke();
    c.lineWidth = 1.2;
    c.strokeStyle = 'rgba(255,112,102,0.8)';
    c.stroke();
    c.setLineDash(DASH_NONE);
  }

  const sz = clamp(rad * 0.65, 13, 38);
  const by = y + sz * 0.52;
  const ty = y - sz * 0.14;
  const bw = sz * 0.72;
  const tw = sz * 0.21;

  // Pană de cenușă cu contur unic
  c.beginPath();
  for (let i = 0; i < PLUME.length; i++) {
    const px = x + PLUME[i][0] * sz;
    const py = ty + PLUME[i][1] * sz;
    const pr = PLUME[i][2] * sz;
    c.moveTo(px + pr, py);
    c.arc(px, py, pr, 0, TAU);
  }
  c.lineWidth = 3.2;
  c.strokeStyle = OL;
  c.stroke();
  c.fillStyle = '#adb5be';
  c.fill();

  // Conul vulcanului
  c.beginPath();
  c.moveTo(x - bw, by);
  c.lineTo(x - tw, ty);
  c.lineTo(x + tw, ty);
  c.lineTo(x + bw, by);
  c.closePath();
  c.lineWidth = 3.2;
  c.strokeStyle = OL;
  c.stroke();
  c.fillStyle = '#433132';
  c.fill();
  c.lineWidth = 1.4;
  c.strokeStyle = '#ff7266';
  c.stroke();

  // Strălucire în crater
  c.beginPath();
  c.moveTo(x - tw * 0.85, ty);
  c.lineTo(x + tw * 0.85, ty);
  c.lineCap = 'round';
  c.lineWidth = Math.max(2, sz * 0.1);
  c.strokeStyle = '#ffaa44';
  c.stroke();

  return sz;
};

const segD2 = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const px = ax + t * dx - x;
  const py = ay + t * dy - y;
  return px * px + py * py;
};

export const drawD = (c: CanvasRenderingContext2D, h: DezOpts) => {
  placedN = 0;
  visPN = 0;
  lbls.length = 0;
  const dz = h && h.dz;
  if (!dz || !dz.length) return [];

  const { k, vec, addLine, scr, W, H, ins } = h;
  const tMs = h.t || 0;
  const il = ins ? ins.l : 0;
  const it = ins ? ins.t : 0;
  const ir = W - (ins ? ins.r : 0);
  const ib = H - (ins ? ins.b : 0);
  const close = k > 2.2;

  order.length = dz.length;
  for (let i = 0; i < dz.length; i++) order[i] = i;
  order.sort((a, b) => (dz[b].s || 1) - (dz[a].s || 1) || a - b);

  c.save();
  c.lineJoin = 'round';
  c.font = FONT;
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  let trackSlot = 0;
  for (let oi = 0; oi < order.length; oi++) {
    const i = order[oi];
    const ev = dz[i];
    if (!ev || !ev.p || !ev.p.length) continue;
    const str = clamp(Math.round(+ev.s! || 1), 1, 5);
    const key = 'd' + (ev.id != null ? ev.id : i);
    const tip = tipOf(ev, str);
    const cyc = isCyc(ev.k);
    const pts = ev.p;
    const ci = cyc ? (pts.length > 3 ? 3 : Math.floor((pts.length - 1) / 2)) : 0;
    const lon = pts[ci][0];
    const lat = pts[ci][1];

    // Traseul ciclonului se desenează înaintea spiralei
    let track: TrackSlot | null = null;
    if (cyc && pts.length > 1) {
      const col = ev.k === 'taifun' ? '#5cd3ff' : '#7ce4ff';
      track = getTrack(trackSlot++, pts, ci, vec);
      if (track.past) {
        c.setLineDash(DASH_PAST);
        c.globalAlpha = 0.72;
        c.beginPath();
        addLine(c, track.past);
        c.strokeStyle = OL;
        c.lineWidth = 4.2;
        c.stroke();
        c.strokeStyle = col;
        c.lineWidth = 1.7;
        c.stroke();
      }
      if (track.fut) {
        c.setLineDash(DASH_FUT);
        c.globalAlpha = 1;
        c.beginPath();
        addLine(c, track.fut);
        c.strokeStyle = OL;
        c.lineWidth = 4.6;
        c.stroke();
        c.strokeStyle = col;
        c.lineWidth = 2.1;
        c.stroke();
      }
      c.setLineDash(DASH_NONE);
      c.globalAlpha = 1;
      drawArrow(c, track.fut || track.past, scr, col);
      saveTrackHit(track.past, track.fut, scr, key, tip);
    }

    const p = scr(vec(lon, lat));
    if (p[2] < 0.12) continue;
    const x = p[0];
    const y = p[1];
    const rad = pxRadius(lon, lat, ev.r, x, y, vec, scr);
    if (x < il - rad || x > ir + rad || y < it - rad || y > ib + rad) continue;

    let hitR = rad;
    let botOff = rad * 0.94 + 12;
    let topOff = botOff;
    let sideOff = rad + 6;

    if (cyc) {
      const col = ev.k === 'taifun' ? '#5cd3ff' : '#7ce4ff';
      const sR = clamp(rad * (0.62 + str * 0.095), 12, 90);
      drawCyclone(c, x, y, sR, str, lat, tMs, col);
      hitR = Math.max(18, sR);
      botOff = sR + 12;
      topOff = sR + 12;
      sideOff = sR + 7;
    } else if (ev.k === 'seceta') {
      drawDrought(c, x, y, rad);
    } else if (ev.k === 'incendii') {
      drawFires(c, x, y, rad, str, lon, lat);
    } else if (ev.k === 'inund') {
      drawFlood(c, x, y, rad, str);
      botOff = rad * 0.88 + 12;
      topOff = botOff;
      sideOff = rad * 0.88 + 6;
    } else if (ev.k === 'canicula') {
      drawHeat(c, x, y, rad, str);
    } else if (ev.k === 'viscol') {
      drawSnow(c, x, y, rad, str);
      const sr = clamp(rad * 0.88, 12, 64);
      hitR = Math.max(18, sr);
      botOff = sr + 12;
      topOff = sr + 12;
      sideOff = sr + 6;
    } else if (ev.k === 'cutremur') {
      drawQuake(c, x, y, rad, str);
    } else if (ev.k === 'eruptie') {
      const sz = drawVolcano(c, x, y, rad, str);
      hitR = Math.max(18, Math.min(rad, sz * 1.15));
      botOff = sz * 0.56 + 12;
      topOff = sz * 1.12 + 12;
      sideOff = sz * 0.8 + 7;
    } else {
      drawQuake(c, x, y, rad, str);
    }

    pushHit(x, y, Math.max(16, hitR), str, key, tip);

    if (str >= 3 || close) {
      drawLbl(c, titleOf(ev), x, y, botOff, topOff, sideOff, il, it, ir, ib);
    }
  }

  c.restore();
  const bx: number[][] = [];
  for (let i = 0; i < lbls.length; i += 4) bx.push(lbls.slice(i, i + 4));
  for (let i = 0; i < placedN; i++) { const m = placed[i]; bx.push([m.x - m.r * .7, m.y - m.r * .5, m.x + m.r * .7, m.y + m.r * .5]); }
  return bx;
};

export const hitD = (x: number, y: number): HitResult | null => {
  let hit: HitResult | null = null;
  let bestS = -1;
  let bestD = Infinity;
  for (let i = 0; i < placedN; i++) {
    const m = placed[i];
    const dx = x - m.x;
    const dy = y - m.y;
    const d = dx * dx + dy * dy;
    if (d <= m.r * m.r && (m.s > bestS || (m.s === bestS && d < bestD))) {
      bestS = m.s;
      bestD = d;
      hit = m;
    }
  }
  if (hit) return { key: hit.key, h: hit.h };

  bestD = 36;
  for (let i = 0; i < visPN; i++) {
    const vp = visP[i];
    const p = vp.p;
    const n = vp.n;
    for (let j = 2; j < n; j += 2) {
      const ax = p[j - 2];
      const ay = p[j - 1];
      const bx = p[j];
      const by = p[j + 1];
      if (ax !== ax || bx !== bx) continue;
      const d = segD2(x, y, ax, ay, bx, by);
      if (d <= bestD) {
        bestD = d;
        hit = vp;
      }
    }
  }
  return hit ? { key: hit.key, h: hit.h } : null;
};
