// MODUL phar.js
type Pt = [number, number];
type Ring = Pt[];
type RGB = [number, number, number];
type Box4 = [number, number, number, number];

interface ProvInput {
  k: string;
  n?: string;
  lon: number;
  lat: number;
  col?: string;
  v?: string | number | null;
  sel?: boolean | number;
  occ?: number;
  ow?: number | boolean;
}

interface NearInput {
  n?: string;
  lon: number;
  lat: number;
}

interface MapData {
  id?: string;
  polys?: number[][][];
  provs?: ProvInput[];
  near?: NearInput[];
  label?: string;
}

interface CleanData {
  id: string;
  polys: number[][][];
  provs: ProvInput[];
  near: NearInput[];
  label: string;
}

interface MountOpts {
  pick?: (k: string) => void;
  tip?: (k: string) => string;
}

interface LLRingStats {
  ring: Ring;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  cx: number;
  cy: number;
  area: number;
}

interface Proj {
  conic: boolean;
  lon0: number;
  lat0: number;
  proj(lon: number, lat: number): Pt;
}

interface RingBox {
  ring: Ring;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  cx: number;
  cy: number;
  rad: number;
  area: number;
}

interface MainProv {
  k: string;
  idx: number;
  sx: number;
  sy: number;
}

interface InsetBBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  w: number;
  h: number;
}

interface InsetProv extends MainProv {
  rings: RingBox[];
  bbox: InsetBBox | null;
}

interface ProvStat {
  k: string;
  idx: number;
  area: number;
  cx: number;
  cy: number;
  sx: number;
  sy: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  occDx: number;
  occDy: number;
  occCacheVal: number;
  occCacheThr: number;
}

interface Contours {
  internalSegs: Float32Array;
  provLoops: Float32Array[][];
  provInt: Float32Array[];
  provCoast: Float32Array[];
}

interface Geo {
  id: string;
  P: Proj;
  mainRings: RingBox[];
  mainProvs: MainProv[];
  insetProvs: InsetProv[];
  minX: number;
  minY: number;
  fw: number;
  fh: number;
  rw: number;
  rh: number;
  rxScale: number;
  ryScale: number;
  owner: Int16Array;
  stats: ProvStat[];
  labelOrder: number[];
  contours: Contours;
}

interface InsetScreen {
  k: string;
  idx: number;
  x: number;
  y: number;
  w: number;
  h: number;
  capY: number;
  path: Path2D;
}

interface ScreenPaths {
  fx: number;
  fy: number;
  dw: number;
  dh: number;
  scale: number;
  rScale: number;
  countryPath: Path2D;
  internalPath: Path2D;
  provPaths: Path2D[];
  provIntPaths: Path2D[];
  provCoastPaths: Path2D[];
  insets: InsetScreen[];
}

const RD = Math.PI / 180;
const TAU = Math.PI * 2;
const ARCH = new Set(['IDN', 'PHL', 'JPN', 'KIR', 'FJI']);
const CONIC_IDS = new Set(['RUS', 'CAN']);
const FONT_NAME = '600 14px Figtree, sans-serif';
const FONT_VAL = '600 13px Figtree, sans-serif';
const FONT_NEAR = '500 12px Figtree, sans-serif';
const FONT_INSET = '600 12px Figtree, sans-serif';
const OUTLINE_COL = '#0b1a2bcc';
const SEL_COL = '#ffd23f';
const COAST_COL = 'rgba(218, 236, 252, 0.92)';
const NEUTRAL_RGB: RGB = [58, 78, 98];
const FADE_MS = 180;
const RASTER_MAX = 480;
const INSET_W = 92;
const INSET_H = 70;
const INSET_CAP = 18;
const INSET_GAP = 8;
const INSET_PAD = 10;

// Marching squares lookup (inside=1 on the RIGHT in Y-down coords)
// Edges: 0=top, 1=right, 2=bottom, 3=left
const MS_LUT = [
  null,
  [[3, 2]],
  [[2, 1]],
  [[3, 1]],
  [[1, 0]],
  [[1, 0], [3, 2]],
  [[2, 0]],
  [[3, 0]],
  [[0, 3]],
  [[0, 2]],
  [[0, 3], [2, 1]],
  [[0, 1]],
  [[1, 3]],
  [[1, 2]],
  [[2, 3]],
  null
];

const cl = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
const RM = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;

const hashStr = (s: string | number): number => {
  let h = 2166136261;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) || 1;
};

const hash2 = (ix: number, iy: number, seed: number): number => {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const vnoise = (x: number, y: number, seed: number): number => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  const top = a + (b - a) * ux;
  return top + ((c + (d - c) * ux) - top) * uy;
};

const parseHex = (h?: string): RGB => {
  if (typeof h !== 'string') return NEUTRAL_RGB;
  let s = h.trim();
  if (s[0] === '#') s = s.slice(1);
  if (s.length === 3) {
    const r = parseInt(s[0] + s[0], 16);
    const g = parseInt(s[1] + s[1], 16);
    const b = parseInt(s[2] + s[2], 16);
    return Number.isFinite(r + g + b) ? [r, g, b] : NEUTRAL_RGB;
  }
  if (s.length >= 6) {
    const n = parseInt(s.slice(0, 6), 16);
    if (Number.isFinite(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return NEUTRAL_RGB;
};

const lerpRgb = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t)
];

const rgbCss = (c: RGB, a = 1): string => (a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);

const unwrapLon = (lon: number, ref: number): number => lon - 360 * Math.round((lon - ref) / 360);

// ---------- State ----------
let box: HTMLElement | null = null;
let cv: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let tipEl: HTMLDivElement | null = null;
let ro: ResizeObserver | null = null;
let bound = false;
let mountGen = 0;

let W = 0;
let H = 0;
let dpr = 1;

let pickCb: (k: string) => void = () => {};
let tipCb: (k: string) => string = () => '';
let pendingData: MapData | null = null;
let curData: CleanData | null = null;

let geo: Geo | null = null; // cached Voronoi + geometry for (id + seeds)
let geoKey = '';
let colorKey = '';
let prevColors = new Map<string, RGB>();
let currColors = new Map<string, RGB>();

let fillPrevCv: HTMLCanvasElement | null = null;
let fillPrevCtx: CanvasRenderingContext2D | null = null;
let fillCurrCv: HTMLCanvasElement | null = null;
let fillCurrCtx: CanvasRenderingContext2D | null = null;
let fillImg: ImageData | null = null;
let hatchPat: CanvasPattern | null = null;

let scrPaths: ScreenPaths | null = null; // screen-space Path2Ds + frame rect + inset rects
let hov: string | null = null;
let tipKey: string | null = null;

let raf = 0;
let fading = false;
let fadeStart = 0;
let fadeT = 1;

const textW: Record<string, number> = Object.create(null);

// ---------- Helpers ----------
const cleanRing = (raw: number[][]): Ring | null => {
  if (!Array.isArray(raw) || raw.length < 3) return null;
  const out: Ring = [];
  let prevLon: number | null = null;
  for (let i = 0; i < raw.length; i++) {
    const pt = raw[i];
    if (!pt || pt.length < 2) continue;
    let lon = +pt[0];
    const lat = +pt[1];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    if (prevLon !== null) lon = unwrapLon(lon, prevLon);
    prevLon = lon;
    out.push([lon, cl(lat, -85, 85)]);
  }
  if (out.length < 3) return null;
  const f = out[0];
  const l = out[out.length - 1];
  if (f[0] === l[0] && f[1] === l[1]) out.pop();
  return out.length >= 3 ? out : null;
};

const ringLLStats = (ring: Ring): LLRingStats => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let sx = 0, sy = 0, area2 = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    if (a[0] < minX) minX = a[0];
    if (a[0] > maxX) maxX = a[0];
    if (a[1] < minY) minY = a[1];
    if (a[1] > maxY) maxY = a[1];
    sx += a[0];
    sy += a[1];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const cx = sx / n;
  const cy = sy / n;
  const cosL = Math.max(0.15, Math.cos(cy * RD));
  const area = Math.max(Math.abs(area2) * 0.5 * cosL, 1e-6);
  return { ring, minX, minY, maxX, maxY, cx, cy, area };
};

const makeProj = (id: string, llRings: LLRingStats[], provs: ProvInput[]): Proj => {
  // Determine main anchor longitude via area-weighted circular mean
  let cosSum = 0, sinSum = 0, wSum = 0;
  if (llRings.length) {
    for (let i = 0; i < llRings.length; i++) {
      const s = llRings[i];
      const a = s.cx * RD;
      cosSum += Math.cos(a) * s.area;
      sinSum += Math.sin(a) * s.area;
      wSum += s.area;
    }
  } else {
    for (let i = 0; i < provs.length; i++) {
      const a = provs[i].lon * RD;
      cosSum += Math.cos(a);
      sinSum += Math.sin(a);
      wSum += 1;
    }
  }
  const lon0 = wSum > 0 ? Math.atan2(sinSum, cosSum) / RD : 0;

  // Unwrap every ring around lon0
  let latMin = Infinity, latMax = -Infinity;
  let latWSum = 0, latW = 0;
  for (let i = 0; i < llRings.length; i++) {
    const s = llRings[i];
    const shift = Math.round((s.cx - lon0) / 360) * 360;
    if (shift) {
      const r = s.ring;
      for (let j = 0; j < r.length; j++) r[j][0] -= shift;
      s.minX -= shift;
      s.maxX -= shift;
      s.cx -= shift;
    }
    if (s.minY < latMin) latMin = s.minY;
    if (s.maxY > latMax) latMax = s.maxY;
    latWSum += s.cy * s.area;
    latW += s.area;
  }
  if (!llRings.length) {
    for (let i = 0; i < provs.length; i++) {
      const f = provs[i].lat;
      if (f < latMin) latMin = f;
      if (f > latMax) latMax = f;
      latWSum += f;
      latW += 1;
    }
  }
  const lat0 = latW > 0 ? cl(latWSum / latW, -80, 80) : 0;
  const latSpan = Number.isFinite(latMax - latMin) ? latMax - latMin : 0;
  const useConic = CONIC_IDS.has(id) || (id !== 'ATA' && Math.abs(lat0) > 52 && latSpan > 18);

  if (useConic && latSpan > 1) {
    let p1Deg = cl(latMin + latSpan * 0.22, -80, 80);
    let p2Deg = cl(latMax - latSpan * 0.18, -80, 80);
    if (id === 'RUS') { p1Deg = 50; p2Deg = 70; }
    else if (id === 'CAN') { p1Deg = 49; p2Deg = 72; }
    const p1 = p1Deg * RD;
    const p2 = p2Deg * RD;
    const p0 = lat0 * RD;
    const n = 0.5 * (Math.sin(p1) + Math.sin(p2));
    if (Math.abs(n) >= 0.15) {
      const C = Math.cos(p1) * Math.cos(p1) + 2 * n * Math.sin(p1);
      const rho0 = Math.sqrt(Math.max(0, C - 2 * n * Math.sin(p0))) / n;
      const scaleDeg = 1 / RD;
      return {
        conic: true,
        lon0,
        lat0,
        proj(lon: number, lat: number): Pt {
          const ul = unwrapLon(lon, lon0);
          const th = n * (ul - lon0) * RD;
          const sf = Math.sin(cl(lat, -84.5, 84.5) * RD);
          const rho = Math.sqrt(Math.max(0, C - 2 * n * sf)) / n;
          return [
            rho * Math.sin(th) * scaleDeg,
            -(rho0 - rho * Math.cos(th)) * scaleDeg
          ];
        }
      };
    }
  }

  const cosL = Math.max(0.2, Math.cos(lat0 * RD));
  return {
    conic: false,
    lon0,
    lat0,
    proj(lon: number, lat: number): Pt {
      const ul = unwrapLon(lon, lon0);
      return [(ul - lon0) * cosL, -(lat - lat0)];
    }
  };
};

// Build organic rounded blobs when polygons are absent
const buildBlobRings = (provs: ProvInput[], P: Proj, id: string): Ring[] => {
  const seedBase = hashStr(id || 'blob');
  if (!provs.length) return [];
  const pts = provs.map(p => P.proj(p.lon, p.lat));
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  let baseR;
  if (provs.length === 1) {
    baseR = 1;
  } else {
    const span = Math.max(maxX - minX, maxY - minY, 0.5);
    baseR = cl(span * 0.34 / Math.sqrt(Math.max(1, provs.length * 0.55)), 0.18, span * 0.65);
    let minD = Infinity;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d > 1e-4 && d < minD) minD = d;
      }
    }
    if (Number.isFinite(minD)) baseR = Math.max(baseR, minD * 0.68);
  }
  const out: Ring[] = [];
  const steps = 28;
  for (let i = 0; i < provs.length; i++) {
    const sd = seedBase + i * 97 + hashStr(provs[i].k);
    const p1 = (sd % 628) / 100;
    const p2 = ((sd >>> 4) % 628) / 100;
    const cx = pts[i][0];
    const cy = pts[i][1];
    const ring: Ring = [];
    for (let j = 0; j < steps; j++) {
      const a = (j / steps) * TAU;
      const w = 1 + 0.14 * Math.sin(a * 3 + p1) + 0.08 * Math.sin(a * 5 + p2);
      const r = baseR * w;
      ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    out.push(ring);
  }
  return out;
};

const subdivideProjRing = (ring: Ring, P: Proj): Ring => {
  if (!P.conic) {
    const out: Ring = new Array(ring.length);
    for (let i = 0; i < ring.length; i++) out[i] = P.proj(ring[i][0], ring[i][1]);
    return out;
  }
  const out: Ring = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    out.push(P.proj(a[0], a[1]));
    const dl = b[0] - a[0];
    const df = b[1] - a[1];
    const segs = Math.ceil(Math.max(Math.abs(dl), Math.abs(df)) / 3);
    if (segs > 1 && segs <= 40) {
      for (let k = 1; k < segs; k++) {
        const t = k / segs;
        out.push(P.proj(a[0] + dl * t, a[1] + df * t));
      }
    }
  }
  return out;
};

const ringBox = (ring: Ring): RingBox => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let area2 = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    if (a[0] < minX) minX = a[0];
    if (a[0] > maxX) maxX = a[0];
    if (a[1] < minY) minY = a[1];
    if (a[1] > maxY) maxY = a[1];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const rad = 0.5 * Math.hypot(maxX - minX, maxY - minY);
  return { ring, minX, minY, maxX, maxY, cx, cy, rad, area: Math.abs(area2) * 0.5 };
};

const chainSegments = (segs: number[]): Float32Array[] => {
  // segs: flat array [x0, y0, x1, y1, ...] with half-integer raster keys
  const n = segs.length >> 2;
  if (!n) return [];
  const key = (x: number, y: number): number => Math.round(x * 2) * 16384 + Math.round(y * 2);
  const outMap = new Map<number, number[]>();
  const used = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const k0 = key(segs[o], segs[o + 1]);
    let arr = outMap.get(k0);
    if (!arr) { arr = []; outMap.set(k0, arr); }
    arr.push(i);
  }
  const loops: Float32Array[] = [];
  for (let i = 0; i < n; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const o = i * 4;
    const pts = [segs[o] + 0.5, segs[o + 1] + 0.5, segs[o + 2] + 0.5, segs[o + 3] + 0.5];
    let curX = segs[o + 2];
    let curY = segs[o + 3];
    const startK = key(segs[o], segs[o + 1]);
    for (let guard = 0; guard < n; guard++) {
      const ck = key(curX, curY);
      if (ck === startK) break;
      const list = outMap.get(ck);
      if (!list) break;
      let next = -1;
      for (let j = 0; j < list.length; j++) {
        const cand = list[j];
        if (!used[cand]) { next = cand; break; }
      }
      if (next === -1) break;
      used[next] = 1;
      const no = next * 4;
      curX = segs[no + 2];
      curY = segs[no + 3];
      pts.push(curX + 0.5, curY + 0.5);
    }
    loops.push(new Float32Array(pts));
  }
  return loops;
};

const edgeMid = (x: number, y: number, e: number): Pt => {
  if (e === 0) return [x + 0.5, y];
  if (e === 1) return [x + 1, y + 0.5];
  if (e === 2) return [x + 0.5, y + 1];
  return [x, y + 0.5];
};

const edgeOther = (a: number, b: number, c: number, d: number, p: number, e: number): number => {
  if (e === 0) return a === p ? b : a;
  if (e === 1) return b === p ? c : b;
  if (e === 2) return c === p ? d : c;
  return d === p ? a : d;
};

const extractContours = (owner: Int16Array, rw: number, rh: number, numProvs: number): Contours => {
  const internalSegs: number[] = [];
  const provAll: number[][] = new Array(numProvs);
  const provInt: number[][] = new Array(numProvs);
  const provCoast: number[][] = new Array(numProvs);
  for (let i = 0; i < numProvs; i++) {
    provAll[i] = [];
    provInt[i] = [];
    provCoast[i] = [];
  }
  const seen = new Int32Array(4);
  const get = (x: number, y: number): number => (x < 0 || x >= rw || y < 0 || y >= rh ? -1 : owner[y * rw + x]);

  for (let y = -1; y < rh; y++) {
    for (let x = -1; x < rw; x++) {
      const a = get(x, y);
      const b = get(x + 1, y);
      const c = get(x + 1, y + 1);
      const d = get(x, y + 1);
      if (a === b && b === c && c === d) continue;

      let sn = 0;
      if (a >= 0) seen[sn++] = a;
      if (b >= 0 && b !== a) seen[sn++] = b;
      if (c >= 0 && c !== a && c !== b) seen[sn++] = c;
      if (d >= 0 && d !== a && d !== b && d !== c) seen[sn++] = d;

      for (let s = 0; s < sn; s++) {
        const p = seen[s];
        const mask = (a === p ? 8 : 0) | (b === p ? 4 : 0) | (c === p ? 2 : 0) | (d === p ? 1 : 0);
        const lut = MS_LUT[mask];
        if (!lut) continue;
        for (let k = 0; k < lut.length; k++) {
          const e0 = lut[k][0];
          const e1 = lut[k][1];
          const m0 = edgeMid(x, y, e0);
          const m1 = edgeMid(x, y, e1);
          const o0 = edgeOther(a, b, c, d, p, e0);
          const o1 = edgeOther(a, b, c, d, p, e1);
          const isInt = o0 >= 0 || o1 >= 0;
          provAll[p].push(m0[0], m0[1], m1[0], m1[1]);
          if (isInt) {
            provInt[p].push(m0[0], m0[1], m1[0], m1[1]);
            internalSegs.push(m0[0] + 0.5, m0[1] + 0.5, m1[0] + 0.5, m1[1] + 0.5);
          } else {
            provCoast[p].push(m0[0] + 0.5, m0[1] + 0.5, m1[0] + 0.5, m1[1] + 0.5);
          }
        }
      }
    }
  }

  const provLoops: Float32Array[][] = new Array(numProvs);
  for (let i = 0; i < numProvs; i++) provLoops[i] = chainSegments(provAll[i]);
  return {
    internalSegs: new Float32Array(internalSegs),
    provLoops,
    provInt: provInt.map(a => new Float32Array(a)),
    provCoast: provCoast.map(a => new Float32Array(a))
  };
};

// ---------- Geometry + Cached Voronoi ----------
const makeGeoKey = (id: string, polys: number[][][], provs: ProvInput[]): string => {
  let ps = '0';
  if (polys && polys.length) {
    let total = 0;
    const r0 = polys[0];
    const rL = polys[polys.length - 1];
    for (let i = 0; i < polys.length; i++) total += polys[i] ? polys[i].length : 0;
    const s0 = r0 && r0[0] ? `${r0[0][0]},${r0[0][1]}` : '';
    const sL = rL && rL.length && rL[rL.length - 1] ? `${rL[rL.length - 1][0]},${rL[rL.length - 1][1]}` : '';
    ps = `${polys.length}:${total}:${s0}:${sL}`;
  }
  let ss = '';
  for (let i = 0; i < provs.length; i++) {
    const p = provs[i];
    ss += `${p.k}:${p.lon},${p.lat};`;
  }
  return `${id || ''}|${ps}|${ss}`;
};

const makeColorKey = (provs: ProvInput[]): string => {
  let s = '';
  for (let i = 0; i < provs.length; i++) s += `${provs[i].k}:${provs[i].col || ''};`;
  return s;
};

const buildGeometry = (d: CleanData): Geo => {
  const id = d.id || '';
  const provs = d.provs;
  const rawPolys = d.polys;
  const isArch = ARCH.has(id);
  const distMult = isArch ? 6.0 : 2.2;

  const llRings: LLRingStats[] = [];
  for (let i = 0; i < rawPolys.length; i++) {
    const cr = cleanRing(rawPolys[i]);
    if (cr) llRings.push(ringLLStats(cr));
  }

  const P = makeProj(id, llRings, provs);
  const hasPolys = llRings.length > 0;
  let projRings: RingBox[] = [];
  if (hasPolys) {
    for (let i = 0; i < llRings.length; i++) {
      projRings.push(ringBox(subdivideProjRing(llRings[i].ring, P)));
    }
  } else {
    const blobs = buildBlobRings(provs, P, id);
    for (let i = 0; i < blobs.length; i++) projRings.push(ringBox(blobs[i]));
  }

  // Main cluster selection
  const mainRings: RingBox[] = [];
  const farRings: RingBox[] = [];
  let mainCenterX = 0, mainCenterY = 0, mainR = 1;

  if (projRings.length) {
    let best = projRings[0];
    for (let i = 1; i < projRings.length; i++) {
      if (projRings[i].area > best.area) best = projRings[i];
    }
    mainCenterX = best.cx;
    mainCenterY = best.cy;
    mainR = Math.max(best.rad, isArch ? 10 : 1e-4);
    const maxDist = mainR * distMult;
    if (!hasPolys) {
      for (let i = 0; i < projRings.length; i++) mainRings.push(projRings[i]);
    } else {
      for (let i = 0; i < projRings.length; i++) {
        const rb = projRings[i];
        const dist = Math.hypot(rb.cx - mainCenterX, rb.cy - mainCenterY);
        if (rb === best || dist <= maxDist) mainRings.push(rb);
        else farRings.push(rb);
      }
    }
  }

  // Classify seeds into main vs overseas inset
  const mainProvs: MainProv[] = [];
  const insetProvs: InsetProv[] = [];
  const maxDist = mainR * distMult;
  for (let i = 0; i < provs.length; i++) {
    const p = provs[i];
    const sp = P.proj(p.lon, p.lat);
    const item = { k: p.k, idx: i, sx: sp[0], sy: sp[1] };
    if (hasPolys && mainRings.length && Math.hypot(sp[0] - mainCenterX, sp[1] - mainCenterY) > maxDist) {
      insetProvs.push({ ...item, rings: [], bbox: null });
    } else {
      mainProvs.push(item);
    }
  }

  // Attach far rings to closest inset province
  for (let i = 0; i < farRings.length; i++) {
    const rb = farRings[i];
    let bi = -1, bd = Infinity;
    for (let j = 0; j < insetProvs.length; j++) {
      const ip = insetProvs[j];
      const dd = Math.hypot(rb.cx - ip.sx, rb.cy - ip.sy);
      if (dd < bd) { bd = dd; bi = j; }
    }
    if (bi >= 0) insetProvs[bi].rings.push(rb);
  }
  for (let i = 0; i < insetProvs.length; i++) {
    const ip = insetProvs[i];
    if (ip.rings.length) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let j = 0; j < ip.rings.length; j++) {
        const rb = ip.rings[j];
        if (rb.minX < minX) minX = rb.minX;
        if (rb.minY < minY) minY = rb.minY;
        if (rb.maxX > maxX) maxX = rb.maxX;
        if (rb.maxY > maxY) maxY = rb.maxY;
      }
      ip.bbox = { minX, minY, maxX, maxY, w: Math.max(maxX - minX, 1e-4), h: Math.max(maxY - minY, 1e-4) };
    }
  }

  // Main frame bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const frameSrc = mainRings.length ? mainRings : null;
  if (frameSrc) {
    for (let i = 0; i < frameSrc.length; i++) {
      const rb = frameSrc[i];
      if (rb.minX < minX) minX = rb.minX;
      if (rb.minY < minY) minY = rb.minY;
      if (rb.maxX > maxX) maxX = rb.maxX;
      if (rb.maxY > maxY) maxY = rb.maxY;
    }
  } else if (mainProvs.length) {
    for (let i = 0; i < mainProvs.length; i++) {
      const mp = mainProvs[i];
      if (mp.sx < minX) minX = mp.sx;
      if (mp.sx > maxX) maxX = mp.sx;
      if (mp.sy < minY) minY = mp.sy;
      if (mp.sy > maxY) maxY = mp.sy;
    }
    minX -= 0.5; maxX += 0.5; minY -= 0.5; maxY += 0.5;
  } else {
    minX = -1; maxX = 1; minY = -1; maxY = 1;
  }

  const rawW = Math.max(maxX - minX, 1e-4);
  const rawH = Math.max(maxY - minY, 1e-4);
  const padX = rawW * 0.04;
  const padY = rawH * 0.04;
  minX -= padX; maxX += padX; minY -= padY; maxY += padY;
  const fw = maxX - minX;
  const fh = maxY - minY;
  const fcx = (minX + maxX) * 0.5;
  const fcy = (minY + maxY) * 0.5;

  // Raster dimensions (~480 px wide, capped for tall countries)
  let rw = RASTER_MAX;
  let rh = Math.round(rw * (fh / fw));
  if (rh > 520) {
    rh = 520;
    rw = Math.round(rh * (fw / fh));
  }
  rw = cl(rw, 48, 520);
  rh = cl(rh, 48, 520);
  const rxScale = rw / fw;
  const ryScale = rh / fh;

  // Build raster land mask
  const mCv = document.createElement('canvas');
  mCv.width = rw;
  mCv.height = rh;
  const mCtx = mCv.getContext('2d');
  const owner = new Int16Array(rw * rh);
  owner.fill(-1);

  if (mCtx && mainRings.length) {
    mCtx.fillStyle = '#fff';
    mCtx.beginPath();
    for (let i = 0; i < mainRings.length; i++) {
      const r = mainRings[i].ring;
      mCtx.moveTo((r[0][0] - minX) * rxScale, (r[0][1] - minY) * ryScale);
      for (let j = 1; j < r.length; j++) {
        mCtx.lineTo((r[j][0] - minX) * rxScale, (r[j][1] - minY) * ryScale);
      }
      mCtx.closePath();
    }
    mCtx.fill('evenodd');
    const maskData = mCtx.getImageData(0, 0, rw, rh).data;

    const M = mainProvs.length;
    if (M === 0) {
      // No provinces: mark land as -2 so neutral fill still works if desired
      for (let i = 0; i < rw * rh; i++) {
        if (maskData[i * 4 + 3] >= 128) owner[i] = -2;
      }
    } else if (M === 1) {
      for (let i = 0; i < rw * rh; i++) {
        if (maskData[i * 4 + 3] >= 128) owner[i] = 0;
      }
    } else {
      const sxArr = new Float32Array(M);
      const syArr = new Float32Array(M);
      for (let i = 0; i < M; i++) {
        sxArr[i] = (mainProvs[i].sx - minX) * rxScale;
        syArr[i] = (mainProvs[i].sy - minY) * ryScale;
      }

      // 2-octave smooth value noise on 1/4-res grid for fast wavy Voronoi borders
      const noiseSeed = hashStr(id || 'map');
      const mapSize = Math.max(rw, rh);
      const f1 = 5.5 / mapSize;
      const f2 = 11.5 / mapSize;
      const amp = mapSize * 0.064; // ~2.5% typical displacement
      const ngw = Math.ceil(rw / 4) + 2;
      const ngh = Math.ceil(rh / 4) + 2;
      const ndx = new Float32Array(ngw * ngh);
      const ndy = new Float32Array(ngw * ngh);
      for (let gy = 0; gy < ngh; gy++) {
        const py = gy * 4;
        const row = gy * ngw;
        for (let gx = 0; gx < ngw; gx++) {
          const px = gx * 4;
          const n1x = vnoise(px * f1 + 13.7, py * f1 + 4.1, noiseSeed);
          const n2x = vnoise(px * f2 + 29.3, py * f2 + 11.9, noiseSeed + 7);
          const n1y = vnoise(px * f1 + 7.2, py * f1 + 37.8, noiseSeed + 31);
          const n2y = vnoise(px * f2 + 19.6, py * f2 + 23.4, noiseSeed + 53);
          ndx[row + gx] = (n1x * 0.72 + n2x * 0.28 - 0.5) * amp;
          ndy[row + gx] = (n1y * 0.72 + n2y * 0.28 - 0.5) * amp;
        }
      }

      for (let y = 0; y < rh; y++) {
        const fy = y * 0.25;
        const gy0 = fy | 0;
        const wy = fy - gy0;
        const r0 = gy0 * ngw;
        const r1 = r0 + ngw;
        const pyRow = y * rw;
        for (let x = 0; x < rw; x++) {
          const idx = pyRow + x;
          if (maskData[idx * 4 + 3] < 128) continue;
          const fx = x * 0.25;
          const gx0 = fx | 0;
          const wx = fx - gx0;
          const i00 = r0 + gx0;
          const i10 = i00 + 1;
          const i01 = r1 + gx0;
          const i11 = i01 + 1;
          const ox0 = ndx[i00] + (ndx[i10] - ndx[i00]) * wx;
          const ox1 = ndx[i01] + (ndx[i11] - ndx[i01]) * wx;
          const oy0 = ndy[i00] + (ndy[i10] - ndy[i00]) * wx;
          const oy1 = ndy[i01] + (ndy[i11] - ndy[i01]) * wx;
          const qx = x + 0.5 + ox0 + (ox1 - ox0) * wy;
          const qy = y + 0.5 + oy0 + (oy1 - oy0) * wy;

          let best = 0;
          let dx0 = qx - sxArr[0];
          let dy0 = qy - syArr[0];
          let bestD = dx0 * dx0 + dy0 * dy0;
          for (let k = 1; k < M; k++) {
            const dx = qx - sxArr[k];
            const dy = qy - syArr[k];
            const dd = dx * dx + dy * dy;
            if (dd < bestD) { bestD = dd; best = k; }
          }
          owner[idx] = best;
        }
      }
    }
  }

  // Per-province stats (area, centroid, bbox, occ direction)
  const M = mainProvs.length;
  const stats: ProvStat[] = new Array(M);
  const sumX = new Float64Array(M);
  const sumY = new Float64Array(M);
  const cnt = new Int32Array(M);
  const bMinX = new Int32Array(M).fill(rw);
  const bMinY = new Int32Array(M).fill(rh);
  const bMaxX = new Int32Array(M).fill(0);
  const bMaxY = new Int32Array(M).fill(0);

  if (M > 0) {
    for (let y = 0; y < rh; y++) {
      const row = y * rw;
      for (let x = 0; x < rw; x++) {
        const p = owner[row + x];
        if (p < 0) continue;
        sumX[p] += x + 0.5;
        sumY[p] += y + 0.5;
        cnt[p]++;
        if (x < bMinX[p]) bMinX[p] = x;
        if (x > bMaxX[p]) bMaxX[p] = x;
        if (y < bMinY[p]) bMinY[p] = y;
        if (y > bMaxY[p]) bMaxY[p] = y;
      }
    }
    const rcx = (fcx - minX) * rxScale;
    const rcy = (fcy - minY) * ryScale;
    for (let i = 0; i < M; i++) {
      const srx = (mainProvs[i].sx - minX) * rxScale;
      const sry = (mainProvs[i].sy - minY) * ryScale;
      let cx = srx;
      let cy = sry;
      if (cnt[i] > 0) {
        const acx = sumX[i] / cnt[i];
        const acy = sumY[i] / cnt[i];
        const ix = cl(acx | 0, 0, rw - 1);
        const iy = cl(acy | 0, 0, rh - 1);
        if (owner[iy * rw + ix] === i) {
          cx = acx;
          cy = acy;
        }
      }
      let dx = cx - rcx;
      let dy = cy - rcy;
      const dl = Math.hypot(dx, dy);
      if (dl > 1) { dx /= dl; dy /= dl; }
      else { dx = 0.7071; dy = -0.7071; }
      stats[i] = {
        k: mainProvs[i].k,
        idx: mainProvs[i].idx,
        area: cnt[i],
        cx,
        cy,
        sx: srx,
        sy: sry,
        minX: cnt[i] ? bMinX[i] : 0,
        minY: cnt[i] ? bMinY[i] : 0,
        maxX: cnt[i] ? bMaxX[i] : rw - 1,
        maxY: cnt[i] ? bMaxY[i] : rh - 1,
        occDx: dx,
        occDy: dy,
        occCacheVal: -1,
        occCacheThr: 0
      };
    }
  }

  // Extract crisp contour polylines once for internal borders, ow dashed, sel outline & hit/highlight
  const contours: Contours = M > 0 ? extractContours(owner, rw, rh, M) : {
    internalSegs: new Float32Array(0),
    provLoops: [],
    provInt: [],
    provCoast: []
  };

  // Precompute province sort order by size descending for greedy labels
  const labelOrder: number[] = [];
  for (let i = 0; i < M; i++) labelOrder.push(i);
  labelOrder.sort((a, b) => stats[b].area - stats[a].area);

  // Project neighbour points
  return {
    id,
    P,
    mainRings,
    mainProvs,
    insetProvs,
    minX,
    minY,
    fw,
    fh,
    rw,
    rh,
    rxScale,
    ryScale,
    owner,
    stats,
    labelOrder,
    contours
  };
};

// Exact area threshold for occupied hatch along (occDx, occDy)
const getOccThr = (g: Geo, pIdx: number, occ: number): number => {
  const st = g.stats[pIdx];
  if (st.occCacheVal === occ) return st.occCacheThr;
  const dx = st.occDx;
  const dy = st.occDy;
  const owner = g.owner;
  const rw = g.rw;
  const x0 = st.minX, x1 = st.maxX, y0 = st.minY, y1 = st.maxY;
  let lo = Infinity, hi = -Infinity;
  for (let y = y0; y <= y1; y++) {
    const row = y * rw;
    for (let x = x0; x <= x1; x++) {
      if (owner[row + x] !== pIdx) continue;
      const pr = (x + 0.5) * dx + (y + 0.5) * dy;
      if (pr < lo) lo = pr;
      if (pr > hi) hi = pr;
    }
  }
  if (!Number.isFinite(lo) || hi <= lo) {
    st.occCacheVal = occ;
    st.occCacheThr = lo;
    return lo;
  }
  const BINS = 128;
  const bins = new Int32Array(BINS);
  const inv = (BINS - 1) / (hi - lo);
  let total = 0;
  for (let y = y0; y <= y1; y++) {
    const row = y * rw;
    for (let x = x0; x <= x1; x++) {
      if (owner[row + x] !== pIdx) continue;
      const bi = (((x + 0.5) * dx + (y + 0.5) * dy - lo) * inv) | 0;
      bins[cl(bi, 0, BINS - 1)]++;
      total++;
    }
  }
  const need = total * occ;
  let acc = 0;
  let thr = lo;
  for (let b = BINS - 1; b >= 0; b--) {
    acc += bins[b];
    if (acc >= need) {
      thr = lo + (b / (BINS - 1)) * (hi - lo);
      break;
    }
  }
  st.occCacheVal = occ;
  st.occCacheThr = thr;
  return thr;
};

// ---------- Raster Palette Fill ----------
const ensureFillBuffers = (rw: number, rh: number): void => {
  if (!fillCurrCv || fillCurrCv.width !== rw || fillCurrCv.height !== rh) {
    fillCurrCv = document.createElement('canvas');
    fillCurrCv.width = rw;
    fillCurrCv.height = rh;
    fillCurrCtx = fillCurrCv.getContext('2d');
    fillPrevCv = document.createElement('canvas');
    fillPrevCv.width = rw;
    fillPrevCv.height = rh;
    fillPrevCtx = fillPrevCv.getContext('2d');
    fillImg = fillCurrCtx ? fillCurrCtx.createImageData(rw, rh) : null;
  }
};

const paintFill = (g: Geo, provs: ProvInput[]): void => {
  ensureFillBuffers(g.rw, g.rh);
  if (!fillCurrCtx || !fillImg) return;
  const owner = g.owner;
  const n = owner.length;
  const d = fillImg.data;
  const M = g.mainProvs.length;
  const palR = new Uint8Array(Math.max(1, M));
  const palG = new Uint8Array(Math.max(1, M));
  const palB = new Uint8Array(Math.max(1, M));
  for (let i = 0; i < M; i++) {
    const rgb = parseHex(provs[g.mainProvs[i].idx]?.col);
    palR[i] = rgb[0];
    palG[i] = rgb[1];
    palB[i] = rgb[2];
  }
  const nr = NEUTRAL_RGB[0], ng = NEUTRAL_RGB[1], nb = NEUTRAL_RGB[2];
  for (let i = 0; i < n; i++) {
    const p = owner[i];
    const o = i * 4;
    if (p >= 0) {
      d[o] = palR[p];
      d[o + 1] = palG[p];
      d[o + 2] = palB[p];
      d[o + 3] = 255;
    } else if (p === -2) {
      d[o] = nr;
      d[o + 1] = ng;
      d[o + 2] = nb;
      d[o + 3] = 255;
    } else {
      d[o + 3] = 0;
    }
  }
  fillCurrCtx.putImageData(fillImg, 0, 0);
};

const getHatchPattern = (c: CanvasRenderingContext2D): CanvasPattern | null => {
  if (hatchPat) return hatchPat;
  const pc = document.createElement('canvas');
  pc.width = 10;
  pc.height = 10;
  const px = pc.getContext('2d');
  if (!px) return null;
  px.fillStyle = 'rgba(220, 48, 40, 0.24)';
  px.fillRect(0, 0, 10, 10);
  px.strokeStyle = 'rgba(255, 82, 68, 0.88)';
  px.lineWidth = 2.2;
  px.beginPath();
  px.moveTo(-2, 12); px.lineTo(12, -2);
  px.moveTo(-2, 2); px.lineTo(2, -2);
  px.moveTo(8, 12); px.lineTo(12, 8);
  px.stroke();
  hatchPat = c.createPattern(pc, 'repeat');
  return hatchPat;
};

// ---------- Screen-space Path Cache ----------
const rebuildScreenPaths = () => {
  if (!geo || !W || !H) { scrPaths = null; return; }
  const g = geo;
  const pad = Math.min(18, Math.max(8, Math.min(W, H) * 0.04));
  const aw = Math.max(20, W - pad * 2);
  const ah = Math.max(20, H - pad * 2);
  const s = Math.min(aw / g.fw, ah / g.fh);
  const dw = g.fw * s;
  const dh = g.fh * s;
  const fx = (W - dw) * 0.5;
  const fy = (H - dh) * 0.5;
  const rScale = dw / g.rw;

  // Full-DPR country vector path
  const countryPath = new Path2D();
  for (let i = 0; i < g.mainRings.length; i++) {
    const r = g.mainRings[i].ring;
    if (!r.length) continue;
    countryPath.moveTo(fx + (r[0][0] - g.minX) * s, fy + (r[0][1] - g.minY) * s);
    for (let j = 1; j < r.length; j++) {
      countryPath.lineTo(fx + (r[j][0] - g.minX) * s, fy + (r[j][1] - g.minY) * s);
    }
    countryPath.closePath();
  }

  // Internal borders Path2D
  const internalPath = new Path2D();
  const isegs = g.contours.internalSegs;
  for (let i = 0; i < isegs.length; i += 4) {
    internalPath.moveTo(fx + isegs[i] * rScale, fy + isegs[i + 1] * rScale);
    internalPath.lineTo(fx + isegs[i + 2] * rScale, fy + isegs[i + 3] * rScale);
  }

  // Per-province fill/highlight Path2D + internal & coast border paths
  const M = g.mainProvs.length;
  const provPaths: Path2D[] = new Array(M);
  const provIntPaths: Path2D[] = new Array(M);
  const provCoastPaths: Path2D[] = new Array(M);
  for (let i = 0; i < M; i++) {
    const pp = new Path2D();
    const loops = g.contours.provLoops[i];
    for (let j = 0; j < loops.length; j++) {
      const lp = loops[j];
      if (lp.length < 4) continue;
      pp.moveTo(fx + lp[0] * rScale, fy + lp[1] * rScale);
      for (let k = 2; k < lp.length; k += 2) {
        pp.lineTo(fx + lp[k] * rScale, fy + lp[k + 1] * rScale);
      }
      pp.closePath();
    }
    provPaths[i] = pp;

    const ip = new Path2D();
    const pi = g.contours.provInt[i];
    for (let j = 0; j < pi.length; j += 4) {
      ip.moveTo(fx + pi[j] * rScale, fy + pi[j + 1] * rScale);
      ip.lineTo(fx + pi[j + 2] * rScale, fy + pi[j + 3] * rScale);
    }
    provIntPaths[i] = ip;

    const cp = new Path2D();
    const pc = g.contours.provCoast[i];
    for (let j = 0; j < pc.length; j += 4) {
      cp.moveTo(fx + pc[j] * rScale, fy + pc[j + 1] * rScale);
      cp.lineTo(fx + pc[j + 2] * rScale, fy + pc[j + 3] * rScale);
    }
    provCoastPaths[i] = cp;
  }

  // Inset boxes (bottom left, ~92x70 px)
  const insets: InsetScreen[] = [];
  const K = g.insetProvs.length;
  if (K > 0) {
    const availW = Math.max(60, W - INSET_PAD * 2);
    let bw = INSET_W;
    let bh = INSET_H;
    const perRowMax = Math.max(1, Math.floor((availW + INSET_GAP) / (bw + INSET_GAP)));
    const cols = Math.min(K, perRowMax);
    if (cols === 1 && bw > availW) {
      bw = availW;
      bh = Math.round(bw * (INSET_H / INSET_W));
    }
    const rowH = bh + INSET_CAP + 4;
    for (let i = 0; i < K; i++) {
      const ip = g.insetProvs[i];
      const col = i % perRowMax;
      const row = Math.floor(i / perRowMax);
      const x = INSET_PAD + col * (bw + INSET_GAP);
      const y = H - INSET_PAD - INSET_CAP - bh - row * rowH;
      if (y < 4) continue;
      const path = new Path2D();
      const ibPad = 8;
      if (ip.bbox) {
        const sc = Math.min((bw - ibPad * 2) / ip.bbox.w, (bh - ibPad * 2) / ip.bbox.h);
        const ix0 = x + (bw - ip.bbox.w * sc) * 0.5;
        const iy0 = y + (bh - ip.bbox.h * sc) * 0.5;
        for (let rIdx = 0; rIdx < ip.rings.length; rIdx++) {
          const r = ip.rings[rIdx].ring;
          if (!r.length) continue;
          path.moveTo(ix0 + (r[0][0] - ip.bbox.minX) * sc, iy0 + (r[0][1] - ip.bbox.minY) * sc);
          for (let j = 1; j < r.length; j++) {
            path.lineTo(ix0 + (r[j][0] - ip.bbox.minX) * sc, iy0 + (r[j][1] - ip.bbox.minY) * sc);
          }
          path.closePath();
        }
      } else {
        const rx = Math.min(bw, bh) * 0.28;
        const cx = x + bw * 0.5;
        const cy = y + bh * 0.5;
        const sd = hashStr(ip.k);
        const p1 = (sd % 628) / 100;
        for (let j = 0; j < 20; j++) {
          const a = (j / 20) * TAU;
          const rad = rx * (1 + 0.14 * Math.sin(a * 3 + p1));
          const px = cx + Math.cos(a) * rad;
          const py = cy + Math.sin(a) * rad;
          j ? path.lineTo(px, py) : path.moveTo(px, py);
        }
        path.closePath();
      }
      insets.push({
        k: ip.k,
        idx: ip.idx,
        x,
        y,
        w: bw,
        h: bh,
        capY: y + bh + 11,
        path
      });
    }
  }

  scrPaths = {
    fx,
    fy,
    dw,
    dh,
    scale: s,
    rScale,
    countryPath,
    internalPath,
    provPaths,
    provIntPaths,
    provCoastPaths,
    insets
  };
};

// ---------- Drawing ----------
const measure = (c: CanvasRenderingContext2D, font: string, text: string): number => {
  const k = font + '|' + text;
  let w: number | undefined = textW[k];
  if (w === undefined) {
    c.font = font;
    w = c.measureText(text).width;
    textW[k] = w;
  }
  return w;
};

const fitText = (c: CanvasRenderingContext2D, font: string, text: string, maxW: number): string => {
  if (measure(c, font, text) <= maxW) return text;
  let t = text;
  while (t.length > 1 && measure(c, font, t + '…') > maxW) t = t.slice(0, -1);
  return t + '…';
};

const roundRectPath = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
};

const drawOccOverlay = (c: CanvasRenderingContext2D, g: Geo, sp: ScreenPaths, pIdx: number, occ: number, pat: CanvasPattern | null): void => {
  if (!pat) return;
  if (occ >= 0.995) {
    c.fillStyle = pat;
    c.fill(sp.provPaths[pIdx], 'evenodd');
    return;
  }
  const st = g.stats[pIdx];
  const thr = getOccThr(g, pIdx, occ);
  const dx = st.occDx;
  const dy = st.occDy;
  const tx = -dy;
  const ty = dx;
  const ox = sp.fx + dx * thr * sp.rScale;
  const oy = sp.fy + dy * thr * sp.rScale;
  const span = Math.hypot(W, H) + 120;

  c.save();
  c.clip(sp.provPaths[pIdx], 'evenodd');
  c.beginPath();
  c.moveTo(ox - tx * span, oy - ty * span);
  c.lineTo(ox + tx * span, oy + ty * span);
  c.lineTo(ox + tx * span + dx * span, oy + ty * span + dy * span);
  c.lineTo(ox - tx * span + dx * span, oy - ty * span + dy * span);
  c.closePath();
  c.fillStyle = pat;
  c.fill();
  c.strokeStyle = 'rgba(255, 92, 74, 0.9)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(ox - tx * span, oy - ty * span);
  c.lineTo(ox + tx * span, oy + ty * span);
  c.stroke();
  c.restore();
};

const draw = () => {
  raf = 0;
  if (!box || !box.isConnected || !cv || !ctx || !W || !H) return;
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  if (!curData || !geo || !scrPaths) return;

  if (fading) {
    const u = cl((performance.now() - fadeStart) / FADE_MS, 0, 1);
    fadeT = u * u * (3 - 2 * u);
    if (u >= 1) { fading = false; fadeT = 1; }
  }

  const g = geo;
  const sp = scrPaths;
  const provs = curData.provs;
  const pat = getHatchPattern(c);

  // Subtle dark outer silhouette so bright coast pops cleanly on dark UI
  if (g.mainRings.length) {
    c.save();
    c.lineJoin = 'round';
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(5, 13, 24, 0.55)';
    c.stroke(sp.countryPath);
    c.restore();
  }

  // Main country clipped to crisp full-DPR vector path
  let selMainIdx = -1;
  if (g.mainRings.length && fillCurrCv) {
    c.save();
    c.clip(sp.countryPath, 'evenodd');
    c.imageSmoothingEnabled = true;
    if (fading && fillPrevCv) {
      c.globalAlpha = 1;
      c.drawImage(fillPrevCv, sp.fx, sp.fy, sp.dw, sp.dh);
      c.globalAlpha = fadeT;
      c.drawImage(fillCurrCv, sp.fx, sp.fy, sp.dw, sp.dh);
      c.globalAlpha = 1;
    } else {
      c.drawImage(fillCurrCv, sp.fx, sp.fy, sp.dw, sp.dh);
    }

    // Hover / selection brighter fill + occupied hatch
    const M = g.mainProvs.length;
    for (let i = 0; i < M; i++) {
      const p = provs[g.mainProvs[i].idx];
      if (!p) continue;
      const isSel = !!p.sel;
      const isHov = hov !== null && p.k === hov;
      if (isSel) selMainIdx = i;
      if (isSel || isHov) {
        c.fillStyle = isSel && isHov
          ? 'rgba(255,255,255,0.22)'
          : isSel
            ? 'rgba(255,255,255,0.17)'
            : 'rgba(255,255,255,0.12)';
        c.fill(sp.provPaths[i], 'evenodd');
      }
      const occ = cl(+p.occ! || 0, 0, 1);
      if (occ > 0.005) drawOccOverlay(c, g, sp, i, occ, pat);
    }

    // Thin dark borders between provinces
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(10, 22, 36, 0.72)';
    c.lineWidth = 1.2;
    c.stroke(sp.internalPath);

    // Other-ruler (ow) dashed internal borders
    for (let i = 0; i < M; i++) {
      const p = provs[g.mainProvs[i].idx];
      if (!p || !p.ow) continue;
      c.setLineDash([5, 4]);
      c.lineWidth = 2.6;
      c.strokeStyle = 'rgba(11, 26, 43, 0.85)';
      c.stroke(sp.provIntPaths[i]);
      c.lineWidth = 1.5;
      c.strokeStyle = '#f2f7fd';
      c.stroke(sp.provIntPaths[i]);
    }
    c.setLineDash([]);
    c.restore();

    // Brighter 2px vector coast/state border at full DPR
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = COAST_COL;
    c.lineWidth = 2;
    c.stroke(sp.countryPath);

    // Coast dash accent for ow === 1 provinces
    for (let i = 0; i < g.mainProvs.length; i++) {
      const p = provs[g.mainProvs[i].idx];
      if (!p || !p.ow) continue;
      c.setLineDash([5, 4]);
      c.lineWidth = 2;
      c.strokeStyle = '#0b1a2b';
      c.stroke(sp.provCoastPaths[i]);
      c.lineWidth = 1.4;
      c.strokeStyle = '#ffffff';
      c.stroke(sp.provCoastPaths[i]);
    }
    c.setLineDash([]);

    // Selected province 3px yellow #ffd23f outline (crisp along vector coast)
    if (selMainIdx >= 0) {
      c.save();
      c.clip(sp.countryPath, 'evenodd');
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = SEL_COL;
      c.lineWidth = 6;
      c.stroke(sp.provCoastPaths[selMainIdx]);
      c.restore();

      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = SEL_COL;
      c.lineWidth = 3;
      c.stroke(sp.provIntPaths[selMainIdx]);
    }
  }

  // Reserve boxes for greedy overlap avoidance (start with insets)
  const placed: Box4[] = [];

  // Inset boxes for far overseas provinces
  for (let i = 0; i < sp.insets.length; i++) {
    const ins = sp.insets[i];
    const p = provs[ins.idx];
    if (!p) continue;
    const isSel = !!p.sel;
    const isHov = hov !== null && p.k === hov;

    roundRectPath(c, ins.x, ins.y, ins.w, ins.h, 6);
    c.fillStyle = isHov ? 'rgba(18, 34, 54, 0.86)' : 'rgba(9, 20, 34, 0.78)';
    c.fill();
    c.lineWidth = isSel ? 2.5 : isHov ? 1.6 : 1;
    c.strokeStyle = isSel ? SEL_COL : isHov ? 'rgba(220, 238, 255, 0.75)' : 'rgba(170, 198, 224, 0.36)';
    c.stroke();

    // Inset fill colour (crossfaded when recolouring)
    const targetRgb = currColors.get(p.k) || parseHex(p.col);
    const oldRgb = prevColors.get(p.k) || targetRgb;
    let rgb = fading ? lerpRgb(oldRgb, targetRgb, fadeT) : targetRgb;
    if (isSel || isHov) rgb = lerpRgb(rgb, [255, 255, 255], isSel && isHov ? 0.22 : isSel ? 0.17 : 0.12);

    c.save();
    c.fillStyle = rgbCss(rgb);
    c.fill(ins.path, 'evenodd');
    const occ = cl(+p.occ! || 0, 0, 1);
    if (occ > 0.005 && pat) {
      c.save();
      c.clip(ins.path, 'evenodd');
      c.fillStyle = pat;
      c.fillRect(ins.x, ins.y, ins.w * occ, ins.h);
      c.restore();
    }
    if (p.ow) c.setLineDash([4, 3]);
    c.lineJoin = 'round';
    c.lineWidth = isSel ? 2.5 : 1.6;
    c.strokeStyle = isSel ? SEL_COL : COAST_COL;
    c.stroke(ins.path);
    c.setLineDash([]);
    c.restore();

    // Caption under inset box
    c.font = FONT_INSET;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const label = fitText(c, FONT_INSET, p.n || '', ins.w + 4);
    c.strokeStyle = OUTLINE_COL;
    c.lineWidth = 3;
    c.strokeText(label, ins.x + ins.w * 0.5, ins.capY);
    c.fillStyle = '#ffffff';
    c.fillText(label, ins.x + ins.w * 0.5, ins.capY);

    placed.push([ins.x - 4, ins.y - 4, ins.x + ins.w + 4, ins.capY + 10]);
  }

  // Province names + values (greedy by province size, never outside canvas)
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const padE = 6;
  for (let o = 0; o < g.labelOrder.length; o++) {
    const i = g.labelOrder[o];
    const st = g.stats[i];
    const p = provs[st.idx];
    if (!p || !p.n) continue;
    const lx = sp.fx + st.cx * sp.rScale;
    const ly = sp.fy + st.cy * sp.rScale;
    const nameW = measure(c, FONT_NAME, p.n);
    const hasVal = p.v !== undefined && p.v !== null && String(p.v) !== '';
    const valStr = hasVal ? String(p.v) : '';
    const valW = hasVal ? measure(c, FONT_VAL, valStr) : 0;
    const bw = Math.max(nameW, valW) + 8;
    const bh = hasVal ? 31 : 18;
    const x0 = lx - bw * 0.5;
    const x1 = lx + bw * 0.5;
    const y0 = ly - bh * 0.5;
    const y1 = ly + bh * 0.5;
    if (x0 < padE || x1 > W - padE || y0 < padE || y1 > H - padE) continue;
    let hit = false;
    for (let j = 0; j < placed.length; j++) {
      const q = placed[j];
      if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) { hit = true; break; }
    }
    if (hit) continue;
    placed.push([x0, y0, x1, y1]);

    c.strokeStyle = OUTLINE_COL;
    c.lineWidth = 3.6;
    c.font = FONT_NAME;
    const ny = hasVal ? ly - 7 : ly;
    c.strokeText(p.n, lx, ny);
    c.fillStyle = '#ffffff';
    c.fillText(p.n, lx, ny);

    if (hasVal) {
      c.font = FONT_VAL;
      c.lineWidth = 3.2;
      c.strokeText(valStr, lx, ly + 8);
      c.fillStyle = '#e8f1fa';
      c.fillText(valStr, lx, ly + 8);
    }
  }

  // Faint neighbour country names around the country
  const near = curData.near;
  if (near && near.length) {
    c.font = FONT_NEAR;
    c.lineWidth = 2.4;
    for (let i = 0; i < near.length; i++) {
      const nb = near[i];
      if (!nb || !nb.n || !Number.isFinite(+nb.lon) || !Number.isFinite(+nb.lat)) continue;
      const np = g.P.proj(+nb.lon, +nb.lat);
      const nx = sp.fx + (np[0] - g.minX) * sp.scale;
      const ny = sp.fy + (np[1] - g.minY) * sp.scale;
      const nw = measure(c, FONT_NEAR, nb.n) + 6;
      const x0 = nx - nw * 0.5;
      const x1 = nx + nw * 0.5;
      const y0 = ny - 8;
      const y1 = ny + 8;
      if (x0 < padE || x1 > W - padE || y0 < padE || y1 > H - padE) continue;
      let hit = false;
      for (let j = 0; j < placed.length; j++) {
        const q = placed[j];
        if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) { hit = true; break; }
      }
      if (hit) continue;
      placed.push([x0, y0, x1, y1]);
      c.strokeStyle = 'rgba(11, 26, 43, 0.42)';
      c.strokeText(nb.n, nx, ny);
      c.fillStyle = 'rgba(218, 234, 248, 0.36)';
      c.fillText(nb.n, nx, ny);
    }
  }

  if (fading) need();
};

const need = () => {
  if (!raf && box && box.isConnected) raf = requestAnimationFrame(draw);
};

// ---------- Hit-testing & Tooltip ----------
const hitAt = (x: number, y: number, touch: boolean): string | null => {
  if (!geo || !scrPaths) return null;
  const sp = scrPaths;
  for (let i = sp.insets.length - 1; i >= 0; i--) {
    const ins = sp.insets[i];
    if (x >= ins.x && x <= ins.x + ins.w && y >= ins.y && y <= ins.y + ins.h + INSET_CAP) {
      return ins.k;
    }
  }
  const rx = Math.floor((x - sp.fx) / sp.rScale);
  const ry = Math.floor((y - sp.fy) / sp.rScale);
  const rw = geo.rw;
  const rh = geo.rh;
  if (rx >= 0 && rx < rw && ry >= 0 && ry < rh) {
    const p = geo.owner[ry * rw + rx];
    if (p >= 0 && geo.mainProvs[p]) return geo.mainProvs[p].k;
  }
  if (touch) {
    const rad = Math.max(2, Math.ceil(10 / Math.max(0.25, sp.rScale)));
    let best: string | null = null, bd = rad * rad + 1;
    const x0 = Math.max(0, rx - rad);
    const x1 = Math.min(rw - 1, rx + rad);
    const y0 = Math.max(0, ry - rad);
    const y1 = Math.min(rh - 1, ry + rad);
    for (let yy = y0; yy <= y1; yy++) {
      const row = yy * rw;
      const dy = yy - ry;
      for (let xx = x0; xx <= x1; xx++) {
        const p = geo.owner[row + xx];
        if (p < 0) continue;
        const dx = xx - rx;
        const dd = dx * dx + dy * dy;
        if (dd < bd && geo.mainProvs[p]) { bd = dd; best = geo.mainProvs[p].k; }
      }
    }
    return best;
  }
  return null;
};

const hideTip = () => {
  tipKey = null;
  if (tipEl) {
    tipEl.classList.remove('on');
    tipEl.hidden = true;
  }
};

const showTip = (key: string, lx: number, ly: number): void => {
  if (!tipEl || !key) { hideTip(); return; }
  const html = tipCb(key);
  if (!html) { hideTip(); return; }
  if (tipKey !== key) {
    tipEl.innerHTML = html;
    tipKey = key;
  }
  tipEl.hidden = false;
  tipEl.classList.add('on');
  const tw = tipEl.offsetWidth || 120;
  const th = tipEl.offsetHeight || 36;
  const left = cl(lx + 14, 8, Math.max(8, W - tw - 8));
  let top = ly - th - 12;
  if (top < 8) top = cl(ly + 16, 8, Math.max(8, H - th - 8));
  tipEl.style.left = left + 'px';
  tipEl.style.top = top + 'px';
};

// ---------- Resize & Events ----------
const size = (force?: boolean): void => {
  if (!box || !cv) return;
  const w = box.clientWidth;
  const h = box.clientHeight;
  if (!w || !h) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  if (!force && w === W && h === H && d === dpr) return;
  W = w;
  H = h;
  dpr = d;
  cv.width = Math.round(w * d);
  cv.height = Math.round(h * d);
  rebuildScreenPaths();
  need();
};

const onPointerMove = (e: PointerEvent): void => {
  if (!cv || e.pointerType !== 'mouse') return;
  const r = cv.getBoundingClientRect();
  const lx = e.clientX - r.left;
  const ly = e.clientY - r.top;
  const key = hitAt(lx, ly, false);
  cv.style.cursor = key ? 'pointer' : 'default';
  if (key !== hov) {
    hov = key;
    need();
  }
  if (key) showTip(key, lx, ly);
  else hideTip();
};

const onPointerDown = (e: PointerEvent): void => {
  if (!cv) return;
  if (e.pointerType === 'touch') return;
  const r = cv.getBoundingClientRect();
  const key = hitAt(e.clientX - r.left, e.clientY - r.top, false);
  if (key) pickCb(key);
};

let touchStart: Pt | null = null;
const onPointerUp = (e: PointerEvent): void => {
  if (!cv || e.pointerType !== 'touch') return;
  const r = cv.getBoundingClientRect();
  const lx = e.clientX - r.left;
  const ly = e.clientY - r.top;
  if (touchStart && Math.hypot(e.clientX - touchStart[0], e.clientY - touchStart[1]) > 14) {
    touchStart = null;
    return;
  }
  touchStart = null;
  const key = hitAt(lx, ly, true);
  if (key) {
    hov = key;
    showTip(key, lx, ly);
    pickCb(key);
    need();
  } else {
    hov = null;
    hideTip();
    need();
  }
};

const onTouchTrack = (e: PointerEvent): void => {
  if (e.pointerType === 'touch') touchStart = [e.clientX, e.clientY];
};

const onPointerLeave = () => {
  hideTip();
  if (hov !== null) {
    hov = null;
    need();
  }
};

const onPointerCancel = () => {
  touchStart = null;
};

const bindEvents = () => {
  if (bound || !cv) return;
  bound = true;
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointerdown', onTouchTrack);
  cv.addEventListener('pointerup', onPointerUp);
  cv.addEventListener('pointercancel', onPointerCancel);
  cv.addEventListener('pointerleave', onPointerLeave);
};

const unbindEvents = () => {
  if (!bound || !cv) return;
  bound = false;
  cv.removeEventListener('pointermove', onPointerMove);
  cv.removeEventListener('pointerdown', onPointerDown);
  cv.removeEventListener('pointerdown', onTouchTrack);
  cv.removeEventListener('pointerup', onPointerUp);
  cv.removeEventListener('pointercancel', onPointerCancel);
  cv.removeEventListener('pointerleave', onPointerLeave);
};

// ---------- Data application ----------
const applyData = (next: MapData): void => {
  const clean: CleanData = {
    id: next.id ?? '',
    polys: Array.isArray(next.polys) ? next.polys : [],
    provs: Array.isArray(next.provs) ? next.provs.filter(p => p && p.k !== undefined && Number.isFinite(+p.lon) && Number.isFinite(+p.lat)) : [],
    near: Array.isArray(next.near) ? next.near : [],
    label: typeof next.label === 'string' && next.label ? next.label : 'Harta provinciilor'
  };
  curData = clean;
  if (cv) cv.setAttribute('aria-label', clean.label);

  const nextGeoKey = makeGeoKey(clean.id, clean.polys, clean.provs);
  const nextColKey = makeColorKey(clean.provs);
  const newColors = new Map<string, RGB>();
  for (let i = 0; i < clean.provs.length; i++) {
    const p = clean.provs[i];
    newColors.set(p.k, parseHex(p.col));
  }

  if (nextGeoKey !== geoKey || !geo) {
    // Geometry or seeds changed: rebuild Voronoi (no crossfade from another map)
    fading = false;
    fadeT = 1;
    geo = buildGeometry(clean);
    geoKey = nextGeoKey;
    colorKey = nextColKey;
    prevColors = newColors;
    currColors = newColors;
    paintFill(geo, clean.provs);
    if (fillPrevCtx && fillCurrCv) {
      fillPrevCtx.clearRect(0, 0, geo.rw, geo.rh);
      fillPrevCtx.drawImage(fillCurrCv, 0, 0);
    }
    rebuildScreenPaths();
    need();
    return;
  }

  if (nextColKey !== colorKey) {
    // Colours only changed: do NOT recompute Voronoi; crossfade 180 ms
    const canFade = !RM() && !!box && box.isConnected && !!fillPrevCtx && !!fillCurrCv;
    if (canFade) {
      prevColors = currColors;
      currColors = newColors;
      fillPrevCtx!.clearRect(0, 0, geo.rw, geo.rh);
      fillPrevCtx!.drawImage(fillCurrCv!, 0, 0);
      paintFill(geo, clean.provs);
      fading = true;
      fadeStart = performance.now();
      fadeT = 0;
    } else {
      prevColors = newColors;
      currColors = newColors;
      paintFill(geo, clean.provs);
      fading = false;
      fadeT = 1;
    }
    colorKey = nextColKey;
  }
  need();
};

// ---------- Public API ----------
export const mount = (el: HTMLElement | null, opts: MountOpts = {}): void => {
  pickCb = typeof opts.pick === 'function' ? opts.pick : (() => {});
  tipCb = typeof opts.tip === 'function' ? opts.tip : (() => '');
  if (!el) return;

  const sameEl = box === el && cv && cv.parentNode === el && tipEl && tipEl.parentNode === el && bound && !!ro;
  if (sameEl) {
    if (!ctx) ctx = cv!.getContext('2d');
    if (pendingData) {
      const pd = pendingData;
      pendingData = null;
      applyData(pd);
    }
    return;
  }

  if (!cv) {
    cv = document.createElement('canvas');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', curData?.label || pendingData?.label || 'Harta provinciilor');
    cv.style.width = '100%';
    cv.style.height = '100%';
    cv.style.display = 'block';
    cv.style.touchAction = 'pan-y';
    cv.style.cursor = 'default';
  }
  ctx = cv.getContext('2d');

  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.className = 'tip';
    tipEl.hidden = true;
    tipEl.style.position = 'absolute';
    tipEl.style.pointerEvents = 'none';
    tipEl.style.zIndex = '5';
  }

  if (ro && box !== el) {
    ro.disconnect();
    ro = null;
  }

  box = el;
  if (typeof getComputedStyle === 'function' && getComputedStyle(box).position === 'static') {
    box.style.position = 'relative';
  }
  if (cv.parentNode !== box) box.appendChild(cv);
  if (tipEl.parentNode !== box) box.appendChild(tipEl);

  bindEvents();
  if (!ro && typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => size());
    ro.observe(box);
  }

  const gen = ++mountGen;
  document.fonts?.ready?.then(() => {
    if (gen !== mountGen) return;
    for (const k in textW) delete textW[k];
    need();
  });

  if (pendingData) {
    const pd = pendingData;
    pendingData = null;
    applyData(pd);
  } else if (curData && !geo) {
    applyData(curData);
  }
  size(true);
  need();
};

export const set = (next: MapData): void => {
  if (!next || typeof next !== 'object') return;
  if (!box || !cv || !ctx) {
    pendingData = next;
    return;
  }
  applyData(next);
};

export const stop = () => {
  mountGen++;
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  fading = false;
  fadeT = 1;
  if (ro) { ro.disconnect(); ro = null; }
  unbindEvents();
  hov = null;
  touchStart = null;
  hideTip();
};
