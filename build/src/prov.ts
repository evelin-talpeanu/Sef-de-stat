// MODUL prov.js
import {D, IDS, clamp, sum, hash, rnd, pick, nf, M, pc, N, V, key, rel, addRel, why, near, dist, dateOf, devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as FR from './front';
import P0 from './prov.json';
import type {GameState,Id,Month,Nums,Ev,World,Mine,SocReg,ProvInd,ProvEff,ProvState} from './types';

type PolK = 'cu' | 're';
type Pol = Record<PolK, number>;
type Share = [string, number];
type RawProv = [string, number, number, number, number, Share[], Share[]];
interface ProvMeta {k: string; from: Id; idx: number; n: string; lon: number; lat: number; p0: number; g0: number; cu: Share[]; re: Share[]}
interface ProvCache {meta: Record<string, ProvMeta>; byFrom: Record<Id, string[]>; byCu: Record<string, string[]>; mainCu0: Record<Id, string>; mainR0: Record<Id, string>; capK: Record<Id, string>; pol0: Record<Id, Pol>}
interface ProvRow {k: string; n: string; lon: number; lat: number; pop: number; gdp: number; ps: number; gs: number; cu: Share[]; re: Share[]; from: Id; home: boolean; un: number; occ: number; by: Id | null; acc: number; reg: number; clm: number}
interface ProvEvQ {k: string; p: string; o?: Id; un?: number; c?: Id; cu?: string; re?: string}

const r1 = (x: any): number => Math.round((Number.isFinite(+x) ? +x : 0) * 10) / 10;
const r3 = (x: any): number => Math.round((Number.isFinite(+x) ? +x : 0) * 1000) / 1000;
const nz0 = (x: number): number => Math.abs(x) < 1e-9 ? 0 : x;
const R = Math.PI / 180;
const alive = (s: GameState, id: Id | null | undefined): id is Id => !!(id && D[id] && s?.C?.[id] && !s.C[id].dead);
const hdist = (lo1: number, la1: number, lo2: number, la2: number): number => 6371 * Math.acos(clamp(
  Math.sin(la1 * R) * Math.sin(la2 * R) +
  Math.cos(la1 * R) * Math.cos(la2 * R) * Math.cos((lo1 - lo2) * R),
  -1, 1
));

// restul necunoscut dintr-o provincie; stă mereu la urmă
const OTH = 'alte popoare', byP = (a: Share, b: Share): number => ((a[0] === OTH) as unknown as number) - ((b[0] === OTH) as unknown as number) || b[1] - a[1];
export const RELN: Record<string, string> = {
  ort: 'ortodocși',
  cat: 'catolici',
  pro: 'protestanți',
  sun: 'musulmani suniți',
  sii: 'musulmani șiiți',
  hin: 'hinduși',
  bud: 'budiști',
  jud: 'evrei',
  tra: 'credințe tradiționale',
  nea: 'fără religie',
  alt: 'alte religii'
};

export const POLC = [
  {
    n: 'O singură limbă în școli și instituții',
    d: 'Simplifică administrația și accelerează asimilarea lentă, dar crește tensiunea în provinciile cu minorități și răcește relațiile externe.'
  },
  {
    n: 'Limba statului, cu excepții locale',
    d: 'Păstrează o limbă principală cu servicii locale acolo unde sunt minorități mari, cu cost bugetar nul și tensiuni moderate.'
  },
  {
    n: 'Drepturi pentru minorități',
    d: 'Garantează școli și reprezentare locală în limbile minorităților: scade nemulțumirea și ajută relațiile externe, dar poate nemulțumi conservatorii.'
  },
  {
    n: 'Mai multe limbi oficiale',
    d: 'Oferă statut egal limbilor principale: reduce mult tensiunea regională, dar adaugă 0,12% din PIB la cheltuieli și nemulțumește conservatorii.'
  }
];

export const POLR = [
  {
    n: 'Religie de stat, celelalte restricționate',
    d: 'Sprijină identitatea tradițională și conservatorii, dar crește tensiunea în provinciile cu alte confesiuni și răcește relațiile cu democrațiile.'
  },
  {
    n: 'Religie favorizată',
    d: 'Acordă rol simbolic confesiunii majoritare și libertate celorlalte culte: echilibru moderat, cu nemulțumiri limitate.'
  },
  {
    n: 'Toate cultele la fel',
    d: 'Tratează egal toate confesiunile: reduce disputele religioase și sprijină relațiile externe, dar poate nemulțumi conservatorii.'
  },
  {
    n: 'Stat laic strict',
    d: 'Separă ferm statul de culte în școli și instituții: reduce fricțiunile pe termen lung, fără cost bugetar, dar nemulțumește credincioșii tradiționali.'
  }
];

const POL_KNOWN: Record<Id, Pol> = {
  FRA: {cu: 0, re: 3}, CHE: {cu: 3, re: 2}, BEL: {cu: 3, re: 2}, CAN: {cu: 3, re: 2},
  IND: {cu: 3, re: 2}, IRN: {cu: 1, re: 0}, SAU: {cu: 0, re: 0}, TUR: {cu: 1, re: 1},
  ROU: {cu: 2, re: 1}, ESP: {cu: 3, re: 2}, GBR: {cu: 2, re: 1}, CHN: {cu: 1, re: 0},
  USA: {cu: 2, re: 2}, DEU: {cu: 2, re: 2}, RUS: {cu: 2, re: 1}, ISR: {cu: 1, re: 1},
  PAK: {cu: 1, re: 0}, EGY: {cu: 0, re: 0}, JPN: {cu: 0, re: 2}, KOR: {cu: 0, re: 2},
  POL: {cu: 1, re: 1}, HUN: {cu: 1, re: 1}, FIN: {cu: 3, re: 1}, ZAF: {cu: 3, re: 2},
  NGA: {cu: 2, re: 2}, GRC: {cu: 0, re: 1}, ITA: {cu: 1, re: 2}, UKR: {cu: 1, re: 2},
  MEX: {cu: 1, re: 3}, CUB: {cu: 0, re: 3}, PRK: {cu: 0, re: 0}, VNM: {cu: 1, re: 0},
  IDN: {cu: 2, re: 1}, MYS: {cu: 1, re: 0}, SWE: {cu: 2, re: 2}, NOR: {cu: 2, re: 1},
  DNK: {cu: 1, re: 1}, NLD: {cu: 2, re: 2}, AUT: {cu: 2, re: 2}, BRA: {cu: 1, re: 2},
  ARG: {cu: 1, re: 1}, AUS: {cu: 2, re: 2}, NZL: {cu: 3, re: 2}, SGP: {cu: 3, re: 2},
  AFG: {cu: 1, re: 0}, IRQ: {cu: 2, re: 1}, SYR: {cu: 1, re: 1}, DZA: {cu: 1, re: 0},
  MAR: {cu: 1, re: 0}, ETH: {cu: 3, re: 2}, KAZ: {cu: 2, re: 2}, BLR: {cu: 2, re: 1}
};

// Cache static construit o singură dată din P0 și D (fără stare)
let CACHE: ProvCache | null = null;
const initCache = (): ProvCache => {
  if (CACHE) return CACHE;
  const meta: Record<string, ProvMeta> = {}, byFrom: Record<Id, string[]> = {}, byCu: Record<string, string[]> = {}, mainCu0: Record<Id, string> = {}, mainR0: Record<Id, string> = {}, capK: Record<Id, string> = {}, pol0: Record<Id, Pol> = {};
  const src = (P0 && typeof P0 === 'object' ? P0 : {}) as unknown as Record<Id, RawProv[]>;
  for (const id of IDS) {
    const d: Partial<World> = D[id] || {};
    const raw: RawProv[] = Array.isArray(src[id]) && src[id].length
      ? src[id]
      : [[d.cap || d.n || id, d.ll?.[1] || 0, d.ll?.[0] || 0, 100, 100, [[d.n || id, 100]], [['alt', 100]]]];
    const rows = raw.map((x, i) => {
      const k = id + '.' + i;
      const n = String(x?.[0] || d.cap || id);
      const lon = Number.isFinite(+x?.[1]) ? +x[1] : (d.ll?.[1] || 0);
      const lat = Number.isFinite(+x?.[2]) ? +x[2] : (d.ll?.[0] || 0);
      const pRaw = Math.max(0.01, Number.isFinite(+x?.[3]) ? +x[3] : 1);
      const gRaw = Math.max(0.01, Number.isFinite(+x?.[4]) ? +x[4] : 1);
      const cuArr: Share[] = Array.isArray(x?.[5]) && x[5].length
        ? x[5].filter(q => Array.isArray(q) && q[0] != null && +q[1] > 0).map(q => [String(q[0]), +q[1]] as Share)
        : [[d.n || id, 100]];
      const reArr: Share[] = Array.isArray(x?.[6]) && x[6].length
        ? x[6].filter(q => Array.isArray(q) && q[0] != null && +q[1] > 0).map(q => [String(q[0]), +q[1]] as Share)
        : [['alt', 100]];
      const cuS = sum(cuArr, q => q[1]) || 100;
      if (cuS < 97.5) cuArr.push([OTH, 100 - cuS]);
      const reS = sum(reArr, q => q[1]) || 100;
      if (reS < 97.5) { const a = reArr.find(q => q[0] === 'alt'); if (a) a[1] += 100 - reS; else reArr.push(['alt', 100 - reS]); }
      const cuZ = sum(cuArr, q => q[1]) || 100;
      const reZ = sum(reArr, q => q[1]) || 100;
      const cu = cuArr.map(([a, b]) => [a, r1(b * 100 / cuZ)] as Share).sort(byP);
      const re = reArr.map(([a, b]) => [a, r1(b * 100 / reZ)] as Share).sort((a, b) => b[1] - a[1]);
      return {k, from: id, idx: i, n, lon, lat, pRaw, gRaw, cu, re};
    });
    const pSum = sum(rows, x => x.pRaw) || 1;
    const gSum = sum(rows, x => x.gRaw) || 1;
    const cuTot: Nums = {}, reTot: Nums = {};
    let bestCap = rows[0].k, bestD = 1e9;
    const clat = d.ll?.[0] || 0, clon = d.ll?.[1] || 0;
    const ks: string[] = [];
    for (const x of rows) {
      const p0 = x.pRaw / pSum;
      const g0 = x.gRaw / gSum;
      const obj = {k: x.k, from: id, idx: x.idx, n: x.n, lon: x.lon, lat: x.lat, p0, g0, cu: x.cu, re: x.re};
      meta[x.k] = obj;
      ks.push(x.k);
      const dd = hdist(x.lon, x.lat, clon, clat);
      if (dd < bestD) { bestD = dd; bestCap = x.k; }
      for (const [nm, pc_] of x.cu) {
        cuTot[nm] = (cuTot[nm] || 0) + p0 * pc_;
        if (pc_ >= 10 && nm !== OTH) (byCu[nm] ??= []).push(x.k);
      }
      for (const [rk, pc_] of x.re) {
        reTot[rk] = (reTot[rk] || 0) + p0 * pc_;
      }
    }
    byFrom[id] = ks;
    capK[id] = bestCap;
    const cuList = Object.entries(cuTot).sort(byP);
    const reList = Object.entries(reTot).sort((a, b) => b[1] - a[1]);
    mainCu0[id] = cuList[0]?.[0] || d.n || id;
    mainR0[id] = reList[0]?.[0] || 'alt';
    if (POL_KNOWN[id]) {
      pol0[id] = {cu: POL_KNOWN[id].cu, re: POL_KNOWN[id].re};
    } else {
      const gov = d.gov || 'dem';
      const mainCPct = cuList[0]?.[1] || 100;
      const mainRPct = reList[0]?.[1] || 100;
      const fracC = clamp(1 - sum(cuList, q => (q[1] / 100) ** 2), 0, 1);
      let cu = 1;
      if (fracC > 0.55 && gov === 'dem') cu = 3;
      else if (mainCPct < 78) cu = gov === 'dem' ? 2 : 1;
      else cu = gov === 'dem' ? 2 : gov === 'hyb' ? 1 : 0;
      let re = 1;
      const mR = mainR0[id];
      if (gov === 'mon' && (d.r === 'mena' || ((mR === 'sun' || mR === 'sii') && mainRPct > 65))) re = 0;
      else if (gov === 'aut' && mR === 'nea' && mainRPct > 40) re = 0;
      else if (gov === 'aut') re = ((mR === 'sun' || mR === 'sii') && mainRPct > 60) ? 0 : 1;
      else if (gov === 'dem') re = (mainRPct > 75 && (d.r === 'eur' || d.r === 'lat')) ? 1 : 2;
      else re = 1;
      pol0[id] = {cu, re};
    }
  }
  CACHE = {meta, byFrom, byCu, mainCu0, mainR0, capK, pol0};
  return CACHE;
};

const metaOf = (k: string | null | undefined): ProvMeta | null => (k && initCache().meta[k]) || null;
const getP = (s: GameState): ProvState | null => (s && s.p9 && typeof s.p9 === 'object') ? s.p9 : null;
const addLog = (p: ProvState, m: Month, t: string) => {
  if (!Array.isArray(p.lg)) p.lg = [];
  p.lg.unshift({m, t});
  if (p.lg.length > 12) p.lg.length = 12;
};

export const startPol = (id: Id): Pol => {
  const c = initCache();
  const x = c.pol0[id];
  return x ? {cu: x.cu, re: x.re} : {cu: 1, re: 1};
};

export const capKey = (id: Id): string => initCache().capK[id];
export const origin = (k: string | null | undefined): Id => typeof k === 'string' ? k.split('.')[0] : '';
export const name = (k: string | null | undefined): string => metaOf(k)?.n || String(k || '');

export const owner = (s: GameState, k: string): Id | null => {
  const m = metaOf(k);
  if (!m) return null;
  const p = getP(s);
  if (p?.ind && p.ind[k]) return 'ind';
  if (p?.ow && k in p.ow) return p.ow[k];
  return m.from;
};

const ownedKeys = (s: GameState, id: Id): string[] => {
  const c = initCache();
  const p = getP(s);
  const out: string[] = [];
  const base = c.byFrom[id] || [];
  for (let i = 0; i < base.length; i++) {
    const k = base[i];
    if (p?.ind?.[k]) continue;
    if (p?.ow && k in p.ow) {
      if (p.ow[k] === id) out.push(k);
    } else {
      out.push(k);
    }
  }
  if (p?.ow) {
    for (const k in p.ow) {
      if (p.ow[k] === id && origin(k) !== id && !p.ind?.[k] && c.meta[k]) {
        out.push(k);
      }
    }
  }
  return out;
};

const polOf = (s: GameState, id: Id): Pol => {
  if (id === s?.me) {
    const p = getP(s);
    if (p && Number.isInteger(p.cu) && Number.isInteger(p.re)) return {cu: p.cu, re: p.re};
  }
  return startPol(id);
};

const shiftList = (base: Share[], target: string, amount: number): Share[] => {
  if (!(amount > 0) || !target) return base.map(x => [x[0], x[1]] as Share);
  let minTot = 0;
  let hasT = false;
  for (let i = 0; i < base.length; i++) {
    if (base[i][0] === target) hasT = true;
    else minTot += base[i][1];
  }
  if (minTot <= 0.1) return base.map(x => [x[0], x[1]] as Share);
  const mv = Math.min(amount, minTot);
  const ratio = mv / minTot;
  const out: Share[] = [];
  let added = 0;
  for (let i = 0; i < base.length; i++) {
    const [nm, v] = base[i];
    if (nm === target) {
      out.push([nm, r1(v + mv)]);
      added = 1;
    } else {
      const nv = r1(v * (1 - ratio));
      if (nv >= 0.1) out.push([nm, nv]);
    }
  }
  if (!added && hasT === false) out.push([target, r1(mv)]);
  out.sort(byP);
  return out;
};

const accOf = (cuList: Share[], mainCu: string, polCu: number): number => {
  let acc = 0;
  for (let i = 0; i < cuList.length; i++) {
    const [nm, v] = cuList[i];
    if (nm === mainCu) acc += v;
    else if (polCu === 3) acc += v * (v >= 15 ? 1 : 0.78);
    else if (polCu === 2) acc += v * (v >= 20 ? 0.85 : 0.65);
    else if (polCu === 1) acc += v * (v >= 30 ? 0.55 : 0.35);
  }
  return r1(clamp(acc, 0, 100));
};

const regMatch = (s: GameState, id: Id, pName: string): number => {
  if (id !== s?.me) return -1;
  const L = s?.gv?.rg;
  if (!Array.isArray(L) || !L.length) return -1;
  for (let i = 0; i < L.length; i++) {
    if (L[i] && !L[i].out && L[i].n === pName) return i;
  }
  const low = pName.trim().toLowerCase();
  for (let i = 0; i < L.length; i++) {
    if (L[i] && !L[i].out && String(L[i].n || '').trim().toLowerCase() === low) return i;
  }
  return -1;
};

const baseWeight = (p: ProvState | null, m: ProvMeta): [number, number] => {
  const w = p?.w?.[m.k];
  if (Array.isArray(w) && Number.isFinite(+w[0]) && Number.isFinite(+w[1]) && +w[0] > 0 && +w[1] > 0) {
    return [+w[0], +w[1]];
  }
  const d: Partial<World> = D[m.from] || {};
  return [
    Math.max(0.0001, m.p0 * Math.max(0.01, d.pop || 1)),
    Math.max(0.0001, m.g0 * Math.max(0.05, d.gdp || 0.05))
  ];
};

const unrestTarget = (s: GameState, id: Id, pv: ProvRow, polCu: number, polRe: number): number => {
  const c = (s.C[id] || {}) as Partial<Mine>;
  const unacc = clamp(1 - pv.acc / 100, 0, 1);
  let mainR = initCache().mainR0[id] || 'alt';
  let minR = 0;
  for (let i = 0; i < pv.re.length; i++) {
    if (pv.re[i][0] !== mainR) minR += pv.re[i][1] / 100;
  }
  const relEco = pv.gs / Math.max(0.001, pv.ps);
  const p = getP(s);
  const hasAut = !!(p?.au?.[pv.k]);
  let t = 4;
  t += unacc * ([48, 30, 14, 8][polCu] ?? 20);
  t += minR * ([22, 8, 2, 10][polRe] ?? 6);
  if (!pv.home) t += hasAut ? 8 : 26;
  if (relEco < 0.85) t += clamp((0.85 - relEco) * 28, 0, 18);
  if (id === s.me && Number.isFinite(c.un)) t += Math.max(0, c.un! - 6) * 0.8;
  t += Math.max(0, 50 - (Number.isFinite(c.st) ? c.st! : 50)) * 0.35;
  if (G.atWar(s, id)) t += pv.occ > 0 ? 18 : 6;
  if (pv.reg >= 0 && s.gv?.rg?.[pv.reg]) {
    const rg = s.gv!.rg[pv.reg];
    t += Math.max(0, (rg.sup || 0) - 25) * 0.25 - (rg.au || 0) * 5;
  }
  if (hasAut) t -= 14;
  if (p?.cd?.['inv_' + pv.k]! > s.m) t -= 6;
  return r1(clamp(t, 0, 100));
};

// Lista internă fără apel la FR.occ (evită recursivitatea)
const rawProvList = (s: GameState, id: Id): ProvRow[] => {
  if (!alive(s, id)) return [];
  const ks = ownedKeys(s, id);
  if (!ks.length) return [];
  const cache = initCache();
  const p = getP(s);
  const totPop = Math.max(0.0001, Number.isFinite(s.C[id].pop) ? s.C[id].pop : (D[id]?.pop || 0.01));
  const totGdp = Math.max(0.001, Number.isFinite(s.C[id].gdp) ? s.C[id].gdp : (D[id]?.gdp || 0.05));
  const {cu: polCu, re: polRe} = polOf(s, id);
  const mainCu = cache.mainCu0[id] || N(id);
  const mainR = cache.mainR0[id] || 'alt';
  const rows: {m: ProvMeta; wp: number; wg: number}[] = new Array(ks.length);
  let wpSum = 0, wgSum = 0;
  for (let i = 0; i < ks.length; i++) {
    const m = cache.meta[ks[i]];
    const [wp, wg] = baseWeight(p, m);
    wpSum += wp;
    wgSum += wg;
    rows[i] = {m, wp, wg};
  }
  wpSum = wpSum || 1;
  wgSum = wgSum || 1;
  const out: ProvRow[] = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const {m, wp, wg} = rows[i];
    const ps = wp / wpSum;
    const gs = wg / wgSum;
    const sh = clamp(p?.sh?.[m.k] || 0, 0, 40);
    const cu = sh > 0 ? shiftList(m.cu, mainCu, sh) : m.cu.map(x => [x[0], x[1]] as Share);
    const re = sh > 0 ? shiftList(m.re, mainR, sh * 0.35) : m.re.map(x => [x[0], x[1]] as Share);
    const acc = accOf(cu, mainCu, polCu);
    const reg = regMatch(s, id, m.n);
    const pv: ProvRow = {
      k: m.k,
      n: m.n,
      lon: m.lon,
      lat: m.lat,
      pop: ps * totPop,
      gdp: gs * totGdp,
      ps,
      gs,
      cu,
      re,
      from: m.from,
      home: m.from === id,
      un: 0,
      occ: 0,
      by: null,
      acc,
      reg,
      clm: p?.clm?.[m.k] != null ? 1 : 0
    };
    pv.un = (p?.un && Number.isFinite(p.un[m.k]))
      ? r1(clamp(p.un[m.k], 0, 100))
      : unrestTarget(s, id, pv, polCu, polRe);
    out[i] = pv;
  }
  return out;
};

const pickOccFromList = (s: GameState, list: ProvRow[], q: number, winner: Id): string[] => {
  if (!list.length || !(q > 0)) return [];
  const p = getP(s);
  const winList = alive(s, winner) ? rawProvList(s, winner) : [];
  const wll = D[winner]?.ll || [0, 0];
  const scored = list.map(x => {
    let d = 1e9;
    if (winList.length) {
      for (let i = 0; i < winList.length; i++) {
        const dd = hdist(x.lon, x.lat, winList[i].lon, winList[i].lat);
        if (dd < d) d = dd;
      }
    } else {
      d = hdist(x.lon, x.lat, wll[1], wll[0]);
    }
    const clm = winner === s?.me && p?.clm?.[x.k] != null ? 1 : 0;
    return {k: x.k, ps: x.ps, d, clm};
  });
  scored.sort((a, b) => (b.clm - a.clm) || (a.d - b.d) || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
  if (q < 0.04 && scored[0].ps > q * 3) return [];
  const maxN = q >= 0.9 ? scored.length : Math.max(0, scored.length - 1);
  if (maxN <= 0) return [];
  let cum = 0;
  let best = [scored[0].k];
  let bestDiff = Math.abs(scored[0].ps - q);
  cum = scored[0].ps;
  for (let i = 1; i < maxN; i++) {
    const nextCum = cum + scored[i].ps;
    const diff = Math.abs(nextCum - q);
    if (diff < bestDiff) {
      bestDiff = diff;
      cum = nextCum;
      best.push(scored[i].k);
    } else {
      break;
    }
  }
  return best;
};

export const pickOcc = (s: GameState, loser: Id, q: number, winner: Id): string[] => {
  if (!alive(s, loser) || !(q > 0)) return [];
  return pickOccFromList(s, rawProvList(s, loser), q, winner);
};

export const all = (s: GameState, id: Id): ProvRow[] => {
  const list = rawProvList(s, id);
  if (!list.length) return list;
  const wars = s?.wars;
  if (Array.isArray(wars) && wars.length) {
    for (let i = 0; i < wars.length; i++) {
      const o = FR.occ(s, wars[i]);
      if (!o || o.id !== id || !(o.q > 0)) continue;
      const ks = pickOccFromList(s, list, o.q, o.by);
      if (ks.length) {
        const set = new Set(ks);
        for (let j = 0; j < list.length; j++) {
          if (set.has(list[j].k) && list[j].occ < 1) {
            list[j].occ = 1;
            list[j].by = o.by;
          }
        }
      } else {
        const wll = D[o.by]?.ll || [0, 0];
        let best = list[0], bd = 1e9;
        for (let j = 0; j < list.length; j++) {
          const dd = hdist(list[j].lon, list[j].lat, wll[1], wll[0]);
          if (dd < bd) { bd = dd; best = list[j]; }
        }
        const part = r3(clamp(o.q / Math.max(0.01, best.ps), 0, 1));
        if (part > best.occ) { best.occ = part; best.by = o.by; }
      }
    }
  }
  return list;
};

export const one = (s: GameState, k: string): ProvRow | null => {
  const m = metaOf(k);
  if (!m) return null;
  const own = owner(s, k);
  if (own === 'ind') {
    const x: Partial<ProvInd> = getP(s)?.ind?.[k] || {};
    return {
      k: m.k, n: m.n, lon: m.lon, lat: m.lat,
      pop: x.pop || 0, gdp: x.gdp || 0, ps: 1, gs: 1,
      cu: m.cu.map(q => [q[0], q[1]] as Share), re: m.re.map(q => [q[0], q[1]] as Share),
      from: m.from, home: false, un: 0, occ: 0, by: null, acc: 100, reg: -1, clm: 0
    };
  }
  const L = all(s, own!);
  for (let i = 0; i < L.length; i++) if (L[i].k === k) return L[i];
  return null;
};

export const mix = (s: GameState, id: Id) => {
  const list = rawProvList(s, id);
  if (!list.length) {
    const c = initCache();
    return {cu: [] as Share[], re: [] as Share[], main: c.mainCu0[id] || '', mainR: c.mainR0[id] || 'alt', acc: 100, min: 0, frac: 0};
  }
  const cuM: Nums = {}, reM: Nums = {};
  let accW = 0;
  for (let i = 0; i < list.length; i++) {
    const pv = list[i];
    accW += pv.ps * pv.acc;
    for (let j = 0; j < pv.cu.length; j++) {
      cuM[pv.cu[j][0]] = (cuM[pv.cu[j][0]] || 0) + pv.ps * pv.cu[j][1];
    }
    for (let j = 0; j < pv.re.length; j++) {
      reM[pv.re[j][0]] = (reM[pv.re[j][0]] || 0) + pv.ps * pv.re[j][1];
    }
  }
  const cu = Object.entries(cuM).map(([a, b]) => [a, r1(b)] as Share).sort(byP);
  const re = Object.entries(reM).map(([a, b]) => [a, r1(b)] as Share).sort((a, b) => b[1] - a[1]);
  const main = cu[0]?.[0] || initCache().mainCu0[id] || N(id);
  const mainR = re[0]?.[0] || initCache().mainR0[id] || 'alt';
  const frac = r3(clamp(1 - sum(cu, x => (x[1] / 100) ** 2), 0, 1));
  return {
    cu,
    re,
    main,
    mainR,
    acc: r1(clamp(accW, 0, 100)),
    min: r1(clamp(100 - (cu[0]?.[1] || 100), 0, 100)),
    frac
  };
};

// Efecte brute (PURE), apoi eff(s) scade b0 ca la 1 ianuarie 2027 să fie exact 0
const effRaw = (s: GameState): ProvEff => {
  const list = rawProvList(s, s?.me);
  if (!list.length) return {g: 0, st: 0, inf: 0, exp: 0, rev: 0, mig: 0, m: {}};
  const {cu, re} = polOf(s, s.me);
  let unW = 0, unacc = 0;
  for (let i = 0; i < list.length; i++) {
    unW += list[i].ps * Math.max(0, list[i].un - 20) / 80;
    unacc += list[i].ps * (100 - list[i].acc) / 100;
  }
  const st = -clamp(unW * 12 + unacc * 2.5, 0, 9);
  const g = -clamp(unW * 0.8 + unacc * 0.15, 0, 0.6);
  const exp = cu === 3 ? 0.12 : 0;
  const mig = clamp(([0, -0.05, 0.15, 0.25][cu] || 0) + ([-0.2, 0.05, 0.15, 0.05][re] || 0) - unW * 1.1, -0.8, 0.3);
  const m: Nums = {};
  if (unW > 0.2) m.nat = r3(-clamp(unW * 0.8, 0, 1.5));
  return {g: r3(g), st: r3(st), inf: 0, exp: r3(exp), rev: 0, mig: r3(mig), m};
};

export const ensure = (s: GameState): ProvState => {
  if (!s) return null as unknown as ProvState;
  if (!s.p9 || typeof s.p9 !== 'object') {
    const sp = startPol(s.me);
    s.p9 = {
      v: 1,
      ow: {},
      w: {},
      un: {},
      ind: {},
      cu: sp.cu,
      re: sp.re,
      sh: {},
      cd: {},
      clm: {},
      au: {},
      hi: {},
      b0: null,
      lg: []
    };
  }
  const p = s.p9;
  p.v = 1;
  if (!p.ow || typeof p.ow !== 'object') p.ow = {};
  if (!p.w || typeof p.w !== 'object') p.w = {};
  if (!p.un || typeof p.un !== 'object') p.un = {};
  if (!p.ind || typeof p.ind !== 'object') p.ind = {};
  if (!p.sh || typeof p.sh !== 'object') p.sh = {};
  if (!p.cd || typeof p.cd !== 'object') p.cd = {};
  if (!p.clm || typeof p.clm !== 'object') p.clm = {};
  if (!p.au || typeof p.au !== 'object') p.au = {};
  if (!p.hi || typeof p.hi !== 'object') p.hi = {};
  if (!Array.isArray(p.lg)) p.lg = [];
  if (!Number.isInteger(p.cu) || p.cu < 0 || p.cu > 3) p.cu = startPol(s.me).cu;
  if (!Number.isInteger(p.re) || p.re < 0 || p.re > 3) p.re = startPol(s.me).re;
  if (!p.b0 || typeof p.b0 !== 'object') p.b0 = effRaw(s);
  return p;
};

export const eff = (s: GameState): ProvEff => {
  const p = getP(s);
  if (!p?.b0) return {g: 0, st: 0, inf: 0, exp: 0, rev: 0, mig: 0, m: {}};
  const e = effRaw(s), b = p.b0;
  const m: Nums = {};
  for (const k in e.m) {
    const v = nz0(r3(e.m[k] - (b.m?.[k] || 0)));
    if (v) m[k] = v;
  }
  for (const k in b.m || {}) {
    if (!(k in e.m)) {
      const v = nz0(r3(-b.m[k]));
      if (v) m[k] = v;
    }
  }
  return {
    g: nz0(r3(clamp(e.g - (b.g || 0), -0.6, 0.3))),
    st: nz0(r3(clamp(e.st - (b.st || 0), -9, 3))),
    inf: 0,
    exp: nz0(r3(clamp(e.exp - (b.exp || 0), 0, 0.25))),
    rev: 0,
    mig: nz0(r3(clamp(e.mig - (b.mig || 0), -0.8, 0.3))),
    m
  };
};

export const aiEff = (s: GameState, id: Id) => {
  if (!id || id === s?.me || !alive(s, id)) return {g: 0, st: 0};
  const p = getP(s);
  if (!p?.ow) return {g: 0, st: 0};
  let n = 0, unSum = 0;
  for (const k in p.ow) {
    if (p.ow[k] === id && origin(k) !== id) {
      n++;
      unSum += Number.isFinite(p.un?.[k]) ? p.un[k] : 35;
    }
  }
  if (!n) return {g: 0, st: 0};
  const avg = unSum / n;
  const w = clamp(n * 0.22, 0.15, 1) * clamp((avg - 15) / 85, 0, 1);
  return {
    g: nz0(r3(-clamp(w * 0.4, 0, 0.4))),
    st: nz0(r3(-clamp(w * 6, 0, 6)))
  };
};

const snapWeights = (s: GameState, p: ProvState, id: Id): ProvRow[] => {
  const list = rawProvList(s, id);
  for (let i = 0; i < list.length; i++) {
    const pv = list[i];
    p.w[pv.k] = [r3(Math.max(0.001, pv.pop)), r3(Math.max(0.001, pv.gdp))];
  }
  return list;
};

const startForeignUnrest = (s: GameState, p: ProvState, pv: ProvRow, to: Id): number => {
  const mainTo = initCache().mainCu0[to] || N(to);
  const entry = pv.cu.find(x => x[0] === mainTo);
  const mainPct = entry ? entry[1] : 0;
  const foreign = 1 - mainPct / 100;
  let u = (to === origin(pv.k) || pv.cu[0]?.[0] === mainTo)
    ? clamp(4 + foreign * 12, 2, 14)
    : clamp(30 + foreign * 45, 30, 75);
  if (to === s.me && p.clm?.[pv.k] != null) {
    u *= 0.5;
    delete p.clm[pv.k];
  }
  return r1(u);
};

export const move = (s: GameState, k: string, to: Id, frac = 1) => {
  if (!metaOf(k) || !alive(s, to)) return null;
  const from = owner(s, k);
  if (!from || from === 'ind' || from === to || !alive(s, from)) return null;
  const p = ensure(s);
  const listFrom = rawProvList(s, from);
  if (listFrom.length <= 1) return null;
  const pv = listFrom.find(x => x.k === k);
  if (!pv) return null;
  snapWeights(s, p, from);
  snapWeights(s, p, to);
  const f = clamp(Number.isFinite(+frac) ? +frac : 1, 0.05, 1);
  const dPop = Math.min(pv.pop, Math.max(0, (s.C[from].pop || 0) - 0.005));
  const dGdp = Math.min(pv.gdp * f, Math.max(0, (s.C[from].gdp || 0) - 0.02));
  s.C[from].pop = r3(Math.max(0.005, s.C[from].pop - dPop));
  s.C[from].gdp = r3(Math.max(0.02, s.C[from].gdp - dGdp));
  s.C[to].pop = r3((s.C[to].pop || 0) + dPop);
  s.C[to].gdp = r3((s.C[to].gdp || 0) + dGdp);
  p.w[k] = [r3(Math.max(0.001, dPop)), r3(Math.max(0.001, dGdp))];
  if (to === origin(k)) delete p.ow[k];
  else p.ow[k] = to;
  delete p.au[k];
  delete p.hi[k];
  const u = startForeignUnrest(s, p, pv, to);
  if (to === s.me || to !== origin(k)) p.un[k] = u;
  else delete p.un[k];
  if (from === s.me || to === s.me) {
    addLog(p, s.m, `${pv.n} trece din ${N(from)} în ${N(to)}.`);
  }
  return {pop: r3(dPop), gdp: r3(dGdp)};
};

export const cede = (s: GameState, loser: Id, winner: Id, q: number, frac = 1) => {
  const ks = pickOcc(s, loser, q, winner);
  if (!ks.length) return null;
  let pop = 0, gdp = 0;
  const movedKs: string[] = [], names: string[] = [];
  for (let i = 0; i < ks.length; i++) {
    const r = move(s, ks[i], winner, frac);
    if (r) {
      pop += r.pop;
      gdp += r.gdp;
      movedKs.push(ks[i]);
      names.push(name(ks[i]));
    }
  }
  if (!movedKs.length) return null;
  return {ks: movedKs, pop: r3(pop), gdp: r3(gdp), names};
};

export const annex = (s: GameState, loser: Id, winner: Id): number => {
  if (!metaOf(loser + '.0') || !alive(s, winner)) return 0;
  const p = ensure(s);
  const loserProvs = rawProvList(s, loser);
  if (!loserProvs.length) return 0;
  snapWeights(s, p, winner);
  for (let i = 0; i < loserProvs.length; i++) {
    const pv = loserProvs[i];
    p.w[pv.k] = [r3(Math.max(0.001, pv.pop)), r3(Math.max(0.001, pv.gdp))];
    if (winner === origin(pv.k)) delete p.ow[pv.k];
    else p.ow[pv.k] = winner;
    delete p.au[pv.k];
    delete p.hi[pv.k];
    const u = startForeignUnrest(s, p, pv, winner);
    if (winner === s.me || winner !== origin(pv.k)) p.un[pv.k] = u;
    else delete p.un[pv.k];
  }
  if (winner === s.me || loser === s.me) {
    addLog(p, s.m, `${N(loser)}: ${loserProvs.length} provincii preluate.`);
  }
  return loserProvs.length;
};

export const secede = (s: GameState, k: string, reason = '') => {
  const m = metaOf(k);
  if (!m) return null;
  const own = owner(s, k);
  if (!own || own === 'ind' || !alive(s, own)) return null;
  const list = rawProvList(s, own);
  if (list.length <= 1) return null;
  const pv = list.find(x => x.k === k);
  if (!pv) return null;
  const p = ensure(s);
  snapWeights(s, p, own);
  const dPop = Math.min(pv.pop, Math.max(0, (s.C[own].pop || 0) - 0.005));
  const dGdp = Math.min(pv.gdp, Math.max(0, (s.C[own].gdp || 0) - 0.02));
  s.C[own].pop = r3(Math.max(0.005, s.C[own].pop - dPop));
  s.C[own].gdp = r3(Math.max(0.02, s.C[own].gdp - dGdp));
  p.ind[k] = {m: s.m, pop: r3(dPop), gdp: r3(dGdp)};
  delete p.ow[k];
  delete p.un[k];
  delete p.au[k];
  delete p.hi[k];
  delete p.w[k];
  const msg = reason || 'Provincia devine independentă.';
  if (own === s.me) {
    G.news(s, `${pv.n}: separare`, `${msg} Populație −${nf(dPop, 2)} mil., PIB −${M(dGdp)}.`, {me: 1, big: 1});
  } else {
    G.news(s, `${N(own)}: ${pv.n} se separă`, msg, {c: own, big: 1});
  }
  addLog(p, s.m, `${pv.n}: independentă${reason ? ' (' + reason + ')' : ''}.`);
  return {k, n: pv.n, pop: r3(dPop), gdp: r3(dGdp), from: m.from};
};

export const indL = (s: GameState) => {
  const ind = getP(s)?.ind;
  if (!ind) return [];
  return Object.entries(ind).filter(([k]) => metaOf(k)).map(([k, v]) => ({
    k, n: name(k), pop: v.pop || 0, gdp: v.gdp || 0, m: v.m || 0, from: origin(k)
  }));
};

// cedarea către un vecin: oamenii, firmele de acolo și o parte din datorie pleacă odată cu provincia
export const GIVE_PC = 8;
export const giveTo = (s: GameState, k: string): Id[] => {
  if (owner(s, k) !== s.me) return [];
  const o = origin(k);
  return [...new Set([...D[s.me].b, ...(o && o !== s.me ? [o] : [])])].filter(i => i !== s.me && alive(s, i) && !G.atWar(s, s.me, i));
};
export const giveEst = (s: GameState, k: string, to: Id) => {
  const pv = rawProvList(s, s.me).find(x => x.k === k), gd = Math.max(.02, s.C[s.me].gdp);
  const sh = pv ? clamp(pv.gdp / gd, 0, .9) : 0, home = origin(k) === s.me, back = origin(k) === to;
  return {sh, rel: Math.round(back ? 25 : clamp(8 + sh * 120, 8, 30)), debt: G.me(s).db * sh, firms: G.FI.of(s, k, sh).length, home};
};
export const giveWhy = (s: GameState, k: string, to: Id): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (!metaOf(k)) return 'Provincia nu există.';
  if (owner(s, k) !== s.me) return 'Provincia nu îți aparține.';
  if (k === initCache().capK[s.me]) return 'Nu poți ceda provincia capitalei.';
  if (rawProvList(s, s.me).length <= 1) return 'Nu poți ceda ultima provincie a țării.';
  if (!giveTo(s, k).includes(to)) return `${N(to)} nu se învecinează cu tine sau ești în război cu ea.`;
  if ((s.pc || 0) < GIVE_PC) return `Ai nevoie de ${GIVE_PC} capital politic.`;
  return '';
};
export const give = (s: GameState, k: string, to: Id): string => {
  const w = giveWhy(s, k, to);
  if (w) return w;
  const e = giveEst(s, k, to), nm = name(k), c = G.me(s), b = s.b17;
  const fm = G.FI.of(s, k, e.sh);
  let cash = 0;
  for (const f of fm) if (b?.pf[f.id]) { cash += G.BU.stE(s, f.id, b.pf[f.id].q); delete b.pf[f.id]; if (b.ps) delete b.ps[f.id]; }
  const r = move(s, k, to, 1);
  if (!r) return 'Provincia nu a putut fi cedată.';
  s.pc = clamp((s.pc || 0) - GIVE_PC);
  const gone = G.FI.leave(s, fm.map(f => f.id));
  if (cash > 0) G.earn(s, cash, 'adm', 'Acțiuni în firme cedate: ' + nm);
  c.db = Math.max(0, c.db - e.debt);
  const wo = why('Provincie cedată: ' + nm);
  try {
    addRel(s, s.me, to, e.rel);
    for (const j of D[s.me].b) if (j !== to && alive(s, j) && rel(s, j, to) < 30) addRel(s, s.me, j, -3);
  } finally { why(wo); }
  G.mood(s, e.home ? {nat: -9, cla: -2, all: -1} : {nat: -6, tin: .5});
  G.news(s, `${N(s.me)} ${V(s.me, 'cedează', 'cedează')} ${nm}`, `Către ${N(to)}: ${nf(r.pop, 2)} mil. locuitori, ${M(r.gdp)} din economie, ${gone.length ? gone.length + ' firme' : 'nicio firmă mare'} și ${M(e.debt)} din datorie. Relația urcă cu ${e.rel} de puncte.`, {me: 1, c: to, big: 1});
  return `${nm} trece la ${N(to)}. Relația +${e.rel}, datoria −${M(e.debt)}${gone.length ? `, ${gone.length} firme pleacă` : ''}${cash > 0 ? `, acțiunile statului de acolo s-au vândut cu ${M(cash)}` : ''}.`;
};

export const freeWhy = (s: GameState, k: string): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (!metaOf(k)) return 'Provincia nu există.';
  if (owner(s, k) !== s.me) return 'Provincia nu îți aparține.';
  if ((s.pc || 0) < 6) return 'Ai nevoie de 6 capital politic.';
  const list = rawProvList(s, s.me);
  if (list.length <= 1) return 'Nu poți renunța la ultima provincie a țării.';
  const o = origin(k);
  if (o === s.me && k === initCache().capK[s.me]) return 'Nu poți desprinde provincia capitalei.';
  if (!o || !s.C[o]) return 'Originea provinciei nu este validă.';
  if (o !== s.me && s.C[o].dead) {
    const same = list.filter(x => x.from === o);
    if (same.length >= list.length) return 'Nu poți rămâne fără nicio provincie.';
  }
  return '';
};

export const free = (s: GameState, k: string): string => {
  const err = freeWhy(s, k);
  if (err) return err;
  const p = ensure(s);
  const o = origin(k);
  const nm = name(k);
  s.pc = clamp((s.pc || 0) - 6);
  if (o === s.me) {
    const r = secede(s, k, 'Eliberare voluntară');
    if (!r) return 'Provincia nu a putut fi eliberată.';
    G.mood(s, {nat: -6, cla: -1});
    return `${nm}: ai acordat independența provinciei (−${nf(r.pop, 2)} mil. locuitori, −${M(r.gdp)}).`;
  }
  if (!s.C[o].dead) {
    const r = move(s, k, o, 1);
    if (!r) return 'Provincia nu a putut fi returnată.';
    const wo = why('Retrocedare: ' + nm);
    try {
      addRel(s, s.me, o, 25);
      for (const j of IDS) {
        if (j !== s.me && j !== o && alive(s, j) && D[j].gov === 'dem') addRel(s, s.me, j, 2);
      }
    } finally {
      why(wo);
    }
    G.mood(s, {nat: -5, tin: 1});
    G.news(s, `${N(s.me)} ${V(s.me, 'retrocedează', 'retrocedează')} ${nm}`, `Destinatar: ${N(o)} (${nf(r.pop, 2)} mil. locuitori). Relația urcă cu 25 de puncte.`, {me: 1, c: o, big: 1});
    return `${nm}: provincie returnată. Destinatar: ${N(o)} (relație +25, democrații +2).`;
  }
  // Restaurează statul de origine care era mort
  const list = snapWeights(s, p, s.me);
  const take = list.filter(x => x.from === o);
  let totPop = 0, totGdp = 0;
  for (let i = 0; i < take.length; i++) {
    const pv = take[i];
    totPop += pv.pop;
    totGdp += pv.gdp;
    p.w[pv.k] = [r3(Math.max(0.001, pv.pop)), r3(Math.max(0.001, pv.gdp))];
    delete p.ow[pv.k];
    delete p.un[pv.k];
    delete p.au[pv.k];
    delete p.hi[pv.k];
  }
  const cMe = s.C[s.me];
  cMe.pop = r3(Math.max(0.005, cMe.pop - totPop));
  cMe.gdp = r3(Math.max(0.02, cMe.gdp - totGdp));
  const cO = s.C[o];
  cO.dead = 0;
  delete cO.own;
  cO.pop = r3(Math.max(0.01, totPop));
  cO.gdp = r3(Math.max(0.05, totGdp));
  cO.st = 45;
  cO.gr = 1;
  cO.mw = 0.4;
  const wo = why('Refacerea statului: ' + N(o));
  try {
    addRel(s, s.me, o, 60);
    for (const j of IDS) {
      if (j !== s.me && j !== o && alive(s, j) && D[j].gov === 'dem') addRel(s, s.me, j, 3);
    }
  } finally {
    why(wo);
  }
  G.mood(s, {nat: -7, tin: 1.5});
  G.news(s, `${N(o)} ${V(o, 'revine', 'revin')} pe hartă`, `${N(s.me)} ${V(s.me, 'redă', 'redau')} independența pentru ${take.length === 1 ? nm : take.length + ' provincii'} (${nf(totPop, 2)} mil. locuitori).`, {me: 1, c: o, big: 1});
  addLog(p, s.m, `${N(o)}: stat refăcut din ${take.length} provincii.`);
  return `Ai refăcut ${N(o)} din ${take.length === 1 ? nm : take.length + ' provincii'} (${nf(totPop, 2)} mil. locuitori, ${M(totGdp)}). Relație +60.`;
};

export const polWhy = (s: GameState, kind: string, l: number): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (kind !== 'cu' && kind !== 're') return 'Politică invalidă.';
  if (!Number.isInteger(l) || l < 0 || l > 3) return 'Nivel invalid.';
  const p = getP(s);
  const cur = p ? p[kind] : startPol(s.me)[kind];
  if (l === cur) return 'Acesta este deja nivelul aplicat.';
  if (Math.abs(l - cur) !== 1) return 'Poți schimba politica cu câte o treaptă o dată.';
  if (p && (p.cd['pol_' + kind] || 0) > s.m) return 'Poți schimba din nou din ' + dateOf(p.cd['pol_' + kind]) + '.';
  if ((s.pc || 0) < 7) return 'Ai nevoie de 7 capital politic.';
  return '';
};

export const est = (s: GameState, kind: PolK, l: number) => {
  const cur = polOf(s, s.me)[kind];
  const d = l - cur;
  if (!d) return {st: 0, un: 0, mig: 0, g: 0, exp: 0, note: 'Fără schimbare față de nivelul actual.'};
  const mx = mix(s, s.me);
  if (kind === 'cu') {
    const minSh = clamp(mx.min / 100, 0, 0.7);
    const exp = r3((l === 3 ? 0.12 : 0) - (cur === 3 ? 0.12 : 0));
    const un = r1(-d * (6 + minSh * 14));
    const st = r3(d * clamp(minSh * 5.5, 0.3, 3.2));
    const g = r3(d * clamp(minSh * 0.25, 0.02, 0.18) - exp * 0.15);
    const mig = r3(d * clamp(0.08 + minSh * 0.35, 0.06, 0.28));
    const note = d > 0
      ? `Drepturi extinse: tensiunea scade cu ≈ ${nf(Math.abs(un), 1)} puncte în provinciile cu minorități (${pc(mx.min, 1)} din populație).`
      : `Regulă mai strictă: asimilarea crește lent, dar tensiunea poate urca cu ≈ ${nf(Math.abs(un), 1)} puncte.`;
    return {st, un, mig, g, exp, note};
  }
  const minRSh = mx.re.length > 1 ? clamp((100 - mx.re[0][1]) / 100, 0, 0.7) : 0;
  const unMap = [7, 2, -4, -2];
  const stMap = [-1.8, 0.3, 1.5, -0.4];
  const migMap = [-0.2, 0.05, 0.15, 0.05];
  const un = r1((unMap[l] - unMap[cur]) * (0.4 + minRSh));
  const st = r3((stMap[l] - stMap[cur]) * (0.5 + minRSh));
  const mig = r3((migMap[l] - migMap[cur]) * (0.5 + minRSh));
  const g = r3(st * 0.03);
  const note = l === 2
    ? 'Egalitatea cultelor reduce fricțiunile religioase, dar poate nemulțumi conservatorii.'
    : l === 0
      ? 'Restricțiile favorizează identitatea tradițională, dar cresc tensiunea la minoritățile religioase.'
      : l === 3
        ? 'Separarea strictă scade disputele instituționale, dar nemulțumește o parte dintre credincioși.'
        : 'Compromis moderat între tradiție și libertate religioasă.';
  return {st, un, mig, g, exp: 0, note};
};

export const setPol = (s: GameState, kind: PolK, l: number): string => {
  const err = polWhy(s, kind, l);
  if (err) return err;
  const p = ensure(s);
  const cur = p[kind];
  const d = l - cur;
  s.pc = clamp((s.pc || 0) - 7);
  p[kind] = l;
  p.cd['pol_' + kind] = s.m + 18;
  if (kind === 'cu') {
    G.mood(s, d > 0 ? {nat: -4.5, tin: 2, cla: 1.5, ant: 0.5} : {nat: 4, tin: -2, cla: -1.2});
  } else if (l === 3) {
    G.mood(s, {nat: -5, tin: 2.5, cla: 1.5, pen: -2});
  } else if (l === 0) {
    G.mood(s, {nat: 4.5, pen: 1.5, tin: -3.5, cla: -2.5});
  } else {
    G.mood(s, d > 0 ? {nat: -3, tin: 1.5, cla: 1.2} : {nat: 2.8, pen: 1, tin: -1.8, cla: -1});
  }
  const mx = mix(s, s.me);
  const main0 = initCache().mainCu0;
  const polName = (kind === 'cu' ? POLC : POLR)[l].n;
  const wo = why((kind === 'cu' ? 'Politica de limbă: ' : 'Politica religioasă: ') + polName);
  try {
    if (kind === 'cu') {
      for (const [nm, pct_] of mx.cu) {
        if (nm === mx.main || pct_ < 3) continue;
        for (const j of IDS) {
          if (j !== s.me && alive(s, j) && main0[j] === nm) {
            addRel(s, s.me, j, d * clamp(2 + pct_ * 0.25, 2, 7));
          }
        }
      }
    } else if (l === 0 || l === 2) {
      const dr = l === 2 ? 2 : -2;
      for (const j of IDS) {
        if (j !== s.me && alive(s, j) && D[j].gov === 'dem' && near(s.me, j)) addRel(s, s.me, j, dr);
      }
    }
  } finally {
    why(wo);
  }
  G.news(s, `${N(s.me)}: ${polName.toLowerCase()}`, (kind === 'cu' ? POLC : POLR)[l].d, {me: 1});
  addLog(p, s.m, `${kind === 'cu' ? 'Limbă' : 'Religie'}: ${polName}.`);
  return `Ai adoptat politica „${polName}”. Efectele asupra tensiunilor și relațiilor se așază treptat.`;
};

export const invWhy = (s: GameState, k: string): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (!metaOf(k)) return 'Provincia nu există.';
  if (owner(s, k) !== s.me) return 'Provincia nu îți aparține.';
  const cd = getP(s)?.cd?.['inv_' + k] || 0;
  if (cd > s.m) return 'Poți investi din nou din ' + dateOf(cd) + '.';
  return '';
};

export const inv = (s: GameState, k: string): string => {
  const err = invWhy(s, k);
  if (err) return err;
  const p = ensure(s);
  const list = snapWeights(s, p, s.me);
  const pv = list.find(x => x.k === k)!;
  const x = r3(Math.max(0.001, G.gd(s) * 0.001));
  G.pay(s, x, 'inf', 'Investiții provincie: ' + pv.n);
  p.w[k][1] = r3(p.w[k][1] * 1.03);
  p.un[k] = r1(clamp((Number.isFinite(p.un[k]) ? p.un[k] : pv.un) - 8, 0, 100));
  p.cd['inv_' + k] = s.m + 12;
  let rgNote = '';
  if (pv.reg >= 0 && s.gv?.rg?.[pv.reg] && !s.gv!.rg[pv.reg].out) {
    s.gv!.rg[pv.reg].sup = r1(clamp((s.gv!.rg[pv.reg].sup || 0) - 3, 2, 95));
    rgNote = ', iar sprijinul pentru autonomie scade cu 3 puncte';
  }
  addLog(p, s.m, `${pv.n}: investiții de ${M(x)}.`);
  return `Investiții de ${M(x)} (0,1% din PIB) în ${pv.n}. Tensiunea coboară la ${nf(p.un[k], 0)}, ponderea economică crește cu 3%${rgNote}.`;
};

export const autWhy = (s: GameState, k: string): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (!metaOf(k)) return 'Provincia nu există.';
  if (owner(s, k) !== s.me) return 'Provincia nu îți aparține.';
  if (origin(k) === s.me) return 'Pentru provinciile istorice folosești panoul de regiuni.';
  if (getP(s)?.au?.[k]) return 'Provincia are deja autonomie locală.';
  if ((s.pc || 0) < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const aut = (s: GameState, k: string): string => {
  const err = autWhy(s, k);
  if (err) return err;
  const p = ensure(s);
  const pv = one(s, k)!;
  s.pc = clamp((s.pc || 0) - 4);
  p.au[k] = 1;
  p.un[k] = r1(clamp((Number.isFinite(p.un[k]) ? p.un[k] : pv.un) - 20, 0, 100));
  G.me(s).st = clamp((G.me(s).st ?? 50) + 1.5);
  G.mood(s, {nat: -4, cla: 1});
  addLog(p, s.m, `${pv.n}: autonomie locală.`);
  G.news(s, `${pv.n}: autonomie locală`, `Tensiunea coboară la ${nf(p.un[k], 0)} din 100.`, {me: 1});
  return `${pv.n}: ai acordat autonomie locală. Tensiunea scade cu 20 de puncte, stabilitatea crește cu 1,5, conservatorii pierd 4 puncte.`;
};

const kinPctIn = (s: GameState, k: string, mainPeople: string): number => {
  const m = metaOf(k);
  if (!m) return 0;
  const own = owner(s, k);
  const p = getP(s);
  const sh = clamp(p?.sh?.[k] || 0, 0, 40);
  const cu = sh > 0 && own && own !== 'ind' ? shiftList(m.cu, initCache().mainCu0[own], sh) : m.cu;
  const e = cu.find(x => x[0] === mainPeople);
  return e ? e[1] : 0;
};

export const clmWhy = (s: GameState, k: string): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (!metaOf(k)) return 'Provincia nu există.';
  const own = owner(s, k);
  if (own === s.me) return 'Provincia îți aparține deja.';
  if (own === 'ind') return 'Provincia e independentă.';
  if (!alive(s, own)) return 'Statul care o deține nu mai există.';
  if (getP(s)?.clm?.[k] != null) return 'Există deja o revendicare publică pentru această provincie.';
  const myPeople = initCache().mainCu0[s.me];
  if (origin(k) !== s.me && kinPctIn(s, k, myPeople) < 15) {
    return 'Poporul majoritar din țara ta nu atinge 15% în această provincie.';
  }
  if ((s.pc || 0) < 5) return 'Ai nevoie de 5 capital politic.';
  return '';
};

export const clm = (s: GameState, k: string): string => {
  const err = clmWhy(s, k);
  if (err) return err;
  const p = ensure(s);
  const own = owner(s, k)!;
  const nm = name(k);
  s.pc = clamp((s.pc || 0) - 5);
  p.clm[k] = s.m;
  const wo = why('Revendicare publică: ' + nm);
  try {
    addRel(s, s.me, own, -22);
    for (const a of G.allies(s, own)) {
      if (a !== s.me && alive(s, a)) addRel(s, s.me, a, -3);
    }
  } finally {
    why(wo);
  }
  G.mood(s, {nat: 6, tin: -1});
  G.news(s, `${N(s.me)}: revendicare publică pentru ${nm}`, `Relația cu ${N(own)} coboară cu 22 de puncte.`, {me: 1, c: own, big: 1});
  addLog(p, s.m, `${nm}: revendicare (${N(own)}).`);
  return `Ai revendicat public ${nm}. Relația cu ${N(own)} scade cu 22 de puncte, iar aliații săi pierd 3 puncte.`;
};

export const dropClmWhy = (s: GameState, k: string): string => {
  if (s.op) return 'Asta decide guvernul.';
  if (getP(s)?.clm?.[k] == null) return 'Nu ai o revendicare activă pentru această provincie.';
  return '';
};

export const dropClm = (s: GameState, k: string): string => {
  const err = dropClmWhy(s, k);
  if (err) return err;
  const p = ensure(s);
  delete p.clm[k];
  const own = owner(s, k);
  const nm = name(k);
  if (own && own !== 'ind' && own !== s.me && alive(s, own)) {
    const wo = why('Renunțare la revendicare: ' + nm);
    try {
      addRel(s, s.me, own, 8);
    } finally {
      why(wo);
    }
  }
  G.mood(s, {nat: -4});
  addLog(p, s.m, `${nm}: revendicare retrasă.`);
  return `Ai retras revendicarea pentru ${nm}.${own && own !== 'ind' && own !== s.me ? ` Relația cu ${N(own)} crește cu 8 puncte.` : ''}`;
};

export const kin = (s: GameState, id: Id) => {
  if (!id || !D[id]) return [];
  const cache = initCache();
  const main = cache.mainCu0[id];
  if (!main) return [];
  const keys = cache.byCu[main] || [];
  if (!keys.length) return [];
  const p = getP(s);
  const out: {k: string; n: string; own: Id; pct: number; people: number}[] = [];
  const ownerPopCache: Nums = {};
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const own = owner(s, k);
    if (!own || own === id || own === 'ind' || !alive(s, own)) continue;
    const pct = kinPctIn(s, k, main);
    if (pct < 15) continue;
    let wpSum = ownerPopCache[own];
    if (wpSum == null) {
      const oks = ownedKeys(s, own);
      wpSum = 0;
      for (let j = 0; j < oks.length; j++) wpSum += baseWeight(p, cache.meta[oks[j]])[0];
      ownerPopCache[own] = wpSum || 1;
    }
    const pvPop = (baseWeight(p, cache.meta[k])[0] / wpSum) * Math.max(0.001, s.C[own].pop || 0.01);
    const people = pvPop * pct / 100;
    out.push({k, n: name(k), own, pct: r1(pct), people: r3(people)});
  }
  out.sort((a, b) => b.people - a.people);
  return out.slice(0, 12);
};

// harta unei țări în granițele de la început, cu stăpânul de acum al fiecărei provincii
export const land = (s: GameState, id: Id) => {
  const c = initCache(), by: Record<Id, ProvRow[]> = {};
  return (c.byFrom[id] || []).map(k => {
    const o = owner(s, k);
    if (o === 'ind') {
      const m = c.meta[k], v = getP(s)!.ind[k];
      return {k, n: m.n, lon: (P0 as unknown as Record<Id, RawProv[]>)[id][+k.slice(4)][1], lat: (P0 as unknown as Record<Id, RawProv[]>)[id][+k.slice(4)][2], pop: v.pop, gdp: v.gdp, ps: 0, gs: 0, cu: (P0 as unknown as Record<Id, RawProv[]>)[id][+k.slice(4)][5], re: (P0 as unknown as Record<Id, RawProv[]>)[id][+k.slice(4)][6], un: 0, acc: 100, occ: 0, own: 'ind' as Id, from: id, m: v.m};
    }
    const L = by[o!] ??= all(s, o!), p = L.find(x => x.k === k);
    return p && {...p, own: o!};
  }).filter(Boolean);
};

export const hint = (s: GameState) => {
  const list = rawProvList(s, s?.me);
  if (!list.length) return [];
  return list
    .filter(x => x.un > 60)
    .sort((a, b) => b.un - a.un)
    .slice(0, 2)
    .map(x => ({
      k: x.k,
      t: `${x.n}: tensiune la ${nf(x.un, 0)} din 100${x.home ? '' : ' (provincie preluată)'}.`
    }));
};

const findKinCountry = (s: GameState, peopleName: string): Id | null => {
  const main0 = initCache().mainCu0;
  for (const j of IDS) {
    if (j !== s.me && alive(s, j) && !G.atWar(s, s.me, j) && main0[j] === peopleName) return j;
  }
  return null;
};

const queueEvent = (s: GameState, p: ProvState, myProvs: ProvRow[]) => {
  if (s.op || (s.q || []).length >= 1 || (p.cd.ev || 0) > s.m) return;
  const push = (obj: ProvEvQ, cdM = 12) => {
    (s.q ??= []).push(obj);
    p.cd.ev = s.m + cdM;
    p.cd['ev_' + obj.k] = s.m + 36;
  };
  const rev = myProvs.find(x => !x.home && x.un > 68 && (p.cd.ev_prev || 0) <= s.m);
  if (rev && rnd(s) < 0.25) {
    push({k: 'prev', p: rev.k, o: rev.from}, 10);
    return;
  }
  const prot = myProvs.find(x => x.un > 55 && (p.cd.ev_pprotest || 0) <= s.m);
  if (prot && rnd(s) < 0.14) {
    push({k: 'pprotest', p: prot.k, un: Math.round(prot.un)}, 10);
    return;
  }
  if (rnd(s) > 0.04) return;
  const mainCu = initCache().mainCu0[s.me];
  const mainR = initCache().mainR0[s.me];
  if ((p.cd.ev_pvecin || 0) <= s.m) {
    const cands: {pv: ProvRow; nb: Id; cu: string}[] = [];
    for (const pv of myProvs) {
      const m = pv.cu.find(x => x[0] !== mainCu && x[0] !== OTH && x[1] >= 15);
      if (!m) continue;
      const nb = findKinCountry(s, m[0]);
      if (nb && near(s.me, nb)) cands.push({pv, nb, cu: m[0]});
    }
    if (cands.length) {
      const ch = pick(s, cands);
      push({k: 'pvecin', p: ch.pv.k, c: ch.nb, cu: ch.cu});
      return;
    }
  }
  if ((p.cd.ev_plimba || 0) <= s.m) {
    const cands = myProvs.filter(pv => pv.cu.some(x => x[0] !== mainCu && x[0] !== OTH && x[1] >= 18));
    if (cands.length) {
      const pv = pick(s, cands);
      const m = pv.cu.find(x => x[0] !== mainCu && x[0] !== OTH && x[1] >= 18)!;
      push({k: 'plimba', p: pv.k, cu: m[0]});
      return;
    }
  }
  if ((p.cd.ev_ptemplu || 0) <= s.m) {
    const cands = myProvs.filter(pv => pv.re.some(x => x[0] !== mainR && x[1] >= 15));
    if (cands.length) {
      const pv = pick(s, cands);
      const m = pv.re.find(x => x[0] !== mainR && x[1] >= 15)!;
      push({k: 'ptemplu', p: pv.k, re: m[0]});
    }
  }
};

export const step = (s: GameState) => {
  const p = ensure(s);
  if (!p) return;
  const cache = initCache();

  // 1. Provinciile jucătorului: tensiune și asimilare (max 0,25 puncte/an)
  if (alive(s, s.me)) {
    const myProvs = all(s, s.me);
    const mainCu = cache.mainCu0[s.me];
    const assimBase = [0.25, 0.14, 0.06, 0.02][p.cu] / 12;
    for (let i = 0; i < myProvs.length; i++) {
      const pv = myProvs[i];
      const tgt = unrestTarget(s, s.me, pv, p.cu, p.re);
      const cur = Number.isFinite(p.un[pv.k]) ? p.un[pv.k] : tgt;
      p.un[pv.k] = r1(clamp(cur + (tgt - cur) * 0.06 + (rnd(s) - 0.5) * 0.8, 0, 100));
      if (pv.cu.length > 1 && pv.cu.some(x => x[0] !== mainCu && x[1] >= 0.5)) {
        const rate = assimBase * (pv.occ > 0 ? 0 : p.un[pv.k] > 70 ? 0.5 : 1);
        if (rate > 0) p.sh[pv.k] = r3(clamp((p.sh[pv.k] || 0) + rate, 0, 40));
      }
    }
    queueEvent(s, p, myProvs);
    // regiunile cu mișcare de autonomie urmează provincia: plecată, revenită
    for (const rg of s.gv?.rg || []) {
      const i = ((P0 as unknown as Record<Id, RawProv[]>)[s.me] || []).findIndex(x => x[0] === rg.n);
      if (i < 0) continue;
      const mine = owner(s, s.me + '.' + i) === s.me;
      if (!mine && !rg.out) { rg.out = 1; rg.ref = null; (rg as SocReg & {lost?: number}).lost = 1; }
      else if (mine && (rg as SocReg & {lost?: number}).lost) { delete rg.out; delete (rg as SocReg & {lost?: number}).lost; }
    }
    const mg = eff(s).mig;
    if (mg) s.C[s.me].pop = r3(Math.max(0.005, s.C[s.me].pop * (1 + mg / 12000)));
  }

  // 2. Provincii străine deținute de țări AI (doar cheile din ow)
  const owKeys = Object.keys(p.ow);
  for (let i = 0; i < owKeys.length; i++) {
    const k = owKeys[i];
    const own = p.ow[k];
    if (!own || own === s.me || !alive(s, own) || origin(k) === own) continue;
    const pv = one(s, k);
    if (!pv) continue;
    const {cu: pCu, re: pRe} = polOf(s, own);
    const tgt = unrestTarget(s, own, pv, pCu, pRe);
    const cur = Number.isFinite(p.un[k]) ? p.un[k] : tgt;
    p.un[k] = r1(clamp(cur + (tgt - cur) * 0.045 + (rnd(s) - 0.5) * 0.7, 0, 100));
    if (p.un[k] > 85) {
      p.hi[k] = (p.hi[k] || 0) + 1;
      if (p.hi[k] >= 6 && rnd(s) < 0.03) {
        s.C[own].st = clamp((s.C[own].st ?? 50) - 4);
        p.un[k] = r1(clamp(p.un[k] - 12, 0, 100));
        if ((p.cd.wsec || 0) <= s.m && rnd(s) < 0.18) {
          p.cd.wsec = s.m + 72;
          p.cd.wnews = s.m + 12;
          const o = origin(k);
          if (o !== own && alive(s, o)) {
            move(s, k, o, 1);
            G.news(s, `${pv.n}: revine la ${N(o)}`, `După luni de tensiune peste 85, provincia se desprinde de ${N(own)}.`, {c: o, big: 1});
          } else {
            secede(s, k, 'Tensiune prelungită peste 85 din 100');
          }
        } else if ((p.cd.wnews || 0) <= s.m) {
          p.cd.wnews = s.m + 12;
          G.news(s, `${N(own)}: tensiuni în ${pv.n}`, `Nemulțumirea locală a ajuns la ${nf(p.un[k], 0)} din 100.`, {c: own});
        }
      }
    } else if (p.hi[k]) {
      delete p.hi[k];
    }
  }

  // 3. Fâșie rotativă de țări pentru știri culturale rare (~1/an în lume)
  if ((p.cd.wnews || 0) <= s.m) {
    const slice = 16;
    const start = (s.m * slice) % IDS.length;
    for (let i = 0; i < slice; i++) {
      const id = IDS[(start + i) % IDS.length];
      if (id === s.me || !alive(s, id) || (s.C[id].st ?? 50) >= 44) continue;
      if (rnd(s) >= 0.04) continue;
      const list = rawProvList(s, id);
      const mainC = cache.mainCu0[id];
      const hit = list.find(x => x.cu.some(q => q[0] !== mainC && q[1] >= 25));
      if (!hit) continue;
      p.cd.wnews = s.m + 11;
      s.C[id].st = clamp(s.C[id].st - 1.5);
      G.news(s, `${N(id)}: dezbatere culturală în ${hit.n}`, 'Reprezentanții locali cer acces mai larg la școli și servicii în limba maternă.', {c: id});
      break;
    }
  }
};

const bumpUn = (s: GameState, k: string, delta: number): number => {
  const p = ensure(s);
  const pv = one(s, k);
  const cur = Number.isFinite(p.un[k]) ? p.un[k] : (pv ? pv.un : 30);
  p.un[k] = r1(clamp(cur + delta, 0, 100));
  return p.un[k];
};

export const EVS: Record<string, Ev> = {
  plimba: (s: GameState, q: ProvEvQ) => {
    if (!metaOf(q.p) || owner(s, q.p) !== s.me) return null;
    const nm = name(q.p), cu = q.cu || 'minoritatea locală';
    const c1 = r3(Math.max(0.001, G.gd(s) * 0.0003));
    const c2 = r3(Math.max(0.001, G.gd(s) * 0.00015));
    return {
      t: `${nm}: limba în școli`,
      b: `Părinții și profesorii din ${nm} dezbat programa pentru comunitatea ${cu}.`,
      r: 'edu',
      a: {pop: 0, teh: 1, dur: 2},
      o: [
        ['Clase și manuale în limba maternă', `${M(c1)}, tensiune −6`, () => {
          G.pay(s, c1, 'edu', 'Clase minorități: ' + nm);
          const u = bumpUn(s, q.p, -6);
          G.mood(s, {nat: -2, tin: 1});
          const nb = findKinCountry(s, cu);
          if (nb) { const wo = why('Clase în limba maternă: ' + nm); addRel(s, s.me, nb, 3); why(wo); }
          return `${nm}: s-au deschis clase în limba comunității ${cu} (${M(c1)}). Tensiunea coboară la ${nf(u, 0)}.`;
        }],
        ['Program bilingv treptat', `${M(c2)}, tensiune −3`, () => {
          G.pay(s, c2, 'edu', 'Program bilingv: ' + nm);
          const u = bumpUn(s, q.p, -3);
          return `${nm}: ore suplimentare bilingve aprobate (${M(c2)}). Tensiunea coboară la ${nf(u, 0)}.`;
        }],
        ['Păstrezi doar limba statului', 'Fără cost, tensiune +8', () => {
          const u = bumpUn(s, q.p, 8);
          G.mood(s, {nat: 3, tin: -1});
          const nb = findKinCountry(s, cu);
          if (nb) { const wo = why('Limbă unică în școli: ' + nm); addRel(s, s.me, nb, -4); why(wo); }
          return `${nm}: programa rămâne doar în limba statului. Tensiunea urcă la ${nf(u, 0)}.`;
        }]
      ]
    };
  },
  ptemplu: (s: GameState, q: ProvEvQ) => {
    if (!metaOf(q.p) || owner(s, q.p) !== s.me) return null;
    const nm = name(q.p), rn = RELN[q.re!] || 'comunitatea locală';
    return {
      t: `${nm}: autorizație pentru lăcaș de cult`,
      b: `O asociație reprezentând ${rn} cere aviz pentru construirea unui nou lăcaș de cult în ${nm}.`,
      r: 'cul',
      a: {pop: 0, teh: 1, dur: 2},
      o: [
        ['Aprobi autorizația', 'Tensiune −5, conservatorii −2', () => {
          const u = bumpUn(s, q.p, -5);
          G.mood(s, {nat: -2, cla: 1});
          const wo = why('Libertate religioasă: ' + nm);
          for (const j of IDS) if (j !== s.me && alive(s, j) && D[j].gov === 'dem' && near(s.me, j)) addRel(s, s.me, j, 1);
          why(wo);
          return `${nm}: avizul a fost aprobat. Tensiunea scade la ${nf(u, 0)}.`;
        }],
        ['Aprobi cu amplasament agreat local', 'Tensiune −2, impact politic mic', () => {
          const u = bumpUn(s, q.p, -2);
          return `${nm}: consiliul local a stabilit un amplasament de compromis. Tensiunea scade la ${nf(u, 0)}.`;
        }],
        ['Amâni autorizația', 'Conservatorii +2,5, tensiune +7', () => {
          const u = bumpUn(s, q.p, 7);
          G.mood(s, {nat: 2.5, tin: -1});
          return `${nm}: cererea a fost amânată pe termen nedeterminat. Tensiunea urcă la ${nf(u, 0)}.`;
        }]
      ]
    };
  },
  pprotest: (s: GameState, q: ProvEvQ) => {
    if (!metaOf(q.p) || owner(s, q.p) !== s.me) return null;
    const nm = name(q.p);
    const c = r3(Math.max(0.001, G.gd(s) * 0.001));
    return {
      t: `${nm}: protest regional`,
      b: `Mii de locuitori au ieșit în stradă în ${nm}. Tensiunea locală a ajuns la ${nf(q.un || 55, 0)} din 100.`,
      r: 'int',
      a: {teh: 0, pop: 1, dur: 2},
      o: [
        ['Dialog și investiții rapide', `${M(c)}, tensiune −12`, () => {
          G.pay(s, c, 'inf', 'Investiții de urgență: ' + nm);
          const u = bumpUn(s, q.p, -12);
          G.me(s).st = clamp((G.me(s).st ?? 50) + 1);
          return `${nm}: pachetul de ${M(c)} și discuțiile locale au redus tensiunea la ${nf(u, 0)}.`;
        }],
        ['Concesii administrative', 'Tensiune −10, conservatorii −3,5', () => {
          const u = bumpUn(s, q.p, -10);
          s.pc = clamp((s.pc || 0) - 2);
          G.mood(s, {nat: -3.5, cla: 1});
          return `${nm}: reprezentanții locali au primit mai multe competențe. Tensiunea coboară la ${nf(u, 0)}.`;
        }],
        ['Măsuri ferme de ordine', 'Libertăți −1,5, rezultat incert', () => {
          s.flags = s.flags || {};
          s.flags.lib = r3(clamp((s.flags.lib || 0) - 1.5, -20, 12));
          G.me(s).st = clamp((G.me(s).st ?? 50) - 2.5);
          const d = rnd(s) < 0.35 ? 5 : -4;
          const u = bumpUn(s, q.p, d);
          return d > 0
            ? `${nm}: intervenția a sporit nemulțumirea. Tensiunea urcă la ${nf(u, 0)}.`
            : `${nm}: străzile s-au calmat temporar, la ${nf(u, 0)}. Stabilitatea pierde 2,5 puncte.`;
        }]
      ]
    };
  },
  pvecin: (s: GameState, q: ProvEvQ) => {
    if (!metaOf(q.p) || owner(s, q.p) !== s.me || !alive(s, q.c)) return null;
    const nm = name(q.p), nb = q.c!, cu = q.cu || 'minoritatea locală';
    return {
      t: `${N(nb)}: cerere pentru ${nm}`,
      b: `Guvernul țării vecine, ${N(nb)}, cere mai multe drepturi culturale pentru comunitatea ${cu} din ${nm}.`,
      r: 'ext',
      a: {pop: 0, teh: 1, dur: 2},
      o: [
        ['Extinzi drepturile culturale', 'Relație +10, tensiune −7', () => {
          const u = bumpUn(s, q.p, -7);
          const wo = why('Drepturi culturale: ' + nm);
          addRel(s, s.me, nb, 10);
          why(wo);
          G.mood(s, {nat: -3, tin: 1});
          return `${nm}: drepturile culturale au fost extinse. Relația cu ${N(nb)} crește cu 10, tensiunea scade la ${nf(u, 0)}.`;
        }],
        ['Propui o comisie mixtă', 'Relație +4, tensiune −3', () => {
          const u = bumpUn(s, q.p, -3);
          const wo = why('Comisie culturală: ' + nm);
          addRel(s, s.me, nb, 4);
          why(wo);
          return `${nm}: s-a format o comisie bilaterală. Relația cu ${N(nb)} urcă cu 4, tensiunea coboară la ${nf(u, 0)}.`;
        }],
        ['Respingi implicarea externă', 'Relație −12, conservatorii +5', () => {
          const u = bumpUn(s, q.p, 6);
          const wo = why('Respingerea cererii privind ' + nm);
          addRel(s, s.me, nb, -12);
          why(wo);
          G.mood(s, {nat: 5});
          return `${nm}: ai respins solicitarea. Relația cu ${N(nb)} scade cu 12, tensiunea urcă la ${nf(u, 0)}.`;
        }]
      ]
    };
  },
  prev: (s: GameState, q: ProvEvQ) => {
    if (!metaOf(q.p) || owner(s, q.p) !== s.me) return null;
    const nm = name(q.p);
    const c = r3(Math.max(0.001, G.gd(s) * 0.0015));
    return {
      t: `${nm}: revoltă în provincia preluată`,
      b: `Administrația centrală întâmpină refuz de cooperare în ${nm}, provincie cu altă origine istorică.`,
      r: 'dez',
      a: {pop: 0, teh: 1, dur: 2},
      o: [
        ['Acorzi autonomie locală', 'Tensiune −20, stabilitate +1,5', () => {
          const p = ensure(s);
          p.au[q.p] = 1;
          const u = bumpUn(s, q.p, -20);
          G.me(s).st = clamp((G.me(s).st ?? 50) + 1.5);
          G.mood(s, {nat: -4, cla: 1});
          addLog(p, s.m, `${nm}: autonomie locală.`);
          return `${nm}: autonomia locală a coborât tensiunea la ${nf(u, 0)}.`;
        }],
        ['Investiții și negociere', `${M(c)}, tensiune −12`, () => {
          G.pay(s, c, 'inf', 'Stabilizare: ' + nm);
          const u = bumpUn(s, q.p, -12);
          G.me(s).st = clamp((G.me(s).st ?? 50) - 1);
          return `${nm}: investițiile de ${M(c)} au redus tensiunea la ${nf(u, 0)}.`;
        }],
        ['Menții linia fermă', 'Fără concesii, stabilitate −4', () => {
          const u = bumpUn(s, q.p, 8);
          G.me(s).st = clamp((G.me(s).st ?? 50) - 4);
          G.mood(s, {nat: 3, tin: -1.5});
          return `${nm}: nu ai oferit concesii. Tensiunea urcă la ${nf(u, 0)}, stabilitatea pierde 4 puncte.`;
        }]
      ]
    };
  }
};
