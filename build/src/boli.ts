// MODUL boli.js
// Epidemii: focare globale, măsuri interne, granițe, spitale și vaccinuri.
import {D, IDS, clamp, sum, rnd, pick, nf, M, pc, N, V, rel, addRel, why, near, devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import {old} from './dem';
import type {GameState, Id, Nums, Ev, Mine, BoliMas, BoliOut, BoliMe, BoliState} from './types';

type DzDef = {n: string; r0: number; fat: number; hr: number; im: number; season: number[]; reg: string[]; poor: number; vax: number; n2: string; k?: string};
type MasK = keyof BoliMas;
type MasDef = {n: string; d: string; max: number; lv: string[]; r: number[]; g: number[]; m: Nums[]; f: number; pc: number};
type GrDef = {n: string; d: string; imp: number; g: number; m: Nums; pc: number};

export const DZ: Record<string, DzDef> = {
  gripa: {
    n: 'Gripă severă',
    r0: 1.9,
    fat: 0.25,
    hr: 0.04,
    im: 8,
    season: [10, 11, 0, 1, 2],
    reg: ['eur', 'nam', 'eas', 'cas', 'cau'],
    poor: 0.25,
    vax: 0,
    n2: 'Gripă respiratorie severă, cu vârfuri în sezonul rece și vaccin adaptabil.'
  },
  corona: {
    n: 'Coronavirus nou',
    r0: 2.8,
    fat: 0.55,
    hr: 0.06,
    im: 10,
    season: [10, 11, 0, 1, 2],
    reg: ['eas', 'sea', 'eur', 'nam', 'mena'],
    poor: 0.2,
    vax: 11,
    n2: 'Virus respirator nou, foarte transmisibil, care poate aglomera rapid spitalele.'
  },
  holera: {
    n: 'Holeră',
    r0: 2.1,
    fat: 1.1,
    hr: 0.14,
    im: 12,
    season: [5, 6, 7, 8],
    reg: ['afr', 'sas', 'sea', 'mena', 'lat', 'lam'],
    poor: 1.15,
    vax: 0,
    n2: 'Infecție digestivă favorizată de apa nesigură și canalizarea slabă.'
  },
  hemo: {
    n: 'Febră hemoragică',
    r0: 1.65,
    fat: 14,
    hr: 0.45,
    im: 24,
    season: [3, 4, 5, 8, 9, 10],
    reg: ['afr', 'mena'],
    poor: 0.9,
    vax: 16,
    n2: 'Boală rară cu mortalitate mare, transmisă prin contact direct; cere izolare strictă.'
  },
  bact: {
    n: 'Bacterie rezistentă',
    r0: 1.35,
    fat: 2.2,
    hr: 0.18,
    im: 6,
    season: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    reg: ['eur', 'nam', 'eas', 'sas', 'mena', 'lat', 'lam'],
    poor: 0.55,
    vax: 18,
    n2: 'Infecție bacteriană rezistentă la antibioticele obișnuite, frecventă în spitale aglomerate.'
  },
  dengue: {
    n: 'Febră transmisă de țânțari',
    r0: 2.2,
    fat: 0.05,
    hr: 0.05,
    im: 14,
    season: [4, 5, 6, 7, 8, 9],
    reg: ['sea', 'sas', 'afr', 'lat', 'lam', 'oce'],
    poor: 0.65,
    vax: 6,
    n2: 'Infecție virală răspândită de țânțari în zonele calde și umede.'
  }
};

export const MAS: Record<string, MasDef> = {
  masti: {
    n: 'Măști și igienă',
    d: 'Obligatorii în transport și spații închise.',
    max: 1,
    lv: ['Fără obligație', 'Obligatorii'],
    r: [1, 0.83],
    g: [0, -0.12],
    m: [{}, {nat: -0.35, tin: -0.2}],
    f: 0.25,
    pc: 2
  },
  scoli: {
    n: 'Școli și universități',
    d: 'Trecere parțială sau totală în mediul online.',
    max: 2,
    lv: ['Deschise', 'Hibrid', 'Închise'],
    r: [1, 0.86, 0.74],
    g: [0, -0.35, -0.75],
    m: [{}, {tin: -0.45, cla: -0.35, mun: -0.2}, {tin: -0.9, cla: -0.75, mun: -0.45, bug: -0.15}],
    f: 0.6,
    pc: 4
  },
  magazine: {
    n: 'Comerț și evenimente',
    d: 'Limitarea adunărilor, restaurantelor și magazinelor.',
    max: 2,
    lv: ['Deschise', 'Capacitate redusă', 'Doar strictul necesar'],
    r: [1, 0.84, 0.68],
    g: [0, -0.7, -1.55],
    m: [{}, {ant: -0.8, tin: -0.5, mun: -0.25}, {ant: -1.65, tin: -0.95, mun: -0.6, cla: -0.35}],
    f: 0.8,
    pc: 5
  },
  stat: {
    n: 'Rămânerea acasă',
    d: 'Restricții generale de circulație în toată țara.',
    max: 1,
    lv: ['Liber', 'Carantină generală'],
    r: [1, 0.54],
    g: [0, -3.2],
    m: [{}, {tin: -1.6, mun: -1.1, ant: -1.9, cla: -1.2, fer: -0.5, pen: -0.3}],
    f: 1.6,
    pc: 8
  }
};

export const GR: Record<number, GrDef> = {
  0: {n: 'Deschise', d: 'Circulație normală la frontieră.', imp: 1, g: 0, m: {}, pc: 0},
  1: {n: 'Teste la intrare', d: 'Control sanitar și teste pentru sosiri.', imp: 0.52, g: -0.12, m: {ant: -0.15}, pc: 2},
  2: {n: 'Închise pentru țările lovite', d: 'Sosirile din statele cu focare active sunt oprite.', imp: 0.2, g: -0.45, m: {ant: -0.45, nat: 0.15}, pc: 3},
  3: {n: 'Închise de tot', d: 'Traficul de persoane este oprit la toate granițele.', imp: 0.06, g: -1.2, m: {ant: -1.05, cla: -0.5, mun: -0.35, nat: 0.2}, pc: 6}
};

export const OBL: Record<number, {n: string; d: string}> = {
  0: {n: 'Voluntară', d: 'Vaccinarea se face la cerere. Acoperire mai mică, fără cost de libertăți.'},
  1: {n: 'Obligatorie', d: 'Acoperire mult mai mare, cu pierdere de libertăți și stabilitate.'}
};

for (const k in DZ) DZ[k].k = k;
// px: cât din populație poate prinde boala, tr: cât de ușor trece granițele, og: lovește mai ales bătrânii
const PX: Record<string, number[]> = {gripa: [.6, 3, 1], corona: [.9, 5, 1], holera: [.012, .5, 0], hemo: [.0006, .3, 0], bact: [.006, .6, 1], dengue: [.07, .8, 0]};
const pool = (s: GameState, id: Id, k: string) => {
  const p = PX[k] || [1, 1, 0], san = sanOf(s, id);
  if (k === 'holera') return p[0] * clamp(2.2 - san / 38, .02, 2.2);
  if (k === 'hemo' || k === 'bact') return p[0] * clamp(1.9 - san / 65, .35, 1.9);
  if (k === 'dengue') return p[0] * clamp(1.5 - Math.max(0, Math.abs(D[id]?.ll?.[0] ?? 20) - 18) / 16, .01, 1.5);
  return p[0];
};
const fatF = (s: GameState, id: Id, o: BoliOut) => (PX[o.k]?.[2] ? clamp(old(s, id) / .2, .3, 1.4) : 1) * clamp(1 - (s.m - o.m0) / 48, .45, 1);
const PROD = ['USA', 'DEU', 'GBR', 'CHN', 'IND', 'FRA'];
const MK = Object.keys(MAS) as MasK[];
const DK = Object.keys(DZ);
const r3 = (x: number) => Math.round((Number.isFinite(x) ? x : 0) * 1000) / 1000;
const r6 = (x: number) => Math.round((Number.isFinite(x) ? x : 0) * 1000000) / 1000000;
const OPP = 'Asta decide guvernul.';

const mkMe = (): BoliMe => ({
  mas: {masti: 0, scoli: 0, magazine: 0, stat: 0},
  gr: 0,
  obl: 0,
  dz: 0,
  vx: 0,
  vk: '',
  vid: 0,
  prio: 0,
  spit: 0,
  spitM: 0,
  fm: 0,
  new: 0,
  dead: 0,
  hosp: 0,
  R: 0,
  i: 0,
  d: 0,
  gv: {}
});

export const ensure = (s: GameState): BoliState => {
  const b: BoliState = s.bo ??= {} as BoliState;
  if (!Array.isArray(b.act)) b.act = [];
  if (!Number.isFinite(b.nid)) b.nid = 1;
  const m = b.me ??= mkMe();
  m.mas ??= {masti: 0, scoli: 0, magazine: 0, stat: 0};
  for (const k of MK) m.mas[k] = clamp(Math.round(m.mas[k] || 0), 0, MAS[k].max);
  m.gr = clamp(Math.round(m.gr || 0), 0, 3);
  m.obl = m.obl ? 1 : 0;
  m.dz = clamp(m.dz || 0, 0, 200);
  m.vx = clamp(m.vx || 0, 0, 100);
  m.vk = typeof m.vk === 'string' ? m.vk : '';
  m.vid = Number.isFinite(m.vid) ? m.vid : 0;
  m.prio = clamp(Math.round(m.prio || 0), 0, 2);
  m.spit = clamp(Math.round(m.spit || 0), 0, 3);
  m.spitM = Math.max(0, Math.round(m.spitM || 0));
  m.fm = clamp(m.fm || 0, 0, 60);
  m.new = Math.max(0, m.new || 0);
  m.dead = Math.max(0, m.dead || 0);
  m.hosp = clamp(m.hosp || 0, 0, 400);
  m.R = clamp(m.R || 0, 0, 10);
  m.i = Math.max(0, m.i || 0);
  m.d = Math.max(0, m.d || 0);
  if (!m.gv || typeof m.gv !== 'object') m.gv = {};
  if (!Array.isArray(b.h)) b.h = [];
  if (!b.ev || typeof b.ev !== 'object') b.ev = {};
  for (const o of b.act) {
    if (!o.c || typeof o.c !== 'object') o.c = {};
    if (!Number.isFinite(o.vt)) o.vt = DZ[o.k]?.vax ?? 0;
  }
  return b;
};

// Acces pur pentru citiri din funcții care nu au voie să modifice s
const getBo = (s: GameState): BoliState | null => (s && s.bo ? s.bo : null);

const regMatch = (dz: DzDef, id: Id) => {
  const r = D[id]?.r;
  if (!r) return false;
  if (dz.reg.includes(r)) return true;
  return (r === 'lat' && dz.reg.includes('lam')) || (r === 'lam' && dz.reg.includes('lat'));
};

const seasonF = (dz: DzDef, id: Id, m: number) => {
  const mo = ((m % 12) + 12) % 12;
  const lat = D[id]?.ll?.[0] ?? 20;
  let f = 1;
  if (dz.season.length < 12) {
    if (Math.abs(lat) <= 15) f = dz.k === 'dengue' ? 1.15 : 1;
    else {
      const lm = lat < 0 ? (mo + 6) % 12 : mo;
      f = dz.season.includes(lm) ? 1.22 : 0.82;
    }
  }
  if (dz.k === 'dengue' && Math.abs(lat) > 42) f *= 0.48;
  return f;
};

const sanOf = (s: GameState, id: Id) => {
  const dev = devOf(id);
  if (id === s.me) return clamp(dev * 0.45 + ((s.C[id] as Mine)?.ix?.san ?? dev) * 0.55, 5, 98);
  return dev;
};

// Capacitatea de paturi disponibile pentru focar, în mii de paturi
const bedsK = (s: GameState, id: Id) => {
  const pop = Math.max(0.01, s.C[id]?.pop || D[id]?.pop || 0.01);
  const san = sanOf(s, id);
  const base = pop * (0.25 + san / 100 * 1.4);
  const bo = getBo(s);
  const extra = id === s.me && bo?.me?.spit! > 0 && bo!.me.spitM > 0 ? 1 + bo!.me.spit * 0.25 : 1;
  return Math.max(0.001, base * extra);
};

// Strictness 0..3 pentru statele AI, derivat din situație (fără a fi salvat)
const aiStrict = (s: GameState, id: Id, dz: DzDef, i: number, hosp: number, useA: boolean) => {
  if (i < 0.00015 && dz.fat < 5) return 0;
  const gov = D[id]?.gov || 'hyb';
  const dev = devOf(id);
  const load = i * 100 * Math.max(0.6, Math.sqrt(dz.fat));
  const govF = gov === 'aut' ? 1.45 : gov === 'mon' ? 1.15 : gov === 'hyb' ? 1 : 0.9;
  const w = useA ? A.W(s, id) : s.ai?.W?.[id];
  const budF = w && (w.b < -6 || w.d > 105) ? -0.25 : 0;
  const sc = load * govF * (0.75 + dev / 160) + (hosp > 80 ? 0.8 : 0) + (hosp > 130 ? 0.8 : 0) + budF;
  if (sc > 2.8) return 3;
  if (sc > 1.35) return 2;
  if (sc > 0.45) return 1;
  return 0;
};

const masFactor = (m: BoliMe) => {
  let f = 1;
  for (const k of MK) f *= MAS[k].r[clamp(m.mas?.[k] || 0, 0, MAS[k].max)];
  if ((m.fm || 0) > 4) f = Math.min(1, f + Math.min(0.12, (m.fm - 4) * 0.012));
  return f;
};

const masActive = (m: BoliMe) => MK.some(k => (m.mas?.[k] || 0) > 0);

const pickVaxOutbreak = (bo: BoliState | null) => {
  const L = (bo?.act || []).filter(o => o.vt === 0 && DZ[o.k]);
  if (!L.length) return null;
  return L.slice().sort((a, b) => {
    const ai = sum(Object.keys(a.c || {}), id => a.c[id].i || 0);
    const bi = sum(Object.keys(b.c || {}), id => b.c[id].i || 0);
    return bi - ai;
  })[0];
};

export const vaxCost = (s: GameState, p: number) => {
  const dev = devOf(s.me);
  const live = PROD.filter(id => id !== s.me && !s.C[id]?.dead);
  const bestR = live.length ? Math.max(...live.map(id => rel(s, s.me, id))) : 0;
  const selfDisc = PROD.includes(s.me) ? 0.75 : 1;
  const wealthF = 0.55 + dev / 100 * 0.9;
  const relF = clamp(1.22 - bestR / 220, 0.72, 1.55);
  return Math.max(0.0001, G.unit(s) * p * 18 * wealthF * relF * selfDisc);
};

// ---------- indicator puri ----------
export const inf = (s: GameState, id: Id) => {
  const bo = getBo(s);
  if (!bo || !id || s.C[id]?.dead) return 0;
  let t = 0;
  for (const o of bo.act || []) {
    const e = o.c?.[id];
    if (e && e.i > 0) t += e.i;
  }
  return r6(clamp(t, 0, 1));
};

export const eff = (s: GameState) => {
  const bo = getBo(s);
  if (!bo || !bo.me) return {g: 0, st: 0, m: {} as Nums, dead: 0, hosp: 0};
  const m = bo.me;
  const c = s.C[s.me];
  const pop = Math.max(0.01, c?.pop || D[s.me]?.pop || 0.01);
  let g = GR[m.gr || 0].g;
  const mo: Nums = {};
  const addM = (o: Nums) => {
    for (const [k, v] of Object.entries(o || {})) mo[k] = (mo[k] || 0) + v;
  };
  for (const k of MK) {
    const lv = clamp(m.mas?.[k] || 0, 0, MAS[k].max);
    g += MAS[k].g[lv];
    addM(MAS[k].m[lv]);
  }
  addM(GR[m.gr || 0].m);
  const sh = inf(s, s.me);
  g -= clamp(sh * 18, 0, 4.5);
  if (m.prio === 1 && m.vx > 5 && (bo.act || []).some(o => o.vt === 0)) g += 0.18;
  g = clamp(g, -9, 0);

  const hosp = clamp(m.hosp || 0, 0, 400);
  const dead = Math.max(0, m.dead || 0);
  let st = 0;
  if (hosp > 100) st -= clamp((hosp - 100) * 0.04, 0, 8);
  const d100k = dead / Math.max(0.01, pop * 10);
  st -= clamp(d100k * 0.05, 0, 5);
  if (d100k > 1) addM({pen: -clamp(d100k * .012, 0, 1.6), cla: -clamp(d100k * .009, 0, 1.2), mun: -clamp(d100k * .008, 0, 1.1), bug: -clamp(d100k * .009, 0, 1.2), fer: -clamp(d100k * .006, 0, .8), tin: -clamp(d100k * .005, 0, .7)});
  if (m.fm > 4) {
    const ft = Math.min(1.8, (m.fm - 4) * 0.18);
    st -= clamp((m.fm - 4) * 0.45, 0, 6);
    addM({tin: -0.6 * ft, ant: -0.55 * ft, mun: -0.4 * ft, cla: -0.35 * ft});
  }
  if (m.obl) {
    st -= 2.2;
    addM({nat: -0.6, tin: -0.45, cla: -0.25});
  }
  if (hosp > 120) addM({pen: -0.9, cla: -0.5, bug: -0.4});
  st = clamp(st, -15, 0);

  for (const k in mo) mo[k] = r3(mo[k]);
  return {g: r3(g), st: r3(st), m: mo, dead: r3(dead), hosp: r3(hosp)};
};

export const aiEff = (s: GameState, id: Id) => {
  const bo = getBo(s);
  if (!bo || !id || id === s.me || s.C[id]?.dead) return {g: 0, st: 0};
  let iSum = 0;
  let maxS = 0;
  for (const o of bo.act || []) {
    const dz = DZ[o.k];
    const e = o.c?.[id];
    if (!dz || !e || e.i < 0.00005) continue;
    iSum += e.i;
    const pop = Math.max(0.01, s.C[id].pop || D[id].pop || 0.01);
    const hp = clamp(e.i * pop * 1000 * dz.hr / bedsK(s, id) * 100, 0, 400);
    const lv = aiStrict(s, id, dz, e.i, hp, false);
    if (lv > maxS) maxS = lv;
  }
  if (iSum < 0.00005) return {g: 0, st: 0};
  const g = clamp(-(iSum * 16 + [0, 0.25, 0.85, 2.2][maxS]), -5.5, 0);
  const st = clamp(-(iSum * 45 + [0, 0.4, 1.5, 3.8][maxS]), -12, 0);
  return {g: r3(g), st: r3(st)};
};

export const view = (s: GameState) => {
  const bo = getBo(s);
  const m = bo?.me || mkMe();
  const pop = Math.max(0.01, s.C[s.me]?.pop || D[s.me]?.pop || 0.01);
  let myI = 0;
  let myD = 0;
  const act = (bo?.act || []).map(o => {
    const cList: {id: Id; i: number; d: number; w: number}[] = [];
    let totI = 0;
    let totD = 0;
    let totN = 0;
    for (const [id, e] of Object.entries(o.c || {})) {
      if (s.C[id]?.dead) continue;
      const cp = Math.max(0.01, s.C[id]?.pop || D[id]?.pop || 0.01);
      const ei = clamp(e.i || 0, 0, 1);
      const ed = Math.max(0, e.d || 0);
      if (ei >= 0.00001 || ed > 0) totN++;
      totI += ei * cp;
      totD += ed;
      if (id === s.me) {
        myI += ei * pop * 1000;
        myD += ed;
      }
      if (ei >= 0.00001 || ed >= 0.001) cList.push({id, i: r6(ei), d: r3(ed), w: ei * cp});
    }
    cList.sort((a, b) => (b.w - a.w) || (b.d - a.d));
    return {
      id: o.id,
      n: o.n,
      k: o.k,
      m0: o.m0,
      c: cList.slice(0, 12).map(({id, i, d}) => ({id, i, d})),
      tot: {i: r3(totI), d: r3(totD), n: totN},
      vac: {t: Math.max(0, Math.round(o.vt || 0)), f: o.vf ? 1 : 0}
    };
  });
  return {
    act,
    me: {
      i: r3(myI),
      d: r3(myD),
      new: r3(m.new || 0),
      hosp: r3(m.hosp || 0),
      R: Math.round((m.R || 0) * 100) / 100,
      mas: {...m.mas},
      gr: m.gr || 0,
      obl: m.obl ? 1 : 0,
      dz: r3(m.dz || 0),
      vx: r3(m.vx || 0),
      prio: m.prio || 0,
      spit: m.spit || 0,
      spitM: m.spitM || 0,
      fm: r3(m.fm || 0)
    },
    h: (bo?.h || []).slice(-24)
  };
};

// ---------- acțiuni și verificări ----------
export const masWhy = (s: GameState, k: string, v: number) => {
  if (s.op) return OPP;
  if (!MAS[k]) return 'Măsura nu există.';
  if (!Number.isInteger(v) || v < 0 || v > MAS[k].max) return 'Nivel invalid.';
  const cur = getBo(s)?.me?.mas?.[k as MasK] || 0;
  if (cur === v) return 'Măsura este deja la acest nivel.';
  if (v > cur && s.pc < MAS[k].pc) return `Ai nevoie de ${MAS[k].pc} capital politic.`;
  return '';
};

export const mas = (s: GameState, k: string, v: number) => {
  const err = masWhy(s, k, v);
  if (err) return err;
  const bo = ensure(s);
  const cur = bo.me.mas[k as MasK];
  if (v > cur) s.pc = clamp(s.pc - MAS[k].pc);
  bo.me.mas[k as MasK] = v;
  return `${MAS[k].n}: ${MAS[k].lv[v].toLowerCase()}.`;
};

export const grWhy = (s: GameState, v: number) => {
  if (s.op) return OPP;
  if (!Number.isInteger(v) || !GR[v]) return 'Nivel de frontieră invalid.';
  const cur = getBo(s)?.me?.gr || 0;
  if (cur === v) return 'Frontiera are deja acest regim.';
  if (v > cur && s.pc < GR[v].pc) return `Ai nevoie de ${GR[v].pc} capital politic.`;
  return '';
};

export const gr = (s: GameState, v: number) => {
  const err = grWhy(s, v);
  if (err) return err;
  const bo = ensure(s);
  const cur = bo.me.gr;
  if (v > cur) s.pc = clamp(s.pc - GR[v].pc);
  bo.me.gr = v;
  if (v === 3 && cur < 3) {
    const o = why('Granițe închise de tot');
    const L = (D[s.me]?.b || []).filter(i => !s.C[i]?.dead && inf(s, i) < 0.0003).slice(0, 4);
    for (const id of L) addRel(s, s.me, id, -2);
    why(o);
  }
  return `Regim la frontieră: ${GR[v].n.toLowerCase()}.`;
};

export const spitWhy = (s: GameState, l = 1) => {
  if (s.op) return OPP;
  if (!Number.isInteger(l) || l < 1 || l > 3) return 'Nivel invalid (1 până la 3).';
  const m = getBo(s)?.me;
  if (m && m.spit >= l && m.spitM >= 2) return 'Capacitatea temporară este deja activă.';
  if (s.pc < 2) return 'Ai nevoie de 2 capital politic.';
  return '';
};

export const spit = (s: GameState, l = 1) => {
  const err = spitWhy(s, l);
  if (err) return err;
  const bo = ensure(s);
  const cost = G.unit(s) * l * 2.5;
  s.pc = clamp(s.pc - 2);
  G.pay(s, cost, 'san', 'Paturi temporare de spital');
  bo.me.spit = l;
  bo.me.spitM = 2;
  return `Paturi temporare pregătite (+${l * 25}% capacitate) pentru 2 luni. Cost: ${M(cost)}.`;
};

export const buyWhy = (s: GameState, p: number) => {
  if (s.op) return OPP;
  if (![0.1, 0.25, 0.5].includes(p)) return 'Poți cumpăra doze pentru 10%, 25% sau 50% din populație.';
  const bo = getBo(s);
  const vo = pickVaxOutbreak(bo);
  if (!vo) return 'Nu există un vaccin disponibil pentru focarele active.';
  if (bo!.me.vk === vo.k && bo!.me.vid === vo.id && bo!.me.dz + bo!.me.vx >= 180) return 'Ai deja suficiente doze în stoc.';
  return '';
};

export const buy = (s: GameState, p: number) => {
  const err = buyWhy(s, p);
  if (err) return err;
  const bo = ensure(s);
  const vo = pickVaxOutbreak(bo)!;
  if (bo.me.vk !== vo.k || bo.me.vid !== vo.id) {
    bo.me.vk = vo.k;
    bo.me.vid = vo.id;
    bo.me.dz = 0;
    bo.me.vx = 0;
  }
  const cost = vaxCost(s, p);
  G.pay(s, cost, 'san', `Vaccinuri: ${DZ[vo.k].n}`);
  bo.me.dz = r3(clamp(bo.me.dz + p * 100, 0, 200));
  const live = PROD.filter(id => id !== s.me && !s.C[id]?.dead);
  if (live.length) {
    const best = live.sort((a, b) => rel(s, s.me, b) - rel(s, s.me, a))[0];
    const o = why('Achiziție de vaccinuri');
    addRel(s, s.me, best, 2);
    why(o);
  }
  return `Ai cumpărat doze pentru ${pc(p * 100, 0)} din populație (${vo.n}). Cost: ${M(cost)}.`;
};

export const oblWhy = (s: GameState, v: number) => {
  if (s.op) return OPP;
  if (v !== 0 && v !== 1) return 'Opțiune invalidă.';
  const cur = getBo(s)?.me?.obl ? 1 : 0;
  if (cur === v) return v ? 'Vaccinarea este deja obligatorie.' : 'Vaccinarea este deja voluntară.';
  if (v === 1 && s.pc < 6) return 'Ai nevoie de 6 capital politic.';
  return '';
};

export const obl = (s: GameState, v: number) => {
  const err = oblWhy(s, v);
  if (err) return err;
  const bo = ensure(s);
  const c = G.me(s);
  bo.me.obl = v;
  if (v === 1) {
    s.pc = clamp(s.pc - 6);
    s.flags.lib = r3((s.flags.lib || 0) - 5);
    c.st = clamp(c.st - 3);
    G.mood(s, {nat: -4, tin: -3, cla: -2});
    G.news(s, 'Vaccinarea devine obligatorie', 'Măsura crește acoperirea, dar stârnește nemulțumire și scade scorul de libertăți.', {me: 1, big: 1});
    return 'Vaccinarea a devenit obligatorie.';
  }
  s.flags.lib = r3((s.flags.lib || 0) + 5);
  G.mood(s, {nat: 2, tin: 1.5});
  return 'Vaccinarea a revenit la regim voluntar.';
};

export const fundWhy = (s: GameState) => {
  if (s.op) return OPP;
  if (G.gd(s) <= 300) return 'Este nevoie de o economie de peste 300 mld. $.';
  const bo = getBo(s);
  const o = (bo?.act || []).find(x => x.vt > 0 && !x.vf);
  if (!o) return 'Nu există un vaccin în cercetare pe care să îl accelerezi.';
  if (s.pc < 5) return 'Ai nevoie de 5 capital politic.';
  return '';
};

export const fund = (s: GameState) => {
  const err = fundWhy(s);
  if (err) return err;
  const bo = ensure(s);
  const o = bo.act.find(x => x.vt > 0 && !x.vf)!;
  const cost = G.unit(s) * 6;
  s.pc = clamp(s.pc - 5);
  G.pay(s, cost, 'cer', `Cercetare vaccin: ${DZ[o.k].n}`);
  o.vf = 1;
  o.vt = Math.max(0, o.vt - 3);
  if (o.vt === 0) {
    bo.ev['vc' + o.id] = 1;
    G.news(s, `Vaccin gata pentru ${o.n}`, `Finanțarea de ${M(cost)} a grăbit apariția vaccinului.`, {me: 1, big: 1});
    if (!s.op && s.q.length < 1) s.q.push({k: 'bvac', oid: o.id, dn: o.n});
    return `Vaccinul pentru ${o.n} este gata. Cost cercetare: ${M(cost)}.`;
  }
  return `Cercetare finanțată (${M(cost)}). Vaccinul pentru ${o.n} vine cu 3 luni mai devreme.`;
};

export const giveWhy = (s: GameState, id: Id) => {
  if (s.op) return OPP;
  if (!id || !D[id] || id === s.me) return 'Țară invalidă.';
  if (s.C[id]?.dead) return 'Țara nu mai există.';
  const bo = getBo(s);
  if (!bo || bo.me.dz < 5) return 'Ai nevoie de cel puțin 5% doze disponibile în stoc.';
  if ((bo.me.gv?.[id] || 0) > s.m) return 'Ai trimis deja o donație acolo recent.';
  return '';
};

export const give = (s: GameState, id: Id) => {
  const err = giveWhy(s, id);
  if (err) return err;
  const bo = ensure(s);
  bo.me.dz = r3(bo.me.dz - 5);
  bo.me.gv[id] = s.m + 3;
  const vo = pickVaxOutbreak(bo);
  if (vo) {
    const myPop = Math.max(0.01, s.C[s.me]?.pop || D[s.me].pop || 0.01);
    const tPop = Math.max(0.01, s.C[id]?.pop || D[id].pop || 0.01);
    const boost = clamp(5 * myPop / tPop * 0.006, 0.005, 0.25);
    const e = vo.c[id] ??= {i: 0, im: 0, d: 0, w: 0};
    e.im = r3(clamp(e.im + boost, 0, 0.96));
  }
  const sick = inf(s, id) > 0.0002;
  const g = clamp(6 + (sick ? 6 : 0) + (devOf(id) < 45 ? 4 : 0), 5, 16);
  const o = why('Donație de vaccinuri');
  addRel(s, s.me, id, g);
  why(o);
  G.mood(s, {nat: -1, tin: 0.5});
  G.news(s, `${N(s.me)} ${V(s.me, 'donează', 'donează')} vaccinuri: ${N(id)}`, 'Sprijin pentru campania de vaccinare.', {me: 1, c: id});
  return `Ai donat doze: ${N(id)}. Relația a crescut cu ${nf(g)}.`;
};

// ---------- pornire focar ----------
const spawnOutbreak = (s: GameState, bo: BoliState) => {
  const used = new Set(bo.act.map(o => o.k));
  const pool = DK.filter(k => !used.has(k));
  if (!pool.length) return;
  const k = pick(s, pool);
  const dz = DZ[k];
  let totalW = 0;
  const cand: [Id, number][] = [];
  for (const id of IDS) {
    const c = s.C[id];
    if (!c || c.dead) continue;
    const w = (regMatch(dz, id) ? 3.5 : 0.4)
      * (1 + dz.poor * (1 - devOf(id) / 100) * 2.2)
      * Math.sqrt(Math.max(0.5, D[id].pop || 1))
      * (seasonF(dz, id, s.m) > 1 ? 1.3 : 0.8);
    if (w > 0) {
      cand.push([id, w]);
      totalW += w;
    }
  }
  if (!cand.length || totalW <= 0) return;
  let roll = rnd(s) * totalW;
  let orig = cand[0][0];
  for (const [id, w] of cand) {
    roll -= w;
    if (roll <= 0) {
      orig = id;
      break;
    }
  }
  const yr = 2027 + Math.floor(s.m / 12);
  const nm = `${dz.n} ${yr}`;
  const pop = Math.max(0.01, s.C[orig]?.pop || D[orig].pop || 0.01);
  const i0 = r6(clamp(0.02 / Math.max(0.02, pop), 0.00005, 0.004));
  const o = {
    id: bo.nid++,
    k,
    n: nm,
    m0: s.m,
    w: 1,
    vt: dz.vax,
    vf: 0,
    c: {[orig]: {i: i0, im: 0, d: 0, w: 1}}
  };
  bo.act.push(o);
  G.news(s, `${nm}: primele cazuri semnalate`, `${N(orig)}: autoritățile confirmă un focar de ${dz.n.toLowerCase()}.`, {big: 1, c: orig});
};

// ---------- pas lunar ----------
export const step = (s: GameState) => {
  const bo = ensure(s);
  const m = bo.me;
  if (m.spitM > 0) {
    m.spitM--;
    if (m.spitM === 0) m.spit = 0;
  }
  if (masActive(m)) {
    const fAdd = sum(MK, k => m.mas[k] > 0 ? MAS[k].f * (m.mas[k] / MAS[k].max) : 0);
    m.fm = r3(clamp(m.fm + Math.max(0.25, fAdd * 0.5), 0, 60));
  } else if (m.fm > 0) {
    m.fm = r3(Math.max(0, m.fm - 1.5));
  }

  // Răcire ușoară a relațiilor când granița e închisă pentru țări cu cazuri puține
  if (m.gr === 3 && s.m % 2 === 0) {
    const o = why('Granițe închise de tot');
    const L = IDS.filter(i => i !== s.me && !s.C[i]?.dead && inf(s, i) < 0.0005)
      .sort((a, b) => (D[s.me].b.includes(b) ? 1 : 0) - (D[s.me].b.includes(a) ? 1 : 0) || G.share(s, b) - G.share(s, a))
      .slice(0, 6);
    for (const id of L) addRel(s, s.me, id, -1);
    why(o);
  } else if (m.gr === 2 && s.m % 3 === 0 && bo.act.length) {
    const o = why('Granițe restricționate');
    const L = (D[s.me]?.b || []).filter(i => {
      if (s.C[i]?.dead) return false;
      const x = inf(s, i);
      return x > 0 && x < 0.0005;
    }).slice(0, 4);
    for (const id of L) addRel(s, s.me, id, -0.5);
    why(o);
  }

  // Curăță dozele vechi dacă focarul a dispărut de tot
  const vo = pickVaxOutbreak(bo);
  if (vo && m.dz > 0 && m.vk === vo.k && m.vid === vo.id) {
    const c = G.me(s);
    const trust = clamp((G.app(s) || 50) / 100, 0.2, 0.9);
    const edu = clamp((c?.ix?.edu ?? devOf(s.me)) / 100, 0.15, 0.95);
    const san = clamp((c?.ix?.san ?? devOf(s.me)) / 100, 0.1, 1);
    const cap = clamp((m.obl ? 0.88 : 0.42 + trust * 0.28 + edu * 0.24) * 100, 30, 96);
    const prioF = m.prio === 2 ? 1.15 : 1;
    const pace = (m.obl ? 14 : 5.5 + trust * 4 + edu * 3.5) * (0.7 + san * 0.6) * prioF;
    if (m.vx < cap) {
      const used = Math.min(m.dz, pace, cap - m.vx);
      m.dz = r3(m.dz - used);
      m.vx = r3(m.vx + used);
      const e = vo.c[s.me] ??= {i: 0, im: 0, d: 0, w: 0};
      e.im = r3(clamp(e.im + used / 100 * 0.88, 0, 0.96));
    }
  } else if (!bo.act.length && m.vx > 0) {
    m.vx = r3(m.vx * 0.94);
    if (m.vx < 0.5) m.vx = 0;
  }

  let myNew = 0;
  let myDead = 0;
  let myHosp = 0;
  let myR = 0;
  let myI = 0;
  let myD = 0;
  const myMf = masFactor(m);
  const myImp = GR[m.gr].imp;

  // Propagare pentru fiecare focar activ
  for (const o of bo.act.slice()) {
    const dz = DZ[o.k];
    if (!dz) {
      bo.act = bo.act.filter(x => x !== o);
      continue;
    }
    if (o.vt > 0) {
      o.vt--;
      if (o.vt === 0 && !bo.ev['vc' + o.id]) {
        bo.ev['vc' + o.id] = 1;
        G.news(s, `Vaccin disponibil: ${o.n}`, 'Campaniile de vaccinare pot începe.', {big: 1});
        if (!s.op && s.q.length < 1) s.q.push({k: 'bvac', oid: o.id, dn: o.n});
      }
    }

    // Presiunea globală din huburi economice și surse pentru comerțul jucătorului
    let hubP = 0;
    let myTradeP = 0;
    for (const [src, se] of Object.entries(o.c)) {
      if (!se || se.i < 0.00004 || s.C[src]?.dead) continue;
      const g = s.C[src]?.gdp || 0;
      if (g > 300) hubP += se.i * Math.min(1, g / 3000);
      if (src !== s.me) myTradeP += se.i * G.share(s, src);
    }

    const activeIds: Id[] = [];
    const newSeed: Id[] = [];

    for (const id of IDS) {
      const c = s.C[id];
      if (!c || c.dead) {
        delete o.c[id];
        continue;
      }
      const st = o.c[id];
      const pop = Math.max(0.01, c.pop || D[id]?.pop || 0.01);
      const sea = seasonF(dz, id, s.m);
      const san = sanOf(s, id);
      const pf = 1 + dz.poor * (1 - san / 100) * 0.85;
      const curBeds = bedsK(s, id);

      if (st && st.i >= 0.00001) {
        const preH = clamp(st.i * pop * 1000 * dz.hr / curBeds * 100, 0, 400);
        const lv = id === s.me ? 0 : aiStrict(s, id, dz, st.i, preH, true);
        const mf = id === s.me ? myMf : [1, 0.82, 0.62, 0.36][lv];
        const r0Eff = dz.r0 * sea * pf * mf;

        let curI = clamp(st.i, 0, 0.3);
        let curIm = clamp(st.im || 0, 0, 0.96);
        let monthNew = 0;
        const gamma = 0.42, pl = pool(s, id, o.k);

        // 2 sub-pași bilunari pentru a preveni explozia numerică
        for (let t = 0; t < 2; t++) {
          const sus = clamp(pl - curI - curIm, 0, 1);
          const beta = r0Eff * gamma;
          const nI = clamp(beta * curI * sus / pl, 0, sus * 0.45);
          const rec = curI * gamma;
          curI = clamp(curI + nI - rec, 0, 0.25);
          curIm = clamp(curIm + rec * 0.96, 0, 0.96);
          monthNew += nI;
        }

        // Vaccinarea automată pentru țările AI după apariția vaccinului
        if (id !== s.me && o.vt === 0) {
          const vStep = (0.015 + devOf(id) / 100 * 0.055) * (1 - curIm);
          curIm = clamp(curIm + vStep, 0, 0.96);
        }

        // Scăderea treptată a imunității (permite valuri succesive)
        curIm = clamp(curIm * (1 - 1 / Math.max(3, dz.im)), 0, 0.96);

        const hosp = clamp(curI * pop * 1000 * dz.hr / curBeds * 100, 0, 400);
        const over = hosp > 100 ? 2 : 1;
        const prioFat = id === s.me && m.prio === 0 && m.vx > 5 && o.vt === 0 ? 0.82 : 1;
        let deathsK = monthNew * pop * 1000 * (dz.fat / 100) * over * prioFat * fatF(s, id, o);
        deathsK = Math.min(deathsK, pop * 1000 * 0.005);
        c.pop = Math.max(0.005, pop - deathsK / 1000);

        const wasLow = st.i < 0.0003;
        st.i = curI < 0.000008 ? 0 : r6(curI);
        st.im = r3(curIm);
        st.d = r3((st.d || 0) + deathsK);
        if (wasLow && curI >= 0.0015) st.w = (st.w || 1) + 1;

        if (id === s.me) {
          myNew += monthNew * pop * 1000;
          myDead += deathsK;
          myHosp += hosp;
          const rNow = r0Eff * clamp(pl - curI - curIm, 0, 1) / pl;
          if (rNow > myR) myR = rNow;
          myI += st.i * pop * 1000;
          myD += st.d;
        }
        if (st.i >= 0.00001) activeIds.push(id);
        else if (st.im < 0.01 && st.d < 0.001) delete o.c[id];
      } else {
        if (st) {
          st.im = r3(clamp((st.im || 0) * (1 - 1 / Math.max(3, dz.im)), 0, 0.96));
          if (id === s.me) myD += st.d || 0;
          if (st.im < 0.01 && (st.d || 0) < 0.001) delete o.c[id];
        }
        // Import de cazuri prin vecini, huburi și comerț
        let nbrP = 0;
        for (const nb of D[id]?.b || []) {
          const ne = o.c[nb];
          if (ne && ne.i >= 0.00004) nbrP += ne.i / pool(s, nb, o.k);
        }
        const bImp = id === s.me ? myImp : (aiStrict(s, id, dz, 0.001, 0, false) >= 2 ? 0.25 : 0.9);
        const trP = id === s.me ? myTradeP * 1.4 : 0;
        let latF = 1;
        if (dz.k === 'dengue' && Math.abs(D[id]?.ll?.[0] ?? 20) > 48) latF = 0.2;
        const pImp = clamp((nbrP * 1.8 + hubP * 0.4 + trP) * bImp * sea * latF * 0.65 * (PX[o.k]?.[1] ?? 1), 0, 0.72);
        if (pImp > 0.0005 && rnd(s) < pImp) newSeed.push(id);
      }
    }

    for (const id of newSeed) {
      const pop = Math.max(0.01, s.C[id]?.pop || D[id]?.pop || 0.01);
      const i0 = r6(clamp(0.008 / Math.max(0.02, pop), 0.00002, 0.0025));
      const e = o.c[id];
      if (e) {
        e.i = i0;
        e.w = (e.w || 0) + 1;
      } else {
        o.c[id] = {i: i0, im: 0, d: 0, w: 1};
      }
      activeIds.push(id);
    }

    // Eveniment bvirus: primele cazuri acasă sau la vecini
    if (!bo.ev['v' + o.id] && !s.op && s.q.length < 1) {
      const hitHome = (o.c[s.me]?.i || 0) >= 0.00001;
      const hitNear = hitHome ? s.me : IDS.find(i => i !== s.me && !s.C[i]?.dead && near(s.me, i) && (o.c[i]?.i || 0) >= 0.0002);
      if (hitNear) {
        bo.ev['v' + o.id] = 1;
        s.q.push({k: 'bvirus', oid: o.id, src: hitNear});
        if (hitHome) G.news(s, `${o.n}: primele cazuri în țară`, 'Autoritățile sanitare au declanșat monitorizarea focarului.', {me: 1, big: 1});
      }
    }

    const totM = sum(Object.values(o.c), x => x.i || 0);
    if ((activeIds.length === 0 && s.m - o.m0 >= 3) || (s.m - o.m0 > 48 && totM < 0.005) || (s.m - o.m0 > 30 && o.vt === 0) || s.m - o.m0 > 44) {
      bo.act = bo.act.filter(x => x !== o);
      G.news(s, `${o.n}: focarul se stinge`, s.m - o.m0 > 30 ? 'Boala rămâne printre noi, dar nu mai e o urgență.' : 'Transmiterea activă a scăzut la nivel minim.', {big: 1});
    }
  }

  m.new = r3(myNew);
  m.dead = r3(myDead);
  m.hosp = r3(clamp(myHosp, 0, 400));
  m.R = Math.round(clamp(myR, 0, 10) * 100) / 100;
  m.i = r3(myI);
  m.d = r3(myD);

  bo.h.push(r3(myI));
  if (bo.h.length > 24) bo.h.splice(0, bo.h.length - 24);

  // Evenimente de criză și oboseală
  if (!s.op && s.q.length < 1) {
    if (m.hosp > 120 && (bo.ev.sp || 0) <= s.m) {
      bo.ev.sp = s.m + 8;
      s.q.push({k: 'bspit', h: Math.round(m.hosp)});
    } else if (m.fm >= 5 && masActive(m) && (bo.ev.ob || 0) <= s.m) {
      bo.ev.ob = s.m + 8;
      s.q.push({k: 'bobos', fm: Math.round(m.fm)});
    }
  }

  // Un focar nou apare în medie la 26 de luni, niciodată în primele 5 luni, max 2 active
  if (s.m >= 5 && bo.act.length < 2 && rnd(s) < 1 / 26) spawnOutbreak(s, bo);
};

// ---------- carduri de decizie ----------
export const EVS: Record<string, Ev> = {
  bvirus: (s, q: {oid: number; src: Id}) => {
    const bo = getBo(s);
    const o = bo?.act?.find(x => x.id === q.oid);
    if (!o) return null;
    const home = q.src === s.me;
    const cnt = Math.max(0.01, (o.c[q.src]?.i || 0) * (s.C[q.src]?.pop || D[q.src]?.pop || 0.01) * 1000);
    return {
      t: home ? 'Primele cazuri în țară' : 'Focar aproape de frontieră',
      b: home
        ? `${o.n}: aproximativ ${nf(cnt, cnt < 10 ? 1 : 0)} mii de cazuri confirmate intern. Specialiștii așteaptă direcția guvernului.`
        : `${N(q.src)}: ${o.n} numără aproximativ ${nf(cnt, cnt < 10 ? 1 : 0)} mii de cazuri aproape de tine.`,
      r: 'san',
      a: {pop: 1, teh: 0, dur: 1},
      o: [
        ['Cerem evaluarea specialiștilor', 'Teste la frontieră', () => {
          const b = ensure(s);
          b.me.gr = Math.max(b.me.gr, 1);
          s.pc = clamp(s.pc - 1);
          G.mood(s, {cla: 1});
          return 'S-au introdus teste sanitare la intrare, iar situația este monitorizată.';
        }],
        ['Acționăm din timp', 'Măști obligatorii și teste la frontieră', () => {
          const b = ensure(s);
          b.me.mas.masti = 1;
          b.me.gr = Math.max(b.me.gr, 1);
          G.mood(s, {pen: 1.5, ant: -1, nat: -0.5});
          return 'Măștile devin obligatorii și controlul la frontieră se întărește.';
        }],
        ['Așteptăm date suplimentare', 'Fără măsuri imediate', () => {
          G.mood(s, {ant: 1.5, pen: -1.5});
          return 'Nu s-au impus măsuri noi luna aceasta.';
        }]
      ]
    };
  },

  bspit: (s, q: {h?: number}) => {
    const cost = G.unit(s) * 2.5;
    return {
      t: 'Spitalele trec de capacitate',
      b: `Secțiile folosesc ${pc(q.h || 120, 0)} din paturile disponibile pentru focar. Când pacienții depășesc capacitatea, mortalitatea se dublează.`,
      r: 'san',
      a: {pop: 0, teh: 0, dur: 1},
      o: [
        ['Instalăm paturi temporare', M(cost), () => {
          const b = ensure(s);
          G.pay(s, cost, 'san', 'Paturi temporare de spital');
          b.me.spit = Math.max(b.me.spit, 1);
          b.me.spitM = 2;
          G.mood(s, {pen: 2, cla: 1});
          return `S-au deschis paturi temporare pentru 2 luni (${M(cost)}).`;
        }],
        ['Înăsprim restricțiile', 'Scade transmiterea, cost economic', () => {
          const b = ensure(s);
          b.me.mas.magazine = Math.min(MAS.magazine.max, b.me.mas.magazine + 1);
          b.me.mas.scoli = Math.min(MAS.scoli.max, b.me.mas.scoli + 1);
          G.mood(s, {ant: -2.5, tin: -1.5, pen: 2});
          return 'Restricțiile pentru școli și comerț au fost ridicate cu o treaptă.';
        }],
        ['Redistribuim pacienții în sistem', 'Fără costuri noi', () => {
          const c = G.me(s);
          c.st = clamp(c.st - 3);
          G.mood(s, {bug: -3.5, pen: -2, cla: -1});
          return 'Spitalele funcționează la limită, iar personalul medical reclamă epuizarea.';
        }]
      ]
    };
  },

  bvac: (s, q: {dn?: string}) => ({
    t: 'Vaccinul devine disponibil',
    b: `Pentru ${q.dn || 'focarul activ'} există acum un vaccin. Stabilește cine primește prioritate la primele doze.`,
    r: 'san',
    a: {pop: 0, teh: 0, dur: 1},
    o: [
      ['Bătrânii și medicii', 'Reduce mortalitatea la grupurile vulnerabile', () => {
        ensure(s).me.prio = 0;
        G.mood(s, {pen: 3, bug: 2});
        return 'Primele doze merg către vârstnici și personalul medical.';
      }],
      ['Muncitorii esențiali', 'Protejează activitatea economică', () => {
        ensure(s).me.prio = 1;
        G.mood(s, {mun: 3, ant: 2, pen: -1});
        return 'Primele doze merg către transport, energie și servicii esențiale.';
      }],
      ['Oricine vrea', 'Ritm de administrare mai rapid', () => {
        ensure(s).me.prio = 2;
        G.mood(s, {tin: 2.5, cla: 2, pen: -1.5});
        return 'Vaccinarea este deschisă tuturor fără liste de prioritate.';
      }]
    ]
  }),

  bobos: (s, q: {fm?: number}) => {
    const cost = G.unit(s) * 2.5;
    return {
      t: 'Proteste împotriva restricțiilor',
      b: `După ${nf(q.fm || 5)} luni de măsuri, oboseala socială crește. Firmele și tinerii cer relaxare.`,
      r: 'int',
      a: {pop: 0, teh: 1, dur: 2},
      o: [
        ['Relaxăm o parte din măsuri', 'Risc sanitar mai mare', () => {
          const b = ensure(s);
          b.me.mas.stat = 0;
          b.me.mas.magazine = Math.max(0, b.me.mas.magazine - 1);
          b.me.mas.scoli = Math.max(0, b.me.mas.scoli - 1);
          b.me.fm = Math.max(0, b.me.fm - 3);
          G.mood(s, {ant: 3, tin: 2.5, mun: 1.5, pen: -2});
          return 'O parte din restricții au fost ridicate pentru a reduce tensiunea.';
        }],
        ['Menținem măsurile și sprijinim firmele', M(cost), () => {
          const c = G.me(s);
          G.pay(s, cost, 'soc', 'Sprijin în pandemie');
          c.st = clamp(c.st + 2);
          G.mood(s, {ant: 2, mun: 1.5});
          return `Restricțiile rămân, iar firmele primesc un sprijin de ${M(cost)}.`;
        }],
        ['Păstrăm restricțiile fără compromis', 'Presiunea socială crește', () => {
          const c = G.me(s);
          c.st = clamp(c.st - 4);
          G.mood(s, {ant: -3.5, tin: -3, mun: -2, pen: 1.5});
          return 'Guvernul menține toate măsurile. Protestele continuă în marile orașe.';
        }]
      ]
    };
  }
};
