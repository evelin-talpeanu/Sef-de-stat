import { D, IDS, clamp, sum, rnd, nf, M, pc, N, V, key, rel, addRel, why, near, dist, dateOf } from './base';
import type {GameState,Id,Month,War,TalkRec} from './types';
import * as G from './engine';
import * as A from './ai';
import * as C from './criza';

export const TONES:Record<string,{n:string;d:string}> = {
  cald: {
    n: 'Cald',
    d: 'Îmbunătățește ușor relația, mai puțin cu o țară ostilă.'
  },
  sobru: {
    n: 'Sobru',
    d: 'Păstrează relația neutră și oferă șanse mai bune cu rivalii.'
  },
  ferm: {
    n: 'Ferm',
    d: 'Ajută când ești mult mai puternic, altfel scade șansele și relația.'
  },
  dur: {
    n: 'Dur',
    d: 'Rămâne ținut minte ca jignire; funcționează doar împotriva unei țări mult mai slabe fără aliați puternici.'
  }
};

export interface Ask{k:string;n:string;d:string;T?:Id}

export const ensure = (s:GameState) => {
  const tk = s.tk ??= {};
  return tk;
};

const peek = (s:GameState, id:Id) => s?.tk?.[id] || null;

const rec = (s:GameState, id:Id) => {
  const tk = ensure(s);
  const e = tk[id] ??= { last: null, ins: 0, vot: null, dat: null, ced: null, h: [] };
  if (e.last === undefined) e.last = null;
  if (!Number.isFinite(e.ins) || e.ins < 0) e.ins = 0;
  if (e.vot === undefined) e.vot = null;
  if (e.dat === undefined) e.dat = null;
  if (e.ced === undefined) e.ced = null;
  if (!Array.isArray(e.h)) e.h = [];
  return e;
};

const validId = (s:GameState, id:Id) => !!(id && D[id] && s?.C?.[id] && id !== s.me && !s.C[id].dead);

const aiOf = (s:GameState, id:Id) => s.ai?.W?.[id] || {
  d: D[id]?.debt || 0,
  i: D[id]?.inf || 0,
  b: D[id]?.bal || 0,
  o: '',
  v: [],
  g: []
};

const euSan = (s:GameState, from:Id, to:Id) => !!(s.bl?.UE?.includes(from) && s.eu?.sn?.[to]);

const openCrisis = (s:GameState, id:Id) => {
  return !!C.withMe(s, id);
};

const tradeShare = (s:GameState, id:Id) => {
  if (s._shm === s.m && s._sh0 === s.me && s._sh) return s._sh[id] || 0;
  if (Object.isExtensible(s)) return G.share(s, id) || 0;
  const a = s.me;
  const w = (i:Id) => (s.C[i]?.gdp || 0) / Math.pow(Math.max(400, dist(a, i)), 1.05) *
    (['UE', 'MERC', 'ASEAN', 'GCC'].some(k => s.bl?.[k]?.includes(a) && s.bl[k].includes(i)) ? 2.4 : 1);
  const t = sum(IDS, i => i !== a && !s.C[i]?.dead ? w(i) : 0);
  return t > 0 ? w(id) / t : 0;
};

const askSum = (s:GameState, id:Id) => Math.min(G.unit(s) * 4, (s.C[id]?.gdp || 0) * 0.0015);

const rx = (x:number) => nf(x, x < 10 ? 1 : 0);

const findRiv = (s:GameState, id:Id) => {
  let best:Id|null = null;
  let br = 20;
  for (const t of IDS) {
    if (t === s.me || t === id || s.C[t]?.dead) continue;
    if (rel(s, s.me, t) >= -40) continue;
    const r = rel(s, id, t);
    if (r > br) {
      br = r;
      best = t;
    }
  }
  return best;
};

const strongAlly = (s:GameState, id:Id) => {
  let best:Id|null = null;
  let bp = 0;
  for (const a of G.allies(s, id)) {
    if (a === s.me || a === id || s.C[a]?.dead) continue;
    const p = G.power(s, a) || 0;
    if (p > bp) {
      bp = p;
      best = a;
    }
  }
  return best ? { id: best, p: bp } : null;
};

const changeRel = (s:GameState, id:Id, dx:number, reason:string) => {
  if (!dx || Math.abs(dx) < 0.05) return 0;
  const before = rel(s, s.me, id);
  const o = why(reason);
  try {
    addRel(s, s.me, id, dx);
  } finally {
    why(o);
  }
  return rel(s, s.me, id) - before;
};

const pushHist = (e:TalkRec, m:Month, t:string) => {
  e.h.unshift({ m, t });
  if (e.h.length > 4) e.h.length = 4;
};

const lcFirst = (t:string) => t ? t[0].toLowerCase() + t.slice(1) : '';

export const asks = (s:GameState, id:Id) => {
  const out:Ask[] = [{ k: '', n: 'Nu ceri nimic', d: '' }];
  if (!validId(s, id)) return out;
  const c = s.C[id];
  const me = G.me(s);
  const e = peek(s, id);

  if (s.san?.[id + '>' + s.me] && !euSan(s, id, s.me)) {
    out.push({ k: 'san0', n: 'Ridicarea sancțiunilor', d: 'Să retragă măsurile economice care te vizează.' });
  }
  if (G.dipWhy(s, id, 'com') === '' && !G.U.inEU(s, id)) {
    out.push({ k: 'com', n: 'Acord comercial', d: 'Vămile scad în ambele sensuri.' });
  }
  if (G.dipWhy(s, id, 'nag') === '') {
    out.push({ k: 'nag', n: 'Pact de neagresiune', d: 'Scade riscul unui conflict la graniță.' });
  }
  const pcMe = Math.max(0.01, G.gd(s)) / Math.max(0.01, me.pop || 0.01);
  const pcId = Math.max(0.01, c.gdp || 0.01) / Math.max(0.01, c.pop || 0.01);
  if (pcId >= pcMe * 1.25 && (c.gdp || 0) >= Math.max(0.01, G.gd(s)) * 0.5) {
    out.push({ k: 'bani', n: 'Sprijin financiar', d: `Un transfer de ${M(askSum(s, id))} pentru fondul tău.` });
  }
  if (!e?.vot || e.vot <= s.m) {
    out.push({ k: 'vot', n: 'Vot la ONU', d: 'Să te susțină la voturi timp de 12 luni.' });
  }
  const riv = findRiv(s, id);
  if (riv) {
    out.push({
      k: 'riv',
      T: riv,
      n: `Distanțare: ${N(riv)}`,
      d: `${N(riv)}: relația dintre ele e ${nf(rel(s, id, riv))}.`
    });
  }
  if (openCrisis(s, id)) {
    out.push({ k: 'ced', n: 'Să cedeze în criză', d: 'Să facă un pas înapoi în criza deschisă dintre voi.' });
  }
  return out;
};

export const offers = (s:GameState, id:Id) => {
  const out:Ask[] = [{ k: '', n: 'Nu oferi nimic', d: '' }];
  if (!validId(s, id)) return out;
  const e = peek(s, id);
  const u = G.unit(s);

  out.push({ k: 'bani', n: `Ajutor financiar (${M(u * 3)})`, d: `Trimiți ${M(u * 3)} din fond.` });
  out.push({
    k: 'arme',
    n: `Echipament militar (${M(u * 2.5)})`,
    d: `Costă ${M(u * 2.5)}; pregătirea armatei tale scade ușor.`
  });
  if (s.san?.[s.me + '>' + id] && !euSan(s, s.me, id)) {
    out.push({ k: 'san0', n: 'Ridici sancțiunile', d: 'Retragi sancțiunile impuse lor.' });
  }
  out.push({
    k: 'lauda',
    n: 'Laudă publică',
    d: rel(s, s.me, id) < 0 ? 'Gratuită, dar nemulțumește conservatorii acasă.' : 'Gratuită. Un semnal public de deschidere.'
  });
  if (!e?.dat || e.dat <= s.m) {
    out.push({ k: 'vot', n: 'Promiți vot la ONU', d: 'Îi susții la voturi timp de 12 luni.' });
  }
  return out;
};

export const can = (s:GameState, id:Id) => {
  if (!id || !D[id] || !s?.C?.[id]) return 'Țara nu a fost găsită.';
  if (id === s.me) return 'Nu poți negocia cu propria țară.';
  if (s.C[id].dead) return 'Țara nu mai există ca stat.';
  if (s.op) return 'Ești în opoziție. Nu reprezinți statul.';
  if (G.atWar(s, s.me, id) && !openCrisis(s, id)) return 'Sunteți în război și nu aveți o criză deschisă.';
  if (G.free(s) < 1) return 'Nu mai ai nicio săptămână liberă luna asta.';
  const e = peek(s, id);
  if (e && e.last != null && s.m - e.last < 4) {
    return 'Ați vorbit recent. Poți reveni din ' + dateOf(e.last + 4) + '.';
  }
  return '';
};

const evaluate = (s:GameState, id:Id, tone:string, ask:string, offer:string) => {
  const tn = TONES[tone] ? tone : 'sobru';
  const r = rel(s, s.me, id);
  const c = s.C[id];
  const ai = aiOf(s, id);
  const e = peek(s, id);
  const extSk = G.min(s, 'ext')?.sk ?? 50;
  const pMe = Math.max(0.02, G.power(s, s.me) || 0.02);
  const pId = Math.max(0.02, G.power(s, id) || 0.02);
  const ratio = pMe / pId;
  const ally = strongAlly(s, id);
  const canBully = ratio >= 2.5 && !(ally && ally.p >= pMe * 0.6);
  const ins = e?.ins || 0;
  const sh = tradeShare(s, id);
  const rival = r < -15 || !!ai.v?.includes(s.me);

  const plus:{w:number;t:string}[] = [];
  const minus:{w:number;t:string}[] = [];
  const addP = (w:number, t:string) => { if (w > 0 && t) plus.push({ w, t }); };
  const addM = (w:number, t:string) => { if (w > 0 && t) minus.push({ w, t }); };

  let p = ({ '': 1, san0: -0.1, com: 0.06, nag: 0.12, bani: -0.22, vot: 0.08, riv: -0.26, ced: -0.14 } as Record<string,number>)[ask] ?? 0;

  p += r * 0.0052;
  if (r >= 15) addP(r * 0.0052, `Relația dintre voi e bună (${nf(r)})`);
  else if (r <= -15) addM(-r * 0.0052, `Relația dintre voi e tensionată (${nf(r)})`);

  const skD = (extSk - 50) * 0.0025;
  p += skD;
  if (extSk >= 65) addP(skD, `Ministrul de externe are competență ${nf(extSk)} din 100`);
  else if (extSk <= 38) addM(-skD, `Ministrul de externe are doar ${nf(extSk)} din 100`);

  if (ins > 0) {
    const pen = ins * 0.09;
    p -= pen;
    addM(pen, ins === 1 ? 'Țin minte o jignire anterioară' : `Țin minte ${nf(ins)} jigniri anterioare`);
  }

  if (e?.dat != null && e.dat > s.m) {
    p += 0.06;
    addP(0.06, `Ai promis sprijin la ONU până în ${dateOf(e.dat)}`);
  }

  if (D[s.me]?.gov === D[id]?.gov) p += 0.04;
  const oMe = A.OR[s.ori];
  const oId = A.OR[ai.o];
  if (oMe && oId) {
    const vd = Math.hypot(oMe.e - oId.e, oMe.l - oId.l);
    if (vd < 0.7) p += 0.03;
    else if (vd > 1.3) p -= 0.03;
  }

  if (tn === 'cald') {
    const d = r < -30 ? -0.02 : 0.03;
    p += d;
    if (r < -30) addM(0.03, `Tonul cald convinge greu când relația e ${nf(r)}`);
    else addP(0.03, 'Tonul cald menține deschiderea');
  } else if (tn === 'sobru') {
    const d = rival ? 0.08 : 0.02;
    p += d;
    if (rival) addP(0.08, 'Tonul sobru dă rezultate mai bune cu un rival');
  } else if (tn === 'ferm') {
    if (ratio >= 2) {
      const d = clamp(0.06 + Math.log2(ratio) * 0.04, 0.08, 0.18);
      p += d;
      addP(d, `Ton ferm susținut de o forță de ${rx(ratio)} ori mai mare`);
    } else {
      p -= 0.09;
      addM(0.09, `Ton ferm, dar forța ta e de doar ${rx(ratio)} ori a lor`);
    }
  } else if (tn === 'dur') {
    if (canBully) {
      const d = clamp(0.1 + Math.log2(ratio) * 0.04, 0.14, 0.24);
      p += d;
      addP(d, `Forță de ${rx(ratio)} ori mai mare și fără aliați puternici`);
    } else if (ally && ally.p >= pMe * 0.6) {
      p -= 0.22;
      addM(0.22, `Au un aliat puternic: ${N(ally.id)}`);
    } else {
      p -= 0.18;
      addM(0.18, `Ton dur, dar forța ta e de doar ${rx(ratio)} ori a lor`);
    }
  }

  let rivT:Id|null = null;
  if (ask === 'com') {
    if (sh >= 0.015) {
      const d = clamp(sh * 1.4, 0.02, 0.14);
      p += d;
      addP(d, `Pondere de ${pc(sh * 100)} în comerțul tău`);
    }
    if (ai.g?.some((g:{k:string}) => g.k === 'com')) {
      p += 0.08;
      addP(0.08, 'Caută piețe noi pentru export');
    }
    if ((c.gr || 0) < 1) {
      p += 0.06;
      addP(0.06, `Economia lor crește cu doar ${pc(c.gr || 0)}`);
    }
  } else if (ask === 'nag') {
    if (near(s.me, id)) {
      p += 0.06;
      addP(0.06, 'Graniță apropiată și nevoie de calm');
    }
    if (ratio >= 1.5) {
      const d = clamp(Math.log2(ratio) * 0.07, 0.04, 0.18);
      p += d;
      addP(d, `Forța ta militară e de ${rx(ratio)} ori mai mare`);
    }
    if (ai.g?.some((g:{k:string}) => g.k === 'pace')) {
      p += 0.08;
      addP(0.08, 'Vor să reducă tensiunile militare');
    }
  } else if (ask === 'bani') {
    if (ai.b < -4) {
      p -= 0.12;
      addM(0.12, `Bugetul lor are deficit de ${pc(-ai.b)} din PIB`);
    }
    if (ai.d > 90) {
      p -= 0.1;
      addM(0.1, `Datoria lor e de ${pc(ai.d, 0)} din PIB`);
    }
    if (ai.b > 1) {
      p += 0.09;
      addP(0.09, `Bugetul lor are excedent de ${pc(ai.b)} din PIB`);
    }
  } else if (ask === 'san0') {
    if (ai.i > 8) {
      p += 0.08;
      addP(0.08, `Inflația lor e de ${pc(ai.i)}`);
    }
    if ((c.gr || 0) < 0.8) {
      p += 0.08;
      addP(0.08, `Economia lor are ritm de ${pc(c.gr || 0)}`);
    }
    if (s.san?.[s.me + '>' + id]) {
      p -= 0.1;
      addM(0.1, 'Și tu ai sancțiuni active împotriva lor');
    }
  } else if (ask === 'vot') {
    if (G.allies(s, s.me).has(id)) {
      p += 0.14;
      addP(0.14, 'Sunteți aliați militari');
    }
    if (ai.v?.includes(s.me)) {
      p -= 0.16;
      addM(0.16, 'Te consideră un rival strategic');
    }
  } else if (ask === 'riv') {
    rivT = findRiv(s, id);
    if (rivT) {
      const rt = rel(s, id, rivT);
      const pen = clamp((rt - 10) * 0.003, 0.04, 0.24);
      p -= pen;
      addM(pen, `${N(rivT)}: relația dintre ele e ${nf(rt)}`);
      if (G.allies(s, id).has(rivT)) {
        p -= 0.22;
        addM(0.22, `${N(rivT)} face parte dintre aliații lor`);
      }
    }
  } else if (ask === 'ced') {
    const pr = clamp(Math.log2(ratio) * 0.13, -0.26, 0.28);
    p += pr;
    if (ratio >= 1.4) addP(pr, `Forța ta militară e de ${rx(ratio)} ori mai mare`);
    else if (ratio <= 0.7) addM(-pr, `Forța lor e de ${rx(1 / ratio)} ori mai mare`);
    if (ally && ally.p >= pMe * 0.5) {
      p -= 0.18;
      addM(0.18, `Au un aliat puternic: ${N(ally.id)}`);
    }
    if ((c.st || 50) < 40) {
      p += 0.08;
      addP(0.08, `Stabilitatea lor e scăzută (${nf(c.st || 0)} din 100)`);
    }
  }

  if (offer) {
    const u = G.unit(s);
    if (offer === 'bani') {
      const amt = u * 3;
      const val = amt / Math.max(0.02, c.gdp || 0.02);
      const b = 0.1 + clamp(val * 28, 0, 0.26) + (ai.b < -4 || ai.d > 85 ? 0.07 : 0);
      p += b;
      addP(b, `Oferi ${M(amt)}${ai.b < -4 ? `, iar deficitul lor e ${pc(-ai.b)}` : ''}`);
    } else if (offer === 'arme') {
      const b = 0.14 + (G.atWar(s, id) ? 0.14 : 0) + (ai.g?.some((g:{k:string}) => g.k === 'arm') ? 0.08 : 0);
      p += b;
      addP(b, `Oferi armament de ${M(u * 2.5)}${G.atWar(s, id) ? ' unei țări în război' : ''}`);
    } else if (offer === 'san0') {
      const b = 0.22 + ((c.gr || 0) < 1 ? 0.08 : 0) + (ai.i > 8 ? 0.05 : 0);
      p += b;
      addP(b, 'Ridicarea sancțiunilor contează pentru economia lor');
    } else if (offer === 'lauda') {
      const b = 0.07 + (r < 0 ? 0.03 : 0);
      p += b;
      addP(b, 'Lauda publică aduce prestigiu politic');
    } else if (offer === 'vot') {
      const b = 0.12 + (ai.g?.some((g:{k:string}) => g.k === 'inf') ? 0.05 : 0);
      p += b;
      addP(b, 'Oferi sprijin la ONU timp de 12 luni');
    }
  }

  plus.sort((a, b) => b.w - a.w);
  minus.sort((a, b) => b.w - a.w);

  return {
    p: ask ? clamp(p, 0.03, 0.96) : 1,
    plus: plus.slice(0, 3).map(x => x.t),
    minus: minus.slice(0, 3).map(x => x.t),
    ratio,
    canBully,
    rivT,
    r
  };
};

export const preview = (s:GameState, id:Id, tone:string, ask:string, offer:string) => {
  if (!validId(s, id)) return { p: 0, plus: [], minus: [] };
  const aKey = asks(s, id).some(x => x.k === ask) ? ask : '';
  const oKey = offers(s, id).some(x => x.k === offer) ? offer : '';
  const ev = evaluate(s, id, tone, aKey, oKey);
  return { p: ev.p, plus: ev.plus, minus: ev.minus };
};

const applyOffer = (s:GameState, id:Id, offer:string, e:TalkRec, r0:number) => {
  if (!offer) return;
  const u = G.unit(s);
  const c = s.C[id];
  if (offer === 'bani') {
    const x = u * 3;
    G.pay(s, x, 'adm', 'Ajutor: ' + N(id));
    const g = clamp(x / Math.max(0.02, c.gdp || 0.02) * 800, 2, 16);
    changeRel(s, id, g, 'Ajutor financiar oferit');
    G.mood(s, { nat: -1.4, mun: -0.5, tin: 0.4 });
    c.st = clamp((c.st || 50) + g * 0.15);
    G.news(s, `${N(s.me)} ${V(s.me, 'trimite', 'trimit')} ajutor: ${N(id)}`, `${M(x)}.`, { me: 1, c: id });
  } else if (offer === 'arme') {
    const x = u * 2.5;
    G.pay(s, x, 'apa', 'Echipament militar: ' + N(id));
    const me = G.me(s);
    me.mw = Math.max(0.5, (me.mw ?? 1) - 0.006);
    const w = (s.wars || []).find(q => G.inWar(s, q, id) && !G.inWar(s, q, s.me));
    if (w) {
      const z = w.a.includes(id) ? 'a' : 'd';
      w['h' + z] = (w['h' + z] || 0) + x * 0.05;
    }
    changeRel(s, id, 7, 'Echipament militar oferit');
    G.mood(s, { nat: -0.6 });
    G.news(s, `${N(s.me)} ${V(s.me, 'trimite', 'trimit')} armament: ${N(id)}`, `Pachetul valorează ${M(x)}.`, { me: 1, c: id, war: 1 });
  } else if (offer === 'san0') {
    if (s.san?.[s.me + '>' + id] && !euSan(s, s.me, id)) {
      delete s.san[s.me + '>' + id];
      changeRel(s, id, 10, 'Ai ridicat sancțiunile');
      G.news(s, `${N(s.me)} ${V(s.me, 'ridică', 'ridică')} sancțiunile: ${N(id)}`, '', { me: 1, c: id });
    }
  } else if (offer === 'lauda') {
    changeRel(s, id, 3.5, 'Laudă publică');
    if (r0 < 0) G.mood(s, { nat: -1.5 });
  } else if (offer === 'vot') {
    e.dat = s.m + 12;
    changeRel(s, id, 3, 'Sprijin promis la ONU');
  }
};

const applyAsk = (s:GameState, id:Id, ask:string, e:TalkRec, rivT?:Id|null) => {
  if (!ask) return;
  s.cnt ??= {};
  s.tr ??= {};
  if (ask === 'san0') {
    if (s.san?.[id + '>' + s.me] && !euSan(s, id, s.me)) {
      delete s.san[id + '>' + s.me];
      changeRel(s, id, 8, 'Au ridicat sancțiunile');
      G.news(s, `${N(id)} ${V(id, 'ridică', 'ridică')} sancțiunile`, 'Măsura a fost convenită în discuția bilaterală.', { me: 1, c: id });
    }
  } else if (ask === 'com') {
    if (!G.tr(s, s.me, id).com) {
      (s.tr[key(s.me, id)] ??= {}).com = s.m + 1;
      s.cnt.deals = (s.cnt.deals || 0) + 1;
      changeRel(s, id, 6, 'Acord comercial negociat');
      G.mood(s, { ant: 2.5, fer: -1.2 });
      G.news(s, `Acord comercial: ${N(s.me)} și ${N(id)}`, 'Vămile scad în ambele sensuri.', { me: 1, big: 1, c: id });
    }
  } else if (ask === 'nag') {
    if (!G.tr(s, s.me, id).nag) {
      (s.tr[key(s.me, id)] ??= {}).nag = s.m + 1;
      s.cnt.deals = (s.cnt.deals || 0) + 1;
      changeRel(s, id, 7, 'Pact de neagresiune negociat');
      G.news(s, `Pact de neagresiune: ${N(s.me)} și ${N(id)}`, 'Cele două armate se retrag de la graniță.', { me: 1, big: 1, c: id });
    }
  } else if (ask === 'bani') {
    const x = askSum(s, id);
    G.earn(s, x, 'adm', 'Sprijin primit: ' + N(id));
    changeRel(s, id, -4, 'Sprijin financiar acordat');
    G.news(s, `${N(id)} ${V(id, 'acordă', 'acordă')} sprijin financiar`, `${M(x)} intră în fond.`, { me: 1, c: id });
  } else if (ask === 'vot') {
    e.vot = s.m + 12;
    changeRel(s, id, 2, 'Sprijin promis la ONU');
  } else if (ask === 'riv') {
    const T = rivT && !s.C[rivT]?.dead ? rivT : findRiv(s, id);
    if (T) {
      addRel(s, id, T, -16);
      changeRel(s, id, 2, `Distanțare: ${N(T)}`);
      G.news(s, `${N(id)}: relație mai rece cu ${N(T)}`, `Relația dintre ele scade cu 16 puncte după discuția bilaterală.`, { me: 1, c: id });
    }
  } else if (ask === 'ced') {
    e.ced = s.m;
    changeRel(s, id, -3, 'Au cedat într-o criză');
    const c = C.withMe(s, id);
    if (c) C.yieldBy(s, c, C.sideOf(c, id)!);
  }
};

const pickCounter = (s:GameState, id:Id, tone:string, ask:string, offer:string) => {
  const ai = aiOf(s, id);
  const cands = offers(s, id).filter(o => o.k && o.k !== (offer || ''));
  if (!cands.length) return null;
  const pref = (o:Ask) => {
    let w = evaluate(s, id, tone, ask, o.k).p;
    if (o.k === 'san0') w += 0.15;
    if (o.k === 'arme' && G.atWar(s, id)) w += 0.12;
    if (o.k === 'bani' && (ai.b < -3 || ai.d > 80)) w += 0.08;
    if (o.k === 'vot' && ai.g?.some((g:{k:string}) => g.k === 'inf')) w += 0.05;
    return w;
  };
  cands.sort((a, b) => pref(b) - pref(a));
  return { k: cands[0].k, n: cands[0].n };
};

export const talk = (s:GameState, id:Id, tone:string, ask:string, offer:string) => {
  const blocked = can(s, id);
  if (blocked) return { r: 'vorba', t: 'Discuție blocată', b: blocked, d: 0, co: null };

  const tn = TONES[tone] ? tone : 'sobru';
  const aList = asks(s, id);
  const oList = offers(s, id);
  const aItem = aList.find(x => x.k === ask) || aList[0];
  const oItem = oList.find(x => x.k === offer) || oList[0];
  const aKey = aItem.k;
  const oKey = oItem.k;

  const ev = evaluate(s, id, tn, aKey, oKey);
  const r0 = rel(s, s.me, id);
  const e = rec(s, id);
  s.ag = (s.ag || 0) + 1;
  e.last = s.m;
  delete e.co;

  if (tn === 'cald') changeRel(s, id, r0 < -30 ? 1.5 : 3.5, 'Discuție cu ton cald');
  else if (tn === 'ferm' && ev.ratio < 2) changeRel(s, id, -2, 'Ton ferm fără avantaj clar');
  else if (tn === 'dur') {
    e.ins = (e.ins || 0) + 1;
    e.insM = s.m;
    changeRel(s, id, ev.canBully ? -5 : -7, 'Ton dur în discuție');
  }

  if (!aKey) {
    if (oKey) applyOffer(s, id, oKey, e, r0);
    const d = rel(s, s.me, id) - r0;
    const t = `${N(id)}: schimb de opinii`;
    const b = oKey
      ? `Oferta ta a ajuns la ei: ${lcFirst(oItem.n)}.`
      : 'Fără cereri și fără oferte.';
    pushHist(e, s.m, oKey ? `Discuție (${lcFirst(TONES[tn].n)}), ofertă: ${lcFirst(oItem.n)}.` : `Discuție cu ton ${lcFirst(TONES[tn].n)}.`);
    return { r: 'vorba', t, b, d, co: null };
  }

  const roll = rnd(s);
  if (roll < ev.p) {
    if (oKey) applyOffer(s, id, oKey, e, r0);
    applyAsk(s, id, aKey, e, ev.rivT);
    const d = rel(s, s.me, id) - r0;
    const t = `${N(id)}: cerere acceptată`;
    const b = `${ev.plus[0] ? ev.plus[0] + '. ' : ''}Șansa estimată era ${pc(ev.p * 100, 0)}.`;
    pushHist(e, s.m, `Cerere acceptată: ${lcFirst(aItem.n)}.`);
    return { r: 'da', t, b, d, co: null };
  }

  if (roll < ev.p + 0.2) {
    const co = pickCounter(s, id, tn, aKey, oKey);
    if (co) {
      e.co = { ask: aKey, offer: co.k, m: s.m, ...(ev.rivT ? { T: ev.rivT } : {}) };
      const d = rel(s, s.me, id) - r0;
      const t = `${N(id)}: contraofertă`;
      const b = `Au fost aproape să accepte (${pc(ev.p * 100, 0)}). În schimb cer: ${lcFirst(co.n)}.`;
      pushHist(e, s.m, `Contraofertă: ${lcFirst(aItem.n)}.`);
      return { r: 'contra', t, b, d, co };
    }
  }

  const d = rel(s, s.me, id) - r0;
  const t = `${N(id)}: cerere refuzată`;
  const b = `${ev.minus[0] ? ev.minus[0] + '. ' : ''}Șansa estimată era ${pc(ev.p * 100, 0)}.`;
  pushHist(e, s.m, `Cerere refuzată: ${lcFirst(aItem.n)}.`);
  return { r: 'nu', t, b, d, co: null };
};

export const counter = (s:GameState, id:Id, yes:unknown) => {
  const e = peek(s, id);
  if (!e?.co) return 'Nu există nicio contraofertă în așteptare.';
  if (!validId(s, id)) {
    delete e.co;
    return 'Țara nu mai există ca stat.';
  }
  if (e.co.m !== s.m) {
    const m = e.co.m;
    delete e.co;
    return `Contraofertă expirată. Era valabilă doar în ${dateOf(m)}.`;
  }
  if (!yes) {
    delete e.co;
    changeRel(s, id, -1, 'Ai refuzat contraoferta');
    pushHist(e, s.m, 'Contraofertă refuzată.');
    return `${N(id)}: ai refuzat contraoferta.`;
  }
  if (s.op) return 'Ești în opoziție. Nu poți încheia înțelegerea.';

  const co = e.co;
  delete e.co;
  const r0 = rel(s, s.me, id);
  applyOffer(s, id, co.offer, e, r0);
  applyAsk(s, id, co.ask, e, co.T);
  const d = rel(s, s.me, id) - r0;
  pushHist(e, s.m, 'Contraofertă acceptată.');
  return `${N(id)}: înțelegere încheiată. Schimbare relație: ${d > 0 ? '+' : ''}${nf(d)}.`;
};

export const step = (s:GameState) => {
  const tk = ensure(s);
  for (const id of Object.keys(tk)) {
    const e = tk[id];
    if (!e || typeof e !== 'object') {
      delete tk[id];
      continue;
    }
    if (e.co && e.co.m < s.m) delete e.co;
    if (e.vot != null && s.m >= e.vot) e.vot = null;
    if (e.dat != null && s.m >= e.dat) e.dat = null;
    if (e.ins > 0) {
      const ref = e.insM ?? e.last ?? 0;
      if (s.m - ref >= 24) {
        e.ins = Math.max(0, e.ins - 1);
        e.insM = s.m;
      }
    }
  }
};

export const mem = (s:GameState, id:Id) => {
  const e = peek(s, id);
  if (!e) return [];
  const out = [];
  if (e.ins > 0) {
    out.push(e.ins === 1 ? 'Țin minte o jignire din partea ta.' : `Țin minte ${nf(e.ins)} jigniri din partea ta.`);
  }
  if (e.vot != null && e.vot > s.m) {
    out.push(`Te susțin la voturile ONU până în ${dateOf(e.vot)}.`);
  }
  if (e.dat != null && e.dat > s.m) {
    out.push(`Ai promis sprijin la ONU până în ${dateOf(e.dat)}.`);
  }
  if (e.ced != null && s.m - e.ced < 36) {
    out.push(`Au cedat într-o criză în ${dateOf(e.ced)}.`);
  }
  if (e.co && e.co.m === s.m) {
    out.push('Există o contraofertă deschisă luna aceasta.');
  }
  return out;
};
