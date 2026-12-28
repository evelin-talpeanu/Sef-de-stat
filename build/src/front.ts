// MODUL front.js
import {D, IDS, clamp, sum, hash, rnd, pick, nf, M, pc, N, V, key, rel, addRel, why, near, dist, dateOf, devOf} from './base';
import * as PO from './dem';
import * as PV from './prov';
import * as G from './engine';
import * as A from './ai';
import * as MU from './muni';
import * as MR from './mare';
import type {GameState,Id,Side,Nums,Ev,War,WarX,FrontState,FrontTr} from './types';

interface Occ {by: Id; id: Id; q: number; ced?: number}
interface SecInfo {n: string; d: string}
interface ClauseItem {k: string; n: string; side: 'cer' | 'dau'; opt: number[] | null; d: string; v: number; no: string}
type Clauses = Record<string, number | boolean | undefined>;

const r3 = (x: number) => Math.round((Number.isFinite(x) ? x : 0) * 1000) / 1000;
const dead = (s: GameState, id: Id | null | undefined): boolean => !id || !s?.C?.[id] || !!s.C[id].dead;
const oppSide = (z: Side): Side => z === 'a' ? 'd' : 'a';
const leads = (s: GameState, w: War | null | undefined): Side | null => {
  if (!w || !Array.isArray(w.a) || !Array.isArray(w.d)) return null;
  const z = G.side(w, s.me);
  return z && w[z]?.[0] === s.me ? z : null;
};
const enemyOf = (w: War, z: Side): Id | null => w?.[oppSide(z)]?.[0] || null;
const fFor = (w: War, z: Side) => {
  const f = Number.isFinite(w?.f) ? w.f : 0;
  return z === 'a' ? f : -f;
};
const warBy = (s: GameState, id: number | string | null | undefined): War | null => (s.wars || []).find(w => w && w.id == id) || null;
const wt = (p: number[]) => 0.3 * p[0] + 0.4 * p[1] + 0.3 * p[2];
const mo = (n: number) => {
  n = Math.max(1, Math.round(n || 0));
  return n === 1 ? 'o lună' : n + (n % 100 > 19 || (n > 99 && n % 100 === 0) ? ' de' : '') + ' luni';
};

const EMPTY_FR: FrontState = Object.freeze({am: 5, pl: 0, mb: 0, mbn: 0, tr: [], h: [], ced: [], lm: 0, fc: {}, dez: {}, tac: -1});
const PL_EXP = [0, 0.15, 0.45, 0.9];
const PL_INF = [0, 0, 0.08, 0.2];
const PL_BASE = [0.18, 0.42, 0.8, 1.25];
const ST_AM: Nums = {of: 1.25, nor: 0.8, def: 0.7, uz: 0.9};
const LOSS_MS = [1, 5, 10, 25, 50, 100, 200, 350, 500, 750, 1000];

export const PL = [
  {n: 'Minim', d: 'Producție de pace: stocul se reface lent, fără cost suplimentar la buget.'},
  {n: 'Normal', d: 'Linii active: acoperă o parte dintr-un război defensiv.'},
  {n: 'Extins', d: 'Schimburi suplimentare și capacități industriale convertite.'},
  {n: 'De război', d: 'Producție maximă. Costă mult anual și pune presiune pe prețuri.'}
];

export const GO: Record<string, {n: string; d: string}> = {
  ap: {
    n: 'Aperi țara',
    d: 'Obiectiv restrâns: liniștește partenerii externi și face pacea mai ușor de obținut, fără schimbarea guvernului advers.'
  },
  reg: {
    n: 'O regiune',
    d: 'Țintești teritoriul controlat: permite cedări teritoriale la pace, dar răcește ușor relațiile cu vecinii.'
  },
  sch: {
    n: 'Alt guvern',
    d: 'Obiectiv maxim: deschide schimbarea guvernului peste 70 pe front, dar îndepărtează democrațiile și vecinii și întărește voința adversă.'
  },
  slab: {
    n: 'Le distrugi armata',
    d: 'Război de uzură: lovește mai tare capacitatea militară adversă, dar îngreunează pacea rapidă și cere răbdare acasă.'
  },
  elib: {
    n: 'Eliberezi teritoriul ocupat',
    d: 'Țintești doar revenirea la granițele anterioare: păstrează sprijinul extern și reduce epuizarea diplomatică.'
  }
};

export const MB = [
  {n: 'Fără mobilizare', d: 'Armata luptă doar cu efectivele permanente.'},
  {n: 'Rezerviști voluntari', d: 'Chemări voluntare și exerciții: cost economic mic.'},
  {n: 'Mobilizare parțială', d: 'O parte dintre rezerviști intră în unități. Economia încetinește vizibil.'},
  {n: 'Mobilizare generală', d: 'Toate rezervele active sunt chemate. Impact sever asupra economiei și societății.'}
];

const getFr = (s: GameState): FrontState => {
  const f = s?.fr;
  if (!f || typeof f !== 'object') return EMPTY_FR;
  return {
    am: clamp(Number.isFinite(f.am) ? f.am : 5, 0, 12),
    pl: clamp(Math.round(f.pl || 0), 0, 3),
    mb: clamp(Math.round(f.mb || 0), 0, 3),
    mbn: Math.max(0, Math.round(f.mbn || 0)),
    tr: Array.isArray(f.tr) ? f.tr : [],
    h: Array.isArray(f.h) ? f.h : [],
    ced: Array.isArray(f.ced) ? f.ced : [],
    lm: Number.isFinite(f.lm) ? f.lm : 0,
    fc: f.fc && typeof f.fc === 'object' ? f.fc : {},
    dez: f.dez && typeof f.dez === 'object' ? f.dez : {},
    tac: Number.isFinite(f.tac) ? f.tac : -1
  };
};

export const ensure = (s: GameState): FrontState | null => {
  if (!s) return null;
  if (!s.fr || typeof s.fr !== 'object') {
    const atW = (s.wars || []).some(w => G.inWar(s, w) && !w.tru);
    s.fr = {
      am: atW ? (s.me === 'UKR' ? 2.8 : 4.2) : 5,
      pl: 0,
      mb: 0,
      mbn: 0,
      tr: [],
      h: [],
      ced: [],
      lm: 0,
      fc: {},
      dez: {},
      tac: -1
    };
  }
  const f = s.fr;
  f.am = r3(clamp(Number.isFinite(f.am) ? f.am : 5, 0, 12));
  f.pl = clamp(Math.round(f.pl || 0), 0, 3);
  f.mb = clamp(Math.round(f.mb || 0), 0, 3);
  f.mbn = Math.max(0, Math.round(f.mbn || 0));
  if (!Array.isArray(f.tr)) f.tr = [];
  if (!Array.isArray(f.h)) f.h = [];
  if (!Array.isArray(f.ced)) f.ced = [];
  if (!Number.isFinite(f.lm)) f.lm = 0;
  if (!f.fc || typeof f.fc !== 'object') f.fc = {};
  if (!f.dez || typeof f.dez !== 'object') f.dez = {};
  if (!Number.isFinite(f.tac)) f.tac = -1;
  if (!s.done || typeof s.done !== 'object') s.done = {};
  if (!s.san || typeof s.san !== 'object') s.san = {};
  if (!s.tr || typeof s.tr !== 'object') s.tr = {};
  if (!Array.isArray(s.q)) s.q = [];
  if (!Array.isArray(s.wars)) s.wars = [];
  return f;
};

const logH = (s: GameState, t: string) => {
  const f = ensure(s);
  if (!f || !t) return;
  f.h.unshift({m: s.m || 0, t});
  if (f.h.length > 10) f.h.length = 10;
};

const initP = (w: War): number[] => {
  const f = clamp(Number.isFinite(w?.f) ? w.f : 0, -100, 100);
  if (w?.id === 1) {
    const raw = [f - 6, f + 8, f - 4].map(v => clamp(v, -100, 100));
    const sh = f - wt(raw);
    return raw.map(v => r3(clamp(v + sh, -100, 100)));
  }
  return [r3(f), r3(f), r3(f)];
};

const getWx = (s: GameState, w: War): WarX => {
  if (w?.x && typeof w.x === 'object') {
    const x = w.x;
    const p = Array.isArray(x.p) && x.p.length === 3 ? x.p.map((v: number) => r3(clamp(Number.isFinite(v) ? v : 0, -100, 100))) : initP(w);
    const pr = Array.isArray(x.pr) && x.pr.length === 3 ? x.pr.map((v: number) => clamp(Math.round(v || 0), 0, 3)) : [1, 1, 1];
    const ep = Array.isArray(x.ep) && x.ep.length === 3 ? x.ep.map((v: number) => clamp(Math.round(v || 0), 0, 3)) : [1, 1, 1];
    return {
      g: x.g && GO[x.g] ? x.g : null,
      gm: Number.isFinite(x.gm) ? x.gm : -99,
      p,
      pr,
      ep,
      em: Number.isFinite(x.em) ? x.em : (s.m || 0) + 2,
      ka: Math.max(0, Number.isFinite(x.ka) ? x.ka : 0),
      kd: Math.max(0, Number.isFinite(x.kd) ? x.kd : 0),
      lf: Number.isFinite(x.lf) ? x.lf : (Number.isFinite(w.f) ? w.f : 0),
      br: Number.isFinite(x.br) ? x.br : -99,
      lm: Math.max(0, Number.isFinite(x.lm) ? x.lm : 0),
      schP: x.schP ? 1 : 0,
      regP: x.regP ? 1 : 0,
      narP: x.narP ? 1 : 0
    };
  }
  return {
    g: null,
    gm: -99,
    p: initP(w),
    pr: [1, 1, 1],
    ep: [1, 1, 1],
    em: (s?.m || 0) + 2,
    ka: 0,
    kd: 0,
    lf: Number.isFinite(w?.f) ? w.f : 0,
    br: -99,
    lm: 0,
    schP: 0,
    regP: 0,
    narP: 0
  };
};

const wx = (s: GameState, w: War | null | undefined): WarX | null => {
  if (!w) return null;
  if (!w.x || typeof w.x !== 'object') {
    w.x = getWx(s, w);
  } else {
    const n = getWx(s, w);
    Object.assign(w.x, n);
  }
  return w.x;
};

// ---------- ocupație ----------
export const occ = (s: GameState, w: War | null | undefined): Occ | null => {
  if (!w || !Array.isArray(w.a) || !Array.isArray(w.d) || !w.a.length || !w.d.length) return null;
  const A0 = w.a[0], B0 = w.d[0];
  if (!A0 || !B0 || !s?.C?.[A0] || !s?.C?.[B0]) return null;
  const f = clamp(Number.isFinite(w.f) ? w.f : 0, -100, 100);
  if (w.id === 1) {
    if (f > -20) {
      const q = f <= 22 ? 0.19 * (f + 20) / 42 : 0.19 + 0.76 * (f - 22) / 78;
      const qr = r3(clamp(q, 0, 0.95));
      return qr > 0.001 ? {by: A0, id: B0, q: qr} : null;
    }
    if (f <= -28) {
      const q = r3(clamp((-f - 28) / 72 * 0.95, 0, 0.95));
      return q > 0.001 ? {by: B0, id: A0, q} : null;
    }
    return null;
  }
  const af = Math.abs(f);
  if (af < 8) return null;
  const full = (x: number) => Math.pow((x - 8) / 92, 1.15) * 0.95;
  // în războaiele limitate se ocupă cel mult o fâșie la graniță; peste 40, războiul a devenit invazie
  const strip = (D[A0].b || []).includes(B0) ? 0.03 : 0;
  const lq = af <= 40 ? strip * (af - 8) / 32 : strip + (full(100) - strip) * (af - 40) / 60;
  const q = r3(clamp(w.lim ? lq : full(af), 0, 0.95));
  if (q < 0.002) return null;
  return f > 0 ? {by: A0, id: B0, q} : {by: B0, id: A0, q};
};

export const occAll = (s: GameState): Occ[] => {
  const out: Occ[] = [];
  for (const w of s?.wars || []) {
    const o = occ(s, w);
    if (o) out.push(o);
  }
  for (const c of s?.fr?.ced || []) {
    if (c && c.w && c.l && c.q > 0) {
      out.push({by: c.w, id: c.l, q: r3(clamp(c.q, 0, 0.95)), ced: 1});
    }
  }
  return out;
};

export const noteCed = (s: GameState, loser: Id, winner: Id, q: number) => {
  if (!s || dead(s, loser) || dead(s, winner) || !(q > 0)) return;
  const f = ensure(s)!;
  f.ced.push({l: loser, w: winner, q: r3(clamp(q, 0, 0.95)), m: s.m || 0});
  if (f.ced.length > 30) f.ced.splice(0, f.ced.length - 30);
};

// ---------- obiective de război ----------
export const goalsFor = (s: GameState, w: War) => {
  const z = leads(s, w);
  if (!z) return [];
  const o = occ(s, w);
  const f = fFor(w, z);
  const E = enemyOf(w, z);
  const L: string[] = [];
  if (z === 'd' || f <= 10) L.push('ap');
  if (o && o.id === s.me && o.q > 0) L.push('elib');
  if (z === 'a' || f > 12 || (o && o.by === s.me)) L.push('reg');
  L.push('slab');
  if (!w.lim && !dead(s, E)) L.push('sch');
  return L;
};

export const setGoal = (s: GameState, id: number | string, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  const w = warBy(s, id);
  if (!w) return 'Războiul s-a încheiat.';
  const z = leads(s, w);
  if (!z) return 'Nu conduci coaliția în acest război.';
  if (!GO[k]) return 'Obiectiv necunoscut.';
  if (!goalsFor(s, w).includes(k)) return 'Acest obiectiv nu se potrivește situației de acum.';
  const x = wx(s, w)!;
  if (x.g === k) return 'Acesta este deja obiectivul ales.';
  const first = !x.g;
  if (!first && (s.m || 0) - x.gm < 3) {
    return 'Poți schimba obiectivul din ' + dateOf(x.gm + 3) + '.';
  }
  if (!first && (s.pc || 0) < 8) {
    return 'Ai nevoie de 8 capital politic. Ai ' + nf(Math.floor(s.pc || 0)) + '.';
  }
  if (!first) s.pc = clamp(s.pc - 8);
  x.g = k;
  x.gm = s.m || 0;
  const E = enemyOf(w, z)!, ez = oppSide(z);
  if (k === 'sch' && !x.schP && !dead(s, E)) {
    x.schP = 1;
    const wo = why('Obiectiv de război: schimbare de guvern. ' + N(E));
    try {
      for (const i of IDS) {
        if (i === s.me || i === E || dead(s, i)) continue;
        const d = (D[i].gov === 'dem' ? -4 : 0) + (near(s.me, i) || near(E, i) ? -3 : 0);
        if (d) addRel(s, s.me, i, d);
      }
    } finally {
      why(wo);
    }
    w['x' + ez] = clamp((w['x' + ez] || 0) - 6);
    G.news(s, 'Obiectiv de război: ' + GO[k].n.toLowerCase(), 'Ținta declarată: schimbarea guvernului. Adversar: ' + N(E) + '.', {me: 1, war: 1, c: E});
  } else if (k === 'reg' && !x.regP && !dead(s, E)) {
    x.regP = 1;
    const wo = why('Obiectiv teritorial. ' + N(E));
    try {
      for (const i of IDS) {
        if (i !== s.me && i !== E && !dead(s, i) && near(s.me, i)) addRel(s, s.me, i, -2);
      }
    } finally {
      why(wo);
    }
  } else if ((k === 'ap' || k === 'elib') && !x.narP && !dead(s, E)) {
    x.narP = 1;
    const wo = why('Obiectiv de război restrâns');
    try {
      for (const i of IDS) {
        if (i !== s.me && i !== E && !dead(s, i) && D[i].gov === 'dem' && rel(s, s.me, i) > -30) {
          addRel(s, s.me, i, 2);
        }
      }
    } finally {
      why(wo);
    }
  }
  logH(s, 'Obiectiv nou: ' + GO[k].n + (E ? ' (' + N(E) + ')' : '') + '.');
  return 'Obiectiv stabilit: ' + GO[k].n + (first ? ' (prima alegere e gratuită).' : ' (cost: 8 capital politic).');
};

// ---------- sectoare ----------
export const SEC = (s: GameState, w: War): SecInfo[] => {
  const a = w?.a?.[0], b = w?.d?.[0];
  const da = a && D[a], db = b && D[b];
  if (!da || !db) {
    return [
      {n: 'Nord', d: 'Flancul nordic al frontului'},
      {n: 'Centru', d: 'Axa principală și nodurile rutiere'},
      {n: 'Sud', d: 'Flancul sudic al frontului'}
    ];
  }
  const dd = dist(a, b);
  const land = (Array.isArray(da.b) && da.b.includes(b)) || (near(a, b) && dd < 1200);
  if (!land) {
    return [
      {n: 'În aer', d: 'Lovituri aeriene, rachete și apărare antiaeriană'},
      {n: 'Pe mare', d: 'Controlul rutelor maritime și blocarea aprovizionării'},
      {n: 'Debarcare', d: 'Proiecție de forță și capete de pod pe țărm'}
    ];
  }
  const [la, oa] = da.ll, [lb, ob] = db.ll;
  const dLat = Math.abs(la - lb);
  const dLon = Math.abs(oa - ob) * Math.cos(((la + lb) / 2) * Math.PI / 180);
  if (dLon >= dLat) {
    return [
      {n: 'Nord', d: 'Flancul nordic, cu axe spre graniță'},
      {n: 'Centru', d: 'Axa principală și marile noduri rutiere'},
      {n: 'Sud', d: 'Flancul sudic, spre câmpii și ieșiri la mare'}
    ];
  }
  return [
    {n: 'Vest', d: 'Flancul vestic al frontului'},
    {n: 'Centru', d: 'Axa centrală, decisivă pentru aprovizionare'},
    {n: 'Est', d: 'Flancul estic, cu teren greu și trecători'}
  ];
};

export const setPr = (s: GameState, id: number | string, i: number | string, v: number | string) => {
  if (s.op) return 'Asta decide guvernul.';
  const w = warBy(s, id);
  if (!w) return 'Războiul s-a încheiat.';
  if (!leads(s, w)) return 'Nu conduci operațiunile în acest război.';
  i = Math.round(+i);
  v = Math.round(+v);
  if (![0, 1, 2].includes(i) || !Number.isFinite(v) || v < 0 || v > 3) {
    return 'Prioritatea trebuie să fie între 0 și 3.';
  }
  const x = wx(s, w)!;
  const tot = x.pr[0] + x.pr[1] + x.pr[2] - x.pr[i] + v;
  if (tot > 5) {
    return 'Totalul priorităților poate fi cel mult 5 (ai încercat ' + tot + ').';
  }
  x.pr[i] = v;
  const sc = SEC(s, w)[i];
  return 'Sectorul ' + sc.n + ': prioritate ' + v + ' din 3 (total alocat: ' + tot + ' din 5).';
};

const rollEnemyPr = (s: GameState, w: War, x: WarX, z: Side) => {
  const sg = z === 'a' ? 1 : -1;
  // Adversarul încearcă să apere sectorul unde pierde sau să împingă unde câștigă
  const idx = [0, 1, 2].sort((a, b) => (x.p[b] * sg) - (x.p[a] * sg));
  const roll = rnd(s);
  if (roll < 0.5) {
    x.ep = [0, 0, 0];
    x.ep[idx[0]] = 3;
    x.ep[idx[1]] = 2;
    x.ep[idx[2]] = 0;
  } else if (roll < 0.85) {
    const f = idx[rnd(s) < 0.6 ? 0 : 2];
    x.ep = [1, 1, 1];
    x.ep[f] = 3;
  } else {
    x.ep = [2, 2, 1];
  }
  x.em = (s.m || 0) + 2 + Math.floor(rnd(s) * 3);
};

// ---------- multiplicator de forță ----------
export const mulP = (s: GameState, w: War) => {
  const z = leads(s, w);
  if (!z) return 1;
  const f = getFr(s);
  const amM = f.am <= 0.001 ? 0.74 : f.am < 1 ? 0.87 : f.am >= 6 ? 1.05 : 1;
  const ex = clamp(Number.isFinite(w['x' + z]) ? w['x' + z] : 0, 0, 100);
  const st = clamp(Number.isFinite(s?.C?.[s.me]?.st) ? s.C[s.me].st : 50, 0, 100);
  const mor = clamp(1 - Math.max(0, ex - 30) * 0.01 - Math.max(0, 45 - st) * 0.008, 0.25, 1);
  const mbBonus = [0, 0.12, 0.28, 0.45][f.mb] || 0;
  return r3(amM * (1 + mbBonus * mor) * MU.mul(s, w));
};

// ---------- avansare front pe sectoare ----------
export const adv = (s: GameState, w: War, df: number, en = 1) => {
  if (!w) return 0;
  const rawDf = Number.isFinite(df) ? df : 0;
  const wf = clamp(Number.isFinite(w.f) ? w.f : 0, -100, 100);
  const z = leads(s, w);
  if (!z) return r3(clamp(wf + rawDf, -100, 100));
  const x = wx(s, w)!;
  const m0 = wt(x.p);
  if (Math.abs(wf - m0) > 0.05) {
    const sh = wf - m0;
    x.p = x.p.map(v => r3(clamp(v + sh, -100, 100)));
  }
  const sp = sum(x.pr), se = sum(x.ep);
  const sg = z === 'a' ? 1 : -1;
  const limF = w.lim ? 0.5 : 1;
  const secs = SEC(s, w);
  let topI = -1, topA = 0;
  for (let i = 0; i < 3; i++) {
    const ps = sp > 0 ? x.pr[i] / sp : 1 / 3;
    const es = se > 0 ? x.ep[i] / se : 1 / 3;
    const pEff = 5.5 * Math.tanh((ps - es) * 1.6) * limF * Math.max(0.35, en);
    let mv = rawDf + sg * pEff;
    if (mv * x.p[i] > 0) mv *= Math.max(0.18, 1 - Math.abs(x.p[i]) / 135);
    x.p[i] = r3(clamp(x.p[i] + mv, -100, 100));
    const absP = Math.abs(x.p[i]);
    if (absP > 80 && absP > topA) {
      topA = absP;
      topI = i;
    }
  }
  const nf_ = r3(clamp(wt(x.p), -100, 100));
  if (topI >= 0 && (s.m || 0) - x.br >= 6) {
    const E = enemyOf(w, z)!;
    const good = x.p[topI] * sg > 0;
    x.br = s.m || 0;
    const msg = good
      ? 'Linia a trecut de ' + nf(Math.abs(x.p[topI])) + ' din 100. Adversar: ' + N(E) + '.'
      : N(E) + ' ' + V(E, 'rupe', 'rup') + ' apărarea: linia a ajuns la ' + nf(Math.abs(x.p[topI])) + ' din 100.';
    G.news(s, (good ? 'Străpungere în sectorul ' : 'Ruptură de front în sectorul ') + secs[topI].n, msg, {me: 1, war: 1, c: E});
    logH(s, (good ? 'Străpungere: ' : 'Ruptură: ') + secs[topI].n + ' (' + nf(Math.abs(x.p[topI])) + '/100).');
  }
  x.lf = nf_;
  return nf_;
};

// ---------- muniție ----------
export const prodV = (s: GameState, lv?: number) => {
  const c = G.me(s);
  if (!c) return 0;
  const cer = clamp(Number.isFinite(c.ix?.cer) ? c.ix.cer : 40, 5, 100);
  const pop = Math.max(0.01, c.pop || D[s.me]?.pop || 1);
  const gdp = Math.max(0.05, c.gdp || D[s.me]?.gdp || 0.05);
  const gpc = gdp * 1000 / pop;
  const ind = clamp(0.45 + (cer / 100) * 0.5 + clamp((Math.log10(Math.max(100, gpc)) - 3) * 0.16, -0.1, 0.3), 0.45, 1.35);
  const lvl = clamp(Math.round(lv != null ? lv : getFr(s).pl), 0, 3);
  return r3(PL_BASE[lvl] * ind * MU.shell(s));
};

export const setPl = (s: GameState, l: number | string) => {
  if (s.op) return 'Asta decide guvernul.';
  l = Math.round(+l);
  if (!Number.isFinite(l) || l < 0 || l > 3) return 'Nivel de producție invalid.';
  const f = ensure(s)!;
  if (f.pl === l) return 'Producția este deja la nivelul ' + PL[l].n.toLowerCase() + '.';
  if (l > f.pl && (s.pc || 0) < 3) {
    return 'Ai nevoie de 3 capital politic. Ai ' + nf(Math.floor(s.pc || 0)) + '.';
  }
  if (l > f.pl) s.pc = clamp(s.pc - 3);
  f.pl = l;
  const pv = prodV(s, l);
  logH(s, 'Producție muniție: ' + PL[l].n + ' (' + nf(pv, 2) + ' luni/lună).');
  return 'Producția trece la nivelul ' + PL[l].n.toLowerCase() + ': ' + nf(pv, 2) + ' luni de luptă pe lună, cost anual ' + pc(PL_EXP[l], 2) + ' din PIB.';
};

export const amUse = (s: GameState) => {
  let tot = 0;
  for (const w of s?.wars || []) {
    if (!w || w.tru) continue;
    if (!leads(s, w)) continue;
    tot += (ST_AM[w.st] || 0.8) * (w.lim ? 0.3 : 1);
  }
  return r3(tot);
};

export const amSeller = (s: GameState): Id | null => {
  let best: Id | null = null, bs = -1e9;
  for (const i of IDS) {
    if (i === s.me || dead(s, i)) continue;
    if (G.atWar(s, s.me, i)) continue;
    if (s.san?.[i + '>' + s.me]) continue;
    const r = rel(s, s.me, i);
    if (r <= 10) continue;
    const sc = r + Math.min(40, Math.log10(Math.max(1, s.C[i].gdp || 0.05)) * 12);
    if (sc > bs) {
      bs = sc;
      best = i;
    }
  }
  return best;
};

export const amCost = (s: GameState, q: number | string) => {
  q = +q;
  if (!Number.isFinite(q) || q <= 0) return 0;
  const atW = (s?.wars || []).some(w => G.inWar(s, w) && !w.tru);
  const g = Math.max(0.05, G.gd(s) || 0.05);
  return Math.round(g * 0.0012 * q * (atW ? 1.35 : 1) * (q >= 4 ? 0.95 : 1) * 100000) / 100000;
};

export const amWhy = (s: GameState, q: number | string) => {
  if (s.op) return 'Asta decide guvernul.';
  q = Math.round(+q);
  if (![1, 2, 4].includes(q)) return 'Poți comanda 1, 2 sau 4 luni de muniție.';
  const f = getFr(s);
  const pending = sum(f.tr, t => Number.isFinite(t?.n) ? t.n : 0);
  if (f.am + pending >= 12) return 'Depozitele sunt deja pline (maxim 12 luni).';
  if (!amSeller(s)) return 'Niciun partener cu relație peste 10 nu poate vinde muniție acum.';
  const cost = amCost(s, q);
  if ((s.fund || 0) < cost) return 'Comanda costă ' + M(cost) + '. Fondul are ' + M(s.fund || 0) + '.';
  return '';
};

export const buyAm = (s: GameState, q: number | string) => {
  const err = amWhy(s, q);
  if (err) return err;
  q = Math.round(+q);
  const f = ensure(s)!;
  const seller = amSeller(s)!;
  const pending = sum(f.tr, t => Number.isFinite(t?.n) ? t.n : 0);
  const take = r3(Math.min(q, Math.max(0, 12 - f.am - pending)));
  const cost = amCost(s, q);
  G.pay(s, cost, 'apa', 'Muniție: ' + N(seller));
  const late = 1 + MR.delay(s, seller);
  f.tr.push({t: (s.m || 0) + late, n: take, by: seller});
  const wo = why('Achiziție de muniție');
  try {
    addRel(s, s.me, seller, Math.min(4, q));
  } finally {
    why(wo);
  }
  logH(s, 'Comandă muniție: ' + nf(take, 1) + ' luni. Furnizor: ' + N(seller) + '.');
  return 'Comandă plasată: ' + nf(take, 1) + ' ' + (take === 1 ? 'lună' : 'luni') + ' de muniție. Furnizor: ' + N(seller) + '. Cost: ' + M(cost) + '. Ajunge ' + (late > 1 ? 'peste ' + late + ' luni, pe drumuri ocolite.' : 'luna viitoare.');
};

// ---------- mobilizare ----------
export const resM = (s: GameState) => {
  const c = G.me(s), d = D[s.me];
  if (!c || !d) return 0;
  const maxRes = Array.isArray(d.mil) && Number.isFinite(d.mil[2]) && d.mil[2] > 0
    ? d.mil[2] / 1000
    : Math.max(0.1, (c.pop || d.pop || 1) * 6);
  const k = getFr(s).mb;
  return r3(maxRes * PO.men(s) * ([0, 0.25, 0.6, 1][k] || 0));
};

const nearWar = (s: GameState) => (s?.wars || []).some(w => {
  if (!w || w.tru || !G.inWar(s, w)) return false;
  const z = G.side(w, s.me)!;
  return (w[oppSide(z)] || []).some(i => i !== s.me && !dead(s, i) && near(s.me, i));
});

export const mbWhy = (s: GameState, k: number | string) => {
  if (s.op) return 'Asta decide guvernul.';
  k = Math.round(+k);
  if (!Number.isFinite(k) || k < 0 || k > 3) return 'Nivel de mobilizare invalid.';
  const f = getFr(s);
  if (k === f.mb) return 'Mobilizarea este deja la nivelul „' + MB[k].n + '”.';
  if (k < f.mb) return '';
  const atW = (s.wars || []).some(w => G.inWar(s, w) && !w.tru);
  if (!atW && k > 1) return 'În timp de pace poți chema cel mult rezerviștii voluntari.';
  if (k === 3) {
    const aut = (s.gov || D[s.me]?.gov) === 'aut';
    if (!nearWar(s) && !aut && (s.pc || 0) < 20) {
      return 'Mobilizarea generală cere un război aproape de granițe, regim autoritar sau 20 capital politic.';
    }
  }
  return '';
};

export const setMb = (s: GameState, k: number | string) => {
  const err = mbWhy(s, k);
  if (err) return err;
  k = Math.round(+k);
  const f = ensure(s)!, old = f.mb;
  if (k === 3 && old < 3) {
    const aut = (s.gov || D[s.me]?.gov) === 'aut';
    if (!nearWar(s) && !aut) s.pc = clamp(s.pc - 20);
  }
  f.mb = k;
  if (k < 2) f.mbn = 0;
  if (k > old) {
    G.mood(s, k === 1 ? {nat: 1.5, tin: -0.5} : k === 2 ? {nat: 2, tin: -3, mun: -1.5, pen: -1} : {nat: 3, tin: -6, mun: -3, pen: -2});
    logH(s, 'Mobilizare: ' + MB[k].n + ' (' + nf(resM(s)) + ' mii de rezerviști).');
  } else {
    G.mood(s, {tin: 1.5, pen: 1, mun: 1});
    logH(s, 'Demobilizare: ' + MB[k].n + '.');
  }
  return MB[k].n + (k > 0 ? ': aproximativ ' + nf(resM(s)) + ' mii de rezerviști mobilizați.' : ': efectivele revin la nivelul permanent.');
};

// ---------- masa păcii ----------
const inAllyBl = (s: GameState, id: Id) => Object.entries(G.BL || {}).some(([k, b]) => b?.ally && Array.isArray(s?.bl?.[k]) && s.bl[k].includes(id));

export const clList = (s: GameState, w: War): ClauseItem[] => {
  const z = leads(s, w);
  if (!z) return [];
  const E = enemyOf(w, z)!;
  if (dead(s, E)) return [];
  const o = occ(s, w);
  const f = fFor(w, z);
  const x = getWx(s, w);
  const eGdp = Math.max(0.05, s.C[E].gdp || 0.05);
  const myGdp = Math.max(0.05, G.gd(s) || 0.05);
  const myOcc = o && o.by === s.me && o.q > 0;
  const thOcc = o && o.id === s.me && o.q > 0;
  return [
    {
      k: 'ter', n: 'Păstrezi teritoriul ocupat', side: 'cer', opt: null,
      d: myOcc ? 'Anexezi aproximativ ' + pc(o!.q * 100, 0) + ' din teritoriul advers.' : 'Necesită teritoriu ocupat de forțele tale.',
      v: Math.round(clamp(16 + (myOcc ? o!.q * 65 : 15), 16, 78)),
      no: myOcc ? '' : 'Nu controlezi teritoriu advers.'
    },
    {
      k: 'rep', n: 'Despăgubiri de război', side: 'cer', opt: [2, 5, 10],
      d: 'Cere 2%, 5% sau 10% din PIB-ul advers (' + M(eGdp * 0.05) + ' la 5%).',
      v: 24,
      no: ''
    },
    {
      k: 'dez', n: 'Demilitarizare', side: 'cer', opt: null,
      d: 'Scade forța militară adversă și interzice atacul timp de 5 ani.',
      v: 28,
      no: ''
    },
    {
      k: 'neu', n: 'Neutralitate', side: 'cer', opt: null,
      d: 'Părăsește alianțele militare din care face parte.',
      v: 32,
      no: inAllyBl(s, E) ? '' : 'Nu face parte din nicio alianță militară.'
    },
    {
      k: 'prz', n: 'Schimb de prizonieri', side: 'cer', opt: null,
      d: 'Clauză ieftină și umanitară: crește șansele păcii.',
      v: -8,
      no: ''
    },
    {
      k: 'reg', n: 'Alt guvern', side: 'cer', opt: null,
      d: 'Un guvern nou, aliniat cu tine, preia conducerea.',
      v: 58,
      no: x.g !== 'sch' ? 'Cere obiectivul de război „Alt guvern”.' : f <= 70 ? 'Frontul trebuie să treacă de 70 (acum ' + nf(f) + ').' : ''
    },
    {
      k: 'ret', n: 'Retragerea trupelor', side: 'dau', opt: null,
      d: 'Îți retragi trupele în spatele granițelor inițiale.',
      v: myOcc ? Math.round(clamp(10 + o!.q * 40, 10, 46)) : 12,
      no: myOcc ? '' : 'Nu ai trupe de retras de pe teritoriul advers.'
    },
    {
      k: 'plt', n: 'Plătești reconstrucția', side: 'dau', opt: [2, 5],
      d: 'Oferi 2% sau 5% din PIB-ul tău (' + M(myGdp * 0.02) + ' la 2%).',
      v: 14,
      no: ''
    },
    {
      k: 'san', n: 'Ridici sancțiunile', side: 'dau', opt: null,
      d: 'Ridici sancțiunile economice impuse de tine.',
      v: 14,
      no: s.san?.[s.me + '>' + E] ? '' : 'Nu ai sancțiuni active împotriva adversarului.'
    },
    {
      k: 'ced', n: 'Cedezi teritoriul ocupat', side: 'dau', opt: null,
      d: thOcc ? 'Cedezi aproximativ ' + pc(o!.q * 100, 0) + ' din teritoriul ocupat acum.' : 'Necesită teritoriu ocupat de adversar.',
      v: thOcc ? Math.round(clamp(16 + o!.q * 55, 16, 66)) : 18,
      no: thOcc ? '' : 'Nu ai teritoriu pierdut acum.'
    },
    {
      k: 'tac', n: 'Fără alianțe noi 5 ani', side: 'dau', opt: null,
      d: 'Promiți că nu intri în alianțe militare noi timp de 5 ani.',
      v: 14,
      no: ''
    }
  ];
};

const normPct = (v: any, opts: number[], def: number): number => {
  const n = +v;
  return opts.includes(n) ? n : def;
};

export const pcP = (s: GameState, w: War, cl: Clauses = {}) => {
  const z = leads(s, w);
  if (!z) return {p: 0, w: ['Nu conduci negocierile în acest război.']};
  const E = enemyOf(w, z)!, ez = oppSide(z);
  if (dead(s, E)) return {p: 1, w: ['Adversarul nu mai există ca stat.']};
  const f = fFor(w, z);
  const exE = clamp(Number.isFinite(w['x' + ez]) ? w['x' + ez] : 0, 0, 100);
  const exM = clamp(Number.isFinite(w['x' + z]) ? w['x' + z] : 0, 0, 100);
  const x = getWx(s, w);
  const sk = G.min(s, 'ext')?.sk ?? 50;
  const items = clList(s, w);

  let cerSum = 0, dauSum = 0, hasPrz = 0;
  for (const it of items) {
    const val = cl?.[it.k];
    if (!val || it.no) continue;
    if (it.k === 'ret' && cl.ter) continue;
    let pts = it.v;
    if (it.k === 'rep') pts = ({2: 12, 5: 24, 10: 44} as Record<number, number>)[normPct(val, [2, 5, 10], 5)];
    if (it.k === 'plt') pts = ({2: 14, 5: 30} as Record<number, number>)[normPct(val, [2, 5], 2)];
    if (it.k === 'prz') hasPrz = 1;
    if (it.side === 'cer') cerSum += pts;
    else dauSum += pts;
  }

  let sc = f * 0.68 + (exE - 30) * 0.65 - Math.max(0, exM - 50) * 0.15 + (w.tru ? 6 : 0) + (sk - 55) * 0.22;
  if (x.g === 'ap' || x.g === 'elib') sc += 5;
  if (x.g === 'sch') sc -= 10;
  if (x.g === 'slab') sc -= 4;
  const gov = D[E]?.gov;
  sc += gov === 'aut' ? -9 : gov === 'mon' ? -4 : gov === 'hyb' ? -2 : 4;
  if ((s.C[E].st || 50) < 40) sc += 6;
  if (G.nuke(s, E) && (cl?.reg || cl?.ter)) sc -= 14;
  sc += dauSum - cerSum;

  const reasons: string[] = [];
  reasons.push('Frontul este la ' + nf(f) + ' din 100.');
  reasons.push('Epuizarea adversă este ' + nf(exE) + ' din 100.');
  if (cerSum || dauSum) {
    reasons.push('Balanța clauzelor: ceri ' + nf(Math.max(0, cerSum)) + ' puncte, oferi ' + nf(dauSum) + (hasPrz ? ' (schimbul de prizonieri ajută).' : '.'));
  } else if (hasPrz) {
    reasons.push('Schimbul de prizonieri ușurează discuția.');
  }
  if (gov === 'aut') reasons.push('Un regim autoritar cedează mai greu la presiune.');
  else if (x.g === 'sch') reasons.push('Obiectivul „Alt guvern” întărește rezistența adversă.');
  else if (w.tru) reasons.push('Armistițiul activ apropie părțile de semnătură.');
  else if (G.nuke(s, E) && (cl?.reg || cl?.ter)) reasons.push('Descurajarea nucleară le întărește refuzul.');
  else if ((s.C[E].st || 50) < 40) reasons.push('Stabilitatea internă adversă a scăzut la ' + nf(s.C[E].st) + ' din 100.');

  return {
    p: r3(clamp(0.5 + sc / 100, 0.01, 0.97)),
    w: reasons.slice(0, 4)
  };
};

export const pcGo = (s: GameState, id: number | string, cl: Clauses = {}) => {
  if (s.op) return 'Asta decide guvernul.';
  const w = warBy(s, id);
  if (!w) return 'Războiul s-a încheiat.';
  const z = leads(s, w);
  if (!z) return 'Nu conduci negocierile în acest război.';
  const E = enemyOf(w, z)!;
  if (dead(s, E)) return 'Adversarul nu mai există ca stat.';
  ensure(s);
  if (s.done['pc' + id] === s.m) return 'Ai trimis deja o ofertă luna asta.';
  if (cl?.ter && cl?.ret) return 'Nu poți cere păstrarea teritoriului și oferi retragerea în același timp.';

  const items = clList(s, w);
  const chosen: ClauseItem[] = [];
  for (const it of items) {
    if (!cl?.[it.k]) continue;
    if (it.no) return it.no;
    chosen.push(it);
  }

  s.done['pc' + id] = s.m;
  const prob = pcP(s, w, cl);
  if (rnd(s) > prob.p) {
    w['x' + z] = clamp((w['x' + z] || 0) + 2);
    return N(E) + V(E, ' respinge', ' resping') + ' oferta. ' + (prob.w[0] || '');
  }

  const f = ensure(s)!;
  const o = occ(s, w);
  const applied: string[] = [];
  let dealVal = 0;
  const wo = why('Acordul de pace');
  try {
    for (const it of chosen) {
      if (it.k === 'ter' && o && o.by === s.me && o.q > 0) {
        const q = clamp(o.q, 0.01, 0.95);
        const pvT = PV.cede(s, E, s.me, q, 0.8);
        if (!pvT) for (const fk of ['gdp', 'pop'] as const) {
          const mv = s.C[E][fk] * q;
          s.C[E][fk] = Math.max(fk === 'gdp' ? 0.02 : 0.005, s.C[E][fk] - mv);
          s.C[s.me][fk] += mv;
        }
        noteCed(s, E, s.me, q);
        s.C[E].st = clamp(s.C[E].st - 10);
        const w2 = why('Anexare teritorială la pace');
        try {
          for (const i of IDS) if (i !== s.me && i !== E && !dead(s, i)) addRel(s, s.me, i, -6);
        } finally {
          why(w2);
        }
        dealVal += 20 + q * 45;
        applied.push(pvT ? 'păstrezi ' + pvT.names.join(', ') : 'păstrezi ' + pc(q * 100, 0) + ' din teritoriul advers');
      } else if (it.k === 'rep') {
        const pct = normPct(cl.rep, [2, 5, 10], 5);
        const x = s.C[E].gdp * (pct / 100);
        G.owe(s, -x * 0.6, 'apa', 'Despăgubiri de război');
        G.earn(s, x * 0.4, 'apa', 'Despăgubiri de război');
        s.C[E].gdp = Math.max(0.02, s.C[E].gdp - x * 0.35);
        dealVal += pct * 2.5;
        applied.push('despăgubiri de ' + pct + '% (' + M(x) + ')');
      } else if (it.k === 'dez') {
        s.C[E].ma = Math.max(0, (s.C[E].ma || 0) * 0.65);
        s.C[E].mw = clamp((s.C[E].mw || 1) * 0.72, 0.25, 1.6);
        (s.tr[key(s.me, E)] ??= {}).nag = (s.m || 0) + 1;
        f.dez[key(s.me, E)] = (s.m || 0) + 60;
        dealVal += 16;
        applied.push('demilitarizare și interdicție de atac 5 ani');
      } else if (it.k === 'neu') {
        for (const [bk, b] of Object.entries(G.BL || {})) {
          if (b?.ally && Array.isArray(s.bl?.[bk])) {
            s.bl[bk] = s.bl[bk].filter(i => i !== E);
          }
        }
        dealVal += 18;
        applied.push('neutralitate militară');
      } else if (it.k === 'prz') {
        addRel(s, s.me, E, 6);
        G.mood(s, {tin: 1.5, pen: 1.5});
        dealVal += 4;
        applied.push('schimb de prizonieri');
      } else if (it.k === 'reg') {
        s.C[E].pup = s.me;
        s.C[E].st = clamp(s.C[E].st - 15);
        addRel(s, s.me, E, 120);
        const w2 = why('Schimbare de guvern la pace');
        try {
          for (const i of IDS) {
            if (i !== s.me && i !== E && !dead(s, i)) {
              addRel(s, s.me, i, D[i].gov === 'dem' ? -7 : -3);
            }
          }
        } finally {
          why(w2);
        }
        dealVal += 36;
        applied.push('schimbarea guvernului advers');
      } else if (it.k === 'ret') {
        addRel(s, s.me, E, 10);
        s.C[E].st = clamp(s.C[E].st + 3);
        dealVal -= 8;
        applied.push('retragerea trupelor');
      } else if (it.k === 'plt') {
        const pct = normPct(cl.plt, [2, 5], 2);
        const x = G.gd(s) * (pct / 100);
        G.owe(s, x, 'apa', 'Reconstrucție după război: ' + N(E));
        s.C[E].gdp += x * 0.35;
        addRel(s, s.me, E, pct === 5 ? 10 : 5);
        dealVal -= pct * 4;
        applied.push('reconstrucție de ' + pct + '% (' + M(x) + ')');
      } else if (it.k === 'san') {
        if (s.san?.[s.me + '>' + E]) {
          delete s.san[s.me + '>' + E];
          addRel(s, s.me, E, 8);
        }
        dealVal -= 5;
        applied.push('ridicarea sancțiunilor');
      } else if (it.k === 'ced' && o && o.id === s.me && o.q > 0) {
        const q = clamp(o.q, 0.01, 0.95);
        const pvC = PV.cede(s, s.me, E, q, 0.8);
        if (!pvC) for (const fk of ['gdp', 'pop'] as const) {
          const mv = s.C[s.me][fk] * q;
          s.C[s.me][fk] = Math.max(fk === 'gdp' ? 0.02 : 0.005, s.C[s.me][fk] - mv);
          s.C[E][fk] += mv;
        }
        noteCed(s, s.me, E, q);
        s.C[s.me].st = clamp(s.C[s.me].st - 8);
        const w2 = why('Cedare teritorială la pace');
        try {
          for (const i of IDS) if (i !== s.me && i !== E && !dead(s, i)) addRel(s, E, i, -6);
        } finally {
          why(w2);
        }
        dealVal -= 18 + q * 40;
        applied.push(pvC ? 'cedezi ' + pvC.names.join(', ') : 'cedezi ' + pc(q * 100, 0) + ' din teritoriu');
      } else if (it.k === 'tac') {
        f.tac = (s.m || 0) + 60;
        dealVal -= 6;
        applied.push('fără alianțe noi 5 ani');
      }
    }
    const nice = !chosen.some(it => ['ter', 'rep', 'reg', 'dez'].includes(it.k));
    addRel(s, s.me, E, nice ? 20 : 8);
  } finally {
    why(wo);
  }

  s.wars = s.wars.filter(x => x !== w);
  for (const i of [...w.a, ...w.d]) {
    if (!dead(s, i)) s.C[i].rd = clamp(s.C[i].rd, 25, 90);
  }
  const mAll = clamp(dealVal * 0.25 + (!chosen.length ? 4 : 0), -14, 14);
  G.mood(s, {all: mAll, nat: mAll * 0.5});
  s.cnt ??= {};
  if (dealVal > 10) s.cnt.wars = (s.cnt.wars || 0) + 1;
  const body = applied.length ? 'Clauze: ' + applied.join(', ') + '.' : 'Fiecare rămâne cu ce avea înainte de negocieri.';
  G.news(s, 'Tratat de pace: ' + N(s.me) + ' și ' + N(E), body, {big: 1, war: 1, me: 1, c: E});
  logH(s, 'Pace semnată. Adversar: ' + N(E) + '.');
  return 'Pace semnată. ' + body;
};

// ---------- efecte ----------
export const eff = (s: GameState) => {
  const f = getFr(s);
  const g = -([0, 0.1, 0.6, 1.7][f.mb] || 0);
  const st = -([0, 0.4, 2.2, 5.5][f.mb] || 0);
  const exp = PL_EXP[f.pl] || 0;
  const inf = r3((PL_INF[f.pl] || 0) + (f.mb === 3 ? 0.35 : f.mb === 2 ? 0.12 : 0));
  const m: Nums = f.mb === 1 ? {tin: -0.05, mun: -0.03}
    : f.mb === 2 ? {tin: -0.35, pen: -0.2, mun: -0.25}
    : f.mb === 3 ? {tin: -0.8, pen: -0.45, mun: -0.6}
    : {};
  return {g, st, exp, inf, m};
};

export const aiEff = (s: GameState, id: Id) => {
  if (!id || id === s?.me || dead(s, id)) return {g: 0, st: 0};
  let g = 0, st = 0;
  for (const w of s.wars || []) {
    if (!w || w.tru || !G.inWar(s, w, id)) continue;
    if (w.lim) {
      g -= 0.05;
      st -= 0.6;
    } else {
      const o = occ(s, w);
      if (o && o.id === id) {
        g -= o.q * 1.4;
        st -= o.q * 8;
      }
    }
  }
  const ced = s?.fr?.ced;
  if (Array.isArray(ced)) {
    for (const c of ced) {
      if (c && c.l === id && (s.m || 0) - (c.m || 0) <= 36) {
        st -= clamp((c.q || 0) * 8, 0, 5);
      }
    }
  }
  return {g: r3(clamp(g, -4, 0)), st: r3(clamp(st, -15, 0))};
};

export const view = (s: GameState, w: War) => {
  if (!w) return null;
  const f = getFr(s);
  const z = G.side(w, s.me);
  const sg = z === 'd' ? -1 : 1;
  const x = getWx(s, w);
  const secs = SEC(s, w);
  const epW = (v: number) => v >= 3 ? 'Ridicată' : v === 2 ? 'Mare' : v === 1 ? 'Medie' : 'Mică';
  const use = amUse(s);
  const net = use - prodV(s);
  const left = net > 0.001 ? Math.round((f.am / net) * 10) / 10 : null;
  const ka = z === 'd' ? x.kd : x.ka;
  const kd = z === 'd' ? x.ka : x.kd;
  return {
    goal: x.g,
    sec: secs.map((sc, i) => ({
      n: sc.n,
      p: r3(clamp(x.p[i] * sg, -100, 100)),
      pr: x.pr[i],
      ep: epW(x.ep[i])
    })),
    am: r3(f.am),
    use: r3(use),
    left,
    ka: r3(ka),
    kd: r3(kd),
    occ: occ(s, w)
  };
};

// ---------- pasul lunar ----------
export const step = (s: GameState) => {
  const f = ensure(s);
  if (!f) return;

  // livrări de muniție în tranzit
  const keep: FrontTr[] = [];
  for (const t of f.tr) {
    if (!t || !(t.n > 0)) continue;
    if ((s.m || 0) >= (t.t || 0)) {
      f.am = r3(clamp(f.am + t.n, 0, 12));
      logH(s, 'Livrare muniție primită: +' + nf(t.n, 1) + ' luni' + (t.by ? '. Furnizor: ' + N(t.by) + '.' : '.'));
      if (t.n >= 2) {
        G.news(s, 'Transport de muniție sosit', 'Stocul urcă la ' + nf(f.am, 1) + ' luni de luptă intensă.' + (t.by ? ' Furnizor: ' + N(t.by) + '.' : ''), {me: 1, c: t.by!});
      }
    } else {
      keep.push(t);
    }
  }
  f.tr = keep;

  // consum și producție de muniție
  const activeWars = s.wars.filter(w => w && G.inWar(s, w) && !w.tru);
  const leadWars = activeWars.filter(w => leads(s, w));
  if (leadWars.length > 0) {
    f.am = r3(clamp(f.am + prodV(s) - amUse(s), 0, 12));
  } else {
    f.am = r3(clamp(f.am + (5 - f.am) * 0.08 + (f.pl > 0 ? prodV(s) * 0.25 : 0), 0, 12));
  }

  // mobilizare
  if (!activeWars.length && f.mb > 1) {
    f.mb = 1;
    f.mbn = 0;
    G.news(s, 'Demobilizare parțială', 'După oprirea luptelor, efectivele coboară la nivelul rezerviștilor voluntari.', {me: 1});
  } else if (f.mb >= 2) {
    f.mbn++;
  } else {
    f.mbn = 0;
  }

  // prioritățile inamicului și pierderile lunare
  for (const w of s.wars) {
    if (!w || w.tru || !Array.isArray(w.a) || !Array.isArray(w.d) || !w.a.length || !w.d.length) continue;
    const A0 = w.a[0], B0 = w.d[0];
    if (dead(s, A0) || dead(s, B0)) continue;
    const x = wx(s, w)!;
    const z = leads(s, w);
    if (z && !x.s0) { x.s0 = 1; if (f.pl < 1 && !w.lim) f.pl = 1; }
    if (z && (s.m || 0) >= x.em) rollEnemyPr(s, w, x, z);

    const pA = Math.max(0.05, G.power(s, A0));
    const pB = Math.max(0.05, G.power(s, B0));
    const capA = Math.max(0.001, (s.C[A0].pop || 0.01) * 0.2);
    const capB = Math.max(0.001, (s.C[B0].pop || 0.01) * 0.2);
    const intens = w.lim ? 0.04 : 1;
    const kA = w.id === 1 ? 2.2 : 1, kB = w.id === 1 ? 0.7 : 1;
    const stF = ({of: 1.35, nor: 0.9, def: 0.72, uz: 1.0} as Nums)[w.st] || 0.9;
    const fA = z === 'a' ? stF : z === 'd' && w.st === 'uz' ? 1.2 : 1;
    const fB = z === 'd' ? stF : z === 'a' && w.st === 'uz' ? 1.2 : 1;
    const lA = r3(Math.min(capA, (0.6 + Math.pow(pB, 0.65) * 1.4) * clamp(Math.pow(pB / pA, 0.35), 0.12, 1.5) * 1.35 * kA * intens * fA * (0.85 + rnd(s) * 0.3)));
    const lB = r3(Math.min(capB, (0.6 + Math.pow(pA, 0.65) * 1.4) * clamp(Math.pow(pA / pB, 0.2), 0.3, 1.4) * 0.8 * kB * intens * fB * (0.85 + rnd(s) * 0.3)));
    x.ka = r3(x.ka + lA);
    x.kd = r3(x.kd + lB);
    PO.hit(s, A0, lA / 1000 * 0.22, 'sol');
    PO.hit(s, B0, lB / 1000 * 0.22, 'sol');

    if (z) {
      const myL = z === 'a' ? lA : lB;
      const totMy = z === 'a' ? x.ka : x.kd;
      const E = enemyOf(w, z)!;
      const ms = LOSS_MS.find(m => totMy >= m && m > x.lm);
      if (ms) {
        x.lm = ms;
        G.mood(s, {tin: -2.2, pen: -1.8});
        logH(s, 'Prag de pierderi: peste ' + nf(ms) + ' mii. Conflict: ' + N(E) + '.');
        G.news(s, 'Pierderi militare peste ' + nf(ms) + ' mii', 'Estimare cumulată (morți și răniți). Adversar: ' + N(E) + '.', {me: 1, war: 1, c: E});
      }
    }
  }

  // carduri rare
  if (!s.op && s.q.length < 1) {
    if (leadWars.length && f.am < 1 && (f.fc.famu ?? -99) <= (s.m || 0) && rnd(s) < 0.35) {
      s.q.push({k: 'famu', w: leadWars[0].id});
      f.fc.famu = (s.m || 0) + 9;
    } else if (f.mb >= 2 && f.mbn >= 6 && (f.fc.frez ?? -99) <= (s.m || 0) && rnd(s) < 0.22) {
      s.q.push({k: 'frez', mb: f.mb});
      f.fc.frez = (s.m || 0) + 12;
    } else if (leadWars.length && (f.fc.fpris ?? -99) <= (s.m || 0) && rnd(s) < 0.08) {
      const w0 = leadWars[0], z0 = leads(s, w0)!, E = enemyOf(w0, z0);
      if (!dead(s, E)) {
        s.q.push({k: 'fpris', w: w0.id, id: E});
        f.fc.fpris = (s.m || 0) + 14;
      }
    }
  }
};

// ---------- decizii ----------
export const EVS: Record<string, Ev> = {
  famu: (s, q) => {
    const w = warBy(s, q?.w);
    if (s.op || !w || !leads(s, w)) return null;
    const f = getFr(s), seller = amSeller(s), cost = amCost(s, 2);
    return {
      t: 'Depozitele de muniție sunt aproape goale',
      b: 'Mai ai stoc pentru ' + nf(f.am, 1) + ' luni de luptă intensă. Armata cere o decizie rapidă.',
      r: 'apa',
      a: {pop: 2, teh: 0, dur: 1},
      o: [
        [
          seller ? 'Cerere urgentă de livrare' : 'Cumperi de pe piața liberă',
          seller ? M(cost) + '. Furnizor: ' + N(seller) : M(cost * 1.25) + ', fără garant fix',
          () => {
            const ef = ensure(s)!;
            const sumC = seller ? cost : cost * 1.25;
            G.pay(s, sumC, 'apa', 'Muniție de urgență');
            ef.tr.push({t: (s.m || 0) + 1 + MR.delay(s, seller), n: 2, by: seller || null});
            if (seller) {
              const wo = why('Livrare urgentă de muniție');
              try { addRel(s, s.me, seller, 2); } finally { why(wo); }
            }
            return 'Ai plătit ' + M(sumC) + '. Două luni de muniție ajung luna viitoare.';
          }
        ],
        [
          'Forțezi producția internă',
          f.pl < 3 ? 'Treci la nivelul „' + PL[f.pl + 1].n + '”' : 'Tură suplimentară: +0,8 luni de stoc',
          () => {
            const ef = ensure(s)!;
            if (ef.pl < 3) {
              ef.pl++;
              return 'Fabricile trec la nivelul „' + PL[ef.pl].n + '” (' + nf(prodV(s), 2) + ' luni pe lună).';
            }
            const x = cost * 0.5;
            G.pay(s, x, 'apa', 'Producție suplimentară de muniție');
            ef.am = r3(clamp(ef.am + 0.8, 0, 12));
            return 'O tură suplimentară a produs 0,8 luni de muniție pentru ' + M(x) + '.';
          }
        ],
        [
          'Reduci ritmul pe front',
          'Treci în apărare și consumi mai puțin',
          () => {
            w.st = 'def';
            G.mood(s, {nat: -2});
            return 'Armata trece în apărare pentru a păstra muniția rămasă.';
          }
        ]
      ]
    };
  },

  fpris: (s, q) => {
    const w = warBy(s, q?.w);
    const z = leads(s, w);
    const E = (q?.id || (w && z && enemyOf(w, z))) as Id;
    if (s.op || !w || !z || dead(s, E)) return null;
    return {
      t: 'Propunere de schimb de prizonieri',
      b: N(E) + ' ' + V(E, 'propune', 'propun') + ' un schimb limitat de prizonieri pe un sector liniștit al frontului.',
      r: 'ext',
      a: {pop: 0, teh: 0, dur: 2},
      o: [
        [
          'Accepți schimbul',
          'Epuizarea scade ușor, familiile se liniștesc',
          () => {
            const ez = oppSide(z);
            w['x' + z] = clamp((w['x' + z] || 0) - 3);
            w['x' + ez] = clamp((w['x' + ez] || 0) - 2);
            G.mood(s, {tin: 2, pen: 2});
            const wo = why('Schimb de prizonieri');
            try { addRel(s, s.me, E, 4); } finally { why(wo); }
            return 'Schimbul s-a încheiat fără incidente. Oamenii se întorc acasă.';
          }
        ],
        [
          'Ceri observatori neutri',
          'Efect mai mic, dar crește capitalul politic',
          () => {
            w['x' + z] = clamp((w['x' + z] || 0) - 1.5);
            s.pc = clamp((s.pc || 0) + 1);
            return 'Cu mediatori neutri, schimbul a mers încet, dar sigur.';
          }
        ],
        [
          'Refuzi pentru moment',
          'Poziție dură, nemulțumește familiile',
          () => {
            G.mood(s, {tin: -2.5, pen: -2, nat: 1.5});
            return 'Ai respins oferta. Presiunea publică din țară crește.';
          }
        ]
      ]
    };
  },

  frez: (s, q) => {
    const f = getFr(s);
    if (s.op || f.mb < 2) return null;
    const lbl = MB[f.mb].n.toLowerCase();
    return {
      t: 'Familiile rezerviștilor ies în stradă',
      b: 'După ' + mo(f.mbn) + ' de ' + lbl + ' (' + nf(resM(s)) + ' mii de oameni), nemulțumirea se vede în piețe.',
      r: 'int',
      a: {pop: 0, teh: 1, dur: 2},
      o: [
        [
          'Cobori mobilizarea cu o treaptă',
          'Gratuit, tensiunea scade rapid',
          () => {
            const ef = ensure(s)!;
            const target = Math.max(0, ef.mb - 1);
            setMb(s, target);
            G.mood(s, {tin: 3, pen: 2});
            return 'Mobilizarea coboară la nivelul „' + MB[target].n + '”. Străzile se liniștesc.';
          }
        ],
        [
          'Acordă sprijin familiilor',
          M(G.unit(s) * 3) + ' din fond',
          () => {
            const x = G.unit(s) * 3;
            G.pay(s, x, 'soc', 'Sprijin pentru familiile rezerviștilor');
            G.mood(s, {tin: 2, pen: 2, mun: 1});
            return 'Ai alocat ' + M(x) + ' pentru familii. Mobilizarea rămâne în vigoare.';
          }
        ],
        [
          'Menții ordinul neschimbat',
          'Forța rămâne sus, stabilitatea scade',
          () => {
            G.mood(s, {tin: -4, pen: -3, mun: -2});
            s.C[s.me].st = clamp((s.C[s.me].st || 50) - 2);
            return 'Mobilizarea nu se schimbă, dar nemulțumirea se adâncește.';
          }
        ]
      ]
    };
  }
};
