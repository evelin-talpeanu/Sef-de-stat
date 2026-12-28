// MODUL burs.js: bursa, companii listate, pachete ale statului, crahuri
import {clamp, sum, rnd, nf, M, pc, dateOf} from './base';
import * as G from './engine';
import * as CB from './bnc';
import * as FI from './firme';
import * as SF from './compst';
import type {GameState, Month, Ev, BursState} from './types';

const fin = (x:any, f = 0):number => Number.isFinite(x) ? x : f;
const r3 = (x:number) => Math.round(fin(x) * 1000) / 1000;
const nz = (s:GameState) => rnd(s) + rnd(s) + rnd(s) - 1.5;
const OP = 'Asta decide guvernul.';
const getB = (s:GameState):BursState|null => s?.b17 && Number.isFinite(s.b17.dv) ? s.b17 : null;

export const ensure = (s:GameState):BursState => {
  if (getB(s)) return s.b17!;
  const b = CB.capB(s.me), c = G.me(s);
  s.b17 = {v: 1, has: b.cap > 0 ? 1 : 0, nm: b.n, cap0: b.cap, est: b.est ? 1 : 0, cx: 0, dv: 0, tr: 1, mo: 0, wg: fin(s.wg), wg0: fin(s.wg), gr0: fin(c.gr), st0: c.st, h: [100], pf: {}, ix: 0, cd: {}, hi: [], cr: null, op: 0, nl: 0};
  return s.b17;
};
export const mk = (s:GameState) => { const b = getB(s); return b && b.has ? 1 + b.dv / 100 : 1; };
export const index = (s:GameState) => { const b = getB(s); return b ? 100 * b.tr * (1 + b.dv / 100) : 100; };
export const capV = (s:GameState) => { const b = getB(s) || ensure(s); return b.has ? (b.cap0 * (1 + b.dv / 100) + b.cx) / 100 * G.gd(s) : 0; };
const log = (b:BursState, m:Month, t:string) => { b.hi.unshift({m, t}); if (b.hi.length > 12) b.hi.length = 12; };
const wOf = (b:BursState) => clamp((b.cap0 + b.cx) / 100, .02, 1);

// pachete în firme private: {id: {q: %, p: cât ai plătit, n, v}}
const firms = (s:GameState):any[] => FI.list(s);
export const stakes = (s:GameState) => {
  const b = getB(s) || ensure(s), L = firms(s);
  return Object.entries(b.pf).map(([id, e]) => { const f = L.find(x => String(x.id) === id); return f ? {id, n: f.n, q: e.q, p: e.p, x: f.v * e.q / 100 * mk(s)} : null; }).filter(Boolean) as {id:string;n:string;q:number;p:number;x:number}[];
};
export const ixV = (s:GameState) => { const b = getB(s) || ensure(s); return b.ix * mk(s) * G.gd(s); };
export const pfV = (s:GameState) => sum(stakes(s), x => x.x) + ixV(s);

export const eff = (s:GameState) => {
  const b = getB(s);
  if (!b || !b.has) return {g: 0, st: 0, inf: 0, exp: 0, rev: 0, corr: 0, m: {}};
  const w = wOf(b), cr = b.cr ? clamp(1 - (s.m - b.cr.m) / 14, 0, 1) * b.cr.x / 30 : 0;
  return {
    g: r3(clamp(.008 * b.dv * w - .7 * cr * w, -1.4, .5)), st: r3(-2 * cr * w), inf: 0, exp: 0,
    rev: r3(clamp(pfV(s) / G.gd(s) * 100 * .03, 0, .5)), corr: r3(-Math.min(1.6, b.nl * .4)),
    m: {ant: r3(clamp(b.dv * .012, -.5, .35) * w), cla: r3(-.5 * cr * w)}
  };
};
export const aiEff = () => ({g: 0, st: 0});

const crash = (s:GameState, b:BursState, x:number, w:number) => {
  b.dv = r3((1 + b.dv / 100) * (1 - x / 100) * 100 - 100);
  b.cr = {m: s.m, x}; b.mo = 0; b.cd.cr = s.m + 18;
  log(b, s.m, `Cădere de ${pc(x, 0)}`);
  G.news(s, `Bursa pierde ${pc(x, 0)}`, w ? 'Căderea a început pe piețele mari ale lumii.' : 'Acțiunile urcaseră mult peste mersul economiei.', {me: 1, big: 1});
  G.mood(s, {ant: -3 * wOf(b), cla: -2 * wOf(b)});
  if (!s.op && !s.q.some(q => q.k === 'bucrs') && b.cap0 >= 8) s.q.push({k: 'bucrs'});
};

export const step = (s:GameState) => {
  const b = ensure(s), c = G.me(s);
  if (c.dead) return;
  if (!b.has) {
    if (b.op && s.m >= b.op) { b.has = 1; b.op = 0; b.cap0 = 2.5; b.nm = b.nm || 'Bursa națională'; log(b, s.m, 'Prima zi de tranzacții'); G.news(s, 'Bursa își deschide porțile', 'Primele companii se pot lista.', {me: 1, big: 1}); }
    return;
  }
  const z = fin(s.c16?.z), wg = fin(s.wg), fall = b.wg - wg;
  b.wg = wg;
  const t = clamp(-2.2 * z + 2.2 * (fin(c.gr) - b.gr0) + 5 * (wg - b.wg0) - (b.st0 - c.st) * .25, -60, 60);
  b.mo = r3(b.mo * .72 + nz(s) * 2.3 + (b.dv > 15 ? .3 : 0));
  b.dv = r3(clamp(b.dv + (t - b.dv) * .06 + b.mo, -80, 180));
  b.tr *= 1 + (fin(c.gr) + clamp(fin(c.inf), 0, 80)) / 1200;
  if ((b.cd.cr || 0) <= s.m) {
    if (fall > 1.2 && rnd(s) < .75) crash(s, b, 18 + rnd(s) * 18, 1);
    else if (rnd(s) < .001 + Math.max(0, b.dv - t - 16) * .0035) crash(s, b, 20 + rnd(s) * 22, 0);
  }
  // firmele care se închid iau cu ele și pachetul statului
  const L = firms(s);
  for (const id in b.pf) if (!L.some(f => String(f.id) === id)) {
    G.news(s, `Statul pierde banii din ${b.pf[id].n}`, `Firma s-a închis. Pachetul costase ${M(b.pf[id].p)}.`, {me: 1});
    delete b.pf[id];
  }
  runPrio(s, b);
  runSells(s, b);
  b.h.push(r3(index(s)));
  if (b.h.length > 72) b.h.shift();
};

// ---------- listarea companiilor de stat ----------
export const LS = [10, 25, 49];
const listed = (f:any) => !!f.ls;
export const cand = (s:GameState) => SF.list(s).filter((f:any) => f.sh >= 99.5 && f.v > G.gd(s) * .0001).sort((a:any, b:any) => b.v - a.v);
export const ipoE = (s:GameState, id:number|string, p:number) => { const f = SF.get(s, id), c = G.me(s); return f ? r3(f.v * p / 100 * mk(s) * clamp(.9 + (c.st - 55) * .003 - (c.corr - 35) * .002, .6, 1.02)) : 0; };
export const ipoWhy = (s:GameState, id:number|string, p:number) => {
  const b = getB(s) || ensure(s);
  if (s.op) return OP;
  if (!b.has) return 'Țara nu are încă o bursă.';
  const f = SF.get(s, id);
  if (!f) return 'Compania nu există.';
  if (f.sh < 99.5) return 'Compania are deja acționari privați.';
  if (!LS.includes(p)) return 'Alege 10%, 25% sau 49%.';
  if ((b.cd.ipo || 0) > s.m) return `O listare la trei luni. Următoarea din ${dateOf(b.cd.ipo)}.`;
  if (s.pc < 5) return 'Ai nevoie de 5 capital politic.';
  return '';
};
export const ipo = (s:GameState, id:number|string, p:number) => {
  const w = ipoWhy(s, id, p);
  if (w) return w;
  const b = ensure(s), x = ipoE(s, id, p), f = SF.get(s, id)!;
  s.pc = clamp(s.pc - 5);
  b.cd.ipo = s.m + 3; b.nl++;
  b.cx = r3(b.cx + f.v / G.gd(s) * 100);
  SF.float(s, id, p, x);
  log(b, s.m, `Listare: ${f.n}, ${p}%`);
  G.news(s, `${f.n} intră la bursă`, `Statul vinde ${p}% și încasează ${M(x)}.`, {me: 1, big: 1});
  return `${f.n} e la bursă. Ai încasat ${M(x)}.`;
};

// prioritate: compania intră singură la bursă când se termină pauza de trei luni
export const prioWhy = (s:GameState, id:number|string, p:number) => {
  const b = getB(s) || ensure(s);
  if (s.op) return OP;
  if (!b.has) return 'Țara nu are încă o bursă.';
  const f = SF.get(s, id);
  if (!f) return 'Compania nu există.';
  if (f.sh < 99.5) return 'Compania are deja acționari privați.';
  if (!LS.includes(p)) return 'Alege 10%, 25% sau 49%.';
  if (b.nx && String(b.nx.id) === String(id) && b.nx.p === p) return 'E deja următoarea pe listă.';
  return '';
};
export const prio = (s:GameState, id:number|string, p:number) => {
  const w = prioWhy(s, id, p);
  if (w) return w;
  const b = ensure(s), f = SF.get(s, id)!;
  b.nx = {id, p};
  return `${f.n} intră prima la bursă, cu ${p}%, în ${dateOf(Math.max(s.m + 1, b.cd.ipo || 0))}, dacă ai atunci 5 capital politic.`;
};
export const unprio = (s:GameState) => { const b = ensure(s); if (!b.nx) return 'Nu e nicio companie în așteptare.'; b.nx = null; return 'Nicio companie nu mai are prioritate.'; };
const runPrio = (s:GameState, b:BursState) => {
  if (!b.nx || s.op || (b.cd.ipo || 0) > s.m) return;
  const {id, p} = b.nx, f = SF.get(s, id);
  if (!f || f.sh < 99.5) { b.nx = null; return; }
  if (s.pc < 5) { if (!b.cd.nxw || b.cd.nxw < s.m) { b.cd.nxw = s.m + 3; G.news(s, `${f.n} așteaptă listarea`, 'Lipsește capitalul politic pentru vot (5).', {me: 1}); } return; }
  b.nx = null; ipo(s, id, p);
};

// ---------- pachete în firme private ----------
export const market = (s:GameState) => { const b = getB(s) || ensure(s); return firms(s).filter(f => !f.fo).sort((x, y) => y.v - x.v).slice(0, 8).map(f => ({...f, own: b.pf[f.id]?.q || 0})); };
export const stE = (s:GameState, id:number|string, q = 10) => { const f = firms(s).find(x => String(x.id) === String(id)); return f ? r3(Math.max(1e-6, f.v * q / 100 * mk(s))) : 0; };
export const buyWhy = (s:GameState, id:number|string) => {
  const b = getB(s) || ensure(s);
  if (s.op) return OP;
  if (!b.has) return 'Țara nu are încă o bursă.';
  const x = stE(s, id);
  if (!x) return 'Firma nu mai există.';
  if ((b.pf[id]?.q || 0) >= 40) return 'Statul are deja 40%, cât se poate prin bursă.';
  if (s.fund < x * 1.02) return `Costă ${M(x * 1.02)}. Fondul are ${M(s.fund)}.`;
  return '';
};
export const buy = (s:GameState, id:number|string) => {
  const w = buyWhy(s, id);
  if (w) return w;
  const b = ensure(s), x = stE(s, id) * 1.02, f = firms(s).find(q => String(q.id) === String(id)), e = b.pf[id] ??= {q: 0, p: 0, n: f.n};
  e.q += 10; e.p = r3(e.p + x);
  G.pay(s, x, 'adm', 'Acțiuni: ' + f.n);
  G.mood(s, {ant: -.5, nat: .3});
  log(b, s.m, `Cumpărat 10% din ${f.n}`);
  return `Statul are acum ${e.q}% din ${f.n}.`;
};
export const sellWhy = (s:GameState, id:number|string) => { const b = getB(s) || ensure(s); return s.op ? OP : !b.pf[id] ? 'Statul nu are acțiuni aici.' : b.ps?.[id] != null ? `Vânzarea e deja programată pentru ${dateOf(b.ps[id])}.` : ''; };
export const sellE = (s:GameState, id:number|string) => { const e = (getB(s) || ensure(s)).pf[id]; return e ? r3(stE(s, id, e.q) * .98) : 0; };
export const sell = (s:GameState, id:number|string) => {
  const w = sellWhy(s, id);
  if (w) return w;
  const b = ensure(s), e = b.pf[id];
  (b.ps ??= {})[id] = s.m + 1;
  return `Vânzarea pentru ${e.n} se face în ${dateOf(s.m + 1)}, la prețul de atunci. Acum ar fi ≈ ${M(sellE(s, id))}.`;
};
export const unsell = (s:GameState, id:number|string) => { const b = ensure(s); if (b.ps?.[id] == null) return 'Nu e nicio vânzare programată aici.'; delete b.ps[id]; return `Ai anulat vânzarea pentru ${b.pf[id]?.n || 'pachet'}.`; };
const runSells = (s:GameState, b:BursState) => { for (const id of Object.keys(b.ps || {})) if (b.ps![id] <= s.m) { delete b.ps![id]; if (b.pf[id] && !s.op) sellNow(s, id); } };
const sellNow = (s:GameState, id:number|string) => {
  const b = ensure(s), e = b.pf[id], x = r3(stE(s, id, e.q) * .98), d = x - e.p;
  G.news(s, `Statul a vândut acțiunile din ${e.n}`, `Încasat ${M(x)}, ${d >= 0 ? 'cu ' + M(d) + ' mai mult' : 'cu ' + M(-d) + ' mai puțin'} decât a plătit.`, {me: 1});
  G.earn(s, x, 'adm', 'Acțiuni vândute: ' + e.n);
  delete b.pf[id];
  log(b, s.m, `Vândut ${e.n}`);
  return `Ai încasat ${M(x)}, ${d >= 0 ? 'cu ' + M(d) + ' mai mult' : 'cu ' + M(-d) + ' mai puțin'} decât ai plătit.`;
};
export const sellIxWhy = (s:GameState) => s.op ? OP : !(ixV(s) > 0) ? 'Nu ai acțiuni cumpărate la criză.' : '';
export const sellIx = (s:GameState) => { const w = sellIxWhy(s); if (w) return w; const b = ensure(s), x = r3(ixV(s)); G.earn(s, x, 'adm', 'Acțiuni vândute'); b.ix = 0; b.dv = r3(b.dv - 1.5); log(b, s.m, 'Vândute acțiunile cumpărate la criză'); return `Ai încasat ${M(x)}.`; };

// ---------- bursă nouă ----------
export const newX = (s:GameState) => r3(Math.max(1e-4, G.gd(s) * .0008));
// firme locale destul de mari ca să se listeze: companiile de stat întregi și firmele private cu capital de acasă
export const QMIN = (s:GameState) => G.gd(s) * .0001;
export const qual = (s:GameState) => [...cand(s).map((f:any) => f.n as string), ...firms(s).filter(f => !f.fo && f.v > QMIN(s)).map(f => f.n as string)];
export const newWhy = (s:GameState) => { const b = getB(s) || ensure(s), n = qual(s).length; return s.op ? OP : b.has ? 'Țara are deja bursă.' : b.op ? `Se deschide în ${dateOf(b.op)}.` : n < 2 ? `Îți trebuie cel puțin două firme locale destul de mari ca să se listeze. Acum ${n === 1 ? 'e una' : 'nu e niciuna'}.` : s.pc < 6 ? 'Ai nevoie de 6 capital politic.' : ''; };
export const found = (s:GameState) => { const w = newWhy(s); if (w) return w; const b = ensure(s); s.pc = clamp(s.pc - 6); G.pay(s, newX(s), 'adm', 'Înființarea bursei'); b.op = s.m + 12; log(b, s.m, 'Legea bursei a trecut'); return `Bursa se deschide în ${dateOf(b.op)}.`; };

export const EVS:Record<string,Ev> = {
  bucrs: s => {
    const b = getB(s);
    if (!b?.cr) return null;
    const x = r3(Math.max(1e-4, Math.min(capV(s) * .03, G.gd(s) * .004))), ow = s.c16 && s.c16.reg !== 'uni';
    return {
      t: 'Bursa a căzut', b: `Acțiunile au pierdut ${pc(b.cr.x, 0)}. Fondurile de pensii și băncile cer un semn de la guvern.`, r: 'eco', a: {teh: 2, dur: 1, pop: 0, dip: 2}, o: [
        ['Statul cumpără acțiuni', `${M(x)}, le poți vinde mai târziu`, () => { G.pay(s, x, 'adm', 'Acțiuni cumpărate la criză'); b.ix = r3(b.ix * 1 + x / G.gd(s) / Math.max(.2, mk(s))); b.dv = r3(b.dv + 5); log(b, s.m, 'Statul cumpără la criză'); return 'Căderea s-a oprit pentru moment.'; }],
        ow ? ['Banca centrală ajută băncile', 'Dobânda −1, moneda slăbește', () => { const c = s.c16!; c.r = Math.max(-.75, r3(c.r - 1)); c.ord = clamp(c.ord - 1, -8, 8); c.iv = r3(c.iv + 3); b.dv = r3(b.dv + 4); return 'Băncile au primit bani ieftini.'; }]
          : ['Oprești tranzacțiile o săptămână', 'Investitorii se supără', () => { G.mood(s, {ant: -2}); b.dv = r3(b.dv + 2); return 'Tranzacțiile au fost oprite o săptămână.'; }],
        ['Nu intervii', 'Fără cost, revenire mai lentă', () => { G.mood(s, {cla: -1}); return 'Guvernul lasă piața să se așeze singură.'; }]
      ]
    };
  }
};
export const view = (s:GameState) => { const b = getB(s) || ensure(s), L = b.h; return {...b, i: index(s), cap: capV(s), capP: capV(s) / G.gd(s) * 100, y: L.length > 1 ? (L.at(-1)! / L[Math.max(0, L.length - 13)] - 1) * 100 : 0, st: stakes(s), ixV: ixV(s), ls: SF.list(s).filter(listed)}; };
