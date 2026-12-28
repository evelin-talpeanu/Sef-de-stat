// MODUL fam.js
import { D, clamp, sum, rnd, nf, M, pc, N, devOf } from './base';
import * as G from './engine';
import S0 from './soc8.json';
import * as PO from './dem';
import type { GameState, Id, Nums, Ev, Queued, FamK, FamLv, FamState } from './types';

interface LevDef { n: string; d: string; mo: number; l: [string, string][] }
interface CompRes {
  tm: number; fw: number; fw0: number; a1: number; inc: number; gap: number; q: number;
  cov: number; dem: number; cost: number; cost0: number;
  dfw: number; dgap: number; dx: FamLv; alone: number; disc: number; housePush: number; marEff: number;
}
type FamRead = Omit<FamState, 'evCd' | 'newsM' | 'ly'>;
interface FamNext { cd: number; pcUp: number; pcDn: number }

const r1 = (x: number) => Math.round((Number.isFinite(x) ? x : 0) * 10) / 10;
const r3 = (x: number) => Math.round((Number.isFinite(x) ? x : 0) * 1000) / 1000;
const alive = (s: GameState, id: Id) => !!(s && s.C && s.C[id] && !s.C[id].dead);
const moTxt = (n: number) => {
  const k = Math.max(1, Math.round(n));
  return k === 1 ? 'o lună' : `${k}${k % 100 > 19 || (k > 99 && k % 100 === 0) ? ' de' : ''} luni`;
};

// Date de pornire din soc8.json cu valori de rezervă sigure
const row = (id: Id): number[] => {
  const raw = S0 && (S0 as Record<Id, number[]>)[id];
  const dv = D[id] ? devOf(id) : 50;
  const num = (i: number, def: number, lo: number, hi: number) => {
    const v = raw && raw[i];
    return v !== null && v !== undefined && Number.isFinite(+v) ? clamp(+v, lo, hi) : def;
  };
  return [
    num(0, clamp(42 + dv * 0.34, 18, 84), 8, 92),
    num(1, clamp(21.5 + dv * 0.095, 18.5, 32.5), 17, 36),
    num(2, clamp(dv * 0.52 - 5, 2, 68), 0, 95),
    num(3, clamp(22 + dv * 0.72, 10, 98), 0, 100),
    num(4, clamp(dv > 55 ? 26 : 12, 0, 160), 0, 200),
    num(5, clamp(dv > 70 ? 4 : 0, 0, 40), 0, 60),
    num(6, clamp(0.2 + dv * 0.022, 0.05, 4), 0, 6),
    num(7, clamp(dv > 50 ? 18 : 16, 12, 21), 12, 22),
    num(8, 25, 0, 100),
    num(9, clamp((65 - dv) * 0.3, 0, 50), 0, 80),
    num(10, 0, 0, 10000),
    num(11, 0, 0, 10000),
    num(12, clamp(68 - dv * 0.08, 25, 95), 10, 98)
  ];
};

// Pârghiile politicii familiale (4 niveluri: 0..3)
export const LEV: Record<FamK, LevDef> = {
  con: {
    n: 'Concediu parental',
    d: 'Durata totală plătită pentru îngrijirea copilului mic.',
    mo: 24,
    l: [
      ['Sub 12 săptămâni', 'Părinții revin repede la muncă; cheltuiala bugetară rămâne mică.'],
      ['6 luni plătite', 'Acoperă primele luni după naștere, cu efect moderat asupra carierei.'],
      ['Un an plătit', 'Răgaz larg pentru familie; pauza de muncă începe să apese pe salarii.'],
      ['Doi ani plătiți', 'Cost bugetar mare; luat doar de mamă, scade revenirea femeilor la muncă.']
    ]
  },
  imp: {
    n: 'Cum se împarte',
    d: 'Cât din concediu revine fiecărui părinte.',
    mo: 30,
    l: [
      ['Doar mama', 'Tații nu au zile rezervate; aproape toată pauza cade pe umerii mamei.'],
      ['Câteva săptămâni pentru tată', 'Concediu patern scurt, fără pierderea dreptului familiei dacă lipsește.'],
      ['O parte rezervată fiecăruia', 'Luni rezervate fiecărui părinte; se pierd dacă nu sunt folosite.'],
      ['În mod egal', 'Împărțire echilibrată; crește munca femeilor, dar apasă pe firmele mici.']
    ]
  },
  flx: {
    n: 'Program flexibil pentru părinți',
    d: 'Posibilitatea de orar decalat, lucru hibrid sau săptămână redusă.',
    mo: 18,
    l: [
      ['Nu există', 'Orarul și lucrul de acasă depind exclusiv de contractul individual.'],
      ['La cerere', 'Părinții pot cere program flexibil; angajatorul poate refuza motivat.'],
      ['Drept garantat', 'Drept legal la orar flexibil sau hibrid pentru părinții cu copii mici.'],
      ['Drept garantat și săptămână mai scurtă', 'Program redus cu venit protejat parțial; scade ușor productivitatea în industrie.']
    ]
  },
  dis: {
    n: 'Protecție la angajare',
    d: 'Reguli împotriva discriminării la interviu, promovare și salarizare.',
    mo: 36,
    l: [
      ['Fără reguli', 'Nicio interdicție aplicată la interviu sau la revenirea din concediu.'],
      ['Interzis pe hârtie', 'Legea oprește discriminarea, dar lipsesc inspecțiile și amenzile.'],
      ['Controale și amenzi', 'Inspectorii verifică angajările și revenirea din concediu, cu sancțiuni.'],
      ['Controale, amenzi și salarii publicate', 'Firmele publică diferențele salariale; crește birocrația angajatorilor.']
    ]
  },
  fin: {
    n: 'Cine plătește creșa',
    d: 'Modul în care este suportată taxa pentru copiii între 0 și 2 ani.',
    mo: 24,
    l: [
      ['Părinții', 'Taxa este plătită integral acasă; oferta privată crește mai ușor, accesul scade.'],
      ['Ajutor pentru cei săraci', 'Vouchere sau tarife reduse doar pentru familiile cu venituri mici.'],
      ['Preț plafonat', 'Statul limitează taxa lunară și acoperă diferența pentru locurile existente.'],
      ['Gratuit pentru toți', 'Zero taxă pentru părinți; fără locuri noi, listele de așteptare se lungesc.']
    ]
  },
  alo: {
    n: 'Bani pentru copii',
    d: 'Alocația lunară plătită direct familiilor.',
    mo: 12,
    l: [
      ['Deloc', 'Nu există alocație lunară în bani pentru copii.'],
      ['Alocații mici', 'Sprijin modest lunar, insuficient pentru costurile mari de creștere.'],
      ['Alocații medii', 'Sprijin vizibil în bugetul familiilor cu venituri mici și medii.'],
      ['Alocații mari', 'Cost bugetar ridicat; reduce sărăcia infantilă, dar mișcă puțin nașterile.']
    ]
  },
  cas: {
    n: 'Prima locuință',
    d: 'Sprijin public pentru cumpărarea primei case de către familii.',
    mo: 36,
    l: [
      ['Fără sprijin', 'Creditul imobiliar și avansul rămân integral în sarcina cumpărătorului.'],
      ['Garanția statului', 'Statul garantează o parte din împrumut, reducând avansul cerut de bănci.'],
      ['Dobândă redusă', 'Statul subvenționează dobânda; cererea urcă ușor prețurile locuințelor.'],
      ['Avans plătit de stat pentru familii cu copii', 'Sprijin direct la cumpărare; dacă se construiește puțin, scumpește piața.']
    ]
  }
};

const LK = Object.keys(LEV) as FamK[];
const COST_T: Record<FamK, number[]> = {
  con: [0.06, 0.28, 0.56, 0.9],
  imp: [0.0, 0.05, 0.14, 0.26],
  flx: [0.0, 0.03, 0.08, 0.18],
  dis: [0.0, 0.02, 0.06, 0.11],
  fin: [0.02, 0.18, 0.42, 0.72],
  alo: [0.0, 0.26, 0.62, 1.1],
  cas: [0.0, 0.06, 0.18, 0.36]
};

const startLevels = (id: Id, r: number[]): FamLv => {
  const dv = D[id] ? devOf(id) : 50;
  const gov = D[id]?.gov || 'hyb';
  const [fw, , cov, , wMat, wPat, sp] = r;
  const tot = wMat + wPat;
  const con = tot < 14 ? 0 : tot < 34 ? 1 : tot < 72 ? 2 : 3;
  const imp = wPat < 1 ? 0 : wPat < 5 ? 1 : wPat < 14 ? 2 : 3;
  const flxS = dv * 0.65 + fw * 0.35 + (wPat > 4 ? 10 : 0);
  const flx = flxS < 42 ? 0 : flxS < 64 ? 1 : flxS < 84 ? 2 : 3;
  const disS = dv + (gov === 'dem' ? 8 : -6) + (wPat >= 4 ? 6 : 0);
  const dis = disS < 34 ? 0 : disS < 56 ? 1 : disS < 80 ? 2 : 3;
  const finS = cov * 0.7 + sp * 16;
  const fin = finS < 18 ? 0 : finS < 42 ? 1 : finS < 70 ? 2 : 3;
  const alo = sp < 0.45 ? 0 : sp < 1.35 ? 1 : sp < 2.45 ? 2 : 3;
  const cas = sp > 2.2 && dv > 65 ? 2 : sp > 1.1 && dv > 50 ? 1 : 0;
  return { con, imp, flx, dis, fin, alo, cas };
};

const ageShares = (s: GameState, id: Id): number[] => {
  const p = s?.dm?.p?.[id];
  if (Array.isArray(p) && p.length === 17) return p;
  try {
    const q = PO.start(id);
    if (Array.isArray(q) && q.length === 17) return q;
  } catch {}
  return Array(17).fill(1 / 17);
};

const sh02Of = (s: GameState, id: Id) => clamp((ageShares(s, id)[0] || 0.05) * 0.6, 0.005, 0.14);
const sh59Of = (s: GameState, id: Id) => clamp(ageShares(s, id)[1] || 0.05, 0.005, 0.16);
// natalitatea întreabă la rândul ei de legile pentru familii: aici se calculează fără ele, altfel s-ar chema la nesfârșit
let inT = 0;
const tfrSafe = (s: GameState, id: Id) => {
  try {
    inT++;
    const t = PO.tfr(s, id);
    return Number.isFinite(t) && t > 0 ? clamp(t, 0.5, 8) : 1.8;
  } catch {
    return 1.8;
  } finally {
    inT--;
  }
};

const kidScale = (s: GameState, baseSh02?: number) => {
  const sh = baseSh02 != null ? baseSh02 : sh02Of(s, s.me);
  return clamp(sh / 0.032, 0.6, 1.5);
};

const costRaw = (s: GameState, k: FamK, l: number, plVal?: number, sh02Val?: number) => {
  if (!COST_T[k]) return 0;
  const lv = clamp(Math.round(+l || 0), 0, 3);
  let x = COST_T[k][lv];
  const ks = kidScale(s, sh02Val);
  if (k === 'alo' || k === 'con') x *= ks;
  if (k === 'fin') {
    const pl = plVal != null ? plVal : (s?.f8?.pl ?? row(s.me)[2]);
    x *= ks * (0.35 + 0.65 * clamp(pl / 55, 0.15, 1.4));
  }
  return r3(Math.max(0, x));
};

export const cost = (s: GameState, k: string, l: number) => {
  if (!alive(s, s.me) || !COST_T[k as FamK]) return 0;
  const f = s.f8;
  return costRaw(s, k as FamK, l, f ? f.pl : row(s.me)[2], sh02Of(s, s.me));
};

const gapStart = (id: Id, r: number[]) => {
  const dv = D[id] ? devOf(id) : 50;
  const [fw, , cov, , wMat, wPat] = r;
  const tot = wMat + wPat;
  return r1(clamp(11 + (tot > 52 ? 3.5 : 0) - Math.min(4.5, wPat * 0.25) + (100 - dv) * 0.08 + (cov < 25 ? 2.5 : -1) - (fw > 70 ? 1.5 : 0), 4, 34));
};

const snapObj = (s: GameState): FamState => {
  const id = s.me;
  const r = row(id);
  const lv = startLevels(id, r);
  const sh02 = sh02Of(s, id);
  const sh59 = sh59Of(s, id);
  const cost0 = r3(sum(LK, k => costRaw(s, k, lv[k], r[2], sh02)));
  return {
    lv: { ...lv },
    lv0: { ...lv },
    x: { ...lv },
    cd: {},
    pl: r3(r[2]),
    pl0: r3(r[2]),
    rpl: 0,
    fw0: r3(r[0]),
    a10: r3(r[1]),
    kg0: r3(r[3]),
    gap0: gapStart(id, r),
    sh020: r3(sh02),
    sh590: r3(sh59),
    tfr0: r3(tfrSafe(s, id)),
    own0: r1(r[12]),
    cost0,
    mar: r1(r[7]),
    mar0: r1(r[7]),
    marM: null,
    marT: 0,
    hab: 0.65,
    evCd: s.m + 10,
    newsM: -99,
    dsk: 0,
    cmp: 0,
    cmpM: 0,
    sch: 0,
    schG: 0,
    ly: Math.floor(s.m / 12),
    h: [[r1(r[0]), r1(r[2]), r1(r[1])]]
  };
};

export const ensure = (s: GameState): FamState => {
  if (!s.f8 || typeof s.f8 !== 'object') {
    s.f8 = snapObj(s);
    return s.f8;
  }
  const f = s.f8;
  const r = row(s.me);
  const defLv = startLevels(s.me, r);
  if (!f.lv || typeof f.lv !== 'object') f.lv = { ...defLv };
  if (!f.lv0 || typeof f.lv0 !== 'object') f.lv0 = { ...f.lv };
  if (!f.x || typeof f.x !== 'object') f.x = { ...f.lv };
  if (!f.cd || typeof f.cd !== 'object') f.cd = {};
  for (const k of LK) {
    f.lv[k] = clamp(Math.round(Number.isFinite(+f.lv[k]) ? +f.lv[k] : defLv[k]), 0, 3);
    f.lv0[k] = clamp(Math.round(Number.isFinite(+f.lv0[k]) ? +f.lv0[k] : f.lv[k]), 0, 3);
    f.x[k] = r3(clamp(Number.isFinite(+f.x[k]) ? +f.x[k] : f.lv[k], 0, 3));
    if (f.cd[k] != null && !Number.isFinite(+f.cd[k]!)) delete f.cd[k];
  }
  if (!Number.isFinite(+f.pl)) f.pl = r3(r[2]);
  f.pl = r3(clamp(f.pl, 0, 100));
  if (!Number.isFinite(+f.pl0)) f.pl0 = f.pl;
  if (!Number.isFinite(+f.rpl)) f.rpl = 0;
  f.rpl = r3(clamp(f.rpl, 0, 40));
  if (!Number.isFinite(+f.fw0)) f.fw0 = r3(r[0]);
  if (!Number.isFinite(+f.a10)) f.a10 = r3(r[1]);
  if (!Number.isFinite(+f.kg0)) f.kg0 = r3(r[3]);
  if (!Number.isFinite(+f.gap0)) f.gap0 = gapStart(s.me, r);
  if (!Number.isFinite(+f.sh020)) f.sh020 = r3(sh02Of(s, s.me));
  if (!Number.isFinite(+f.sh590)) f.sh590 = r3(sh59Of(s, s.me));
  if (!Number.isFinite(+f.tfr0)) f.tfr0 = r3(tfrSafe(s, s.me));
  if (!Number.isFinite(+f.own0)) f.own0 = r1(r[12]);
  if (!Number.isFinite(+f.cost0)) f.cost0 = r3(sum(LK, k => costRaw(s, k, f.lv0[k], f.pl0, f.sh020)));
  if (!Number.isFinite(+f.mar)) f.mar = r1(r[7]);
  if (!Number.isFinite(+f.mar0)) f.mar0 = f.mar;
  if (f.marM !== null && !Number.isFinite(+f.marM)) f.marM = null;
  if (!Number.isFinite(+f.marT)) f.marT = 0;
  f.marT = r3(clamp(f.marT, 0, 1));
  if (!Number.isFinite(+f.hab)) f.hab = 0.65;
  f.hab = r3(clamp(f.hab, 0.5, 1));
  if (!Number.isFinite(+f.evCd)) f.evCd = s.m + 10;
  if (!Number.isFinite(+f.newsM)) f.newsM = -99;
  if (!Number.isFinite(+f.dsk)) f.dsk = 0;
  if (!Number.isFinite(+f.cmp)) f.cmp = 0;
  if (!Number.isFinite(+f.cmpM)) f.cmpM = 0;
  if (!Number.isFinite(+f.sch)) f.sch = 0;
  if (!Number.isFinite(+f.schG)) f.schG = 0;
  if (!Number.isFinite(+f.ly)) f.ly = Math.floor(s.m / 12);
  if (!Array.isArray(f.h)) f.h = [[r1(f.fw0), r1(f.pl0), r1(f.a10)]];
  if (f.h.length > 40) f.h = f.h.slice(-40);
  return f;
};

// Lectură pură a stării pentru funcțiile PURE
const readF = (s: GameState): FamRead => {
  if (s.f8) return s.f8;
  const r = row(s.me);
  const lv = startLevels(s.me, r);
  const sh02 = sh02Of(s, s.me);
  return {
    lv, lv0: lv, x: lv, cd: {},
    pl: r[2], pl0: r[2], rpl: 0,
    fw0: r[0], a10: r[1], kg0: r[3],
    gap0: gapStart(s.me, r),
    sh020: sh02, sh590: sh59Of(s, s.me),
    tfr0: tfrSafe(s, s.me), own0: r[12],
    cost0: r3(sum(LK, k => costRaw(s, k, lv[k], r[2], sh02))),
    mar: r[7], mar0: r[7], marM: null, marT: 0,
    hab: 0.65, dsk: 0, cmp: 0, cmpM: 0, sch: 0, schG: 0, h: []
  };
};

// Nucleul pur de calcul al rezultatelor
const compute = (s: GameState, xOv?: FamLv, habOv?: number, marTOv?: number): CompRes => {
  const id = s.me;
  const c = G.me(s) || { pop: 1, gdp: 1, ix: {} as Nums };
  const f = readF(s);
  const x = xOv || f.x;
  const x0 = f.lv0;
  const dx = {} as FamLv;
  for (const k of LK) dx[k] = (x[k] ?? 0) - (x0[k] ?? 0);

  const alone = x.con * (1 - x.imp / 3);
  const alone0 = x0.con * (1 - x0.imp / 3);
  const dAlone = alone - alone0;

  const shared = Math.min(x.con, x.imp);
  const shared0 = Math.min(x0.con, x0.imp);
  const dShared = shared - shared0;

  const marT = marTOv != null ? marTOv : (f.marT || 0);
  const marGap = Math.max(0, 18 - (f.mar0 ?? 18));
  const marEff = marT * clamp(marGap / 3, 0, 1.4);

  const cov = clamp((f.pl ?? 0) + (f.rpl ?? 0), 0, 100);
  const cov0 = clamp(f.pl0 ?? cov, 0, 100);
  const pop = Math.max(0.01, +(c.pop || D[id]?.pop || 1));
  const k02 = pop * 1000 * sh02Of(s, id);
  const tfrF = clamp(tfrSafe(s, id) / Math.max(0.6, f.tfr0 || 1.8), 0.75, 1.35);

  const fwNoNur = clamp(f.fw0 - 1.55 * dAlone + 0.95 * dShared + 0.85 * dx.flx + 0.7 * dx.dis - 0.45 * dx.alo + 1.5 * marEff, 8, 92);
  const pFac = 0.68 + 0.19 * x.fin;
  const pFac0 = 0.68 + 0.19 * x0.fin;

  const dem = clamp((fwNoNur * 0.62 + 6) * pFac * (0.85 + 0.15 * tfrF), 6, 96);
  const dem0 = clamp((f.fw0 * 0.62 + 6) * pFac0, 6, 96);

  const used = Math.min(cov, dem);
  const used0 = Math.min(cov0, dem0);
  const effUse = used * (0.86 + 0.047 * x.fin);
  const effUse0 = used0 * (0.86 + 0.047 * x0.fin);
  const dUse = effUse - effUse0;

  const q = r3(k02 * Math.max(0, dem - cov) / 100);
  const fw = r3(clamp(fwNoNur + 0.13 * dUse, 8, 92));
  const dfw = fw - f.fw0;

  const gap = r3(clamp(f.gap0 + 1.45 * dAlone - 0.85 * dShared - 1.55 * dx.dis + 0.35 * dx.flx * (1 - 0.22 * x.imp) - 0.045 * dUse + (f.dsk || 0) * 1.4, 2, 42));
  const dgap = gap - f.gap0;

  const a1 = r3(clamp(f.a10 - 0.35 * dx.cas - 0.015 * dUse + 0.03 * dfw - 0.08 * dx.flx + 0.65 * marEff, 17, 37));

  const infIx = c.ix?.inf ?? 55;
  const housePush = Math.max(0, dx.cas) * clamp(1.25 - infIx / 100, 0.4, 1.3);
  const inc = r3(clamp(
    2.1 * dx.alo
    + 1.35 * dx.fin * clamp(cov / 45, 0.2, 1.3)
    + 0.65 * dx.con
    + 0.55 * dx.cas * (1 - 0.42 * clamp(housePush / 2.5, 0, 1))
    + 0.22 * dfw
    - 0.08 * dgap
    - 0.35 * (Math.max(0, x.flx - 2) - Math.max(0, x0.flx - 2)),
    -15, 22
  ));

  const tmRaw =
    0.020 * dx.con
    + 0.013 * dx.imp * (0.4 + 0.2 * x.con)
    + 0.012 * dx.flx
    + 0.008 * dx.dis
    + 0.011 * dx.fin * clamp(used / 45, 0.08, 1.2)
    + 0.0014 * (used - used0)
    + 0.009 * dx.alo
    + 0.012 * dx.cas * (1 - 0.25 * clamp(housePush / 3, 0, 1))
    - 0.018 * marEff;

  const hab = habOv != null ? habOv : (f.hab ?? 0.65);
  const lag = tmRaw > 0 ? clamp(0.76 + 0.24 * hab, 0.76, 1) : 1;
  const tm = r3(clamp(tmRaw * lag, -0.15, 0.30));

  const sh02 = sh02Of(s, id);
  const totalCost = r3(sum(LK, k => costRaw(s, k, x[k], f.pl, sh02)));
  const disc = r1(clamp(32 + 12 * alone - 10 * x.dis - 5 * shared + (f.dsk || 0) * 14, 0, 100));

  return {
    tm, fw, fw0: r3(f.fw0), a1, inc, gap, q,
    cov: r3(cov), dem: r3(dem), cost: totalCost, cost0: r3(f.cost0),
    dfw: r3(dfw), dgap: r3(dgap), dx, alone: r3(alone), disc, housePush: r3(housePush),
    marEff: r3(marEff)
  };
};

export const res = (s: GameState) => {
  if (!alive(s, s.me)) {
    return { tm: 0, fw: 0, fw0: 0, a1: 25, inc: 0, gap: 0, q: 0, cov: 0, dem: 0, cost: 0, cost0: 0 };
  }
  const q = compute(s);
  return { tm: q.tm, fw: q.fw, fw0: q.fw0, a1: q.a1, inc: q.inc, gap: q.gap, q: q.q, cov: q.cov, dem: q.dem, cost: q.cost, cost0: q.cost0 };
};

export const birth = (s: GameState) => inT ? 0 : res(s).tm;

export const queue = (s: GameState) => res(s).q;

export const addPl = (s: GameState, n: number) => {
  if (!alive(s, s.me)) return '';
  const f = ensure(s);
  const amt = Number.isFinite(+n) ? +n : 0;
  if (amt === 0) return 'Nicio schimbare la locurile din creșe.';
  const pop = Math.max(0.01, +(G.me(s)?.pop || D[s.me]?.pop || 1));
  const totalKids = Math.max(100, pop * 1e6 * sh02Of(s, s.me));
  const dp = (amt / totalKids) * 100;
  f.pl = r3(clamp(f.pl + dp, 0, 100));
  return dp > 0
    ? `S-au adăugat ${nf(Math.round(amt))} de locuri în creșe (+${pc(dp, 1)} acoperire).`
    : `S-au pierdut ${nf(Math.round(-amt))} de locuri în creșe (${pc(dp, 1)} acoperire).`;
};

// Efectele lunare pentru motor (PURE)
export const eff = (s: GameState) => {
  if (!alive(s, s.me)) return { g: 0, inf: 0, exp: 0, m: {} as Nums };
  const f = readF(s);
  const q = compute(s);
  const c = G.me(s) || { ix: {} as Nums };
  const x = f.x, x0 = f.lv0;

  const empBurden =
    q.dx.imp * 0.028
    + (Math.max(0, x.flx - 1) - Math.max(0, x0.flx - 1)) * 0.022
    + (Math.max(0, x.flx - 2) - Math.max(0, x0.flx - 2)) * 0.035
    + (Math.max(0, x.dis - 2) - Math.max(0, x0.dis - 2)) * 0.015;
  const cmpSave = (f.cmpM || 0) > s.m ? (f.cmp || 0) * 0.03 : 0;
  const g = r3(clamp(q.dfw * 0.02 + 0.02 * q.marEff + (f.schG || 0) - empBurden + cmpSave, -0.35, 0.35));

  const infIx = c.ix?.inf ?? 55;
  const inf = r3(clamp(q.dx.cas * 0.06 * clamp(1.25 - infIx / 100, 0.45, 1.25), -0.15, 0.25));

  const rplCost = (f.rpl || 0) * 0.004;
  const cmpCost = (f.cmpM || 0) > s.m ? (f.cmp || 0) * 0.05 : 0;
  const exp = r3(q.cost - q.cost0 + rplCost + cmpCost);

  const dv = devOf(s.me);
  const trad = clamp((100 - dv) / 70, 0.4, 1.4);
  const m = {
    mun: r3(clamp(q.dx.alo * 0.05 + q.dx.con * 0.025 + q.dx.dis * 0.03 - (q.dx.cas > 1.5 ? 0.02 : 0), -0.3, 0.3)),
    cla: r3(clamp(q.dx.fin * 0.045 + q.dx.flx * 0.035 + q.dx.con * 0.02 - (exp > 1.4 ? 0.03 : 0), -0.3, 0.3)),
    tin: r3(clamp(q.dx.cas * 0.055 + q.dx.fin * 0.04 + q.dx.flx * 0.03 + 0.03 * q.marEff, -0.3, 0.3)),
    ant: r3(clamp(-q.dx.imp * 0.06 - q.dx.flx * 0.05 - q.dx.dis * 0.05 + cmpSave * 2 + q.dx.cas * 0.01, -0.3, 0.3)),
    nat: r3(clamp(-0.08 * q.marEff * trad + q.dx.alo * 0.02 - q.dx.imp * 0.03 - (f.sch || 0) * 0.04, -0.3, 0.3)),
    pen: r3(clamp(q.dx.alo * 0.01 - (exp > 1.2 ? 0.04 : 0), -0.2, 0.2))
  };

  return { g, inf, exp, m };
};

export const aiEff = () => ({ g: 0, st: 0 });

// Cost politic 3..9 după mărimea pasului și sens
const setPc = (s: GameState, k: FamK, cur: number, l: number) => {
  const dc = Math.abs(cost(s, k, l) - cost(s, k, cur));
  const cut = l < cur ? 2 : 0;
  const top = l === 3 ? 1 : 0;
  const hard = k === 'imp' || k === 'dis' ? 1 : 0;
  return clamp(Math.round(3 + dc * 7.5 + cut + top + hard * (l > cur ? 1 : 0)), 3, 9);
};

export const setWhy = (s: GameState, k: string, l: number) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Țara nu mai este activă.';
  if (!LEV[k as FamK]) return 'Pârghie necunoscută.';
  if (!Number.isInteger(l) || l < 0 || l > 3) return 'Nivel invalid.';
  const f = readF(s);
  const cur = f.lv[k as FamK];
  if (l === cur) return 'Politica este deja la acest nivel.';
  if (Math.abs(l - cur) !== 1) return 'Poți schimba doar o treaptă odată.';
  const wait = (f.cd[k as FamK] || 0) - s.m;
  if (wait > 0) return `Ai schimbat această pârghie de curând. Mai așteaptă ${moTxt(wait)}.`;
  const need = setPc(s, k as FamK, cur, l);
  if (s.pc < need) return `Ai nevoie de ${need} capital politic.`;
  return '';
};

const downsideNote = (s: GameState, k: FamK, cur: number, l: number, before: CompRes, after: CompRes) => {
  const dc = after.cost - before.cost;
  const dfw = after.fw - before.fw;
  const dgap = after.gap - before.gap;
  const dq = after.q - before.q;
  if (l < cur) {
    if (after.tm < before.tm - 0.004) return 'Cu timpul se nasc mai puțini copii.';
    return `Economisești ${pc(Math.abs(dc), 2)} din PIB, dar veniturile familiilor scad cu ${pc(Math.abs(after.inc - before.inc), 1)}.`;
  }
  if (k === 'con') {
    if (before.dx && after.alone > before.alone + 0.1) {
      return `Dacă îl ia doar mama, munca femeilor scade cu ${nf(Math.abs(dfw), 1)} pct., iar diferența salarială urcă cu ${nf(Math.abs(dgap), 1)} pct.`;
    }
    return `Costul bugetar crește cu ${pc(dc, 2)} din PIB pe an.`;
  }
  if (k === 'imp') {
    return `Firmele suportă o presiune suplimentară și costul urcă cu ${pc(dc, 2)} din PIB pe an.`;
  }
  if (k === 'flx') {
    return l === 3
      ? `Săptămâna mai scurtă scade ușor productivitatea în industrie și costă ${pc(dc, 2)} din PIB.`
      : `Angajatorii se plâng de organizare; costul urcă cu ${pc(dc, 2)} din PIB.`;
  }
  if (k === 'dis') {
    return l === 3
      ? `Publicarea salariilor adaugă birocrație firmelor; costul ajunge la ${pc(dc, 2)} din PIB în plus.`
      : `Inspecțiile cresc cheltuiala administrativă cu ${pc(dc, 2)} din PIB.`;
  }
  if (k === 'fin') {
    if (dq > 0.2) {
      return `Fără locuri noi, lista de așteptare crește cu ${nf(dq, 1)} mii de copii.`;
    }
    return `Costul anual urcă cu ${pc(dc, 2)} din PIB.`;
  }
  if (k === 'alo') {
    return `Costă ${pc(dc, 2)} din PIB pe an, dar efectul pe nașteri rămâne modest (${pc((after.tm - before.tm) * 100, 1)}).`;
  }
  if (k === 'cas') {
    const infBump = Math.max(0.02, (after.housePush - before.housePush) * 0.06);
    return `Dacă se construiește puțin, împinge prețurile și inflația cu +${pc(infBump, 2)} pe an.`;
  }
  return `Costul bugetar se schimbă cu ${pc(dc, 2)} din PIB.`;
};

export const est = (s: GameState, k: string, l: number) => {
  if (!alive(s, s.me) || !LEV[k as FamK] || !Number.isInteger(l) || l < 0 || l > 3) {
    return { cost: 0, tm: 0, fw: 0, a1: 0, gap: 0, note: '', mo: 0 };
  }
  const f = readF(s);
  const curLv = f.lv[k as FamK];
  const xNow = { ...f.x };
  const xNext = { ...f.x, [k]: l };
  const before = compute(s, xNow, 1, f.marT);
  const after = compute(s, xNext, 1, f.marT);
  return {
    cost: r3(after.cost - before.cost),
    tm: r3((after.tm - before.tm) * 100),
    fw: r3(after.fw - before.fw),
    a1: r3(after.a1 - before.a1),
    gap: r3(after.gap - before.gap),
    note: downsideNote(s, k as FamK, curLv, l, before, after),
    mo: LEV[k as FamK].mo
  };
};

export const set = (s: GameState, k: string, l: number) => {
  const err = setWhy(s, k, l);
  if (err) return err;
  const f = ensure(s);
  const cur = f.lv[k as FamK];
  const pcNeed = setPc(s, k as FamK, cur, l);
  const up = l > cur;
  const before = compute(s, { ...f.lv }, 1, f.marT);
  s.pc -= pcNeed;
  f.lv[k as FamK] = l;
  f.cd[k as FamK] = s.m + 6;
  const after = compute(s, { ...f.lv }, 1, f.marT);
  const dc = after.cost - before.cost;

  // Tăierile dor mai tare pe termen scurt decât bucură creșterile
  const kM = up ? 1 : 1.7;
  const sgn = up ? 1 : -1;
  const moodMap: Record<FamK, Nums> = {
    con: { cla: 2.2 * sgn * kM, mun: 2.0 * sgn * kM, tin: 1.5 * sgn * kM, ant: -1.4 * sgn },
    imp: { cla: 1.4 * sgn * kM, tin: 1.8 * sgn * kM, ant: -2.0 * sgn, nat: -1.5 * sgn },
    flx: { cla: 1.9 * sgn * kM, tin: 1.6 * sgn * kM, ant: -1.8 * sgn },
    dis: { cla: 1.5 * sgn * kM, tin: 1.7 * sgn * kM, ant: -2.1 * sgn },
    fin: { cla: 2.0 * sgn * kM, mun: 1.8 * sgn * kM, tin: 1.8 * sgn * kM },
    alo: { mun: 2.8 * sgn * kM, cla: 1.4 * sgn * kM, fer: 1.8 * sgn * kM },
    cas: { tin: 2.6 * sgn * kM, cla: 1.5 * sgn * kM, pen: -0.6 * sgn }
  };
  G.mood(s, moodMap[k as FamK] || {});

  if (s.m - (f.newsM ?? -99) >= 3 || l === 3 || (cur === 3 && l === 2)) {
    f.newsM = s.m;
    G.news(
      s,
      `${LEV[k as FamK].n}: ${LEV[k as FamK].l[l][0].toLowerCase()}`,
      `Efectele ajung la maxim în ${moTxt(LEV[k as FamK].mo)}. Impact bugetar estimat: ${dc >= 0 ? '+' : ''}${pc(dc, 2)} din PIB pe an.`,
      { me: 1 }
    );
  }
  return `${LEV[k as FamK].n} trece la „${LEV[k as FamK].l[l][0]}” (${pcNeed} capital politic). Efectul se vede deplin în ${moTxt(LEV[k as FamK].mo)}, iar costul anual se schimbă cu ${dc >= 0 ? '+' : ''}${pc(dc, 2)} din PIB.`;
};

// Vârsta minimă legală la căsătorie (pentru fete, incluzând excepțiile)
export const mar = (s: GameState) => {
  if (!alive(s, s.me)) return { a: 18, ok: true };
  const a = r1(readF(s).mar);
  return { a, ok: a >= 18 };
};

export const marWhy = (s: GameState) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Țara nu mai este activă.';
  const m = mar(s);
  if (m.ok) return 'Vârsta minimă legală este deja de cel puțin 18 ani.';
  if (s.pc < 8) return 'Ai nevoie de 8 capital politic.';
  return '';
};

export const setMar = (s: GameState) => {
  const err = marWhy(s);
  if (err) return err;
  const f = ensure(s);
  const old = f.mar;
  s.pc -= 8;
  f.mar = 18;
  f.marM = s.m;
  const dv = devOf(s.me);
  const trad = clamp((100 - dv) / 70 + (old < 16 ? 0.35 : 0), 0.4, 1.5);
  G.mood(s, {
    nat: r3(-5.2 * trad),
    fer: r3(-3.6 * trad),
    tin: 2.2,
    cla: 1.4
  });
  G.news(
    s,
    `${N(s.me)}: vârsta minimă la căsătorie urcă la 18 ani`,
    `Ridicată de la ${nf(old)} la 18 ani, fără excepții. Efectele în educație și muncă se văd pe 10 ani.`,
    { me: 1, big: old <= 16 ? 1 : 0 }
  );
  f.newsM = s.m;
  return `Vârsta minimă la căsătorie devine 18 ani, fără excepții (înainte: ${nf(old)} ani). În următorii 10 ani, mai multe fete rămân la școală și intră pe piața muncii, iar nașterile scad ușor.`;
};

// Evenimente (EVS)
const tryPushEv = (s: GameState, f: FamState, q?: unknown) => {
  if (s.op || s.q.length >= 1 || s.m < (f.evCd || 12)) return;
  const r = compute(s);
  const list: Queued[] = [];
  if (r.dem - r.cov >= 8 && r.q >= 5) {
    list.push({ k: 'fcoada', q: r1(r.q), gap: r1(r.dem - r.cov) });
  }
  if (f.x.dis < 2.2 && r.fw >= 35 && r.disc >= 32) {
    list.push({ k: 'fdisc', pct: Math.round(clamp(12 + (r.disc - 30) * 0.45, 12, 48)) });
  }
  if (f.x.con >= 1.8 || f.x.imp >= 1.8) {
    list.push({ k: 'fpat', w: Math.round(18 + f.x.con * 22) });
  }
  const sh59 = sh59Of(s, s.me);
  if (s.m >= 18 && (sh59 < f.sh590 * 0.94 || tfrSafe(s, s.me) < 1.55)) {
    const drop = r1(clamp((1 - sh59 / Math.max(0.01, f.sh590)) * 100, 3, 25));
    list.push({ k: 'fdemo', drop });
  }
  if (!list.length) return;
  if (rnd(s) > 0.35) return;
  const pickEv = list[Math.floor(rnd(s) * list.length)];
  s.q.push(pickEv);
  f.evCd = s.m + 18 + Math.floor(rnd(s) * 6);
};

export const EVS: Record<string, Ev> = {
  fcoada: (s, q) => {
    const f = readF(s);
    const wait = q.q != null ? q.q : r1(queue(s));
    const u = G.unit(s);
    const cRent = u * 2;
    const cBuild = u * 4.5;
    return {
      t: 'Părinții așteaptă locuri la creșă',
      b: `Aproximativ ${nf(wait, 1)} mii de copii nu au loc la creșă. Acoperirea este la ${pc(f.pl, 1)} din copii, sub cererea estimată.`,
      r: 'edu',
      a: { pop: 0, teh: 1, dur: 2 },
      o: [
        [
          'Închiriezi locuri la privat',
          `Cost ${M(cRent)} acum și cheltuială lunară mică; răspuns rapid`,
          () => {
            const ff = ensure(s);
            G.pay(s, cRent, 'edu', 'Locuri închiriate la creșe private');
            ff.rpl = r3(clamp(ff.rpl + clamp(q.gap * 0.45, 2, 9), 0, 40));
            G.mood(s, { cla: 2.2, tin: 1.8, ant: 1.2 });
            return `Ai închiriat locuri în creșe private cu ${M(cRent)}. Lista de așteptare se scurtează repede, dar bugetul plătește chirie lunar.`;
          }
        ],
        [
          'Construiești mai repede',
          `Cost ${M(cBuild)}; adaugă locuri permanente`,
          () => {
            const ff = ensure(s);
            G.pay(s, cBuild, 'inf', 'Construcție rapidă de creșe');
            ff.pl = r3(clamp(ff.pl + clamp(q.gap * 0.5, 2.5, 10), 0, 100));
            G.mood(s, { mun: 2.0, tin: 2.4, cla: 1.4 });
            return `Ai alocat ${M(cBuild)} pentru creșe noi. Capacitatea permanentă urcă la ${pc(ff.pl, 1)}.`;
          }
        ],
        [
          'Aștepți',
          'Fără cheltuială acum; părinții rămân nemulțumiți',
          () => {
            G.mood(s, { tin: -2.8, cla: -2.4, mun: -1.4 });
            return `Nu ai alocat fonduri noi. Cei ${nf(wait, 1)} mii de copii rămân pe listele de așteptare.`;
          }
        ]
      ]
    };
  },

  fdisc: (s, q) => {
    const pct = q.pct || 22;
    const cAdm = G.unit(s) * 1.2;
    return {
      t: 'Întrebări despre sarcină la interviuri',
      b: `Un audit arată că ${pc(pct, 0)} dintre candidate au fost întrebate despre planurile de familie la angajare. Sindicatele cer măsuri imediate.`,
      r: 'mun',
      a: { pop: 1, teh: 0, dur: 0 },
      o: [
        [
          'Controale și amenzi',
          `Cost ${M(cAdm)}; scade practica, nemulțumește patronatele`,
          () => {
            const ff = ensure(s);
            G.pay(s, cAdm, 'ord', 'Controale împotriva discriminării');
            ff.dsk = r3(Math.max(0, ff.dsk - 0.6));
            G.mood(s, { tin: 2.4, cla: 1.8, ant: -2.2 });
            return `Ai trimis inspectorii cu amenzi (${M(cAdm)}). Practicile abuzive scad, dar angajatorii acuză rigiditate.`;
          }
        ],
        [
          'Listă publică a firmelor',
          'Cost bugetar zero; expune companiile prin audit',
          () => {
            const ff = ensure(s);
            ff.dsk = r3(Math.max(0, ff.dsk - 0.35));
            G.mood(s, { tin: 2.0, cla: 1.5, ant: -3.0 });
            return 'Numele firmelor prinse apar public. Nu cheltui bani, dar relația cu patronatele se răcește.';
          }
        ],
        [
          'Reguli interne voluntare',
          'Fără sancțiuni; liniștește companiile, dar problema rămâne',
          () => {
            const ff = ensure(s);
            ff.dsk = r3(clamp(ff.dsk + 0.35, 0, 1.5));
            G.mood(s, { ant: 1.6, tin: -2.2, cla: -1.4 });
            return 'Ai lăsat totul la codurile interne ale firmelor. Patronatele aprobă, dar auditele viitoare nu se îmbunătățesc.';
          }
        ]
      ]
    };
  },

  fpat: (s, q) => {
    const f = readF(s);
    const weeks = q.w || Math.round(18 + f.x.con * 22);
    const cCmp = G.unit(s) * 2.5;
    const canCut = f.lv.con > 0;
    return {
      t: 'Patronatele cer concediu mai scurt',
      b: `Firmele mici spun că lipsa angajaților în concediu (aproximativ ${nf(weeks)} săptămâni cumulat) le blochează activitatea și cer scurtare.`,
      r: 'eco',
      a: { pop: 0, teh: 1, dur: 2 },
      o: [
        [
          'Refuzi',
          'Păstrezi regula actuală; scade ușor impulsul economic',
          () => {
            const c = G.me(s);
            c.imp = clamp((c.imp || 0) - 0.12, -7, 5);
            G.mood(s, { mun: 1.8, tin: 1.2, ant: -2.8 });
            return 'Ai păstrat durata actuală a concediului. Familiile apreciază, dar patronatele reduc temporar angajările.';
          }
        ],
        [
          'Compensații pentru firmele mici',
          `Cost ${M(cCmp)} acum plus sprijin timp de un an`,
          () => {
            const ff = ensure(s);
            G.pay(s, cCmp, 'cer', 'Sprijin firme mici pentru concedii');
            ff.cmp = 1;
            ff.cmpM = s.m + 12;
            G.mood(s, { ant: 2.2, cla: 1.0, mun: 0.8 });
            return `Ai acordat ${M(cCmp)} pentru înlocuiri temporare la firmele mici. Concediul rămâne întreg.`;
          }
        ],
        [
          canCut ? 'Scurtezi concediul cu o treaptă' : 'Reduci împărțirea concediului',
          'Îl scurtezi treptat; mulțumește firmele, supără părinții',
          () => {
            const ff = ensure(s);
            if (ff.lv.con > 0) {
              ff.lv.con = ff.lv.con - 1;
              ff.cd.con = s.m + 6;
            } else if (ff.lv.imp > 0) {
              ff.lv.imp = ff.lv.imp - 1;
              ff.cd.imp = s.m + 6;
            }
            G.mood(s, { ant: 3.0, mun: -3.2, cla: -2.8, tin: -2.5 });
            return 'Ai redus durata cu o treaptă. Firmele respiră mai ușor, iar familiile protestează.';
          }
        ]
      ]
    };
  },

  fdemo: (s, q) => {
    const drop = q.drop || 6;
    const cKeep = G.unit(s) * 2.2;
    const cBus = G.unit(s) * 1.4;
    return {
      t: 'Tot mai puțini elevi în clasa întâi',
      b: `Generația de intrare la școală este cu ${pc(drop, 1)} mai mică decât la începutul mandatului. Mai multe școli din sate au rămas cu puțini copii.`,
      r: 'edu',
      a: { pop: 1, teh: 2, dur: 0 },
      o: [
        [
          'Închizi școlile mici',
          'Cost mic și economie ușoară, dar satele se revoltă',
          () => {
            const ff = ensure(s);
            ff.sch = r3(clamp(ff.sch + 0.5, 0, 2));
            ff.schG = r3(clamp(ff.schG + 0.015, 0, 0.05));
            G.mood(s, { fer: -3.6, nat: -2.4, ant: 0.8 });
            return 'Ai închis școlile cu puțini elevi. Bugetul câștigă puțin, dar nemulțumirea în mediul rural crește.';
          }
        ],
        [
          'Le păstrezi deschise',
          `Cost ${M(cKeep)}; liniștește satele și profesorii`,
          () => {
            G.pay(s, cKeep, 'edu', 'Menținerea școlilor mici');
            G.mood(s, { fer: 2.8, nat: 1.6, bug: 1.8 });
            return `Ai alocat ${M(cKeep)} ca să rămână deschise școlile din sate. Costul pe elev rămâne ridicat.`;
          }
        ],
        [
          'Le comasezi cu autobuze școlare',
          `Cost ${M(cBus)}; echilibru între acces și costuri`,
          () => {
            const ff = ensure(s);
            G.pay(s, cBus, 'inf', 'Microbuze și comasare școlară');
            ff.sch = r3(clamp(ff.sch + 0.15, 0, 2));
            ff.schG = r3(clamp(ff.schG + 0.01, 0, 0.05));
            G.mood(s, { fer: -0.8, cla: 1.4, ant: 0.8 });
            return `Ai finanțat transportul școlar cu ${M(cBus)}. Elevii ajung la centre mai mari, cu reacții moderate.`;
          }
        ]
      ]
    };
  }
};

// Pasul lunar (ieftin: se ocupă doar de țara jucătorului)
export const step = (s: GameState) => {
  if (!alive(s, s.me)) return;
  const f = ensure(s);
  const c = G.me(s);

  // Evoluția treptată a pârghiilor spre țintă (12..48 luni)
  let changed = 0;
  for (const k of LK) {
    const tgt = f.lv[k];
    const cur = f.x[k];
    if (Math.abs(tgt - cur) > 0.0005) {
      const sp = 1 / LEV[k].mo;
      f.x[k] = r3(cur + clamp(tgt - cur, -sp, sp));
      changed = 1;
    } else {
      f.x[k] = tgt;
    }
  }

  // Efectul reformei vârstei la căsătorie pe 10 ani
  if (f.marM !== null && f.marT < 1) {
    f.marT = r3(clamp((s.m - f.marM) / 120, 0, 1));
  }

  // Adaptare demografică lentă (spre 1 în ~10 ani)
  const diffSum = sum(LK, k => Math.abs(f.x[k] - f.lv0[k]));
  if (diffSum > 0.1 || changed) {
    f.hab = r3(clamp(f.hab + 0.003, 0.5, 1));
  }

  // Dinamica locurilor în creșe: privat când părinții plătesc, scădere fără personal
  const qNow = compute(s);
  if (f.x.fin < 1.5 && qNow.dem > qNow.cov) {
    const priv = (1.5 - f.x.fin) * 0.03 * clamp((qNow.dem - qNow.cov) / 25, 0.2, 1.5) * (0.6 + devOf(s.me) / 140);
    f.pl = r3(clamp(f.pl + priv, 0, 100));
  }
  const staff = ((c.ix?.edu ?? 55) + (c.ix?.soc ?? 55)) / 2;
  let shrink = staff < 50 ? (50 - staff) * 0.0025 : 0;
  if (f.x.fin > 2.2 && (c.sp?.soc || 0) < (c.sp0?.soc || 1) * 0.9) shrink += 0.04;
  if (shrink > 0) f.pl = r3(clamp(f.pl - shrink, 0, 100));

  // Locurile închiriate scad foarte încet dacă nu sunt reînnoite
  if (f.rpl > 0) f.rpl = r3(Math.max(0, f.rpl - 0.04));

  // Atenuarea efectelor temporare
  if (f.dsk > 0) f.dsk = r3(Math.max(0, f.dsk * 0.96 - 0.005));
  if (f.cmpM && s.m >= f.cmpM) { f.cmp = 0; f.cmpM = 0; }
  if (f.sch > 0) f.sch = r3(Math.max(0, f.sch * 0.97));
  if (f.schG > 0) f.schG = r3(Math.max(0, f.schG * 0.99));

  // Istoric anual [fw, cov, a1], maxim 40 intrări
  const yr = Math.floor(s.m / 12);
  if (yr > f.ly) {
    f.ly = yr;
    const rr = res(s);
    f.h.push([r1(rr.fw), r1(rr.cov), r1(rr.a1)]);
    if (f.h.length > 40) f.h.shift();
  }

  // Evenimente (cel mult unul la ~18 luni)
  tryPushEv(s, f);
};

// Date pentru ecran (PURE)
export const view = (s: GameState) => {
  const f = readF(s);
  const r = res(s);
  const next = {} as Record<FamK, FamNext>;
  for (const k of LK) {
    next[k] = {
      cd: Math.max(0, (f.cd[k] || 0) - s.m),
      pcUp: f.lv[k] < 3 ? setPc(s, k, f.lv[k], f.lv[k] + 1) : 0,
      pcDn: f.lv[k] > 0 ? setPc(s, k, f.lv[k], f.lv[k] - 1) : 0
    };
  }
  return {
    ...r,
    lv: { ...f.lv },
    lv0: { ...f.lv0 },
    x: { ...f.x },
    pl: r3(f.pl),
    rpl: r3(f.rpl),
    mar: mar(s),
    h: f.h.slice(),
    next
  };
};

// Cel mult 3 propoziții scurte și factuale despre situația prezentă (PURE)
export const hint = (s: GameState) => {
  if (!alive(s, s.me)) return [];
  const r = res(s);
  const m = mar(s);
  const L: string[] = [];
  if (r.q >= 1) {
    L.push(`${nf(r.q, 1)} mii de copii așteaptă loc la creșă (acoperire ${pc(r.cov, 1)} față de o cerere de ${pc(r.dem, 1)}).`);
  } else {
    L.push(`Creșele acoperă ${pc(r.cov, 1)} dintre copiii sub trei ani, la o cerere de ${pc(r.dem, 1)}.`);
  }
  L.push(`Lucrează ${pc(r.fw, 1)} dintre femei; diferența salarială estimată față de bărbați este de ${pc(r.gap, 1)}.`);
  if (!m.ok) {
    L.push(`Vârsta minimă legală la căsătorie este de ${nf(m.a)} ani, iar pachetul familial costă ${pc(r.cost, 2)} din PIB.`);
  } else {
    L.push(`Costul total al politicii familiale este de ${pc(r.cost, 2)} din PIB pe an; efectul pe nașteri este de ${r.tm >= 0 ? '+' : ''}${pc(r.tm * 100, 1)}.`);
  }
  return L.slice(0, 3);
};
