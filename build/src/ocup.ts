// MODUL ocup.js
type Vec3 = [number, number, number];
type VecFn = (lon: number, lat: number) => Vec3;
type ScrFn = (v: Vec3) => Vec3;
type AddRingsFn = (c: CanvasRenderingContext2D, id: string) => void;
type PosFn = (id: string) => GlobePos | undefined;

interface Insets {
  l: number;
  r: number;
  t: number;
  b: number;
}

interface GlobePos {
  l: number;
  f: number;
  r: number;
  v: Vec3;
}

interface OccItem {
  id: string;
  by: string;
  q: number;
  ced?: number | boolean;
  col?: string;
  idn?: string;
  byn?: string;
}

interface RebItem {
  id: string;
  n?: string[];
  P: [number, number, number, string?][];
  ks?: string[];
}

interface NuItem {
  id: string;
  n?: string;
  m: number;
  k?: number | string;
}

interface OcupOpts {
  k?: number;
  vec: VecFn;
  scr: ScrFn;
  addRings: AddRingsFn;
  addLast?: AddRingsFn | null;
  pos: PosFn;
  W: number;
  H: number;
  ins?: Insets | null;
  sat?: boolean;
  t?: number;
  oc?: OccItem[] | null;
  rb?: RebItem[] | null;
  nu?: NuItem[] | null;
  ash?: number;
  cx: number;
  cy: number;
  R: number;
}

interface PatternPair {
  diag: CanvasPattern;
  dot: CanvasPattern;
}

interface AshBlob {
  v: Vec3;
  vt: Vec3;
  sx: number;
  sy: number;
  a: number;
  ci: number;
}

interface OccGeom {
  q: number;
  dl: number;
  df: number;
  dr: number;
  bl: number;
  bf: number;
  rRad: number;
  full: boolean;
  dir: Vec3;
  lbl: Vec3;
  front: Float32Array | null;
  poly: Float32Array | null;
  polyN: number;
}

interface HitResult {
  key: string;
  h: string;
}

interface AreaHit extends HitResult {
  full: boolean;
  cx: number;
  cy: number;
  r2: number;
  lx: number;
  ly: number;
  n: number;
  px: Float32Array;
  py: Float32Array;
}

interface CircleHit extends HitResult {
  x: number;
  y: number;
  r2: number;
}

interface LblHit extends HitResult {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

type PieEntry = [number, number, number, string, boolean, string, string];
type LabelEntry = [string, number, number, string, string];
type RingEntry = [number, number, number];

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const GOLD = 2.399963229728653;
const FONT = '700 14px Figtree, sans-serif';
const OL = '#06101dcc';
const MAX_OC = 9;
const SEG = 28;
const BACK = 7;
const ASH_MAX = 14;
const ASH_VEIL = '#4a4039';
const ASH_COLS = ['#2b231e', '#382f28', '#211b17'];
const ASH_BANDS = [
  [-165, 34, 0.44, 0.13, 0.28, 0],
  [-102, 46, 0.36, 0.11, 0.24, 1],
  [-42, 26, 0.46, 0.14, 0.30, 2],
  [28, 42, 0.42, 0.12, 0.26, 0],
  [96, 30, 0.48, 0.14, 0.31, 1],
  [-142, 4, 0.42, 0.12, 0.22, 1],
  [-68, 10, 0.38, 0.11, 0.25, 2],
  [6, -4, 0.46, 0.13, 0.27, 0],
  [78, 8, 0.40, 0.12, 0.24, 2],
  [148, -6, 0.44, 0.13, 0.26, 1],
  [-124, -32, 0.44, 0.13, 0.27, 2],
  [-36, -42, 0.40, 0.12, 0.25, 0],
  [44, -28, 0.48, 0.14, 0.30, 1],
  [132, -38, 0.42, 0.12, 0.26, 2]
];
const DASH_CED = [5, 4];
const DASH_NONE: number[] = [];

export const LGO = [
  ['#ff5a47', 'teritoriu ocupat'],
  ['#ffffff', 'linia frontului'],
  ['#98a4b0', 'teritoriu cedat'],
  ['#b8291e', 'lovitură nucleară'],
  ['#f2a03d', 'zone ținute de rebeli']
];

const geomCache = new Map<string, OccGeom>();
const patCache = new WeakMap<CanvasRenderingContext2D, PatternPair>();
const ashSprites: HTMLCanvasElement[] = [];
let ashBlobs: AshBlob[] | null = null;
const rng = { s: 1 };
const tmp: Vec3 = [0, 0, 0];
const tmp2: Vec3 = [0, 0, 0];
const nuCnt: Record<string, number> = Object.create(null);

const projX = new Float32Array(SEG + BACK + 4);
const projY = new Float32Array(SEG + BACK + 4);
const projD = new Float32Array(SEG + BACK + 4);
const fX = new Float32Array(SEG + 1);
const fY = new Float32Array(SEG + 1);
const fD = new Float32Array(SEG + 1);
const jagRaw = new Float32Array(SEG + 1);
const jagSm = new Float32Array(SEG + 1);

const areaHits: AreaHit[] = [];
let areaHitN = 0;
const pieHits: CircleHit[] = [];
let pieHitN = 0;
const nuHits: CircleHit[] = [];
let nuHitN = 0;
const lblHits: LblHit[] = [];
let lblHitN = 0;
const lbls: number[] = [];

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

const esc = (s: string) => String(s).replace(/[&<>"']/g, ch =>
  ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
);

const hashIds = (a: string, b: string) => {
  let x = 2166136261;
  const s = a + '|' + b;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  rng.s = ((x ^ (x >>> 16)) >>> 0) || 1;
};

const nextR = () => {
  rng.s = (Math.imul(rng.s, 1664525) + 1013904223) >>> 0;
  return rng.s / 4294967296;
};

const agoText = (m: number) => {
  const n = Math.round(m);
  if (n <= 0) return 'luna aceasta';
  if (n === 1) return 'acum 1 lună';
  const mod = n % 100;
  return n >= 20 && (mod < 2 || mod > 19) ? `acum ${n} de luni` : `acum ${n} luni`;
};

const getPatterns = (c: CanvasRenderingContext2D): PatternPair => {
  let p = patCache.get(c);
  if (p) return p;
  const dC = document.createElement('canvas');
  dC.width = 12;
  dC.height = 12;
  const dx = dC.getContext('2d')!;
  dx.lineCap = 'square';
  dx.beginPath();
  dx.moveTo(-2, 14); dx.lineTo(14, -2);
  dx.moveTo(-2, 2); dx.lineTo(2, -2);
  dx.moveTo(10, 14); dx.lineTo(14, 10);
  dx.strokeStyle = 'rgba(6,16,29,0.44)';
  dx.lineWidth = 3.2;
  dx.stroke();
  dx.strokeStyle = 'rgba(255,255,255,0.62)';
  dx.lineWidth = 1.4;
  dx.stroke();

  const cC = document.createElement('canvas');
  cC.width = 12;
  cC.height = 12;
  const cx = cC.getContext('2d')!;
  const pts = [[3, 9], [9, 3]];
  for (let i = 0; i < pts.length; i++) {
    const px = pts[i][0], py = pts[i][1];
    cx.beginPath();
    cx.arc(px, py, 2.2, 0, TAU);
    cx.fillStyle = 'rgba(6,16,29,0.48)';
    cx.fill();
    cx.beginPath();
    cx.arc(px, py, 1.35, 0, TAU);
    cx.fillStyle = 'rgba(255,255,255,0.74)';
    cx.fill();
  }

  p = { diag: c.createPattern(dC, 'repeat')!, dot: c.createPattern(cC, 'repeat')! };
  patCache.set(c, p);
  return p;
};

const initAsh = (vec: VecFn) => {
  if (!ashBlobs) {
    ashBlobs = new Array<AshBlob>(ASH_MAX);
    for (let i = 0; i < ASH_MAX; i++) {
      const b = ASH_BANDS[i];
      const lon = b[0], lat = b[1];
      const v = vec(lon, lat);
      const lr = lon * RAD;
      const ex = -Math.sin(lr), ey = Math.cos(lr);
      let tx = v[0] + ex * 0.12, ty = v[1] + ey * 0.12, tz = v[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      ashBlobs[i] = {
        v: [v[0], v[1], v[2]],
        vt: [tx / tl, ty / tl, tz / tl],
        sx: b[2],
        sy: b[3],
        a: b[4],
        ci: b[5]
      };
    }
  }
  if (!ashSprites.length) {
    for (let i = 0; i < ASH_COLS.length; i++) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const x = cv.getContext('2d')!;
      const hex = ASH_COLS[i];
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      const gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
      gr.addColorStop(0.45, `rgba(${r},${g},${b},0.62)`);
      gr.addColorStop(0.78, `rgba(${r},${g},${b},0.2)`);
      gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      ashSprites.push(cv);
    }
  }
};

// Solve circular segment area fraction A(c) = q on [-1, 1]
const cutFrac = (q: number) => {
  if (q <= 0) return -1;
  if (q >= 1) return 1;
  let lo = -1, hi = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    const a = (Math.acos(-mid) + mid * Math.sqrt(Math.max(0, 1 - mid * mid))) / Math.PI;
    if (a < q) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
};

const writeSpherePt = (out: Float32Array | number[], idx: number, v: Vec3, d: Vec3, s: Vec3, u: number, w: number) => {
  const ang = Math.hypot(u, w);
  if (ang < 1e-8) {
    out[idx] = v[0];
    out[idx + 1] = v[1];
    out[idx + 2] = v[2];
    return;
  }
  const ca = Math.cos(ang);
  const sa = Math.sin(ang) / ang;
  out[idx] = v[0] * ca + (d[0] * u + s[0] * w) * sa;
  out[idx + 1] = v[1] * ca + (d[1] * u + s[1] * w) * sa;
  out[idx + 2] = v[2] * ca + (d[2] * u + s[2] * w) * sa;
};

const buildGeom = (o: OccItem, p: GlobePos, bp: GlobePos, q: number): OccGeom => {
  const v = p.v;
  const bv = bp.v;
  const rRad = Math.max(0.002, (+p.r || 1) * RAD);
  const full = q >= 0.995;

  hashIds(o.by, o.id);

  // Tangent direction from occupier to defended country
  const dot = v[0] * bv[0] + v[1] * bv[1] + v[2] * bv[2];
  let dx = dot * v[0] - bv[0];
  let dy = dot * v[1] - bv[1];
  let dz = dot * v[2] - bv[2];
  let dLen = Math.hypot(dx, dy, dz);
  if (dLen < 1e-6) {
    const rx = Math.abs(v[2]) < 0.9 ? 0 : 1;
    const rz = Math.abs(v[2]) < 0.9 ? 1 : 0;
    const ax = v[1] * rz;
    const ay = v[2] * rx - v[0] * rz;
    const az = -v[1] * rx;
    const al = Math.hypot(ax, ay, az) || 1;
    const ang = nextR() * TAU;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ux = ax / al, uy = ay / al, uz = az / al;
    const vx = v[1] * uz - v[2] * uy;
    const vy = v[2] * ux - v[0] * uz;
    const vz = v[0] * uy - v[1] * ux;
    dx = ux * ca + vx * sa;
    dy = uy * ca + vy * sa;
    dz = uz * ca + vz * sa;
    dLen = 1;
  }
  const d: Vec3 = [dx / dLen, dy / dLen, dz / dLen];

  let sx = v[1] * d[2] - v[2] * d[1];
  let sy = v[2] * d[0] - v[0] * d[2];
  let sz = v[0] * d[1] - v[1] * d[0];
  const sLen = Math.hypot(sx, sy, sz) || 1;
  const s: Vec3 = [sx / sLen, sy / sLen, sz / sLen];

  const cut = cutFrac(q);
  const effR = Math.min(rRad, 1.05);
  const uCent = full
    ? 0
    : clamp((-2 * Math.pow(Math.max(0, 1 - cut * cut), 1.5)) / (3 * Math.PI * q) * effR, -effR * 0.95, effR * 0.95);
  const lbl: Vec3 = [0, 0, 0];
  writeSpherePt(lbl, 0, v, d, s, uCent, 0);

  if (full) {
    return {
      q, dl: p.l, df: p.f, dr: p.r, bl: bp.l, bf: bp.f,
      rRad, full: true, dir: d, lbl, front: null, poly: null, polyN: 0
    };
  }

  const halfW = Math.min(1.32, rRad * 1.45);
  const backU = Math.min(1.48, effR * 1.42);
  const uMax = effR * 1.08;
  const u0 = cut * effR;
  const amp = Math.min(1, Math.min(q, 1 - q) / 0.14) * effR * 0.12;
  const p1 = nextR() * TAU;
  const p2 = nextR() * TAU;
  const p3 = nextR() * TAU;
  const f1 = 2.1 + nextR() * 1.6;
  const f2 = 5.2 + nextR() * 2.4;
  const f3 = 9.4 + nextR() * 3.1;

  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const wave =
      Math.sin(t * TAU * f1 + p1) * 0.5 +
      Math.sin(t * TAU * f2 + p2) * 0.3 +
      Math.sin(t * TAU * f3 + p3) * 0.2;
    jagRaw[i] = (wave + (nextR() - 0.5) * 0.45) * amp;
  }
  for (let i = 0; i <= SEG; i++) {
    const prev = jagRaw[i > 0 ? i - 1 : i];
    const next = jagRaw[i < SEG ? i + 1 : i];
    jagSm[i] = prev * 0.22 + jagRaw[i] * 0.56 + next * 0.22;
  }

  const front = new Float32Array((SEG + 1) * 3);
  const polyN = SEG + 1 + 1 + (BACK + 1) + 1;
  const poly = new Float32Array(polyN * 3);

  let uEnd = u0;
  let uStart = u0;
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const w = (t * 2 - 1) * halfW;
    const u = clamp(u0 + jagSm[i], -uMax, uMax);
    if (i === 0) uStart = u;
    if (i === SEG) uEnd = u;
    writeSpherePt(front, i * 3, v, d, s, u, w);
    poly[i * 3] = front[i * 3];
    poly[i * 3 + 1] = front[i * 3 + 1];
    poly[i * 3 + 2] = front[i * 3 + 2];
  }

  let k = (SEG + 1) * 3;
  // Side edge toward attacker on +halfW
  writeSpherePt(poly, k, v, d, s, (uEnd - backU) * 0.5, halfW);
  k += 3;
  // Back arc behind attacker side
  for (let j = 0; j <= BACK; j++) {
    const w = halfW - (j / BACK) * halfW * 2;
    writeSpherePt(poly, k, v, d, s, -backU, w);
    k += 3;
  }
  // Side edge back to front start on -halfW
  writeSpherePt(poly, k, v, d, s, (uStart - backU) * 0.5, -halfW);

  return {
    q, dl: p.l, df: p.f, dr: p.r, bl: bp.l, bf: bp.f,
    rRad, full: false, dir: d, lbl, front, poly, polyN
  };
};

const getGeom = (o: OccItem, p: GlobePos, bp: GlobePos, q: number): OccGeom => {
  const key = o.id + '|' + o.by;
  let g = geomCache.get(key);
  if (
    g &&
    g.q === q &&
    g.dl === p.l &&
    g.df === p.f &&
    g.dr === p.r &&
    g.bl === bp.l &&
    g.bf === bp.f
  ) {
    return g;
  }
  if (geomCache.size > 24) geomCache.clear();
  g = buildGeom(o, p, bp, q);
  geomCache.set(key, g);
  return g;
};

const projectPoly = (poly: Float32Array, n: number, scr: ScrFn, cx: number, cy: number, R: number) => {
  const rim = R + 2;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    tmp[0] = poly[o];
    tmp[1] = poly[o + 1];
    tmp[2] = poly[o + 2];
    const s = scr(tmp);
    let sx = s[0], sy = s[1];
    const d = s[2];
    if (d < 0) {
      const dx = sx - cx;
      const dy = sy - cy;
      const len = Math.hypot(dx, dy) || 1e-6;
      sx = cx + (dx / len) * rim;
      sy = cy + (dy / len) * rim;
    }
    projX[i] = sx;
    projY[i] = sy;
    projD[i] = d;
  }
};

const inPoly = (x: number, y: number, px: Float32Array, py: Float32Array, n: number) => {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const yi = py[i], yj = py[j];
    if ((yi > y) !== (yj > y)) {
      const xi = px[i], xj = px[j];
      if (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
};

const pushAreaHit = (key: string, tip: string, full: boolean, cx: number, cy: number, rPx: number, lx: number, ly: number, polyN: number) => {
  let slot = areaHits[areaHitN];
  if (!slot) {
    slot = areaHits[areaHitN] = {
      key: '', h: '', full: false, cx: 0, cy: 0, r2: 0, lx: 0, ly: 0,
      n: 0, px: new Float32Array(SEG + BACK + 4), py: new Float32Array(SEG + BACK + 4)
    };
  }
  slot.key = key;
  slot.h = tip;
  slot.full = full;
  slot.cx = cx;
  slot.cy = cy;
  slot.r2 = (rPx * 1.03) * (rPx * 1.03);
  slot.lx = lx;
  slot.ly = ly;
  slot.n = polyN;
  if (!full && polyN > 0) {
    for (let i = 0; i < polyN; i++) {
      slot.px[i] = projX[i];
      slot.py[i] = projY[i];
    }
  }
  areaHitN++;
};

const pushCircleHit = (arr: CircleHit[], idx: number, key: string, tip: string, x: number, y: number, r: number) => {
  let slot = arr[idx];
  if (!slot) slot = arr[idx] = { key: '', h: '', x: 0, y: 0, r2: 0 };
  slot.key = key;
  slot.h = tip;
  slot.x = x;
  slot.y = y;
  slot.r2 = r * r;
  return idx + 1;
};

const pushLblHit = (key: string, tip: string, x0: number, y0: number, x1: number, y1: number) => {
  let slot = lblHits[lblHitN];
  if (!slot) slot = lblHits[lblHitN] = { key: '', h: '', x0: 0, y0: 0, x1: 0, y1: 0 };
  slot.key = key;
  slot.h = tip;
  slot.x0 = x0;
  slot.y0 = y0;
  slot.x1 = x1;
  slot.y1 = y1;
  lblHitN++;
};

const fits = (x0: number, y0: number, x1: number, y1: number, l: number, t: number, r: number, b: number) => {
  if (x0 < l || x1 > r || y0 < t || y1 > b) return false;
  for (let i = 0; i < lbls.length; i += 4) {
    if (x0 < lbls[i + 2] && x1 > lbls[i] && y0 < lbls[i + 3] && y1 > lbls[i + 1]) return false;
  }
  lbls.push(x0, y0, x1, y1);
  return true;
};

const drawFrontAndTeeth = (c: CanvasRenderingContext2D, g: OccGeom, scr: ScrFn, rPx: number, isCed: boolean, pSx: number, pSy: number) => {
  const fr = g.front!;
  const n = SEG + 1;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    tmp[0] = fr[o];
    tmp[1] = fr[o + 1];
    tmp[2] = fr[o + 2];
    const s = scr(tmp);
    fX[i] = s[0];
    fY[i] = s[1];
    fD[i] = s[2];
  }

  c.beginPath();
  let on = false;
  for (let i = 0; i < n; i++) {
    if (fD[i] < 0) {
      on = false;
      continue;
    }
    if (!on) {
      c.moveTo(fX[i], fY[i]);
      on = true;
    } else {
      c.lineTo(fX[i], fY[i]);
    }
  }

  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (isCed) {
    c.setLineDash(DASH_CED);
    c.lineWidth = 3.0;
    c.strokeStyle = OL;
    c.stroke();
    c.lineWidth = 1.4;
    c.strokeStyle = 'rgba(255,255,255,0.88)';
    c.stroke();
    c.setLineDash(DASH_NONE);
    return;
  }

  c.setLineDash(DASH_NONE);
  c.lineWidth = 6.0;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 3.0;
  c.strokeStyle = '#ffffff';
  c.stroke();

  // Compute defender-pointing direction on screen from cached 3D tangent vector
  const mid = SEG >> 1;
  const mo = mid * 3;
  tmp[0] = fr[mo];
  tmp[1] = fr[mo + 1];
  tmp[2] = fr[mo + 2];
  const d = g.dir;
  let ax = tmp[0] + d[0] * 0.05;
  let ay = tmp[1] + d[1] * 0.05;
  let az = tmp[2] + d[2] * 0.05;
  const al = Math.hypot(ax, ay, az) || 1;
  tmp2[0] = ax / al;
  tmp2[1] = ay / al;
  tmp2[2] = az / al;
  const sm0 = scr(tmp);
  const sm1 = scr(tmp2);
  let ddx = sm1[0] - sm0[0];
  let ddy = sm1[1] - sm0[1];
  if (Math.hypot(ddx, ddy) < 0.25) {
    ddx = pSx - sm0[0];
    ddy = pSy - sm0[1];
  }

  const step = clamp(rPx * 0.24, 14, 24);
  const hw = 3.8;
  const th = 5.6;
  let acc = step * 0.5;
  c.beginPath();
  for (let i = 1; i < n; i++) {
    if (fD[i - 1] < 0.02 || fD[i] < 0.02) continue;
    const x0 = fX[i - 1], y0 = fY[i - 1];
    const x1 = fX[i], y1 = fY[i];
    const ex = x1 - x0, ey = y1 - y0;
    const len = Math.hypot(ex, ey);
    if (len < 0.5) continue;
    let nx = -ey / len;
    let ny = ex / len;
    if (nx * ddx + ny * ddy < 0) {
      nx = -nx;
      ny = -ny;
    }
    const tx = ex / len;
    const ty = ey / len;
    acc += len;
    while (acc >= step) {
      acc -= step;
      const u = clamp(1 - acc / len, 0, 1);
      const bx = x0 + ex * u;
      const by = y0 + ey * u;
      c.moveTo(bx - tx * hw, by - ty * hw);
      c.lineTo(bx + nx * th, by + ny * th);
      c.lineTo(bx + tx * hw, by + ty * hw);
      c.closePath();
    }
  }
  c.lineWidth = 2.6;
  c.strokeStyle = OL;
  c.stroke();
  c.fillStyle = '#ffffff';
  c.fill();
};

const drawPie = (c: CanvasRenderingContext2D, x: number, y: number, q: number, col: string, isCed: boolean) => {
  const r = 6.5;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = 'rgba(6,16,29,0.78)';
  c.fill();

  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, r, -Math.PI * 0.5, -Math.PI * 0.5 + q * TAU);
  c.closePath();
  c.fillStyle = col;
  c.fill();

  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.lineWidth = 2.8;
  c.strokeStyle = OL;
  c.stroke();
  if (isCed) c.setLineDash([2.5, 2.5]);
  c.lineWidth = 1.3;
  c.strokeStyle = '#ffffff';
  c.stroke();
  if (isCed) c.setLineDash(DASH_NONE);
};

const drawScorch = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, fade: number) => {
  c.globalAlpha = fade;
  const g = c.createRadialGradient(x, y, rad * 0.04, x, y, rad);
  g.addColorStop(0, 'rgba(10,4,4,0.92)');
  g.addColorStop(0.32, 'rgba(60,10,8,0.86)');
  g.addColorStop(0.58, 'rgba(130,22,14,0.68)');
  g.addColorStop(0.82, 'rgba(180,44,20,0.34)');
  g.addColorStop(1, 'rgba(180,44,20,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fill();

  c.beginPath();
  c.arc(x, y, rad * 0.42, 0, TAU);
  c.lineWidth = 1.2;
  c.strokeStyle = 'rgba(42,6,5,0.85)';
  c.stroke();

  c.beginPath();
  c.arc(x, y, rad * 0.72, 0, TAU);
  c.lineWidth = 1.1;
  c.strokeStyle = 'rgba(165,36,24,0.65)';
  c.stroke();

  const cr = rad * 0.64;
  c.beginPath();
  c.moveTo(x - cr, y);
  c.lineTo(x + cr, y);
  c.moveTo(x, y - cr);
  c.lineTo(x, y + cr);
  c.lineCap = 'round';
  c.lineWidth = 2.6;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 1.15;
  c.strokeStyle = '#ffd5c9';
  c.stroke();
  c.globalAlpha = 1;
};

const drawBlastRing = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, tMs: number) => {
  const phase = (tMs % 2600) / 2600;
  const rr = rad * (0.35 + phase * 1.9);
  const a = (1 - phase) * (1 - phase * 0.25);
  c.globalAlpha = a;
  c.beginPath();
  c.arc(x, y, rr, 0, TAU);
  c.lineWidth = 4.0;
  c.strokeStyle = OL;
  c.stroke();
  c.lineWidth = 2.0;
  c.strokeStyle = '#ffbfa8';
  c.stroke();
  c.globalAlpha = 1;
};

const drawAsh = (c: CanvasRenderingContext2D, ash: number, vec: VecFn, scr: ScrFn, cx: number, cy: number, R: number) => {
  initAsh(vec);
  const aNorm = clamp((ash - 2) / 98, 0, 1);
  c.save();
  c.beginPath();
  c.arc(cx, cy, R, 0, TAU);
  c.clip();

  c.globalAlpha = aNorm * 0.5;
  c.fillStyle = ASH_VEIL;
  c.fill();

  for (let i = 0; i < ASH_MAX; i++) {
    const b = ashBlobs![i];
    const s = scr(b.v);
    if (s[2] < -0.18) continue;
    const vis = clamp((s[2] + 0.18) / 0.52, 0, 1);
    const st = scr(b.vt);
    const ex = st[0] - s[0];
    const ey = st[1] - s[1];
    const eLen = Math.hypot(ex, ey);
    const ang = eLen > 1e-4 ? Math.atan2(ey, ex) : 0;
    const w = b.sx * R;
    const h = b.sy * R;
    c.save();
    c.translate(s[0], s[1]);
    c.rotate(ang);
    c.scale(w, h);
    c.globalAlpha = b.a * aNorm * vis;
    c.drawImage(ashSprites[b.ci], -1, -1, 2, 2);
    c.restore();
  }
  c.restore();
};

// zone ținute de rebeli: fiecare provincie își ia celula ei din țară, cu cât mai plină cu atât e mai ținută
const cellOf = (P: Vec3[], i: number, x0: number, y0: number, x1: number, y1: number) => {
  let q: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (let j = 0; j < P.length && q.length; j++) {
    if (j === i) continue;
    const nx = P[j][0] - P[i][0], ny = P[j][1] - P[i][1];
    if (nx * nx + ny * ny < 0.01) continue;
    const d = nx * (P[j][0] + P[i][0]) / 2 + ny * (P[j][1] + P[i][1]) / 2, o: [number, number][] = [];
    for (let k = 0; k < q.length; k++) {
      const a = q[k], b = q[(k + 1) % q.length];
      const da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d;
      if (da <= 0) o.push(a);
      if (da < 0 !== db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    q = o;
  }
  return q;
};
const drawR = (c: CanvasRenderingContext2D, h: OcupOpts, bx: number[][]) => {
  const pat = getPatterns(c).diag;
  for (const e of h.rb!) {
    const p = h.pos(e.id);
    if (!p) continue;
    const s0 = h.scr(p.v), rPx = Math.max(0.002, (+p.r || 1) * RAD) * h.R;
    if (s0[2] < 0.05 || rPx < 9) continue;
    const P = e.P.map(x => h.scr(h.vec(x[0], x[1])));
    const m = rPx * 2.2 + 40;
    c.save();
    c.beginPath();
    h.addRings(c, e.id);
    c.clip('evenodd');
    for (let i = 0; i < P.length; i++) {
      const f = e.P[i][2];
      if (f < 0.04 || P[i][2] < 0) continue;
      const q = cellOf(P, i, s0[0] - m, s0[1] - m, s0[0] + m, s0[1] + m);
      if (q.length < 3) continue;
      c.beginPath();
      q.forEach((a, k) => k ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]));
      c.closePath();
      c.globalAlpha = 0.14 + f * 0.56;
      c.fillStyle = LGO[4][0];
      c.fill();
      if (f >= 0.3) { c.globalAlpha = 0.8; c.fillStyle = pat; c.fill(); }
    }
    c.restore();
  }
};
export const drawO = (c: CanvasRenderingContext2D, h: OcupOpts): number[][] => {
  areaHitN = 0;
  pieHitN = 0;
  nuHitN = 0;
  lblHitN = 0;
  lbls.length = 0;
  if (!h) return [];

  const oc = h.oc;
  const nu = h.nu;
  const ash = +h.ash! || 0;
  const hasOc = oc && oc.length > 0;
  const hasRb = h.rb && h.rb.length > 0;
  const hasNu = nu && nu.length > 0;
  if (!hasOc && !hasNu && !hasRb && ash <= 2) return [];

  const { vec, scr, addRings, pos, W, H, ins, cx, cy, R } = h;
  const tMs = h.t || 0;
  const il = ins ? ins.l : 0;
  const it = ins ? ins.t : 0;
  const ir = W - (ins ? ins.r : 0);
  const ib = H - (ins ? ins.b : 0);
  const bx: number[][] = [];
  const pies: PieEntry[] = [];
  const labels: LabelEntry[] = [];
  const rings: RingEntry[] = [];

  c.save();
  c.lineJoin = 'round';

  if (hasRb) drawR(c, h, bx);

  // 1. Occupied areas and front lines
  if (hasOc) {
    const pats = getPatterns(c);
    const lim = Math.min(oc.length, MAX_OC);
    for (let i = 0; i < lim; i++) {
      const o = oc[i];
      if (!o) continue;
      const q = clamp(+o.q || 0, 0, 1);
      if (q <= 0.005) continue;
      const p = pos(o.id);
      const bp = pos(o.by);
      if (!p || !bp) continue;
      const pS = scr(p.v);
      const rRad = Math.max(0.002, (+p.r || 1) * RAD);
      const rPx = rRad * R;
      if (pS[2] < -Math.sin(Math.min(rRad * 1.15, 1.5))) continue;

      const isCed = !!o.ced;
      const col = o.col || '#ff5a47';
      const pct = Math.max(1, Math.min(100, Math.round(q * 100)));
      const idn = o.idn || o.id;
      const byn = o.byn || o.by;
      const key = 'o' + o.id + '_' + o.by;
      const tip = `<b>${esc(idn)}</b>${pct}% ${isCed ? 'cedat' : 'ocupat'}: ${esc(byn)}`;

      if (rPx < 9) {
        if (pS[2] >= 0.06 && pS[0] >= il - 12 && pS[0] <= ir + 12 && pS[1] >= it - 12 && pS[1] <= ib + 12) {
          pies.push([pS[0], pS[1], q, col, isCed, key, tip]);
        }
        continue;
      }

      // Crimeea e ocupată din 2014: se hașurează separat, restul procentului pornește de la graniță
      const cr = o.id === 'UKR' && o.by === 'RUS' && !!h.addLast;
      const g = getGeom(o, p, bp, cr ? Math.max(0.006, (q - 0.045) / 0.955) : q);
      const pat = isCed ? pats.dot : pats.diag;

      c.save();
      c.beginPath();
      addRings(c, o.id);
      c.clip('evenodd');

      if (g.full) {
        c.globalAlpha = 0.55;
        c.fillStyle = col;
        c.fill('evenodd');
        c.globalAlpha = 1;
        c.fillStyle = pat;
        c.fill('evenodd');
      } else {
        projectPoly(g.poly!, g.polyN, scr, cx, cy, R);
        c.beginPath();
        c.moveTo(projX[0], projY[0]);
        for (let j = 1; j < g.polyN; j++) c.lineTo(projX[j], projY[j]);
        c.closePath();
        c.globalAlpha = 0.55;
        c.fillStyle = col;
        c.fill();
        c.globalAlpha = 1;
        c.fillStyle = pat;
        c.fill();
        drawFrontAndTeeth(c, g, scr, rPx, isCed, pS[0], pS[1]);
        if (cr) {
          c.beginPath();
          h.addLast!(c, o.id);
          c.globalAlpha = 0.55;
          c.fillStyle = col;
          c.fill('evenodd');
          c.globalAlpha = 1;
          c.fillStyle = pat;
          c.fill('evenodd');
        }
      }
      c.restore();

      const lS = scr(g.lbl);
      pushAreaHit(key, tip, g.full, pS[0], pS[1], rPx, lS[0], lS[1], g.polyN);

      if (rPx > 55 && lS[2] >= 0.12) {
        labels.push([`${pct}% ${isCed ? 'cedat' : 'ocupat'}`, lS[0], lS[1], key, tip]);
      }
    }
  }

  // 2. Nuclear scorch marks
  if (hasNu) {
    for (const k in nuCnt) delete nuCnt[k];
    for (let i = 0; i < nu.length; i++) {
      const e = nu[i];
      if (!e) continue;
      const m = Math.max(0, +e.m || 0);
      if (m >= 60) continue;
      const p = pos(e.id);
      if (!p) continue;
      const dup = nuCnt[e.id] || 0;
      nuCnt[e.id] = dup + 1;

      let vx = p.v[0], vy = p.v[1], vz = p.v[2];
      if (dup > 0) {
        const ang = dup * GOLD;
        const off = Math.min((+p.r || 2) * RAD * 0.42, 0.07) * Math.sqrt(dup);
        const rx = Math.abs(vz) < 0.9 ? 0 : 1;
        const rz = Math.abs(vz) < 0.9 ? 1 : 0;
        let ex = vy * rz, ey = vz * rx - vx * rz, ez = -vy * rx;
        const el = Math.hypot(ex, ey, ez) || 1;
        ex /= el; ey /= el; ez /= el;
        const nx = vy * ez - vz * ey;
        const ny = vz * ex - vx * ez;
        const nz = vx * ey - vy * ex;
        const ca = Math.cos(off), sa = Math.sin(off);
        const ux = ex * Math.cos(ang) + nx * Math.sin(ang);
        const uy = ey * Math.cos(ang) + ny * Math.sin(ang);
        const uz = ez * Math.cos(ang) + nz * Math.sin(ang);
        vx = vx * ca + ux * sa;
        vy = vy * ca + uy * sa;
        vz = vz * ca + uz * sa;
      }

      tmp[0] = vx;
      tmp[1] = vy;
      tmp[2] = vz;
      const s = scr(tmp);
      if (s[2] < 0.12) continue;
      const x = s[0], y = s[1];
      const sc = typeof e.k === 'number' && isFinite(e.k) && e.k > 0 ? clamp(0.75 + e.k * 0.15, 0.75, 1.6) : 1;
      const rad = clamp(Math.max(10, Math.min(26, R * 0.038)) * sc, 9, 32);
      if (x < il - rad || x > ir + rad || y < it - rad || y > ib + rad) continue;

      const fade = clamp(1 - m / 60, 0, 1);
      drawScorch(c, x, y, rad, fade);
      if (m < 1 && tMs > 0) rings.push([x, y, rad]);

      const key = 'n' + e.id + '_' + i;
      const tip = `<b>${esc(e.n || e.id)}</b>lovitură nucleară, ${agoText(m)}`;
      nuHitN = pushCircleHit(nuHits, nuHitN, key, tip, x, y, Math.max(14, rad * 0.9));
      bx.push([x - rad * 0.7, y - rad * 0.7, x + rad * 0.7, y + rad * 0.7]);
    }
  }

  // 3. Nuclear ash veil and globe-attached cloud bands
  if (ash > 2) drawAsh(c, ash, vec, scr, cx, cy, R);

  // 4. Fresh blast rings above haze
  for (let i = 0; i < rings.length; i++) {
    drawBlastRing(c, rings[i][0], rings[i][1], rings[i][2], tMs);
  }

  // 5. Small pies above haze
  for (let i = 0; i < pies.length; i++) {
    const e = pies[i];
    drawPie(c, e[0], e[1], e[2], e[3], e[4]);
    pieHitN = pushCircleHit(pieHits, pieHitN, e[5], e[6], e[0], e[1], 11);
    bx.push([e[0] - 8, e[1] - 8, e[0] + 8, e[1] + 8]);
  }

  // 6. Labels for large occupied countries above haze
  if (labels.length) {
    c.font = FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (let i = 0; i < labels.length; i++) {
      const lb = labels[i];
      const text = lb[0], lx = lb[1], ly = lb[2];
      const hw = c.measureText(text).width * 0.5 + 3;
      const x0 = lx - hw, y0 = ly - 9, x1 = lx + hw, y1 = ly + 9;
      if (!fits(x0, y0, x1, y1, il, it, ir, ib)) continue;
      c.lineWidth = 3.5;
      c.strokeStyle = OL;
      c.strokeText(text, lx, ly);
      c.fillStyle = '#ffffff';
      c.fillText(text, lx, ly);
      pushLblHit(lb[3], lb[4], x0, y0, x1, y1);
    }
    for (let i = 0; i < lbls.length; i += 4) bx.push(lbls.slice(i, i + 4));
  }

  c.restore();
  return bx;
};

export const hitO = (x: number, y: number): HitResult | null => {
  let hit: HitResult | null = null;
  let best = Infinity;

  for (let i = 0; i < nuHitN; i++) {
    const m = nuHits[i];
    const dx = x - m.x, dy = y - m.y;
    const d = dx * dx + dy * dy;
    if (d <= m.r2 && d < best) {
      best = d;
      hit = m;
    }
  }
  if (hit) return { key: hit.key, h: hit.h };

  best = Infinity;
  for (let i = 0; i < pieHitN; i++) {
    const m = pieHits[i];
    const dx = x - m.x, dy = y - m.y;
    const d = dx * dx + dy * dy;
    if (d <= m.r2 && d < best) {
      best = d;
      hit = m;
    }
  }
  if (hit) return { key: hit.key, h: hit.h };

  for (let i = 0; i < lblHitN; i++) {
    const m = lblHits[i];
    if (x >= m.x0 && x <= m.x1 && y >= m.y0 && y <= m.y1) {
      return { key: m.key, h: m.h };
    }
  }

  best = Infinity;
  for (let i = 0; i < areaHitN; i++) {
    const a = areaHits[i];
    const cdx = x - a.cx, cdy = y - a.cy;
    if (cdx * cdx + cdy * cdy > a.r2) continue;
    if (!a.full && !inPoly(x, y, a.px, a.py, a.n)) continue;
    const ldx = x - a.lx, ldy = y - a.ly;
    const d = ldx * ldx + ldy * ldy;
    if (d < best) {
      best = d;
      hit = a;
    }
  }
  return hit ? { key: hit.key, h: hit.h } : null;
};
