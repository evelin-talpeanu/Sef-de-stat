// Organizații internaționale fondate de tine
import type {GameState,Id,Org,OrgKind,OrgVot,OrgProp} from './types';
// s.og = [{id, n, k, vot, cot, dem, m:[member ids], f, q, h:[{m,t,b}], m0, cd:{}, x:{}}]
import { D, IDS, clamp, sum, rnd, nf, M, pc, N, V, rel, addRel, why, near, dateOf, devOf } from './base';
import * as G from './engine';
import * as A from './ai';

export const KIND:Record<string,{n:string;d:string}> = {
  eco: { n: 'Piață comună', d: 'Comerț liber, reguli comune și un mic impuls pentru creșterea economică.' },
  apa: { n: 'Apărare comună', d: 'Cooperare militară; cu cel puțin 3 membri devine garanție de apărare.' },
  ene: { n: 'Energie', d: 'Rezerve comune, rețele legate și protecție mai bună la scumpiri.' },
  dez: { n: 'Dezvoltare', d: 'Fond comun pentru investiții, burse și sprijinirea membrilor mai mici.' },
};

export const VOT:Record<string,{n:string;d:string}> = {
  una: { n: 'Unanimitate', d: 'Un singur vot împotrivă oprește decizia.' },
  maj: { n: 'Majoritate', d: 'Decizia trece cu mai multe voturi pentru decât împotrivă.' },
  pon: { n: 'Vot după economie', d: 'Votul fiecărui membru cântărește cât PIB-ul lui.' },
};

export const COT = [0.02, 0.05, 0.1, 0.2];

const NEU = new Set(['AUT', 'CHE', 'IRL', 'MLT', 'LIE']);

const GOALS:Record<string,{keys:string[];txt:string}> = {
  eco: { keys: ['com', 'cre'], txt: 'Vrea comerț nou și creștere economică' },
  apa: { keys: ['arm', 'ali'], txt: 'Caută armată mai puternică sau aliați' },
  ene: { keys: ['ene'], txt: 'Are energia printre priorități' },
  dez: { keys: ['dat', 'sta'], txt: 'Caută stabilitate și buget echilibrat' },
};

const DEC:Record<string,{k:string;n:string;d:string;mult:number;rep?:number}[]> = {
  eco: [
    { k: 'vama', n: 'Vamă comună', d: 'Elimină taxele vamale între membri.', mult: 0 },
    { k: 'std', n: 'Standarde comune', d: 'Aliniază regulile economice și ușurează exporturile.', mult: 0 },
    { k: 'plati', n: 'Sistem comun de plăți', d: 'Transferuri mai rapide și presiune mai mică pe prețuri.', mult: 0.5 },
    { k: 'inv_e', n: 'Fond de export', d: 'Sprijin din fondul comun pentru comerțul membrilor.', mult: 0.7 },
  ],
  apa: [
    { k: 'exer', n: 'Exerciții comune', d: 'Crește pregătirea armatei pentru toți membrii.', mult: 0.4 },
    { k: 'achiz', n: 'Achiziții militare comune', d: 'Comenzi grupate finanțate din fondul comun.', mult: 0.8 },
    { k: 'radar', n: 'Rețea de supraveghere', d: 'Schimb rapid de date și avertizare timpurie.', mult: 0.6 },
    { k: 'acad', n: 'Școală comună de ofițeri', d: 'Coordonare mai bună între armatele membre.', mult: 0.3 },
  ],
  ene: [
    { k: 'rez', n: 'Rezervă comună de gaz și curent', d: 'Stoc comun pentru perioadele cu energie scumpă.', mult: 0.7 },
    { k: 'inter', n: 'Interconectări energetice', d: 'Leagă rețelele membrilor pentru siguranță energetică.', mult: 0.9 },
    { k: 'cump', n: 'Achiziții comune de energie', d: 'Negociere în bloc pentru prețuri mai mici.', mult: 0 },
    { k: 'regen', n: 'Program de energie curată', d: 'Investiții comune în capacități noi de producție.', mult: 0.8 },
  ],
  dez: [
    { k: 'fond', n: 'Fond pentru cel mai mic membru', d: 'Sprijin din fondul comun pentru țara membră cu cea mai mică economie.', mult: 0.6, rep: 12 },
    { k: 'burse', n: 'Program comun de burse', d: 'Schimburi de studenți și specialiști între membri.', mult: 0.35 },
    { k: 'infra', n: 'Coridoare de transport', d: 'Drumuri și căi ferate între membri, din fondul comun.', mult: 0.9 },
    { k: 'digit', n: 'Servicii publice digitale', d: 'Platforme digitale comune pentru administrațiile membre.', mult: 0.45 },
  ],
};

// ---------- ajutoare pure ----------
const cleanName = (n?:string) => String(n ?? '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim();
const list = (s:GameState) => (Array.isArray(s?.og) ? s.og : []);
const get = (s:GameState, oid:number|string) => list(s).find(o => o.id === oid || String(o.id) === String(oid)) || null;
const alive = (s:GameState, id:Id|null|undefined):id is Id => !!(id && D[id] && s?.C?.[id] && !s.C[id].dead);
const aliveM = (s:GameState, o:Org|null) => (Array.isArray(o?.m) ? o!.m.filter((id:Id) => alive(s, id)) : []);
const safeGdp = (s:GameState, id:Id) => Math.max(0.01, Number.isFinite(s?.C?.[id]?.gdp) ? s.C[id].gdp : D[id]?.gdp || 0.01);
const safePop = (s:GameState, id:Id) => Math.max(0.01, Number.isFinite(s?.C?.[id]?.pop) ? s.C[id].pop : D[id]?.pop || 0.01);
const gdpCap = (s:GameState, id:Id) => safeGdp(s, id) / safePop(s, id);
const isEU = (s:GameState, id:Id) => !!(s?.bl?.UE && G.same(s, id, id, ['UE']));
const aiW = (s:GameState, id:Id) => (id !== s?.me && s?.ai?.W?.[id]) || null;
const r3 = (x:number) => Math.round(x * 1000) / 1000;
const curM = (s:GameState) => (Number.isFinite(s?.m) ? s.m : 0);
const extSkill = (s:GameState) => (Array.isArray(s?.cab) ? G.min(s, 'ext')?.sk ?? 50 : 50);

const decSpec = (o:Org|null, k:string) => {
  if (!o) return null;
  const spec = (DEC[o.k] || []).find(x => x.k === k);
  if (spec) return spec;
  if (k === 'cot_up') return { k, n: 'Cotizație mai mare', d: 'Ridică contribuția anuală la următoarea treaptă.', mult: 0 };
  if (k === 'cot_dn') return { k, n: 'Cotizație mai mică', d: 'Coboară contribuția anuală la treapta anterioară.', mult: 0 };
  if (k === 'dem_on') return { k, n: 'Doar democrații', d: 'Pe viitor pot adera numai state democratice.', mult: 0 };
  if (k === 'dem_off') return { k, n: 'Acces și pentru non-democrații', d: 'Elimină condiția regimului democratic la aderare.', mult: 0 };
  if (k === 'decl') return { k, n: 'Declarație comună', d: 'Membrii iau poziție împreună față de o țară din afară.', mult: 0 };
  if (k === 'exp') return { k, n: 'Excluderea unui membru', d: 'Supune la vot scoaterea unui stat din organizație.', mult: 0 };
  return null;
};

const propCost = (s:GameState, o:Org, mult:number) => {
  if (!mult) return 0;
  const totGdp = sum(aliveM(s, o), id => safeGdp(s, id));
  const base = Math.max(0.005, totGdp * 0.0005);
  return Math.round(base * mult * 10000) / 10000;
};

const pushH = (o:Org, m:number, t:string, b = '') => {
  if (!Array.isArray(o.h)) o.h = [];
  o.h.unshift({ m, t, b });
  if (o.h.length > 8) o.h.length = 8;
};

const canInv = (s:GameState, o:Org|null, id:Id) => {
  if (!o) return 'Organizația nu există.';
  if (!alive(s, id)) return 'Țara nu mai există ca stat.';
  if (id === s.me) return 'Ești deja membru.';
  if (o.m.includes(id)) return 'E deja în organizație.';
  if (G.atWar(s, s.me, id)) return 'Sunteți în război.';
  if (o.dem && D[id].gov !== 'dem') return 'Statutul cere doar democrații.';
  if (o.k === 'eco' && isEU(s, id)) return 'Face parte deja din Uniunea Europeană.';
  if (o.cd && o.cd[id] > curM(s)) return 'A refuzat recent. Revino din ' + dateOf(o.cd[id]) + '.';
  return '';
};

const avgRelMembers = (s:GameState, o:Org, id:Id) => {
  const others = aliveM(s, o).filter(m => m !== s.me && m !== id);
  if (!others.length) return null;
  return sum(others, m => rel(s, id, m)) / others.length;
};

const poorest = (s:GameState, o:Org) => {
  const M_ = aliveM(s, o);
  if (!M_.length) return null;
  return M_.slice().sort((a, b) => gdpCap(s, a) - gdpCap(s, b))[0];
};

const activeDecs = (s:GameState, o:Org) =>
  Object.keys(o?.x || {}).filter(k => k !== 'fond' || curM(s) - o.x.fond < 24).length;

const relSafe = (s:GameState, a:Id, b:Id, d:number) => {
  if (a === b || !alive(s, a) || !alive(s, b)) return;
  addRel(s, a, b, d);
};

// ---------- exporturi ----------
export const ensure = (s:GameState) => {
  if (!Array.isArray(s.og)) s.og = [];
  for (const o of s.og) {
    if (!KIND[o.k]) o.k = 'eco';
    if (!VOT[o.vot]) o.vot = 'maj';
    if (!COT.includes(+o.cot)) o.cot = COT[1];
    else o.cot = +o.cot;
    o.dem = o.dem ? 1 : 0;
    if (!Array.isArray(o.m)) o.m = alive(s, s.me) ? [s.me] : [];
    if (!Number.isFinite(o.f) || o.f < 0) o.f = 0;
    if (o.q === undefined) o.q = null;
    if (!Array.isArray(o.h)) o.h = [];
    if (!Number.isFinite(o.m0)) o.m0 = curM(s);
    if (!o.cd || typeof o.cd !== 'object') o.cd = {};
    if (!o.x || typeof o.x !== 'object') o.x = {};
  }
  return s.og;
};

export const foundWhy = (s:GameState, o?:{n?:string;k?:string;vot?:string;cot?:number;dem?:number}) => {
  if (s?.op) return 'Ești în opoziție. Nu poți fonda o organizație acum.';
  if (!o || !KIND[o.k!]) return 'Alege tipul organizației.';
  if (o.vot != null && !VOT[o.vot]) return 'Alege regula de vot.';
  if (o.cot != null && !COT.includes(+o.cot)) return 'Alege o cotizație validă.';
  const L = list(s).filter(x => Array.isArray(x.m) && x.m.includes(s.me));
  if (L.length >= 2) return 'Poți conduce cel mult două organizații.';
  if (o.k === 'eco' && G.U.inEU(s)) return 'Ca membru al Uniunii Europene, comerțul se decide la Bruxelles.';
  const nm = cleanName(o.n);
  if (nm.length < 3 || nm.length > 40) return 'Numele trebuie să aibă între 3 și 40 de caractere.';
  if (list(s).some(x => String(x.n || '').toLowerCase() === nm.toLowerCase())) {
    return 'Ai deja o organizație cu acest nume.';
  }
  const havePc = Math.floor(s.pc || 0);
  if (havePc < 15) return `Ai nevoie de 15 capital politic. Ai ${nf(havePc)}.`;
  const fr = G.free(s);
  if (fr < 2) return `Ai nevoie de 2 săptămâni libere luna asta. Ai ${nf(fr)}.`;
  return '';
};

export const found = (s:GameState, { n, k, vot, cot, dem }:{n?:string;k?:OrgKind;vot?:OrgVot;cot?:number;dem?:number} = {}) => {
  ensure(s);
  const w = foundWhy(s, { n, k, vot, cot, dem });
  if (w) return w;
  const nm = cleanName(n);
  const v:OrgVot = VOT[vot!] ? vot! : 'maj';
  const c = COT.includes(+cot!) ? +cot! : COT[1];
  const id = s.og!.reduce((mx, x) => Math.max(mx, +x.id || 0), 0) + 1;
  s.pc = clamp((s.pc || 0) - 15);
  s.ag = (s.ag || 0) + 2;
  const o:Org = {
    id,
    n: nm,
    k: k!,
    vot: v,
    cot: c,
    dem: dem ? 1 : 0,
    m: [s.me],
    f: 0,
    q: null,
    h: [],
    m0: curM(s),
    cd: {},
    x: {},
  };
  pushH(o, curM(s), 'Organizație fondată', `${KIND[k!].n}, vot: ${VOT[v].n.toLowerCase()}, cotizație: ${pc(c, 2)} din PIB pe an.`);
  s.og!.push(o);
  G.mood(s, { nat: -0.5, cla: 1, ant: k === 'eco' ? 1.5 : 0 });
  G.news(s, `${nm}: organizație nouă`, `${N(s.me)} ${V(s.me, 'lansează', 'lansează')} ${KIND[k!].n.toLowerCase()}.`, { me: 1, big: 1 });
  return `Organizația „${nm}” a fost fondată.`;
};

export const invP = (s:GameState, oid:number|string, id:Id) => {
  const o = get(s, oid);
  const plus:string[] = [];
  const minus:string[] = [];
  if (!o) return { p: 0, plus, minus: ['Organizația nu există.'] };
  if (!alive(s, id)) return { p: 0, plus, minus: ['Țara nu mai există ca stat.'] };
  if (o.dem && D[id].gov !== 'dem') return { p: 0, plus, minus: ['Statutul cere doar democrații.'] };
  if (o.k === 'eco' && isEU(s, id)) return { p: 0, plus, minus: ['Membru UE: piața comună e deja acoperită.'] };
  if (G.atWar(s, s.me, id)) return { p: 0, plus, minus: ['Sunteți în război.'] };

  let sc = 0.14;
  const rMe = rel(s, s.me, id);
  sc += (rMe - 5) * 0.0065;
  if (rMe >= 20) plus.push(`Relația voastră: ${nf(rMe)}`);
  else if (rMe < 0) minus.push(`Relația voastră: ${nf(rMe)}`);

  const rMem = avgRelMembers(s, o, id);
  if (rMem != null) {
    sc += (rMem - 5) * 0.004;
    if (rMem >= 20) plus.push(`Relație medie cu membrii: ${nf(rMem)}`);
    else if (rMem < -5) minus.push(`Relație medie cu membrii: ${nf(rMem)}`);
  }

  const w = aiW(s, id);
  const gs:string[] = Array.isArray(w?.g) ? w.g.map((x:{k:string}) => x.k) : [];
  const gSpec = GOALS[o.k];
  if (gSpec && gs.some(k => gSpec.keys.includes(k))) {
    sc += 0.16;
    plus.push(gSpec.txt);
  }

  const bal = Number.isFinite(w?.b) ? w!.b : D[id].bal ?? 0;
  const debt = Number.isFinite(w?.d) ? w!.d : D[id].debt ?? 0;
  if (bal < -6 && o.cot >= 0.1) {
    sc -= 0.18;
    minus.push(`Cotizația de ${pc(o.cot, 2)} din PIB apasă pe un deficit de ${pc(-bal)}`);
  } else if (bal < -4 && o.cot >= 0.1) {
    sc -= 0.1;
    minus.push(`Deficitul e de ${pc(-bal)}, iar cotizația de ${pc(o.cot, 2)} din PIB`);
  } else if (debt > 95 && o.cot >= 0.2) {
    sc -= 0.14;
    minus.push(`Datoria e de ${pc(debt, 0)} din PIB, cotizația de ${pc(o.cot, 2)}`);
  } else if (o.cot <= 0.05 && bal >= -1) {
    sc += 0.05;
    plus.push(`Cotizație mică: ${pc(o.cot, 2)} din PIB pe an`);
  }

  if (o.k === 'dez' && gdpCap(s, id) < gdpCap(s, s.me) * 0.75) {
    sc += 0.1;
    plus.push('Ar câștiga din fondul de dezvoltare');
  }

  const rivals = (Array.isArray(w?.v) ? w.v as Id[] : []).filter(v => alive(s, v) && o.m.includes(v));
  const sanHit = o.m.find(m => alive(s, m) && (s.san?.[id + '>' + m] || s.san?.[m + '>' + id]));
  if (rivals.length) {
    sc -= 0.35 + (rivals.length > 1 ? 0.1 : 0);
    minus.push(`Rival în organizație: ${N(rivals[0])} (relație ${nf(rel(s, id, rivals[0]))})`);
  } else if (sanHit) {
    sc -= 0.28;
    minus.push(`Sancțiuni reciproce cu un membru: ${N(sanHit)}`);
  }

  const ecoRatio = safeGdp(s, s.me) / safeGdp(s, id);
  if (o.k === 'eco' || o.k === 'dez') {
    if (ecoRatio >= 1.5) {
      sc += clamp(Math.log10(ecoRatio) * 0.1, 0.02, 0.14);
      plus.push(`Economia ta e de ${nf(ecoRatio, ecoRatio < 10 ? 1 : 0)} ori mai mare`);
    } else if (ecoRatio <= 0.2) {
      sc -= 0.08;
      minus.push(`Economia lor e de ${nf(1 / ecoRatio, 1)} ori mai mare decât a ta`);
    }
  }

  const powRatio = G.power(s, s.me) / Math.max(0.02, G.power(s, id));
  if (o.k === 'apa') {
    if (NEU.has(id)) {
      sc -= 0.55;
      minus.push('Țară neutră militar');
    }
    if (powRatio >= 1.4) {
      sc += clamp(Math.log2(powRatio) * 0.045, 0.03, 0.15);
      plus.push(`Puterea ta militară e de ${nf(powRatio, powRatio < 10 ? 1 : 0)} ori mai mare`);
    } else if (powRatio <= 0.35) {
      sc -= 0.1;
      minus.push(`Puterea lor militară e de ${nf(1 / powRatio, 1)} ori mai mare decât a ta`);
    }
  }

  if (near(s.me, id)) {
    sc += 0.09;
    plus.push('Vecin sau țară apropiată');
  }
  if (D[id].gov === D[s.me].gov) {
    sc += 0.04;
    plus.push('Același tip de regim');
  }

  const myO = s.ori && A.OR?.[s.ori];
  const thO = w?.o && A.OR?.[w.o];
  if (myO && thO) {
    const vd = Math.hypot(myO.e - thO.e, myO.l - thO.l);
    if (vd < 0.55) {
      sc += 0.05;
      plus.push('Orientări politice apropiate');
    } else if (vd > 1.35) {
      sc -= 0.06;
      minus.push('Orientări politice îndepărtate');
    }
  }

  sc += (extSkill(s) - 50) * 0.002;
  return { p: r3(clamp(sc, 0.02, 0.95)), plus, minus };
};

export const cand = (s:GameState, oid:number|string) => {
  const o = get(s, oid);
  if (!o) return [];
  const L = [];
  for (const id of IDS) {
    if (canInv(s, o, id)) continue;
    const r = invP(s, oid, id);
    const w = (r.p >= 0.35 ? r.plus[0] : r.minus[0]) || r.plus[0] || `Relația voastră: ${nf(rel(s, s.me, id))}`;
    L.push({ i: id, p: r.p, w, nr: near(s.me, id) ? 1 : 0, rl: rel(s, s.me, id) });
  }
  return L.sort((a, b) => b.p - a.p || b.nr - a.nr || b.rl - a.rl).slice(0, 12).map(({ i, p, w }) => ({ i, p, w }));
};

export const invite = (s:GameState, oid:number|string, id:Id) => {
  ensure(s);
  if (s.op) return 'Ești în opoziție.';
  const o = get(s, oid);
  const bad = canInv(s, o, id);
  if (bad) return bad;
  if (G.free(s) < 1) return 'Agenda e plină luna asta.';
  const { p } = invP(s, oid, id);
  s.ag = (s.ag || 0) + 1;
  if (rnd(s) < p) {
    o!.m.push(id);
    const prev = why('A aderat la ' + o!.n);
    try {
      relSafe(s, s.me, id, 8);
      for (const m of aliveM(s, o)) if (m !== s.me && m !== id) relSafe(s, id, m, 3);
    } finally {
      why(prev);
    }
    pushH(o!, curM(s), `${N(id)} ${V(id, 'aderă', 'aderă')}`, `Șansă la invitație: ${pc(p * 100, 0)}.`);
    G.news(s, `${o!.n}: ${N(id)} ${V(id, 'intră', 'intră')}`, `Organizația are acum ${nf(aliveM(s, o).length)} membri.`, { me: 1, c: id });
    return `${N(id)} ${V(id, 'a acceptat', 'au acceptat')} invitația în „${o!.n}”.`;
  }
  o!.cd[id] = curM(s) + 10;
  const prev = why('A refuzat ' + o!.n);
  try {
    relSafe(s, s.me, id, -2);
  } finally {
    why(prev);
  }
  pushH(o!, curM(s), `${N(id)} ${V(id, 'refuză', 'refuză')} invitația`, `Următoarea invitație posibilă: ${dateOf(o!.cd[id])}.`);
  return `${N(id)} ${V(id, 'refuză', 'refuză')} invitația. Mai poți încerca din ${dateOf(o!.cd[id])}.`;
};

export const props = (s:GameState, oid:number|string) => {
  const o = get(s, oid);
  if (!o || o.q) return [];
  const L = [];
  for (const x of DEC[o.k] || []) {
    const prev = o.x?.[x.k];
    if (prev != null && (!x.rep || curM(s) - prev < x.rep)) continue;
    L.push({ k: x.k, n: x.n, d: x.d, cost: propCost(s, o, x.mult) });
  }
  const ci = COT.indexOf(o.cot);
  if (ci >= 0 && ci < COT.length - 1) {
    L.push({ k: 'cot_up', n: `Crește cotizația la ${pc(COT[ci + 1], 2)} din PIB pe an`, d: 'Mai mulți bani în fondul comun, nemulțumire la statele cu deficit.', cost: 0 });
  }
  if (ci > 0) {
    L.push({ k: 'cot_dn', n: `Scade cotizația la ${pc(COT[ci - 1], 2)} din PIB pe an`, d: 'Ușurează bugetele membrilor, dar fondul crește mai încet.', cost: 0 });
  }
  if (o.dem) {
    L.push({ k: 'dem_off', n: 'Primește și non-democrații', d: 'Elimină condiția regimului democratic pentru invitații noi.', cost: 0 });
  } else {
    L.push({ k: 'dem_on', n: 'Primește doar democrații', d: 'Noii membri vor trebui să fie democrații.', cost: 0 });
  }
  if (IDS.some(id => alive(s, id) && !o.m.includes(id))) {
    L.push({ k: 'decl', n: 'Declarație comună', d: 'Membrii iau poziție împreună față de o țară din afară.', cost: 0 });
  }
  if (aliveM(s, o).some((id:Id) => id !== s.me)) {
    L.push({ k: 'exp', n: 'Excluderea unui membru', d: 'Supune la vot scoaterea unui stat din organizație.', cost: 0 });
  }
  return L;
};

export const propose = (s:GameState, oid:number|string, k:string, T?:Id|null) => {
  ensure(s);
  if (s.op) return 'Ești în opoziție.';
  const o = get(s, oid);
  if (!o) return 'Organizația nu există.';
  if (o.q) return `Există deja o propunere la vot pentru ${dateOf(o.q.m)}.`;
  if (G.free(s) < 1) return 'Agenda e plină luna asta.';
  const pr = props(s, oid).find(x => x.k === k);
  if (!pr) return 'Propunerea nu e disponibilă acum.';
  if (k === 'decl') {
    if (T === s.me) return 'Nu poți propune o declarație împotriva propriei țări.';
    if (!alive(s, T)) return 'Alege o țară validă.';
    if (o.m.includes(T)) return 'Țara vizată e deja în organizație.';
  }
  if (k === 'exp') {
    if (T === s.me) return 'Folosește părăsirea organizației pentru a ieși tu.';
    if (!o.m.includes(T!) || !alive(s, T)) return 'Alege un membru activ al organizației.';
  }
  if (pr.cost > 0 && o.f < pr.cost) {
    return `Fondul comun are ${M(o.f)}, dar propunerea cere ${M(pr.cost)}.`;
  }
  s.ag = (s.ag || 0) + 1;
  o.q = { k, T: T || null, m: curM(s) + 1 };
  const extra = T ? `: ${N(T)}` : '';
  return `Propunerea „${pr.n}${extra}” intră la vot în ${dateOf(o.q.m)}.`;
};

const voteOne = (s:GameState, o:Org, id:Id, q:OrgProp, cost:number, poorId:Id|null) => {
  if (id === s.me) return { v: 1, w: 'Inițiatorul propunerii' };
  const w = aiW(s, id);
  const rMe = rel(s, s.me, id);
  const bal = Number.isFinite(w?.b) ? w!.b : D[id].bal ?? 0;
  const debt = Number.isFinite(w?.d) ? w!.d : D[id].debt ?? 0;
  const gs:string[] = Array.isArray(w?.g) ? w.g.map((x:{k:string}) => x.k) : [];
  const k = q.k;
  const T = q.T;

  if (k === 'exp' && id === T) return { v: -1, w: 'Vizează propria excludere' };

  let sc = (rMe - 5) * 0.014;
  let whyTxt = `Relația cu ${N(s.me)}: ${nf(rMe)}`;

  if (k === 'cot_up') {
    if (bal < -4 || debt > 90) {
      sc -= 0.9;
      whyTxt = `Deficit ${pc(Math.max(0, -bal))}, datorie ${pc(debt, 0)} din PIB`;
    } else {
      sc -= 0.28;
      whyTxt = 'Nu dorește contribuții mai mari';
    }
  } else if (k === 'cot_dn') {
    if (bal < -3 || debt > 85) {
      sc += 0.8;
      whyTxt = `Deficit de ${pc(Math.max(0, -bal))} din PIB`;
    } else {
      sc += 0.2;
      whyTxt = 'Păstrează bani la bugetul național';
    }
  } else if (k === 'dem_on') {
    if (D[id].gov === 'dem') {
      sc += 0.5;
      whyTxt = 'Regim democratic';
    } else {
      sc -= 0.75;
      whyTxt = 'Nu e o democrație';
    }
  } else if (k === 'dem_off') {
    if (D[id].gov === 'dem') {
      sc -= 0.35;
      whyTxt = 'Preferă criterii democratice';
    } else {
      sc += 0.55;
      whyTxt = 'Susține deschiderea către toate regimurile';
    }
  } else if (k === 'decl' && T && alive(s, T)) {
    const rT = rel(s, id, T);
    if (G.allies(s, id).has(T)) {
      sc -= 1.4;
      whyTxt = `Aliat militar: ${N(T)}`;
    } else if ((w?.v || []).includes(T)) {
      sc += 0.95;
      whyTxt = `Rival declarat: ${N(T)} (${nf(rT)})`;
    } else if (rT < -20) {
      sc += 0.65;
      whyTxt = `Relația cu ${N(T)}: ${nf(rT)}`;
    } else if (rT > 25) {
      sc -= 0.8;
      whyTxt = `Relație bună cu ${N(T)}: ${nf(rT)}`;
    } else {
      sc -= 0.1;
      whyTxt = `Relație neutră cu ${N(T)}: ${nf(rT)}`;
    }
  } else if (k === 'exp' && T && alive(s, T)) {
    const rT = rel(s, id, T);
    if ((w?.v || []).includes(T)) {
      sc += 0.9;
      whyTxt = `Rival declarat: ${N(T)} (${nf(rT)})`;
    } else if (rT < -20) {
      sc += 0.55;
      whyTxt = `Relația cu ${N(T)}: ${nf(rT)}`;
    } else if (rT > 30) {
      sc -= 0.75;
      whyTxt = `Relație bună cu ${N(T)}: ${nf(rT)}`;
    } else {
      sc -= 0.05;
      whyTxt = `Relația cu ${N(T)}: ${nf(rT)}`;
    }
  } else {
    const gSpec = GOALS[o.k];
    if (gSpec && gs.some(x => gSpec.keys.includes(x))) {
      sc += 0.45;
      whyTxt = gSpec.txt;
    }
    if (k === 'fond') {
      if (id === poorId) {
        sc += 0.9;
        whyTxt = 'Beneficiarul principal al fondului';
      } else if (bal < -5) {
        sc -= 0.25;
        whyTxt = `Deficit de ${pc(-bal)} din PIB`;
      }
    }
    if (o.k === 'apa' && NEU.has(id) && ['exer', 'achiz', 'radar'].includes(k)) {
      sc -= 0.45;
      whyTxt = 'Reținut față de acțiuni militare comune';
    }
    if (cost > 0 && o.cot >= 0.1 && bal < -5 && k !== 'fond') {
      sc -= 0.2;
      whyTxt = `Atent la cheltuieli (deficit ${pc(-bal)})`;
    }
  }

  const v = sc >= 0.15 ? 1 : sc <= -0.15 ? -1 : 0;
  return { v, w: whyTxt };
};

export const tally = (s:GameState, oid:number|string) => {
  const o = get(s, oid);
  if (!o || !o.q) return { L: [], ok: false, y: 0, n: 0 };
  const M_ = aliveM(s, o);
  const spec = decSpec(o, o.q.k);
  const cost = propCost(s, o, spec?.mult || 0);
  const poorId = poorest(s, o);
  const L = M_.map((id:Id) => ({ i: id, ...voteOne(s, o, id, o.q!, cost, poorId) }));

  if (o.vot === 'pon') {
    const y = r3(sum(L.filter(x => x.v === 1), x => safeGdp(s, x.i)));
    const n = r3(sum(L.filter(x => x.v === -1), x => safeGdp(s, x.i)));
    return { L, ok: y > n, y, n };
  }
  const y = L.filter(x => x.v === 1).length;
  const n = L.filter(x => x.v === -1).length;
  const ok = o.vot === 'una' ? n === 0 && y > 0 : y > n;
  return { L, ok, y, n };
};

export const step = (s:GameState) => {
  ensure(s);
  const mNow = curM(s);
  for (const o of s.og!.slice()) {
    let newsT:string|null = null;
    let newsB = '';
    let newsC:Id|null = null;

    // 1. elimină statele care nu mai există
    o.m = o.m.filter((id:Id) => id === s.me ? alive(s, id) : alive(s, id));
    if (o.q?.T && !alive(s, o.q.T)) {
      pushH(o, mNow, 'Propunere retrasă', 'Țara vizată nu mai există ca stat.');
      o.q = null;
    }

    const M_ = aliveM(s, o);

    // 2. cotizațiile lunare în fondul comun
    let feeTot = 0;
    for (const id of M_) {
      const fee = safeGdp(s, id) * (o.cot / 100) / 12;
      if (!(fee > 0)) continue;
      feeTot += fee;
      if (id === s.me) G.owe(s, fee, 'adm', o.n);
    }
    if (feeTot > 0 && Number.isFinite(feeTot)) o.f = Math.max(0, o.f + feeTot);

    // 3. relații puțin mai bune între membri (+0.1/lună până la 45)
    const prevR = why('Membri în ' + o.n);
    try {
      for (let i = 0; i < M_.length; i++) {
        for (let j = i + 1; j < M_.length; j++) {
          const a = M_[i];
          const b = M_[j];
          const r = rel(s, a, b);
          if (r < 45) addRel(s, a, b, Math.min(0.1, 45 - r));
        }
      }
    } finally {
      why(prevR);
    }

    // 4. încheie propunerea deschisă
    if (o.q && mNow >= o.q.m) {
      const q = o.q;
      const spec = decSpec(o, q.k);
      const cost = propCost(s, o, spec?.mult || 0);
      const t = tally(s, o.id);
      o.q = null;

      const label = (spec?.n || q.k) + (q.T && D[q.T] ? `: ${N(q.T)}` : '');
      const voteStr = o.vot === 'pon'
        ? `Vot după PIB: ${M(t.y)} pentru, ${M(t.n)} împotrivă.`
        : `Vot: ${nf(t.y)} pentru, ${nf(t.n)} împotrivă.`;

      const targetOk =
        q.k === 'decl' ? alive(s, q.T) && !o.m.includes(q.T)
          : q.k === 'exp' ? alive(s, q.T) && o.m.includes(q.T) && q.T !== s.me
            : true;

      if (!targetOk) {
        pushH(o, mNow, `Propunere anulată: ${label}`, 'Situația țării vizate s-a schimbat.');
      } else if (t.ok && o.f >= cost) {
        if (cost > 0) o.f = Math.max(0, o.f - cost);
        let effTxt = voteStr + (cost > 0 ? ` Cost: ${M(cost)} din fond.` : '');
        if (q.k === 'cot_up') {
          const ci = COT.indexOf(o.cot);
          if (ci >= 0 && ci < COT.length - 1) o.cot = COT[ci + 1];
          effTxt += ` Noua cotizație: ${pc(o.cot, 2)} din PIB pe an.`;
        } else if (q.k === 'cot_dn') {
          const ci = COT.indexOf(o.cot);
          if (ci > 0) o.cot = COT[ci - 1];
          effTxt += ` Noua cotizație: ${pc(o.cot, 2)} din PIB pe an.`;
        } else if (q.k === 'dem_on') {
          o.dem = 1;
        } else if (q.k === 'dem_off') {
          o.dem = 0;
        } else if (q.k === 'decl') {
          const prevW = why(`Declarație ${o.n}`);
          try {
            for (const id of M_) relSafe(s, id, q.T!, -8);
          } finally {
            why(prevW);
          }
          if (o.m.includes(s.me)) G.mood(s, { nat: 0.6 });
          newsC = q.T;
        } else if (q.k === 'exp') {
          o.m = o.m.filter((id:Id) => id !== q.T);
          o.cd[q.T!] = mNow + 10;
          const prevW = why(`Exclusă din ${o.n}`);
          try {
            relSafe(s, s.me, q.T!, -14);
            for (const id of o.m) if (id !== s.me) relSafe(s, id, q.T!, -6);
          } finally {
            why(prevW);
          }
          newsC = q.T;
        } else if (q.k === 'fond') {
          o.x.fond = mNow;
          const pId = poorest(s, o);
          if (pId) {
            s.C[pId].st = clamp((s.C[pId].st ?? 50) + 3);
            if (pId === s.me) {
              G.mood(s, { mun: 1, fer: 1, cla: 0.6 });
            } else {
              s.C[pId].gr = clamp((s.C[pId].gr ?? 0) + 0.2, -12, 11);
              const prevW = why(`Fond de dezvoltare: ${o.n}`);
              try {
                relSafe(s, s.me, pId, 10);
              } finally {
                why(prevW);
              }
            }
            effTxt += ` Beneficiar: ${N(pId)}.`;
          }
        } else {
          o.x[q.k] = mNow;
          if (q.k === 'exer' && o.m.includes(s.me) && Number.isFinite(G.me(s)?.rd)) {
            G.me(s).rd = clamp(G.me(s).rd + 2);
          }
          const prevW = why(`Decizie în ${o.n}`);
          try {
            for (const id of M_) if (id !== s.me) relSafe(s, s.me, id, 2);
          } finally {
            why(prevW);
          }
        }
        pushH(o, mNow, `Aprobat: ${label}`, effTxt);
        newsT = `${o.n}: aprobat, ${label[0].toLowerCase() + label.slice(1)}`;
        newsB = effTxt;
      } else {
        const reason = t.ok && o.f < cost
          ? `Fondul comun are doar ${M(o.f)} din ${M(cost)} necesari.`
          : voteStr;
        pushH(o, mNow, `Respins: ${label}`, reason);
        newsT = `${o.n}: respins, ${label[0].toLowerCase() + label.slice(1)}`;
        newsB = reason;
      }
    }

    // 5. cel mult un membru nemulțumit poate pleca pe lună
    for (const id of aliveM(s, o)) {
      if (id === s.me) continue;
      const w = A.W(s, id);
      const rMe = rel(s, s.me, id);
      const bal = Number.isFinite(w?.b) ? w!.b : D[id].bal ?? 0;
      const riv = (Array.isArray(w?.v) ? w.v as Id[] : []).find(v => v !== id && alive(s, v) && o.m.includes(v));
      let prob = 0;
      let reason = '';
      if (rMe < -5) {
        prob += clamp(0.05 + (-5 - rMe) * 0.004, 0.05, 0.22);
        reason = `Relația cu ${N(s.me)} a coborât la ${nf(rMe)}.`;
      }
      if (bal < -7 && o.cot >= 0.05) {
        prob += 0.06 + (o.cot >= 0.1 ? 0.04 : 0);
        if (!reason) reason = `Deficitul e de ${pc(-bal)} din PIB, iar cotizația de ${pc(o.cot, 2)}.`;
      }
      if (riv) {
        prob += 0.07 + (rel(s, id, riv) < -50 ? 0.05 : 0);
        if (!reason) reason = `Rival în organizație: ${N(riv)} (relație ${nf(rel(s, id, riv))}).`;
      }
      if (prob > 0 && rnd(s) < clamp(prob, 0, 0.3)) {
        o.m = o.m.filter(x => x !== id);
        o.cd[id] = mNow + 10;
        if (o.q?.T === id) o.q = null;
        const prevW = why(`A părăsit ${o.n}`);
        try {
          relSafe(s, s.me, id, -4);
        } finally {
          why(prevW);
        }
        pushH(o, mNow, `${N(id)} ${V(id, 'părăsește', 'părăsesc')} organizația`, reason);
        if (!newsT) {
          newsT = `${o.n}: ${N(id)} ${V(id, 'pleacă', 'pleacă')}`;
          newsB = reason;
          newsC = id;
        }
        break;
      }
    }

    if (newsT) G.news(s, newsT, newsB, newsC ? { me: 1, c: newsC } : { me: 1 });
  }
};

export const eff = (s:GameState) => {
  if (!alive(s, s?.me)) return { g: 0, rd: 0, en: 0, inf: 0 };
  let g = 0;
  let rd = 0;
  let en = 0;
  let inf = 0;
  const myGdp = safeGdp(s, s.me);
  for (const o of list(s)) {
    if (!Array.isArray(o.m) || !o.m.includes(s.me)) continue;
    const others = aliveM(s, o).filter((id:Id) => id !== s.me);
    if (!others.length) continue;
    const otherGdp = sum(others, id => safeGdp(s, id));
    const sizeF = clamp(
      Math.log10(1 + otherGdp / Math.max(0.5, myGdp * 0.5)) * 0.45 + Math.min(others.length, 10) * 0.06,
      0.05,
      1,
    );
    const decF = 1 + Math.min(activeDecs(s, o), 4) * 0.18;
    const x = o.x || {};
    if (o.k === 'eco') {
      g += 0.09 * sizeF * decF + (x.vama != null ? 0.03 * sizeF : 0) + (x.std != null ? 0.025 * sizeF : 0);
      if (x.plati != null) inf -= 0.15 * sizeF;
    } else if (o.k === 'apa') {
      rd += 4 * sizeF * decF + (x.exer != null ? 2 : 0) + (x.radar != null ? 1.5 : 0) + (x.acad != null ? 1 : 0);
      g += 0.015 * sizeF;
    } else if (o.k === 'ene') {
      en += 10 * sizeF * decF + (x.rez != null ? 8 : 0) + (x.inter != null ? 6 : 0) + (x.regen != null ? 4 : 0);
      inf -= 0.12 * sizeF + (x.cump != null ? 0.18 * sizeF : 0);
      g += 0.035 * sizeF * decF;
    } else if (o.k === 'dez') {
      g += 0.06 * sizeF * decF + (x.infra != null ? 0.025 : 0) + (x.burse != null ? 0.015 : 0) + (x.digit != null ? 0.015 : 0);
      inf -= 0.04 * sizeF;
    }
  }
  return {
    g: Math.round(clamp(g, 0, 0.35) * 10000) / 10000,
    rd: Math.round(clamp(rd, 0, 14) * 100) / 100,
    en: Math.round(clamp(en, 0, 40) * 100) / 100,
    inf: Math.round(clamp(inf, -0.8, 0) * 1000) / 1000,
  };
};

export const grw = (s:GameState, id:Id) => {
  if (!alive(s, id)) return 0;
  let g = 0;
  const myGdp = safeGdp(s, id);
  const baseMap:Record<string,number> = { eco: 0.07, dez: 0.05, ene: 0.035, apa: 0.01 };
  for (const o of list(s)) {
    if (!Array.isArray(o.m) || !o.m.includes(id)) continue;
    const others = aliveM(s, o).filter(m => m !== id);
    if (!others.length) continue;
    const otherGdp = sum(others, m => safeGdp(s, m));
    const sizeF = clamp(
      Math.log10(1 + otherGdp / Math.max(0.5, myGdp * 0.5)) * 0.4 + Math.min(others.length, 8) * 0.05,
      0.05,
      1,
    );
    const decF = 1 + Math.min(activeDecs(s, o), 4) * 0.15;
    g += (baseMap[o.k] || 0.02) * sizeF * decF;
    if (o.x?.fond != null && curM(s) - o.x.fond < 12 && poorest(s, o) === id) g += 0.02;
  }
  return Math.round(clamp(g, 0, 0.15) * 10000) / 10000;
};

export const ally = (s:GameState, id:Id):Id[] => {
  if (!alive(s, id)) return [];
  const res = new Set<Id>();
  for (const o of list(s)) {
    if (o.k !== 'apa') continue;
    const M_ = aliveM(s, o);
    if (M_.length < 3 || !M_.includes(id)) continue;
    for (const m of M_) if (m !== id) res.add(m);
  }
  return [...res];
};

export const leave = (s:GameState, oid:number|string) => {
  ensure(s);
  const o = get(s, oid);
  if (!o) return 'Organizația nu există.';
  if (!o.m.includes(s.me)) return 'Nu faci parte din această organizație.';
  const before = aliveM(s, o);
  const totGdp = sum(before, id => safeGdp(s, id));
  const myShare = totGdp > 0 ? o.f * safeGdp(s, s.me) / totGdp : o.f;
  const rem = before.filter((id:Id) => id !== s.me);
  o.m = rem;
  o.q = null;
  const prevW = why('Ai părăsit ' + o.n);
  try {
    for (const m of rem) relSafe(s, s.me, m, -12);
  } finally {
    why(prevW);
  }
  if (rem.length < 2) {
    s.og = s.og!.filter(x => x !== o);
    if (myShare > 0) G.earn(s, myShare, 'adm', o.n);
    G.news(s, `${o.n}: organizația se dizolvă`, myShare > 0 ? `Partea ta din fond (${M(myShare)}) revine în buget.` : 'Au rămas prea puțini membri.', { me: 1, big: 1 });
    return myShare > 0
      ? `Ai părăsit „${o.n}”. Organizația s-a dizolvat, iar ${M(myShare)} revin în fond.`
      : `Ai părăsit „${o.n}”. Organizația s-a dizolvat.`;
  }
  pushH(o, curM(s), `${N(s.me)} ${V(s.me, 'părăsește', 'părăsesc')} organizația`, `Au rămas ${nf(rem.length)} membri.`);
  G.news(s, `${o.n}: ${N(s.me)} ${V(s.me, 'se retrage', 'se retrag')}`, `Organizația continuă cu ${nf(rem.length)} membri.`, { me: 1 });
  return `Ai părăsit „${o.n}”. Organizația continuă cu ${nf(rem.length)} membri.`;
};
