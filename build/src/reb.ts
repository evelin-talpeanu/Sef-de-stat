// MODUL reb.js: rebeli și războaie civile
import {D, IDS, clamp, sum, rnd, nf, M, pc, N, V, addRel, rel, why, near, dist, devOf, dateOf} from './base';
import * as G from './engine';
import * as PV from './prov';
import type {GameState, Id, Nums, Ev, RebK, RebSt, RebLoad, Rebel, RebState} from './types';
/** Provincie, cum o întoarce PV.all */
interface PvRow {k: string; n: string; ps: number; gs: number; un: number; lon: number; lat: number; from: Id; cu?: [string, number][]}

const r3 = (x: number) => Math.round((Number.isFinite(+x) ? +x : 0) * 1000) / 1000;
const lun = (n: number) => n === 1 ? 'o lună' : n + (n % 100 > 0 && n % 100 < 20 ? '' : ' de') + ' luni';

// Conflicte interne reale la 1 ianuarie 2027. Partea din fiecare provincie e estimată din relatări publice.
const START: [Id, RebK, string, Record<number, number>, number][] = [
  ['SDN', 'guv', 'Forțele de Sprijin Rapid (RSF)', {8: .9, 7: .35, 6: .2, 5: .1}, 2023],
  ['YEM', 'guv', 'Houthi (Ansar Allah)', {0: .95, 1: .95, 2: .75, 3: .4, 4: .15}, 2014],
  ['ETH', 'guv', 'Opoziția armată din Tigray și Amhara', {0: .8, 1: .35, 2: .1}, 2026],
  ['SSD', 'guv', 'SPLA-IO', {4: .35, 5: .3}, 2025],
  ['COD', 'gri', 'M23', {5: .55, 6: .5}, 2022],
  ['MMR', 'guv', 'Rezistența și armatele etnice', {2: .9, 0: .55, 1: .35, 3: .45, 4: .5, 8: .2, 5: .1}, 2021],
  ['MLI', 'guv', 'JNIM și FLA', {5: .7, 4: .4, 1: .15}, 2012],
  ['BFA', 'guv', 'JNIM', {1: .45, 2: .5, 4: .15}, 2015],
  ['SOM', 'guv', 'Al-Shabaab', {6: .55, 5: .45, 3: .35, 2: .15}, 2006],
  ['NGA', 'gri', 'Boko Haram și ISWAP', {11: .2}, 2009],
  ['PAK', 'sep', 'Grupări armate din Balucistan', {0: .1}, 2004],
  ['COL', 'gri', 'ELN și disidenții FARC', {3: .2, 7: .2, 5: .1}, 1964],
  ['SYR', 'sep', 'Garda Națională din Suwayda', {6: .8}, 2025],
  ['HTI', 'gri', 'Bandele din Port-au-Prince', {0: .6, 2: .15}, 2024]
];
export const NST = START.length;
export const TY: Record<RebK, [string, string]> = {
  sep: ['Mișcare separatistă', 'Vor ca provincia să plece sau să se conducă singură'],
  guv: ['Război civil', 'Vor să ia puterea în toată țara'],
  gri: ['Revoltă armată', 'Țin zone unde statul abia mai ajunge']
};
export const STN: Record<string, [string, string]> = {
  of: ['Ofensivă', 'Recucerești mai repede. Costă mult și obosește țara'],
  con: ['Ții frontul', 'Trupele rămân pe loc și răspund la atacuri'],
  apa: ['Aperi doar orașele', 'Costă puțin, dar satele rămân ale lor']
};
const MUL = {of: 1.35, con: 1, apa: .85}, EXP = {of: .9, con: .45, apa: .2};

const getR = (s: GameState): RebState | null => s?.r15 && Array.isArray(s.r15.L) ? s.r15 : null;
const provs = (s: GameState, c: Id): PvRow[] => PV.all(s, c);
const capOf = PV.capKey as (id: Id) => string;
const share = (s: GameState, r: Rebel, f: 'ps' | 'gs' = 'ps') => sum(provs(s, r.c).filter(p => r.p[p.k]), p => p[f] * r.p[p.k]);
const stOf = (s: GameState, r: Rebel): RebSt => r.c === s.me && !s.op ? r.st : 'con';
const gov = (s: GameState, r: Rebel) => Math.max(.01, G.power(s, r.c)) * (.55 + clamp(s.C[r.c].st) / 100 * .9) * (G.atWar(s, r.c) ? .7 : 1) * (1 + r.hg) * MUL[stOf(s, r)];
const balR = (s: GameState, r: Rebel) => clamp(Math.log(gov(s, r) / Math.max(.005, r.f)), -1.2, 1.2);

const load = (s: GameState, r: Rebel): RebLoad => {
  const q = share(s, r), g = share(s, r, 'gs'), i = r.tru ? .3 : 1;
  return {
    g: -(q * 3 + .35 * i), st: -(q * 20 + 3 * i), rev: -g * 9,
    exp: (EXP[stOf(s, r)] || .45) * (r.tru ? .4 : 1) * clamp(.35 + q * 3, .35, 1.3)
  };
};

const log = (s: GameState, t: string) => { const x = getR(s)!; x.hi.unshift({m: s.m, t}); if (x.hi.length > 24) x.hi.length = 24; };

export const ensure = (s: GameState): RebState => {
  if (!s.r15 || !Array.isArray(s.r15.L)) {
    s.r15 = {v: 1, L: [], id: 0, cd: {}, hi: [], hot: {}, pd: {}};
    // salvările vechi rămân cum erau: conflictele reale apar doar în partidele noi
    if (!s.m) for (const [c, k, n, p, y] of START) {
      if (!s.C[c] || s.C[c].dead) continue;
      const r: Rebel = {id: ++s.r15.id, c, k, n, y, p: {}, st: 'con', f: 1, hg: 0, sup: 45, ex: 45, tru: 0, m0: 0, nx: 0, lo: 0, real: 1};
      for (const i in p) r.p[c + '.' + i] = p[i];
      if ((r.p[capOf(c)] || 0) >= .55) r.cx = 1;
      r.f = r3(gov(s, r));
      const b = load(s, r);
      r.b = {g: r3(b.g), st: r3(b.st), rev: r3(b.rev), exp: r3(b.exp)};
      s.r15.L.push(r);
    }
  }
  const x = s.r15;
  for (const k of ['cd', 'hot', 'pd'] as const) if (!x[k] || typeof x[k] !== 'object') x[k] = {};
  if (!Array.isArray(x.hi)) x.hi = [];
  return x;
};

const add = (s: GameState, c: Id, k: RebK, n: string, ks: string[], f: number, fr = .15) => {
  const x = ensure(s), r: Rebel = {id: ++x.id, c, k, n, y: 0, p: {}, st: 'con', f: 1, hg: 0, sup: 45, ex: 5, tru: 0, m0: s.m, nx: 0, lo: 0};
  for (const a of ks) r.p[a] = fr;
  r.f = r3(gov(s, r) * f);
  x.L.push(r);
  return r;
};

const effOf = (s: GameState, c: Id) => {
  const x = getR(s), o = {g: 0, st: 0, rev: 0, exp: 0, int: 0};
  if (!x) return o;
  for (const r of x.L) {
    if (r.c !== c) continue;
    const l = load(s, r);
    for (const k of ['g', 'st', 'rev', 'exp'] as const) o[k] += l[k] - (r.b?.[k] || 0);
    if (!r.real) o.int += r.tru ? .3 : 1;
  }
  const d = x.pd[c];
  if (d && d.m > s.m) { o.g += d.g; o.st += d.st; }
  return o;
};
export const eff = (s: GameState) => {
  const o = effOf(s, s.me), m: Nums = o.int ? {all: r3(-.25 * o.int)} : {};
  return {g: r3(clamp(o.g, -4, 1.2)), st: r3(clamp(o.st, -22, 8)), inf: 0, exp: r3(clamp(o.exp, -1.2, 2.5)), rev: r3(clamp(o.rev, -8, 4)), m};
};
export const aiEff = (s: GameState, id: Id) => {
  if (!id || id === s?.me || !getR(s)?.L.length && !getR(s)?.pd[id]) return {g: 0, st: 0};
  const o = effOf(s, id);
  return {g: r3(clamp(o.g, -4, 1.2)), st: r3(clamp(o.st, -22, 8))};
};

// ---------- cum se termină ----------
const drop = (s: GameState, r: Rebel) => { const x = getR(s)!; x.L = x.L.filter(q => q !== r); };
const tell = (s: GameState, r: Rebel, t: string, b: string, big = 1) => {
  G.news(s, t, b, {c: r.c === s.me ? undefined : r.c, me: r.c === s.me ? 1 : 0, big, war: 1});
  if (r.c === s.me) log(s, t + '.');
};
// pacea aduce înapoi, treptat, o parte din ce lua războiul
const calm = (s: GameState, r: Rebel) => { if (r.b) getR(s)!.pd[r.c] = {g: r3(-r.b.g * .5), st: r3(-r.b.st * .6), m: s.m + 60}; };
const autP = (s: GameState, k: string) => {
  const p = PV.ensure(s), cur = Number.isFinite(p.un[k]) ? p.un[k] : 40;
  p.au[k] = 1;
  p.un[k] = Math.round(clamp(cur - 25, 0, 100) * 10) / 10;
  const rg = PV.owner(s, k) === s.me && s.gv?.rg?.find(x => x && !x.out && x.n === PV.name(k));
  if (rg) { rg.au = Math.max(2, rg.au || 0); rg.sup = clamp((rg.sup || 0) - 18, 2, 95); }
};
const leave = (s: GameState, r: Rebel) => {
  const cap = capOf(r.c), out: [string, Id | null][] = [];
  for (const k of Object.keys(r.p).filter(k => k !== cap && r.p[k] >= .3).sort((a, b) => r.p[b] - r.p[a]).slice(0, 3)) {
    if (PV.owner(s, k) !== r.c) continue;
    const o = PV.origin(k), nm = PV.name(k);
    const y = o !== r.c && s.C[o] && !s.C[o].dead ? PV.move(s, k, o, 1) : PV.secede(s, k, 'Conflict intern încheiat');
    if (y) out.push([nm, o !== r.c && !s.C[o].dead ? o : null]);
  }
  return out;
};
const seizeP = (s: GameState, r: Rebel) => {
  if (r.c === s.me) {
    s.over = {k: 'cucerit', t: 'Rebelii au luat capitala', b: `${r.n}: grupul controlează ${D[r.c].cap} și anunță un guvern nou. Mandatul tău se termină aici.`};
    return;
  }
  const c = s.C[r.c];
  c.l = ''; c.st = clamp(c.st - 8); c.lib = clamp((c.lib ?? 40) - 5);
  calm(s, r); drop(s, r);
  tell(s, r, `${N(r.c)}: rebelii iau puterea`, `${r.n}. Grupul intră în capitală și formează un guvern.`);
};

// ---------- negociere ----------
export const NG: Record<string, [string, string, number]> = {
  tru: ['Armistițiu', 'Armele tac șase luni', 5],
  amn: ['Amnistie', 'Cine lasă arma nu e judecat', 8],
  aut: ['Autonomie', 'Provinciile lor se conduc în mare parte singure', 10],
  pow: ['Împarți puterea', 'Primesc ministere și locuri în armată', 14],
  ref: ['Referendum', 'Oamenii din provincie aleg dacă rămân', 12],
  ind: ['Le dai independența', 'Provinciile pe care le țin pleacă', 6]
};
const BASE: Record<RebK, Nums> = {
  sep: {tru: .25, amn: 0, aut: .32, ref: .6, ind: .97},
  guv: {tru: .2, amn: -.05, pow: .32},
  gri: {tru: .25, amn: .08, aut: .25, pow: .15}
};
export const byId = (s: GameState, id: number | string) => getR(s)?.L.find(r => r.id == id) || null;
const mineR = (s: GameState, id: number | string) => { const r = byId(s, id); return r && r.c === s.me ? r : null; };
export const opts = (r: Rebel) => Object.keys(BASE[r.k]);
export const est = (s: GameState, r: Rebel, k: string) => k === 'ind' ? .97 : clamp((BASE[r.k][k] ?? 0) + r.ex * .003 + balR(s, r) * .25 + (r.tru ? .1 : 0) - (r.sup - 45) * .004 + (G.min(s, 'ext').sk - 55) * .002, .02, .95);
export const negWhy = (s: GameState, id: number | string, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  const r = mineR(s, id);
  if (!r) return 'Conflictul s-a încheiat.';
  if (!(k in BASE[r.k])) return 'Nu se potrivește cu ce cer ei.';
  if (k === 'tru' && r.tru) return 'E deja armistițiu.';
  if (r.nx > s.m) return `Vorbiți din nou din ${dateOf(r.nx)}.`;
  if ((k === 'ind' || k === 'ref') && !Object.keys(r.p).some(q => q !== capOf(r.c) && r.p[q] >= .3)) return 'Nu țin destul teren.';
  if ((s.pc || 0) < NG[k][2]) return `Ai nevoie de ${NG[k][2]} capital politic.`;
  return '';
};
export const neg = (s: GameState, id: number | string, k: string) => {
  const w = negWhy(s, id, k);
  if (w) return w;
  const r = mineR(s, id)!, p = est(s, r, k);
  s.pc = clamp(s.pc - NG[k][2]);
  r.nx = s.m + 3;
  if (rnd(s) > p) { r.ex = clamp(r.ex + 2); return `${r.n}: refuză. Luptele continuă.`; }
  const me = G.me(s), cap = capOf(r.c);
  if (k === 'tru') {
    r.tru = 6;
    tell(s, r, `Armistițiu: ${r.n}`, 'Convenit pentru șase luni.', 0);
    return 'Armistițiu pentru șase luni.';
  }
  if (k === 'ref') {
    const stay = clamp(.62 - (r.sup - 45) * .012 + (me.st - 50) * .004, .1, .9) > rnd(s);
    if (!stay) {
      const o = leave(s, r); calm(s, r); drop(s, r); G.mood(s, {nat: -9, all: -2});
      tell(s, r, 'Referendum: provincia pleacă', o.map(x => x[0]).join(', ') || r.n);
      return 'Au votat să plece: ' + (o.map(x => x[0]).join(', ') || 'provincia') + '.';
    }
    for (const q in r.p) autP(s, q);
    calm(s, r); drop(s, r); me.st = clamp(me.st + 6); G.mood(s, {nat: 3, all: 2});
    tell(s, r, 'Referendum: provincia rămâne', r.n + '. Grupul acceptă rezultatul.');
    return 'Au votat să rămână. Conflictul s-a încheiat.';
  }
  if (k === 'ind') {
    const o = leave(s, r); calm(s, r); drop(s, r); G.mood(s, {nat: -14, all: -3}); me.st = clamp(me.st - 4);
    tell(s, r, 'Provincii pierdute: ' + o.map(x => x[0]).join(', '), o.some(x => x[1]) ? 'Trec la: ' + [...new Set(o.filter(x => x[1]).map(x => N(x[1]!)))].join(', ') + '.' : 'Devin independente.');
    return 'Războiul s-a încheiat, iar provinciile au plecat.';
  }
  if (k === 'aut') { for (const q in r.p) if (q !== cap) autP(s, q); G.mood(s, {nat: -6, tin: 1}); me.st = clamp(me.st + 4); }
  if (k === 'amn') { G.mood(s, {nat: -5, pen: -1}); me.st = clamp(me.st + 3); }
  if (k === 'pow') { G.mood(s, {nat: -6, cla: -3}); me.st = clamp(me.st + 5); me.corr = clamp((me.corr ?? 40) + 3); }
  calm(s, r); drop(s, r);
  tell(s, r, `Pace: ${r.n}`, NG[k][0] + '. ' + NG[k][1] + '.');
  return 'Pace semnată. ' + NG[k][1] + '.';
};
export const setSt = (s: GameState, id: number | string, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  const r = mineR(s, id);
  if (!r) return 'Conflictul s-a încheiat.';
  if (!STN[k]) return 'Ordin necunoscut.';
  r.st = k as RebSt;
  return STN[k][0] + '. ' + STN[k][1] + '.';
};

// ---------- conflictele altora ----------
export const OUT: Record<string, [string, string]> = {
  gov: ['Ajuți guvernul', 'Arme și instructori'],
  reb: ['Ajuți rebelii în secret', 'Dacă se află, relația se rupe'],
  med: ['Mediezi', 'Îi aduci la aceeași masă']
};
const costO = (s: GameState, k: string) => k === 'med' ? 0 : r3(Math.max(.002, Math.min(G.gd(s) * .0006, .8)));
const gainO = (s: GameState, r: Rebel, k: string) => clamp(costO(s, k) / Math.max(.01, s.C[r.c].gdp * .012), .02, .3);
export const outEst = (s: GameState, r: Rebel, k: string) => ({
  x: costO(s, k), pc: k === 'med' ? 6 : k === 'reb' ? 6 : 2, gain: gainO(s, r, k),
  p: k === 'reb' ? .3 : clamp(.05 + r.ex * .0016 + rel(s, s.me, r.c) * .001 + (G.min(s, 'ext').sk - 50) * .002, .02, .5)
});
export const outWhy = (s: GameState, id: number | string, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  const r = byId(s, id), x = getR(s);
  if (!r) return 'Conflictul s-a încheiat.';
  if (r.c === s.me) return 'E conflictul tău.';
  if (!OUT[k]) return 'Nu se poate.';
  if (k !== 'reb' && G.atWar(s, s.me, r.c)) return 'Sunteți în război.';
  if (k === 'med' && r.tru) return 'E deja armistițiu.';
  if (k === 'gov' && rel(s, s.me, r.c) < -20) return 'Guvernul lor nu primește nimic de la tine.';
  if ((x!.cd[r.id + k] || 0) > s.m) return `Din nou din ${dateOf(x!.cd[r.id + k])}.`;
  const e = outEst(s, r, k);
  if ((s.pc || 0) < e.pc) return `Ai nevoie de ${e.pc} capital politic.`;
  return '';
};
export const out = (s: GameState, id: number | string, k: string) => {
  const w = outWhy(s, id, k);
  if (w) return w;
  const r = byId(s, id)!, e = outEst(s, r, k);
  s.pc = clamp(s.pc - e.pc);
  getR(s)!.cd[r.id + k] = s.m + 6;
  if (e.x) G.pay(s, e.x, 'apa', 'Conflict intern: ' + N(r.c));
  const wo = why('Conflictul intern: ' + N(r.c));
  try {
    if (k === 'gov') { r.hg = r3(clamp(r.hg + e.gain, 0, .8)); addRel(s, s.me, r.c, 6); return `${N(r.c)}: ajutorul a ajuns la armată.`; }
    if (k === 'reb') {
      r.f = r3(r.f * (1 + e.gain));
      if (rnd(s) < e.p) {
        addRel(s, s.me, r.c, -35);
        for (const i of IDS) if (i !== s.me && i !== r.c && !s.C[i].dead && near(i, r.c)) addRel(s, s.me, i, -5);
        G.news(s, `S-a aflat: ${N(s.me)} înarmează rebeli`, `${N(r.c)}. ${r.n}.`, {me: 1, big: 1, c: r.c});
        return 'Armele au ajuns, dar s-a aflat de la cine vin.';
      }
      return 'Armele au ajuns. Nimeni nu știe de la cine.';
    }
    if (rnd(s) < e.p) {
      r.tru = 8; addRel(s, s.me, r.c, 8);
      G.news(s, `Armistițiu mediat: ${N(r.c)}`, `${r.n}. Armele tac opt luni.`, {me: 1, big: 1, c: r.c});
      return 'Au semnat un armistițiu de opt luni.';
    }
    r.ex = clamp(r.ex + 1);
    return 'Nu s-au înțeles. Poți încerca din nou peste șase luni.';
  } finally { why(wo); }
};

// ---------- reunificare ----------
export const lost = (s: GameState) => (PV.indL(s) as {k: string; n: string; from: Id; m: number}[]).filter(x => x.from === s.me);
export const reuP = (s: GameState, k: string) => {
  const x = PV.indL(s).find(q => q.k === k), c = G.me(s);
  return x ? clamp(.15 + (c.st - 55) * .012 + (c.lib - 50) * .003 + (s.m - x.m - 24) * .002, .03, .8) : 0;
};
export const reuWhy = (s: GameState, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  const x = lost(s).find(q => q.k === k);
  if (!x) return 'Provincia nu mai e de sine stătătoare.';
  if (s.m - x.m < 24) return `Prea devreme. Discuții din ${dateOf(x.m + 24)}.`;
  if ((getR(s)?.cd['re' + k] || 0) > s.m) return `Din nou din ${dateOf(getR(s)!.cd['re' + k])}.`;
  if (G.me(s).st < 55) return 'Cer o țară liniștită: stabilitate de cel puțin 55.';
  if ((s.pc || 0) < 15) return 'Ai nevoie de 15 capital politic.';
  return '';
};
const back = (s: GameState, k: string, c: Id) => {
  const p = PV.ensure(s), x = p.ind[k];
  if (!x) return;
  delete p.ind[k];
  s.C[c].pop = r3(s.C[c].pop + x.pop);
  s.C[c].gdp = r3(s.C[c].gdp + x.gdp);
  p.w[k] = [Math.max(.001, x.pop), Math.max(.001, x.gdp)];
  p.un[k] = 25;
  p.au[k] = 1;
};
export const reu = (s: GameState, k: string) => {
  const w = reuWhy(s, k);
  if (w) return w;
  const p = reuP(s, k), nm = PV.name(k);
  s.pc = clamp(s.pc - 15);
  ensure(s).cd['re' + k] = s.m + 18;
  if (rnd(s) > p) return `${nm}: au votat să rămână separat.`;
  back(s, k, s.me);
  G.mood(s, {nat: 10, all: 3});
  G.news(s, `Reunificare: ${nm}`, 'Provincia revine, cu autonomie locală.', {me: 1, big: 1});
  log(s, `Reunificare: ${nm}.`);
  return `${nm} revine în țară, cu autonomie locală.`;
};

// ---------- luna ----------
const moveR = (s: GameState, r: Rebel) => {
  const L = provs(s, r.c), st = stOf(s, r), b = balR(s, r);
  for (const k of Object.keys(r.p)) if (!L.some(p => p.k === k)) delete r.p[k];
  if (!Object.keys(r.p).length) return false;
  r.hg = r3(r.hg * .96);
  const un = sum(L.filter(p => r.p[p.k]), p => p.un) / Object.keys(r.p).length, sta = s.C[r.c].st;
  r.sup = r3(clamp(r.sup + (clamp(32 + un * .3 + (45 - sta) * .3 + (st === 'of' ? 5 : 0), 5, 90) - r.sup) * .03));
  if (r.tru) return true;
  r.ex = r3(clamp(r.ex + (st === 'of' ? .9 : .4)));
  const sp = {of: 1.5, con: 1, apa: .8}[st];
  for (const k in r.p) {
    let d = -b * .03 * sp + (rnd(s) - .5) * .024;
    if (d < 0) d *= clamp(1.35 - r.sup / 100, .4, 1.2);
    if (st === 'apa' && d < 0) d *= .3;
    r.p[k] = r3(clamp(r.p[k] + d, 0, .97));
  }
  r.f = r3(Math.max(.004, r.f * (1 + .005 * clamp((r.sup - 45) / 25, -1.5, 1.5) - (st === 'of' ? .012 : .004) * clamp(b, 0, 1.2) + (b < 0 ? -.004 * b : 0))));
  for (const k of Object.keys(r.p)) if (r.p[k] < .02 && Object.keys(r.p).length > 1) delete r.p[k];
  if (rnd(s) < (b < -.15 ? .07 : .004) && L.length > Object.keys(r.p).length) {
    const own = L.filter(p => r.p[p.k]), nx = L.filter(p => !r.p[p.k])
      .map((p): [PvRow, number] => [p, Math.min(...own.map(o => (o.lon - p.lon) ** 2 + (o.lat - p.lat) ** 2))]).sort((a, b) => a[1] - b[1])[0];
    if (nx && (r.k === 'guv' || nx[1] < 120)) { r.p[nx[0].k] = .08; if (r.c === s.me) tell(s, r, `Luptele ajung în ${nx[0].n}`, r.n, 0); }
  }
  return true;
};
const stepR = (s: GameState, r: Rebel) => {
  if (s.C[r.c].dead || !moveR(s, r)) { drop(s, r); return; }
  const me = r.c === s.me, ai = !me || s.op, mx = Math.max(...Object.values(r.p)), cap = r.p[capOf(r.c)] || 0;
  if (r.tru) {
    r.tru--;
    if (r.tru) return;
    if (ai && rnd(s) < .35) { calm(s, r); drop(s, r); tell(s, r, `${N(r.c)}: pace după armistițiu`, r.n + '.'); return; }
    if (me && !s.op && !s.q.some(q => q.k === 'rebpac')) s.q.push({k: 'rebpac', id: r.id, end: 1});
    else tell(s, r, `${N(r.c)}: armistițiul s-a terminat`, r.n + '. Luptele reîncep.', 0);
    return;
  }
  r.lo = mx < .035 ? r.lo + 1 : 0;
  if (r.lo >= 3) { calm(s, r); drop(s, r); if (me) { G.mood(s, {all: 3, nat: 4}); s.C[r.c].st = clamp(s.C[r.c].st + 5); } tell(s, r, `${N(r.c)}: statul recapătă controlul`, `${r.n}. Grupul nu mai ține nicio zonă.`); return; }
  if (r.k === 'guv' && (r.cx ? share(s, r) >= .85 : cap >= .6)) { seizeP(s, r); return; }
  if (!ai) {
    if (r.k === 'guv' && !r.cx && cap > .25 && !r.wr) { r.wr = 1; s.q.push({k: 'rebcap', id: r.id}); }
    else if (r.ex > 30 && r.nx <= s.m && rnd(s) < .03 && !s.q.some(q => q.k === 'rebpac')) s.q.push({k: 'rebpac', id: r.id});
    return;
  }
  const z = rnd(s);
  if (z < .003 + r.ex * .00008) { r.tru = 4 + Math.floor(rnd(s) * 6); tell(s, r, `${N(r.c)}: armistițiu`, `${r.n}. Convenit pentru ${lun(r.tru)}.`, 0); }
  else if (z < .0045 + r.ex * .00012) {
    if (r.k !== 'guv') for (const k in r.p) autP(s, k);
    calm(s, r); drop(s, r); tell(s, r, `${N(r.c)}: acord de pace`, r.n + (r.k === 'guv' ? '. Puterea se împarte.' : '. Zona primește autonomie.'));
  } else if (r.k === 'sep' && mx > .7 && r.ex > 60 && rnd(s) < .002) {
    const o = leave(s, r);
    if (o.length) { calm(s, r); drop(s, r); }
  }
};

export const step = (s: GameState) => {
  const x = ensure(s);
  for (const k in x.pd) if (x.pd[k].m <= s.m) delete x.pd[k];
  for (const r of x.L.slice()) { if (s.over) return; stepR(s, r); }
  if (s.over) return;
  const c = G.me(s);
  // la tine: provincii încinse luni la rând sau un stat care nu mai ține
  if (!s.op && !c.dead) {
    const cap = capOf(s.me), busy = (k: string) => x.L.some(r => r.c === s.me && r.p[k]), mine = x.L.filter(r => r.c === s.me).length;
    const L = provs(s, s.me);
    for (const p of L) {
      if (p.k === cap || busy(p.k) || p.un < 68) { delete x.hot[p.k]; continue; }
      x.hot[p.k] = (x.hot[p.k] || 0) + 1;
      if (x.hot[p.k] === 2) G.news(s, `${p.n}: apar grupuri înarmate`, `Tensiunea e la ${nf(p.un, 0)} din 100. Dacă rămâne așa, poate izbucni o revoltă.`, {me: 1, big: 1});
      if (x.hot[p.k] >= 5 && mine < 2 && !(x.cd.me > s.m) && rnd(s) < .05 + (p.un - 68) * .003) {
        const sep = p.from !== s.me || p.cu?.[0]?.[0] !== L.find(q => q.k === cap)?.cu?.[0]?.[0];
        const r = add(s, s.me, sep ? 'sep' : 'gri', 'Mișcarea armată din ' + p.n, [p.k], .8 + rnd(s) * .35);
        x.cd.me = s.m + 18; delete x.hot[p.k];
        s.q.push({k: 'rebinc', id: r.id});
        break;
      }
    }
    x.cr = c.st < 25 && G.app(s) < 28 && L.length > 1 ? (x.cr || 0) + 1 : 0;
    if (x.cr >= 4 && mine < 2 && !(x.cd.me > s.m) && rnd(s) < .07) {
      const p = L.filter(q => q.k !== cap && !busy(q.k)).sort((a, b) => b.un - a.un)[0];
      if (p) { const r = add(s, s.me, 'guv', 'Opoziția armată', [p.k], .85 + rnd(s) * .35, .25); x.cd.me = s.m + 24; s.q.push({k: 'rebinc', id: r.id}); }
    }
  }
  // în lume: state foarte slabe, cam un conflict nou la un an și jumătate
  if (x.L.length < 18 && !(x.cd.w > s.m)) for (const i of IDS) {
    const q = s.C[i];
    if (i === s.me || q.dead || q.st >= 32 || devOf(i) > 60 || x.L.some(r => r.c === i) || x.pd[i] || rnd(s) >= .003 * clamp((34 - q.st) / 6, .3, 2)) continue;
    const L = provs(s, i), cap = capOf(i), p = L.filter(a => a.k !== cap).sort((a, b) => b.un - a.un)[0];
    if (!p) continue;
    const r = add(s, i, rnd(s) < .6 ? 'guv' : 'gri', 'Mișcarea armată din ' + p.n, [p.k], .8 + rnd(s) * .35, .2);
    x.cd.w = s.m + 10;
    tell(s, r, `${N(i)}: luptă armată în ${p.n}`, TY[r.k][1] + '.');
    break;
  }
  if (rnd(s) < .02) for (const y of PV.indL(s)) if (y.from !== s.me && s.C[y.from] && !s.C[y.from].dead && s.C[y.from].st > 58 && s.m - y.m > 48 && rnd(s) < .1) {
    back(s, y.k, y.from);
    G.news(s, `Reunificare: ${N(y.from)} și ${y.n}`, 'După ani de separare, un referendum aprobă întoarcerea.', {c: y.from, big: 1});
    break;
  }
};

// ---------- cartonașe ----------
export const EVS: Record<string, Ev> = {
  rebinc: (s, q) => {
    const r = mineR(s, q.id);
    if (!r) return null;
    const nm = Object.keys(r.p).map(PV.name as (k: string) => string).join(', '), x = r3(Math.max(.001, G.gd(s) * .0008));
    return {
      t: r.k === 'guv' ? `Război civil: ${nm}` : `Revoltă armată: ${nm}`,
      b: `${r.n} a ocupat primăria și două cazarme. ${TY[r.k][1]}.`, r: 'apa', a: {dur: 0, teh: 1, dip: 2, pop: 2},
      o: [
        ['Trimiți armata', `${M(x)}, apoi cheltuieli lunare mari`, () => { G.pay(s, x, 'apa', 'Trupe în ' + nm); r.st = 'of'; G.mood(s, {nat: 3, tin: -3}); return 'Trupele au pornit spre ' + nm + '.'; }],
        ['Izolezi zona', 'Ții drumurile și aștepți', () => { r.st = 'con'; return 'Zona e izolată. Nimeni nu înaintează deocamdată.'; }],
        ['Vorbești cu ei din prima zi', 'Trei luni de armistițiu, conservatorii −4', () => { r.tru = 3; r.nx = s.m; r.sup = clamp(r.sup - 6); G.mood(s, {nat: -4, tin: 2}); return 'Armele tac trei luni. Poți negocia.'; }]
      ]
    };
  },
  rebpac: (s, q) => {
    const r = mineR(s, q.id);
    if (!r) return null;
    const c = r.k === 'guv' ? 'pow' : 'aut';
    return {
      t: q.end ? 'Armistițiul se termină' : 'Rebelii propun să tacă armele', b: `${r.n}. ${NG[c][1]}: asta cer pentru pace.`, r: 'ext', a: {dip: 0, dur: 2, teh: 1},
      o: [
        ['Accepți condiția', NG[c][0] + ', conservatorii −8', () => {
          const me = G.me(s);
          if (c === 'aut') for (const k in r.p) if (k !== capOf(r.c)) autP(s, k);
          G.mood(s, {nat: -8}); me.st = clamp(me.st + 4); calm(s, r); drop(s, r);
          tell(s, r, `Pace: ${r.n}`, NG[c][1] + '.'); return 'Pace semnată. ' + NG[c][1] + '.';
        }],
        ['Doar armistițiu', 'Șase luni fără lupte', () => {
          if (rnd(s) < .7) { r.tru = 6; return 'Armele tac șase luni.'; }
          return 'Voiau mai mult. Luptele continuă.';
        }],
        ['Refuzi', 'Luptele continuă', () => { G.mood(s, {nat: 2}); r.nx = s.m + 3; return 'Ai refuzat. Luptele continuă.'; }]
      ]
    };
  },
  rebcap: (s, q) => {
    const r = mineR(s, q.id);
    if (!r) return null;
    const x = r3(Math.max(.001, G.gd(s) * .002));
    return {
      t: 'Rebelii sunt la marginea capitalei', b: `${r.n}. Se trage în ${D[s.me].cap}. Dacă orașul cade, mandatul tău se termină.`, r: 'apa', a: {dur: 0, dip: 2},
      o: [
        ['Aduci toate rezervele', M(x), () => { G.pay(s, x, 'apa', 'Apărarea capitalei'); r.hg = clamp(r.hg + .25, 0, .8); r.st = 'of'; for (const k in r.p) if (k === capOf(r.c)) r.p[k] = r3(r.p[k] * .75); return 'Rezervele au intrat în luptă.'; }],
        ['Aperi doar orașul', 'Pierzi teren în rest', () => { r.st = 'apa'; const k = capOf(r.c); if (r.p[k]) r.p[k] = r3(r.p[k] * .7); for (const j in r.p) if (j !== k) r.p[j] = r3(Math.min(.97, r.p[j] + .05)); return 'Trupele s-au retras spre oraș.'; }],
        ['Propui un armistițiu', '≈ ' + pc(est(s, r, 'tru') * 100, 0) + ' șanse', () => { if (rnd(s) < est(s, r, 'tru')) { r.tru = 6; return 'Au acceptat. Armele tac șase luni.'; } return 'Au refuzat.'; }]
      ]
    };
  }
};

// ---------- interfață ----------
const pubR = (s: GameState, r: Rebel) => ({
  ...r, q: share(s, r), bal: balR(s, r), mine: r.c === s.me,
  ps: provs(s, r.c).filter(p => r.p[p.k]).map(p => ({k: p.k, n: p.n, x: r.p[p.k]})).sort((a, b) => b.x - a.x)
});
export const view = (s: GameState) => (getR(s)?.L || []).map(r => pubR(s, r)).sort((a, b) => (b.mine as unknown as number) - (a.mine as unknown as number) || b.q * s.C[b.c].pop - a.q * s.C[a.c].pop);
export const of = (s: GameState, id: Id) => view(s).filter(r => r.c === id);
export const cost = (s: GameState, r: Rebel) => load(s, r).exp;
export const hist = (s: GameState) => getR(s)?.hi || [];
// pentru glob: toate provinciile țării, cu partea ținută de rebeli
export const mapL = (s: GameState) => {
  const o: Record<Id, {id: Id; n: string[]; P: [number, number, number, string][]; ks: string[]}> = {};
  for (const r of getR(s)?.L || []) {
    const e = o[r.c] ??= {id: r.c, n: [], P: provs(s, r.c).map((p): [number, number, number, string] => [p.lon, p.lat, 0, p.n]), ks: provs(s, r.c).map(p => p.k)};
    e.n.push(r.n);
    e.ks.forEach((k, i) => { if (r.p[k]) e.P[i][2] = clamp(e.P[i][2] + r.p[k], 0, 1); });
  }
  return Object.values(o);
};
