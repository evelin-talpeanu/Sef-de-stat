// MODUL ener.js
import R from './rute.json';

type PipeKind = 'g' | 'o' | 'p';
type Vec3 = [number, number, number];
type VecFn = (lon: number, lat: number) => Vec3;
type ScrFn = (v: Vec3) => Vec3;
type AddLineFn = (c: CanvasRenderingContext2D, pts: Float32Array) => void;
type BlkFn = (a: string, b: string, t: PipeKind) => boolean;

type RawPipe = [string, PipeKind, number, string[], [number, number][], number];
type RawStrait = [string, number, number, number];
type RawPlant = [string, string, number, number, number, number];
type RawLng = [string, string, number, number, number, string];
type RawSite = [string, string, number, number, number];

interface PipeItem {
  key: string;
  t: PipeKind;
  cap: number;
  iso: string[];
  st: number;
  v: Float32Array;
  w: number;
  big: boolean;
  h1: string;
  h0: string;
  h2: string;
  hb: string;
}

interface StraitItem {
  key: string;
  name: string;
  v: Vec3;
  h: string;
}

interface MarkItem {
  key: string;
  k: 'c' | 'l' | 'r' | 'h';
  name: string;
  v: Vec3;
  cap: number;
  prio: number;
  dir?: string;
  col: string;
  r: number;
  h: string;
}

interface EnerData {
  P: PipeItem[];
  S: StraitItem[];
  C: MarkItem[];
  L: MarkItem[];
  RF: MarkItem[];
  H: MarkItem[];
}

interface OwnPipe {
  a: Vec3;
  b: Vec3;
  t: string;
  l: number;
  n?: string;
}

interface OwnCacheEntry {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  v: Float32Array;
}

interface PlacedMark {
  x: number;
  y: number;
  key: string;
  h: string;
}

interface VisPipe {
  key: string;
  h: string;
  p: number[];
  n: number;
}

interface Insets {
  l: number;
  r: number;
  t: number;
  b: number;
}

interface EnerSet {
  con?: number | boolean;
  cen?: number | boolean;
  por?: number | boolean;
}

interface DrawOpts {
  k: number;
  vec: VecFn;
  scr: ScrFn;
  addLine: AddLineFn;
  W: number;
  H: number;
  ins?: Insets | null;
  sat?: boolean;
  set?: EnerSet | null;
  blk?: BlkFn | null;
  own?: OwnPipe[] | null;
  hov?: string | null;
}

interface HitResult {
  key: string;
  h: string;
}

const RAD = Math.PI / 180;
const STEP = 2 * RAD;
const TAU = Math.PI * 2;
const FONT = '700 13px Figtree, sans-serif';
const OC = '#06101d';
const OL = '#06101dcc';

const PC: Record<string, string> = { g: '#6fd3ff', o: '#ffb45e', p: '#c9a2ff' };
const PT: Record<string, string> = { g: 'Gaze', o: 'Țiței', p: 'Carburanți' };
const PU: Record<string, string> = { g: 'mld. m³ pe an', o: 'mii de barili pe zi', p: 'mii de barili pe zi' };
const PM: Record<string, number> = { g: 55, o: 5000, p: 2500 };

const CC = ['', '#8f8a86', '#e08a3c', '#a8683f', '#c58bd8', '#5cb0e6', '#5cc7b6', '#ffd23f', '#8fb352'];
const CN = [
  '',
  'Centrală pe cărbune',
  'Centrală pe gaze',
  'Centrală pe păcură',
  'Centrală nucleară',
  'Hidrocentrală',
  'Parc eolian',
  'Parc solar',
  'Altă centrală'
];

// Legenda pentru cele trei grupuri ale stratului energetic
export const LGE = {
  con: [['#6fd3ff', 'gaze'], ['#ffb45e', 'țiței'], ['#c9a2ff', 'carburanți']],
  cen: [
    ['#8f8a86', 'cărbune'],
    ['#e08a3c', 'gaze'],
    ['#a8683f', 'păcură'],
    ['#c58bd8', 'nuclear'],
    ['#5cb0e6', 'apă'],
    ['#5cc7b6', 'vânt'],
    ['#ffd23f', 'soare'],
    ['#8fb352', 'altele']
  ],
  por: [['#dfe9f2', 'port'], ['#6fd3ff', 'gaze lichefiate'], ['#ffb45e', 'rafinărie']]
};

const esc = (s: string) => String(s).replace(/[&<>"']/g, ch =>
  ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
);

const fmt = (n: number) => {
  const [a, b] = String(n).split('.');
  const ai = a.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return b ? ai + ',' + b : ai;
};

// Reșantionare pe cercul mare (~2 grade per pas)
const gcSeg = (out: number[], ax: number, ay: number, az: number, bx: number, by: number, bz: number, skip0: boolean) => {
  const dot = Math.max(-1, Math.min(1, ax * bx + ay * by + az * bz));
  const ang = Math.acos(dot);
  const n = Math.max(1, Math.ceil(ang / STEP));
  const sa = Math.sin(ang);
  for (let i = skip0 ? 1 : 0; i <= n; i++) {
    const t = i / n;
    if (sa < 1e-6) {
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      const len = Math.hypot(x, y, z) || 1;
      out.push(x / len, y / len, z / len);
    } else {
      const w0 = Math.sin((1 - t) * ang) / sa;
      const w1 = Math.sin(t * ang) / sa;
      out.push(w0 * ax + w1 * bx, w0 * ay + w1 * by, w0 * az + w1 * bz);
    }
  }
};

const buildLine = (pts: [number, number][], vec: VecFn) => {
  const out: number[] = [];
  let prev = vec(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const cur = vec(pts[i][0], pts[i][1]);
    gcSeg(out, prev[0], prev[1], prev[2], cur[0], cur[1], cur[2], i > 1);
    prev = cur;
  }
  return new Float32Array(out);
};

// Cache leneș pentru vectori și polilinii proiectate
let D: EnerData | null = null;
const ownCache = new WeakMap<OwnPipe, OwnCacheEntry>();
const placed: PlacedMark[] = [];
let placedN = 0;
const visP: VisPipe[] = [];
let visPN = 0;
const lbls: number[] = [];
const pool: MarkItem[] = [];
const tmp: Vec3 = [0, 0, 0];
const DASH_W: number[] = [];
const DASH_S = [6, 5];
const DASH_P = [2, 5];

const getOwnPts = (o: OwnPipe) => {
  const a = o.a, b = o.b;
  let e = ownCache.get(o);
  if (e && e.ax === a[0] && e.ay === a[1] && e.az === a[2] && e.bx === b[0] && e.by === b[1] && e.bz === b[2]) return e.v;
  const out: number[] = [];
  gcSeg(out, a[0], a[1], a[2], b[0], b[1], b[2], false);
  e = { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], v: new Float32Array(out) };
  ownCache.set(o, e);
  return e.v;
};

const byCap = (a: MarkItem, b: MarkItem) => b.cap - a.cap;
const byPrio = (a: MarkItem, b: MarkItem) => b.prio - a.prio;

const init = (vec: VecFn) => {
  const P: PipeItem[] = (R.p as unknown as RawPipe[]).map((x, i) => {
    const [name, t, cap, iso, pts, st] = x;
    const base = `<b>${esc(name)}</b><br>${PT[t]}, ${fmt(cap)} ${PU[t]}`;
    const q = Math.min(1, Math.sqrt(cap / PM[t]));
    return {
      key: 'p' + i, t, cap, iso, st,
      v: buildLine(pts, vec),
      w: 1.4 + 2.6 * q,
      big: t === 'g' ? cap >= 25 : cap >= 500,
      h1: base,
      h0: base + '. Oprită',
      h2: base + '. În proiect',
      hb: base + '. Întreruptă acum'
    };
  });
  const S: StraitItem[] = (R.s as unknown as RawStrait[]).map((x, i) => ({
    key: 's' + i, name: x[0], v: vec(x[1], x[2]),
    h: `<b>${esc(x[0])}</b><br>Trec ${fmt(x[3])} mil. barili pe zi`
  }));
  const C: MarkItem[] = (R.c as unknown as RawPlant[]).map((x, i): MarkItem => {
    const [name, , lon, lat, src, mw] = x;
    const q = Math.min(1, Math.sqrt(mw / 22500));
    return {
      key: 'c' + i, k: 'c', name, v: vec(lon, lat), cap: mw, prio: q,
      col: CC[src] || CC[8],
      r: Math.max(3, Math.min(8, 2.7 + Math.sqrt(mw) * 0.036)),
      h: `<b>${esc(name)}</b><br>${CN[src] || CN[8]}, ${fmt(mw)} MW`
    };
  }).sort(byCap);
  const L: MarkItem[] = (R.l as unknown as RawLng[]).map((x, i): MarkItem => {
    const [name, , lon, lat, cap, dir] = x;
    const q = Math.min(1, Math.sqrt(cap / 105));
    return {
      key: 'l' + i, k: 'l', name, v: vec(lon, lat), cap, prio: q, dir,
      col: '#6fd3ff', r: 4 + 4 * q,
      h: `<b>${esc(name)}</b><br>Terminal de gaze lichefiate, ${dir === 'x' ? 'export' : 'import'}, ${fmt(cap)} mld. m³ pe an`
    };
  }).sort(byCap);
  const RF: MarkItem[] = (R.r as unknown as RawSite[]).map((x, i): MarkItem => {
    const [name, , lon, lat, cap] = x;
    const q = Math.min(1, Math.sqrt(cap / 1240));
    return {
      key: 'r' + i, k: 'r', name, v: vec(lon, lat), cap, prio: q,
      col: '#ffb45e', r: 4 + 4 * q,
      h: `<b>${esc(name)}</b><br>Rafinărie, ${fmt(cap)} mii de barili pe zi`
    };
  }).sort(byCap);
  const H: MarkItem[] = (R.h as unknown as RawSite[]).map((x, i): MarkItem => {
    const [name, , lon, lat, cap] = x;
    const q = Math.min(1, Math.sqrt(cap / 1324));
    return {
      key: 'h' + i, k: 'h', name, v: vec(lon, lat), cap, prio: q,
      col: '#dfe9f2', r: 4 + 4 * q,
      h: `<b>${esc(name)}</b><br>Port, ${fmt(cap)} mil. tone pe an`
    };
  }).sort(byCap);
  D = { P, S, C, L, RF, H };
};

const isBlk = (p: PipeItem, blk?: BlkFn | null) => {
  if (!blk) return false;
  const cs = p.iso;
  for (let i = 1; i < cs.length; i++) if (blk(cs[i - 1], cs[i], p.t)) return true;
  return false;
};

const pushMark = (x: number, y: number, key: string, h: string) => {
  let slot = placed[placedN];
  if (!slot) slot = placed[placedN] = { x: 0, y: 0, key: '', h: '' };
  slot.x = x; slot.y = y; slot.key = key; slot.h = h;
  placedN++;
};

// Salvează polilinia proiectată pentru hit testing; NaN separă bucățile ascunse
const saveVisP = (pts: Float32Array, scr: ScrFn, key: string, h: string) => {
  let slot = visP[visPN];
  if (!slot) slot = visP[visPN] = { key: '', h: '', p: [], n: 0 };
  slot.key = key; slot.h = h;
  const dst = slot.p;
  let n = 0, on = false;
  for (let i = 0; i < pts.length; i += 3) {
    tmp[0] = pts[i]; tmp[1] = pts[i + 1]; tmp[2] = pts[i + 2];
    const s = scr(tmp);
    if (s[2] < 0.12) {
      if (on) { dst[n++] = NaN; dst[n++] = NaN; on = false; }
    } else {
      dst[n++] = s[0]; dst[n++] = s[1]; on = true;
    }
  }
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

const drawLbl = (c: CanvasRenderingContext2D, text: string, x: number, y: number, l: number, t: number, r: number, b: number) => {
  const tw = c.measureText(text).width;
  if (!fits(x - 2, y - 8, x + tw + 2, y + 8, l, t, r, b)) return;
  c.lineWidth = 3;
  c.strokeStyle = OL;
  c.strokeText(text, x, y);
  c.fillStyle = '#fff';
  c.fillText(text, x, y);
};

const tooClose = (x: number, y: number) => {
  for (let i = 0; i < placedN; i++) {
    const m = placed[i];
    const dx = x - m.x, dy = y - m.y;
    if (dx * dx + dy * dy < 81) return true;
  }
  return false;
};

const drawMark = (c: CanvasRenderingContext2D, m: MarkItem, x: number, y: number, isHov: boolean) => {
  const s = m.r;
  c.beginPath();
  if (m.k === 'c') {
    c.arc(x, y, s, 0, TAU);
  } else if (m.k === 'h') {
    const hs = s * 0.78;
    c.rect(x - hs, y - hs, hs * 2, hs * 2);
  } else if (m.k === 'l') {
    const d = m.dir === 'x' ? -1 : 1;
    c.moveTo(x, y + d * s);
    c.lineTo(x + s * 0.88, y - d * s * 0.72);
    c.lineTo(x - s * 0.88, y - d * s * 0.72);
    c.closePath();
  } else {
    c.moveTo(x, y - s);
    c.lineTo(x + s, y);
    c.lineTo(x, y + s);
    c.lineTo(x - s, y);
    c.closePath();
  }
  c.fillStyle = m.col;
  c.fill();
  c.lineWidth = 1.2;
  c.strokeStyle = m.k === 'c' ? '#fff' : OC;
  c.stroke();
  if (isHov) {
    c.beginPath();
    c.arc(x, y, s + 3, 0, TAU);
    c.lineWidth = 2;
    c.strokeStyle = '#fff';
    c.stroke();
  }
};

const segD2 = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const px = ax + t * dx - x, py = ay + t * dy - y;
  return px * px + py * py;
};

const addTop = (arr: MarkItem[], lim: number) => {
  const n = Math.min(arr.length, lim);
  for (let i = 0; i < n; i++) pool.push(arr[i]);
};

export const drawE = (c: CanvasRenderingContext2D, h: DrawOpts) => {
  if (!D) init(h.vec);
  placedN = 0;
  visPN = 0;
  lbls.length = 0;
  const { k, scr, addLine, W, H, ins, set, blk, own, hov } = h;
  const il = ins ? ins.l : 0, it = ins ? ins.t : 0;
  const ir = W - (ins ? ins.r : 0), ib = H - (ins ? ins.b : 0);
  const far = k < 1.6;
  const lim = k < 1.3 ? 25 : k < 2.5 ? 60 : k < 5 ? 120 : 1e9;
  const showNames = k > 6;

  c.lineJoin = 'round';
  c.font = FONT;
  c.textAlign = 'left';
  c.textBaseline = 'middle';

  // Conducte și strâmtori
  if (set && set.con) {
    const thin = far ? 0.8 : 1;
    const P = D!.P;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (far && !p.big) continue;
      const blocked = p.st === 1 && isBlk(p, blk);
      const w = p.w * thin;
      if (p.st === 2) {
        c.setLineDash(DASH_P);
        c.globalAlpha = 1;
      } else if (p.st === 0 || blocked) {
        c.setLineDash(DASH_S);
        c.globalAlpha = 0.75;
      } else {
        c.setLineDash(DASH_W);
        c.globalAlpha = 1;
      }
      c.beginPath();
      addLine(c, p.v);
      c.strokeStyle = OL;
      c.lineWidth = w + 2;
      c.stroke();
      c.strokeStyle = PC[p.t];
      c.lineWidth = w;
      c.stroke();
      saveVisP(p.v, scr, p.key, p.st === 0 ? p.h0 : p.st === 2 ? p.h2 : blocked ? p.hb : p.h1);
    }

    // Conductele construite de jucător
    if (own && own.length) {
      const ow = far ? 2.4 : 2.8;
      const cw = Math.max(1, ow * 0.4);
      for (let i = 0; i < own.length; i++) {
        const o = own[i];
        const v = getOwnPts(o);
        const build = o.l > 0;
        c.setLineDash(build ? DASH_P : DASH_W);
        c.globalAlpha = 1;
        c.beginPath();
        addLine(c, v);
        c.strokeStyle = OL;
        c.lineWidth = ow + 2;
        c.stroke();
        c.strokeStyle = PC[o.t] || PC.g;
        c.lineWidth = ow;
        c.stroke();
        c.strokeStyle = '#ffd23f';
        c.lineWidth = cw;
        c.stroke();
        const oh = `<b>${esc(o.n || 'Conductă')}</b><br>${PT[o.t] || PT.g}, conducta ta${build ? `. Gata în ${fmt(o.l)} ${o.l === 1 ? 'lună' : 'luni'}` : ''}`;
        saveVisP(v, scr, 'o' + i, oh);
      }
    }

    c.setLineDash(DASH_W);
    c.globalAlpha = 1;

    // Strâmtori: marcaj inelar cu etichetă la orice zoom
    const S = D!.S;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      const p = scr(s.v);
      if (p[2] < 0.12) continue;
      const x = p[0], y = p[1];
      if (x < il || x > ir || y < it || y > ib) continue;
      c.beginPath();
      c.arc(x, y, 6, 0, TAU);
      c.fillStyle = OC;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#fff';
      c.stroke();
      if (hov === s.key) {
        c.beginPath();
        c.arc(x, y, 9, 0, TAU);
        c.lineWidth = 2;
        c.strokeStyle = '#fff';
        c.stroke();
      }
      pushMark(x, y, s.key, s.h);
      drawLbl(c, s.name, x + 10, y, il, it, ir, ib);
    }
  }

  // Centrale, porturi, terminale GNL și rafinării cu filtrare după mărime
  pool.length = 0;
  if (set && set.cen) addTop(D!.C, lim);
  if (set && set.por) {
    addTop(D!.L, lim);
    addTop(D!.RF, lim);
    addTop(D!.H, lim);
  }
  if (pool.length) {
    pool.sort(byPrio);
    for (let i = 0; i < pool.length; i++) {
      const m = pool[i];
      const p = scr(m.v);
      if (p[2] < 0.12) continue;
      const x = p[0], y = p[1];
      if (x < il || x > ir || y < it || y > ib) continue;
      if (tooClose(x, y)) continue;
      drawMark(c, m, x, y, hov === m.key);
      pushMark(x, y, m.key, m.h);
      if (showNames) drawLbl(c, m.name, x + m.r + 5, y, il, it, ir, ib);
    }
  }

  c.setLineDash([]);
  c.globalAlpha = 1;
  c.textAlign = 'start';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'miter';
  // locurile ocupate de etichete, ca numele țărilor să le ocolească
  const bx: number[][] = [];
  for (let i = 0; i < lbls.length; i += 4) bx.push(lbls.slice(i, i + 4));
  return bx;
};

export const hitE = (x: number, y: number): HitResult | null => {
  let best = 121, hit: HitResult | null = null;
  for (let i = 0; i < placedN; i++) {
    const m = placed[i];
    const dx = x - m.x, dy = y - m.y;
    const d = dx * dx + dy * dy;
    if (d <= best) { best = d; hit = m; }
  }
  if (hit) return { key: hit.key, h: hit.h };

  best = 36;
  for (let i = 0; i < visPN; i++) {
    const vp = visP[i];
    const p = vp.p, n = vp.n;
    for (let j = 2; j < n; j += 2) {
      const ax = p[j - 2], ay = p[j - 1], bx = p[j], by = p[j + 1];
      if (ax !== ax || bx !== bx) continue;
      const d = segD2(x, y, ax, ay, bx, by);
      if (d <= best) { best = d; hit = vp; }
    }
  }
  return hit ? { key: hit.key, h: hit.h } : null;
};
