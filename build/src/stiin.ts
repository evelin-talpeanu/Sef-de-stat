// MODUL stiin.js
import {D, IDS, clamp, sum, hash, rnd, pick, nf, M, pc, N, V, key, rel, addRel, why, near, dist, dateOf, devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import type {GameState, Id, Nums, Ev, StiinState} from './types';

interface TechDef {b: string; n: string; d: string; r: string[]; c: number; tier: number; y: number; e: Nums}
interface EthMod {g: number; st: number; m: Nums}

export const BR = {
  ene: 'Energie',
  med: 'Medicină',
  agr: 'Agricultură',
  dig: 'Digital',
  spa: 'Spațiu',
  arm: 'Armată'
};

export const LV = [
  {n: 'Minim', d: 'Cheltuieli minime, ritm lent.', c: 0, m: 0.6},
  {n: 'Obișnuit', d: 'Finanțare curentă pentru cercetare.', c: 0.05, m: 1.0},
  {n: 'Ridicat', d: 'Mai multe granturi și laboratoare active.', c: 0.15, m: 1.4},
  {n: 'Prioritate națională', d: 'Efort bugetar maxim pentru progres rapid.', c: 0.35, m: 1.85}
];

export const GATE: Record<string, string> = {roi: 'aroi', hiper: 'ahip', laser: 'alas'};

export const TE: Record<string, TechDef> = {
  // Energie
  ebat: {b: 'ene', n: 'Baterii mari de rețea', d: 'Stochează energia solară și eoliană pentru orele de vârf.', r: [], c: 26, tier: 1, y: 2027, e: {g: 0.02, en: 2, co2: 1}},
  erete: {b: 'ene', n: 'Rețele inteligente', d: 'Echilibrează automat consumul și reduce pierderile din rețea.', r: [], c: 28, tier: 1, y: 2027, e: {g: 0.02, inf: -0.02, en: 1.5, co2: 1}},
  esmr: {b: 'ene', n: 'Reactoare mici modulare', d: 'Centrale nucleare compacte, fabricate în serie și mai ușor de extins.', r: ['ebat'], c: 62, tier: 2, y: 2029, e: {g: 0.03, inf: -0.03, en: 3.5, co2: 2}},
  ehid: {b: 'ene', n: 'Hidrogen verde', d: 'Combustibil curat pentru oțelării, chimie și transport greu.', r: ['erete'], c: 58, tier: 2, y: 2028, e: {g: 0.02, en: 2, co2: 1.5}},
  egeo: {b: 'ene', n: 'Foraj geotermal adânc', d: 'Extrage energie continuă din subteran, indiferent de vreme.', r: ['erete'], c: 95, tier: 3, y: 2031, e: {g: 0.02, inf: -0.02, en: 2.5, co2: 1}},
  efuz: {b: 'ene', n: 'Fuziune nucleară', d: 'Energie la scară mare cu combustibil curat și deșeuri reduse.', r: ['esmr', 'sheliu'], c: 310, tier: 5, y: 2046, e: {g: 0.08, inf: -0.08, st: 0.3, rev: 0.08, en: 6, co2: 3}},
  // Medicină
  marn: {b: 'med', n: 'Vaccinuri ARN rapide', d: 'Permite adaptarea rapidă a vaccinurilor în câteva săptămâni.', r: [], c: 26, tier: 1, y: 2027, e: {st: 0.1, med: 3, life: 0.1}},
  mant: {b: 'med', n: 'Antibiotice noi', d: 'Combate bacteriile rezistente din spitale și reduce complicațiile.', r: [], c: 30, tier: 1, y: 2027, e: {med: 3, life: 0.15}},
  mdai: {b: 'med', n: 'Diagnostic cu inteligență artificială', d: 'Depistează mai devreme bolile grave și scade presiunea pe spitale.', r: ['marn', 'dmodel'], c: 88, tier: 3, y: 2029, e: {g: 0.02, rev: 0.02, med: 4, life: 0.15}},
  mgen: {b: 'med', n: 'Terapii genice', d: 'Tratează direct cauzele unor boli ereditare și ale unor cancere.', r: ['marn', 'mant'], c: 115, tier: 3, y: 2030, e: {st: 0.15, med: 5, life: 0.2}},
  morg: {b: 'med', n: 'Organe crescute în laborator', d: 'Scurtează listele de transplant și reduce riscul de respingere.', r: ['mgen'], c: 185, tier: 4, y: 2036, e: {st: 0.25, med: 5, life: 0.25}},
  mlon: {b: 'med', n: 'Tratamente pentru boli ale bătrâneții', d: 'Încetinește degradarea celulară și prelungește anii activi.', r: ['mgen', 'mdai'], c: 270, tier: 5, y: 2044, e: {g: 0.03, st: 0.3, rev: 0.05, med: 5, life: 0.3}},
  // Agricultură
  airi: {b: 'agr', n: 'Irigații de precizie', d: 'Senzori de umiditate care economisesc apă și protejează recolta.', r: [], c: 22, tier: 1, y: 2027, e: {g: 0.02, inf: -0.02, food: 2}},
  asec: {b: 'agr', n: 'Soiuri rezistente la secetă', d: 'Culturi mai sigure în verile fierbinți, cu pierderi mai mici.', r: [], c: 28, tier: 1, y: 2027, e: {g: 0.02, inf: -0.02, st: 0.1, food: 2.5}},
  aimg: {b: 'agr', n: 'Îngrășăminte cu emisii mici', d: 'Păstrează producția agricolă cu un impact climatic mai redus.', r: ['airi'], c: 50, tier: 2, y: 2028, e: {g: 0.01, inf: -0.02, food: 1.5, co2: 1}},
  afer: {b: 'agr', n: 'Ferme verticale', d: 'Produce legume în orașe tot anul, cu puțină apă și fără sol.', r: ['airi', 'erete'], c: 68, tier: 2, y: 2030, e: {inf: -0.02, food: 2, co2: 0.5}},
  apro: {b: 'agr', n: 'Proteine din fermentație', d: 'Alimente bogate în proteine produse industrial, ferite de secetă.', r: ['aimg', 'marn'], c: 96, tier: 3, y: 2032, e: {g: 0.02, inf: -0.03, food: 2, co2: 1}},
  aaut: {b: 'agr', n: 'Agricultură autonomă', d: 'Utilaje fără șofer care lucrează terenul la momentul optim.', r: ['asec', 'drob'], c: 155, tier: 4, y: 2036, e: {g: 0.03, inf: -0.02, rev: 0.02, food: 2}},
  // Digital
  dadm: {b: 'dig', n: 'Administrație digitală completă', d: 'Servicii publice online, birocrație mai mică și încasări mai bune.', r: [], c: 24, tier: 1, y: 2027, e: {g: 0.03, st: 0.2, rev: 0.08}},
  d6g: {b: 'dig', n: 'Rețele 6G', d: 'Legături ultra-rapide pentru industrie, spitale și transport.', r: ['dadm'], c: 58, tier: 2, y: 2029, e: {g: 0.03, rev: 0.03, cyb: 2}},
  dmodel: {b: 'dig', n: 'Modele mari de inteligență artificială', d: 'Automatizează analiza datelor, munca de birou și cercetarea.', r: ['dadm'], c: 60, tier: 2, y: 2027, e: {g: 0.05, rev: 0.04, chip: 3}},
  drob: {b: 'dig', n: 'Roboți în fabrici', d: 'Crește productivitatea industrială chiar și cu mai puțini muncitori.', r: ['dadm'], c: 64, tier: 2, y: 2028, e: {g: 0.05, inf: -0.03, rev: 0.02}},
  dcip: {b: 'dig', n: 'Cipuri sub 2 nanometri', d: 'Procesoare performante și eficiente care reduc dependența de import.', r: ['dmodel'], c: 120, tier: 3, y: 2029, e: {g: 0.05, rev: 0.06, chip: 12}},
  dcua: {b: 'dig', n: 'Calculatoare cuantice', d: 'Rezolvă simulări și calcule imposibile pentru sistemele clasice.', r: ['dcip', 'd6g'], c: 260, tier: 5, y: 2040, e: {g: 0.07, rev: 0.06, chip: 5, cyb: 4}},
  // Spațiu
  srach: {b: 'spa', n: 'Rachete refolosibile', d: 'Scade mult costul lansărilor prin recuperarea treptelor principale.', r: [], c: 34, tier: 1, y: 2027, e: {g: 0.02, rev: 0.02}},
  ssat: {b: 'spa', n: 'Constelații de sateliți', d: 'Oferă comunicații globale, navigație precisă și date meteo continue.', r: ['srach'], c: 56, tier: 2, y: 2027, e: {g: 0.02, st: 0.1, rev: 0.03, cyb: 1}},
  sandoc: {b: 'spa', n: 'Andocare automată', d: 'Permite asamblarea stațiilor și realimentarea navelor pe orbită.', r: ['srach'], c: 64, tier: 2, y: 2028, e: {g: 0.01, rev: 0.01}},
  sviata: {b: 'spa', n: 'Sisteme de viață închise', d: 'Reciclează aerul și apa pentru misiuni lungi departe de Pământ.', r: ['sandoc', 'airi'], c: 110, tier: 3, y: 2032, e: {g: 0.01, st: 0.1, en: 0.5}},
  saselen: {b: 'spa', n: 'Aselenizare grea', d: 'Transportă echipaje și utilaje mari pe suprafața Lunii.', r: ['sandoc', 'sviata'], c: 175, tier: 4, y: 2034, e: {g: 0.02, st: 0.2, rev: 0.02}},
  sgheata: {b: 'spa', n: 'Exploatarea gheții lunare', d: 'Produce apă și combustibil pentru rachete la polii Lunii.', r: ['saselen'], c: 210, tier: 4, y: 2039, e: {g: 0.02, st: 0.15, rev: 0.02}},
  sheliu: {b: 'spa', n: 'Extragerea heliului-3', d: 'Recoltează izotopul necesar reactoarelor comerciale de fuziune.', r: ['sgheata'], c: 295, tier: 5, y: 2045, e: {g: 0.04, st: 0.2, rev: 0.03}},
  // Armată
  acib: {b: 'arm', n: 'Apărare cibernetică', d: 'Protejează rețelele statului și armata de atacuri digitale.', r: [], c: 28, tier: 1, y: 2027, e: {st: 0.1, arm: 0.4, cyb: 10}},
  aroi: {b: 'arm', n: 'Drone în roi', d: 'Grupuri autonome de drone pentru recunoaștere și atac saturat.', r: ['acib'], c: 62, tier: 2, y: 2027, e: {arm: 1.1}},
  aact: {b: 'arm', n: 'Armuri active', d: 'Interceptează proiectilele înainte să lovească blindatele.', r: ['acib'], c: 58, tier: 2, y: 2028, e: {arm: 0.7}},
  ahip: {b: 'arm', n: 'Rachete hipersonice', d: 'Zboară la viteze extreme și pot schimba traiectoria în zbor.', r: ['srach', 'aact'], c: 118, tier: 3, y: 2029, e: {st: 0.1, arm: 1.4}},
  alas: {b: 'arm', n: 'Lasere antiaeriene', d: 'Oprește drone și rachete mici la un cost minim pe lovitură.', r: ['ebat', 'acib'], c: 110, tier: 3, y: 2030, e: {inf: -0.02, arm: 1.0}},
  asenz: {b: 'arm', n: 'Senzori cuantici', d: 'Detectează ținte greu de observat fără a emite semnal propriu.', r: ['dcip', 'ssat'], c: 190, tier: 4, y: 2036, e: {g: 0.01, arm: 0.8, cyb: 3}},
  aint: {b: 'arm', n: 'Rețea militară integrată', d: 'Conectează sateliții, dronele și artileria în timp real.', r: ['aroi', 'd6g'], c: 185, tier: 4, y: 2038, e: {st: 0.1, arm: 0.6, cyb: 3}}
};

const KEYS = Object.keys(TE);
const LEAD = ['USA', 'CHN', 'DEU', 'JPN', 'KOR', 'GBR', 'FRA', 'ISR', 'IND', 'NLD', 'CHE', 'SWE', 'TWN', 'RUS'];
const LEAD_SET = new Set(LEAD);

// Puteri relative pe ramuri ale țărilor fruntașe (0.8..1.5)
const LSTR: Record<Id, Nums> = {
  USA: {ene: 1.2, med: 1.4, agr: 1.1, dig: 1.5, spa: 1.5, arm: 1.5},
  CHN: {ene: 1.4, med: 1.1, agr: 1.2, dig: 1.4, spa: 1.4, arm: 1.4},
  DEU: {ene: 1.3, med: 1.3, agr: 1.1, dig: 1.2, spa: 0.9, arm: 1.0},
  JPN: {ene: 1.2, med: 1.3, agr: 1.0, dig: 1.4, spa: 1.1, arm: 1.0},
  KOR: {ene: 1.1, med: 1.1, agr: 0.9, dig: 1.5, spa: 1.0, arm: 1.2},
  GBR: {ene: 1.2, med: 1.4, agr: 1.0, dig: 1.2, spa: 1.0, arm: 1.2},
  FRA: {ene: 1.4, med: 1.2, agr: 1.2, dig: 1.1, spa: 1.2, arm: 1.3},
  ISR: {ene: 1.0, med: 1.3, agr: 1.3, dig: 1.4, spa: 1.0, arm: 1.5},
  IND: {ene: 1.1, med: 1.2, agr: 1.2, dig: 1.2, spa: 1.3, arm: 1.1},
  NLD: {ene: 1.2, med: 1.2, agr: 1.4, dig: 1.4, spa: 0.8, arm: 0.8},
  CHE: {ene: 1.2, med: 1.5, agr: 1.0, dig: 1.2, spa: 0.8, arm: 0.8},
  SWE: {ene: 1.3, med: 1.2, agr: 1.0, dig: 1.3, spa: 0.9, arm: 1.2},
  TWN: {ene: 1.0, med: 1.1, agr: 0.9, dig: 1.5, spa: 0.8, arm: 1.0},
  RUS: {ene: 1.2, med: 0.9, agr: 1.1, dig: 0.9, spa: 1.3, arm: 1.4}
};

// Tehnologii de pornire plauzibile în 2027 pentru țările fruntașe
const LINIT: Record<Id, string[]> = {
  USA: ['ebat', 'erete', 'marn', 'mant', 'airi', 'asec', 'dadm', 'srach', 'acib', 'dmodel', 'ssat', 'aroi'],
  CHN: ['ebat', 'erete', 'marn', 'airi', 'asec', 'dadm', 'srach', 'acib', 'dmodel', 'ssat', 'aroi'],
  DEU: ['ebat', 'erete', 'marn', 'mant', 'airi', 'dadm', 'acib'],
  JPN: ['ebat', 'erete', 'marn', 'mant', 'airi', 'dadm', 'srach', 'acib'],
  KOR: ['ebat', 'erete', 'marn', 'dadm', 'acib', 'dmodel'],
  GBR: ['ebat', 'erete', 'marn', 'mant', 'airi', 'dadm', 'acib'],
  FRA: ['ebat', 'erete', 'marn', 'mant', 'airi', 'dadm', 'srach', 'acib'],
  ISR: ['erete', 'marn', 'airi', 'asec', 'dadm', 'acib', 'aroi'],
  IND: ['airi', 'asec', 'marn', 'dadm', 'srach'],
  NLD: ['ebat', 'erete', 'marn', 'airi', 'dadm', 'acib'],
  CHE: ['ebat', 'erete', 'marn', 'mant', 'dadm', 'acib'],
  SWE: ['ebat', 'erete', 'marn', 'dadm', 'acib'],
  TWN: ['ebat', 'erete', 'dadm', 'acib', 'dmodel'],
  RUS: ['erete', 'airi', 'srach', 'acib', 'aroi']
};

// unde nota generală a cercetării ascunde câteva centre foarte puternice (estimare)
const TOP: Nums = {CHN: 76, IND: 58, RUS: 62, ISR: 78, KOR: 80, TWN: 78, JPN: 78, DEU: 78};

const OPP_MSG = 'Asta decide guvernul.';
const r3 = (x: number) => Number.isFinite(x) ? +x.toFixed(3) : 0;
const yrOf = (s: GameState) => 2027 + Math.floor((s.m || 0) / 12);
const sanc = (s: GameState, a: Id, b: Id) => !!(s.san?.[a + '>' + b] || s.san?.[b + '>' + a]);
const alive = (s: GameState, id: Id) => !!(id && s.C?.[id] && !s.C[id].dead);

const seedFor = (s: GameState, id: Id) => {
  const o: Nums = {};
  if (LINIT[id]) {
    for (const k of LINIT[id]) if (TE[k]) o[k] = 1;
    return o;
  }
  const dv = devOf(id);
  const gdp = s.C?.[id]?.gdp ?? D[id]?.gdp ?? 0.05;
  if (dv > 75) {
    for (const k of KEYS) {
      const t = TE[k];
      if (t.tier === 1 && (k !== 'srach' || gdp > 220)) o[k] = 1;
    }
  } else if (dv > 60) {
    for (const k of ['erete', 'airi', 'dadm']) if (hash(id + k) > 0.25) o[k] = 1;
    if (dv > 68 && hash(id + 'marn') > 0.35) o.marn = 1;
  } else if (dv > 48) {
    if (hash(id + 'airi') > 0.45) o.airi = 1;
  }
  return o;
};

const shareCount = (st: StiinState | undefined, k: string) => {
  const w = st?.w;
  if (!w) return 0;
  let n = 0;
  for (const id of LEAD) if (w[id]?.[k]) n++;
  return n;
};

const spread = (s: GameState, k: string) => clamp(1 - shareCount(s.st7, k) * 0.055, 0.45, 1);
const isShared = (st: StiinState | undefined, k: string) => !!st?.sh?.some(x => x.k === k);
// partenerul grăbește cercetarea cu 25% până la 50%, după relație (26 abia trece, 85 și peste dă tot)
export const SH_PC = 2;
export const partner = (s: GameState, k: string): Id | null => s.st7?.sh?.find(x => x.k === k)?.i ?? null;
export const boost = (s: GameState, i: Id) => 0.25 + 0.25 * clamp((rel(s, s.me, i) - 25) / 60, 0, 1);

export const effCost = (s: GameState, k: string) => {
  const t = TE[k];
  if (!t) return 1;
  const p = partner(s, k);
  return t.c * spread(s, k) / (p ? 1 + boost(s, p) : 1);
};

export const ensure = (s: GameState): StiinState => {
  let st = s.st7!;
  const fresh = !st || typeof st !== 'object';
  if (fresh) st = s.st7 = {t: {}, q: [], sh: [], w: {}, lic: {}, lv: 1};
  if (!st.t || typeof st.t !== 'object') st.t = {};
  if (!Array.isArray(st.q)) st.q = [];
  if (!Array.isArray(st.sh)) st.sh = [];
  if (!st.w || typeof st.w !== 'object') st.w = {};
  if (!st.lic || typeof st.lic !== 'object') st.lic = {};
  if (!Number.isInteger(st.lv) || st.lv < 0 || st.lv > 3) st.lv = 1;
  if (st.et && typeof st.et !== 'object') delete st.et;

  // Curățare pentru chei necunoscute sau salvări vechi
  for (const k of Object.keys(st.t)) if (!TE[k]) delete st.t[k];
  for (const k of Object.keys(st.lic)) if (!TE[k] || st.t[k] != null) delete st.lic[k];
  st.q = st.q.filter(x => x && TE[x.k] && st.t[x.k] == null).slice(0, 3).map(x => ({k: x.k, p: r3(clamp(Number(x.p) || 0, 0, 1))}));
  st.sh = st.sh.filter(x => x && TE[x.k] && x.i && x.i !== s.me && st.t[x.k] == null);

  // Inițializare țări fruntașe (doar cele 14)
  for (const id of Object.keys(st.w)) if (!LEAD_SET.has(id)) delete st.w[id];
  for (const id of LEAD) {
    if (!st.w[id] || typeof st.w[id] !== 'object') {
      st.w[id] = id === s.me && !fresh ? {} : seedFor(s, id);
    }
  }
  if (fresh && Object.keys(st.t).length === 0) {
    const mine = seedFor(s, s.me);
    for (const k of Object.keys(mine)) st.t[k] = 0;
  }
  if (LEAD_SET.has(s.me)) {
    for (const k of Object.keys(st.t)) st.w[s.me][k] = st.t[k] > 0 ? 2 : 1;
  }
  return st;
};

export const known = (s: GameState, k: string) => !!(s.st7?.t && k in s.st7.t);

export const has = (s: GameState, id: Id, k: string) => {
  if (!TE[k]) return false;
  if (id === s.me) return known(s, k);
  return !!s.st7?.w?.[id]?.[k];
};

export const bon = (s: GameState, field: string) => {
  const t = s.st7?.t;
  if (!t || !field) return 0;
  let tot = 0;
  // ce știa țara în ianuarie 2027 se vede deja în datele ei
  for (const k of Object.keys(t)) {
    if (!(t[k] > 0)) continue;
    const v = TE[k]?.e?.[field];
    if (Number.isFinite(v)) tot += v;
  }
  return r3(tot);
};

export const needs = (s: GameState, k: string) => {
  const t = TE[k];
  if (!t) return 'Tehnologia nu există.';
  if (known(s, k)) return 'Este deja cunoscută.';
  const miss = t.r.filter(req => !known(s, req));
  if (miss.length) return 'Lipsește: ' + miss.map(req => TE[req]?.n || req).join(', ') + '.';
  if (yrOf(s) < t.y) return `Devine fezabilă din ${t.y}.`;
  return '';
};

export const pts = (s: GameState) => {
  const c = G.me(s);
  if (!c || c.dead) return 0;
  const st = s.st7;
  const lv = Number.isInteger(st?.lv) ? clamp(st!.lv, 0, 3) : 1;
  const cer = clamp(Number(c.ix?.cer ?? devOf(s.me) * 0.85) + Math.max(0, (TOP[s.me] || 0) - (c.ix0?.cer ?? 100)), 4, 100);
  const edu = clamp(Number(c.ix?.edu ?? devOf(s.me) * 0.9), 4, 100);
  const gdp = Math.max(0.05, Number(G.gd(s)) || 0.05);
  const sk = clamp(Number(G.min(s, 'edu')?.sk ?? 50), 0, 100);
  const ixF = (cer * 0.65 + edu * 0.35) / 100;
  const gdpF = 0.32 + Math.log10(Math.max(1, gdp)) * 0.25;
  const skF = 0.8 + sk * 0.004;
  const activeSh = st?.sh ? st.sh.filter(x => st!.q?.some(q => q.k === x.k) && alive(s, x.i) && !G.atWar(s, s.me, x.i)).length : 0;
  const pF = 1 + Math.min(3, activeSh) * 0.06;
  const val = (0.1 + 9.8 * Math.pow(ixF, 2.1)) * gdpF * skF * LV[lv].m * pF;
  return r3(Math.max(0.05, val));
};

const ETH_MOD: Record<string, Record<number, EthMod>> = {
  ai: {
    1: {g: -0.02, st: 0.25, m: {cla: 0.05, ant: -0.06}},
    2: {g: 0.02, st: 0.05, m: {}},
    3: {g: 0.05, st: -0.25, m: {ant: 0.06, cla: -0.06, tin: -0.04}}
  },
  gen: {
    1: {g: -0.01, st: 0.2, m: {nat: 0.04, tin: -0.04}},
    2: {g: 0.01, st: 0.05, m: {}},
    3: {g: 0.03, st: -0.2, m: {nat: -0.06, tin: 0.05}}
  }
};

export const eff = (s: GameState) => {
  const st = s.st7;
  if (!st) return {g: 0, inf: 0, st: 0, rev: 0, exp: 0, m: {} as Nums};
  let g = 0, inf = 0, sb = 0, rev = 0;
  const m: Nums = {};
  for (const k of Object.keys(st.t || {})) {
    const e = st.t[k] > 0 && TE[k]?.e;
    if (!e) continue;
    if (e.g) g += e.g;
    if (e.inf) inf += e.inf;
    if (e.st) sb += e.st;
    if (e.rev) rev += e.rev;
  }
  const lv = Number.isInteger(st.lv) ? clamp(st.lv, 0, 3) : 1;
  const exp = LV[lv].c;
  if (st.et) {
    for (const kind of ['ai', 'gen'] as const) {
      const mod = ETH_MOD[kind]?.[st.et[kind]!];
      if (!mod) continue;
      g += mod.g;
      sb += mod.st;
      for (const [gk, dv] of Object.entries(mod.m)) m[gk] = r3((m[gk] || 0) + dv);
    }
  }
  return {
    g: r3(clamp(g, -0.9, 0.9)),
    inf: r3(clamp(inf, -0.6, 0.6)),
    st: r3(clamp(sb, -3, 3)),
    rev: r3(clamp(rev, 0, 0.6)),
    exp: r3(exp),
    m
  };
};

export const aiEff = (s: GameState, id: Id) => {
  const w = s.st7?.w?.[id];
  if (!w || !alive(s, id)) return {g: 0, st: 0};
  let g = 0, st = 0;
  for (const k of Object.keys(w)) {
    const e = w[k] > 1 && TE[k]?.e;
    if (!e) continue;
    if (e.g) g += e.g;
    if (e.st) st += e.st;
  }
  return {
    g: r3(clamp(g * 0.45, 0, 0.35)),
    st: r3(clamp(st * 0.5, 0, 1.5))
  };
};

// ---------- acțiuni ----------
export const startWhy = (s: GameState, k: string) => {
  if (s.op) return OPP_MSG;
  const t = TE[k];
  if (!t) return 'Tehnologia nu există.';
  if (known(s, k)) return 'Este deja cercetată.';
  const st = s.st7;
  if (st?.q?.some(x => x.k === k)) return 'Este deja în lucru.';
  if (st?.lic?.[k] != null) return `Licența ajunge în ${dateOf(st!.lic[k])}.`;
  if ((st?.q?.length || 0) >= 3) return 'Poți cerceta cel mult trei tehnologii odată.';
  const nd = needs(s, k);
  if (nd) return nd;
  if (s.pc < 3) return 'Ai nevoie de 3 capital politic.';
  return '';
};

export const start = (s: GameState, k: string) => {
  const w = startWhy(s, k);
  if (w) return w;
  const st = ensure(s);
  s.pc = clamp(s.pc - 3);
  st.q.push({k, p: 0});
  return `Cercetarea a pornit: ${TE[k].n}.`;
};

export const stop = (s: GameState, k: string) => {
  if (s.op) return OPP_MSG;
  const st = ensure(s);
  const idx = st.q.findIndex(x => x.k === k);
  if (idx < 0) return 'Tehnologia nu este în lucru.';
  st.q.splice(idx, 1);
  const shIdx = st.sh.findIndex(x => x.k === k);
  let extra = '';
  if (shIdx >= 0) {
    const partner = st.sh[shIdx].i;
    st.sh.splice(shIdx, 1);
    if (alive(s, partner)) {
      const o = why(`Ai oprit proiectul comun: ${TE[k].n}`);
      addRel(s, s.me, partner, -4);
      why(o);
      extra = ` Parteneriatul cu ${N(partner)} s-a încheiat.`;
    }
  }
  return `Cercetarea oprită: ${TE[k].n}.${extra}`;
};

export const lvWhy = (s: GameState, l: number | string) => {
  if (s.op) return OPP_MSG;
  const lv = Number(l);
  if (!Number.isInteger(lv) || lv < 0 || lv >= LV.length) return 'Nivel de finanțare invalid.';
  const cur = Number.isInteger(s.st7?.lv) ? s.st7!.lv : 1;
  if (cur === lv) return 'Nivelul este deja activ.';
  if (s.pc < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const setLv = (s: GameState, l: number | string) => {
  const w = lvWhy(s, l);
  if (w) return w;
  const st = ensure(s);
  const lv = Number(l);
  st.lv = lv;
  s.pc = clamp(s.pc - 4);
  return `Finanțarea cercetării trece la ${LV[lv].n.toLowerCase()} (${pc(LV[lv].c, 2)} din PIB pe an).`;
};

const licPrice = (s: GameState, k: string, id: Id) => {
  const t = TE[k];
  const gdp = Math.max(0.05, Number(G.gd(s)) || 0.05);
  const basePct = [0, 0.03, 0.06, 0.11, 0.17, 0.23][t.tier] || 0.06;
  const r = rel(s, s.me, id);
  const relAdj = clamp(1.12 - (r - 15) * 0.0025, 0.85, 1.15);
  const armAdj = t.b === 'arm' ? 1.15 : 1;
  const pct = clamp(basePct * relAdj * armAdj, 0.02, 0.25);
  return +Math.max(0.00005, gdp * pct / 100).toFixed(5);
};

export const licOf = (s: GameState, k: string) => {
  const t = TE[k];
  if (!t || !s.st7?.w || known(s, k)) return [];
  const needRel = t.b === 'arm' ? 45 : 15;
  const out: {i: Id; x: number}[] = [];
  for (const id of LEAD) {
    if (id === s.me || !alive(s, id) || !s.st7.w[id]?.[k]) continue;
    if (G.atWar(s, s.me, id) || sanc(s, s.me, id)) continue;
    if (rel(s, s.me, id) <= needRel) continue;
    out.push({i: id, x: licPrice(s, k, id)});
  }
  return out.sort((a, b) => a.x - b.x);
};

export const buyLicWhy = (s: GameState, k: string, i: Id) => {
  if (s.op) return OPP_MSG;
  const t = TE[k];
  if (!t) return 'Tehnologia nu există.';
  if (known(s, k)) return 'Este deja cunoscută.';
  if (s.st7?.lic?.[k] != null) return `Licența ajunge în ${dateOf(s.st7!.lic[k])}.`;
  if (!licOf(s, k).some(o => o.i === i)) return `${N(i)}: nu oferă această licență acum.`;
  if (s.pc < 4) return 'Ai nevoie de 4 capital politic.';
  return '';
};

export const buyLic = (s: GameState, k: string, i: Id) => {
  const w = buyLicWhy(s, k, i);
  if (w) return w;
  const st = ensure(s);
  const offer = licOf(s, k).find(o => o.i === i)!;
  const price = offer.x;
  G.pay(s, price, 'cer', `Licență: ${TE[k].n}`);
  s.pc = clamp(s.pc - 4);
  st.lic[k] = s.m + 6;
  st.q = st.q.filter(x => x.k !== k);
  st.sh = st.sh.filter(x => x.k !== k);
  const o = why(`Ai cumpărat licență: ${TE[k].n}`);
  addRel(s, s.me, i, 3);
  why(o);
  G.news(s, `Licență tehnologică: ${TE[k].n}`, `Furnizor: ${N(i)}. Cost: ${M(price)}. Aplicare estimată: ${dateOf(s.m + 6)}.`, {me: 1, c: i});
  return `Licența a fost semnată cu ${N(i)} pentru ${M(price)}. Tehnologia ajunge în ${dateOf(s.m + 6)}.`;
};

export const shWith = (s: GameState, k: string) => {
  const t = TE[k];
  if (!t || known(s, k)) return [];
  const myDev = devOf(s.me);
  return IDS.filter(id => {
    if (id === s.me || !alive(s, id) || G.atWar(s, s.me, id) || sanc(s, s.me, id)) return false;
    if (rel(s, s.me, id) <= 25) return false;
    if (Math.abs(devOf(id) - myDev) > 25) return false;
    if (s.st7?.w?.[id]?.[k]) return false;
    return true;
  }).sort((a, b) => rel(s, s.me, b) - rel(s, s.me, a)).slice(0, 6);
};

export const shareWhy = (s: GameState, k: string, i: Id) => {
  if (s.op) return OPP_MSG;
  const t = TE[k];
  if (!t) return 'Tehnologia nu există.';
  if (known(s, k)) return 'Este deja cunoscută.';
  const st = s.st7;
  if (st?.lic?.[k] != null) return `Licența ajunge în ${dateOf(st!.lic[k])}.`;
  if (partner(s, k) === i) return `${N(i)} este deja partenerul tău.`;
  const running = !!st?.q?.some(x => x.k === k);
  if (!running && (st?.q?.length || 0) >= 3) return 'Poți cerceta cel mult trei tehnologii odată.';
  if (!running) {
    const nd = needs(s, k);
    if (nd) return nd;
  }
  if (!shWith(s, k).includes(i)) return `${N(i)}: nu este disponibil ca partener.`;
  if (s.pc < SH_PC) return `Ai nevoie de ${SH_PC} capital politic.`;
  return '';
};

export const share = (s: GameState, k: string, i: Id) => {
  const w = shareWhy(s, k, i);
  if (w) return w;
  const st = ensure(s);
  s.pc = clamp(s.pc - SH_PC);
  if (!st.q.some(x => x.k === k)) st.q.push({k, p: 0});
  const old = partner(s, k);
  st.sh = st.sh.filter(x => x.k !== k);
  st.sh.push({i, k, m: s.m});
  const o = why(`Proiect comun de cercetare: ${TE[k].n}`);
  addRel(s, s.me, i, 4);
  why(o);
  const b = Math.round(boost(s, i) * 100);
  G.news(s, `Cercetare comună: ${TE[k].n}`, `Partener: ${N(i)}${old ? `, în locul ${N(old)}` : ''}. Merge cu ${b}% mai repede, iar tehnologia ajunge la amândouă țările deodată.`, {me: 1, c: i});
  return `${old ? 'Partener schimbat' : 'Proiect comun'}: ${N(i)}. ${TE[k].n} merge cu ${b}% mai repede, cât timp relația rămâne la fel.`;
};

export const unshare = (s: GameState, k: string) => {
  if (s.op) return OPP_MSG;
  const p = partner(s, k);
  if (!p) return 'Nu ai partener pentru tehnologia asta.';
  const st = ensure(s);
  st.sh = st.sh.filter(x => x.k !== k);
  return `${TE[k].n} merge mai departe fără ${N(p)}.`;
};

const techRank = (s: GameState) => {
  const myDone = Object.keys(s.st7?.t || {}).length;
  let r = 1;
  const w = s.st7?.w;
  if (!w) return r;
  for (const id of LEAD) {
    if (id === s.me || !alive(s, id)) continue;
    if (Object.keys(w[id] || {}).length > myDone) r++;
  }
  return r;
};

export const view = (s: GameState) => {
  const st = s.st7;
  const myPts = pts(s);
  const q = st?.q || [];
  const nRun = Math.max(1, q.length);
  const run = q.map(x => {
    const c = effCost(s, x.k);
    const rate = Math.max(0.01, myPts / nRun);
    const rem = Math.max(0, (1 - x.p) * c);
    return {k: x.k, p: r3(x.p), t: Math.max(1, Math.ceil(rem / rate))};
  });
  const br: Record<string, {done: number; all: number}> = {};
  for (const b of Object.keys(BR)) br[b] = {done: 0, all: 0};
  let done = 0;
  const next: string[] = [];
  for (const k of KEYS) {
    const t = TE[k];
    br[t.b].all++;
    if (known(s, k)) {
      br[t.b].done++;
      done++;
    } else if (!q.some(x => x.k === k) && st?.lic?.[k] == null && !needs(s, k)) {
      next.push(k);
    }
  }
  return {pts: myPts, run, done, next, br, rank: techRank(s)};
};

// ---------- finalizare și progres lunar ----------
const someoneHas = (st: StiinState, k: string, skipId: Id | null) => {
  if (skipId !== null && st.t[k] != null) return true;
  for (const id of LEAD) if (id !== skipId && st.w[id]?.[k]) return true;
  return false;
};

const finish = (s: GameState, k: string, fromLic: boolean) => {
  const st = ensure(s);
  const t = TE[k];
  const firstWorld = t.tier >= 4 && !someoneHas(st, k, null);
  st.t[k] = Math.max(1, s.m);
  const c = G.me(s);
  if (t.e.med) { c.ixb ??= {}; c.ixb.san = r3(clamp((c.ixb.san || 0) + t.e.med * 0.35, -40, 40)); }
  if (t.e.arm) c.ma = r3((c.ma || 0) + Math.max(0, G.power(s, s.me)) * 0.012 * t.e.arm);
  if (LEAD_SET.has(s.me)) st.w[s.me][k] = 2;
  st.q = st.q.filter(x => x.k !== k);
  delete st.lic[k];
  const shItems = st.sh.filter(x => x.k === k);
  st.sh = st.sh.filter(x => x.k !== k);
  for (const sh of shItems) {
    if (LEAD_SET.has(sh.i)) st.w[sh.i][k] = 2;
    if (alive(s, sh.i)) {
      const o = why(`Ați finalizat împreună: ${t.n}`);
      addRel(s, s.me, sh.i, 6);
      why(o);
      G.news(s, `${N(sh.i)} are și ea: ${t.n}`, 'Proiectul comun s-a încheiat în aceeași lună pentru amândouă țările.', {me: 1, c: sh.i});
    }
  }
  if (t.tier >= 3) G.mood(s, {tin: 1.5, cla: 1, ant: 1});
  if (t.tier >= 4) s.pc = clamp(s.pc + 3);
  if (fromLic) {
    G.news(s, `Licență aplicată: ${t.n}`, t.d, {me: 1, big: t.tier >= 4 ? 1 : 0});
  } else if (firstWorld) {
    G.news(s, `Premieră mondială: ${N(s.me)} și ${t.n.toLowerCase()}`, t.d, {me: 1, big: 1});
  } else {
    G.news(s, `Cercetare finalizată: ${t.n}`, t.d, {me: 1, big: t.tier >= 4 ? 1 : 0});
  }
};

const stepLeaders = (s: GameState, st: StiinState) => {
  const y = yrOf(s);
  for (const id of LEAD) {
    if (id === s.me || !alive(s, id)) continue;
    const owned = st.w[id];
    const sizeF = clamp(Math.log10(Math.max(10, s.C[id].gdp)) / 4.4, 0.5, 1.08);
    if (rnd(s) > 0.085 * sizeF) continue;
    const avail: string[] = [];
    const weights: number[] = [];
    const str = LSTR[id];
    for (const k of KEYS) {
      if (owned[k]) continue;
      const t = TE[k];
      if (y < t.y) continue;
      if (!t.r.every(req => owned[req])) continue;
      avail.push(k);
      weights.push((str[t.b] || 1) / (0.6 + t.c / 70));
    }
    if (!avail.length) continue;
    let r = rnd(s) * sum(weights);
    let chosen = avail[0];
    for (let i = 0; i < avail.length; i++) {
      r -= weights[i];
      if (r <= 0) {chosen = avail[i]; break;}
    }
    const t = TE[chosen];
    const isFirst = t.tier >= 4 && !someoneHas(st, chosen, id);
    owned[chosen] = 2;
    if (t.e.arm) s.C[id].ma = r3((s.C[id].ma || 0) + Math.max(0, G.power(s, id)) * 0.01 * t.e.arm);
    if (isFirst) {
      G.news(s, `Premieră mondială: ${N(id)}`, `Cercetătorii de acolo au finalizat ${t.n.toLowerCase()}. ${t.d}`, {c: id, big: 1});
    }
  }
};

const pickBuyer = (s: GameState) => {
  const st = s.st7!;
  const done = Object.keys(st.t);
  if (!done.length) return null;
  const cands: [Id, string][] = [];
  for (const k of done) {
    if (TE[k].tier < 2 && done.length > 3) continue;
    for (const id of IDS) {
      if (id === s.me || !alive(s, id) || G.atWar(s, s.me, id) || sanc(s, s.me, id)) continue;
      if (st.w[id]?.[k]) continue;
      if (s.C[id].gdp < 40) continue;
      if (rel(s, s.me, id) < -35) continue;
      if (TE[k].b === 'arm' && rel(s, s.me, id) < 5) continue;
      cands.push([id, k]);
    }
  }
  if (!cands.length) return null;
  const [id, tk] = pick(s, cands);
  const t = TE[tk];
  const base = Math.min(s.C[id].gdp, Math.max(10, G.gd(s))) * (0.0004 + t.tier * 0.00035);
  const x = +Math.max(0.01, Math.min(G.gd(s) * 0.004, base)).toFixed(3);
  return {k: 'stcer', i: id, tk, x};
};

export const step = (s: GameState) => {
  const st = ensure(s);

  // Curățare parteneriate întrerupte
  st.sh = st.sh.filter(x => alive(s, x.i) && !G.atWar(s, s.me, x.i) && !sanc(s, s.me, x.i));

  // Livrări de licențe
  for (const k of Object.keys(st.lic)) {
    if (s.m >= st.lic[k]) finish(s, k, true);
  }

  // Progresul cercetării proprii
  if (st.q.length && !G.me(s).dead) {
    const rate = pts(s) / st.q.length;
    for (const item of st.q.slice()) {
      const c = effCost(s, item.k);
      item.p = r3(item.p + rate / Math.max(1, c));
      if (item.p >= 1) finish(s, item.k, false);
    }
  }

  // Progresul țărilor fruntașe
  stepLeaders(s, st);

  // Evenimente (doar la guvernare și când coada e liberă)
  if (!s.op && s.q.length < 1) {
    if (known(s, 'dmodel') && !s.cd.stet_ai) {
      s.cd.stet_ai = 9999;
      s.q.push({k: 'stetic', t: 'ai'});
    } else if (known(s, 'mgen') && !s.cd.stet_gen) {
      s.cd.stet_gen = 9999;
      s.q.push({k: 'stetic', t: 'gen'});
    } else if ((s.cd.stcer || 0) <= s.m && Object.keys(st.t).length >= 2 && rnd(s) < 0.038) {
      const ev = pickBuyer(s);
      if (ev) {
        s.cd.stcer = s.m + 18;
        s.q.push(ev);
      }
    } else if ((s.cd.stfuga || 0) <= s.m && Object.keys(st.t).length >= 2 && rnd(s) < (st.lv <= 1 ? 0.032 : 0.018)) {
      const dest = LEAD.filter(id => id !== s.me && alive(s, id) && rel(s, s.me, id) > -40);
      if (dest.length) {
        s.cd.stfuga = s.m + 24;
        s.q.push({k: 'stfuga', i: pick(s, dest)});
      }
    }
  }
};

// ---------- cărți de decizie ----------
export const EVS: Record<string, Ev> = {
  stcer: (s, q: {tk: string; i: Id; x?: number}) => {
    const t = TE[q.tk];
    if (!t || !known(s, q.tk) || !alive(s, q.i) || G.atWar(s, s.me, q.i)) return null;
    const x = Number.isFinite(q.x) && q.x! > 0 ? q.x! : +Math.max(0.01, G.gd(s) * 0.0008).toFixed(3);
    const rival = !!(A.W(s, q.i)?.v?.includes(s.me) || rel(s, s.me, q.i) < -15);
    const isArm = t.b === 'arm';
    const note = isArm ? ' Fiind o tehnologie militară, armata lor devine mai puternică.' : rival ? ' Relația dintre voi este rece.' : '';
    return {
      t: `${N(q.i)}: ofertă pentru ${t.n.toLowerCase()}`,
      b: `Cer licența pentru „${t.n}” și oferă ${M(x)}.${note}`,
      r: 'ext',
      a: {pop: 2, teh: 0, dur: 2},
      o: [
        ['Vinzi licența', `${M(x)} în fond, relație +8${isArm ? ', avantaj militar pentru ei' : ''}`, () => {
          const st = ensure(s);
          G.earn(s, x, 'cer', `Vânzare licență: ${t.n}`);
          const o = why(`Ai vândut licența: ${t.n}`);
          addRel(s, s.me, q.i, 8);
          why(o);
          if (LEAD_SET.has(q.i)) st.w[q.i][q.tk] = 2;
          if (isArm) {
            s.C[q.i].ma = (s.C[q.i].ma || 0) + Math.max(0.02, G.power(s, q.i) * 0.035);
            G.mood(s, {nat: -2.5});
          } else if (rival) {
            G.mood(s, {nat: -1.5});
          }
          G.news(s, `Licență vândută: ${t.n}`, `Cumpărător: ${N(q.i)}. Valoare: ${M(x)}.`, {me: 1, c: q.i});
          return `Ai vândut licența către ${N(q.i)} pentru ${M(x)}.`;
        }],
        ['Vinzi versiune simplificată', `${M(x * 0.5)} în fond, risc redus`, () => {
          G.earn(s, x * 0.5, 'cer', `Licență limitată: ${t.n}`);
          const o = why(`Licență limitată: ${t.n}`);
          addRel(s, s.me, q.i, 3);
          why(o);
          return `Ai încasat ${M(x * 0.5)} pentru o variantă fără componentele sensibile.`;
        }],
        ['Refuzi', 'Păstrezi avantajul, relație −6', () => {
          const o = why(`Ai refuzat licența: ${t.n}`);
          addRel(s, s.me, q.i, -6);
          why(o);
          G.mood(s, {nat: 2});
          return `${N(q.i)} ${V(q.i, 'primește', 'primesc')} refuzul. Tehnologia rămâne doar aici.`;
        }]
      ]
    };
  },

  stfuga: (s, q: {i: Id}) => {
    const id = alive(s, q.i) ? q.i : LEAD.find(x => x !== s.me && alive(s, x));
    if (!id) return null;
    const u = G.unit(s);
    const cKeep = u * 2.5;
    const cRet = u * 4;
    return {
      t: 'Oferte din străinătate pentru cercetători',
      b: `O echipă de vârf are oferte de salariu triplu din ${D[id].cap}. Fără o reacție, laboratoarele pierd ritm.`,
      r: 'edu',
      a: {pop: 0, teh: 2, dur: 0},
      o: [
        ['Granturi de retenție', `${M(cKeep)} din fond`, () => {
          const c = G.me(s);
          G.pay(s, cKeep, 'cer', 'Granturi pentru cercetători');
          c.ixb ??= {};
          c.ixb.cer = r3(clamp((c.ixb.cer || 0) + 1.5, -40, 40));
          G.mood(s, {tin: 2});
          return `Echipa rămâne acasă. Cost: ${M(cKeep)}.`;
        }],
        ['Îi lași să plece', 'Fără cheltuieli acum, cercetare mai slabă', () => {
          const c = G.me(s);
          c.ixb ??= {};
          c.ixb.cer = r3(clamp((c.ixb.cer || 0) - 2.2, -40, 40));
          const o = why('Schimb științific neoficial');
          addRel(s, s.me, id, 4);
          why(o);
          return `Cercetătorii pleacă. Relația cu ${N(id)} crește ușor, dar capacitatea internă scade.`;
        }],
        ['Program de întoarcere', `${M(cRet)} și 3 capital politic`, () => {
          const c = G.me(s);
          G.pay(s, cRet, 'cer', 'Program de întoarcere a cercetătorilor');
          s.pc = clamp(s.pc - 3);
          c.ixb ??= {};
          c.ixb.cer = r3(clamp((c.ixb.cer || 0) + 2.5, -40, 40));
          c.ixb.edu = r3(clamp((c.ixb.edu || 0) + 1.0, -40, 40));
          G.mood(s, {tin: 3, cla: 2});
          return `Programul aduce înapoi specialiști și întărește universitățile. Cost: ${M(cRet)}.`;
        }]
      ]
    };
  },

  stetic: (s, q: {t?: string}) => {
    const isAi = q.t !== 'gen';
    const techName = isAi ? TE.dmodel.n : TE.mgen.n;
    return {
      t: isAi ? 'Reguli pentru inteligența artificială' : 'Reguli pentru terapiile genice',
      b: `După „${techName}”, societatea cere un cadru clar. Fiecare variantă are urmări diferite pentru economie și încredere.`,
      r: 'edu',
      a: {pop: 0, teh: 1, dur: 0},
      o: [
        ['Reguli stricte', 'Mai multă siguranță, ritm economic ușor încetinit', () => {
          const st = ensure(s);
          (st.et ??= {})[isAi ? 'ai' : 'gen'] = 1;
          G.mood(s, isAi ? {cla: 2.5, ant: -3} : {nat: 2.5, tin: -2});
          return 'Parlamentul adoptă limite stricte și controale independente.';
        }],
        ['Reguli ușoare', 'Supraveghere minimă, echilibru moderat', () => {
          const st = ensure(s);
          (st.et ??= {})[isAi ? 'ai' : 'gen'] = 2;
          G.mood(s, {cla: 1, ant: 1});
          return 'Guvernul alege standarde de transparență fără blocaje grele.';
        }],
        ['Fără reguli', 'Creștere mai rapidă, tensiuni în societate', () => {
          const st = ensure(s);
          (st.et ??= {})[isAi ? 'ai' : 'gen'] = 3;
          G.mood(s, isAi ? {ant: 3.5, cla: -4, tin: -2} : {tin: 2.5, nat: -4});
          return 'Piața rămâne complet liberă. Dezbaterea publică continuă aprins.';
        }]
      ]
    };
  }
};
