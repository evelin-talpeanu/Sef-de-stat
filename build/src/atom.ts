// MODUL atom.js
import { D, IDS, clamp, sum, rnd, nf, M, pc, N, V, rel, addRel, why, devOf } from './base';
import * as G from './engine';
import type { GameState, Id, Nums, War, Ev, Mine, AtomKind, AtomStrike, AtomState } from './types';

interface AtomAnswer { by: Id; k: AtomKind; d: number }
interface AtomHitRes { t: string; d: number; answer: AtomAnswer | null; over: boolean }

const r3 = (x: number): number => Math.round((Number.isFinite(x) ? x : 0) * 1000) / 1000;
const fmtD = (d: number): string => nf(Math.max(0, d), d >= 10 ? 0 : d >= 1 ? 1 : d >= 0.01 ? 2 : 3);
const doSettle = (s: GameState, w: War, k: string, a: Id, b: Id) => (G.settle || G.H?.settle)?.(s, w, k, a, b);

export const WH: Record<Id, number> = { RUS: 4300, USA: 3700, CHN: 620, FRA: 290, GBR: 225, IND: 180, PAK: 170, ISR: 90, PRK: 50 };

export const AL = [
  { n: 'Pace', d: 'Arsenalul rămâne în depozite, fără măsuri speciale.' },
  { n: 'Atenție sporită', d: 'Comunicațiile și supravegherea trec în regim de criză.' },
  { n: 'Trupe la bază', d: 'Unitățile strategice sunt în pregătire avansată. Piețele reacționează.' },
  { n: 'Gata de lansare', d: 'Lansarea poate fi autorizată. Tensiunea internațională ajunge la maxim.' }
];

export const TG: { k: AtomKind; n: string; d: string }[] = [
  { k: 'dem', n: 'Demonstrație în larg', d: 'Un singur focos, peste ocean, fără victime directe' },
  { k: 'mil', n: 'Trupele de pe front', d: 'Lovitură asupra formațiunilor militare din zona de luptă' },
  { k: 'baz', n: 'Baze și depozite', d: 'Lovitură asupra bazelor aeriene, depozitelor și nodurilor logistice' },
  { k: 'ora', n: 'Orașe', d: 'Centre urbane dens populate, cu pierderi civile masive' },
  { k: 'tot', n: 'Tot arsenalul', d: 'Lansarea integrală a focoaselor disponibile asupra întregii țări' }
];

const MIN_WH: Record<string, number> = { dem: 1, mil: 1, baz: 2, ora: 3, tot: 1 };
const BASE_RET: Record<AtomKind, [number, number]> = { dem: [0.08, 0.02], mil: [0.35, 0.14], baz: [0.62, 0.28], ora: [0.9, 0.5], tot: [0.97, 0.72] };

export const ensure = (s: GameState): AtomState => {
  const nu: AtomState = s.nu && typeof s.nu === 'object' ? s.nu : (s.nu = {} as AtomState);
  if (!nu.u || typeof nu.u !== 'object') nu.u = {};
  for (const k of Object.keys(nu.u)) {
    const v = Math.max(0, Math.round(+nu.u[k] || 0));
    if (v > 0) nu.u[k] = v;
    else delete nu.u[k];
  }
  nu.al = clamp(Math.round(+nu.al || 0), 0, 3);
  if (!nu.th || typeof nu.th !== 'object') nu.th = {};
  for (const k of Object.keys(nu.th)) {
    const v = clamp(Math.round(+nu.th[k] || 0), 0, 60);
    if (v > 0) nu.th[k] = v;
    else delete nu.th[k];
  }
  if (!Array.isArray(nu.str)) nu.str = [];
  nu.str = nu.str
    .filter(x => x && typeof x === 'object' && x.by && x.to)
    .slice(0, 12)
    .map((x): AtomStrike => ({
      m: Math.round(+x.m || 0),
      by: x.by,
      to: x.to,
      n: Math.max(0, Math.round(+x.n || 0)),
      k: TG.some(t => t.k === x.k) ? x.k : 'dem',
      d: r3(Math.max(0, +x.d || 0))
    }));
  nu.ash = r3(clamp(+nu.ash || 0, 0, 100));
  if (nu.q && (typeof nu.q !== 'object' || !nu.q.id || !TG.some(t => t.k === nu.q!.k) || !Number.isFinite(+nu.q.m))) {
    nu.q = null;
  } else if (nu.q) {
    nu.q = { id: nu.q.id, k: nu.q.k, m: Math.round(+nu.q.m) };
  }
  return nu;
};

const totalUsedOf = (s: GameState) => sum(Object.values(s?.nu?.u || {}), (v: number) => Math.max(0, +v || 0));
const anyUsed = (s: GameState) => totalUsedOf(s) > 0 || (s?.nu?.str?.length || 0) > 0;
const alive = (s: GameState, id: Id) => !!(id && s?.C?.[id] && !s.C[id].dead);
const struckMe = (s: GameState, id: Id) => !!(s?.nu?.str || []).some(x => x.by === id && x.to === s.me);

export const wh = (s: GameState, id: Id) => {
  if (!alive(s, id) || !G.nuke(s, id)) return 0;
  const base = WH[id] ?? 10;
  const used = Math.max(0, Math.round(+(s?.nu?.u?.[id] || 0)));
  return Math.max(0, base - used);
};

const warheadCount = (s: GameState, by: Id, k: AtomKind) => {
  const avail = wh(s, by);
  if (avail <= 0) return 0;
  if (k === 'dem') return 1;
  if (k === 'mil') return Math.min(avail, clamp(Math.round(avail * 0.02), 1, 10));
  if (k === 'baz') return Math.min(avail, clamp(Math.round(avail * 0.06), 2, 40));
  if (k === 'ora') return Math.min(avail, clamp(Math.round(avail * 0.2), 3, 250));
  if (k === 'tot') return avail;
  return 1;
};

const retaliators = (s: GameState, by: Id, to: Id): Id[] => {
  const out: Id[] = [];
  if (to !== by && alive(s, to) && G.nuke(s, to) && wh(s, to) > 0) out.push(to);
  const bAllies = G.allies(s, by);
  const tAllies = [...G.allies(s, to)]
    .filter(id => id !== by && id !== to && alive(s, id) && !bAllies.has(id) && G.nuke(s, id) && wh(s, id) > 0)
    .sort((a, b) => wh(s, b) - wh(s, a));
  return out.concat(tAllies);
};

const retChance = (s: GameState, by: Id, to: Id, k: AtomKind, list: Id[]) => {
  if (!list.length) return 0;
  const hasSelf = list[0] === to;
  const pair = BASE_RET[k] || BASE_RET.dem;
  let p = hasSelf ? pair[0] : pair[1];
  if (!hasSelf) {
    const bestAllyRel = Math.max(...list.map(i => rel(s, i, to)));
    p *= clamp(0.4 + bestAllyRel / 140, 0.2, 1.15);
  }
  if ((s?.nu?.th?.[to] || 0) >= 4) p += 0.05;
  if (anyUsed(s)) p += 0.08;
  const main = list[0];
  if (s?.ai?.W?.[main]?.v?.includes(by)) p += 0.06;
  return r3(clamp(p, 0, 0.99));
};

const calcImpact = (s: GameState, to: Id, k: AtomKind, n: number) => {
  const pop = Math.max(0, +(s?.C?.[to]?.pop || 0));
  const effN = Math.max(1, n);
  const logF = Math.log10(1 + effN);
  const sq = Math.sqrt(effN);
  let loF = 0, hiF = 0, g = 0, ash = 0;
  if (k === 'dem') {
    g = clamp(0.8 + logF * 0.5, 0.5, 4);
    ash = 0.2;
  } else if (k === 'mil') {
    const mid = clamp(0.0006 + 0.0014 * logF, 0.0004, 0.03);
    loF = mid * 0.55;
    hiF = Math.min(0.7, mid * 1.6);
    g = clamp(2 + logF * 2.2, 2, 12);
    ash = clamp(0.5 + sq * 0.6, 0.5, 4);
  } else if (k === 'baz') {
    const mid = clamp(0.004 + 0.012 * logF, 0.003, 0.1);
    loF = mid * 0.6;
    hiF = Math.min(0.7, mid * 1.55);
    g = clamp(6 + logF * 5, 5, 28);
    ash = clamp(1.5 + sq * 1.1, 1.5, 12);
  } else if (k === 'ora') {
    const mid = clamp(0.04 + 0.095 * logF, 0.03, 0.48);
    loF = mid * 0.65;
    hiF = Math.min(0.7, mid * 1.35);
    g = clamp(18 + logF * 14, 15, 62);
    ash = clamp(4 + sq * 1.9, 4, 38);
  } else {
    const mid = clamp(0.18 + 0.22 * logF, 0.15, 0.7);
    loF = Math.min(0.7, mid * 0.72);
    hiF = Math.min(0.7, mid * 1.15);
    g = clamp(38 + logF * 16, 35, 82);
    ash = clamp(8 + sq * 1.15, 8, 70);
  }
  const maxD = pop * 0.7;
  return {
    lo: r3(clamp(pop * loF, 0, maxD)),
    hi: r3(clamp(pop * hiF, 0, maxD)),
    g: r3(g),
    ash: r3(ash)
  };
};

export const alWhy = (s: GameState, k: number) => {
  if (s.op) return 'Asta decide guvernul.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  if (!Number.isInteger(k) || k < 0 || k > 3) return 'Nivel de alertă invalid.';
  if (!G.nuke(s, s.me)) return 'Țara ta nu deține arme nucleare.';
  if (wh(s, s.me) <= 0) return 'Nu mai ai focoase disponibile.';
  const cur = clamp(Math.round(+(s?.nu?.al || 0)), 0, 3);
  if (k === cur) return 'Ești deja la acest nivel de alertă.';
  if (k > cur) {
    const cost = (k - cur) * 2;
    if ((s.pc || 0) < cost) return `Ai nevoie de ${nf(cost)} capital politic.`;
  }
  return '';
};

export const setAl = (s: GameState, k: number) => {
  const y = alWhy(s, k);
  if (y) return y;
  const nu = ensure(s);
  const prev = nu.al;
  nu.al = k;
  const d = Math.abs(k - prev);

  if (k > prev) {
    s.pc = clamp((s.pc || 0) - d * 2);
    const stepPen = [0, 2, 5, 9];
    let pen = 0;
    for (let lv = prev + 1; lv <= k; lv++) pen += stepPen[lv];
    const myAllies = G.allies(s, s.me);
    const o = why('Alertă nucleară ridicată: ' + AL[k].n);
    for (const i of IDS) {
      if (i === s.me || !alive(s, i)) continue;
      const mult = (D[i]?.gov === 'dem' ? 1 : 0.7) * (myAllies.has(i) ? 0.55 : 1);
      addRel(s, s.me, i, -pen * mult);
      if (G.nuke(s, i) && wh(s, i) > 0) {
        nu.th[i] = clamp((nu.th[i] || 0) + d * (rel(s, i, s.me) < 0 ? 4 : 2), 0, 60);
      }
    }
    why(o);
    G.mood(s, {
      tin: -d * 2.2,
      cla: -d * 2,
      ant: -d * 2.5,
      pen: -d * 1.5,
      mun: -d * 1.4,
      nat: k === 3 ? -1.5 : d * 0.5
    });
    const raised = IDS.filter(i => i !== s.me && alive(s, i) && G.nuke(s, i) && wh(s, i) > 0).length;
    G.news(
      s,
      `${N(s.me)}: alertă nucleară la nivelul „${AL[k].n}”`,
      k >= 2 ? `Piețele scad. Alte ${nf(raised)} puteri nucleare își ridică gradul de vigilență.` : 'Măsuri preventive de supraveghere.',
      { me: 1, big: k >= 2 ? 1 : 0 }
    );
    return `Alerta a urcat la „${AL[k].n}”. Capital politic: −${nf(d * 2)}. Relațiile externe au scăzut.`;
  }

  let dropped = false;
  if (k < 3 && nu.q) {
    nu.q = null;
    dropped = true;
  }
  const o = why('Alertă nucleară coborâtă: ' + AL[k].n);
  for (const i of IDS) {
    if (i === s.me || !alive(s, i)) continue;
    addRel(s, s.me, i, d * 0.7);
  }
  why(o);
  G.mood(s, { cla: d * 1, ant: d * 1.2, tin: d * 0.8 });
  if (prev >= 2) {
    G.news(s, `${N(s.me)}: alerta nucleară coboară la „${AL[k].n}”`, dropped ? 'Ordinul armat anterior a fost anulat.' : 'Tensiunea pe piețe scade treptat.', { me: 1 });
  }
  return `Alerta a coborât la „${AL[k].n}”.${dropped ? ' Ordinul armat a fost anulat.' : ''}`;
};

export const canT = (s: GameState, id: Id, k: string) => {
  if (s.op) return 'Asta decide guvernul.';
  if (s.over) return 'Partida s-a încheiat.';
  if (!alive(s, s.me)) return 'Statul tău nu mai funcționează.';
  if (!id || id === s.me || !s?.C?.[id]) return 'Țintă invalidă.';
  if (!alive(s, id)) return 'Țara vizată nu mai există ca stat.';
  if (!TG.some(t => t.k === k)) return 'Tip de lovitură invalid.';
  if (!G.nuke(s, s.me)) return 'Țara ta nu deține arme nucleare.';
  const avail = wh(s, s.me);
  if (avail <= 0) return 'Nu mai ai focoase disponibile.';
  if (avail < MIN_WH[k]) return `Ai nevoie de cel puțin ${nf(MIN_WH[k])} focoase.`;
  if ((s?.nu?.al || 0) < 3) return 'Alerta trebuie să fie la nivelul „Gata de lansare”.';
  if (!G.atWar(s, s.me, id) && !struckMe(s, id)) {
    return 'Poți viza doar o țară cu care ești în război sau care te-a lovit.';
  }
  return '';
};

export const est = (s: GameState, id: Id, k: string) => {
  const tg: AtomKind = TG.some(t => t.k === k) ? (k as AtomKind) : 'dem';
  if (!alive(s, s.me) || !alive(s, id) || id === s.me) {
    return { n: 0, lo: 0, hi: 0, g: 0, ash: 0, ret: 0, by: [] as Id[], w: ['Ținta nu este disponibilă.'] };
  }
  const n = warheadCount(s, s.me, tg);
  const imp = calcImpact(s, id, tg, n);
  const by = retaliators(s, s.me, id);
  const ret = retChance(s, s.me, id, tg, by);
  const w: string[] = [];
  if (tg === 'dem') {
    w.push(`Un focos detonat în larg. Șocul din comerț le taie ≈ ${pc(imp.g, 0)} din PIB.`);
  } else {
    w.push(`${nf(n)} ${n === 1 ? 'focos' : 'focoase'} lansate. Economia lor pierde ≈ ${pc(imp.g, 0)} din PIB.`);
  }
  if (by.length) {
    const names = by.slice(0, 3).map(N).join(', ');
    w.push(`Risc de ripostă nucleară: ${pc(ret * 100, 0)} (${names}${by.length > 3 ? ' și alții' : ''}).`);
  } else {
    w.push('Niciun stat cu arme nucleare nu le e aliat.');
  }
  const curAsh = clamp(+(s?.nu?.ash || 0), 0, 100);
  const nextAsh = clamp(curAsh + imp.ash, 0, 100);
  w.push(`Cenușa din aer răcește lumea cu ≈ ${nf(nextAsh * 0.08, 1)} °C.`);
  return { n, lo: imp.lo, hi: imp.hi, g: imp.g, ash: imp.ash, ret, by, w };
};

export const arm = (s: GameState, id: Id, k: string) => {
  const err = canT(s, id, k);
  if (err) return err;
  const nu = ensure(s);
  if (nu.q && nu.q.m === s.m) return 'Există deja un ordin armat luna aceasta. Anulează-l întâi.';
  if ((s.pc || 0) < 10) return 'Ai nevoie de 10 capital politic.';
  const refuseEligible = D[s.me]?.gov === 'dem' && !anyUsed(s) && (k === 'ora' || k === 'tot');
  if (refuseEligible) {
    const lo = G.min(s, 'apa')?.lo ?? 50;
    const pRefuse = clamp((k === 'tot' ? 0.55 : 0.35) + (50 - lo) * 0.004, 0.15, 0.75);
    if (rnd(s) < pRefuse) {
      nu.q = null;
      s.pc = clamp((s.pc || 0) - 20);
      G.mood(s, { all: -4, nat: -2 });
      G.news(
        s,
        'Șeful Statului Major refuză ordinul nuclear',
        `Ținta ${N(id)} (${TG.find(t => t.k === k)!.n.toLowerCase()}) nu a fost armată. Criză la conducerea armatei.`,
        { me: 1, big: 1, c: id }
      );
      return 'Șeful Statului Major refuză să armeze ordinul. Pierzi 20 capital politic.';
    }
  }
  s.pc = clamp((s.pc || 0) - 10);
  nu.q = { id, k: k as AtomKind, m: s.m };
  const tg = TG.find(t => t.k === k)!;
  return `Ordinul este armat: ${N(id)}, ${tg.n.toLowerCase()}. Expiră la sfârșitul lunii dacă nu îl confirmi.`;
};

export const drop = (s: GameState) => {
  if (s.op) return 'Asta decide guvernul.';
  const nu = ensure(s);
  if (!nu.q) return 'Nu există niciun ordin nuclear armat.';
  const target = nu.q.id;
  nu.q = null;
  return `Ordinul pentru ${N(target)} a fost anulat.`;
};

const finishCheck = (s: GameState, by: Id, k: AtomKind) => {
  if (s.over) return;
  const startPop = Math.max(0.001, D[s.me]?.pop || s.C[s.me]?.pop || 1);
  const lostFrac = (startPop - (s.C[s.me]?.pop || 0)) / startPop;
  const left = sum(IDS, i => wh(s, i));
  const used = totalUsedOf(s);
  const allSpent = used > 500 && left / Math.max(1, left + used) < 0.25;
  if (lostFrac > 0.35 || allSpent) {
    s.over = {
      k: 'nuclear',
      t: 'Lumea de după',
      b: lostFrac > 0.35
        ? `${N(s.me)} ${V(s.me, 'a pierdut', 'au pierdut')} ${pc(lostFrac * 100, 0)} din populație. Rețelele s-au stins, iar statul nu mai poate funcționa.`
        : 'Marile arsenale au fost lansate. Cenușa acoperă cerul pentru mulți ani, iar lumea dinainte nu mai există.'
    };
  }
};

const hitInner = (s: GameState, by: Id, to: Id, k: string, depth: number): AtomHitRes => {
  if (!alive(s, by) || !alive(s, to) || by === to) {
    return { t: 'Lovitura nu a avut loc.', d: 0, answer: null, over: !!s.over };
  }
  const nu = ensure(s);
  const avail = wh(s, by);
  if (avail <= 0) {
    return { t: `${N(by)} nu mai ${V(by, 'are', 'au')} focoase disponibile.`, d: 0, answer: null, over: !!s.over };
  }
  const tg = TG.find(t => t.k === k) || TG[0];
  const tk = tg.k;
  const n = warheadCount(s, by, tk);
  const firstEver = !anyUsed(s);

  nu.u[by] = Math.round((nu.u[by] || 0) + n);
  const imp = calcImpact(s, to, tk, n);
  const tc = s.C[to];
  const bc = s.C[by];
  const d = tk === 'dem' ? 0 : r3(clamp(imp.lo + rnd(s) * (imp.hi - imp.lo), 0, Math.max(0, tc.pop * 0.7)));
  const gPct = clamp(imp.g * (0.85 + rnd(s) * 0.3), 0, 85);

  tc.pop = r3(Math.max(0.001, (tc.pop || 0) - d));
  tc.gdp = r3(Math.max(0.01, (tc.gdp || 0.01) * (1 - gPct / 100)));
  tc.st = Math.round(clamp((tc.st ?? 50) - { dem: 6, mil: 14, baz: 22, ora: 34, tot: 48 }[tk]));
  tc.gr = r3(clamp((tc.gr || 0) - { dem: 1.5, mil: 4, baz: 7, ora: 10, tot: 12 }[tk], -18, 12));
  tc.mw = r3(clamp((tc.mw ?? 1) * { dem: 0.96, mil: 0.68, baz: 0.62, ora: 0.72, tot: 0.42 }[tk], 0.25, 1.8));
  tc.ma = r3(Math.max(0, (tc.ma || 0) * { dem: 1, mil: 0.7, baz: 0.6, ora: 0.75, tot: 0.45 }[tk]));

  bc.st = Math.round(clamp((bc.st ?? 50) - { dem: 4, mil: 8, baz: 10, ora: 14, tot: 16 }[tk]));
  if (by === s.me && tk !== 'dem') {
    (bc as Mine).imp = r3(clamp(((bc as Mine).imp || 0) - (tk === 'tot' ? 5 : tk === 'ora' ? 3.5 : 2), -7, 5));
  }

  const fShift = { dem: 8, mil: 26, baz: 22, ora: 18, tot: 35 }[tk];
  for (const w of s.wars || []) {
    const sb = G.side(w, by);
    const st = G.side(w, to);
    if (sb && st && sb !== st) {
      w.f = r3(clamp((w.f || 0) + (sb === 'a' ? fShift : -fShift), -100, 100));
      w['x' + st] = clamp((w['x' + st] || 0) + (tk === 'dem' ? 10 : tk === 'tot' ? 45 : 24), 0, 100);
      w.tru = 0;
    }
  }

  nu.ash = r3(clamp(nu.ash + imp.ash, 0, 100));
  nu.str.unshift({ m: s.m, by, to, n, k: tk, d });
  if (nu.str.length > 12) nu.str.length = 12;
  nu.th[by] = clamp((nu.th[by] || 0) + 12, 0, 60);
  nu.th[to] = clamp((nu.th[to] || 0) + 12, 0, 60);

  const bAllies = G.allies(s, by);
  const baseDrop = { dem: -35, mil: -48, baz: -58, ora: -74, tot: -80 }[tk];
  const o = why('Lovitură nucleară: ' + N(by));
  for (const i of IDS) {
    if (i === by || !alive(s, i)) continue;
    const dropV = i === to ? -80 : baseDrop * (bAllies.has(i) ? 0.55 : 1);
    addRel(s, by, i, dropV);
  }
  why(o);

  if (by === s.me && firstEver) {
    s.san ??= {};
    const minGdp = tk === 'dem' ? 300 : 80;
    for (const i of IDS) {
      if (i === s.me || !alive(s, i) || bAllies.has(i)) continue;
      if ((D[i]?.gdp || 0) > minGdp) s.san[i + '>' + s.me] = 2;
    }
  }

  if (to === s.me) {
    G.mood(s, { all: tk === 'dem' ? -5 : -18 });
  } else if (by === s.me) {
    G.mood(
      s,
      tk === 'dem'
        ? { nat: 2, tin: -8, cla: -7, pen: -5, ant: -6, mun: -5 }
        : { all: -10, tin: -8, cla: -7, nat: tk === 'mil' ? 2 : -6 }
    );
  } else {
    G.mood(s, { all: tk === 'dem' ? -1.5 : -4 });
  }

  const title = tk === 'dem'
    ? `${N(by)}: explozie nucleară demonstrativă`
    : `${N(by)} ${V(by, 'lovește', 'lovesc')} nuclear: ${N(to)}`;
  const body = tk === 'dem'
    ? `${n === 1 ? 'Un focos detonat' : `${nf(n)} focoase detonate`} în larg. Nicio victimă directă raportată.`
    : `${nf(n)} ${n === 1 ? 'focos' : 'focoase'}. Estimare inițială: ${fmtD(d)} mil. morți, PIB redus cu ${pc(gPct, 0)}.`;
  G.news(s, title, body, { big: 1, war: 1, me: by === s.me || to === s.me ? 1 : 0, c: to });

  let answer: AtomAnswer | null = null;
  if (depth < 2) {
    const rList = retaliators(s, by, to);
    const pRet = retChance(s, by, to, tk, rList);
    if (rList.length && rnd(s) < pRet) {
      const rBy = rList[0] === to ? to : rList[0];
      const rK: AtomKind =
        tk === 'dem' ? (rnd(s) < 0.6 ? 'dem' : 'mil')
        : tk === 'mil' ? (rnd(s) < 0.5 ? 'mil' : 'baz')
        : tk === 'baz' ? (rnd(s) < 0.5 ? 'baz' : 'ora')
        : tk === 'ora' ? (rnd(s) < 0.6 ? 'ora' : 'tot')
        : 'tot';
      const res2 = hitInner(s, rBy, by, rK, depth + 1);
      answer = { by: rBy, k: rK, d: res2.d };
    }
  }

  finishCheck(s, by, tk);
  const baseTxt = tk === 'dem'
    ? `${N(by)} ${V(by, 'a detonat', 'au detonat')} un focos demonstrativ în larg.`
    : `${N(by)} ${V(by, 'a lovit', 'au lovit')} ${N(to)} (${nf(n)} ${n === 1 ? 'focos' : 'focoase'}, ${fmtD(d)} mil. morți).`;
  const ansTxt = answer ? ` ${N(answer.by)} ${V(answer.by, 'a răspuns', 'au răspuns')} (${fmtD(answer.d)} mil. morți).` : '';
  return { t: baseTxt + ansTxt, d, answer, over: !!s.over };
};

export const hit = (s: GameState, by: Id, to: Id, k: string): AtomHitRes => hitInner(s, by, to, k, 0);

export const fire = (s: GameState): AtomHitRes => {
  if (s.op) return { t: 'Asta decide guvernul.', d: 0, answer: null, over: !!s.over };
  const nu = ensure(s);
  if (!nu.q) return { t: 'Nu există niciun ordin nuclear armat.', d: 0, answer: null, over: !!s.over };
  if (nu.q.m !== s.m) {
    nu.q = null;
    return { t: 'Ordinul armat a expirat la sfârșitul lunii.', d: 0, answer: null, over: !!s.over };
  }
  const { id, k } = nu.q;
  nu.q = null;
  const err = canT(s, id, k);
  if (err) return { t: err, d: 0, answer: null, over: !!s.over };
  return hitInner(s, s.me, id, k, 0);
};

export const winter = (s: GameState) => {
  const ash = clamp(+(s?.nu?.ash || 0), 0, 100);
  return { c: r3(clamp(ash * 0.08, 0, 8)), h: r3(clamp(ash * 0.75, 0, 75)) };
};

export const eff = (s: GameState) => {
  const al = clamp(Math.round(+(s?.nu?.al || 0)), 0, 3);
  const { h } = winter(s);
  const g = r3([0, -0.08, -0.35, -0.85][al] - h * 0.06);
  const inf = r3([0, 0.05, 0.25, 0.65][al] + h * (s.o8 ? 0.07 : 0.22));
  const st = r3([0, -0.5, -2.2, -5.5][al] - h * 0.28);
  const m: Nums = h > 5
    ? { all: r3(-h * 0.025), fer: r3(-h * 0.03) }
    : al >= 2
      ? { all: al === 3 ? -0.3 : -0.1 }
      : {};
  return { g, inf, st, m };
};

export const aiEff = (s: GameState, id: Id) => {
  if (!alive(s, id)) return { g: 0, st: 0 };
  const { h } = winter(s);
  const th = +(s?.nu?.th?.[id] || 0);
  if (h <= 0.1 && th <= 0) return { g: 0, st: 0 };
  const dev = devOf(id);
  const vuln = clamp((85 - dev) / 60, 0.45, 1.5);
  return {
    g: r3(-(h * 0.055 * (0.7 + vuln * 0.3)) - (th > 4 ? Math.min(0.6, th * 0.03) : 0)),
    st: r3(-(h * 0.22 * vuln) - (th > 4 ? Math.min(4, th * 0.2) : 0))
  };
};

export const step = (s: GameState) => {
  const nu = ensure(s);
  if (s.over) return;

  if (nu.q && nu.q.m < s.m) {
    G.news(s, 'Ordinul nuclear a expirat', `Autorizarea pentru ${N(nu.q.id)} nu a fost confirmată până la sfârșitul lunii.`, { me: 1 });
    nu.q = null;
  }

  nu.ash = nu.ash > 0.01 ? r3(nu.ash * 0.96) : 0;

  for (const id of Object.keys(nu.th)) {
    if (!alive(s, id)) {
      delete nu.th[id];
      continue;
    }
    const keep = nu.al >= 2 && G.nuke(s, id) && rel(s, id, s.me) < 0;
    const next = nu.th[id] - (keep ? 0 : 1);
    if (next > 0) nu.th[id] = next;
    else delete nu.th[id];
  }

  const { c, h } = winter(s);
  if (h > 10) {
    if (!s.o8) for (const id of IDS) {
      const co = s.C[id];
      if (!co || co.dead) continue;
      const dev = devOf(id);
      if (dev < 52) {
        const rate = (h - 10) * 0.000045 * ((55 - dev) / 40);
        co.pop = r3(Math.max(0.001, (co.pop || 0) - (co.pop || 0) * rate));
      }
    }
    if (s.m > 0 && s.m % 12 === 0) {
      G.news(
        s,
        'Iarna nucleară lovește recoltele',
        `Temperatura globală e cu ${nf(c, 1)} °C mai joasă, iar recoltele pierd ${pc(h, 0)}. Țările sărace se confruntă cu foamete.`,
        { big: 1 }
      );
    }
    s.cd ??= {};
    if (!s.op && (s.cd.nufoa || 0) <= s.m && s.q.length < 1 && rnd(s) < clamp((h - 8) * 0.006, 0.03, 0.18)) {
      s.q.push({ k: 'nufoa' });
      s.cd.nufoa = s.m + 10;
    }
  }

  for (const w of s.wars || []) {
    if (s.over || !w || w.tru || Math.abs(w.f || 0) <= 72) continue;
    const lose = w.f > 0 ? w.d : w.a;
    const win = w.f > 0 ? w.a : w.d;
    const L = lose?.[0];
    const W = win?.[0];
    if (!L || !W || L === s.me || !alive(s, L) || !alive(s, W) || !G.nuke(s, L) || wh(s, L) <= 0) continue;

    nu.th[L] = clamp((nu.th[L] || 0) + 1, 0, 60);

    if (W === s.me) {
      s.cd ??= {};
      if (!s.op && (s.cd.nuam || 0) <= s.m && s.q.length < 1 && !s.q.some(q => q.k === 'nuam' || q.k === 'nuclear')) {
        s.q.push({ k: 'nuam', id: L, w: w.id });
        s.cd.nuam = s.m + 6;
        continue;
      }
      if (nu.th[L] >= 2 && rnd(s) < 0.03) {
        hitInner(s, L, W, rnd(s) < 0.45 ? 'dem' : 'mil', 0);
      }
    } else if (nu.th[L] >= 2 && rnd(s) < 0.025) {
      hitInner(s, L, W, rnd(s) < 0.55 ? 'dem' : 'mil', 0);
    }
  }
};

export const view = (s: GameState) => {
  const nu: Partial<AtomState> = s?.nu || {};
  const have = !!G.nuke(s, s.me);
  const targets = have
    ? IDS.filter(id => id !== s.me && alive(s, id) && (G.atWar(s, s.me, id) || struckMe(s, id)))
    : [];
  return {
    have,
    wh: wh(s, s.me),
    al: clamp(Math.round(+(nu.al || 0)), 0, 3),
    targets,
    win: winter(s),
    str: Array.isArray(nu.str) ? nu.str.map(x => ({ ...x })) : [],
    q: nu.q ? { ...nu.q } : null
  };
};

export const haz = (s: GameState) =>
  (Array.isArray(s?.nu?.str) ? s.nu!.str : []).map(x => ({
    id: x.to,
    n: x.n,
    m: Math.max(0, Math.round(+(s.m || 0) - (+x.m || 0))),
    k: x.k
  }));

export const EVS: Record<string, Ev> = {
  nuclear: (s: GameState, q: { id: Id; w: number }) => {
    const w = (s.wars || []).find(x => x.id === q.w);
    if (!w || !alive(s, q.id) || !G.inWar(s, w)) return null;
    const ch = clamp(0.1 + (s?.nu?.th?.[q.id] || 0) * 0.02 + (Math.abs(w.f || 0) > 85 ? 0.12 : 0), 0.1, 0.45);
    const oneIn = Math.max(2, Math.round(1 / ch));
    const repVal = s.C[q.id].gdp * 0.05;
    return {
      t: 'Submarinele lor au ieșit din port',
      b: `${N(q.id)} ${V(q.id, 'pierde', 'pierd')} războiul (frontul e la ${nf(Math.abs(w.f || 0), 0)}%) și mai ${V(q.id, 'are', 'au')} ${nf(wh(s, q.id))} focoase nucleare. Ambasadorul transmite un singur mesaj: opriți-vă aici.`,
      r: 'apa',
      a: { pop: 0, teh: 1, dur: 2 },
      o: [
        ['Te oprești și semnezi pacea', 'Fără despăgubiri, războiul se încheie', () => {
          doSettle(s, w, 'alb', s.me, q.id);
          return 'Războiul s-a încheiat. Escaladarea a fost evitată.';
        }],
        ['Accepți oferta de despăgubiri', `${M(repVal)} și pace, dar poate fi refuzată`, () => {
          if (rnd(s) < 0.45) {
            doSettle(s, w, 'rep', s.me, q.id);
            return `Pacea a fost semnată cu despăgubiri de ${M(repVal)}.`;
          }
          w.f = r3((w.f || 0) * 0.8);
          const nu = ensure(s);
          nu.th[q.id] = clamp((nu.th[q.id] || 0) + 2, 0, 60);
          return 'Au refuzat plata. Frontul a înghețat temporar.';
        }],
        ['Continui', `Cam 1 din ${nf(oneIn)} să lovească`, () => {
          const nu = ensure(s);
          nu.th[q.id] = clamp((nu.th[q.id] || 0) + 3, 0, 60);
          if (rnd(s) < ch) {
            return hitInner(s, q.id, s.me, rnd(s) < 0.45 ? 'dem' : 'mil', 0).t;
          }
          w.f = r3(Math.sign(w.f || 1) * Math.min(92, Math.abs(w.f || 0) + 8));
          const es = G.side(w, s.me) === 'a' ? 'd' : 'a';
          w['x' + es] = clamp((w['x' + es] || 0) + 12, 0, 100);
          return 'Nu au lansat deocamdată. Frontul a înaintat, dar riscul rămâne.';
        }]
      ]
    };
  },

  nuam: (s: GameState, q: { id: Id; w: number }) => {
    const w = (s.wars || []).find(x => x.id === q.w);
    if (!w || !alive(s, q.id) || !G.inWar(s, w)) return null;
    const id = q.id;
    const canRaise = G.nuke(s, s.me) && (s?.nu?.al || 0) < 3;
    return {
      t: `Avertisment nuclear: ${N(id)}`,
      b: `${N(id)} (${nf(wh(s, id))} focoase) ridică nivelul de vigilență nucleară și avertizează că războiul se apropie de pragul strategic.`,
      r: 'ext',
      a: { pop: 1, teh: 0, dur: 2 },
      o: [
        ['Menții poziția', 'Fără concesii; tensiunea crește', () => {
          const nu = ensure(s);
          nu.th[id] = clamp((nu.th[id] || 0) + 3, 0, 60);
          s.pc = clamp((s.pc || 0) + 2);
          G.mood(s, { nat: 2, tin: -3, cla: -2 });
          return `Ai refuzat să cedezi. Tensiunea cu ${N(id)} rămâne ridicată.`;
        }],
        ['Faci un pas înapoi', 'Reduci presiunea pe front; risc mai mic', () => {
          const nu = ensure(s);
          nu.th[id] = Math.max(0, (nu.th[id] || 0) - 3);
          w.f = r3((w.f || 0) * 0.85);
          const o = why('Ai redus tensiunea nucleară');
          addRel(s, s.me, id, 6);
          why(o);
          G.mood(s, { nat: -4, tin: 3, cla: 2 });
          return 'Ai oprit presiunea pe sectorul principal. Riscul imediat a scăzut.';
        }],
        [canRaise ? 'Răspunzi ridicând alerta' : 'Ceri sprijin diplomatic aliaților', canRaise ? 'Alerta urcă cu un nivel; reacții dure în afară' : 'Aliații transmit un avertisment comun', () => {
          const nu = ensure(s);
          if (canRaise && nu.al < 3) {
            nu.al = clamp(nu.al + 1, 0, 3);
            nu.th[id] = clamp((nu.th[id] || 0) + 4, 0, 60);
            const o = why('Răspuns la avertismentul nuclear');
            for (const i of IDS) {
              if (i !== s.me && alive(s, i)) addRel(s, s.me, i, i === id ? -8 : -2);
            }
            why(o);
            G.mood(s, { nat: 3, tin: -4, cla: -3 });
            G.news(s, `${N(s.me)}: alerta nucleară urcă la „${AL[nu.al].n}”`, `Răspuns la avertismentul trimis de ${N(id)}.`, { me: 1, big: nu.al >= 2 ? 1 : 0 });
            return `Alerta a urcat la nivelul „${AL[nu.al].n}”.`;
          }
          nu.th[id] = clamp((nu.th[id] || 0) + 2, 0, 60);
          s.pc = clamp((s.pc || 0) + 3);
          const o = why('Sprijin în criza nucleară');
          for (const i of G.allies(s, s.me)) {
            if (alive(s, i)) addRel(s, s.me, i, 5);
          }
          why(o);
          return 'Aliații au emis o declarație comună de susținere.';
        }]
      ]
    };
  },

  nufoa: (s: GameState) => {
    const { c, h } = winter(s);
    if (h <= 5 || !alive(s, s.me)) return null;
    const cost = G.unit(s) * 4;
    return {
      t: 'Criză alimentară după cenușă',
      b: `Temperatura globală a scăzut cu ${nf(c, 1)} °C, iar recoltele pierd ${pc(h, 0)}. Stocurile de cereale se micșorează.`,
      r: 'agr',
      a: { pop: 0, teh: 2, dur: 1 },
      o: [
        ['Împarți cerealele', `${M(cost)} din fond; relații mai bune`, () => {
          G.pay(s, cost, 'soc', 'Ajutor alimentar internațional');
          const o = why('Ajutor alimentar în criza globală');
          for (const i of IDS) {
            if (i !== s.me && alive(s, i) && devOf(i) < 55) addRel(s, s.me, i, 4);
          }
          why(o);
          G.mood(s, { nat: -3, tin: 3, fer: -2 });
          return `Ai trimis rezerve în valoare de ${M(cost)} către țările afectate.`;
        }],
        ['Păstrezi stocurile acasă', 'Fără cost direct; relații mai reci', () => {
          const o = why('Ai blocat exportul de cereale');
          for (const i of IDS) {
            if (i !== s.me && alive(s, i) && devOf(i) < 55) addRel(s, s.me, i, -4);
          }
          why(o);
          G.mood(s, { pen: 3, mun: 2, nat: 2 });
          s.C[s.me].st = Math.round(clamp((s.C[s.me].st ?? 50) + 1));
          return 'Rezervele rămân pentru piața internă.';
        }],
        ['Cumperi cereale din afară', `${M(cost * 1.5)} din fond; mai multă liniște acasă`, () => {
          G.pay(s, cost * 1.5, 'soc', 'Achiziție de cereale de urgență');
          G.mood(s, { all: 2.5 });
          s.C[s.me].st = Math.round(clamp((s.C[s.me].st ?? 50) + 3));
          return `Ai cumpărat stocuri de urgență de ${M(cost * 1.5)}.`;
        }]
      ]
    };
  }
};
