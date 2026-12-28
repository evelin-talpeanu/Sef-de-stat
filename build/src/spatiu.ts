// MODUL spatiu.js
import { D, IDS, clamp, sum, hash, rnd, pick, nf, M, pc, N, V, key, rel, addRel, why, near, dist, dateOf, devOf } from './base';
import * as G from './engine';
import * as A from './ai';
import * as ST from './stiin';
import type {GameState,Id,Month,Nums,NewsOpt,Ev,ModLog,SpatiuSatK,SpatiuMisK,SpatiuModK,SpatiuCoop,SpatiuSat,SpatiuMod,SpatiuBase,SpatiuAi,SpatiuState} from './types';

interface LvDef{n:string;d:string;f:number;p:number}
interface SatDef{n:string;d:string;c:number}
interface SiteDef{k:string;s:string;at:string;n:string;lat:number;lon:number;ice:number;met:number;he:number;sun:number}
interface MisDef{n:string;d:string;t:number;c:number;pc:number;lv:number}
interface ModDef{n:string;d:string;c:number;t:number;r:string|null}

const r3 = (x: number) => Math.round((Number.isFinite(x) ? x : 0) * 1000) / 1000;
const alive = (s: GameState, id: Id | null | undefined): id is Id => !!(id && s?.C?.[id] && !s.C[id].dead);
const knows = (s: GameState, k: string) => !!ST.known?.(s, k);
const hasTech = (s: GameState, id: Id, k: string) => !!ST.has?.(s, id, k);
const gdOf = (s: GameState) => Math.max(0.01, +G.gd(s) || 0.01);
const isPartner = (c: Id | null | undefined): c is 'USA' | 'CHN' => c === 'USA' || c === 'CHN';
const partnerName = (c: Id | null | undefined) => c === 'USA' ? 'Programul Artemis' : c === 'CHN' ? 'Stația Internațională de Cercetare Lunară' : 'program propriu';

export const LV: LvDef[] = [
  { n: 'Fără program', d: 'Nicio cheltuială spațială și nicio lansare proprie.', f: 0, p: 0 },
  { n: 'Sateliți', d: 'Lansări pentru comunicații, observare și recunoaștere.', f: 0.1, p: 0.02 },
  { n: 'Zboruri cu oameni', d: 'Capsule, sonde lunare și andocare automată.', f: 1, p: 0.05 },
  { n: 'Luna', d: 'Aselenizări cu echipaj și întreținerea bazelor lunare.', f: 4, p: 0.1 }
];

export const SA: Record<SpatiuSatK, SatDef> = {
  com: { n: 'Comunicații', d: 'Crește conectivitatea și veniturile comerciale.', c: 0.12 },
  obs: { n: 'Observare', d: 'Scade pierderile din dezastre și sprijină agricultura.', c: 0.15 },
  mil: { n: 'Recunoaștere', d: 'Îmbunătățește pregătirea și informațiile armatei.', c: 0.22 }
};

export const SITES: SiteDef[] = [
  { k: 'sha', s: 'Shackleton', at: 'la craterul Shackleton', n: 'Craterul Shackleton', lat: -89.5, lon: 0, ice: 0.92, met: 0.42, he: 0.18, sun: 0.86 },
  { k: 'ger', s: 'Gerlache', at: 'pe creasta de Gerlache', n: 'Creasta craterului de Gerlache', lat: -88.5, lon: -87, ice: 0.85, met: 0.38, he: 0.16, sun: 0.92 },
  { k: 'mal', s: 'Malapert', at: 'pe muntele Malapert', n: 'Muntele Malapert', lat: -86.0, lon: 2.9, ice: 0.62, met: 0.46, he: 0.22, sun: 0.89 },
  { k: 'cab', s: 'Cabeus', at: 'la craterul Cabeus', n: 'Craterul Cabeus', lat: -84.9, lon: -35.5, ice: 0.96, met: 0.34, he: 0.14, sun: 0.35 },
  { k: 'lin', s: 'Marea Liniștii', at: 'în Marea Liniștii', n: 'Marea Liniștii', lat: 8.5, lon: 31.4, ice: 0.08, met: 0.72, he: 0.94, sun: 0.52 },
  { k: 'fur', s: 'Oceanul Furtunilor', at: 'în Oceanul Furtunilor', n: 'Oceanul Furtunilor', lat: 18.4, lon: -57.4, ice: 0.12, met: 0.84, he: 0.88, sun: 0.54 },
  { k: 'ser', s: 'Marea Serenității', at: 'în Marea Serenității', n: 'Marea Serenității', lat: 28.0, lon: 17.5, ice: 0.06, met: 0.68, he: 0.82, sun: 0.50 },
  { k: 'von', s: 'Von Kármán', at: 'în bazinul Von Kármán', n: 'Bazinul Von Kármán', lat: -44.4, lon: 176.2, ice: 0.38, met: 0.76, he: 0.58, sun: 0.48 }
];

export const MI: Record<SpatiuMisK, MisDef> = {
  son: { n: 'Sondă robotică', d: 'Cercetează locul și dezvăluie datele exacte de gheață, metale și heliu-3.', t: 6, c: 0.8, pc: 3, lv: 2 },
  om: { n: 'Aselenizare cu echipaj', d: 'Trimite astronauți pe Lună și pregătește o bază permanentă.', t: 10, c: 9, pc: 6, lv: 3 },
  baz: { n: 'Construcția bazei', d: 'Ridică primul modul de locuințe și energie pe un loc cercetat.', t: 14, c: 18, pc: 8, lv: 3 }
};

export const MO: Record<SpatiuModK, ModDef> = {
  loc: { n: 'Locuințe', d: 'Mărește capacitatea de echipaj a bazei.', c: 4.4, t: 8, r: null },
  ene: { n: 'Energie', d: 'Panouri solare și stocare pentru toate modulele.', c: 3.6, t: 6, r: null },
  ghe: { n: 'Mină de gheață', d: 'Extrage gheață lunară și reduce costul de aprovizionare.', c: 5.6, t: 10, r: 'sgheata' },
  met: { n: 'Mină de metale', d: 'Extrage titan și metale pentru venituri lunare.', c: 6.4, t: 10, r: null },
  hel: { n: 'Extracție de heliu-3', d: 'Separă heliu-3 pentru vânzare sau fuziune.', c: 9, t: 12, r: 'sheliu' },
  lab: { n: 'Laborator', d: 'Susține cercetarea lunară și prestigiul științific.', c: 5.2, t: 8, r: 'sviata' }
};

const SITE_MAP: Record<string, SiteDef> = Object.fromEntries(SITES.map(x => [x.k, x]));
const SP_POLE = new Set(['sha', 'ger', 'mal', 'cab']);
const CARRIER_BASE: Nums = { USA: 0.08, FRA: 0.11, CHN: 0.09, IND: 0.07, RUS: 0.095, JPN: 0.12 };
const TECH_NAME: Record<string, string> = {
  srach: 'rachete refolosibile',
  ssat: 'constelații de sateliți',
  sandoc: 'andocare automată',
  sviata: 'sisteme de viață închise',
  saselen: 'aselenizare grea',
  sgheata: 'exploatarea gheții lunare',
  sheliu: 'extragerea heliului-3',
  efuz: 'fuziune'
};
const SPACE_POWERS = ['IND', 'JPN', 'FRA', 'DEU', 'GBR', 'RUS', 'CAN', 'ITA'];
const ARTEMIS_START = ['JPN', 'CAN', 'FRA', 'DEU', 'GBR', 'ITA', 'IND', 'AUS', 'KOR'];
const ILRS_START = ['RUS', 'PAK', 'BLR', 'EGY', 'ZAF', 'THA', 'VEN'];
const SAT_CAP = 12;
const MOD_KEYS: SpatiuModK[] = ['loc', 'ene', 'ghe', 'met', 'hel', 'lab'];

const addLog = (sp: SpatiuState | null | undefined, m: Month, t: string) => {
  if (!sp) return;
  sp.log.unshift({ m, t });
  if (sp.log.length > 12) sp.log.length = 12;
};

const worldNews = (s: GameState, sp: SpatiuState, title: string, body: string, o: NewsOpt = {}) => {
  if (o.big || o.me || s.m - (sp.lastN ?? -99) >= 3) {
    G.news(s, title, body, o);
    if (!o.me) sp.lastN = s.m;
  }
};

const mkBase = (id: number, o: Id, site: string, p: Id[], m0: Month, n?: string): SpatiuBase => ({
  id,
  o,
  p: Array.isArray(p) ? p.filter(x => x && x !== o) : [],
  site,
  n: n || `Baza ${SITE_MAP[site]?.s || site}`,
  mod: { loc: 1, ene: 1, ghe: 0, met: 0, hel: 0, lab: 0 },
  c: 4,
  h: 100,
  m0: Math.round(+m0 || 0)
});

const normMod = (mod?: Partial<SpatiuMod> | null): SpatiuMod => {
  const out = {} as SpatiuMod;
  for (const k of MOD_KEYS) out[k] = clamp(Math.round(+(mod?.[k] || 0)), 0, 3);
  return out;
};

const normBase = (b: SpatiuBase): SpatiuBase | null => {
  if (!b || typeof b !== 'object' || !SITE_MAP[b.site] || !b.o) return null;
  const mod = normMod(b.mod);
  const out: SpatiuBase = {
    id: Math.max(1, Math.round(+b.id || 1)),
    o: b.o,
    p: Array.isArray(b.p) ? b.p.filter(x => typeof x === 'string' && x !== b.o).slice(0, 6) : [],
    site: b.site,
    n: typeof b.n === 'string' && b.n ? b.n : `Baza ${SITE_MAP[b.site].s}`,
    mod,
    c: Math.max(0, Math.round(b.c != null ? +b.c : mod.loc * 4)),
    h: r3(clamp(b.h != null ? +b.h : 100, 0, 100)),
    m0: Math.round(+b.m0 || 0)
  };
  if (b.up && MO[b.up.k] && +b.up.t > 0) {
    out.up = {
      k: b.up.k,
      t: Math.max(1, Math.round(+b.up.t)),
      T: Math.max(1, Math.round(+b.up.T || b.up.t)),
      ins: r3(Math.max(0, +b.up.ins || 0))
    };
  }
  if (b.hw) out.hw = 1;
  if (b.safe && typeof b.safe === 'object') {
    out.safe = {};
    for (const k of Object.keys(b.safe)) if (b.safe[k]) out.safe[k] = 1;
  }
  return out;
};

const mkAIProg = (s: GameState, id: Id): SpatiuAi => {
  const omT = id === 'USA'
    ? 12 + Math.floor(rnd(s) * 44)
    : 18 + Math.floor(rnd(s) * 43);
  const bzT = Math.max(omT + 24, 60 + Math.floor(rnd(s) * 61));
  const startP = (id === 'USA' ? ARTEMIS_START : ILRS_START).filter(x => x !== s.me && x !== id && alive(s, x));
  return {
    lv: 3,
    sat: { com: 4, obs: 3, mil: 2 },
    p: startP.slice(0, 6),
    omT,
    bzT,
    nxt: bzT + 14
  };
};

export const ensure = (s: GameState): SpatiuState => {
  const fresh = !s.sp7 || typeof s.sp7 !== 'object';
  const sp = fresh ? (s.sp7 = {} as SpatiuState) : s.sp7!;
  const lead = s.me === 'USA' || s.me === 'CHN';
  const mid = ['RUS', 'FRA', 'JPN', 'IND', 'DEU', 'GBR', 'ITA', 'CAN', 'KOR'].includes(s.me);

  if (sp.lv == null) sp.lv = lead ? 3 : mid ? 1 : 0;
  sp.lv = clamp(Math.round(+sp.lv || 0), 0, 3);

  if (!sp.sat || typeof sp.sat !== 'object') {
    sp.sat = lead ? { com: 4, obs: 3, mil: 2 } : mid ? { com: 2, obs: 1, mil: 0 } : { com: 0, obs: 0, mil: 0 };
  }
  for (const k of ['com', 'obs', 'mil'] as SpatiuSatK[]) sp.sat[k] = clamp(Math.round(+(sp.sat[k] || 0)), 0, SAT_CAP);

  if (!Array.isArray(sp.b)) sp.b = [];
  sp.b = sp.b.map(normBase).filter(Boolean) as SpatiuBase[];

  if (!Array.isArray(sp.ms)) sp.ms = [];
  sp.ms = sp.ms
    .filter(m => m && MI[m.k] && SITE_MAP[m.site] && +m.t > 0)
    .map(m => ({
      k: m.k,
      site: m.site,
      t: Math.max(1, Math.round(+m.t)),
      T: Math.max(1, Math.round(+m.T || MI[m.k].t)),
      p: r3(clamp(+m.p || 0.7, 0.1, 0.99)),
      ins: r3(Math.max(0, +m.ins || 0))
    }));

  if (!sp.w || typeof sp.w !== 'object') sp.w = {};
  for (const id of ['USA', 'CHN']) {
    if (!sp.w[id] || typeof sp.w[id] !== 'object') {
      sp.w[id] = mkAIProg(s, id);
    } else {
      const w = sp.w[id];
      w.lv = clamp(Math.round(w.lv ?? 3), 0, 3);
      if (!Array.isArray(w.p)) w.p = [];
      w.p = w.p.filter(x => typeof x === 'string' && x !== id && D[x]);
      if (!Number.isFinite(+w.omT)) w.omT = 12 + Math.floor(rnd(s) * 49);
      if (!Number.isFinite(+w.bzT)) w.bzT = Math.max(w.omT + 24, 60 + Math.floor(rnd(s) * 61));
      if (!Number.isFinite(+w.nxt)) w.nxt = w.bzT + 14;
    }
  }

  sp.he = r3(Math.max(0, +sp.he || 0));
  if (sp.coop !== 'USA' && sp.coop !== 'CHN' && sp.coop !== 'own') {
    sp.coop = lead ? 'own' : null;
  }
  if (!Array.isArray(sp.log)) sp.log = [];
  sp.log = sp.log.filter(x => x && typeof x.t === 'string').slice(0, 12);
  sp.nid = Math.max(1, Math.round(+sp.nid || 1), ...sp.b.map(b => b.id + 1));

  if (!sp.sv || typeof sp.sv !== 'object') sp.sv = {};
  for (const k of Object.keys(sp.sv)) {
    if (!SITE_MAP[k] || !Array.isArray(sp.sv[k])) delete sp.sv[k];
    else sp.sv[k] = sp.sv[k].filter(x => typeof x === 'string' && D[x]);
  }
  if (!sp.om || typeof sp.om !== 'object') sp.om = {};
  if (!sp.bz || typeof sp.bz !== 'object') sp.bz = {};
  if (sp.law !== 'un' && sp.law !== 'bilat' && sp.law !== 'free') sp.law = null;
  sp.pr = sp.pr ? 1 : 0;
  sp.lastN = Number.isFinite(+sp.lastN) ? Math.round(+sp.lastN) : -99;
  sp.cdAv = Number.isFinite(+sp.cdAv) ? Math.round(+sp.cdAv) : 0;
  sp.cdVec = Number.isFinite(+sp.cdVec) ? Math.round(+sp.cdVec) : 0;
  sp.cdLeg = Number.isFinite(+sp.cdLeg) ? Math.round(+sp.cdLeg) : 0;
  return sp;
};

export const progAnnualCost = (s: GameState, lv: number, coop?: Id | null) => {
  if (!lv || lv <= 0) return 0;
  const L = LV[lv] || LV[0];
  const raw = Math.max(L.f, gdOf(s) * L.p / 100);
  const mult = isPartner(coop) && coop !== s.me ? 0.55 : 1;
  return r3(raw * mult);
};

export const hePrice = (s: GameState) => (knows(s, 'efuz') || hasTech(s, 'USA', 'efuz') || hasTech(s, 'CHN', 'efuz')) ? 0.042 : 0.028;

const hasPartnerTech = (s: GameState, coop: Id | null | undefined, tech: string) => {
  if (!isPartner(coop) || coop === s.me || !alive(s, coop)) return false;
  if (hasTech(s, coop, tech)) return true;
  // Marile programe Artemis / ILRS acoperă tehnicile de bază de zbor lunar până când partenerul le dezvoltă singur.
  // aselenizarea și viața pe Lună vin abia după ce partenerul a ajuns el însuși acolo
  return tech === 'sandoc' || (['saselen', 'sviata'].includes(tech) && s.sp7?.om?.[coop] != null);
};

// programele conduse de Statele Unite și China au deja modulul de aselenizare în lucru
export const lander = (s: GameState) => s.me === 'USA' || s.me === 'CHN' ? Math.max(0, (s.sp7?.w?.[s.me]?.omT ?? 36) - 10) : null;

const canSurvey = (s: GameState, site: string) => {
  const sp = s?.sp7;
  if (!sp) return false;
  const by = sp.sv?.[site] || [];
  if (by.includes(s.me)) return true;
  return !!(isPartner(sp.coop) && by.includes(sp.coop));
};

const sameArea = (a: string, b: string) => a === b || (SP_POLE.has(a) && SP_POLE.has(b));

export const bal = (s: GameState, b: SpatiuBase) => {
  const mod = normMod(b?.mod);
  const site = SITE_MAP[b?.site] || SITES[0];
  const enMade = mod.ene * (6 + Math.round(site.sun * 8));
  const enUsed = mod.loc * 2 + mod.ghe * 4 + mod.met * 5 + mod.hel * 6 + mod.lab * 4;
  const crHave = Math.max(0, Math.min(mod.loc * 4, Math.round(b?.c != null ? +b.c : mod.loc * 4)));
  const crNeed = (mod.loc > 0 ? 2 : 0) + mod.ghe * 2 + mod.met * 2 + mod.hel * 2 + mod.lab * 2;
  const iceMade = r3(mod.ghe * (2 + site.ice * 8));
  const iceUsed = r3(crHave * 0.6 + mod.lab * 1);
  const h = b?.h != null ? +b.h : 100;
  return {
    en: { made: enMade, used: enUsed },
    cr: { have: crHave, need: crNeed },
    ice: { made: iceMade, used: iceUsed },
    ok: enMade >= enUsed && crHave >= crNeed && h > 25
  };
};

const baseSupplyMo = (s: GameState, b: SpatiuBase) => {
  const mod = normMod(b?.mod);
  const nMod = sum(MOD_KEYS, k => mod[k]);
  const B = bal(s, b);
  const iceRatio = clamp(B.ice.made / Math.max(0.1, B.ice.used), 0, 1);
  let cost = (0.18 + nMod * 0.055) * (1 - iceRatio * 0.48);
  if (b?.p?.length > 0) cost *= 0.7;
  if (knows(s, 'srach')) cost *= 0.8;
  return r3(cost);
};

const baseMetRevMo = (s: GameState, b: SpatiuBase) => {
  const mod = normMod(b?.mod);
  const site = SITE_MAP[b?.site] || SITES[0];
  const B = bal(s, b);
  const hf = clamp((b?.h != null ? +b.h : 100) / 100, 0, 1) * (B.ok ? 1 : 0.45);
  return r3(mod.met * (0.045 + site.met * 0.14) * hf);
};

const baseHeProdMo = (s: GameState, b: SpatiuBase) => {
  const mod = normMod(b?.mod);
  const site = SITE_MAP[b?.site] || SITES[0];
  const B = bal(s, b);
  const hf = clamp((b?.h != null ? +b.h : 100) / 100, 0, 1) * (B.ok ? 1 : 0.45);
  return r3(mod.hel * (1.2 + site.he * 5.8) * hf);
};

const ownCarrierOk = (s: GameState) => knows(s, 'srach') && (s?.sp7?.lv || 0) >= 1 && gdOf(s) > 300;

export const carriers = (s: GameState) => {
  const sp = s?.sp7;
  const out: { i: Id; x: number }[] = [];
  for (const id of Object.keys(CARRIER_BASE)) {
    if (id === s.me || !alive(s, id)) continue;
    if (G.atWar(s, s.me, id)) continue;
    if (s.san?.[id + '>' + s.me] || s.san?.[s.me + '>' + id]) continue;
    const r = rel(s, s.me, id);
    if (r < -35) continue;
    let x = CARRIER_BASE[id] * (1 + clamp(-r * 0.004, -0.2, 0.35));
    if (hasTech(s, id, 'srach')) x *= 0.65;
    if (sp?.coop === id) x *= 0.72;
    if (G.same(s, s.me, id, ['UE', 'NATO', 'BRICS'])) x *= 0.9;
    out.push({ i: id, x: r3(x) });
  }
  out.sort((a, b) => a.x - b.x);
  return out;
};

export const lvWhy = (s: GameState, lv: number) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  if (!Number.isInteger(lv) || lv < 0 || lv > 3) return 'Nivel de program invalid.';
  const sp = s?.sp7;
  const cur = sp?.lv || 0;
  if (lv === cur) return 'Programul este deja la acest nivel.';
  if (lv > cur) {
    const pcCost = Math.min(10, (lv - cur) * 4);
    if ((s.pc || 0) < pcCost) return `Ai nevoie de ${nf(pcCost)} capital politic.`;
    const annual = progAnnualCost(s, lv, sp?.coop || null);
    const pct = annual / gdOf(s) * 100;
    const cap = lv === 3 ? 8 : lv === 2 ? 12 : 15;
    if (pct > cap) return `Costul anual ar fi ${M(annual)} (${pc(pct)} din PIB), prea mare pentru buget.`;
  }
  return '';
};

export const setLv = (s: GameState, lv: number) => {
  const y = lvWhy(s, lv);
  if (y) return y;
  const sp = ensure(s);
  const prev = sp.lv;
  sp.lv = lv;
  const annual = progAnnualCost(s, lv, sp.coop);
  if (lv > prev) {
    s.pc = clamp((s.pc || 0) - Math.min(10, (lv - prev) * 4));
    G.mood(s, { tin: lv === 3 ? 2 : 1, cla: lv >= 2 ? 1 : 0.4 });
    const msg = `Programul spațial trece la nivelul ${LV[lv].n} (${M(annual)} pe an).`;
    addLog(sp, s.m, msg);
    if (lv >= 2) G.news(s, `${N(s.me)}: programul spațial intră în etapa ${LV[lv].n}`, `Cost estimat: ${M(annual)} pe an.`, { me: 1, big: lv === 3 ? 1 : 0 });
    return msg;
  }
  const hasBase = sp.b.some(b => b.o === s.me);
  const warn = lv < 3 && hasBase ? ' Bazele lunare rămân fără aprovizionare completă și încep să se degradeze.' : '';
  const msg = `Programul spațial coboară la nivelul ${LV[lv].n}.${warn}`;
  addLog(sp, s.m, msg);
  G.mood(s, { tin: -0.8 });
  return msg;
};

export const joinWhy = (s: GameState, p: Id | null) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  if (p !== 'USA' && p !== 'CHN' && p !== 'own' && p !== null) return 'Opțiune de cooperare invalidă.';
  const cur = s?.sp7?.coop ?? null;
  if (p === cur) return 'Ești deja în această formulă de cooperare.';
  if (isPartner(p)) {
    if (s.me === p) return 'Nu poți intra ca partener în propriul program.';
    if (!alive(s, p)) return `${N(p)}: statul nu mai funcționează.`;
    if (G.atWar(s, s.me, p)) return `Sunteți în război cu ${N(p)}.`;
    if (s.san?.[p + '>' + s.me] || s.san?.[s.me + '>' + p]) return `Există sancțiuni active cu ${N(p)}.`;
    const r = rel(s, s.me, p);
    const need = G.allies(s, s.me).has(p) ? -5 : 5;
    if (r < need) return `Relația cu ${N(p)} e ${nf(r)}; ai nevoie de cel puțin ${nf(need)}.`;
    if ((s.pc || 0) < 5) return 'Ai nevoie de 5 capital politic.';
    return '';
  }
  if ((s.pc || 0) < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const join = (s: GameState, p: Id | null) => {
  const y = joinWhy(s, p);
  if (y) return y;
  const sp = ensure(s);
  const prev = sp.coop;
  const leaving = isPartner(prev);
  sp.coop = p as SpatiuCoop;
  if (leaving) {
    sp.w[prev!].p = sp.w[prev!].p.filter(x => x !== s.me);
    const o = why('Retragere din parteneriatul spațial');
    addRel(s, s.me, prev!, -10);
    why(o);
  }
  if (isPartner(p)) {
    s.pc = clamp((s.pc || 0) - 5);
    if (!sp.w[p].p.includes(s.me)) sp.w[p].p.push(s.me);
    const other = p === 'USA' ? 'CHN' : 'USA';
    const o = why(`Parteneriat spațial cu ${N(p)}`);
    addRel(s, s.me, p, 8);
    if (alive(s, other) && other !== s.me) addRel(s, s.me, other, -6);
    why(o);
    const msg = `Ai aderat la ${partnerName(p)}. Costul și tehnologiile de bază se împart cu ${N(p)}.`;
    addLog(sp, s.m, msg);
    G.news(s, `${N(s.me)}: parteneriat spațial cu ${N(p)}`, `Participă la ${partnerName(p)}.`, { me: 1, c: p });
    return msg;
  }
  s.pc = clamp((s.pc || 0) - 4);
  const msg = leaving
    ? `Te-ai retras din ${partnerName(prev)}. Relația cu ${N(prev!)} a scăzut.`
    : 'Ai ales un program spațial propriu.';
  addLog(sp, s.m, msg);
  return msg;
};

export const pickLaunchInfo = (s: GameState, k: string) => {
  const satCost = SA[k as SpatiuSatK].c * (knows(s, 'ssat') ? 0.75 : 1);
  if (ownCarrierOk(s)) return { own: true, i: s.me, price: 0.045, total: r3(satCost + 0.045) };
  const list = carriers(s);
  if (!list.length) return null;
  const best = list[0];
  return { own: false, i: best.i, price: best.x, total: r3(satCost + best.x) };
};

export const launchWhy = (s: GameState, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  if (!SA[k as SpatiuSatK]) return 'Tip de satelit invalid.';
  const sp = s?.sp7;
  if ((sp?.lv || 0) < 1) return 'Ridică întâi programul la nivelul Sateliți.';
  if ((sp?.sat?.[k as SpatiuSatK] || 0) >= SAT_CAP) return `Ai atins limita de ${nf(SAT_CAP)} sateliți pentru ${SA[k as SpatiuSatK].n.toLowerCase()}.`;
  const info = pickLaunchInfo(s, k);
  if (!info) return 'Nu ai rachetă proprie și niciun lansator străin disponibil.';
  if ((s.fund || 0) < info.total) return `Lansarea costă ${M(info.total)}. Fondul are ${M(s.fund || 0)}.`;
  if ((s.pc || 0) < 2) return 'Ai nevoie de 2 capital politic.';
  return '';
};

export const launch = (s: GameState, k: string) => {
  const y = launchWhy(s, k);
  if (y) return y;
  const sp = ensure(s);
  const info = pickLaunchInfo(s, k)!;
  G.pay(s, info.total, 'cer', `Satelit: ${SA[k as SpatiuSatK].n.toLowerCase()}`);
  s.pc = clamp((s.pc || 0) - 2);
  const p = clamp(0.86 + (info.own ? 0.04 : 0) + (knows(s, 'ssat') ? 0.05 : 0) + (!info.own && rel(s, s.me, info.i) > 20 ? 0.03 : 0) - (sp.lv < 2 ? 0.04 : 0), 0.65, 0.98);
  const by = info.own ? 'racheta proprie' : `lansator oferit de ${N(info.i)}`;
  if (rnd(s) < p) {
    sp.sat[k as SpatiuSatK] = clamp(sp.sat[k as SpatiuSatK] + 1, 0, SAT_CAP);
    if (k === 'mil') G.me(s).rd = clamp((G.me(s).rd || 60) + 1.4, 0, 100);
    if (!info.own) {
      const o = why('Contract de lansare satelitară');
      addRel(s, s.me, info.i, 1);
      why(o);
    }
    const msg = `Satelit de ${SA[k as SpatiuSatK].n.toLowerCase()} pus pe orbită cu ${by} (${M(info.total)}).`;
    addLog(sp, s.m, msg);
    return msg;
  }
  const msg = `Lansarea satelitului de ${SA[k as SpatiuSatK].n.toLowerCase()} a eșuat după decolare. Cost pierdut: ${M(info.total)}.`;
  addLog(sp, s.m, msg);
  return msg;
};

export const odds = (s: GameState, k: string) => {
  if (!MI[k as SpatiuMisK]) return 0;
  const sp = s?.sp7;
  let p = k === 'son' ? 0.78 : k === 'om' ? 0.72 : 0.74;
  if (knows(s, 'srach')) p += 0.04;
  if (knows(s, 'sandoc')) p += 0.05;
  if (k !== 'son' && knows(s, 'sviata')) p += 0.06;
  if (k !== 'son' && knows(s, 'saselen')) p += 0.07;
  if (isPartner(sp?.coop) && sp!.coop !== s.me) p += 0.06;
  if ((sp?.lv || 0) >= 3) p += 0.03;
  if (k !== 'son' && sp?.om?.[s.me] != null) p += 0.05;
  p += clamp(((G.me(s)?.ix?.cer ?? 50) - 50) * 0.0015, -0.05, 0.06);
  return r3(clamp(p, 0.35, 0.96));
};

export const misCost = (s: GameState, k: string) => {
  const m = MI[k as SpatiuMisK];
  const sp = s?.sp7;
  return r3(m.c * (isPartner(sp?.coop) && sp!.coop !== s.me ? 0.65 : 1));
};

export const misWhy = (s: GameState, k: string, site: string) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  const m = MI[k as SpatiuMisK];
  if (!m) return 'Tip de misiune invalid.';
  if (!SITE_MAP[site]) return 'Loc lunar invalid.';
  const sp = s?.sp7;
  if ((sp?.lv || 0) < m.lv) return `Ai nevoie de nivelul ${LV[m.lv].n}.`;
  if ((sp?.ms?.length || 0) >= 2) return 'Ai deja două misiuni în desfășurare.';
  if (sp?.ms?.some(x => x.k === k && x.site === site)) return 'Există deja o misiune identică spre acest loc.';
  const coop = sp?.coop || null;
  if (k === 'son' && lander(s) == null && !knows(s, 'sandoc') && !hasPartnerTech(s, coop, 'sandoc')) {
    return `Ai nevoie de tehnologia „${TECH_NAME.sandoc}” sau de un partener.`;
  }
  if (k === 'om') {
    const ok = (knows(s, 'saselen') || hasPartnerTech(s, coop, 'saselen')) &&
      (knows(s, 'sviata') || hasPartnerTech(s, coop, 'sviata'));
    const L = lander(s);
    if (!ok && L != null && s.m < L) return `Modulul de aselenizare din programul tău e gata în ${dateOf(L)}.`;
    if (!ok && L == null) return `Ai nevoie de „${TECH_NAME.saselen}” și „${TECH_NAME.sviata}”, sau de un partener care a ajuns deja pe Lună.`;
  }
  if (k === 'baz') {
    if (sp?.om?.[s.me] == null) return 'Trebuie să fi reușit măcar o aselenizare cu echipaj.';
    if (lander(s) == null && !(knows(s, 'saselen') && knows(s, 'sviata')) && sp?.bz?.[sp?.coop!] == null) return `Ai nevoie de „${TECH_NAME.saselen}” și „${TECH_NAME.sviata}”, sau de un partener care are deja o bază.`;
    if (!canSurvey(s, site)) return 'Locul trebuie cercetat mai întâi cu o sondă robotică.';
    if (sp?.b?.some(b => b.o === s.me && b.site === site)) return 'Ai deja o bază în acest loc.';
  }
  const cost = misCost(s, k);
  const down = r3(cost * 0.2);
  if ((s.fund || 0) < down) return `Avansul este ${M(down)}. Fondul are ${M(s.fund || 0)}.`;
  if ((s.pc || 0) < m.pc) return `Ai nevoie de ${nf(m.pc)} capital politic.`;
  return '';
};

export const mission = (s: GameState, k: string, site: string) => {
  const y = misWhy(s, k, site);
  if (y) return y;
  const sp = ensure(s);
  const m = MI[k as SpatiuMisK];
  const cost = misCost(s, k);
  const down = r3(cost * 0.2);
  const ins = r3((cost - down) / m.t);
  G.pay(s, down, 'cer', `Misiune lunară: ${m.n.toLowerCase()}`);
  s.pc = clamp((s.pc || 0) - m.pc);
  const p = odds(s, k);
  sp.ms.push({ k: k as SpatiuMisK, site, t: m.t, T: m.t, p, ins });
  const msg = `Misiune lansată: ${m.n.toLowerCase()} spre ${SITE_MAP[site].n} (${nf(m.t)} luni, șansă de reușită ${pc(p * 100, 0)}).`;
  addLog(sp, s.m, msg);
  return msg;
};

export const modCost = (s: GameState, b: SpatiuBase, k: string) => {
  const m = MO[k as SpatiuModK];
  const nextLv = (b?.mod?.[k as SpatiuModK] || 0) + 1;
  return r3(m.c * (1 + (nextLv - 1) * 0.35) * (b?.p?.length ? 0.75 : 1));
};

export const buildWhy = (s: GameState, id: number | string, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  const m = MO[k as SpatiuModK];
  if (!m) return 'Modul invalid.';
  const sp = s?.sp7;
  const b = sp?.b?.find(x => x.id === id);
  if (!b) return 'Baza nu există.';
  if (b.o !== s.me) return 'Poți construi doar la bazele proprii.';
  if ((sp?.lv || 0) < 3) return 'Ridică programul la nivelul Luna pentru lucrări noi.';
  if (b.up) return 'Există deja un modul în construcție la această bază.';
  if ((b.mod[k as SpatiuModK] || 0) >= 3) return `${m.n} este deja la nivelul maxim (3).`;
  if ((b.h ?? 100) < 40) return 'Baza e prea degradată pentru extinderi noi.';
  if (m.r && !knows(s, m.r) && !hasPartnerTech(s, sp?.coop, m.r)) {
    return `Ai nevoie de tehnologia „${TECH_NAME[m.r] || m.r}”.`;
  }
  if (k !== 'loc' && k !== 'ene') {
    const sim = { ...b, mod: { ...b.mod, [k]: (b.mod[k as SpatiuModK] || 0) + 1 } as SpatiuMod };
    const B = bal(s, sim);
    if (B.en.used > B.en.made) return `Nu ajunge energia (${nf(B.en.made)} produsă, ${nf(B.en.used)} necesară). Extinde modulul Energie.`;
    if (B.cr.need > B.cr.have) return `Nu ajunge echipajul (${nf(B.cr.have)} disponibil, ${nf(B.cr.need)} necesar). Extinde modulul Locuințe.`;
  }
  const cost = modCost(s, b, k);
  const down = r3(cost * 0.25);
  if ((s.fund || 0) < down) return `Avansul este ${M(down)}. Fondul are ${M(s.fund || 0)}.`;
  if ((s.pc || 0) < 2) return 'Ai nevoie de 2 capital politic.';
  return '';
};

export const build = (s: GameState, id: number | string, k: string) => {
  const y = buildWhy(s, id, k);
  if (y) return y;
  const sp = ensure(s);
  const b = sp.b.find(x => x.id === id)!;
  const m = MO[k as SpatiuModK];
  const cost = modCost(s, b, k);
  const down = r3(cost * 0.25);
  const ins = r3((cost - down) / m.t);
  G.pay(s, down, 'cer', `Modul lunar: ${m.n.toLowerCase()}`);
  s.pc = clamp((s.pc || 0) - 2);
  b.up = { k: k as SpatiuModK, t: m.t, T: m.t, ins };
  const msg = `Începe construcția: ${m.n} (nivel ${b.mod[k as SpatiuModK] + 1}) la ${b.n}, gata în ${nf(m.t)} luni.`;
  addLog(sp, s.m, msg);
  return msg;
};

export const sellHeWhy = (s: GameState, kg: number | string) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  const q = +kg;
  if (!Number.isFinite(q) || q <= 0) return 'Cantitate invalidă.';
  const have = +(s?.sp7?.he || 0);
  if (have + 1e-6 < q) return `Ai doar ${nf(have, 1)} kg de heliu-3 în stoc.`;
  return '';
};

export const sellHe = (s: GameState, kg: number | string) => {
  const y = sellHeWhy(s, kg);
  if (y) return y;
  const sp = ensure(s);
  const q = Math.min(sp.he, r3(+kg));
  const val = r3(q * hePrice(s));
  sp.he = r3(Math.max(0, sp.he - q));
  G.earn(s, val, 'cer', 'Vânzare heliu-3');
  const msg = `Ai vândut ${nf(q, 1)} kg de heliu-3 pentru ${M(val)}.`;
  addLog(sp, s.m, msg);
  return msg;
};

export const evacWhy = (s: GameState, id: number | string) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  const b = s?.sp7?.b?.find(x => x.id === id);
  if (!b) return 'Baza nu există.';
  if (b.o !== s.me) return 'Poți evacua doar bazele proprii.';
  return '';
};

export const evac = (s: GameState, id: number | string) => {
  const y = evacWhy(s, id);
  if (y) return y;
  const sp = ensure(s);
  const i = sp.b.findIndex(x => x.id === id);
  const b = sp.b[i];
  sp.b.splice(i, 1);
  G.mood(s, { tin: -1.5, cla: -1.2, nat: -1.2 });
  const msg = `${b.n} a fost evacuată. Echipajul s-a întors în siguranță.`;
  addLog(sp, s.m, msg);
  G.news(s, `${N(s.me)}: evacuare de pe Lună`, `${b.n} a fost închisă.`, { me: 1, big: 1 });
  return msg;
};

export const eff = (s: GameState) => {
  const sp = s?.sp7;
  if (!sp || !alive(s, s.me)) return { g: 0, inf: 0, st: 0, rev: 0, exp: 0, m: {} as Nums };
  const gd = gdOf(s);
  const sat = sp.sat || ({} as SpatiuSat);
  const com = clamp(+(sat.com || 0), 0, SAT_CAP);
  const obs = clamp(+(sat.obs || 0), 0, SAT_CAP);
  const mil = clamp(+(sat.mil || 0), 0, SAT_CAP);
  const satMul = knows(s, 'ssat') ? 1.35 : 1;
  const myBases = (sp.b || []).filter(b => b.o === s.me);
  const labs = sum(myBases, b => (b.mod?.lab || 0) * (bal(s, b).ok ? 1 : 0.4));
  const fusOk = knows(s, 'efuz') && (sp.he || 0) > 0.1;

  const g = clamp(
    Math.min(0.18, com * 0.025 * satMul) +
    Math.min(0.14, obs * 0.02 * satMul) +
    Math.min(0.1, labs * 0.025) +
    (fusOk ? 0.08 : 0),
    0, 0.35
  );
  const rev = clamp(Math.min(0.14, com * 0.018 * satMul), 0, 0.55);
  const annualProg = progAnnualCost(s, sp.lv || 0, sp.coop || null);
  const annualBases = (sp.lv || 0) >= 3 ? sum(myBases, b => baseSupplyMo(s, b) * 12) : 0;
  const exp = clamp((annualProg + annualBases) / gd * 100, 0, 25);
  const st = clamp(
    Math.min(0.35, obs * 0.04) +
    Math.min(0.3, mil * 0.035) +
    (sp.om?.[s.me] != null ? 0.25 : 0) +
    Math.min(0.4, myBases.length * 0.25),
    -0.5, 1.2
  );
  const inf = fusOk ? -0.08 : 0;
  const m: Nums = {};
  if (obs > 0) m.fer = r3(Math.min(0.08, obs * 0.01));
  if (sp.om?.[s.me] != null || myBases.length > 0) m.tin = r3(Math.min(0.08, 0.03 + myBases.length * 0.02));
  return { g: r3(g), inf: r3(inf), st: r3(st), rev: r3(rev), exp: r3(exp), m };
};

export const aiEff = (s: GameState, id: Id) => {
  const sp = s?.sp7;
  if (!sp || !id || id === s.me || !alive(s, id)) return { g: 0, st: 0 };
  const ownsBase = sp.b.some(b => b.o === id);
  const landed = sp.om?.[id] != null;
  const partnerWithBase = ['USA', 'CHN'].some(lead => sp.w?.[lead]?.p?.includes(id) && sp.b.some(b => b.o === lead));
  if (!ownsBase && !landed && !partnerWithBase) return { g: 0, st: 0 };
  return {
    g: r3(ownsBase ? 0.12 : landed ? 0.06 : 0.04),
    st: r3(ownsBase ? 0.7 : landed ? 0.35 : 0.2)
  };
};

const stepMissions = (s: GameState, sp: SpatiuState) => {
  for (const m of sp.ms.slice()) {
    if (m.ins > 0) G.owe(s, m.ins, 'cer', `Misiune lunară: ${MI[m.k].n.toLowerCase()}`);
    m.t--;
    if (m.t > 0) continue;
    sp.ms.splice(sp.ms.indexOf(m), 1);
    const site = SITE_MAP[m.site] || SITES[0];
    if (rnd(s) < m.p) {
      if (m.k === 'son') {
        const list = (sp.sv[m.site] ??= []);
        if (!list.includes(s.me)) list.push(s.me);
        const msg = `Sonda a ajuns ${site.at}. Datele exacte de gheață, metale și heliu-3 sunt disponibile.`;
        addLog(sp, s.m, msg);
        G.news(s, `${N(s.me)}: sondă reușită ${site.at}`, `Gheață ${pc(site.ice * 100, 0)}, metale ${pc(site.met * 100, 0)}, heliu-3 ${pc(site.he * 100, 0)}.`, { me: 1 });
      } else if (m.k === 'om') {
        const first = sp.om[s.me] == null;
        if (first) sp.om[s.me] = s.m;
        G.mood(s, { tin: 2.5, cla: 2, nat: 2.5 });
        const msg = `Echipajul a aselenizat ${site.at} și s-a întors în siguranță.`;
        addLog(sp, s.m, msg);
        G.news(s, `${N(s.me)}: aselenizare cu echipaj ${site.at}`, first ? 'Prima misiune cu oameni pe Lună.' : 'Misiunea s-a încheiat fără incidente.', { me: 1, big: first ? 1 : 0 });
        if (first && !sp.pr && !s.op && s.q.length < 1) {
          s.q.push({ k: 'spprim', site: m.site });
        }
      } else if (m.k === 'baz') {
        const p = isPartner(sp.coop) && sp.coop !== s.me ? [sp.coop] : [];
        const b = mkBase(sp.nid++, s.me, m.site, p, s.m);
        sp.b.push(b);
        if (sp.bz[s.me] == null) sp.bz[s.me] = s.m;
        G.mood(s, { tin: 2, cla: 1.5, nat: 2 });
        const msg = `${b.n} este operațională (${b.c} membri de echipaj).`;
        addLog(sp, s.m, msg);
        G.news(s, `${N(s.me)}: bază nouă pe Lună`, `${b.n} a intrat în funcțiune.`, { me: 1, big: 1 });
      }
    } else {
      if (m.k === 'son') {
        const msg = `Legătura cu sonda spre ${site.n} s-a pierdut înainte de coborâre.`;
        addLog(sp, s.m, msg);
        G.news(s, `${N(s.me)}: sondă lunară pierdută`, `Semnalul s-a întrerupt ${site.at}.`, { me: 1 });
      } else {
        const safe = rnd(s) < 0.78;
        G.mood(s, { tin: -2, cla: -1.8, nat: -1.5 });
        s.pc = clamp((s.pc || 0) - 3);
        const body = safe
          ? `O defecțiune tehnică a forțat întoarcerea de urgență. Echipajul este în siguranță.`
          : `Un incident grav pe orbită a pus echipajul în pericol; operațiunea a fost oprită.`;
        addLog(sp, s.m, `Eșec la misiunea spre ${site.n}. ${body}`);
        G.news(s, `${N(s.me)}: misiune lunară oprită`, body, { me: 1, big: 1 });
      }
    }
  }
};

const stepPlayerBases = (s: GameState, sp: SpatiuState) => {
  for (const b of sp.b.slice()) {
    if (b.o !== s.me) continue;
    const site = SITE_MAP[b.site] || SITES[0];
    if (b.up) {
      if (b.up.ins > 0) G.owe(s, b.up.ins, 'cer', `Modul lunar: ${MO[b.up.k].n.toLowerCase()}`);
      b.up.t--;
      if (b.up.t <= 0) {
        const k = b.up.k;
        b.mod[k] = clamp((b.mod[k] || 0) + 1, 0, 3);
        if (k === 'loc') b.c = b.mod.loc * 4;
        b.up = null;
        addLog(sp, s.m, `${b.n}: ${MO[k].n} a ajuns la nivelul ${b.mod[k]}.`);
      }
    }
    const B = bal(s, b);
    const funded = (sp.lv || 0) >= 3;
    if (!funded || !B.ok) {
      b.h = r3(clamp(b.h - (funded ? 2.5 : 5.5), 0, 100));
    } else {
      b.h = r3(clamp(b.h + 2, 0, 100));
      if (b.h > 60) delete b.hw;
    }
    if (b.h <= 0) {
      sp.b.splice(sp.b.indexOf(b), 1);
      G.mood(s, { tin: -2.5, cla: -2, nat: -2 });
      s.pc = clamp((s.pc || 0) - 3);
      addLog(sp, s.m, `${b.n} s-a degradat și a fost evacuată.`);
      G.news(s, `${N(s.me)}: ${b.n} a fost evacuată`, 'Finanțarea sau echilibrul modulului a lipsit prea mult timp.', { me: 1, big: 1 });
      continue;
    }
    if (b.h <= 45 && !b.hw) {
      b.hw = 1;
      G.news(s, `${b.n}: uzură severă (${nf(b.h)}%)`, 'Fără finanțare completă și energie suficientă, baza va trebui evacuată.', { me: 1 });
    }
    const metRev = baseMetRevMo(s, b);
    if (metRev > 0) G.earn(s, metRev, 'cer', `Metale de pe Lună: ${site.n}`);
    const heProd = baseHeProdMo(s, b);
    if (heProd > 0) sp.he = r3(sp.he + heProd);

    const rival = sp.b.find(x => x.o !== s.me && alive(s, x.o));
    if (rival && !s.op && s.q.length < 1 && s.m - (b.m0 || 0) >= 6 && s.m >= (sp.cdAv || 0) && rnd(s) < 0.014) {
      sp.cdAv = s.m + 30;
      s.q.push({ k: 'spavar', bid: b.id, riv: rival.o });
    }
  }
  if (knows(s, 'efuz') && sp.he > 0) {
    sp.he = r3(Math.max(0, sp.he - Math.min(sp.he, 0.8)));
  }
};

const pickAISite = (sp: SpatiuState, id: Id) => {
  const pref = id === 'USA' ? ['sha', 'ger', 'mal', 'lin'] : ['cab', 'von', 'sha', 'fur'];
  const used = new Set(sp.b.map(b => b.site));
  return pref.find(k => !used.has(k)) || pref[0];
};

const stepAI = (s: GameState, sp: SpatiuState) => {
  for (const id of ['USA', 'CHN']) {
    if (id === s.me || !alive(s, id)) continue;
    const w = sp.w[id];
    if (!w) continue;
    if (s.m >= w.omT - 6) {
      const site = pickAISite(sp, id);
      const sv = (sp.sv[site] ??= []);
      if (!sv.includes(id)) sv.push(id);
    }
    if (s.m >= w.omT && sp.om[id] == null) {
      sp.om[id] = s.m;
      worldNews(s, sp, `${N(id)}: aselenizare cu echipaj`, `Prima misiune cu oameni a ${id === 'USA' ? 'programului Artemis' : 'programului lunar ILRS'} a reușit.`, { c: id, big: 1 });
    }
    if (s.m >= w.bzT && sp.bz[id] == null) {
      const site = pickAISite(sp, id);
      const partners = w.p.filter(x => x !== id && alive(s, x)).slice(0, 4);
      const b = mkBase(sp.nid++, id, site, partners, s.m);
      sp.b.push(b);
      sp.bz[id] = s.m;
      w.nxt = s.m + 16;
      worldNews(s, sp, `${N(id)}: prima bază lunară ${SITE_MAP[site].at}`, partners.length ? `Construită împreună cu ${partners.map(N).join(', ')}.` : 'Construită cu forțe proprii.', { c: id, big: 1 });
    }
    const aiBase = sp.b.find(b => b.o === id);
    if (aiBase && s.m >= (w.nxt || 999)) {
      w.nxt = s.m + 15 + Math.floor(rnd(s) * 8);
      const order: SpatiuModK[] = ['ene', 'loc', 'ghe', 'met', 'lab', 'hel'];
      const target = order.find(k => aiBase.mod[k] < 3 && (k === 'loc' || k === 'ene' || (() => {
        const sim = { ...aiBase, mod: { ...aiBase.mod, [k]: aiBase.mod[k] + 1 } as SpatiuMod };
        const B = bal(s, sim);
        return B.en.made >= B.en.used && B.cr.have >= B.cr.need;
      })()));
      if (target) {
        aiBase.mod[target] = clamp(aiBase.mod[target] + 1, 0, 3);
        if (target === 'loc') aiBase.c = aiBase.mod.loc * 4;
      }
      aiBase.h = 100;
    }
  }
  if (s.m % 12 === 6) {
    for (const id of SPACE_POWERS) {
      if (id === s.me || !alive(s, id)) continue;
      if (sp.w.USA.p.includes(id) || sp.w.CHN.p.includes(id)) continue;
      const aw = A.W(s, id);
      if (aw && aw.b < -9) continue;
      const cand = ['USA', 'CHN']
        .filter(l => l !== s.me && alive(s, l) && !G.atWar(s, id, l) && !s.san?.[l + '>' + id] && !s.san?.[id + '>' + l] && rel(s, id, l) > 18)
        .sort((a, b) => rel(s, id, b) - rel(s, id, a))[0];
      if (cand && rnd(s) < 0.14) {
        sp.w[cand].p.push(id);
        worldNews(s, sp, `${N(id)} ${V(id, 'intră', 'intră')} în programul lunar condus de ${N(cand)}`, `Relația dintre cele două țări e la ${nf(rel(s, id, cand), 0)}.`, { c: id });
      }
    }
  }
};

const stepTensions = (s: GameState, sp: SpatiuState) => {
  for (let i = sp.b.length - 1; i >= 0; i--) {
    if (!alive(s, sp.b[i].o)) sp.b.splice(i, 1);
  }
  for (let i = 0; i < sp.b.length; i++) {
    for (let j = i + 1; j < sp.b.length; j++) {
      const a = sp.b[i], b = sp.b[j];
      if (a.o === b.o || !sameArea(a.site, b.site)) continue;
      if (a.o !== s.me && b.o !== s.me) {
        if (s.m % 6 === 0) addRel(s, a.o, b.o, -1.5);
        continue;
      }
      const myB = a.o === s.me ? a : b;
      const othB = a.o === s.me ? b : a;
      if (myB.safe?.[othB.o]) continue;
      if (s.m % 6 === 0) {
        const o = why('Tensiune între baze lunare vecine');
        addRel(s, s.me, othB.o, -1.5);
        why(o);
      }
      if (!s.op && s.q.length < 1 && s.m >= (sp.cdVec || 0) && rnd(s) < 0.25) {
        sp.cdVec = s.m + 24;
        s.q.push({ k: 'spvec', bid: myB.id, cid: othB.o, site: myB.site });
      }
    }
  }
  const hasForeign = sp.b.find(b => b.o !== s.me && alive(s, b.o));
  if (hasForeign && sp.b.length >= 2 && sp.law == null && !s.op && s.q.length < 1 && s.m >= (sp.cdLeg || 0) && rnd(s) < 0.12) {
    sp.cdLeg = s.m + 36;
    s.q.push({ k: 'splege', cid: hasForeign.o, site: hasForeign.site });
  }
};

export const step = (s: GameState) => {
  const sp = ensure(s);
  if (alive(s, s.me)) {
    stepMissions(s, sp);
    stepPlayerBases(s, sp);
    if (sp.sat.mil > 0) {
      G.me(s).rd = clamp((G.me(s).rd || 60) + Math.min(0.15, sp.sat.mil * 0.025), 0, 100);
    }
  }
  stepAI(s, sp);
  stepTensions(s, sp);
};

export const EVS: Record<string, Ev> = {
  spavar: (s, q) => {
    const sp = s?.sp7;
    const b = sp?.b?.find(x => x.id === q?.bid && x.o === s.me);
    const riv: Id | null = q?.riv && alive(s, q.riv) ? q.riv : null;
    if (!b || !riv) return null;
    const rescueCost = r3(Math.min(Math.max(0.2, (s.fund || 0) * 0.8), G.unit(s) * 5));
    return {
      t: 'Avarie gravă la baza lunară',
      b: `La ${b.n} presiunea a scăzut într-un modul și ${nf(b.c)} membri ai echipajului au nevoie de sprijin rapid. O navă trimisă de ${N(riv)} poate ajunge mai devreme decât misiunea ta.`,
      r: 'apa',
      a: { pop: 0, teh: 1, dur: 1 },
      o: [
        ['Acceptă salvarea străină', `${N(riv)}: relația crește, prestigiu ceva mai mic`, () => {
          const o = why('Sprijin la avaria lunară');
          addRel(s, s.me, riv, 7);
          why(o);
          b.h = r3(clamp(b.h - 8, 10, 100));
          G.mood(s, { nat: -1.5, cla: 1 });
          addLog(sp, s.m, `Echipajul de la ${b.n} a fost salvat cu sprijin oferit de ${N(riv)}.`);
          return `Echipajul este în siguranță. Sprijinul oferit de ${N(riv)} a încălzit relația dintre capitale.`;
        }],
        ['Trimite salvare proprie', `Cost: ${M(rescueCost)} din fond`, () => {
          G.pay(s, rescueCost, 'cer', 'Salvare proprie pe Lună');
          b.h = r3(clamp(b.h - 5, 10, 100));
          G.mood(s, { nat: 2.5, tin: 1 });
          s.pc = clamp((s.pc || 0) + 2);
          addLog(sp, s.m, `Misiunea proprie a stabilizat ${b.n} (${M(rescueCost)}).`);
          return `Nava proprie a ajuns la timp. Echipajul este în siguranță, cu un cost de ${M(rescueCost)}.`;
        }],
        ['Intervenție doar cu roboți', 'Fără costuri mari, dar baza suferă avarii', () => {
          b.h = r3(clamp(b.h - 24, 5, 100));
          if (b.up) b.up.t += 3;
          G.mood(s, { tin: -1.5, cla: -1 });
          addLog(sp, s.m, `Avaria de la ${b.n} a fost limitată cu roboți; starea bazei a coborât la ${nf(b.h)}%.`);
          return `Roboții au închis scurgerea, dar starea bazei a coborât la ${nf(b.h)}%.`;
        }]
      ]
    };
  },

  spvec: (s, q) => {
    const sp = s?.sp7;
    const b = sp?.b?.find(x => x.id === q?.bid && x.o === s.me);
    const cid: Id | null = q?.cid && alive(s, q.cid) ? q.cid : null;
    if (!b || !cid) return null;
    const site = SITE_MAP[b.site] || SITES[0];
    return {
      t: 'Vecini noi pe Lună',
      b: `${N(cid)} ${V(cid, 'a instalat', 'au instalat')} o bază la 3 km de ${b.n}, ${site.at}. Regulile de siguranță nu sunt încă scrise.`,
      r: 'ext',
      a: { pop: 2, teh: 1, dur: 2 },
      o: [
        ['Zonă de siguranță comună', 'Reduce tensiunile, costă 2 capital politic', () => {
          s.pc = clamp((s.pc || 0) - 2);
          (b.safe ??= {})[cid] = 1;
          const o = why('Acord de siguranță pe Lună');
          addRel(s, s.me, cid, 5);
          why(o);
          addLog(sp, s.m, `Acord de siguranță cu ${N(cid)} ${site.at}.`);
          return `Cele două echipe schimbă date de trafic și zbor. Relația cu ${N(cid)} a crescut.`;
        }],
        ['Partajare de energie', 'Relație mai bună, 3 capital politic', () => {
          s.pc = clamp((s.pc || 0) - 3);
          (b.safe ??= {})[cid] = 1;
          b.h = r3(clamp(b.h + 6, 0, 100));
          const o = why('Rețea comună de energie pe Lună');
          addRel(s, s.me, cid, 8);
          why(o);
          addLog(sp, s.m, `Rețea electrică comună cu ${N(cid)} ${site.at}.`);
          return `Un cablu comun leagă cele două tabere. Relația cu ${N(cid)} s-a îmbunătățit vizibil.`;
        }],
        ['Protest oficial', 'Îți păstrezi poziția, relația scade', () => {
          const o = why('Protest privind baza lunară vecină');
          addRel(s, s.me, cid, -7);
          why(o);
          G.mood(s, { nat: 2 });
          addLog(sp, s.m, `Protest oficial față de baza instalată de ${N(cid)} ${site.at}.`);
          return `Nota diplomatică a fost transmisă. Relația cu ${N(cid)} a scăzut.`;
        }]
      ]
    };
  },

  splege: (s, q) => {
    const sp = s?.sp7;
    const cid: Id | null = q?.cid && alive(s, q.cid) ? q.cid : null;
    if (!sp || !cid) return null;
    const site = SITE_MAP[q?.site] || SITES[0];
    return {
      t: 'Dreptul asupra resurselor lunare',
      b: `Tratatul din 1967 interzice suveranitatea pe Lună, dar ${N(cid)} revendică exploatarea exclusivă ${site.at}. Marile agenții îți cer poziția.`,
      r: 'ext',
      a: { pop: 2, teh: 0, dur: 2 },
      o: [
        ['Reguli comune la ONU', 'Sprijin multilateral, tensiune cu partea revendicantă', () => {
          sp.law = 'un';
          const o = why('Reguli comune ONU pentru Lună');
          addRel(s, s.me, cid, -4);
          for (const i of ['USA', 'CHN', 'IND', 'JPN', 'FRA', 'DEU']) {
            if (i !== s.me && i !== cid && alive(s, i) && D[i]?.gov === 'dem') addRel(s, s.me, i, 3);
          }
          why(o);
          G.mood(s, { cla: 1.5 });
          addLog(sp, s.m, 'Ai susținut reguli comune ONU pentru resursele lunare.');
          return 'Propunerea de cadru comun la ONU a adunat sprijin diplomatic, dar a răcit discuția cu partea revendicantă.';
        }],
        ['Recunoaștere reciprocă', 'Acord bilateral pragmatic cu fiecare actor', () => {
          sp.law = 'bilat';
          const o = why('Recunoaștere reciprocă a zonelor lunare');
          addRel(s, s.me, cid, 6);
          why(o);
          G.mood(s, { ant: 1.5 });
          addLog(sp, s.m, `Ai acceptat recunoașterea reciprocă a exploatărilor cu ${N(cid)}.`);
          return `Acordul tacit reduce riscul de blocaj și îmbunătățește relația cu ${N(cid)}.`;
        }],
        ['Fiecare pe cont propriu', 'Libertate deplină, relații mai reci cu puterile spațiale', () => {
          sp.law = 'free';
          const o = why('Poziție unilaterală pe Lună');
          for (const i of ['USA', 'CHN', 'FRA', 'JPN']) {
            if (i !== s.me && alive(s, i)) addRel(s, s.me, i, -4);
          }
          why(o);
          G.mood(s, { nat: 2.2 });
          addLog(sp, s.m, 'Ai respins limitarea exploatărilor lunare.');
          return 'Poziția ta a fost aplaudată acasă, dar marile agenții spațiale au răspuns rece.';
        }]
      ]
    };
  },

  spprim: (s, q) => {
    const sp = s?.sp7;
    if (!sp) return null;
    const site = SITE_MAP[q?.site] || SITES[0];
    return {
      t: 'Primele cuvinte pe Lună',
      b: `Primul tău echipaj pășește ${site.at}. Placa lăsată lângă modul va rămâne în toate manualele de istorie.`,
      r: 'cab',
      a: { pop: 1, teh: 2, dur: 1 },
      o: [
        ['Pentru întreaga omenire', 'Imagine bună externă și încredere moderată acasă', () => {
          sp.pr = 1;
          G.mood(s, { tin: 2, cla: 2 });
          const o = why('Mesaj pentru omenire de pe Lună');
          for (const i of ['USA', 'CHN', 'FRA', 'JPN', 'IND']) {
            if (i !== s.me && alive(s, i)) addRel(s, s.me, i, 3);
          }
          why(o);
          addLog(sp, s.m, `Prima placă de ${site.at}: mesaj pentru întreaga omenire.`);
          return 'Mesajul a fost transmis în direct în toată lumea și a adus respect în afară.';
        }],
        ['Pentru țară', 'Entuziasm național și capital politic', () => {
          sp.pr = 1;
          G.mood(s, { nat: 4.5, tin: 1 });
          s.pc = clamp((s.pc || 0) + 4);
          addLog(sp, s.m, `Prima placă de ${site.at}: dedicată țării.`);
          return 'Steagul și inscripția națională au umplut ecranele acasă.';
        }],
        ['Numele inginerilor', 'Recunoaștere pentru echipele tehnice și educație', () => {
          sp.pr = 1;
          G.mood(s, { cla: 2, tin: 1.5 });
          s.pc = clamp((s.pc || 0) + 3);
          G.me(s).ix.cer = clamp((G.me(s).ix.cer || 50) + 0.8, 0, 100);
          addLog(sp, s.m, `Prima placă de ${site.at}: dedicată inginerilor și cercetătorilor.`);
          return 'Numele celor care au proiectat misiunea rămân gravate pe regolitul lunar.';
        }]
      ]
    };
  }
};

const approx = (val: number, seedKey: string) => r3(clamp(val + (hash(seedKey) - 0.5) * 0.28, 0.05, 0.99));

export const view = (s: GameState) => {
  const sp = s?.sp7;
  const lv = sp?.lv || 0;
  const coop = sp?.coop ?? null;
  const sat = {
    com: sp?.sat?.com || 0,
    obs: sp?.sat?.obs || 0,
    mil: sp?.sat?.mil || 0
  };
  const bases = (sp?.b || []).map(b => ({
    ...b,
    p: b.p.slice(),
    mod: { ...b.mod },
    bal: bal(s, b),
    own: b.o === s.me
  }));
  const ownBases = bases.filter(b => b.own);
  const cost = r3(progAnnualCost(s, lv, coop) + (lv >= 3 ? sum(ownBases, b => baseSupplyMo(s, b) * 12) : 0));
  const sites = SITES.map(st => {
    const by = (sp?.sv?.[st.k] || []).slice();
    const known = by.includes(s.me) || (isPartner(coop) && by.includes(coop));
    return {
      ...st,
      ice: known ? st.ice : approx(st.ice, st.k + 'i'),
      met: known ? st.met : approx(st.met, st.k + 'm'),
      he: known ? st.he : approx(st.he, st.k + 'h'),
      known,
      by
    };
  });
  return {
    lv,
    cost,
    sat,
    coop,
    ms: (sp?.ms || []).map(m => ({ k: m.k, site: m.site, t: m.t, T: m.T, p: m.p })),
    b: bases,
    sites,
    race: {
      USA: { om: sp?.om?.USA ?? null, baz: sp?.bz?.USA ?? null },
      CHN: { om: sp?.om?.CHN ?? null, baz: sp?.bz?.CHN ?? null },
      me: { om: sp?.om?.[s.me] ?? null, baz: sp?.bz?.[s.me] ?? null }
    },
    he: r3(sp?.he || 0)
  };
};
