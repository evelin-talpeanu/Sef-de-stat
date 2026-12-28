// MODUL bnc.js: banca centrală, dobânda, inflația țintită, moneda și rezervele
import {D, IDS, clamp, sum, rnd, nf, M, pc, N, near, devOf, dateOf} from './base';
import * as G from './engine';
import * as U from './eu';
import BD from './bncd.json';
import type {GameState, Id, Month, Nums, Ev, BankReg, BankState} from './types';
type BankRow = [string, BankReg, string, number | null, number | null, number | null, number | null, number, string?];
type BankData = {c: Record<string, [string, number]>; d: Record<Id, BankRow>};

const fin = (x: any, f = 0): number => Number.isFinite(x) ? x : f;
const r3 = (x: number) => Math.round(fin(x) * 1000) / 1000;
const r2 = (x: number) => Math.round(fin(x) * 100) / 100;
const nz = (s: GameState) => rnd(s) + rnd(s) + rnd(s) - 1.5;
const OP = 'Asta decide guvernul.';
export const GOLD = 3625;                      // dolari uncia, sfârșit de decembrie 2026
const TON = 32150.7 / 1e9;                     // uncii într-o tonă, în miliarde de dolari la 1 $/uncie
const row = (id: Id): BankRow => (BD as unknown as BankData).d[id] || ['USD', 'uni', '', null, null, null, null, 0];
export const RG: Record<string, [string, string]> = {
  flo: ['Curs liber', 'Piața hotărăște cât valorează moneda'],
  man: ['Curs supravegheat', 'Banca intervine când moneda sare prea repede'],
  peg: ['Curs fix', 'Banca apără un curs anunțat, cu rezerve și dobândă'],
  uni: ['Monedă comună sau străină', 'Dobânda se hotărăște în altă parte']
};
export const cur = (id: Id) => { const c = row(id)[0]; return {c, n: (BD as unknown as BankData).c[c]?.[0] || 'moneda națională', x: (BD as unknown as BankData).c[c]?.[1] || 0}; };
export const capB = (id: Id) => { const r = row(id); return {cap: r[7] === -1 ? 8 : r[7] || 0, est: r[7] === -1, n: r[8] || ''}; };
const EUZ = IDS.filter(i => row(i)[0] === 'EUR');
const ancOf = (id: Id) => { const r = row(id); return r[2] || ({EUR: 'EUR', XOF: 'EUR', XAF: 'EUR', CHF: 'EUR'} as Record<string, string>)[r[0]] || 'USD'; };
const who = (id: Id) => ({EUR: 'Banca Centrală Europeană', USD: 'Rezerva Federală a Statelor Unite', XOF: 'banca centrală comună din Africa de Vest', XAF: 'banca centrală comună din Africa Centrală', XCD: 'banca centrală comună din Caraibele de Est', AUD: 'banca centrală a Australiei', CHF: 'banca națională a Elveției', ILS: 'banca centrală a Israelului'} as Record<string, string>)[row(id)[0]] || 'altă bancă centrală';

const INDP: Record<string, number> = {TUR: 38, RUS: 42, CHN: 25, IND: 62, HUN: 66, ARG: 42, VEN: 10, IRN: 15, PRK: 4, BLR: 18, EGY: 42, PAK: 48, UKR: 66, USA: 78, GBR: 84, JPN: 74, CHE: 92, CAN: 86, AUS: 84, NZL: 84, NOR: 84, SWE: 90, CHL: 84, BRA: 74, MEX: 74, COL: 74, PER: 76, KOR: 72, ISR: 74, ZAF: 76, ROU: 82, POL: 78, CZE: 90, SRB: 60, MDA: 66, GEO: 58, SAU: 30, ARE: 30, QAT: 28};
const ind0 = (id: Id, eu: boolean) => INDP[id] ?? Math.round(clamp((D[id].gov === 'dem' ? 48 : 24) + devOf(id) * .3 + (eu ? 12 : 0), 8, 88));
const inEU = (s: GameState) => !!U.inEU(s);

const getC = (s: GameState): BankState | null => s?.c16 && Number.isFinite(s.c16.r) ? s.c16 : null;
const own = (x: BankState) => x.reg !== 'uni';

export const ensure = (s: GameState): BankState => {
  if (getC(s)) return s.c16!;
  const id = s.me, w = row(id), c = G.me(s), gd = Math.max(.01, c.gdp), i0 = fin(c.inf, 3);
  const est = w[3] == null, r0 = est ? r2(Math.round(clamp(2 + i0 * .7, .5, 45) * 4) / 4) : w[3]!;
  // rezervele raportate mult prea mic (sub 0,5% din PIB, în afara zonei euro) sunt înlocuite cu o estimare
  const fxE = w[5] == null || w[1] !== 'uni' && w[5] < gd * .005 && id !== 'USA', tot = fxE ? gd * .09 : w[5]!, au = w[6];
  const aux = (au || 0) * TON * GOLD;
  s.c16 = {
    v: 1, reg: w[1], reg0: w[1], anc: ancOf(id), r: r0, r0, est: est ? 1 : 0,
    inf0: i0, gr0: fin(c.gr, 2), st0: c.st, y0: fin(c.y, 4), wg0: fin(s.wg), oil0: s.oil,
    tg: w[4], tg0: w[4], ind: ind0(id, inEU(s)), ind0: ind0(id, inEU(s)),
    z: 0, q: 0, ql: 0, pr: 0, iv: 0, ord: 0, ppp: 1, dA: 0,
    fx: r3(Math.max(tot - aux, tot * .12)), fxE: fxE ? 1 : 0, au: au == null ? 0 : au, auE: au == null ? 1 : 0, gp: GOLD,
    h: [], hi: [], cd: {}, gv: s.m + 14 + Math.floor((id.charCodeAt(0) * 7 + id.charCodeAt(1)) % 34)
  } as Omit<BankState, 'fx0'> as BankState;
  s.c16.fx0 = s.c16.fx;
  s.c16.h.push([s.m, r0, 100]);
  return s.c16;
};

const nt = (x: BankState) => (x.tg0 ?? 3.5) + 1.5;
// ce dobândă ar cere prețurile, după felul în care banca a lucrat până acum
export const rule = (s: GameState, tg?: number | null) => {
  const x = getC(s) || ensure(s), c = G.me(s), t0 = x.tg0 ?? 3.5, i = fin(c.inf, x.inf0);
  const gap = x.inf0 - t0, k = i < x.inf0 ? (gap > 1.5 ? clamp((x.r0 - nt(x)) / gap, .4, 1.4) : 1) : 1.25;
  return clamp(x.r0 + k * (i - x.inf0) + .25 * (fin(c.gr) - x.gr0) + ((tg ?? x.tg ?? t0) - t0) * -1.2, x.r0 < .5 ? -.75 : .1, 150);
};
const press = (s: GameState, x: BankState) => { // cât ar vrea piața să slăbească moneda, în procente
  const c = G.me(s);
  return clamp(-1.8 * x.z + (x.st0 - c.st) * .14 + (fin(c.y, x.y0) - x.y0) * .5 + fin(s.tz?.pi) * 1.6 + (x.ind0 - x.ind) * .07 + (s.tz?.df ? 14 : 0) + x.iv + (G.DI?.qx(s) || 0) + (x.reg === 'peg' ? clamp((c.inf - x.inf0) * .5, -8, 30) : 0), -35, 90);
};
export const rate = (s: GameState) => { const x = getC(s) || ensure(s), q = cur(s.me); return q.x ? q.x * x.ppp * (1 + x.q / 100) : 0; };
export const idx = (s: GameState) => { const x = getC(s); return x ? 100 / (x.ppp * (1 + x.q / 100)) : 100; };
export const goldV = (x: BankState) => x.au * TON * x.gp;
export const resV = (s: GameState) => { const x = getC(s) || ensure(s); return x.fx + goldV(x); };

const log = (x: BankState, m: Month, t: string) => { x.hi.unshift({m, t}); if (x.hi.length > 12) x.hi.length = 12; };

export const eff = (s: GameState) => {
  const x = getC(s);
  if (!x) return {g: 0, st: 0, inf: 0, exp: 0, rev: 0, m: {}};
  const dq = x.q - x.ql;
  return {
    g: r3(clamp(-.13 * x.z + .012 * clamp(x.q, -20, 20) - Math.max(0, x.q - 20) * .025, -1.8, 1.1)),
    st: r3(clamp(-Math.max(0, dq - 4) * .12, -6, 0)),
    inf: r3(clamp(-.3 * x.z + dq * .13 + (x.ind0 - x.ind) * .02, -4, 14)),
    exp: 0, rev: 0,
    m: {cla: r3(clamp(-.05 * x.z, -.4, .3)), pen: r3(clamp(.04 * x.z - Math.max(0, dq - 5) * .02, -.5, .25)), ant: r3(clamp(-.05 * x.z, -.4, .3))}
  };
};
export const aiEff = () => ({g: 0, st: 0});
// cât schimbă banca centrală dobânda la care se împrumută statul
export const y = (s: GameState) => { const x = getC(s); return x ? r3(clamp(.2 * x.z + Math.max(0, x.q - 15) * .03 + (x.ind0 - x.ind) * .012, -1.5, 5)) : 0; };

// ---------- luna ----------
export const step = (s: GameState) => {
  const x = ensure(s), c = G.me(s), L = row(s.me)[0];
  if (c.dead) return;
  // dobânzile marilor bănci centrale urmează economia lumii și petrolul
  const eurW = L === 'EUR' ? c.gdp / Math.max(1, sum(EUZ, i => s.C[i]?.dead ? 0 : s.C[i].gdp)) : 0;
  const dT = clamp((fin(s.wg) - x.wg0) * .7 + (s.oil - x.oil0) * .015 + eurW * (c.inf - x.inf0), -3, 5);
  x.dA = r3(x.dA + (dT - x.dA) * .08);
  const r = x.r;
  if (!own(x)) x.r = Math.max(-.5, x.r0 + Math.round(x.dA * 4) / 4);
  else if (s.m % 2 === 0 && fin(x.hold) <= s.m) {
    const t = x.reg === 'peg' ? .5 * rule(s) + .5 * (x.r0 + x.dA) + Math.max(0, x.pr - 3) * .25 + x.ord : rule(s) + x.ord;
    const d = Math.round((t - x.r) * .45 * 4) / 4, mx = x.r > 15 ? 4 : x.r > 9 ? 2 : 1;
    x.r = Math.max(-.75, r2(x.r + clamp(d, -mx, mx)));
  }
  x.ord = r3(x.ord * .96);
  if (Math.abs(x.ord) < .05) x.ord = 0;
  if (Math.abs(x.r - r) >= (x.r > 12 ? 1 : .5) && s.m - fin(x.nw, -9) > 5) {
    x.nw = s.m;
    G.news(s, `Dobânda ${x.r > r ? 'urcă' : 'coboară'} la ${pc(x.r, 2)}`, own(x) ? (x.r > r ? 'Ratele la bănci se scumpesc.' : 'Ratele la bănci se ieftinesc.') : `Hotărâre luată de ${who(s.me)}.`, {me: 1});
  }
  // cât de strânsă e politica față de ce cer prețurile
  const dz = own(x) ? (x.r - rule(s, x.tg0)) * (x.reg === 'peg' ? .5 : 1) : x.dA * .6;
  x.z = r3(x.z + (clamp(dz, -9, 9) - x.z) * .12);
  // cursul
  const q0 = x.q;
  x.iv = r3(x.iv * .9);
  x.pr = r3(press(s, x));
  if (x.reg === 'flo' || x.reg === 'man') {
    const f = x.reg === 'flo';
    x.q = r3(clamp(x.q + (x.pr - x.q) * (f ? .13 : .09) + nz(s) * (f ? 1.5 : .7), -40, 160));
    G.CA.curs(s, f ? .13 : .09);
    x.ppp *= 1 + clamp(c.inf - 2.5, -3, 150) / 1200;
    if (!f && x.pr - x.q > 4) x.fx = r3(Math.max(0, x.fx - c.gdp * .0004 * (x.pr - x.q - 4)));
  } else if (x.reg === 'peg') {
    x.q = r3(x.q * .97);
    G.CA.curs(s, 0);
    if (Math.abs(x.pr) > 4) x.fx = r3(Math.max(0, x.fx - c.gdp * .0009 * (x.pr - Math.sign(x.pr) * 4) * (x.pr > 0 ? 1 : .5)));
  }
  G.CA.mark(s, 'Banca centrală', 'Banca centrală', 'Cursul');
  x.ql = r3(x.ql + (x.q - x.ql) * .07);
  x.fx = r3(x.fx * (1 + clamp(fin(c.gr) + 1.5, -8, 10) / 1200));
  // valuta de la cei plecați, față de pornire: o parte ajunge în rezerve
  if (s.di21) x.fx = r3(Math.max(0, x.fx + (G.DI.fxM(s) || 0)));
  const war = s.wars.filter(w => !w.tru).length;
  x.gp = r3(clamp(x.gp * (1 + (.12 + nz(s) * 2.6 - (fin(s.wg) - x.wg0) * .25 + Math.max(0, war - 3) * .15) / 100), 900, 20000));
  x.h.push([s.m, x.r, r2(idx(s))]);
  if (x.h.length > 72) x.h.shift();
  if (s.op || s.over) return;
  const low = resV(s) < x.fx0 * .4;
  if (own(x) && (x.cd.crs || 0) <= s.m && (x.reg === 'peg' ? x.pr > 7 && low : x.q - x.ql > 11) && !s.q.some(q => q.k === 'cbcrs')) { x.cd.crs = s.m + 14; s.q.push({k: 'cbcrs'}); }
  else if (x.reg === 'peg' && x.fx < x.fx0 * .06) brk(s, x);
  if (own(x) && s.m >= x.gv) { x.gv = s.m + 60; s.q.push({k: 'cbguv'}); }
};
const brk = (s: GameState, x: BankState) => {
  x.reg = 'man';
  x.q = r3(x.q + clamp(x.pr + 6, 8, 60));
  log(x, s.m, 'Cursul fix a căzut');
  G.news(s, 'Cursul fix a căzut', `Moneda pierde într-o zi ${pc(100 - 100 / (1 + x.q / 100), 0)} din valoare.`, {me: 1, big: 1});
  G.mood(s, {all: -4, pen: -3});
};

// ---------- ce poți face ----------
const base = (s: GameState) => s.op ? OP : !own(getC(s) || ensure(s)) ? `Dobânda e hotărâtă de ${who(s.me)}.` : '';
const wait = (x: BankState, k: string, m: Month) => (x.cd[k] || 0) > m ? `Din nou din ${dateOf(x.cd[k])}.` : '';
export const boss = (s: GameState) => (getC(s) || ensure(s)).ind < 35;
export const askP = (s: GameState, d: number) => {
  const x = getC(s) || ensure(s);
  if (x.ind < 35) return 1;
  return clamp(.62 - (x.ind - 35) * .0105 + clamp((rule(s) - x.r) * Math.sign(d) * .12, -.3, .4), .03, .95);
};
export const askWhy = (s: GameState, d: number) => {
  const x = getC(s) || ensure(s);
  return base(s) || wait(x, 'ask', s.m) || (x.r + d < -.75 ? 'Dobânda nu poate coborî mai mult.' : '') || (s.pc < (boss(s) ? 1 : 4) ? `Ai nevoie de ${boss(s) ? 1 : 4} capital politic.` : '');
};
export const ask = (s: GameState, d: number) => {
  const w = askWhy(s, d);
  if (w) return w;
  const x = ensure(s), b = boss(s), p = askP(s, d);
  s.pc = clamp(s.pc - (b ? 1 : 4));
  x.cd.ask = s.m + (b ? 1 : 3);
  if (!b && rnd(s) > p) {
    if (d < 0) x.iv = r3(x.iv + 1);
    log(x, s.m, 'Banca a refuzat să schimbe dobânda');
    return 'Banca centrală refuză și spune asta public.';
  }
  x.r = r2(x.r + d);
  if (b) x.hold = s.m + 13; else x.ord = r3(clamp(x.ord + d, -8, 8));
  G.mood(s, d < 0 ? {cla: 1.5, ant: 1.2, pen: -.8} : {cla: -1.5, ant: -1.2, pen: .6});
  const t = `Dobânda ${d > 0 ? 'urcă' : 'coboară'} la ${pc(x.r, 2)}`;
  log(x, s.m, t);
  if (Math.abs(d) >= 1) G.news(s, t, b ? 'Hotărârea vine de la guvern.' : 'Banca centrală a ascultat cererea guvernului.', {me: 1});
  return t + '. Efectul se vede în 6 până la 12 luni.';
};
export const tgWhy = (s: GameState, v: number) => {
  const x = getC(s) || ensure(s);
  return base(s) || (v < 1 || v > 15 ? 'Ținta stă între 1% și 15%.' : '') || wait(x, 'tg', s.m) || (s.pc < 6 ? 'Ai nevoie de 6 capital politic.' : '');
};
export const setTg = (s: GameState, v: number) => {
  const w = tgWhy(s, v);
  if (w) return w;
  const x = ensure(s), o = x.tg;
  s.pc = clamp(s.pc - 6);
  x.tg = v;
  if (x.tg0 == null) x.tg0 = v; else if (o != null && v > o) x.iv = r3(x.iv + 1.5);
  x.cd.tg = s.m + 12;
  const t = `Ținta de inflație: ${pc(v)}`;
  log(x, s.m, t);
  G.news(s, t, o == null ? 'E prima țintă anunțată public.' : v > o ? 'Banca are voie să țină dobânzi mai mici.' : 'Banca va ține dobânzi mai mari.', {me: 1});
  return t + '.';
};
export const lawWhy = (s: GameState, d: number) => {
  const x = getC(s) || ensure(s);
  return base(s) || (d < 0 && inEU(s) && x.ind - 15 < 60 ? 'Tratatele Uniunii Europene cer o bancă centrală independentă.' : '') || (d > 0 && x.ind >= 92 ? 'E deja la maximum.' : d < 0 && x.ind <= 8 ? 'E deja la ordinele guvernului.' : '') || wait(x, 'law', s.m) || (s.pc < 12 ? 'Ai nevoie de 12 capital politic.' : '');
};
export const law = (s: GameState, d: number) => {
  const w = lawWhy(s, d);
  if (w) return w;
  const x = ensure(s);
  s.pc = clamp(s.pc - 12);
  x.ind = clamp(x.ind + d, 5, 95);
  x.cd.law = s.m + 12;
  if (d < 0) { x.iv = r3(x.iv + 4); G.mood(s, {ant: -3, tin: -1.5, nat: 1.5}); } else { x.iv = r3(x.iv - 2); x.ord = 0; G.mood(s, {ant: 2, nat: -1}); }
  const t = d < 0 ? 'Banca centrală pierde din independență' : 'Banca centrală devine mai independentă';
  log(x, s.m, t);
  G.news(s, t, d < 0 ? 'Investitorii vând moneda.' : 'Guvernul nu mai poate cere direct dobânda dorită.', {me: 1, big: 1});
  return `${t}: ${Math.round(x.ind)} din 100.`;
};
const lot = (s: GameState) => { const x = getC(s) || ensure(s); return r3(Math.max(.001, Math.min(x.fx0 * .08, G.gd(s) * .02))); };
const costR = (s: GameState) => (getC(s) || ensure(s)).ind >= 60 ? 4 : 1;
export const fxE = (s: GameState, d: number) => { const a = lot(s); return {a, q: r2(a / G.gd(s) * 100 * 1.5 * d), pc: costR(s)}; };
export const fxWhy = (s: GameState, d: number) => {
  const x = getC(s) || ensure(s);
  return base(s) || (x.done === s.m ? 'O singură intervenție pe lună.' : '') || (d < 0 && x.fx < lot(s) ? 'Nu mai sunt destule rezerve.' : '') || (s.pc < costR(s) ? `Ai nevoie de ${costR(s)} capital politic.` : '');
};
export const fxT = (s: GameState, d: number) => { // d=1 cumperi valută, d=-1 vinzi valută
  const w = fxWhy(s, d);
  if (w) return w;
  const x = ensure(s), e = fxE(s, d);
  s.pc = clamp(s.pc - e.pc);
  x.done = s.m; x.fx = r3(x.fx + e.a * d); x.iv = r3(x.iv + e.q * 2);
  if (own(x) && x.reg !== 'peg') x.q = r3(x.q + e.q);
  log(x, s.m, `${d > 0 ? 'Valută cumpărată' : 'Valută vândută'}: ${M(e.a)}`);
  return d > 0 ? `Rezervele cresc cu ${M(e.a)}. Moneda slăbește puțin.` : `Ai cheltuit ${M(e.a)} din rezerve. Moneda se întărește.`;
};
export const auE = (s: GameState) => { const x = getC(s) || ensure(s), a = lot(s); return {a, t: a / (TON * x.gp)}; };
export const auWhy = (s: GameState, d: number) => {
  const x = getC(s) || ensure(s);
  return base(s) || (x.doneA === s.m ? 'O singură dată pe lună.' : '') || (d > 0 ? x.fx < lot(s) * 1.5 ? 'Nu ai destulă valută.' : '' : x.au < auE(s).t ? 'Nu ai destul aur.' : '') || (s.pc < costR(s) ? `Ai nevoie de ${costR(s)} capital politic.` : '');
};
export const auT = (s: GameState, d: number) => {
  const w = auWhy(s, d);
  if (w) return w;
  const x = ensure(s), e = auE(s);
  s.pc = clamp(s.pc - costR(s));
  x.doneA = s.m; x.au = r2(Math.max(0, x.au + e.t * d)); x.fx = r3(x.fx - e.a * d);
  if (d > 0) G.mood(s, {nat: .6});
  const t = `${d > 0 ? 'Aur cumpărat' : 'Aur vândut'}: ${nf(e.t, 1)} tone`;
  log(x, s.m, t);
  return t + `, pentru ${M(e.a)}.`;
};
export const raidX = (s: GameState) => r3((getC(s) || ensure(s)).fx * .1);
export const raidWhy = (s: GameState) => {
  const x = getC(s) || ensure(s);
  return base(s) || (inEU(s) ? 'Tratatele Uniunii Europene interzic finanțarea guvernului de către banca centrală.' : '') || (x.ind >= 50 ? 'Banca e prea independentă ca să accepte.' : '') || wait(x, 'raid', s.m) || (x.fx < x.fx0 * .1 ? 'Rezervele sunt aproape goale.' : '');
};
export const raid = (s: GameState) => {
  const w = raidWhy(s);
  if (w) return w;
  const x = ensure(s), a = raidX(s);
  x.fx = r3(x.fx - a); s.fund += a; x.iv = r3(x.iv + 6); x.ind = clamp(x.ind - 6, 5, 95); x.cd.raid = s.m + 12;
  log(x, s.m, 'Guvernul ia din rezerve: ' + M(a));
  G.news(s, 'Guvernul ia bani din rezerve', `${M(a)} trec în fondul guvernului. Moneda slăbește.`, {me: 1, big: 1});
  return `Fondul a primit ${M(a)}.`;
};
export const pegTo = (s: GameState) => row(s.me)[2] || (D[s.me].r === 'eur' ? 'EUR' : 'USD');
export const regWhy = (s: GameState, k: string) => {
  const x = getC(s) || ensure(s);
  return base(s) || (k === x.reg ? 'Asta ai acum.' : '') || wait(x, 'reg', s.m) || (k === 'peg' && resV(s) < G.gd(s) * .08 ? 'Pentru un curs fix ai nevoie de rezerve de cel puțin 8% din PIB.' : '') || (s.pc < 10 ? 'Ai nevoie de 10 capital politic.' : '');
};
export const setReg = (s: GameState, k: string) => {
  const w = RG[k] && k !== 'uni' ? regWhy(s, k) : 'Regim necunoscut.';
  if (w) return w;
  const x = ensure(s), was = x.reg;
  s.pc = clamp(s.pc - 10);
  x.cd.reg = s.m + 18;
  if (was === 'peg') x.q = r3(x.q + clamp(x.pr * .7, -12, 40));
  x.reg = k as BankReg;
  const t = 'Moneda: ' + RG[k][0].toLowerCase();
  log(x, s.m, t);
  G.news(s, t, RG[k][1] + '.', {me: 1, big: 1});
  return RG[k][0] + '. ' + RG[k][1] + '.';
};
// folosit la tiparnița din trezorerie
export const prWhy = (s: GameState) => {
  const x = getC(s);
  if (!x || !own(x)) return '';
  if (inEU(s)) return 'Tratatele Uniunii Europene interzic băncii centrale să finanțeze guvernul.';
  return x.ind >= 65 ? `Banca centrală e independentă (${Math.round(x.ind)} din 100) și refuză. Legea se poate schimba la Banca centrală.` : '';
};

export const EVS: Record<string, Ev> = {
  cbcrs: s => {
    const x = getC(s);
    if (!x || !own(x)) return null;
    const a = r3(x.fx * .3), peg = x.reg === 'peg';
    return {
      t: peg ? 'Atac asupra cursului fix' : 'Moneda se prăbușește', b: peg ? `Toată lumea vrea să schimbe bani. Au rămas ≈ ${M(resV(s))} în rezerve.` : `A pierdut ≈ ${pc(100 - 100 / (1 + (x.q - x.ql) / 100), 0)} din valoare în câteva luni. Prețurile din import urcă.`,
      r: 'eco', a: {teh: 0, dur: 1, dip: 1, pop: 2}, o: [
        ['Dobânda urcă brusc', '+4 puncte, creditele se scumpesc', () => { x.r = r2(x.r + 4); x.ord = clamp(x.ord + 4, -8, 10); x.iv = r3(x.iv - 6); if (!peg) x.q = r3(x.q - 5); G.mood(s, {cla: -3, ant: -4}); return `Dobânda ajunge la ${pc(x.r, 2)}.`; }],
        ['Arunci rezervele în luptă', M(a), () => { x.fx = r3(x.fx - a); x.iv = r3(x.iv - 9); if (!peg) x.q = r3(x.q - 7); return `Ai cheltuit ${M(a)} din rezerve.`; }],
        peg ? ['Renunți la cursul fix', 'Moneda cade dintr-odată', () => { brk(s, x); return 'Cursul fix nu mai există.'; }] : ['Lași piața să hotărască', 'Exporturile câștigă, prețurile urcă', () => { G.mood(s, {pen: -2.5, cla: -1.5}); return 'Guvernul nu intervine.'; }]
      ]
    };
  },
  cbguv: s => {
    const x = getC(s);
    if (!x || !own(x)) return null;
    return {
      t: 'Se caută un guvernator', b: 'Mandatul de la banca centrală se termină luna asta.', r: 'eco', a: {teh: 0, dip: 2, loi: 1, pop: 1}, o: [
        ['Un economist cunoscut', 'Independența băncii +5, capital politic −4', () => { s.pc = clamp(s.pc - 4); x.ind = clamp(x.ind + 5, 5, 95); x.iv = r3(x.iv - 1.5); return 'Piețele primesc bine numirea.'; }],
        ['Cineva apropiat de tine', 'Independența băncii −10, te ascultă mai ușor', () => { x.ind = clamp(x.ind - 10, 5, 95); x.iv = r3(x.iv + 2.5); G.mood(s, {ant: -1.5, tin: -1}); return 'Investitorii notează numirea și vând puțin.'; }],
        ['Prelungești mandatul actual', 'Nu se schimbă nimic', () => 'Banca merge înainte la fel.']
      ]
    };
  }
};

export const view = (s: GameState) => {
  const x = getC(s) || ensure(s), q = cur(s.me), c = G.me(s);
  return {...x, own: own(x), cu: q, who: who(s.me), rt: rate(s), ix: idx(s), rule: own(x) ? rule(s) : null, rv: resV(s), gv$: goldV(x), rvp: resV(s) / G.gd(s) * 100, real: x.r - c.inf, chg: x.h.length > 12 ? (x.h.at(-1)![2] / x.h.at(-13)![2] - 1) * 100 : (x.h.at(-1)![2] / x.h[0][2] - 1) * 100, pto: (BD as unknown as BankData).c[x.reg === 'peg' ? x.anc : pegTo(s)]?.[0]};
};
export const hint = (s: GameState) => {
  const x = getC(s);
  if (!x || !own(x)) return null;
  if (x.reg === 'peg' && x.pr > 6 && resV(s) < x.fx0 * .6) return ['Cursul fix e sub presiune', `Rezerve ≈ ${M(resV(s))}`];
  if (x.q - x.ql > 7) return ['Moneda slăbește repede', `≈ ${pc(100 - 100 / (1 + (x.q - x.ql) / 100), 0)} pierdut în ultimele luni`];
  return null;
};
