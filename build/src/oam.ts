// MODUL oam.js
// Refugiați și foamete, pentru întreaga lume
import {D, IDS, clamp, sum, hash, rnd, pick, nf, M, pc, N, V, key, rel, addRel, why, near, dist, dateOf, devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as PO from './dem';
import * as CL from './clima';
import * as AT from './atom';
import * as FR from './front';
import S0 from './soc8.json';
import type {GameState,Id,Nums,Ev,OamState,OamEff} from './types';

type S0Map = Record<Id, number[]>;
interface HostItem {i: Id; n: number}

const r1 = (x: number) => Math.round((Number.isFinite(+x) ? +x : 0) * 10) / 10;
const r3 = (x: number) => Math.round((Number.isFinite(+x) ? +x : 0) * 1000) / 1000;
const alive = (s: GameState, id: Id | null | undefined): id is Id => !!(id && D[id] && s?.C?.[id] && !s.C[id].dead);
const s8 = (id: Id, i: number, fb: number): number => {
  const v = (S0 as S0Map)?.[id]?.[i];
  return Number.isFinite(+v) ? +v : fb;
};
const fmtK = (k: number) => k >= 1000 ? nf(k / 1000, k >= 10000 ? 1 : 2) + ' mil.' : nf(Math.max(0, k), k < 10 ? 1 : 0) + ' mii';
const mo = (n: number) => {
  n = Math.max(1, Math.round(n || 0));
  return n === 1 ? 'o lună' : n + (n % 100 > 19 || (n > 99 && n % 100 === 0) ? ' de' : '') + ' luni';
};

export const POLR = [
  {n: 'Granița închisă', d: 'Cei mai mulți sunt întorși sau ocolesc țara. Scad libertățile și relațiile cu vecinii.'},
  {n: 'Tabere la graniță', d: 'Cost mic acum, dar oamenii rămân dependenți și tensiunea crește la cote mari.'},
  {n: 'Cazare și acte temporare', d: 'Sprijin echilibrat pentru familii, cost moderat și integrare treptată.'},
  {n: 'Drept de muncă și școală', d: 'Cost mai mare la început, dar revine în buget și în creștere după 2-4 ani. Nemulțumește conservatorii.'}
];

export const RES = [1, 3, 6, 12];

// 25 de coridoare reale mari la începutul lui 2027: [origine, gazdă, pondere din [11]]
const CORR: [Id, Id, number][] = [
  ['UKR', 'DEU', 0.205], ['UKR', 'POL', 0.165], ['UKR', 'CZE', 0.065], ['UKR', 'ROU', 0.033],
  ['UKR', 'GBR', 0.042], ['UKR', 'ESP', 0.04], ['UKR', 'ITA', 0.028], ['UKR', 'SVK', 0.022], ['UKR', 'NLD', 0.02], ['UKR', 'MDA', 0.021],
  ['SYR', 'TUR', 0.48], ['SYR', 'LBN', 0.13], ['SYR', 'DEU', 0.14], ['SYR', 'JOR', 0.09], ['SYR', 'IRQ', 0.05],
  ['AFG', 'IRN', 0.50], ['AFG', 'PAK', 0.33],
  ['SSD', 'UGA', 0.52], ['SSD', 'SDN', 0.36],
  ['SDN', 'TCD', 0.38], ['SDN', 'EGY', 0.34], ['SDN', 'SSD', 0.18],
  ['MMR', 'BGD', 0.78],
  ['VEN', 'COL', 0.41], ['VEN', 'PER', 0.22], ['VEN', 'BRA', 0.10], ['VEN', 'CHL', 0.08], ['VEN', 'ECU', 0.06],
  ['SOM', 'KEN', 0.52], ['SOM', 'ETH', 0.36],
  ['COD', 'UGA', 0.48],
  ['ERI', 'ETH', 0.42],
  ['CAF', 'CMR', 0.46],
  ['BDI', 'TZA', 0.48]
];

// rezervă numerică (mii) doar dacă soc8.json lipsește sau nu are [11]
const OUT_FB: Nums = {
  UKR: 5500, SYR: 5200, AFG: 5000, SSD: 2200, SDN: 3200, MMR: 1250,
  VEN: 5600, SOM: 850, COD: 1100, ERI: 520, CAF: 720, BDI: 310
};

const EXP_FB: Nums = {
  USA: 1.5, BRA: 1.4, ARG: 0.8, UKR: 0.9, RUS: 1.0, FRA: 0.7, CAN: 0.7,
  AUS: 0.6, IND: 0.9, THA: 0.6, VNM: 0.5, KAZ: 0.4, ROU: 0.35, HUN: 0.2,
  BGR: 0.2, POL: 0.3
};

const IMP_DEF: Nums = {
  JPN: 62, KOR: 60, GBR: 42, DEU: 32, FRA: 22, ITA: 38, ESP: 30, NLD: 35,
  BEL: 45, CHE: 42, PRT: 48, GRC: 40, NOR: 46, SWE: 32, FIN: 26, ROU: 26,
  POL: 20, UKR: 8, RUS: 10, USA: 12, CAN: 14, BRA: 8, ARG: 5, AUS: 9,
  IND: 10, CHN: 22, THA: 15, VNM: 16, KAZ: 12, EGY: 52, DZA: 62, MAR: 48,
  TUN: 55, LBY: 72, SAU: 76, ARE: 82, QAT: 88, KWT: 86, OMN: 74, JOR: 78,
  LBN: 76, YEM: 80, SOM: 65, SDN: 26, SSD: 44, ETH: 18, KEN: 32, NGA: 18,
  BDI: 15, TZA: 14, UGA: 12, COD: 22, CAF: 20, TCD: 18, AFG: 36, PAK: 18,
  BGD: 24, MMR: 10, VEN: 44, COL: 24, PER: 28, HTI: 52, CUB: 64
};

const defImp = (id: Id) => {
  if (IMP_DEF[id] != null) return IMP_DEF[id];
  if (EXP_FB[id] != null) return 18;
  const r = D[id]?.r || 'eur';
  const base = r === 'mena' ? 58 : r === 'oce' ? 42 : r === 'eur' ? 32 : r === 'afr' ? 26 : 28;
  return Math.round(clamp(base + (hash(id + 'fi') - 0.5) * 18, 5, 92));
};

const defUnd = (id: Id) => {
  const dv = devOf(id);
  if (dv >= 62) return 2.5;
  return r1(clamp((62 - dv) * 0.72 + (hash(id + 'un') - 0.5) * 8, 2.5, 48));
};

const impOf = (id: Id) => clamp(s8(id, 8, defImp(id)), 0, 100);
const undOf = (id: Id) => clamp(s8(id, 9, defUnd(id)), 0, 60);
const ownHome = (id: Id) => clamp(s8(id, 12, 68), 10, 98);
const isGrainExp = (id: Id) => impOf(id) < 40 || EXP_FB[id] != null;

const wpRaw = (s: GameState) => {
  const cl = Number.isFinite(CL.foodP?.(s)) ? CL.foodP(s) : 1;
  return r3(clamp(cl, 0.6, 2.8));
};

const yieldOf = (s: GameState, id: Id) => {
  const y = CL.yieldF?.(s, id);
  return Number.isFinite(y) ? clamp(y, 0.25, 1.3) : 1;
};

const defPol = (s: GameState): number => (D[s.me]?.gov === 'dem' && devOf(s.me) >= 52 ? 2 : 1);
const defSt = (s: GameState) => r1(clamp(1 + devOf(s.me) / 30, 1, 4));
const closestRes = (m: number) => {
  let b = 0, bd = 99;
  for (let i = 0; i < RES.length; i++) {
    const d = Math.abs(RES[i] - m);
    if (d < bd) { bd = d; b = i; }
  }
  return b;
};

const seedCorridors = (s: GameState): Nums => {
  const r: Nums = {};
  const byFrom: Record<Id, [Id, number][]> = {};
  for (const [f, t, w] of CORR) {
    if (!alive(s, f) || !alive(s, t) || f === t) continue;
    (byFrom[f] ??= []).push([t, w]);
  }
  for (const f in byFrom) {
    const raw = (S0 as S0Map)?.[f]?.[11];
    const tot = Number.isFinite(+raw) && +raw > 0 ? +raw : (OUT_FB[f] || 0);
    if (tot <= 0) continue;
    for (const [t, w] of byFrom[f]) {
      const val = r1(tot * w);
      if (val >= 1) r[f + '>' + t] = val;
    }
  }
  // restul: gazdele care mai au loc în date primesc din originile rămase
  const lip: Nums = {}, rest: Nums = {};
  for (const h of IDS) if (alive(s, h)) lip[h] = s8(h, 10, 0) * 0.8;
  for (const k in r) lip[k.slice(4)] -= r[k];
  for (const o of IDS) if (alive(s, o) && o !== 'PSE') rest[o] = s8(o, 11, 0) - sum(Object.keys(r).filter(k => k.startsWith(o)), k => r[k]);
  for (const o of Object.keys(rest).sort((x, y) => rest[y] - rest[x]).slice(0, 14)) {
    const L = Object.keys(lip).filter(h => h !== o && lip[h] > 25 && !r[o + '>' + h])
      .sort((x, y) => lip[y] / Math.pow(300 + dist(o, y), 0.8) - lip[x] / Math.pow(300 + dist(o, x), 0.8)).slice(0, 3);
    for (const h of L) {
      const v = r1(Math.min(lip[h], rest[o] * 0.45));
      if (v < 12) continue;
      r[o + '>' + h] = v;
      lip[h] -= v;
      rest[o] -= v;
    }
  }
  return trimR(r);
};

const trimR = (r: Nums): Nums => {
  const entries = Object.entries(r).filter(([k, v]) => {
    const [a, b] = k.split('>');
    return a && b && a !== b && Number.isFinite(+v) && +v >= 1;
  }).sort((a, b) => b[1] - a[1]).slice(0, 90);
  const out: Nums = {};
  for (const [k, v] of entries) out[k] = r1(v);
  return out;
};

const movePeople = (s: GameState, from: Id, to: Id | null | undefined, x: number, kind = 'ref') => {
  if (!(x > 0) || !alive(s, from)) return;
  const maxX = Math.max(0, (s.C[from].pop || 0) - 0.005);
  const q = Math.min(x, maxX);
  if (q <= 1e-6) return;
  if (typeof PO.move === 'function') {
    PO.move(s, from, to && alive(s, to) ? to : null, q, kind);
  } else {
    s.C[from].pop = r3(Math.max(0.005, s.C[from].pop - q));
    if (to && alive(s, to)) s.C[to].pop = r3(s.C[to].pop + q);
  }
};

const hitPeople = (s: GameState, id: Id, x: number, kind = 'fam') => {
  if (!(x > 0) || !alive(s, id)) return;
  const maxX = Math.max(0, (s.C[id].pop || 0) - 0.005);
  const q = Math.min(x, maxX);
  if (q <= 1e-6) return;
  if (typeof PO.hit === 'function') {
    PO.hit(s, id, q, kind);
  } else {
    s.C[id].pop = r3(Math.max(0.005, s.C[id].pop - q));
  }
};

// ---------- stare (lazy, sigură pentru salvări vechi) ----------
export const ensure = (s: GameState): OamState => {
  if (!s.o8 || typeof s.o8 !== 'object') {
    const st = defSt(s);
    const pol = defPol(s);
    s.o8 = {
      c0: 1,
      m0: s.m || 0,
      r: seedCorridors(s),
      f: {},
      fw: {},
      a: {},
      pol,
      int: r3(pol === 3 ? 0.5 : pol === 2 ? 0.38 : pol === 1 ? 0.18 : 0.08),
      st,
      stT: closestRes(st),
      ra: 0,
      bn: 0,
      wp: 0,
      w: 0,
      nw: -3,
      cd: {}
    };
  }
  const o = s.o8;
  if (!o.h0) {
    o.h0 = shares(s);
    o.sh = {...o.h0};
    o.b0 = eff0(s);
  }
  if (!o.c0) {
    o.c0 = 1;
    o.r = o.r && Object.keys(o.r).length ? trimR(o.r) : seedCorridors(s);
  }
  if (!o.r || typeof o.r !== 'object') o.r = {};
  if (!o.f || typeof o.f !== 'object') o.f = {};
  if (!o.fw || typeof o.fw !== 'object') o.fw = {};
  if (!o.a || typeof o.a !== 'object') o.a = {};
  if (!o.cd || typeof o.cd !== 'object') o.cd = {};
  if (!Number.isInteger(o.pol) || o.pol < 0 || o.pol > 3) o.pol = defPol(s);
  if (!Number.isFinite(+o.int)) o.int = 0.35;
  o.int = r3(clamp(o.int, 0, 1));
  if (!Number.isFinite(+o.st)) o.st = defSt(s);
  o.st = r3(clamp(o.st, 0, 12));
  if (!Number.isInteger(o.stT) || o.stT < 0 || o.stT > 3) o.stT = closestRes(o.st);
  o.ra = o.ra ? 1 : 0;
  o.bn = o.bn ? 1 : 0;
  o.wp = r3(clamp(Number.isFinite(+o.wp) ? +o.wp : 0, 0, 0.25));
  o.w = Math.max(0, Math.round(+o.w || 0));
  if (!Number.isFinite(+o.nw)) o.nw = -3;
  if (o.m0 == null) o.m0 = s.m || 0;
  return o;
};

// ---------- statistici pure de refugiați ----------
const hostStats = (s: GameState, id: Id) => {
  const r = s?.o8?.r;
  const host: HostItem[] = [];
  let hostN = 0;
  if (r) {
    for (const k in r) {
      const v = +r[k] || 0;
      if (v < 0.5) continue;
      const to = k.slice(4);
      if (to === id) {
        const from = k.slice(0, 3);
        if (alive(s, from)) {
          host.push({i: from, n: r1(v)});
          hostN += v;
        }
      }
    }
  }
  host.sort((a, b) => b.n - a.n);
  const pop = Math.max(0.01, s?.C?.[id]?.pop || D[id]?.pop || 1);
  const share = r3(hostN / (pop * 1000) * 100);
  return {host, hostN: r1(hostN), share};
};

// câți refugiați are fiecare țară, în procente din populație
const shares = (s: GameState): Nums => {
  const t: Nums = {};
  for (const k in s.o8?.r || {}) t[k.slice(4)] = (t[k.slice(4)] || 0) + (+s.o8!.r[k] || 0);
  for (const id in t) { t[id] = r1(t[id] / Math.max(0.01, (s.C[id]?.pop || 1) * 10)); if (t[id] < 0.5) delete t[id]; }
  return t;
};

const outStats = (s: GameState, id: Id) => {
  const r = s?.o8?.r;
  const out: HostItem[] = [];
  let outN = 0;
  if (r) {
    for (const k in r) {
      const v = +r[k] || 0;
      if (v < 0.5) continue;
      const from = k.slice(0, 3);
      if (from === id) {
        const to = k.slice(4);
        if (alive(s, to)) {
          out.push({i: to, n: r1(v)});
          outN += v;
        }
      }
    }
  }
  out.sort((a, b) => b.n - a.n);
  return {out, outN: r1(outN)};
};

const occMap = (s: GameState): Nums => {
  const m: Nums = {};
  const L = FR.occAll?.(s);
  if (Array.isArray(L)) {
    for (const x of L) {
      if (x?.id && x.q > (m[x.id] || 0)) m[x.id] = clamp(+x.q, 0, 1);
    }
  }
  return m;
};

const warState = (s: GameState, id: Id) => {
  let home = 0, lim = 0, age = 0;
  for (const w of s?.wars || []) {
    if (w.tru) continue;
    if (w.d?.[0] === id) {
      if (w.lim) lim = 1;
      else {
        home = 1;
        age = Math.max(age, (s.m || 0) - (w.m0 || 0));
      }
    }
  }
  return {home, lim, age};
};

const sanWeight = (s: GameState, id: Id) => {
  let w = 0;
  for (const k in s?.san || {}) {
    if (k.slice(4) !== id) continue;
    const a = k.slice(0, 3);
    if (!alive(s, a)) continue;
    w += clamp((s.C[a].gdp || 0) / 10000, 0.1, 1);
  }
  if (s?.un?.sn?.[id]) w += 2;
  if (s?.eu?.sn?.[id]) w += 1.4;
  return w;
};

// ---------- securitate alimentară (PURE) ----------
const fsBreak = (s: GameState, id: Id, occQ: number | null = null) => {
  if (!alive(s, id)) return {v: 100, why: [] as [string, number][]};
  const c = s.C[id];
  const gpc = (c.gdp || 0.05) * 1000 / Math.max(0.01, c.pop || 0.01);
  const devLive = clamp((Math.log10(Math.max(100, gpc)) - 2.7) / 2.3 * 78 + 13, 8, 94);
  const imp = impOf(id);
  const own = 1 - imp / 100;
  const und = undOf(id);
  const yf = yieldOf(s, id);
  const wp = wpRaw(s);
  const isMe = id === s.me;
  const o = s.o8;
  const stM = isMe ? clamp(Number.isFinite(+o?.st!) ? +o!.st! : defSt(s), 0, 12) : 0;

  const base = 76;
  const wealthPts = (devLive - 45) * 0.45;
  const undPts = -und * 0.55;
  const harvPts = (yf - 1) * (40 + 45 * own);

  const afford = clamp((100 - devLive) / 80, 0.12, 1.15);
  const stShield = isMe ? clamp(stM / 8, 0, 0.65) : 0;
  let pricePts = 0;
  if (wp > 1) pricePts = -(wp - 1) * (imp / 100) * 58 * afford * (1 - stShield);
  else if (wp < 1) pricePts = (1 - wp) * (imp / 100) * 14;

  const ws = warState(s, id);
  const occ = occQ == null ? (occMap(s)[id] || 0) : occQ;
  let warPts = 0;
  if (ws.home) warPts -= 16;
  else if (ws.lim) warPts -= 5;
  if (occ > 0.04) warPts -= Math.min(22, occ * 28);

  const stb = Number.isFinite(+c.st) ? +c.st : 50;
  const stPts = stb < 28 ? -(28 - stb) * 0.45 : 0;

  const sw = sanWeight(s, id);
  const sanPts = sw > 0 ? -Math.min(18, sw * 4.5 * (0.3 + 0.7 * imp / 100)) : 0;

  const aidPts = clamp(+(o?.a?.[id] || 0), 0, 26);

  let polPts = 0;
  if (isMe && o) {
    if (stM > 1.5) polPts += Math.min(10, (stM - 1.5) * 1.15);
    else if (stM < 0.8) polPts -= (0.8 - stM) * 2.5;
    if (o.ra) polPts += 6;
    if (o.bn && isGrainExp(id)) polPts += clamp(8 * own, 2, 7);
  }

  const v = r1(clamp(base + wealthPts + undPts + harvPts + pricePts + warPts + stPts + sanPts + aidPts + polPts, 0, 100));
  const L: [string, number][] = [['Nivel de bază', base]];
  if (Math.abs(wealthPts) >= 0.4) L.push(['Venit pe locuitor', r1(wealthPts)]);
  if (Math.abs(undPts) >= 0.4) L.push(['Subnutriție la pornire', r1(undPts)]);
  if (Math.abs(harvPts) >= 0.4) L.push([`Recoltă (${pc(yf * 100, 0)} din normal)`, r1(harvPts)]);
  if (Math.abs(pricePts) >= 0.4) L.push([`Importuri (${pc(imp, 0)}) și preț mondial`, r1(pricePts)]);
  if (Math.abs(warPts) >= 0.4) L.push(['Război și ocupație', r1(warPts)]);
  if (Math.abs(stPts) >= 0.4) L.push(['Instabilitate internă', r1(stPts)]);
  if (Math.abs(sanPts) >= 0.4) L.push(['Sancțiuni și blocaje', r1(sanPts)]);
  if (Math.abs(aidPts) >= 0.4) L.push(['Ajutor alimentar primit', r1(aidPts)]);
  if (Math.abs(polPts) >= 0.4) L.push(['Rezerve și măsuri interne', r1(polPts)]);
  return {v, why: L};
};

export const fs = (s: GameState, id: Id = s.me) => fsBreak(s, id).v;

// ---------- costuri ----------
export const resMonthCost = (s: GameState) => {
  const g = Math.max(0.05, G.gd(s));
  const dev = devOf(s.me);
  const shareGdp = clamp(0.00135 - dev * 0.000008, 0.0006, 0.0013);
  return r3(g * shareGdp * wpRaw(s));
};

const hostGrossCostPct = (pol: number, share: number, integ: number) => {
  const unit = [0.008, 0.055, 0.11, 0.17][pol] || 0;
  return r3(clamp(unit * share * (1 - 0.35 * integ), 0, 1.8));
};

export const aidCost = (s: GameState, id: Id, q = 1) => {
  if (!alive(s, id) || id === s.me) return 0;
  const lv = clamp(Math.round(+q || 1), 1, 3);
  const mult = [0, 1.5, 3, 5.5][lv];
  const wp = wpRaw(s);
  const popScale = clamp(Math.pow((s.C[id].pop || 1) / 20, 0.25), 0.55, 1.45);
  return r3(Math.max(0.001, G.unit(s) * mult * wp * popScale));
};

// ---------- acțiuni jucător: refugiați ----------
export const polWhy = (s: GameState, k: number) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!Number.isInteger(k) || k < 0 || k > 3) return 'Nivel invalid.';
  const o = s.o8;
  if (o && o.pol === k) return 'Aceasta este regula de acum.';
  if (o && (o.cd?.pol || 0) > s.m) return 'Ai schimbat regula de curând. Mai așteaptă ' + mo(o.cd.pol - s.m) + '.';
  if ((s.pc || 0) < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const setPol = (s: GameState, k: number) => {
  const err = polWhy(s, k);
  if (err) return err;
  const o = ensure(s);
  const prev = o.pol;
  o.pol = k;
  o.cd.pol = s.m + 6;
  s.pc = clamp((s.pc || 0) - 4);
  const d = k - prev;
  const ho = ownHome(s.me);
  const homeF = clamp((100 - ho) / 35, 0.6, 1.4);
  G.mood(s, {
    nat: r1(-d * 3.2 * (d > 0 ? 1 : 0.8)),
    tin: r1(d * 1.8),
    cla: r1(d * (d > 0 ? -0.6 * homeF : -0.8)),
    ant: r1(k === 3 ? 2.2 : prev === 3 ? -2 : 0)
  });
  s.flags.lib = r3(clamp((s.flags.lib || 0) + (k === 0 ? -2.2 : prev === 0 ? 1.8 : d * 0.4), -18, 12));
  const {host} = hostStats(s, s.me);
  if (host.length) {
    const rw = why('Politica pentru refugiați: ' + POLR[k].n);
    try {
      for (const h of host.slice(0, 5)) addRel(s, s.me, h.i, d * 2.5);
    } finally {
      why(rw);
    }
  }
  G.news(s, `${N(s.me)}: regulă nouă pentru refugiați`, `${POLR[k].n}. ${POLR[k].d}`, {me: 1});
  return `Politica este acum „${POLR[k].n}”. Efectele asupra bugetului și integrării se văd treptat.`;
};

export const askWhy = (s: GameState) => {
  if (s.op) return 'Asta decide guvernul.';
  const o = s.o8;
  const {hostN, share} = hostStats(s, s.me);
  if (hostN < 10 && share < 0.25) return 'Numărul persoanelor găzduite este mic. Partenerii nu oferă sprijin special.';
  if (o && (o.cd?.ask || 0) > s.m) return 'Poți cere din nou sprijin din ' + dateOf(o.cd.ask) + '.';
  if ((s.pc || 0) < 3) return 'Ai nevoie de 3 capital politic.';
  return '';
};

export const ask = (s: GameState) => {
  const err = askWhy(s);
  if (err) return err;
  const o = ensure(s);
  const {host, hostN, share} = hostStats(s, s.me);
  s.pc = clamp((s.pc || 0) - 3);
  o.cd.ask = s.m + 12;
  const partners = IDS.filter(j =>
    j !== s.me && alive(s, j) && !G.atWar(s, s.me, j) &&
    rel(s, s.me, j) > 15 && s.C[j].st > 35 && devOf(j) > 45 &&
    (s.C[j].gdp > G.gd(s) * 0.2 || G.same(s, s.me, j, ['UE', 'NATO', 'G7']))
  ).sort((a, b) => rel(s, s.me, b) * Math.sqrt(s.C[b].gdp) - rel(s, s.me, a) * Math.sqrt(s.C[a].gdp)).slice(0, 5);

  if (!partners.length) {
    return 'Niciun partener apropiat nu are acum resurse sau relații destul de bune ca să ajute.';
  }
  const avgRel = sum(partners, j => rel(s, s.me, j)) / partners.length;
  const factor = clamp((avgRel - 5) / 70 + Math.min(0.4, share / 8), 0.15, 1.15);
  const money = r3(clamp(G.unit(s) * (1.2 + Math.min(6, hostN / 120)) * factor, 0, G.gd(s) * 0.004));
  G.earn(s, money, 'soc', 'Sprijin parteneri: refugiați');

  let movedK = 0;
  if (host.length && hostN >= 25 && avgRel > 28) {
    const targetFrac = clamp(0.03 + 0.07 * factor, 0.02, 0.11);
    const maxMove = Math.min(hostN * targetFrac, 90);
    const perP = maxMove / partners.length;
    const orig = host[0].i;
    const keyO = orig + '>' + s.me;
    let avail = o.r[keyO] || 0;
    for (const p of partners) {
      if (avail < 2) break;
      const take = r1(Math.min(perP, avail - 1, s.C[p].pop * 1000 * 0.004));
      if (take < 1) continue;
      avail -= take;
      const kp = orig + '>' + p;
      o.r[kp] = r1((o.r[kp] || 0) + take);
      movePeople(s, s.me, p, take / 1000, 'ref');
      movedK += take;
    }
    if (avail >= 1) o.r[keyO] = r1(avail);
    else delete o.r[keyO];
    o.r = trimR(o.r);
  }
  const rw = why('Ai cerut sprijin pentru refugiați');
  try {
    for (const p of partners) addRel(s, s.me, p, -Math.round(clamp(1.5 + factor * 1.5, 1, 4)));
  } finally {
    why(rw);
  }
  G.mood(s, {cla: 1, nat: 0.8});
  if (movedK >= 1) {
    G.news(s, 'Sprijin extern pentru refugiații găzduiți', `${M(money)} și ${fmtK(movedK)} de persoane preluate de ${partners.length} parteneri.`, {me: 1});
    return `Partenerii oferă ${M(money)} și preiau ${fmtK(movedK)} de persoane. Relația cu ei scade ușor.`;
  }
  return `Partenerii trimit ${M(money)} pentru cheltuieli, fără preluare de persoane deocamdată.`;
};

export const backWhy = (s: GameState) => {
  if (s.op) return 'Asta decide guvernul.';
  const o = s.o8;
  const {outN} = outStats(s, s.me);
  if (outN < 1) return 'Nu există un număr semnificativ de cetățeni plecați ca refugiați.';
  const ws = warState(s, s.me);
  if (ws.home) return 'Întoarcerea organizată cere pace sau armistițiu pe teritoriul țării.';
  if (o?.f?.[s.me]) return 'Este încă foamete în țară. Oamenii nu se pot întoarce în siguranță.';
  if (o && (o.cd?.back || 0) > s.m) return 'Ai lansat deja un program de întoarcere. Revino din ' + dateOf(o.cd.back) + '.';
  if ((s.pc || 0) < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const back = (s: GameState) => {
  const err = backWhy(s);
  if (err) return err;
  const o = ensure(s);
  const {out, outN} = outStats(s, s.me);
  s.pc = clamp((s.pc || 0) - 4);
  o.cd.back = s.m + 12;
  const cost = r3(G.unit(s) * clamp(1 + outN / 600, 1, 5));
  G.pay(s, cost, 'soc', 'Program de întoarcere acasă');
  const stb = clamp(s.C[s.me].st || 50, 10, 95);
  const frac = clamp(0.06 + stb / 100 * 0.09, 0.05, 0.16);
  let backK = 0;
  for (const x of out) {
    const k = s.me + '>' + x.i;
    const take = r1(Math.min(x.n * frac, x.n));
    if (take < 0.5) continue;
    const left = x.n - take;
    if (left >= 1) o.r[k] = r1(left);
    else delete o.r[k];
    movePeople(s, x.i, s.me, take / 1000, 'ref');
    backK += take;
  }
  s.C[s.me].st = r1(clamp(s.C[s.me].st + 1.5));
  G.mood(s, {nat: 2.2, cla: 1.4, tin: 1});
  G.news(s, `${N(s.me)}: program de întoarcere pentru cetățenii plecați`, `${fmtK(backK)} de persoane revin acasă. Cost: ${M(cost)}.`, {me: 1});
  return `Program lansat: ${fmtK(backK)} de persoane se întorc acasă. Cost: ${M(cost)}.`;
};

// ---------- acțiuni jucător: hrană ----------
export const stV = (s: GameState) => {
  const o = s?.o8;
  if (o && Number.isInteger(o.stT) && o.stT >= 0 && o.stT <= 3) return o.stT;
  return closestRes(defSt(s));
};

export const stWhy = (s: GameState, k: number) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!Number.isInteger(k) || k < 0 || k > 3) return 'Țintă invalidă.';
  const o = s.o8;
  if (stV(s) === k) return `Rezerva țintită este deja de ${RES[k]} ${RES[k] === 1 ? 'lună' : 'luni'}.`;
  if (o && (o.cd?.st || 0) > s.m) return 'Ai modificat rezerva de curând. Mai așteaptă ' + mo(o.cd.st - s.m) + '.';
  if ((s.pc || 0) < 3) return 'Ai nevoie de 3 capital politic.';
  return '';
};

export const setSt = (s: GameState, k: number) => {
  const err = stWhy(s, k);
  if (err) return err;
  const o = ensure(s);
  const tgt = RES[k];
  const prev = o.st;
  o.stT = k;
  o.cd.st = s.m + 6;
  s.pc = clamp((s.pc || 0) - 3);
  if (tgt > prev) {
    const add = tgt - prev;
    const cost = r3(add * resMonthCost(s));
    G.pay(s, cost, 'soc', `Rezervă de cereale: ${tgt} luni`);
    o.st = r3(tgt);
    G.mood(s, {fer: 1.5, pen: 0.8});
    if (tgt >= 6) G.news(s, `${N(s.me)}: rezerva de cereale crește la ${tgt} luni`, `Achiziție la prețul mondial actual (${nf(wpRaw(s), 2)}). Cost: ${M(cost)}.`, {me: 1});
    return `Ai cumpărat cereale până la ${tgt} luni de rezervă. Cost: ${M(cost)} (depozitarea se plătește lunar).`;
  }
  return `Ținta scade la ${tgt} ${tgt === 1 ? 'lună' : 'luni'}. Stocul excedentar se consumă treptat, iar costul de depozitare scade.`;
};

export const ration = (s: GameState) => (s?.o8?.ra ? 1 : 0);

export const rationWhy = (s: GameState, on: boolean | number | null = null) => {
  if (s.op) return 'Asta decide guvernul.';
  const cur = ration(s);
  const tgt = on == null ? (cur ? 0 : 1) : (on ? 1 : 0);
  if (tgt === cur) return tgt ? 'Raționalizarea este deja activă.' : 'Raționalizarea nu este activă.';
  if (tgt === 1 && fs(s, s.me) >= 45) return `Raționalizarea se activează doar când siguranța alimentară coboară sub 45 (acum: ${nf(fs(s, s.me), 0)}).`;
  const o = s.o8;
  if (o && (o.cd?.ra || 0) > s.m) return 'Mai așteaptă ' + mo(o.cd.ra - s.m) + ' înainte de a schimba din nou.';
  if (tgt === 1 && (s.pc || 0) < 3) return 'Ai nevoie de 3 capital politic.';
  return '';
};

export const setRation = (s: GameState, on: boolean | number | null = null) => {
  const err = rationWhy(s, on);
  if (err) return err;
  const o = ensure(s);
  const tgt = on == null ? (o.ra ? 0 : 1) : (on ? 1 : 0);
  o.ra = tgt;
  o.cd.ra = s.m + 3;
  if (tgt === 1) {
    s.pc = clamp((s.pc || 0) - 3);
    G.mood(s, {cla: -4.5, tin: -3, ant: -3, mun: -1.5, pen: -1});
    G.news(s, `${N(s.me)}: intră în vigoare cartelele alimentare`, 'Scopul este împărțirea egală a stocurilor și reducerea pierderilor omenești.', {me: 1, big: 1});
    return 'Raționalizarea este activă. Prețurile și riscul de decese scad, dar nemulțumirea publică crește.';
  }
  G.mood(s, {cla: 2.5, tin: 1.8, ant: 1.5});
  return 'Raționalizarea a fost ridicată. Rafturile revin la vânzarea liberă.';
};

export const banWhy = (s: GameState, on: boolean | number | null = null) => {
  if (s.op) return 'Asta decide guvernul.';
  const o = s.o8;
  const cur = o?.bn ? 1 : 0;
  const tgt = on == null ? (cur ? 0 : 1) : (on ? 1 : 0);
  if (tgt === cur) return tgt ? 'Interdicția de export este deja în vigoare.' : 'Nu există nicio interdicție de export.';
  if (tgt === 1 && !isGrainExp(s.me)) return 'Țara ta importă cea mai mare parte din hrană. Nu ai export semnificativ de blocat.';
  if (o && (o.cd?.bn || 0) > s.m) return 'Mai așteaptă ' + mo(o.cd.bn - s.m) + ' înainte de a schimba regula.';
  if (tgt === 1 && (s.pc || 0) < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const setBan = (s: GameState, on: boolean | number | null = null) => {
  const err = banWhy(s, on);
  if (err) return err;
  const o = ensure(s);
  const tgt = on == null ? (o.bn ? 0 : 1) : (on ? 1 : 0);
  o.bn = tgt;
  o.bm = s.m;
  o.cd.bn = s.m + 4;
  if (tgt === 1) {
    s.pc = clamp((s.pc || 0) - 4);
    const w = EXP_FB[s.me] || 0.22;
    o.wp = r3(clamp(w / 10 * 0.65, 0.015, 0.08));
    G.mood(s, {fer: -5.5, ant: -2.2, pen: 2.4, mun: 1.8});
    const rw = why('Interdicție de export pentru cereale');
    try {
      for (const i of IDS) {
        if (i !== s.me && alive(s, i) && impOf(i) > 50 && G.share(s, i) > 0.01) {
          addRel(s, s.me, i, -3.5);
        }
      }
    } finally {
      why(rw);
    }
    G.news(s, `${N(s.me)}: exporturile de cereale sunt oprite`, `Prețul intern se domolește, iar prețul mondial urcă cu +${nf(o.wp, 2)}.`, {me: 1});
    return `Interdicție activată. Prețul mondial crește cu +${nf(o.wp, 2)}; fermierii și cumpărătorii externi sunt nemulțumiți.`;
  }
  o.wp = 0;
  G.mood(s, {fer: 3.2, ant: 1.2});
  return 'Exporturile de cereale sunt reluate. Presiunea suplimentară pe prețul mondial dispare.';
};

export const aidWhy = (s: GameState, id: Id, q = 1) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, id) || id === s.me) return 'Țară invalidă.';
  if (![1, 2, 3].includes(Math.round(+q || 1))) return 'Pachet invalid.';
  if (G.atWar(s, s.me, id)) return 'Sunteți în război.';
  const o = s.o8;
  const f = o?.f?.[id];
  if (!f && fs(s, id) >= 35) return `${N(id)}: siguranța alimentară este ${nf(fs(s, id), 0)}. Nu cere ajutor alimentar de urgență.`;
  if (o && (o.cd?.['af' + id] || 0) > s.m) return 'Ai trimis deja hrană acolo de curând. Revino din ' + dateOf(o.cd['af' + id]) + '.';
  return '';
};

export const aidF = (s: GameState, id: Id, q = 1) => {
  const lv = clamp(Math.round(+q || 1), 1, 3);
  const err = aidWhy(s, id, lv);
  if (err) return err;
  const o = ensure(s);
  const cost = aidCost(s, id, lv);
  G.pay(s, cost, 'soc', 'Ajutor alimentar: ' + N(id));
  o.cd['af' + id] = s.m + 4;
  const boost = [0, 6, 12, 20][lv];
  o.a[id] = r1(clamp((o.a[id] || 0) + boost, 0, 26));
  const f = o.f[id];
  const savedK = f ? r1(Math.max(0.1, s.C[id].pop * [0, 0.00002, 0.0005, 0.0015][f.l] * 1000 * [0, 0.25, 0.5, 0.78][lv])) : 0;
  const relGain = [0, 5, 9, 14][lv];
  const rw = why('Ajutor alimentar trimis');
  try {
    addRel(s, s.me, id, relGain);
  } finally {
    why(rw);
  }
  s.C[id].st = r1(clamp(s.C[id].st + lv * 1.2));
  G.mood(s, {tin: lv * 0.6, nat: -lv * 0.4});
  G.news(s, `${N(s.me)}: ajutor alimentar pentru ${N(id)}`, `Pachet de ${M(cost)}. Siguranța alimentară acolo crește cu ${boost} puncte.`, {me: 1, c: id});
  return `Ai trimis hrană de ${M(cost)}. Siguranța alimentară acolo urcă cu ${boost} puncte, relația cu ${relGain} puncte${savedK > 0 ? `, iar în această lună pot fi evitate ≈ ${fmtK(savedK)} de decese` : ''}.`;
};

// ---------- efecte lunare (PURE) ----------
const eff0 = (s: GameState): OamEff => {
  const o = s?.o8;
  const {hostN, share} = hostStats(s, s.me);
  const pol = o ? clamp(Math.round(+o.pol || 0), 0, 3) : defPol(s);
  const integ = o ? clamp(+o.int || 0, 0, 1) : 0.35;
  const stM = o ? clamp(+o.st || 0, 0, 12) : defSt(s);
  const wp = wpRaw(s);
  const ho = ownHome(s.me);
  const homeF = clamp((100 - ho) / 35, 0.6, 1.4);

  let g = 0, st = 0, inf = 0, exp = 0, rev = 0;
  const m: Nums = {};

  // refugiați găzduiți
  if (share > 0.05) {
    exp += hostGrossCostPct(pol, share, integ);
    if (pol === 3) {
      rev += 0.14 * share * integ;
      g += 0.11 * share * integ - 0.04 * Math.min(4, share) * (1 - integ);
    } else if (pol === 2) {
      rev += 0.055 * share * integ;
      g += 0.045 * share * integ - 0.025 * Math.min(4, share) * (1 - integ);
    } else if (pol === 1) {
      rev += 0.01 * share * integ;
      g -= 0.015 * Math.min(5, share);
    }
    const tens = (share > 1 ? (share - 1) * 0.9 : 0) + (share > 3 ? (share - 3) * 1.3 : 0) + (share > 6 ? (share - 6) * 1.6 : 0);
    if (tens > 0) {
      const polT = [0.4, 1.15, 0.95, 1.25][pol];
      st -= Math.min(11, tens * polT * (1 - 0.3 * integ));
      m.nat = r3(-Math.min(7, tens * 0.65 * (pol >= 2 ? 1.15 : 0.85)));
      if (pol >= 2) m.cla = r3(-Math.min(4, tens * 0.25 * homeF));
    }
  }

  // rezervă de cereale
  exp += stM * 0.012;
  if (wp > 1) {
    const sh = clamp(stM / 12, 0, 0.72);
    inf -= (wp - 1) * sh * 0.75;
  }

  // raționalizare și blocaj export
  if (o?.ra) {
    inf -= 0.15 + Math.max(0, wp - 1) * 0.25;
    g -= 0.08;
    st += o.f?.[s.me] ? 1.5 : -1.5;
  }
  if (o?.bn && isGrainExp(s.me)) {
    const v = clamp(1 - (s.m - (o.bm ?? s.m)) / 12, -0.4, 1);
    inf -= 0.35 * v;
    g -= 0.08 + (1 - v) * 0.12;
    m.fer = r3((m.fer || 0) - 0.8);
  }

  // foamete acasă
  const f = o?.f?.[s.me];
  if (f) {
    g -= [0, 0.7, 1.4, 2.2][f.l] || 0;
    st -= [0, 8, 14, 22][f.l] || 0;
    inf += [0, 1.5, 3, 4.5][f.l] || 0;
  }

  return {
    g: r3(clamp(g, -2.5, 0.25)),
    st: r3(clamp(st, -25, 6)),
    inf: r3(clamp(inf, -2, 8)),
    exp: r3(clamp(exp, 0, 2.5)),
    rev: r3(clamp(rev, 0, 1.2)),
    m
  };
};

// ce exista deja la 1 ianuarie 2027 e în bugetul și stabilitatea de pornire, deci se scade
export const eff = (s: GameState): OamEff => {
  const e = eff0(s), b = s?.o8?.b0;
  if (!b) return e;
  const m = {...e.m};
  for (const k in b.m || {}) m[k] = r3((m[k] || 0) - b.m[k]);
  return {g: r3(clamp(e.g - b.g, -2.5, 0.35)), st: r3(e.st - b.st), inf: r3(e.inf - b.inf), exp: r3(e.exp - b.exp), rev: r3(e.rev - b.rev), m};
};

export const aiEff = (s: GameState, id: Id) => {
  if (!alive(s, id)) return {g: 0, st: 0};
  let g = 0, st = 0;
  const f = s?.o8?.f?.[id];
  if (f) {
    g -= [0, 0.6, 1.3, 2.1][f.l] || 0;
    st -= [0, 7, 13, 20][f.l] || 0;
  }
  const share = (s.o8?.sh?.[id] || 0) - (s.o8?.h0?.[id] || 0);
  if (share > 1.5) {
    const t = Math.min(10, (share - 1.5) * 0.7);
    g -= t * 0.04;
    st -= t * 0.7;
  }
  return {g: r3(g), st: r3(st)};
};

// ---------- pasul lunar (ieftin pentru 196 de țări) ----------
const pickHosts = (s: GameState, from: Id, nearCache: Record<Id, boolean>): [Id, number][] => {
  const mePol = s.o8?.pol ?? 2;
  const cands: Id[] = [];
  for (const j of IDS) {
    if (j === from || !alive(s, j) || G.atWar(s, from, j)) continue;
    const isNear = nearCache[j] != null ? nearCache[j] : near(from, j);
    if (!isNear) continue;
    cands.push(j);
  }
  if (cands.length < 4) {
    const extra = IDS.filter(j => j !== from && alive(s, j) && !G.atWar(s, from, j) && !cands.includes(j))
      .sort((a, b) => dist(from, a) - dist(from, b)).slice(0, 6);
    cands.push(...extra);
  }
  const scored: [Id, number][] = [];
  for (const j of cands) {
    const d = Math.max(250, dist(from, j));
    const border = D[from]?.b?.includes(j) ? 2.2 : 1;
    const ws = warState(s, j);
    const safe = (ws.home ? 0.15 : 1) * (s.C[j].st < 25 ? 0.25 : clamp(s.C[j].st / 60, 0.45, 1.15));
    const dv = 0.5 + devOf(j) / 90;
    const cult = D[from]?.r === D[j]?.r ? 1.4 : 1;
    const rl = clamp(1 + rel(s, from, j) / 140, 0.2, 1.6);
    const famP = s.o8?.f?.[j] ? 0.1 : 1;
    const polM = j === s.me ? [0.12, 0.75, 1.15, 1.35][mePol] : 1;
    const sc = border / Math.pow(d / 500, 1.15) * safe * dv * cult * rl * famP * polM;
    if (sc > 0.001) scored.push([j, sc]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  return scored.slice(0, 5);
};

export const step = (s: GameState) => {
  const o = ensure(s);
  const occ = occMap(s);
  const wp = wpRaw(s);
  let worldNewsUsed = 0;

  // 1. curățare ajutoare alimentare temporare și refugiați din țări dispărute
  for (const id in o.a) {
    if (!alive(s, id)) { delete o.a[id]; continue; }
    o.a[id] = r1(o.a[id] * 0.84);
    if (o.a[id] < 0.5) delete o.a[id];
  }
  for (const k in o.r) {
    const a = k.slice(0, 3), b = k.slice(4);
    if (!alive(s, a) || !alive(s, b)) delete o.r[k];
  }

  // 2. integrare și rezervă de cereale pentru jucător
  const intTgt = [0.06, 0.18, 0.58, 0.92][o.pol];
  const intRate = o.pol === 0 ? 0.025 : o.pol === 1 ? 0.015 : o.pol === 2 ? 0.022 : 0.03;
  o.int = r3(clamp(o.int + (intTgt - o.int) * intRate, 0, 1));

  const resTgt = RES[o.stT];
  if (o.st > resTgt + 0.01) {
    o.st = r3(Math.max(resTgt, o.st - 0.35));
  }
  if (o.bn && !isGrainExp(s.me)) {
    o.bn = 0;
    o.wp = 0;
  } else if (o.bn) {
    o.wp = r3(clamp((EXP_FB[s.me] || 0.22) / 10 * 0.65, 0.015, 0.08));
  } else if (o.wp > 0) {
    o.wp = 0;
  }

  // 3. securitate alimentară și foamete în întreaga lume
  const fsNow: Nums = {};
  const inc: Id[] = [], gata: Id[] = [];
  for (const id of IDS) {
    if (!alive(s, id)) {
      delete o.f[id];
      delete o.fw[id];
      continue;
    }
    const fsi = fsBreak(s, id, occ[id] || 0).v;
    fsNow[id] = fsi;

    if (id === s.me) {
      if (fsi < 22 && o.st > 0.2) {
        o.st = r3(Math.max(0, o.st - 0.5));
      }
      if (fsi < 22) {
        o.w++;
        if (o.w === 1) {
          G.news(s, 'Avertisment: rezervele de hrană scad rapid', `Siguranța alimentară a coborât la ${nf(fsi, 0)} din 100. Dacă nu se schimbă nimic în următoarele 3 luni, începe foametea.`, {me: 1, big: 1});
          if (!s.op && (s.q?.length || 0) < 1 && (o.cd.evFoam || 0) <= s.m) {
            s.q.push({k: 'ofoam', fs: r1(fsi), wp});
            o.cd.evFoam = s.m + 10;
          }
        }
      } else if (o.w > 0 && fsi >= 26) {
        o.w = Math.max(0, o.w - 1);
      }
    }

    const cur = o.f[id];
    if (!cur) {
      if (fsi < 18) {
        o.fw[id] = (o.fw[id] || 0) + 1;
        const need = id === s.me ? 4 : 4;
        const playerReady = id !== s.me || o.w >= 4;
        if (o.fw[id] >= need && playerReady) {
          o.f[id] = {m0: s.m, l: fsi < 10 ? 2 : 1, d: 0};
          if (id !== s.me) inc.push(id);
          else G.news(s, `${N(id)}: începe o criză de foamete`, `Siguranța alimentară a stat sub 18 timp de ${mo(o.fw[id])} (acum: ${nf(fsi, 0)}).`, {big: 1, c: id, me: id === s.me ? 1 : 0});
          o.nw = s.m;
          worldNewsUsed++;
        }
      } else if (o.fw[id]) {
        o.fw[id]--;
        if (o.fw[id] <= 0) delete o.fw[id];
      }
    } else {
      const nl = fsi < 8 ? 3 : fsi < 13 ? 2 : 1;
      if (fsi >= 26) {
        if (id !== s.me && cur.d >= 1) gata.push(id);
        if (id === s.me) {
          G.news(s, `${N(id)}: foametea se încheie`, `Siguranța alimentară a urcat la ${nf(fsi, 0)} din 100. Bilanț estimat: ${fmtK(cur.d)}.`, {c: id, me: id === s.me ? 1 : 0});
          worldNewsUsed++;
        }
        delete o.f[id];
        delete o.fw[id];
        continue;
      } else if (fsi >= 21 && cur.l === 1) {
        o.fw[id] = (o.fw[id] || 2) - 1;
        if (o.fw[id] <= 0) {
          delete o.f[id];
          delete o.fw[id];
          continue;
        }
      } else {
        cur.l = nl;
        o.fw[id] = Math.max(o.fw[id] || 1, 2);
      }

      // decese
      let rate = [0, 0.00002, 0.0005, 0.0015][cur.l] || 0.00002;
      if (id === s.me && o.ra) rate *= 0.6;
      const deadM = Math.max(0, (s.C[id].pop || 0) * rate);
      if (deadM > 0) {
        hitPeople(s, id, deadM, 'fam');
        cur.d = r3(cur.d + deadM * 1000);
      }

      // ajutor parțial automat din partea ONU și a țărilor bogate
      if (id !== s.me && (o.a[id] || 0) < 10 && rnd(s) < 0.35) {
        o.a[id] = r1((o.a[id] || 0) + 1.5 + cur.l * 0.9);
      }
    }
  }

  // o singură știre pe lună, oricâte țări ar fi
  const lst = (L: Id[]) => L.sort((a, b) => s.C[b].pop - s.C[a].pop).slice(0, 5).map(i => N(i)).join(', ') + (L.length > 5 ? ' și altele' : '');
  if (inc.length) {
    const p = sum(inc, i => s.C[i].pop);
    G.news(s, inc.length === 1 ? `Foamete: ${N(inc[0])}` : `Foamete în ${inc.length}${inc.length > 19 ? ' de' : ''} țări`, `${inc.length === 1 ? '' : lst(inc) + '. '}Acolo trăiesc ${fmtK(p * 1000)} de oameni, iar hrana nu mai ajunge de patru luni.`, {big: 1, c: inc[0]});
    o.nw = s.m; worldNewsUsed++;
  }
  if (gata.length) {
    G.news(s, gata.length === 1 ? `S-a încheiat foametea: ${N(gata[0])}` : `Foametea s-a încheiat în ${gata.length}${gata.length > 19 ? ' de' : ''} țări`, gata.length === 1 ? 'Recolta și ajutoarele acoperă din nou nevoile.' : lst(gata) + '.', {c: gata[0]});
    worldNewsUsed++;
  }

  // ridicare automată a raționalizării dacă situația revine clar la normal
  if (o.ra && (fsNow[s.me] || 50) >= 60) {
    o.ra = 0;
    G.news(s, 'Cartelele alimentare sunt retrase', `Siguranța alimentară a revenit la ${nf(fsNow[s.me], 0)} din 100.`, {me: 1});
  }

  // 4. fluxuri noi de refugiați
  let bigWave: {from: Id; n: number} | null = null;
  // cât e deja plină fiecare gazdă: țările mici se umplu, iar oamenii merg mai departe
  const pl0: Nums = {};
  for (const k in o.r) pl0[k.slice(4)] = (pl0[k.slice(4)] || 0) + o.r[k];
  const plin = (h: Id) => (pl0[h] || 0) / Math.max(1, (s.C[h]?.pop || 0.01) * 10);
  for (const from of IDS) {
    if (!alive(s, from)) continue;
    const c = s.C[from];
    const ws = warState(s, from);
    const oq = occ[from] || 0;
    const fm = o.f[from];
    let sharePop = 0;

    if (ws.home || oq > 0.15) {
      const base = ws.home ? 0.0018 + Math.min(0.0038, (oq * 0.004 + (ws.age < 12 ? 0.0012 : 0.0002))) : oq * 0.0022;
      const fade = ws.age > 12 ? Math.max(0.13, Math.exp(-(ws.age - 12) / 20)) : 1;
      sharePop += base * fade;
    }
    if (fm) sharePop += [0, 0.0008, 0.002, 0.0045][fm.l];
    if (c.st < 15) sharePop += (15 - c.st) * 0.00016;
    if (sharePop <= 0.0001) continue;

    sharePop = Math.min(sharePop, 0.007);
    const outM = c.pop * sharePop;
    const outK = outM * 1000;
    if (outK < 1.2) continue;

    const hosts: [Id, number][] = pickHosts(s, from, {}).map(([h, w]) => [h, w / (1 + Math.pow(plin(h) / 2.2, 3))]);
    if (!hosts.length) continue;
    const wSum = sum(hosts, x => x[1]);
    let turnedAway = 0;
    for (const [to, w] of hosts) {
      const qK = outK * w / wSum;
      if (qK < 0.6) continue;
      if (to === s.me && o.pol === 0) {
        turnedAway += qK;
        continue;
      }
      const k = from + '>' + to;
      o.r[k] = r1((o.r[k] || 0) + qK);
      pl0[to] = (pl0[to] || 0) + qK;
      movePeople(s, from, to, qK / 1000, 'ref');
      if (to === s.me && qK >= 4 && (!bigWave || qK > bigWave.n)) {
        bigWave = {from, n: r1(qK)};
      }
    }
    if (turnedAway >= 1) {
      s.flags.lib = r3(clamp((s.flags.lib || 0) - 0.15, -18, 12));
      const rw = why('Refugiați întorși la graniță');
      try {
        addRel(s, s.me, from, -1.5);
      } finally {
        why(rw);
      }
    }
  }

  // cine stă într-o țară prea plină pleacă, încet, spre alta mai mare
  for (const k of Object.keys(o.r)) {
    const from = k.slice(0, 3), h = k.slice(4);
    if (plin(h) < 6 || (o.r[k] || 0) < 40 || !alive(s, from) || !alive(s, h)) continue;
    const L = pickHosts(s, from, {}).filter(([j]) => j !== h && j !== s.me && plin(j) < 2.5);
    if (!L.length) continue;
    const q = r1(o.r[k] * 0.025), j = L[0][0], k2 = from + '>' + j;
    o.r[k] = r1(o.r[k] - q);
    o.r[k2] = r1((o.r[k2] || 0) + q);
    pl0[h] -= q;
    pl0[j] = (pl0[j] || 0) + q;
    movePeople(s, h, j, q / 1000, 'ref');
  }

  // 5. întoarcerea acasă când e pace și stabilitate
  let bigReturn: {from: Id; n: number} | null = null;
  for (const k of Object.keys(o.r)) {
    const from = k.slice(0, 3), to = k.slice(4);
    const val = +o.r[k] || 0;
    if (val < 1 || !alive(s, from) || !alive(s, to)) {
      delete o.r[k];
      continue;
    }
    const ws = warState(s, from);
    if (ws.home || (occ[from] || 0) > 0.12 || o.f[from] || s.C[from].st < 35) continue;
    const rate = clamp(0.015 + (s.C[from].st - 35) * 0.0003, 0.015, 0.03);
    const retK = val * rate;
    if (retK < 0.15) continue;
    const left = val - retK;
    if (left >= 1) o.r[k] = r1(left);
    else delete o.r[k];
    movePeople(s, to, from, retK / 1000, 'ref');
    if (to === s.me && val >= 20 && (!bigReturn || val > bigReturn.n)) {
      bigReturn = {from, n: r1(val)};
    }
  }
  o.r = trimR(o.r);
  o.sh = shares(s);

  // 6. carduri de decizie (cel mult unul în coadă și doar la guvernare)
  if (!s.op && (s.q?.length || 0) < 1) {
    const hs = hostStats(s, s.me);
    if (bigWave && (o.cd.evRefu || 0) <= s.m) {
      s.q.push({k: 'orefu', from: bigWave.from, n: bigWave.n});
      o.cd.evRefu = s.m + 18;
    } else if (hs.share >= 2.2 && (o.cd.evCap || 0) <= s.m && rnd(s) < 0.18) {
      s.q.push({k: 'ocap', n: hs.hostN, sh: hs.share});
      o.cd.evCap = s.m + 24;
    } else if (bigReturn && (o.cd.evInto || 0) <= s.m && rnd(s) < 0.25) {
      s.q.push({k: 'ointo', from: bigReturn.from, n: bigReturn.n});
      o.cd.evInto = s.m + 24;
    } else if ((o.cd.evFoab || 0) <= s.m) {
      const fList = Object.entries(o.f).filter(([id]) => id !== s.me && alive(s, id) && !G.atWar(s, s.me, id) && (near(s.me, id) || rel(s, s.me, id) > 25));
      if (fList.length && rnd(s) < 0.35) {
        const [tid, info] = fList[0];
        s.q.push({k: 'ofoab', id: tid, l: info.l});
        o.cd.evFoab = s.m + 18;
      }
    }
  }

  // 7. știre rară despre situația globală (cam una la 3 luni)
  if (!worldNewsUsed && s.m - o.nw >= 3 && rnd(s) < 0.22) {
    const t = top(s);
    if (t.length && t[0].n >= 200) {
      o.nw = s.m;
      G.news(s, `Oameni strămutați: cel mai mare flux rămâne între ${N(t[0].i)} și ${N(t[0].j)}`, `Sunt estimați ${fmtK(t[0].n)} de refugiați pe această rută.`);
    }
  }
};

// ---------- carduri de decizie ----------
export const EVS: Record<string, Ev> = {
  orefu: (s, q) => {
    if (!alive(s, q.from)) return null;
    const n = r1(Math.max(1, +q.n || 5));
    const u = G.unit(s);
    return {
      t: 'Noi familii ajung la frontieră',
      b: `Aproximativ ${fmtK(n)} de persoane vin dinspre ${N(q.from)} în căutare de siguranță. Cum răspunde țara ta?`,
      r: 'int',
      a: {pop: 1, teh: 2, dur: 0},
      o: [
        ['Graniță închisă și întoarceri', 'Cost minim acum; relații și libertăți în scădere', () => {
          const o = ensure(s);
          o.pol = 0;
          o.cd.pol = s.m + 4;
          s.flags.lib = r3(clamp((s.flags.lib || 0) - 2, -18, 12));
          G.mood(s, {nat: 4.5, tin: -3.5, cla: -1.5});
          const rw = why('Ai închis granița pentru refugiați');
          try { addRel(s, s.me, q.from, -10); } finally { why(rw); }
          return 'Frontiera este închisă. Cele mai multe familii sunt redirecționate spre alte state.';
        }],
        ['Cazare și acte temporare', `Cost ${M(u * 1.5)} pentru centre; echilibru intern`, () => {
          const o = ensure(s);
          G.pay(s, u * 1.5, 'soc', 'Cazare temporară refugiați');
          o.pol = Math.max(o.pol, 2);
          o.int = r3(clamp(o.int + 0.04, 0, 1));
          G.mood(s, {tin: 1.5, nat: -2.2});
          const rw = why('Ai primit refugiați cu acte temporare');
          try { addRel(s, s.me, q.from, 6); } finally { why(rw); }
          return `Ai deschis locuri de cazare temporară (${M(u * 1.5)}). Relația cu ${N(q.from)} crește.`;
        }],
        ['Drept de muncă și școală', `Cost ${M(u * 2.8)} acum; sprijină economia pe termen mediu`, () => {
          const o = ensure(s);
          G.pay(s, u * 2.8, 'soc', 'Integrare refugiați');
          o.pol = 3;
          o.int = r3(clamp(o.int + 0.08, 0, 1));
          G.mood(s, {tin: 3, ant: 2, nat: -5, cla: -1.5});
          const rw = why('Ai acordat drept de muncă refugiaților');
          try { addRel(s, s.me, q.from, 10); } finally { why(rw); }
          return `Familiile primesc drept de muncă și acces la școală (${M(u * 2.8)}). Integrarea urcă mai repede.`;
        }]
      ]
    };
  },

  ocap: (s, q) => {
    const n = r1(Math.max(10, +q.n || 50));
    const sh = r1(Math.max(1, +q.sh || 2.5));
    const u = G.unit(s);
    return {
      t: 'Centrele de primire sunt pline',
      b: `Țara ta găzduiește ${fmtK(n)} de refugiați (${pc(sh)} din populație), iar capacitatea actuală a fost depășită.`,
      r: 'dez',
      a: {pop: 1, teh: 0, dur: 2},
      o: [
        ['Extinzi centrele existente', `Cost ${M(u * 2.5)}; mai multă liniște pe termen scurt`, () => {
          const o = ensure(s);
          G.pay(s, u * 2.5, 'soc', 'Extindere centre de primire');
          s.C[s.me].st = r1(clamp(s.C[s.me].st + 2));
          o.int = r3(clamp(o.int + 0.03, 0, 1));
          G.mood(s, {mun: -0.8, tin: 1.5});
          return `Ai finanțat locuri noi în valoare de ${M(u * 2.5)}. Presiunea imediată scade.`;
        }],
        ['Împarți oamenii între regiuni', `Cost ${M(u * 1.1)}; tensiune locală moderată`, () => {
          const o = ensure(s);
          G.pay(s, u * 1.1, 'soc', 'Repartizare regională refugiați');
          o.int = r3(clamp(o.int + 0.06, 0, 1));
          G.mood(s, {nat: -2.2, cla: -1, tin: 1.2});
          return `Familiile sunt repartizate în mai multe județe și regiuni (${M(u * 1.1)}). Integrarea progresează mai ușor.`;
        }],
        ['Ceri sprijinul partenerilor', 'Fără cost din fond; depinde de relațiile externe', () => {
          if (!askWhy(s)) return ask(s);
          s.pc = clamp((s.pc || 0) + 1);
          return 'Partenerii au notat apelul tău, dar nu au deschis încă o schemă nouă de preluare.';
        }]
      ]
    };
  },

  ofoam: (s, q) => {
    const fsi = r1(clamp(+q.fs || fs(s, s.me), 0, 100));
    const wp = r3(Math.max(0.8, +q.wp || wpRaw(s)));
    const buyCost = r3(Math.max(G.unit(s) * 2.5, 3 * resMonthCost(s)));
    return {
      t: 'Trei luni până se golesc rafturile',
      b: `Siguranța alimentară a coborât la ${nf(fsi, 0)} din 100, cu prețul mondial al hranei la ${nf(wp, 2)}. Ce măsură iei acum?`,
      r: 'agr',
      a: {pop: 0, teh: 0, dur: 1},
      o: [
        ['Cumperi cereale la prețul zilei', `Cost ${M(buyCost)}; reumple stocurile imediat`, () => {
          const o = ensure(s);
          G.pay(s, buyCost, 'soc', 'Achiziție de urgență: cereale');
          o.st = r3(clamp(o.st + 3, 0, 12));
          o.a[s.me] = r1(clamp((o.a[s.me] || 0) + 12, 0, 26));
          o.w = 0;
          G.mood(s, {all: 1.5});
          return `Ai cumpărat cereale de ${M(buyCost)}. Stocul urcă la ${nf(o.st, 1)} luni, iar riscul imediat scade.`;
        }],
        ['Introduci cartele alimentare', 'Fără cost financiar; mai puține riscuri, nemulțumire mare', () => {
          const o = ensure(s);
          o.ra = 1;
          o.cd.ra = s.m + 3;
          G.mood(s, {cla: -4, tin: -2.5, ant: -2.5, pen: -1});
          return 'Raționalizarea este activă. Resursele rămase se împart echitabil și câștigi timp.';
        }],
        ['Ceri ajutor de urgență partenerilor', 'Fără plată acum; rezultat după relațiile externe', () => {
          const o = ensure(s);
          const friends = IDS.filter(i => i !== s.me && alive(s, i) && rel(s, s.me, i) > 25 && devOf(i) > 55);
          if (!friends.length) return 'Niciun partener nu poate trimite livrări rapide în această lună.';
          const boost = clamp(5 + friends.length * 1.4, 5, 14);
          o.a[s.me] = r1(clamp((o.a[s.me] || 0) + boost, 0, 26));
          const rw = why('Ajutor alimentar cerut de urgență');
          try { for (const i of friends.slice(0, 4)) addRel(s, s.me, i, -2); } finally { why(rw); }
          return `Partenerii trimit convoaie alimentare de urgență (+${nf(boost, 0)} puncte la siguranța alimentară).`;
        }]
      ]
    };
  },

  ointo: (s, q) => {
    if (!alive(s, q.from)) return null;
    const n = r1(Math.max(10, +q.n || 30));
    const u = G.unit(s);
    return {
      t: 'Întoarcerea acasă după pace',
      b: `O parte dintre cei ${fmtK(n)} de refugiați dinspre ${N(q.from)} vor să revină acasă, acum că situația de acolo s-a liniștit.`,
      r: 'ext',
      a: {pop: 0, teh: 2, dur: 0},
      o: [
        ['Finanțezi întoarcerea organizată', `Cost ${M(u * 1.4)}; un sfert pleacă acum`, () => {
          const o = ensure(s);
          G.pay(s, u * 1.4, 'soc', 'Sprijin întoarcere refugiați');
          const k = q.from + '>' + s.me;
          const have = o.r[k] || 0;
          const take = r1(have * 0.25);
          if (take >= 1) {
            if (have - take >= 1) o.r[k] = r1(have - take);
            else delete o.r[k];
            movePeople(s, s.me, q.from, take / 1000, 'ref');
          }
          G.mood(s, {nat: 2.2, cla: 1});
          const rw = why('Ai sprijinit întoarcerea cetățenilor');
          try { addRel(s, s.me, q.from, 7); } finally { why(rw); }
          return `${take >= 1 ? fmtK(take) + ' de persoane se întorc acasă cu sprijin logistic' : 'Programul de transport este deschis'}. Relația cu ${N(q.from)} se îmbunătățește.`;
        }],
        ['Lași familiile să decidă singure', 'Fără cost; revenire lentă, firească', () => {
          return 'Guvernul nu intervine. Plecările continuă treptat, în funcție de situația din țara de origine.';
        }],
        ['Oferi ședere celor care muncesc aici', `Cost ${M(u * 1.1)}; ajută piața muncii`, () => {
          const o = ensure(s);
          G.pay(s, u * 1.1, 'soc', 'Integrare permanentă muncitori');
          o.pol = Math.max(o.pol, 3);
          o.int = r3(clamp(o.int + 0.08, 0, 1));
          G.mood(s, {ant: 3, nat: -3.2});
          const rw = why('Ai păstrat muncitori prin drept de ședere');
          try { addRel(s, s.me, q.from, -3); } finally { why(rw); }
          return 'Muncitorii cu contract primesc permise de lungă durată. Mediul de afaceri salută decizia.';
        }]
      ]
    };
  },

  ofoab: (s, q) => {
    if (!alive(s, q.id) || q.id === s.me) return null;
    const lv = clamp(Math.round(+q.l || 1), 1, 3);
    const cFood = aidCost(s, q.id, 2);
    const cMoney = r3(G.unit(s) * 1.4);
    return {
      t: `Foamete în apropiere: ${N(q.id)}`,
      b: `Criza alimentară de nivel ${lv} din 3 afectează populația din ${N(q.id)}. Siguranța alimentară acolo este ${nf(fs(s, q.id), 0)} din 100.`,
      r: 'ext',
      a: {pop: 0, teh: 0, dur: 2},
      o: [
        ['Trimiți hrană direct', `Cost ${M(cFood)}; scade mortalitatea și urcă relația`, () => {
          if (!aidWhy(s, q.id, 2)) return aidF(s, q.id, 2);
          const o = ensure(s);
          G.pay(s, cFood, 'soc', 'Ajutor alimentar: ' + N(q.id));
          o.a[q.id] = r1(clamp((o.a[q.id] || 0) + 12, 0, 26));
          const rw = why('Ajutor alimentar trimis');
          try { addRel(s, s.me, q.id, 9); } finally { why(rw); }
          return `Ai trimis hrană de ${M(cFood)} pentru ${N(q.id)}.`;
        }],
        ['Trimiți un ajutor financiar', `Cost ${M(cMoney)}; sprijin mai mic, mai rapid`, () => {
          const o = ensure(s);
          G.pay(s, cMoney, 'adm', 'Sprijin umanitar: ' + N(q.id));
          o.a[q.id] = r1(clamp((o.a[q.id] || 0) + 5, 0, 26));
          const rw = why('Ajutor financiar în criză alimentară');
          try { addRel(s, s.me, q.id, 4); } finally { why(rw); }
          return `Ai trimis ${M(cMoney)} către agențiile de ajutor din ${N(q.id)}.`;
        }],
        ['Nu intervii acum', 'Bugetul rămâne neatins; relația scade ușor', () => {
          const rw = why('Nu ai trimis ajutor în criză alimentară');
          try { addRel(s, s.me, q.id, -4); } finally { why(rw); }
          G.mood(s, {nat: 1, tin: -1.2});
          return `Nu ai trimis resurse pentru ${N(q.id)}. Fondul rămâne disponibil pentru alte priorități.`;
        }]
      ]
    };
  }
};

// ---------- vizualizare (PURE) ----------
export const top = (s: GameState) => {
  const r = s?.o8?.r;
  if (!r) return [];
  return Object.entries(r)
    .map(([k, v]) => ({i: k.slice(0, 3), j: k.slice(4), n: r1(+v || 0)}))
    .filter(x => x.n >= 1 && alive(s, x.i) && alive(s, x.j))
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);
};

export const view = (s: GameState) => {
  const o = s?.o8;
  const hs = hostStats(s, s.me);
  const os = outStats(s, s.me);
  const pol = o ? clamp(Math.round(+o.pol || 0), 0, 3) : defPol(s);
  const integ = o ? r3(clamp(+o.int || 0, 0, 1)) : 0.35;
  const own = fsBreak(s, s.me);
  const fam = Object.entries(o?.f || {})
    .filter(([id]) => alive(s, id))
    .map(([id, f]) => ({id, l: f.l || 1, d: r1(+f.d || 0), m0: f.m0 || 0}))
    .sort((a, b) => b.l - a.l || b.d - a.d);
  const occ = occMap(s);
  const risk = IDS
    .filter(id => alive(s, id))
    .map(id => ({id, fs: fsBreak(s, id, occ[id] || 0).v}))
    .sort((a, b) => a.fs - b.fs)
    .slice(0, 8);
  const world = r1(sum(Object.entries(o?.r || {}), ([k, v]) => alive(s, k.slice(0, 3)) && alive(s, k.slice(4)) ? (+v || 0) : 0));

  return {
    host: hs.host,
    hostN: hs.hostN,
    share: hs.share,
    out: os.out,
    outN: os.outN,
    pol,
    int: integ,
    cost: hostGrossCostPct(pol, hs.share, integ),
    fs: own.v,
    why: own.why,
    imp: r1(impOf(s.me)),
    st: o ? r3(o.st) : defSt(s),
    stT: stV(s),
    ration: ration(s),
    ban: o?.bn ? 1 : 0,
    fam,
    risk,
    world
  };
};
