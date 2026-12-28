// MODUL luna.js
import type {SpatiuMod} from './types';

type Vec3 = [number, number, number];
interface RayDef { lat: number; lon: number; r: number; len: number; n: number; br: number; peak: number; seed: number }
interface MariaBaked { v: Vec3; t: Vec3; b: Vec3; invX: number; invY: number; cosMin: number; depth: number; tint: number }
interface SphereLut { rb: number; S: number; cnt: number; off: Int32Array; ux: Float32Array; vy: Float32Array; vz: Float32Array; ndl: Float32Array; edge: Uint8Array }
type Star = [number, number, number, number, string];
interface Earth { x: number; y: number; r: number }
interface SiteBy { c?: string }
interface LunaSite { k: string; n?: string; lon: number; lat: number; known?: boolean | number; by?: SiteBy[] }
interface LunaBase { id: number | string; n?: string; lon: number; lat: number; site?: string | null; c?: string; h?: number | null; mod?: Partial<SpatiuMod>; mine?: boolean }
interface LunaMis { site: string; p?: number }
interface LunaData { sites: LunaSite[]; bases: LunaBase[]; ms: LunaMis[]; sel: string | null }
interface ProjSite { o: LunaSite; key: string; x: number; y: number; z: number }
interface ProjBase { o: LunaBase; key: string; x: number; y: number; z: number }
interface HitItem { key: string; x: number; y: number; prio: number }
interface LabelItem { n?: string; x: number; y: number; offY: number; offX: number; sel: boolean; prio: number }
type Rect = [number, number, number, number];
interface MountOpts { pick?: (key: string) => void; tip?: (key: string) => string }
const RD = Math.PI / 180;
const PI = Math.PI;
const TAU = PI * 2;
const INV_PI = 1 / PI;
const INV_TAU = 1 / TAU;
const FONT = '700 14px Figtree, sans-serif';
const OL = '#06101dcc';
const INK = '#edf4fa';
const SUN_COL = '#ffd23f';
const FOCUS_COL = '#8fc1ff';
const UP_COL = '#5fd9a8';
const DOWN_COL = '#ff9485';
const HIT_MOUSE = 14;
const HIT_TOUCH = 22;
const MAX_R_FULL = 260;
const MAX_R_FAST = 148;
const ZOOM_MIN = 0.78;
const ZOOM_MAX = 4.5;

// Lumina Soarelui vine din stanga, usor de sus si spre privitor
const SUN_LEN = Math.hypot(-0.82, 0.24, 0.52);
const SUN_X = -0.82 / SUN_LEN;
const SUN_Y = 0.24 / SUN_LEN;
const SUN_Z = 0.52 / SUN_LEN;

const cl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const ss = (a: number, b: number, x: number) => {
  const t = cl((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const RM = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
const vec = (l: number, f: number): Vec3 => {
  const lr = l * RD;
  const fr = f * RD;
  const cf = Math.cos(fr);
  return [cf * Math.cos(lr), cf * Math.sin(lr), Math.sin(fr)];
};

const mkRng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hash3 = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const noise3 = (x: number, y: number, z: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);
  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;
  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
};

// Maria reale ale Lunii (lat, lon, rx grade, ry grade, unghi, adancime, nuanta bazalt)
const MARIA = [
  // Oceanul Furtunilor (loburi compuse)
  [21, -55, 27, 25, -0.3, 0.88, 0.9],
  [5, -45, 20, 17, 0.4, 0.82, 0.7],
  [36, -54, 15, 19, -0.2, 0.72, 0.6],
  // Marea Ploilor
  [33, -16, 18.5, 18, 0.15, 0.92, 0.65],
  [25, -24, 12, 10, -0.3, 0.65, 0.55],
  // Marea Serenității
  [28, 17.5, 11.8, 10.6, 0.1, 0.92, 0.55],
  // Marea Liniștii
  [8.5, 31.4, 14.2, 12.2, -0.25, 0.95, 1.0],
  [2, 23, 8.5, 7, 0.2, 0.7, 0.9],
  // Marea Crizelor
  [17, 59, 8.2, 10.2, 0.08, 0.98, 0.75],
  // Marea Fecundității
  [-7.8, 51.3, 13.5, 10.2, -0.12, 0.86, 0.7],
  // Marea Nectarului
  [-15.2, 35.5, 7.6, 7.2, 0.1, 0.88, 0.65],
  // Marea Norilor
  [-21.3, -16.6, 12.5, 11.5, 0.2, 0.84, 0.6],
  [-10, -23.1, 7.5, 6.5, -0.1, 0.68, 0.6],
  // Bazine secundare de pe fata vizibila pentru contur natural
  [-24.4, -38.6, 7.2, 7.0, 0, 0.82, 0.6],
  [13.3, 3.6, 6.5, 5.2, 0.2, 0.68, 0.5],
  [56.0, 1.4, 6.2, 27.0, 0.04, 0.62, 0.55],
  // Fata ascunsa ramane aproape lipsita de mari (doar un mic bazin)
  [27.3, 147.9, 4.6, 4.2, 0, 0.62, 0.45]
];

// Cratere cu raze luminoase: Tycho, Copernic, Kepler, Aristarh
const RAYS = [
  { lat: -43.3, lon: -11.4, r: 2.3, len: 56, n: 15, br: 0.96, peak: 1, seed: 101 },
  { lat: 9.6, lon: -20.1, r: 2.4, len: 31, n: 13, br: 0.88, peak: 1, seed: 202 },
  { lat: 8.1, lon: -38.0, r: 1.3, len: 18, n: 9, br: 0.82, peak: 0, seed: 303 },
  { lat: 23.7, lon: -47.5, r: 1.4, len: 15, n: 8, br: 1.0, peak: 0, seed: 404 }
];

// Cratere mereu umbrite de la polul sud
const PSR = [
  [-89.6, 0, 1.9], [-88.1, -20, 2.8], [-87.3, 79, 2.5], [-86.0, -55, 2.4],
  [-85.1, -130, 3.1], [-84.9, 152, 2.7], [-83.8, -32, 3.4], [-82.5, 118, 2.6],
  [-81.9, -172, 2.9], [-80.6, 36, 2.8], [-79.4, -95, 3.2], [-78.8, 134, 2.4],
  [-84.2, -162, 2.6], [-86.8, -108, 2.3]
];

// ---------- Textura equirectangulara a Lunii ----------
let TW = 0;
let TH = 0;
let surfCanvas: HTMLCanvasElement | null = null;
let texRGB: Uint8ClampedArray | null = null;
let hMap: Uint8Array | null = null;

const preBakeMaria = (): MariaBaked[] => {
  const out: MariaBaked[] = [];
  for (let i = 0; i < MARIA.length; i++) {
    const m = MARIA[i];
    const [lat, lon, rLat, rLon, rot, depth, tint] = m;
    const v = vec(lon, lat);
    const lr = lon * RD;
    const fr = lat * RD;
    const ex = -Math.sin(lr);
    const ey = Math.cos(lr);
    const nx = -Math.sin(fr) * Math.cos(lr);
    const ny = -Math.sin(fr) * Math.sin(lr);
    const nz = Math.cos(fr);
    const ca = Math.cos(rot);
    const sa = Math.sin(rot);
    const tx = ex * ca + nx * sa;
    const ty = ey * ca + ny * sa;
    const tz = nz * sa;
    const bx = -ex * sa + nx * ca;
    const by = -ey * sa + ny * ca;
    const bz = nz * ca;
    const maxR = Math.max(rLat, rLon) * 1.42 * RD;
    out.push({
      v, t: [tx, ty, tz], b: [bx, by, bz],
      invX: 1 / (rLon * RD), invY: 1 / (rLat * RD),
      cosMin: Math.cos(Math.min(PI, maxR)),
      depth, tint
    });
  }
  return out;
};

const stampCrater = (alb: Float32Array, hgt: Float32Array, lon: number, lat: number, rDeg: number, depth: number, rimH: number, ejecta: number, peak: number | boolean, tintArr: Float32Array | null, tintAmt: number) => {
  const cr = rDeg * RD;
  const maxAng = cr * (ejecta > 0 ? 1.95 : 1.38);
  const latMin = Math.max(-90, lat - maxAng / RD);
  const latMax = Math.min(90, lat + maxAng / RD);
  const iy0 = Math.max(0, Math.floor((90 - latMax) * TH / 180));
  const iy1 = Math.min(TH - 1, Math.ceil((90 - latMin) * TH / 180));
  const cosLat = Math.cos(lat * RD);
  const fullLon = Math.abs(lat) + maxAng / RD > 86 || cosLat < 0.08;
  const dLon = fullLon ? 180 : Math.min(180, (maxAng / RD) / cosLat + 1);
  const ixMid = Math.floor(((lon + 180) / 360) * TW);
  const ixSpan = Math.ceil((dLon / 360) * TW);
  const v = vec(lon, lat);
  const vx = v[0], vy = v[1], vz = v[2];
  const r2 = cr * cr;
  const isLarge = cr > 0.055;
  const cosLim = Math.cos(maxAng);

  for (let iy = iy0; iy <= iy1; iy++) {
    const pLat = (90 - (iy + 0.5) * 180 / TH) * RD;
    const cp = Math.cos(pLat);
    const sp = Math.sin(pLat);
    const row = iy * TW;
    const start = fullLon ? 0 : ixMid - ixSpan;
    const end = fullLon ? TW - 1 : ixMid + ixSpan;

    for (let sx = start; sx <= end; sx++) {
      let ix = sx % TW;
      if (ix < 0) ix += TW;
      const pLon = ((ix + 0.5) * 360 / TW - 180) * RD;
      const px = cp * Math.cos(pLon);
      const py = cp * Math.sin(pLon);
      const dot = px * vx + py * vy + sp * vz;
      if (dot < cosLim) continue;
      let d;
      if (isLarge) {
        d = Math.acos(cl(dot, -1, 1)) / cr;
      } else {
        const chord2 = Math.max(0, 2 - 2 * dot);
        d = Math.sqrt(chord2 / r2);
      }
      if (d > 1.95) continue;

      const idx = row + ix;
      let dh = 0;
      let da = 0;
      if (d < 1.0) {
        // Bol concav cu fund mai plat pentru craterele mari
        const u = d * d;
        const bowl = isLarge ? (1 - u * u) : (1 - u);
        dh -= depth * bowl;
        if (peak && d < 0.24) {
          const pk = (1 - d / 0.24);
          dh += depth * 0.58 * pk * pk;
          da += 0.04 * pk;
        }
        // Creasta interioara luminoasa aproape de margine
        if (d > 0.72) {
          const rm = (d - 0.72) / 0.28;
          dh += rimH * rm * rm;
          da += ejecta * 0.55 * rm;
        } else {
          da -= depth * 0.14 * (1 - u);
        }
      } else if (d < 1.38) {
        const rm = 1 - (d - 1.0) / 0.38;
        dh += rimH * rm * rm;
        da += ejecta * rm * rm;
      } else if (ejecta > 0) {
        const ef = 1 - (d - 1.38) / 0.57;
        da += ejecta * 0.42 * ef * ef;
      }
      alb[idx] = cl(alb[idx] + da, 0.06, 0.98);
      hgt[idx] = cl(hgt[idx] + dh, 0, 1);
      if (tintAmt && d < 0.98) {
        tintArr![idx] += tintAmt * (1 - d * d);
      }
    }
  }
};

const stampRayed = (alb: Float32Array, hgt: Float32Array, rc: RayDef) => {
  const rng = mkRng(rc.seed);
  const phases: number[] = [];
  const freqs: number[] = [];
  const amps: number[] = [];
  for (let i = 0; i < 6; i++) {
    phases.push(rng() * TAU);
    freqs.push(rc.n + i * (3 + Math.floor(rng() * 3)));
    amps.push(i < 2 ? 0.48 : 0.22 / (i - 0.5));
  }
  const cr = rc.r * RD;
  const maxAng = rc.len * RD;
  const latMin = Math.max(-90, rc.lat - rc.len);
  const latMax = Math.min(90, rc.lat + rc.len);
  const iy0 = Math.max(0, Math.floor((90 - latMax) * TH / 180));
  const iy1 = Math.min(TH - 1, Math.ceil((90 - latMin) * TH / 180));
  const cosLat = Math.max(0.18, Math.cos(rc.lat * RD));
  const dLon = Math.min(180, rc.len / cosLat + 1);
  const ixMid = Math.floor(((rc.lon + 180) / 360) * TW);
  const ixSpan = Math.ceil((dLon / 360) * TW);

  const v = vec(rc.lon, rc.lat);
  const lr = rc.lon * RD;
  const fr = rc.lat * RD;
  const ex = -Math.sin(lr), ey = Math.cos(lr);
  const nx = -Math.sin(fr) * Math.cos(lr), ny = -Math.sin(fr) * Math.sin(lr), nz = Math.cos(fr);
  const cosLim = Math.cos(maxAng);

  for (let iy = iy0; iy <= iy1; iy++) {
    const pLat = (90 - (iy + 0.5) * 180 / TH) * RD;
    const cp = Math.cos(pLat), sp = Math.sin(pLat);
    const row = iy * TW;
    for (let sx = ixMid - ixSpan; sx <= ixSpan + ixMid; sx++) {
      let ix = sx % TW;
      if (ix < 0) ix += TW;
      const pLon = ((ix + 0.5) * 360 / TW - 180) * RD;
      const px = cp * Math.cos(pLon), py = cp * Math.sin(pLon);
      const dot = px * v[0] + py * v[1] + sp * v[2];
      if (dot < cosLim) continue;
      const ang = Math.acos(cl(dot, -1, 1));
      if (ang < cr * 0.92) continue;

      const u = px * ex + py * ey;
      const w = px * nx + py * ny + sp * nz;
      const bear = Math.atan2(w, u);
      const distT = (ang - cr * 0.92) / (maxAng - cr * 0.92);
      const fall = Math.pow(Math.max(0, 1 - distT), 1.75);

      let ray = 0;
      for (let k = 0; k < 6; k++) {
        const s = Math.sin(bear * freqs[k] + phases[k]);
        ray += Math.pow(Math.max(0, s * 0.5 + 0.5), 3.6) * amps[k];
      }
      const halo = Math.exp(-distT * 10.5) * 0.58;
      const bright = (ray * fall * 0.44 + halo) * rc.br;
      if (bright > 0.008) {
        const idx = row + ix;
        alb[idx] = cl(alb[idx] + bright * (1 - alb[idx] * 0.52), 0.06, 0.98);
      }
    }
  }
  stampCrater(alb, hgt, rc.lon, rc.lat, rc.r, 0.42, 0.24, 0.24 * rc.br, rc.peak, null, 0);
};

const bakeSurface = () => {
  if (surfCanvas) return;
  const small = Math.min(innerWidth || 1024, innerHeight || 768) < 700;
  TW = small ? 768 : 1024;
  TH = small ? 384 : 512;

  // Zgomot sferic 3D pe grila mai rara pentru generare rapida fara cusatura
  const GW = 192;
  const GH = 96;
  const gLo = new Float32Array(GW * GH);
  const gHi = new Float32Array(GW * GH);
  for (let iy = 0; iy < GH; iy++) {
    const lat = (90 - (iy + 0.5) * 180 / GH) * RD;
    const clat = Math.cos(lat);
    const sz = Math.sin(lat);
    const row = iy * GW;
    for (let ix = 0; ix < GW; ix++) {
      const lon = ((ix + 0.5) * 360 / GW - 180) * RD;
      const sx = clat * Math.cos(lon);
      const sy = clat * Math.sin(lon);
      const lo =
        noise3(sx * 3.1 + 11, sy * 3.1 + 7, sz * 3.1 + 3) * 0.62 +
        noise3(sx * 6.5 + 23, sy * 6.5 + 13, sz * 6.5 + 19) * 0.38;
      const hi =
        noise3(sx * 14 + 31, sy * 14 + 41, sz * 14 + 59) * 0.58 +
        noise3(sx * 29 + 7, sy * 29 + 17, sz * 29 + 29) * 0.42;
      gLo[row + ix] = lo;
      gHi[row + ix] = hi;
    }
  }

  const N = TW * TH;
  const alb = new Float32Array(N);
  const hgt = new Float32Array(N);
  const tint = new Float32Array(N);
  const mList = preBakeMaria();
  const spaV = vec(180, -53); // Bazinul Polului Sud-Aitken (fata ascunsa)
  const grainRng = mkRng(7331);

  for (let iy = 0; iy < TH; iy++) {
    const fy = (iy + 0.5) * GH / TH - 0.5;
    const y0 = cl(Math.floor(fy), 0, GH - 1);
    const y1 = Math.min(GH - 1, y0 + 1);
    const wy = fy - y0;
    const r0 = y0 * GW;
    const r1 = y1 * GW;
    const lat = (90 - (iy + 0.5) * 180 / TH) * RD;
    const cp = Math.cos(lat);
    const sp = Math.sin(lat);
    const row = iy * TW;

    for (let ix = 0; ix < TW; ix++) {
      const fx = (ix + 0.5) * GW / TW - 0.5;
      let x0 = Math.floor(fx);
      const wx = fx - x0;
      if (x0 < 0) x0 += GW;
      const x1 = (x0 + 1) % GW;
      const lo =
        (gLo[r0 + x0] * (1 - wx) + gLo[r0 + x1] * wx) * (1 - wy) +
        (gLo[r1 + x0] * (1 - wx) + gLo[r1 + x1] * wx) * wy;
      const hi =
        (gHi[r0 + x0] * (1 - wx) + gHi[r0 + x1] * wx) * (1 - wy) +
        (gHi[r1 + x0] * (1 - wx) + gHi[r1 + x1] * wx) * wy;

      const idx = row + ix;
      const grain = (grainRng() - 0.5) * 0.036;
      let a = 0.58 + (lo - 0.5) * 0.24 + (hi - 0.5) * 0.14 + grain;
      let h = 0.56 + (lo - 0.5) * 0.26 + (hi - 0.5) * 0.14;

      const pLon = ((ix + 0.5) * 360 / TW - 180) * RD;
      const px = cp * Math.cos(pLon);
      const py = cp * Math.sin(pLon);

      // Bazinul subtil Polul Sud-Aitken de pe fata ascunsa
      const spaD = px * spaV[0] + py * spaV[1] + sp * spaV[2];
      if (spaD > 0.68) {
        const sf = ss(0.68, 0.98, spaD);
        a -= sf * 0.09;
        h -= sf * 0.14;
      }

      // Aplica maria reale cu margini neregulate deformate de zgomot
      let mVal = 0;
      let mTint = 0;
      const warp = (lo - 0.5) * 0.42 + (hi - 0.5) * 0.16;
      for (let k = 0; k < mList.length; k++) {
        const m = mList[k];
        const dot = px * m.v[0] + py * m.v[1] + sp * m.v[2];
        if (dot < m.cosMin) continue;
        const u = (px * m.t[0] + py * m.t[1] + sp * m.t[2]) * m.invX;
        const w = (px * m.b[0] + py * m.b[1] + sp * m.b[2]) * m.invY;
        const dist = Math.hypot(u, w) + warp;
        if (dist < 1.08) {
          const f = ss(1.08, 0.72, dist) * m.depth;
          if (f > mVal) {
            mVal = f;
            mTint = m.tint * f;
          }
        }
      }
      if (mVal > 0) {
        a -= mVal * 0.295;
        h -= mVal * 0.19;
        tint[idx] += mTint * 0.9;
      }
      alb[idx] = cl(a, 0.1, 0.94);
      hgt[idx] = cl(h, 0.05, 0.95);
    }
  }

  // Sute de cratere deterministe (mai dese pe zonele inalte si pe fata ascunsa)
  const rng = mkRng(20261228);
  const pickSpot = (preferHigh: boolean, minR: number, maxR: number, tries: number): Vec3 => {
    for (let t = 0; t < tries; t++) {
      const lon = rng() * 360 - 180;
      const lat = Math.asin(rng() * 2 - 1) / RD;
      const ix = cl(Math.floor(((lon + 180) / 360) * TW), 0, TW - 1);
      const iy = cl(Math.floor(((90 - lat) / 180) * TH), 0, TH - 1);
      const a0 = alb[iy * TW + ix];
      if (preferHigh && a0 < 0.42 && rng() < 0.78) continue;
      return [lon, lat, minR + Math.pow(rng(), 2.2) * (maxR - minR)];
    }
    return [rng() * 360 - 180, Math.asin(rng() * 2 - 1) / RD, minR];
  };

  for (let i = 0; i < 24; i++) {
    const [lon, lat, r] = pickSpot(true, 3.6, 8.2, 6);
    stampCrater(alb, hgt, lon, lat, r, 0.26 + rng() * 0.14, 0.14 + rng() * 0.08, 0.04, r > 5.5, null, 0);
  }
  for (let i = 0; i < 115; i++) {
    const [lon, lat, r] = pickSpot(true, 1.5, 3.7, 5);
    const fresh = rng() > 0.58;
    stampCrater(alb, hgt, lon, lat, r, 0.22 + rng() * 0.16, 0.11 + rng() * 0.1, fresh ? 0.09 : 0.03, r > 2.8 && rng() > 0.5, null, 0);
  }
  for (let i = 0; i < 390; i++) {
    const [lon, lat, r] = pickSpot(false, 0.5, 1.55, 2);
    const fresh = rng() > 0.65;
    stampCrater(alb, hgt, lon, lat, r, 0.16 + rng() * 0.16, 0.09 + rng() * 0.09, fresh ? 0.1 : 0.02, 0, null, 0);
  }

  // Cele 4 cratere cu raze
  for (let i = 0; i < RAYS.length; i++) stampRayed(alb, hgt, RAYS[i]);

  // Craterele adanci si umbrite de la polul sud
  for (let i = 0; i < PSR.length; i++) {
    const [lat, lon, r] = PSR[i];
    stampCrater(alb, hgt, lon, lat, r, 0.44, 0.22, 0.06, 0, tint, 0.65);
    // Intunecare permanenta a fundului craterelor polare
    const cr = r * RD * 0.92;
    const latMin = Math.max(-90, lat - cr / RD);
    const latMax = Math.min(90, lat + cr / RD);
    const iy0 = Math.max(0, Math.floor((90 - latMax) * TH / 180));
    const iy1 = Math.min(TH - 1, Math.ceil((90 - latMin) * TH / 180));
    const v = vec(lon, lat);
    const cLim = Math.cos(cr);
    for (let iy = iy0; iy <= iy1; iy++) {
      const pLat = (90 - (iy + 0.5) * 180 / TH) * RD;
      const cp = Math.cos(pLat), sp = Math.sin(pLat);
      const row = iy * TW;
      for (let ix = 0; ix < TW; ix++) {
        const pLon = ((ix + 0.5) * 360 / TW - 180) * RD;
        const dot = cp * Math.cos(pLon) * v[0] + cp * Math.sin(pLon) * v[1] + sp * v[2];
        if (dot > cLim) {
          const k = ss(cLim, Math.cos(cr * 0.35), dot);
          const idx = row + ix;
          alb[idx] *= 1 - k * 0.64;
        }
      }
    }
  }

  surfCanvas = document.createElement('canvas');
  surfCanvas.width = TW;
  surfCanvas.height = TH;
  const x = surfCanvas.getContext('2d')!;
  const img = x.createImageData(TW, TH);
  const d = img.data;
  hMap = new Uint8Array(N);

  for (let i = 0; i < N; i++) {
    const a = alb[i];
    const tn = cl(tint[i], 0, 1);
    const base = a * 255;
    // Regolitul zonelor inalte e usor cald-neutru; maria sunt mai reci si mai inchise
    const r = cl(base * (1.015 - tn * 0.065), 0, 255);
    const g = cl(base * (1.002 - tn * 0.025), 0, 255);
    const b = cl(base * (0.975 + tn * 0.045), 0, 255);
    const o = i * 4;
    d[o] = r;
    d[o + 1] = g;
    d[o + 2] = b;
    d[o + 3] = 255;
    hMap[i] = (hgt[i] * 255) | 0;
  }
  x.putImageData(img, 0, 0);
  texRGB = d;
};

// ---------- Cache LUT pentru sfera ----------
const lutCache = new Map<number, SphereLut>();
let spCanvas: HTMLCanvasElement | null = null;
let spCtx: CanvasRenderingContext2D | null = null;
let spImg: ImageData | null = null;
let spSize = 0;

const getLut = (rb: number): SphereLut => {
  let L = lutCache.get(rb);
  if (L) return L;
  if (lutCache.size >= 4) lutCache.clear();
  const S = rb * 2 + 2;
  const bc = S * 0.5;
  const maxR = rb + 1.05;
  const maxR2 = maxR * maxR;
  let cnt = 0;
  for (let y = 0; y < S; y++) {
    const dy = y + 0.5 - bc;
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - bc;
      if (dx * dx + dy * dy <= maxR2) cnt++;
    }
  }
  const off = new Int32Array(cnt);
  const ux = new Float32Array(cnt);
  const vy = new Float32Array(cnt);
  const vz = new Float32Array(cnt);
  const ndl = new Float32Array(cnt);
  const edge = new Uint8Array(cnt);
  let k = 0;
  for (let y = 0; y < S; y++) {
    const dy = y + 0.5 - bc;
    const v = -dy / rb;
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - bc;
      const d2 = dx * dx + dy * dy;
      if (d2 > maxR2) continue;
      const rPx = Math.sqrt(d2);
      const u = dx / rb;
      const h2 = u * u + v * v;
      const z = h2 >= 1 ? 0 : Math.sqrt(1 - h2);
      const inv = h2 > 1 ? 1 / Math.sqrt(h2) : 1;
      const nu = u * inv;
      const nv = v * inv;
      off[k] = (y * S + x) * 4;
      ux[k] = nu;
      vy[k] = nv;
      vz[k] = z;
      ndl[k] = nu * SUN_X + nv * SUN_Y + z * SUN_Z;
      edge[k] = rPx <= rb - 0.55 ? 255 : (cl((rb + 0.65 - rPx) / 1.2, 0, 1) * 255) | 0;
      k++;
    }
  }
  L = { rb, S, cnt, off, ux, vy, vz, ndl, edge };
  lutCache.set(rb, L);
  return L;
};

const renderSphere = (rb: number, fast: boolean) => {
  const L = getLut(rb);
  const S = L.S;
  if (!spCanvas || spSize !== S) {
    spCanvas = document.createElement('canvas');
    spCanvas.width = S;
    spCanvas.height = S;
    spCtx = spCanvas.getContext('2d')!;
    spImg = spCtx.createImageData(S, S);
    spSize = S;
  }
  const dst = spImg!.data;
  const src = texRGB!;
  const hm = hMap!;
  const tw = TW;
  const th = TH;
  const th1 = th - 1;
  const tw1 = tw - 1;

  // Baza camerei si vectorul Soarelui in coordonatele Lunii
  const e0 = E[0], e1 = E[1];
  const n0 = Nn[0], n1 = Nn[1], n2 = Nn[2];
  const f0 = F[0], f1 = F[1], f2 = F[2];
  const swx = e0 * SUN_X + n0 * SUN_Y + f0 * SUN_Z;
  const swy = e1 * SUN_X + n1 * SUN_Y + f1 * SUN_Z;
  const swz = n2 * SUN_Y + f2 * SUN_Z;

  const { cnt, off, ux, vy, vz, ndl, edge } = L;
  const bump = fast ? 0.011 : 0.0145;

  for (let i = 0; i < cnt; i++) {
    const u = ux[i];
    const v = vy[i];
    const z = vz[i];
    const wx = e0 * u + n0 * v + f0 * z;
    const wy = e1 * u + n1 * v + f1 * z;
    const wz = n2 * v + f2 * z;

    let fx = (Math.atan2(wy, wx) * INV_TAU + 0.5) * tw;
    if (fx >= tw) fx -= tw;
    else if (fx < 0) fx += tw;
    let fy = (0.5 - Math.asin(wz > 1 ? 1 : wz < -1 ? -1 : wz) * INV_PI) * th;
    if (fy >= th) fy = th1;
    else if (fy < 0) fy = 0;

    let sr: number, sg: number, sb: number;
    const tx = fx | 0;
    const ty = fy | 0;
    const row = ty * tw;
    const txR = tx === tw1 ? 0 : tx + 1;
    const tyD = ty === th1 ? th1 : ty + 1;
    const ti = (row + tx) * 4;

    if (fast) {
      sr = src[ti];
      sg = src[ti + 1];
      sb = src[ti + 2];
    } else {
      const wxT = fx - tx;
      const wyT = fy - ty;
      const i00 = ti;
      const i10 = (row + txR) * 4;
      const rowD = tyD * tw;
      const i01 = (rowD + tx) * 4;
      const i11 = (rowD + txR) * 4;
      const k00 = (1 - wxT) * (1 - wyT);
      const k10 = wxT * (1 - wyT);
      const k01 = (1 - wxT) * wyT;
      const k11 = wxT * wyT;
      sr = src[i00] * k00 + src[i10] * k10 + src[i01] * k01 + src[i11] * k11;
      sg = src[i00 + 1] * k00 + src[i10 + 1] * k10 + src[i01 + 1] * k01 + src[i11 + 1] * k11;
      sb = src[i00 + 2] * k00 + src[i10 + 2] * k10 + src[i01 + 2] * k01 + src[i11 + 2] * k11;
    }

    // Relief dinamic din harta de inaltimi orientat dupa directia Soarelui
    const hIdx = row + tx;
    const hC = hm[hIdx];
    const gE = (hm[row + txR] - hC) * bump;
    const gS = (hm[tyD * tw + tx] - hC) * bump;
    const rh = Math.sqrt(wx * wx + wy * wy);
    let shade = ndl[i];
    if (rh > 0.035) {
      const irh = 1 / rh;
      const slE = (-wy * swx + wx * swy) * irh;
      const slS = (wz * (wx * swx + wy * swy)) * irh - rh * swz;
      shade -= gE * slE + gS * slS;
    }

    // Terminator moale cu curba fotometrica apropiata de regolitul lunar
    const term = shade <= -0.14 ? 0 : shade >= 0.14 ? 1 : (shade + 0.14) / 0.28;
    const termS = term * term * (3 - 2 * term);
    const pos = shade > 0 ? shade : 0;
    const lit = termS * (0.12 + 0.96 * (pos / (pos + z * 0.42 + 0.08)));

    // Lumina slaba reflectata de Pamant pe partea intunecata
    const es = (1 - termS) * 0.16;
    const o = off[i];
    dst[o] = sr * lit + sr * es * 0.65 + es * 5;
    dst[o + 1] = sg * lit + sg * es * 0.85 + es * 12;
    dst[o + 2] = sb * lit + sb * es * 1.32 + es * 26;
    dst[o + 3] = edge[i];
  }
  spCtx!.putImageData(spImg!, 0, 0);
  return S;
};

// ---------- Fundal: stele si Pamantul ----------
let stars: Star[] = [];
let starW = 0;
let starH = 0;
const ensureStars = (w: number, h: number) => {
  if (stars.length && starW === w && starH === h) return;
  starW = w;
  starH = h;
  stars = [];
  const rng = mkRng(4091);
  const n = cl(Math.round((w * h) / 2800), 65, 160);
  const cols = ['#edf4fa', '#cfe2ff', '#ffe8c2', '#b9d4ff'];
  for (let i = 0; i < n; i++) {
    stars.push([rng() * w, rng() * h, rng() > 0.86 ? 1.55 : rng() > 0.45 ? 1.05 : 0.75, 0.24 + rng() * 0.62, cols[(rng() * cols.length) | 0]]);
  }
};

const earthGeom = (w: number, h: number): Earth => {
  const r = cl(Math.min(w, h) * 0.044, 15, 25);
  return { x: cl(w * 0.105, r + 18, 92), y: cl(h * 0.145, r + 16, 76), r };
};

const drawEarth = (c: CanvasRenderingContext2D, e: Earth) => {
  const { x, y, r } = e;
  c.save();
  // Halo subtire al atmosferei Terrei
  const halo = c.createRadialGradient(x, y, r * 0.9, x, y, r * 1.48);
  halo.addColorStop(0, 'rgba(95,168,240,0.34)');
  halo.addColorStop(1, 'rgba(95,168,240,0)');
  c.fillStyle = halo;
  c.beginPath();
  c.arc(x, y, r * 1.48, 0, TAU);
  c.fill();

  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();

  // Oceanul
  const oc = c.createRadialGradient(x - r * 0.35, y - r * 0.25, r * 0.1, x, y, r * 1.15);
  oc.addColorStop(0, '#4ca1ee');
  oc.addColorStop(0.55, '#1d65b4');
  oc.addColorStop(1, '#09244d');
  c.fillStyle = oc;
  c.fillRect(x - r, y - r, r * 2, r * 2);

  // Continente discrete
  c.fillStyle = 'rgba(116,176,124,0.85)';
  c.beginPath();
  c.ellipse(x - r * 0.22, y - r * 0.14, r * 0.34, r * 0.22, -0.45, 0, TAU);
  c.ellipse(x + r * 0.08, y + r * 0.3, r * 0.24, r * 0.32, 0.25, 0, TAU);
  c.ellipse(x + r * 0.42, y - r * 0.34, r * 0.2, r * 0.14, 0.2, 0, TAU);
  c.fill();

  // Nori subtiri
  c.fillStyle = 'rgba(240,247,255,0.5)';
  c.beginPath();
  c.ellipse(x - r * 0.08, y - r * 0.48, r * 0.44, r * 0.11, -0.15, 0, TAU);
  c.ellipse(x + r * 0.18, y + r * 0.05, r * 0.38, r * 0.09, 0.18, 0, TAU);
  c.fill();

  // Umbra potrivita cu Soarele din stanga
  const sh = c.createLinearGradient(x - r * 0.9, y + r * 0.15, x + r * 0.95, y - r * 0.2);
  sh.addColorStop(0, 'rgba(3,10,24,0)');
  sh.addColorStop(0.52, 'rgba(3,10,24,0.12)');
  sh.addColorStop(0.74, 'rgba(3,10,24,0.72)');
  sh.addColorStop(1, 'rgba(3,10,24,0.92)');
  c.fillStyle = sh;
  c.fillRect(x - r, y - r, r * 2, r * 2);

  // Marginea luminata de atmosfera
  c.strokeStyle = 'rgba(170,220,255,0.48)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, r - 0.5, PI * 0.65, PI * 1.45);
  c.stroke();
  c.restore();
};

// ---------- Stare si proiectie ----------
let box: HTMLElement | null = null;
let cv: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let ro: ResizeObserver | null = null;
let bound = false;
let W = 0;
let H = 0;
let dpr = 1;
let V = { l: -6, f: -26, k: 1 };
let data: LunaData = { sites: [], bases: [], ms: [], sel: null };
let pickCb: (key: string) => void = () => {};
let tipCb: (key: string) => string = () => '';
let hov: string | null = null;
let mov = 0;
let fly = 0;
let raf = 0;
let fr = 0;
let wt = 0;
let E: Vec3, Nn: Vec3, F: Vec3, cx: number, cy: number, R: number;
const lw: Record<string, number> = Object.create(null);
let hits: HitItem[] = [];

const basis = () => {
  const l = V.l * RD;
  const f = V.f * RD;
  E = [-Math.sin(l), Math.cos(l), 0];
  Nn = [-Math.sin(f) * Math.cos(l), -Math.sin(f) * Math.sin(l), Math.cos(f)];
  F = [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)];
  cx = W * 0.5;
  cy = H * 0.5;
  R = Math.min(W, H) * 0.42 * V.k;
};

const scr = (v: Vec3): Vec3 => [
  cx + R * (v[0] * E[0] + v[1] * E[1]),
  cy - R * (v[0] * Nn[0] + v[1] * Nn[1] + v[2] * Nn[2]),
  v[0] * F[0] + v[1] * F[1] + v[2] * F[2]
];

const norm = () => {
  V.l = ((V.l + 540) % 360) - 180;
  V.f = cl(V.f, -84, 84);
  V.k = cl(V.k, ZOOM_MIN, ZOOM_MAX);
};

const hideTip = () => {
  const tip = document.getElementById('tip');
  if (tip) tip.classList.remove('on');
};

// ---------- Desenare asezari, locuri, misiuni, etichete ----------
const drawHex = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * (PI / 3) - PI / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
};

const drawMissions = (c: CanvasRenderingContext2D, earth: Earth, siteMap: Map<string, ProjSite>) => {
  const ms = data.ms;
  if (!ms || !ms.length) return;
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    const s = siteMap.get(m.site);
    if (!s || s.z < 0.02) continue;
    const p = cl(+m.p! || 0, 0, 1);
    const sx = s.x;
    const sy = s.y;
    const mx = (earth.x + sx) * 0.5;
    const my = (earth.y + sy) * 0.5;
    const dx = sx - earth.x;
    const dy = sy - earth.y;
    const len = Math.hypot(dx, dy) || 1;
    // Curba spre exterior fata de centrul Lunii
    let nx = -dy / len;
    let ny = dx / len;
    if ((mx + nx - cx) * (mx + nx - cx) + (my + ny - cy) * (my + ny - cy) < (mx - cx) * (mx - cx) + (my - cy) * (my - cy)) {
      nx = -nx;
      ny = -ny;
    }
    const bend = Math.min(72, len * 0.24);
    const qx = mx + nx * bend;
    const qy = my + ny * bend;

    c.save();
    c.beginPath();
    c.moveTo(earth.x, earth.y);
    c.quadraticCurveTo(qx, qy, sx, sy);
    c.setLineDash([5, 4]);
    c.lineCap = 'round';
    c.strokeStyle = OL;
    c.lineWidth = 3.2;
    c.stroke();
    c.strokeStyle = FOCUS_COL;
    c.lineWidth = 1.5;
    c.stroke();
    c.setLineDash([]);

    const u = 1 - p;
    const px = u * u * earth.x + 2 * u * p * qx + p * p * sx;
    const py = u * u * earth.y + 2 * u * p * qy + p * p * sy;
    c.beginPath();
    c.arc(px, py, 4.8, 0, TAU);
    c.fillStyle = OL;
    c.fill();
    c.beginPath();
    c.arc(px, py, 3.6, 0, TAU);
    c.fillStyle = SUN_COL;
    c.fill();
    c.beginPath();
    c.arc(px, py, 1.6, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
  }
};

const drawSite = (c: CanvasRenderingContext2D, s: ProjSite, sel: boolean, isHov: boolean, hasBase: boolean) => {
  const { x, y, z, o } = s;
  const known = !!o.known;
  const r = hasBase ? 11.5 : 8.5;
  const by = Array.isArray(o.by) ? o.by : [];
  const active = sel || isHov;

  c.save();
  if (active) {
    c.beginPath();
    c.arc(x, y, r + 5, 0, TAU);
    c.strokeStyle = SUN_COL;
    c.lineWidth = sel ? 2.6 : 1.8;
    c.stroke();
  }

  // Umbra de fundal subtire pentru contrast pe zone luminoase
  if (!hasBase) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = known ? 'rgba(11,26,43,0.68)' : 'rgba(11,26,43,0.42)';
    c.fill();
  }

  // Cerc continuu (cunoscut) sau intrerupt (necunoscut)
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (known) {
    c.setLineDash([]);
    c.strokeStyle = OL;
    c.lineWidth = 3.8;
    c.stroke();
    c.strokeStyle = active ? SUN_COL : '#edf4fa';
    c.lineWidth = 1.9;
    c.stroke();
  } else {
    c.setLineDash([4, 3]);
    c.strokeStyle = OL;
    c.lineWidth = 3.4;
    c.stroke();
    c.strokeStyle = active ? SUN_COL : '#b8cee3';
    c.lineWidth = 1.7;
    c.stroke();
    c.setLineDash([]);
  }

  // Arce colorate pentru cei care au explorat locul
  if (by.length && !hasBase) {
    const step = TAU / by.length;
    for (let i = 0; i < by.length; i++) {
      c.beginPath();
      c.arc(x, y, r + 2.6, -PI / 2 + i * step + 0.08, -PI / 2 + (i + 1) * step - 0.08);
      c.strokeStyle = by[i].c || FOCUS_COL;
      c.lineWidth = 2.4;
      c.stroke();
    }
  }

  // Simbol interior diferentiat prin forma
  if (!hasBase) {
    if (known) {
      c.beginPath();
      c.arc(x, y, 2.7, 0, TAU);
      c.fillStyle = active ? SUN_COL : '#edf4fa';
      c.fill();
    } else {
      // Romb gol la locurile necunoscute
      c.beginPath();
      c.moveTo(x, y - 3.6);
      c.lineTo(x + 3.6, y);
      c.lineTo(x, y + 3.6);
      c.lineTo(x - 3.6, y);
      c.closePath();
      c.strokeStyle = active ? SUN_COL : '#b8cee3';
      c.lineWidth = 1.4;
      c.stroke();
    }
  }
  c.restore();
  return z;
};

const drawBaseModules = (c: CanvasRenderingContext2D, x: number, y: number, sc: number, mod: Partial<SpatiuMod>, mine: boolean) => {
  const loc = Math.max(0, +mod.loc! || 0);
  const ene = Math.max(0, +mod.ene! || 0);
  const ghe = Math.max(0, +mod.ghe! || 0);
  const met = Math.max(0, +mod.met! || 0) + (mine ? 1 : 0);
  const hel = Math.max(0, +mod.hel! || 0);
  const lab = Math.max(0, +mod.lab! || 0);

  c.save();
  c.translate(x, y);
  c.scale(sc, sc);
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Linii de urme pentru vehiculul de heliu-3 (sub asezare)
  if (hel > 0) {
    c.strokeStyle = 'rgba(18,24,34,0.65)';
    c.lineWidth = 1.0;
    c.beginPath();
    c.moveTo(8, 12);
    c.quadraticCurveTo(17, 13, 24, 9);
    c.moveTo(9, 14.5);
    c.quadraticCurveTo(18, 15.5, 25, 11.5);
    c.stroke();
  }

  // Cariera miniera (met sau mine: true)
  if (met > 0) {
    c.save();
    c.translate(-15, 7);
    c.beginPath();
    c.ellipse(0, 0, 7.2, 4.4, 0, 0, TAU);
    c.fillStyle = '#1b222c';
    c.fill();
    c.strokeStyle = '#9aa8b8';
    c.lineWidth = 1.2;
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0.8, 4.5, 2.5, 0, 0, TAU);
    c.fillStyle = '#0d1219';
    c.fill();
    // Bratul macaralei miniere
    c.strokeStyle = '#ffd23f';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-6, 1);
    c.lineTo(-1, -5);
    c.lineTo(3, -1);
    c.stroke();
    c.restore();
  }

  // Panouri solare (ene)
  if (ene > 0) {
    const wings = Math.min(2, ene);
    for (let i = 0; i < wings; i++) {
      const px = -14 - i * 2;
      const py = -8 + i * 7.5;
      c.fillStyle = '#1c4d8a';
      c.strokeStyle = '#b9dcff';
      c.lineWidth = 0.9;
      c.fillRect(px - 6, py - 2.6, 10, 5.2);
      c.strokeRect(px - 6, py - 2.6, 10, 5.2);
      c.beginPath();
      c.moveTo(px - 1, py - 2.6);
      c.lineTo(px - 1, py + 2.6);
      c.moveTo(px - 6, py);
      c.lineTo(px + 4, py);
      c.strokeStyle = 'rgba(185,220,255,0.55)';
      c.lineWidth = 0.7;
      c.stroke();
    }
  }

  // Turnul de foraj pentru gheata (ghe)
  if (ghe > 0) {
    c.save();
    c.translate(14, -7);
    c.strokeStyle = '#7ad5ff';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-3.6, 6);
    c.lineTo(0, -6.5);
    c.lineTo(3.6, 6);
    c.moveTo(-2.2, 1.5);
    c.lineTo(2.2, 1.5);
    c.moveTo(0, -6.5);
    c.lineTo(0, 7);
    c.stroke();
    c.fillStyle = '#d4f3ff';
    c.beginPath();
    c.arc(0, -6.8, 1.6, 0, TAU);
    c.fill();
    c.restore();
  }

  // Cupolele de locuit (loc)
  const domes = Math.max(1, Math.min(3, loc || 1));
  const domeList = domes === 1 ? [[0, 1, 6.8]] : domes === 2 ? [[-3.5, 1.5, 5.5], [4.5, 2, 4.6]] : [[0, -0.5, 6.4], [-6.8, 2.8, 4.3], [6.8, 2.8, 4.3]];
  for (let i = 0; i < domeList.length; i++) {
    const [dx, dy, dr] = domeList[i];
    // Baza cupolei
    c.fillStyle = '#203044';
    c.beginPath();
    c.ellipse(dx, dy + 1.8, dr * 1.05, dr * 0.42, 0, 0, TAU);
    c.fill();
    // Emisfera
    const gr = c.createRadialGradient(dx - dr * 0.35, dy - dr * 0.35, dr * 0.1, dx, dy, dr);
    gr.addColorStop(0, '#f5f8fc');
    gr.addColorStop(0.65, '#c2d0de');
    gr.addColorStop(1, '#58697b');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(dx, dy + 1.2, dr, PI, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = OL;
    c.lineWidth = 1.2;
    c.stroke();
    // Fereastra calda a cupolei
    if (loc > 0) {
      c.fillStyle = '#ffd23f';
      c.beginPath();
      c.arc(dx - dr * 0.15, dy - dr * 0.18, Math.max(1.1, dr * 0.2), 0, TAU);
      c.fill();
    }
  }

  // Vehiculul de heliu-3 (hel)
  if (hel > 0) {
    c.save();
    c.translate(10, 10.5);
    c.fillStyle = '#222b36';
    c.fillRect(-5.5, -1.6, 11, 4.6);
    c.fillStyle = '#e8a848';
    c.fillRect(-3.6, -3.6, 7.2, 3.2);
    c.strokeStyle = OL;
    c.lineWidth = 0.9;
    c.strokeRect(-3.6, -3.6, 7.2, 3.2);
    c.fillStyle = '#b9c8d8';
    c.fillRect(-4.6, 2.2, 2.2, 1.5);
    c.fillRect(2.4, 2.2, 2.2, 1.5);
    c.restore();
  }

  // Antena parabolica a laboratorului (lab)
  if (lab > 0) {
    c.save();
    c.translate(-1.5, -11.5);
    c.strokeStyle = '#d4e2f0';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(0, 5.5);
    c.lineTo(0, 1);
    c.stroke();
    c.beginPath();
    c.arc(0, -1, 5.2, PI * 0.12, PI * 0.95);
    c.strokeStyle = OL;
    c.lineWidth = 3.0;
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.8;
    c.stroke();
    c.beginPath();
    c.moveTo(0, 0.5);
    c.lineTo(-2.6, -4.4);
    c.strokeStyle = '#ffd23f';
    c.lineWidth = 1.0;
    c.stroke();
    c.restore();
  }

  c.restore();
};

const drawBase = (c: CanvasRenderingContext2D, b: ProjBase, sel: boolean, isHov: boolean) => {
  const { x, y, o } = b;
  const col = o.c || SUN_COL;
  const mod = o.mod || {};
  const active = sel || isHov;
  const detailed = R >= 145;
  const sc = cl((R / 195) * (0.8 + 0.2 * b.z), 0.72, 1.35);
  const padR = detailed ? 10.5 : 8.8;

  c.save();
  // Selectie sau trecere cu mouse-ul
  if (active) {
    drawHex(c, x, y, (detailed ? 16.5 : 13.5));
    c.strokeStyle = SUN_COL;
    c.lineWidth = sel ? 2.8 : 2.0;
    c.stroke();
  }

  // Baza hexagonala cu inelul in culoarea proprietarului (forma diferita de cerc)
  drawHex(c, x, y, padR);
  c.fillStyle = 'rgba(11,26,43,0.88)';
  c.fill();
  c.strokeStyle = OL;
  c.lineWidth = 4.0;
  c.stroke();
  c.strokeStyle = col;
  c.lineWidth = 2.3;
  c.stroke();

  if (detailed) {
    drawBaseModules(c, x, y, sc, mod, !!o.mine);
  } else {
    // La scara mica: marker clar hexagonal cu silueta de cupola inauntru
    c.fillStyle = '#edf4fa';
    c.beginPath();
    c.arc(x, y + 1.8, 4.2, PI, 0);
    c.closePath();
    c.fill();
  }

  // Bara discreta de stare daca baza are daune
  const hp = o.h == null ? 100 : cl(+o.h, 0, 100);
  if (hp < 99.5) {
    const bw = 22;
    const bx = x - bw * 0.5;
    const by = y + (detailed ? 15 * sc : 12.5);
    c.fillStyle = OL;
    c.fillRect(bx - 1, by - 1, bw + 2, 4.6);
    c.fillStyle = '#1b2b3d';
    c.fillRect(bx, by, bw, 2.6);
    c.fillStyle = hp >= 60 ? UP_COL : hp >= 30 ? SUN_COL : DOWN_COL;
    c.fillRect(bx, by, (bw * hp) / 100, 2.6);
  }
  c.restore();
};

const drawLabels = (c: CanvasRenderingContext2D, items: LabelItem[], occ: Rect[]) => {
  c.save();
  c.font = FONT;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const t = it.n;
    if (!t) continue;
    const w = (lw[t] ??= c.measureText(t).width);
    const hw = w * 0.5 + 4;
    const hh = 9.5;
    const offY = it.offY;
    const cands = [
      [it.x, it.y + offY],
      [it.x, it.y - offY],
      [it.x + it.offX + hw, it.y],
      [it.x - it.offX - hw, it.y]
    ];
    for (let j = 0; j < cands.length; j++) {
      const lx = cands[j][0];
      const ly = cands[j][1];
      const x0 = lx - hw;
      const y0 = ly - hh;
      const x1 = lx + hw;
      const y1 = ly + hh;
      if (x0 < 6 || x1 > W - 6 || y0 < 6 || y1 > H - 6) continue;
      let clash = false;
      for (let k = 0; k < occ.length; k++) {
        const b = occ[k];
        if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) {
          clash = true;
          break;
        }
      }
      if (clash) continue;
      occ.push([x0, y0, x1, y1]);
      c.lineWidth = 3.6;
      c.strokeStyle = OL;
      c.strokeText(t, lx, ly);
      c.fillStyle = it.sel ? '#ffdf73' : INK;
      c.fillText(t, lx, ly);
      break;
    }
  }
  c.restore();
};

// ---------- Randare principala ----------
const draw = () => {
  raf = 0;
  if (!box || !box.isConnected || !W || !H || !ctx) return;
  bakeSurface();
  basis();

  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Fundal cosmic adanc
  const bg = c.createRadialGradient(cx, cy, R * 0.25, cx, cy, Math.max(W, H) * 0.85);
  bg.addColorStop(0, '#0a1628');
  bg.addColorStop(0.55, '#060f1c');
  bg.addColorStop(1, '#030811');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Stele pe fundal
  ensureStars(W, H);
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    c.globalAlpha = s[3];
    c.fillStyle = s[4];
    c.beginPath();
    c.arc(s[0], s[1], s[2], 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;

  // Pamantul mic si albastru intr-un colt
  const earth = earthGeom(W, H);
  drawEarth(c, earth);

  // Sfera Lunii desenata pe pixeli prin ImageData (fara atmosfera)
  const fast = !!(mov || fly);
  const rb = fast
    ? cl(Math.round(R * dpr * 0.56), 72, MAX_R_FAST)
    : cl(Math.round(R * dpr), 96, MAX_R_FULL);
  const S = renderSphere(rb, fast);
  const pad = (S / (rb * 2)) * R;
  c.imageSmoothingEnabled = true;
  c.drawImage(spCanvas!, 0, 0, S, S, cx - pad, cy - pad, pad * 2, pad * 2);

  // Proiecteaza locurile si bazele vizibile
  const siteMap = new Map<string, ProjSite>();
  const baseSiteSet = new Set<string>();
  const visSites: ProjSite[] = [];
  const visBases: ProjBase[] = [];
  hits = [];

  for (let i = 0; i < data.bases.length; i++) {
    const o = data.bases[i];
    const p = scr(vec(o.lon, o.lat));
    if (p[2] < 0.02) continue;
    if (o.site != null) baseSiteSet.add(o.site);
    const key = 'b:' + o.id;
    visBases.push({ o, key, x: p[0], y: p[1], z: p[2] });
  }

  for (let i = 0; i < data.sites.length; i++) {
    const o = data.sites[i];
    const p = scr(vec(o.lon, o.lat));
    const rec = { o, key: 's:' + o.k, x: p[0], y: p[1], z: p[2] };
    siteMap.set(o.k, rec);
    if (p[2] < 0.02) continue;
    visSites.push(rec);
  }

  // Arcele misiunilor de la Pamant la locurile vizibile
  drawMissions(c, earth, siteMap);

  // Locuri
  for (let i = 0; i < visSites.length; i++) {
    const s = visSites[i];
    const hasBase = baseSiteSet.has(s.o.k);
    drawSite(c, s, data.sel === s.key, hov === s.key, hasBase);
    hits.push({ key: s.key, x: s.x, y: s.y, prio: hasBase ? 0 : 1 });
  }

  // Bazele peste locuri
  for (let i = 0; i < visBases.length; i++) {
    const b = visBases[i];
    drawBase(c, b, data.sel === b.key, hov === b.key);
    hits.push({ key: b.key, x: b.x, y: b.y, prio: 2 });
  }

  // Rezerva casetele markerelor ca etichetele sa nu se suprapuna peste ele
  const occ: Rect[] = [];
  const labelItems: LabelItem[] = [];
  for (let i = 0; i < visBases.length; i++) {
    const b = visBases[i];
    const m: Partial<SpatiuMod> = b.o.mod || {};
    const score = (+m.loc! || 0) + (+m.ene! || 0) + (+m.ghe! || 0) + (+m.met! || 0) + (+m.hel! || 0) + (+m.lab! || 0);
    const padR = R >= 145 ? 16 : 11;
    occ.push([b.x - padR, b.y - padR, b.x + padR, b.y + padR]);
    labelItems.push({
      n: b.o.n, x: b.x, y: b.y, offY: R >= 145 ? 25 : 20, offX: padR + 2,
      sel: data.sel === b.key,
      prio: (data.sel === b.key ? 1000 : hov === b.key ? 500 : 200) + score
    });
  }
  for (let i = 0; i < visSites.length; i++) {
    const s = visSites[i];
    const hasBase = baseSiteSet.has(s.o.k);
    if (!hasBase) occ.push([s.x - 10, s.y - 10, s.x + 10, s.y + 10]);
    if (hasBase && data.sel !== s.key && hov !== s.key) continue;
    labelItems.push({
      n: s.o.n, x: s.x, y: s.y, offY: 19, offX: 11,
      sel: data.sel === s.key,
      prio: (data.sel === s.key ? 950 : hov === s.key ? 450 : s.o.known ? 100 : 50)
    });
  }
  labelItems.sort((a, b) => b.prio - a.prio);
  drawLabels(c, labelItems, occ);
};

const need = () => {
  if (!raf && box && box.isConnected) raf = requestAnimationFrame(draw);
};

const hitAt = (x: number, y: number, tol: number) => {
  let best: string | null = null;
  let bestD = tol;
  let bestP = -1;
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    const d = Math.hypot(h.x - x, h.y - y);
    if (d <= tol && (h.prio > bestP || (h.prio === bestP && d < bestD))) {
      best = h.key;
      bestD = d;
      bestP = h.prio;
    }
  }
  return best;
};

const size = (force?: number) => {
  if (!box || !cv) return;
  const w = box.clientWidth;
  if (!w) return;
  const h = Math.round(Math.min(w * 0.8, 440));
  const d = Math.min(2, window.devicePixelRatio || 1);
  if (!force && w === W && h === H && d === dpr) return;
  W = w;
  H = h;
  dpr = d;
  cv.style.height = h + 'px';
  cv.width = Math.round(w * d);
  cv.height = Math.round(h * d);
  need();
};

const stopAnim = () => {
  if (fr) { cancelAnimationFrame(fr); fr = 0; }
  if (wt) { clearTimeout(wt); wt = 0; }
  fly = 0;
  mov = 0;
};

const bindEvents = () => {
  if (bound || !cv) return;
  bound = true;
  const P = new Map<number, [number, number]>();
  let mv = 0;
  let lastDist: number | null = null;

  cv.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    stopAnim();
    V.k *= Math.exp(-e.deltaY * 0.008);
    norm();
    mov = 1;
    wt = setTimeout(() => {
      wt = 0;
      mov = 0;
      need();
    }, 140);
    need();
  }, { passive: false });

  cv.addEventListener('pointerdown', e => {
    stopAnim();
    try { cv!.setPointerCapture(e.pointerId); } catch {}
    P.set(e.pointerId, [e.clientX, e.clientY]);
    mv = P.size > 1 ? 99 : 0;
    lastDist = null;
  });

  cv.addEventListener('pointermove', e => {
    const r = cv!.getBoundingClientRect();
    if (!P.has(e.pointerId)) {
      if (e.pointerType !== 'mouse') return;
      const key = hitAt(e.clientX - r.left, e.clientY - r.top, HIT_MOUSE);
      cv!.style.cursor = key ? 'pointer' : 'grab';
      if (key !== hov) { hov = key; need(); }
      const tip = document.getElementById('tip');
      if (tip) {
        const html = key ? tipCb(key) : '';
        if (key && html) {
          tip.innerHTML = html;
          tip.classList.add('on');
          tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 16)) + 'px';
          tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px';
        } else {
          tip.classList.remove('on');
        }
      }
      return;
    }

    const prev = P.get(e.pointerId)!;
    if (P.size === 1) {
      const dx = e.clientX - prev[0];
      const dy = e.clientY - prev[1];
      mv += Math.abs(dx) + Math.abs(dy);
      if (mv > 5) {
        mov = 1;
        hov = null;
        cv!.style.cursor = 'grabbing';
        hideTip();
        const a = 57.29578 / Math.max(60, R);
        V.l -= dx * a / Math.max(0.35, Math.cos(V.f * RD));
        V.f += dy * a;
        norm();
        need();
      }
    }
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) {
      const pts = [...P.values()];
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      if (lastDist) {
        mov = 1;
        V.k *= d / lastDist;
        norm();
        need();
      }
      lastDist = d;
    }
  });

  const up = (e: PointerEvent) => {
    if (!P.delete(e.pointerId)) return;
    lastDist = null;
    if (P.size) return;
    cv!.style.cursor = 'grab';
    if (e.type === 'pointerup' && mv <= 5) {
      const r = cv!.getBoundingClientRect();
      const tol = e.pointerType === 'mouse' ? HIT_MOUSE : HIT_TOUCH;
      const key = hitAt(e.clientX - r.left, e.clientY - r.top, tol);
      hideTip();
      if (key) pickCb(key);
    }
    mov = 0;
    need();
  };

  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => {
    if (!P.size) {
      hideTip();
      if (hov) { hov = null; need(); }
    }
  });
};

// ---------- API public ----------
export const mount = (el: HTMLElement | null, opts: MountOpts = {}) => {
  pickCb = opts.pick || (() => {});
  tipCb = opts.tip || (() => '');
  if (!cv) {
    cv = document.createElement('canvas');
    ctx = cv.getContext('2d');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'Luna, cu bazele și locurile explorate');
    cv.style.width = '100%';
    cv.style.display = 'block';
    cv.style.touchAction = 'pan-y';
    cv.style.cursor = 'grab';
    bindEvents();
    document.fonts?.ready.then(() => {
      for (const k in lw) delete lw[k];
      need();
    });
  }
  const changed = box !== el;
  if (ro && (changed || !el)) {
    ro.disconnect();
    ro = null;
  }
  box = el;
  if (!box) return;
  if (cv.parentNode !== box) box.appendChild(cv);
  if (!ro && typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => size());
    ro.observe(box);
  }
  size(1);
  need();
};

export const set = (next: Partial<LunaData> | null | undefined) => {
  if (!next) return;
  data = {
    sites: Array.isArray(next.sites) ? next.sites : [],
    bases: Array.isArray(next.bases) ? next.bases : [],
    ms: Array.isArray(next.ms) ? next.ms : [],
    sel: next.sel ?? null
  };
  need();
};

export const goTo = (lat: number, lon: number) => {
  stopAnim();
  const tl = ((+lon + 540) % 360) - 180;
  const tf = cl(+lat || 0, -84, 84);
  const ak = V.k, tk = +lat < -80 ? 2.3 : Math.min(V.k, 1.3); // la pol locurile stau înghesuite
  if (RM() || document.hidden || !box || !box.isConnected) {
    V.l = tl;
    V.f = tf;
    V.k = tk;
    norm();
    need();
    return;
  }
  const al = V.l;
  const af = V.f;
  let dl = tl - al;
  dl -= Math.round(dl / 360) * 360;
  fly = 1;
  const t0 = performance.now();
  const step = (t: number) => {
    const k = cl((t - t0) / 700, 0, 1);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    V.l = al + dl * e;
    V.f = af + (tf - af) * e;
    V.k = ak + (tk - ak) * e;
    norm();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    draw();
    if (k < 1) {
      fr = requestAnimationFrame(step);
    } else {
      fr = 0;
      fly = 0;
      need();
    }
  };
  fr = requestAnimationFrame(step);
};

export const stop = () => {
  stopAnim();
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  if (ro) { ro.disconnect(); ro = null; }
  hideTip();
};
