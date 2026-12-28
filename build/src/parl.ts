// MODUL parl.js
import type {GameState,Law,Party,Minister,Ev,ParlState,ParlBill,ParlAsk,ParlBudget} from './types';
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as B from './gov';
import {cur} from './ist';
import {LAWS,CAT} from './laws';
import {TEM,ideo,near2} from './par';

const OPP='Asta decide guvernul.';
const r1=(x:number)=>{const v=Math.round((Number.isFinite(x)?x:0)*10)/10;return v===0?0:v};
const r2=(x:number)=>{const v=Math.round((Number.isFinite(x)?x:0)*100)/100;return v===0?0:v};
const r3=(x:number)=>{const v=Math.round((Number.isFinite(x)?x:0)*1000)/1000;return v===0?0:v};

const TH_SP:Record<string,string>={
  san:'san',edu:'edu',soc:'soc',ind:'cer',
  tax:'adm',ant:'ord',ord:'ord',suv:'apa',
  agr:'inf',lib:'edu',med:'inf',eur:'adm'
};
const CAT_TH:Record<string,string[]>={
  eco:['ind','tax'],soc:['soc','san','edu'],stat:['ant','ord'],
  lib:['lib','eur'],med:['med','agr'],ap:['suv','ord']
};
const BY_LABEL:Record<string,string>={cet:'Inițiativă cetățenească',reg:'Inițiativa regiunilor',cons:'Consiliul facțiunilor'};
const ST_LABEL:Record<string,string>={com:'În comisie',cam:'Camera principală',sen:'A doua cameră'};

const JOBS:Record<string,string[]>={
  fin:['a coordonat bugetul unei mari companii','a lucrat în banca centrală','a condus direcția de finanțe locale','a gestionat fonduri de investiții'],
  ext:['zece ani în diplomație','a reprezentat țara la o organizație internațională','a condus o ambasadă într-o capitală europeană','a negociat acorduri comerciale externe'],
  apa:['a avut funcții de comandă în armată','a coordonat planificarea strategică la apărare','a lucrat în industria de apărare','a condus un centru de analiză militară'],
  int:['a condus o structură de ordine publică','a lucrat în managementul situațiilor de urgență','a coordonat administrația dintr-un județ mare','a gestionat servicii de siguranță publică'],
  jus:['a practicat dreptul constituțional','a lucrat ca magistrat în instanțe superioare','a predat drept penal la universitate','a coordonat reforme procedurale în justiție'],
  san:['a condus un spital județean','a gestionat programe naționale de sănătate','a lucrat ca specialist în sănătate publică','a coordonat achiziții medicale și rețele de clinici'],
  mun:['a lucrat în asigurări sociale și pensii','a negociat contracte colective la nivel național','a condus o agenție de ocupare a forței de muncă','a coordonat programe pentru familii și tineri'],
  edu:['a predat la universitate timp de două decenii','a condus un inspectorat școlar','a coordonat programe de cercetare europeană','a gestionat o facultate tehnică'],
  eco:['a condus o firmă de producție industrială','a analizat piețe europene în mediul privat','a gestionat proiecte de digitalizare și servicii','a lucrat în consultanță economică'],
  tra:['a condus o companie de căi ferate','a coordonat șantiere majore de autostrăzi','a gestionat un port sau un aeroport','a lucrat în planificarea rețelelor de transport'],
  ene:['a condus o companie de energie electrică','a gestionat proiecte de gaze și distribuție','a coordonat investiții în energie regenerabilă','a lucrat în autoritatea de reglementare energetică'],
  med:['a lucrat în protecția pădurilor și a apelor','a condus proiecte de monitorizare a aerului','a coordonat evaluări de mediu pentru investiții','a predat științele mediului'],
  agr:['a administrat o fermă mare și o cooperativă','a coordonat programe de irigații','a lucrat în plăți și subvenții agricole','a gestionat exportul de produse alimentare'],
  dez:['a condus o primărie de oraș mediu','a coordonat lucrări publice la nivel județean','a gestionat proiecte de urbanism și cadastru','a lucrat în reforma administrației locale'],
  fon:['a gestionat proiecte finanțate din fonduri europene','a coordonat proceduri de audit și absorbție','a lucrat la o direcție de investiții publice','a redactat programe regionale de dezvoltare'],
  cul:['a condus un teatru sau un muzeu național','a coordonat festivaluri și proiecte culturale','a lucrat în editoriale și media publică','a gestionat restaurarea monumentelor istorice'],
  cab:['a condus cancelaria unei instituții publice','a coordonat comunicarea unor campanii naționale','a lucrat în analiză politică și relații instituționale','a gestionat agenda unui minister mare']
};
const JOBS_GEN=['a lucrat în administrația publică centrală','a predat într-o instituție de învățământ superior','a condus proiecte de modernizare în sectorul privat','a gestionat bugete și echipe în instituții mari'];

const isElP=(s:GameState)=>Boolean(s&&G.isEl(s)&&Array.isArray(s.par)&&s.par.length>0);
const ownP=(s:GameState)=>Array.isArray(s?.par)?s.par.find(p=>p&&p.me)||null:null;
const byName=(s:GameState,n:string)=>Array.isArray(s?.par)?s.par.find(p=>p&&p.n===n)||null:null;
const lawById=(id:string)=>LAWS.find(l=>l.id===id)||null;
const safeCur=(s:GameState,k:string,fb=1)=>{try{const v=cur(s,k);return Number.isFinite(v)?clamp(Math.round(v),0,3):fb}catch{return fb}};
const safeBal=(s:GameState)=>{try{const b=G.bal(s);return Number.isFinite(b)?b:0}catch{return 0}};
const lawAlign=(p:{e:number;l:number}|null|undefined,l:Law|null|undefined,rep?:number|boolean)=>{
  if(!p||!l||!Array.isArray(l.v))return 0;
  const vx=rep?-l.v[0]:l.v[0],vy=rep?-l.v[1]:l.v[1];
  const n=Math.hypot(vx,vy)||1;
  return((Number.isFinite(p.e)?p.e:0)*vx+(Number.isFinite(p.l)?p.l:0)*vy)/n;
};
const thMatch=(th:string[]|null|undefined,l:Law|null|undefined)=>{
  if(!Array.isArray(th)||!l)return 0;
  const want=CAT_TH[l.k]||[];
  return th.some(t=>want.includes(t))?0.18:0;
};
const byLabel=(by:string)=>BY_LABEL[by]||by||'Necunoscut';
const addHi=(st:ParlState,m:number,t:string,ok:number|boolean)=>{
  st.hi.unshift({m,t,ok:ok?1:0});
  if(st.hi.length>8)st.hi.length=8;
};
const normBill=(b:any):ParlBill|null=>{
  if(!b||typeof b!=='object'||!lawById(b.law))return null;
  return{
    id:Number.isFinite(b.id)?Math.round(b.id):1,
    law:String(b.law),
    rep:b.rep?1:0,
    by:typeof b.by==='string'?b.by:'cet',
    m0:Number.isFinite(b.m0)?Math.round(b.m0):0,
    m1:Number.isFinite(b.m1)?Math.round(b.m1):3,
    st:b.st==='cam'||b.st==='sen'?b.st:'com',
    pos:b.pos==='da'||b.pos==='nu'||b.pos==='am'?b.pos:null,
    ad:b.ad&&typeof b.ad==='object'?b.ad:{},
    d2:b.d2?1:0,
    sw:b.sw?1:0
  };
};
const normBg=(bg:any,s:GameState):ParlBudget|null=>{
  if(!bg||typeof bg!=='object'||!Array.isArray(bg.ask))return null;
  return{
    y:Number.isFinite(bg.y)?Math.round(bg.y):2027+Math.floor((s?.m||0)/12),
    ask:bg.ask.filter((a:any)=>a&&typeof a.n==='string'&&typeof a.k==='string'&&Number.isFinite(a.x)).map((a:any)=>({
      n:a.n,
      k:G.SP?.[a.k]?a.k:'soc',
      x:r2(clamp(a.x,0.01,0.5))
    })),
    m1:Number.isFinite(bg.m1)?Math.round(bg.m1):(s?.m||0)+2,
    pos:bg.pos&&typeof bg.pos==='object'?bg.pos:{},
    pv:Number.isFinite(bg.pv)?clamp(Math.round(bg.pv),0,6):0,
    rd:Number.isFinite(bg.rd)?clamp(Math.round(bg.rd),1,2):1
  };
};
const ro=(s:GameState):ParlState=>{
  const st=s&&s.p10&&typeof s.p10==='object'?s.p10:null;
  if(!st)return{v:1,b:[],n:1,cd:{},bg:null,hi:[],cv:{},bs:[],qr:0};
  return{
    v:1,
    b:Array.isArray(st.b)?st.b.map(normBill).filter(Boolean) as ParlBill[]:[],
    n:Number.isFinite(st.n)?Math.round(st.n):1,
    cd:st.cd&&typeof st.cd==='object'?st.cd:{},
    bg:normBg(st.bg,s),
    hi:Array.isArray(st.hi)?st.hi.slice(0,8):[],
    cv:st.cv&&typeof st.cv==='object'?st.cv:{},
    bs:Array.isArray(st.bs)?st.bs:[],
    qr:Number.isFinite(st.qr)?st.qr:0
  };
};

export const ensure=(s:GameState):ParlState=>{
  const st=s.p10&&typeof s.p10==='object'?s.p10:(s.p10={} as ParlState);
  st.v=1;
  st.b=Array.isArray(st.b)?st.b.map(normBill).filter(Boolean) as ParlBill[]:[];
  st.n=Number.isFinite(st.n)&&st.n>=1?Math.round(st.n):1;
  for(const b of st.b)if(b.id>=st.n)st.n=b.id+1;
  if(!st.cd||typeof st.cd!=='object')st.cd={};
  st.bg=normBg(st.bg,s);
  st.hi=Array.isArray(st.hi)?st.hi.slice(0,8):[];
  if(!st.cv||typeof st.cv!=='object')st.cv={};
  st.bs=Array.isArray(st.bs)?st.bs.filter(x=>x&&typeof x.k==='string'&&Number.isFinite(x.x)&&Number.isFinite(x.m1)):[];
  st.qr=r3(clamp(Number.isFinite(st.qr)?st.qr:0,-6,0));
  return st;
};

export const eff=(s:GameState)=>{
  const st=ro(s);
  let g=0,sb=0;
  if(st.bg&&st.bg.pv>0){
    g-=0.15;
    sb-=4;
  }
  if(st.qr!==0)sb+=st.qr;
  if(Array.isArray(s?.cab)&&s.cab.length){
    let totDx=0,cnt=0;
    for(const p of s.cab){
      if(!p||!Number.isFinite(p.x0)||!Number.isFinite(p.sk))continue;
      const dx=clamp(p.sk-p.x0!,0,6);
      if(dx>0)totDx+=dx;
      cnt++;
    }
    if(cnt>0&&totDx>0){
      const avg=totDx/cnt;
      g+=avg*0.015;
      sb+=avg*0.12;
    }
  }
  return{
    g:r3(clamp(g,-0.5,0.25)),
    st:r3(clamp(sb,-10,2)),
    inf:0,
    exp:0,
    rev:0,
    m:{}
  };
};

export const aiEff=()=>({g:0,st:0});

// ---------- Partea 1: proiecte de lege ----------
export const voteB=(s:GameState,b:ParlBill|null|undefined)=>{
  if(!isElP(s)||!b)return{L:[],y:0,tot:0,need:0};
  const l=lawById(b.law);
  if(!l)return{L:[],y:0,tot:0,need:0};
  const propP=byName(s,b.by);
  const L:{n:string;c:string;s:number;y:number}[]=[];
  for(const p of s.par!){
    if(!p||!(p.s>0))continue;
    const al=lawAlign(p,l,b.rep);
    let x=0.42+al*0.55;
    if(p.n===b.by)x+=0.45;
    else if(propP&&propP.gov&&p.gov)x+=0.2;
    else if(propP&&!propP.gov&&p.gov&&!p.me)x-=0.12;
    if(b.by==='cet')x+=0.06+clamp((p.l||0)*0.08,-0.08,0.1);
    else if(b.by==='reg')x+=(p.k==='reg'||p.th?.includes('agr')?0.16:-0.02);
    const pr=clamp((Number.isFinite(p.rel)?p.rel:50)/100,0,1);
    if(b.pos==='da'){
      if(p.me)x=0.9+(al>-0.2?0.05:-0.05);
      else if(p.gov)x+=0.3*pr;
    }else if(b.pos==='nu'){
      if(p.me)x=0.1+(al<0.2?-0.04:0.05);
      else if(p.gov)x-=0.3*pr;
    }else if(b.pos==='am'){
      if(p.me)x=0.78;
      else if(p.gov)x+=0.12*pr;
      if(!p.me)x=x*0.85+0.08;
    }
    const ad=b.ad&&Number.isFinite(b.ad[p.n])?b.ad[p.n]:0;
    x+=ad;
    if(b.st==='sen'&&b.sw)x+=(hash(`${p.n}${b.id}sen`)-0.5)*0.2;
    x=clamp(x,0.02,0.98);
    const y=clamp(Math.round(x*p.s),0,p.s);
    L.push({n:p.n,c:p.c||'#6b7780',s:p.s,y});
  }
  const tot=sum(L,q=>q.s);
  const y=sum(L,q=>q.y);
  return{L,y,tot,need:Math.floor(tot/2)+1};
};

export const posWhy=(s:GameState,id:number|string,pos:string)=>{
  if(!isElP(s))return'Nu există parlament.';
  if(!['da','nu','am'].includes(pos))return'Poziție invalidă.';
  const b=ro(s).b.find(x=>x.id===id);
  if(!b)return'Proiectul nu mai este în parlament.';
  if(b.pos===pos)return'Ai luat deja această poziție.';
  if(pos==='am'){
    if(s.op)return'În opoziție nu poți cere modificări la proiect.';
    if((s.pc||0)<3)return`Ai nevoie de 3 capital politic. Ai ${nf(Math.floor(s.pc||0))}.`;
    if(G.free(s)<1)return'Agenda e plină luna asta.';
  }else if(pos==='nu'&&!s.op){
    if((s.pc||0)<1)return`Ai nevoie de 1 capital politic. Ai ${nf(Math.floor(s.pc||0))}.`;
  }
  return'';
};

export const setPos=(s:GameState,id:number|string,pos:'da'|'nu'|'am')=>{
  const w=posWhy(s,id,pos);
  if(w)return w;
  const st=ensure(s);
  const b=st.b.find(x=>x.id===id);
  if(!b)return'Proiectul nu mai este în parlament.';
  if(!s.op){
    if(pos==='nu')s.pc=clamp((s.pc||0)-1);
    else if(pos==='am'){s.pc=clamp((s.pc||0)-3);s.ag=Math.min(4,(s.ag||0)+1)}
  }
  b.pos=pos;
  const l=lawById(b.law);
  const nm=l?l.n:b.law;
  if(pos==='da')return`Susții proiectul „${nm}”.`;
  if(pos==='nu')return`Te opui proiectului „${nm}”${s.op?'':' (−1 capital politic)'}.`;
  return`Ai cerut modificări la „${nm}” (−3 capital politic, o săptămână). Dacă trece, reacțiile grupurilor sunt înjumătățite.`;
};

export const dealP=(s:GameState,id:number|string,party:string)=>{
  const p=byName(s,party);
  if(!p)return 0;
  const r=Number.isFinite(p.rel)?p.rel:50;
  return r2(clamp(0.32+(r-50)*0.011+(p.gov?0.1:0),0.12,0.92));
};

export const dealWhy=(s:GameState,id:number|string,party:string,k='pc')=>{
  if(!isElP(s))return'Nu există parlament.';
  const b=ro(s).b.find(x=>x.id===id);
  if(!b)return'Proiectul nu mai este în parlament.';
  if(!b.pos)return'Alege întâi o poziție (susții, te opui sau ceri modificări).';
  const p=byName(s,party);
  if(!p||!(p.s>0))return'Partidul nu are locuri în parlament.';
  if(p.me)return'Nu negociezi cu propriul partid.';
  if(b.ad&&b.ad[party]!=null)return'Ai negociat deja cu acest partid pentru acest proiect.';
  if(k==='min'){
    if(s.op)return'În opoziție nu poți aloca bani din buget.';
  }else if((s.pc||0)<3){
    return`Ai nevoie de 3 capital politic. Ai ${nf(Math.floor(s.pc||0))}.`;
  }
  return'';
};

export const deal=(s:GameState,id:number|string,party:string,k='pc')=>{
  const mode=k==='min'?'min':'pc';
  const w=dealWhy(s,id,party,mode);
  if(w)return w;
  const st=ensure(s);
  const b=st.b.find(x=>x.id===id)!;
  const p=byName(s,party)!;
  let costTxt='';
  if(mode==='pc'){
    s.pc=clamp((s.pc||0)-3);
    costTxt='−3 capital politic';
  }else{
    const x=G.gd(s)*0.0002;
    const dom=TH_SP[p.th?.[0] as string]||'adm';
    G.pay(s,x,dom,`Promisiune parlamentară: ${party}`);
    costTxt=M(x);
  }
  const pr=clamp(dealP(s,id,party)+(mode==='min'?0.12:0),0.12,0.95);
  const dir=b.pos==='nu'?-1:1;
  b.ad=b.ad||{};
  if(rnd(s)<pr){
    b.ad[party]=r2(dir*0.25);
    p.rel=clamp((p.rel??50)+2);
    return`${party} acceptă (${costTxt}, șansă ${pc(pr*100,0)}). Votul se mută cu ${dir>0?'+25%':'−25%'} în direcția cerută.`;
  }
  b.ad[party]=0;
  return`${party} refuză (${costTxt}, șansă ${pc(pr*100,0)}). Nu mai poți relua negocierea pentru acest proiect.`;
};

export const propWhy=(s:GameState,lawId:string,rep=0)=>{
  if(!s.op)return'La guvernare folosești procedura din Legi.';
  if(!isElP(s))return'Nu există parlament.';
  const own=ownP(s);
  if(!own||!(own.s>0))return'Partidul tău nu are locuri în parlament.';
  const l=lawById(lawId);
  if(!l)return'Lege invalidă.';
  if(rep){
    if(s.laws?.[lawId]==null)return'Legea nu este în vigoare.';
  }else{
    if(s.laws?.[lawId]!=null)return'Legea este deja în vigoare.';
    const w=G.lawOk(s,l);
    if(w)return w;
  }
  const st=ro(s);
  if(st.b.some(b=>b.law===lawId))return'Există deja un proiect pentru această lege.';
  if(st.b.length>=4)return'Parlamentul are deja patru proiecte pe rol.';
  if((s.pc||0)<4)return`Ai nevoie de 4 capital politic. Ai ${nf(Math.floor(s.pc||0))}.`;
  if(G.free(s)<1)return'Agenda e plină luna asta.';
  return'';
};

export const prop=(s:GameState,lawId:string,rep=0)=>{
  const w=propWhy(s,lawId,rep);
  if(w)return w;
  const st=ensure(s);
  const own=ownP(s)!;
  const l=lawById(lawId)!;
  s.pc=clamp((s.pc||0)-4);
  s.ag=Math.min(4,(s.ag||0)+1);
  const b:ParlBill={
    id:st.n++,law:l.id,rep:rep?1:0,by:own.n,
    m0:s.m,m1:s.m+3,st:'com',pos:'da',ad:{},d2:0,sw:0
  };
  st.b.push(b);
  G.news(s,`${own.n} depune un proiect: ${l.n}`,`Votul este programat în ${dateOf(b.m1)}.`,{me:1});
  return`Ai depus proiectul „${l.n}” (${rep?'abrogare':'lege nouă'}). Votul are loc în ${dateOf(b.m1)}.`;
};

// ---------- Partea 2: bugetul anual ----------
export const bgVote=(s:GameState)=>{
  if(!isElP(s))return{L:[],y:0,tot:0,need:0};
  const bg=ro(s).bg;
  if(!bg)return{L:[],y:0,tot:0,need:0};
  const bug=safeCur(s,'bug',1);
  const highDef=safeBal(s)<-6;
  const L:{n:string;c:string;s:number;y:number}[]=[];
  for(const p of s.par!){
    if(!p||!(p.s>0))continue;
    const req=bg.ask.find(a=>a.n===p.n);
    const ans=bg.pos?bg.pos[p.n]:null;
    const rl=Number.isFinite(p.rel)?p.rel:50;
    let x=p.me?0.98:p.gov?0.62+(rl-50)*0.008:0.16+(rl-50)*0.005;
    if(req){
      if(ans==='da')x+=p.gov?0.25:0.32;
      else if(ans==='nu')x-=p.gov?0.28:0.15;
    }
    if(highDef&&(p.e||0)>0.25&&!p.me)x-=0.18+(p.e-0.25)*0.15;
    if(bug===3&&!p.me)x-=0.08;
    if(bg.rd>=2&&!p.me)x+=0.08;
    x=clamp(x,0.02,0.99);
    const y=clamp(Math.round(x*p.s),0,p.s);
    L.push({n:p.n,c:p.c||'#6b7780',s:p.s,y});
  }
  const tot=sum(L,q=>q.s);
  const y=sum(L,q=>q.y);
  return{L,y,tot,need:Math.floor(tot/2)+1};
};

export const bgYes=(s:GameState,n:string)=>{
  if(s.op)return OPP;
  const st=ensure(s);
  if(!st.bg)return'Nu există un buget în dezbatere.';
  const req=st.bg.ask.find(a=>a.n===n);
  if(!req)return'Nu există o cerere de la acest partid.';
  if(st.bg.pos[n])return'Ai răspuns deja acestei cereri.';
  const c=G.me(s);
  if(!c||!c.sp)return'Bugetul nu este disponibil.';
  const before=Number.isFinite(c.sp[req.k])?c.sp[req.k]:0;
  G.setSp(s,req.k,before+req.x);
  const applied=r3(Math.max(0,(Number.isFinite(c.sp[req.k])?c.sp[req.k]:before)-before));
  if(applied>0)st.bs.push({k:req.k,x:applied,m1:s.m+12,n});
  st.bg.pos[n]='da';
  const p=byName(s,n);
  if(p)p.rel=clamp((p.rel??50)+6);
  return`Ai acceptat cererea ${n}: +${pc(applied,2)} din PIB pentru ${(G.SP?.[req.k]||req.k).toLowerCase()}, timp de un an.`;
};

export const bgNo=(s:GameState,n:string)=>{
  if(s.op)return OPP;
  const st=ensure(s);
  if(!st.bg)return'Nu există un buget în dezbatere.';
  const req=st.bg.ask.find(a=>a.n===n);
  if(!req)return'Nu există o cerere de la acest partid.';
  if(st.bg.pos[n])return'Ai răspuns deja acestei cereri.';
  st.bg.pos[n]='nu';
  const p=byName(s,n);
  if(p)p.rel=clamp((p.rel??50)-5);
  return`Ai respins cererea de finanțare de la ${n}. Relația scade cu 5 puncte.`;
};

// ---------- Partea 3: miniștri cu trecut ----------
export const cv=(s:GameState,p:Minister|null|undefined)=>{
  if(!p||typeof p!=='object')return{ex:0,pr:'',e:0,l:0,fam:'centrist',need:0};
  const base=`${p.n||''}${p.r||''}${s?.seed??0}`;
  const h1=hash(base),h2=hash(base+'j'),h3=hash(base+'e'),h4=hash(base+'l');
  const age=Number.isFinite(p.age)?p.age:45;
  const sk=Number.isFinite(p.sk)?p.sk:50;
  const ex=clamp(Math.round(Math.max(0,age-25)*(0.45+sk/190)+(h1-0.5)*6),0,30);
  const jl=JOBS[p.r]||JOBS_GEN;
  const pr=jl[Math.floor(h2*jl.length)%jl.length];
  const pt=p.pt?byName(s,p.pt):null;
  const e=r2(clamp(pt?(pt.e||0)+(h3-0.5)*0.36:(h3-0.5)*0.56,-1,1));
  const l=r2(clamp(pt?(pt.l||0)+(h4-0.5)*0.36:(h4-0.5)*0.56,-1,1));
  const fam=ideo(e,l,pt?.th||[]);
  const own=ownP(s);
  const need=own?r2(clamp(Math.hypot(e-(own.e||0),l-(own.l||0))/2.2,0,1)):0;
  return{ex,pr,e,l,fam,need};
};

export const grow=(s:GameState)=>{
  if(!Array.isArray(s?.cab))return;
  for(const p of s.cab){
    if(!p)continue;
    if(!Number.isFinite(p.x0))p.x0=Number.isFinite(p.sk)?p.sk:50;
    const cap=Math.min(95,p.x0!+6);
    if(Number.isFinite(p.sk)&&p.sk<cap)p.sk=r2(clamp(p.sk+0.12,20,cap));
    const c=cv(s,p);
    if(c.need>0.2&&Number.isFinite(p.lo)){
      const tgt=58-c.need*8;
      if(p.lo>tgt)p.lo=r2(clamp(p.lo+(tgt-p.lo)*0.025,15,98));
    }
  }
};

export const clash=(s:GameState)=>{
  if(!Array.isArray(s?.cab)||!ownP(s))return[];
  const out=[];
  for(const p of s.cab){
    if(!p)continue;
    const c=cv(s,p);
    if(c.need>=0.45){
      const rn=B.ROL?.[p.r]||p.r;
      out.push({
        r:p.r,n:p.n,fam:c.fam,need:c.need,
        t:`${p.n} (${rn}): profil ${c.fam}, distanță mare față de partidul tău (${pc(c.need*100,0)}).`
      });
    }
  }
  return out.sort((a,b)=>b.need-a.need);
};

export const pool=(s:GameState,r:string)=>{
  const own=ownP(s);
  const mkOne=(prof:string,fn:(p:Minister)=>void)=>{
    const p=G.mk(s,r);
    fn(p);
    p.sk=Math.round(clamp(p.sk,20,95));
    p.lo=Math.round(clamp(p.lo,15,98));
    p.age=Math.round(clamp(p.age,28,72));
    p.x0=p.sk;
    p.prof=prof;
    return p;
  };
  const milRole=['apa','int','jus'].includes(r);
  const list=[
    mkOne('Tehnocrat',p=>{p.t='teh';p.pt=null;p.sk+=12;p.lo=clamp(p.lo,42,72)}),
    mkOne('Om de partid',p=>{p.t=rnd(s)<0.5?'loi':'dat';p.pt=own?own.n:null;p.lo+=14;p.sk-=3}),
    mkOne('Cu experiență',p=>{p.t='dip';p.age=56+Math.floor(rnd(s)*13);p.sk+=8;p.pt=rnd(s)<0.5?(own?own.n:null):null}),
    mkOne('Tânăr',p=>{p.t=rnd(s)<0.5?'amb':'pop';p.age=29+Math.floor(rnd(s)*8);p.lo-=4}),
    mkOne(milRole?'Carieră militară':'Mediu de afaceri',p=>{p.t=milRole?'dur':'teh';p.pt=null;p.sk+=milRole?5:7;p.lo-=2})
  ];
  s.cand=s.cand||{};
  s.cand[r]={m:s.m,l:list};
  return list;
};

// ---------- pași lunari ----------
const pickLawFor=(s:GameState,st:ParlState,by:string,pObj:{e:number;l:number;th?:string[]}|null)=>{
  const active=new Set(st.b.map(b=>b.law));
  const cands:{l:Law;rep:number;sc:number}[]=[];
  for(const l of LAWS){
    if(active.has(l.id)||(s.lcd?.[l.id]||0)>s.m)continue;
    const inForce=s.laws?.[l.id]!=null;
    const rep=inForce?1:0;
    if(!rep&&G.lawOk(s,l)!=='')continue;
    let sc=0;
    if(pObj){
      sc=lawAlign(pObj,l,rep)+thMatch(pObj.th,l);
    }else if(by==='cet'){
      sc=(rep?-0.2:0.2)+(l.v[1]||0)*0.4+(l.k==='soc'||l.k==='med'||l.k==='stat'?0.25:0);
    }else if(by==='reg'){
      sc=(['desc','agri','zone','locu','verde','foraj'].includes(l.id)?0.65:0.1)+(rep?-0.2:0.2);
    }
    if(sc>0.22)cands.push({l,rep,sc});
  }
  if(!cands.length)return null;
  cands.sort((a,b)=>b.sc-a.sc);
  const top=cands.slice(0,Math.min(4,cands.length));
  return pick(s,top);
};

const stepBills=(s:GameState,st:ParlState)=>{
  const ini=safeCur(s,'ini',1);
  if(ini>=1&&st.b.length<3&&rnd(s)<0.22){
    const props:{by:string;p:Party|null;w:number}[]=[];
    for(const p of s.par!){
      if(!p||!(p.s>0)||p.na)continue;
      const w=p.me?0.45:p.gov?1.0:1.3;
      props.push({by:p.n,p,w});
    }
    if(ini>=2)props.push({by:'cet',p:null,w:0.7});
    if(ini>=3)props.push({by:'reg',p:null,w:0.6});
    if(props.length){
      let r=rnd(s)*sum(props,x=>x.w),ch=props[0];
      for(const x of props)if((r-=x.w)<=0){ch=x;break}
      const picked=pickLawFor(s,st,ch.by,ch.p);
      if(picked){
        const b:ParlBill={
          id:st.n++,law:picked.l.id,rep:picked.rep,by:ch.by,
          m0:s.m,m1:s.m+3,st:'com',pos:null,ad:{},d2:0,sw:0
        };
        st.b.push(b);
        G.news(s,`Proiect nou: ${picked.l.n}`,`${byLabel(ch.by)}. Votul este estimat în ${dateOf(b.m1)}.`,{me:1});
      }
    }
  }

  const cam=safeCur(s,'cam',1);
  for(const b of st.b.slice()){
    const l=lawById(b.law);
    if(!l||(!b.rep&&s.laws?.[b.law]!=null)||(b.rep&&s.laws?.[b.law]==null)){
      st.b=st.b.filter(x=>x!==b);
      continue;
    }
    if(s.m<b.m1-1)b.st='com';
    else if(s.m===b.m1-1)b.st=b.sw?'sen':'cam';
    if(s.m<b.m1)continue;

    if(cam===2&&!b.d2&&rnd(s)<0.25){
      b.d2=1;
      b.m1=s.m+1;
      b.st='sen';
      if(!s.op&&(s.q||[]).length<1&&(st.cd.ev||0)<=s.m&&rnd(s)<0.35){
        st.cd.ev=s.m+5;
        (s.q??=[]).push({k:'psen',bid:b.id,law:b.law,rep:b.rep});
      }else{
        G.news(s,`A doua cameră amână: ${l.n}`,`Votul final se mută în ${dateOf(b.m1)}.`,{me:1});
      }
      continue;
    }

    const v=voteB(s,b);
    let y=0;
    for(const q of v.L)y+=clamp(Math.round(q.y+(rnd(s)-0.5)*q.s*0.1),0,q.s);
    const ok=y>=v.need;

    if(ok&&cam===3&&!b.sw){
      b.sw=1;
      b.m1=s.m+1;
      b.st='sen';
      G.news(s,`${l.n} trece de prima cameră`,`${y} de voturi din ${v.tot}. Luna viitoare votează a doua cameră.`,{me:1});
      continue;
    }

    st.b=st.b.filter(x=>x!==b);
    const propP=byName(s,b.by);
    if(propP&&!propP.me){
      if(b.pos==='da')propP.rel=clamp((propP.rel??50)+6);
      else if(b.pos==='nu')propP.rel=clamp((propP.rel??50)-4);
    }
    s.lcd=s.lcd||{};

    if(ok){
      const vp=!b.rep&&!s.op&&typeof B.vetoP==='function'?(B.vetoP(s,l)||0):0;
      if(vp>0&&rnd(s)<vp){
        s.lcd[l.id]=s.m+4;
        addHi(st,s.m,`Veto: ${l.n}`,0);
        G.news(s,`Veto prezidențial: ${l.n}`,`${s.pr?.n||'Președintele'} respinge legea votată cu ${y} din ${v.tot}.`,{me:1,big:1});
      }else{
        const lUse=b.pos==='am'&&l.g?{...l,g:Object.fromEntries(Object.entries(l.g).map(([k,val])=>[k,val*0.5]))}:l;
        G.enact(s,lUse,b.rep,{y,tot:v.tot});
        s.lcd[l.id]=s.m+6;
        addHi(st,s.m,`${b.rep?'Abrogată':'Votată'}: ${l.n}`,1);
        if(b.pos==='nu'){
          if(!s.op){
            s.pc=clamp((s.pc||0)-3);
            G.mood(s,{all:-1});
          }
          st.qr=r3(clamp((st.qr||0)-1.2,-6,0));
        }
      }
    }else{
      s.lcd[l.id]=s.m+4;
      addHi(st,s.m,`Respinsă: ${l.n}`,0);
      G.news(s,`Parlamentul respinge: ${l.n}`,`${y} de voturi din ${v.tot}. Era nevoie de ${v.need}.`,{me:1});
    }
  }
};

const stepBudget=(s:GameState,st:ParlState)=>{
  const c=G.me(s);
  for(const item of st.bs.slice()){
    if(s.m>=item.m1){
      if(c&&c.sp&&Number.isFinite(c.sp[item.k]))G.setSp(s,item.k,c.sp[item.k]-item.x);
      st.bs=st.bs.filter(x=>x!==item);
    }
  }
  const bug=safeCur(s,'bug',1);
  if(st.bg&&st.bg.pv>0)st.bg.pv--;

  if(s.m%12===9&&bug>=1&&isElP(s)&&!s.op&&!st.bg){
    const ask:ParlAsk[]=[];
    const partners=s.par!.filter(p=>p&&p.gov&&!p.me&&!p.na&&p.s>0);
    for(const p of partners){
      const rl=Number.isFinite(p.rel)?p.rel:50;
      const x=r2(clamp(0.05+Math.max(0,65-rl)*0.004+rnd(s)*0.06,0.05,0.25));
      ask.push({n:p.n,k:TH_SP[p.th?.[0] as string]||'soc',x});
    }
    if(bug>=2){
      const opp=s.par!.filter(p=>p&&!p.gov&&!p.me&&!p.na&&p.s>0).sort((a,b)=>b.s-a.s).slice(0,2);
      for(const p of opp){
        const rl=Number.isFinite(p.rel)?p.rel:50;
        const x=r2(clamp(0.08+Math.max(0,60-rl)*0.004+rnd(s)*0.06,0.05,0.25));
        ask.push({n:p.n,k:TH_SP[p.th?.[0] as string]||'inf',x});
      }
    }
    const y=2028+Math.floor(s.m/12);
    st.bg={y,ask,m1:s.m+2,pos:{},pv:0,rd:1};
    G.news(s,`Proiectul de buget pe ${y} intră în parlament`,`Votul are loc în ${dateOf(st.bg.m1)}. Cereri de finanțare pe masă: ${nf(ask.length)}.`,{me:1});
  }

  if(st.bg&&s.m%12===10&&!st.bg.pv&&!s.op&&(s.q||[]).length<1&&(st.cd.ev||0)<=s.m&&rnd(s)<0.28){
    const open=st.bg.ask.filter(a=>!st.bg!.pos[a.n]&&byName(s,a.n)?.gov);
    if(open.length){
      const q=pick(s,open);
      st.cd.ev=s.m+5;
      (s.q??=[]).push({k:'pbug',n:q.n,dk:q.k,x:q.x});
    }
  }

  if(st.bg&&s.m>=st.bg.m1){
    const v=bgVote(s);
    let y=0;
    for(const q of v.L)y+=clamp(Math.round(q.y+(rnd(s)-0.5)*q.s*0.08),0,q.s);
    if(y>=v.need){
      s.pc=clamp((s.pc||0)+2);
      addHi(st,s.m,`Bugetul ${st.bg.y} adoptat`,1);
      G.news(s,`Bugetul pe ${st.bg.y} a trecut`,`${y} de voturi din ${v.tot}. Capital politic +2.`,{me:1,big:1});
      st.bg=null;
    }else if((st.bg.rd||1)<2){
      st.bg.pv=3;
      st.bg.rd=2;
      st.bg.m1=s.m+3;
      addHi(st,s.m,`Bugetul ${st.bg.y} respins`,0);
      G.news(s,`Bugetul pe ${st.bg.y} a fost respins`,`${y} de voturi din ${v.tot}. Buget provizoriu trei luni până în ${dateOf(st.bg.m1)}.`,{me:1,big:1});
    }else{
      addHi(st,s.m,`Bugetul ${st.bg.y} respins din nou`,0);
      G.news(s,`Al doilea eșec la bugetul pe ${st.bg.y}`,`${y} de voturi din ${v.tot}. Criza politică se agravează.`,{me:1,big:1});
      st.bg=null;
      if(!G.pres(s)&&!s.op)(s.q??=[]).push({k:'motiune'});
    }
  }
};

const checkLawClash=(s:GameState,st:ParlState)=>{
  if(!Array.isArray(s.cab)||!s.cab.length)return;
  for(const k of Object.keys(st.cv)){
    if((k.startsWith('l_')||k.startsWith('r_'))&&st.cv[k]<s.m-3)delete st.cv[k];
  }
  const hit:{l:Law;rep:number}[]=[];
  for(const l of LAWS){
    const m=s.laws?.[l.id];
    if(m!=null&&m>=s.m-1&&m>=0&&st.cv['l_'+l.id]!==m){
      st.cv['l_'+l.id]=m;
      hit.push({l,rep:0});
    }
    const mr=s.rep?.[l.id];
    if(mr!=null&&mr>=s.m-1&&mr>=0&&st.cv['r_'+l.id]!==mr){
      st.cv['r_'+l.id]=mr;
      hit.push({l,rep:1});
    }
  }
  if(!hit.length)return;
  for(const{l,rep}of hit){
    for(const p of s.cab){
      if(!p)continue;
      const c=cv(s,p);
      if(lawAlign(c,l,rep)<-0.6){
        p.lo=clamp((p.lo??50)-4,15,98);
        if(!s.op&&(s.q||[]).length<1&&(st.cd.ev||0)<=s.m&&rnd(s)<0.15){
          st.cd.ev=s.m+5;
          (s.q??=[]).push({k:'pdemis',r2:p.r,mn:p.n,law:l.id,rep});
        }
      }
    }
  }
};

const stepEvents=(s:GameState,st:ParlState)=>{
  if(s.op||(s.q||[]).length>=1||(st.cd.ev||0)>s.m)return;
  if(!isElP(s)){
    if(Array.isArray(s.fac)&&s.fac.length&&rnd(s)<0.07){
      const f=pick(s,s.fac);
      const picked=pickLawFor(s,st,'cons',{e:f.v?.[0]||0,l:f.v?.[1]||0,th:[]});
      if(picked){
        st.cd.ev=s.m+5;
        (s.q??=[]).push({k:'pcons',law:picked.l.id,rep:picked.rep,fk:f.k,fn:f.n});
      }
    }
    return;
  }
  const c=G.me(s);
  const weak=Array.isArray(s.cab)?s.cab.filter(p=>p&&p.r!=='cab'&&((p.sk??50)<40||(c?.corr??0)>55)):[];
  if(weak.length&&rnd(s)<0.08){
    const m=pick(s,weak);
    st.cd.ev=s.m+5;
    (s.q??=[]).push({k:'pcomis',r2:m.r,mn:m.n,rs:(m.sk??50)<40?'sk':'corr'});
    return;
  }
  if(safeCur(s,'ini',1)>=2&&rnd(s)<0.05){
    const picked=pickLawFor(s,st,'cet',null);
    if(picked){
      st.cd.ev=s.m+5;
      (s.q??=[]).push({k:'pinit',law:picked.l.id,rep:picked.rep});
    }
  }
};

export const step=(s:GameState)=>{
  const st=ensure(s);
  const c=G.me(s);
  if(!c||c.dead)return;
  if(Math.abs(st.qr)>0.05)st.qr=r3(st.qr*0.6);
  else st.qr=0;
  grow(s);
  if(isElP(s)){
    stepBills(s,st);
    stepBudget(s,st);
  }
  checkLawClash(s,st);
  stepEvents(s,st);
};

// ---------- evenimente ----------
export const EVS:Record<string,Ev>={
  pcons:(s:GameState,q)=>{
    if(s.op)return null;
    const l=lawById(q.law);
    if(!l||(!q.rep&&s.laws?.[l.id]!=null)||(q.rep&&s.laws?.[l.id]==null))return null;
    const fac=Array.isArray(s.fac)?s.fac.find(f=>f.k===q.fk):null;
    const fn=fac?.n||q.fn||'Consiliul facțiunilor';
    return{
      t:`Propunere din consiliu: ${l.n}`,
      b:`${fn} cere ${q.rep?'abrogarea':'adoptarea'} legii „${l.n}”. ${l.d}`,
      r:'cab',
      a:{pop:1,teh:0,dur:0},
      o:[
        ['Adopți prin decret','Loialitatea facțiunilor apropiate crește',()=>{
          G.enact(s,l,q.rep,{y:1,tot:1});
          if(fac)fac.lo=clamp((fac.lo??50)+8);
          return`Ai semnat decretul pentru „${l.n}”. ${fn}: loialitate +8.`;
        }],
        ['Trimiți la analiză o lună','−2 capital politic, efect amânat',()=>{
          s.pc=clamp((s.pc||0)-2);
          if(fac)fac.lo=clamp((fac.lo??50)-2);
          return`Dosarul „${l.n}” rămâne în analiză. Ai pierdut 2 capital politic.`;
        }],
        ['Respingi propunerea','Facțiunea se supără',()=>{
          if(fac)fac.lo=clamp((fac.lo??50)-9);
          return`Ai respins propunerea. ${fn}: loialitate −9.`;
        }]
      ]
    };
  },
  pdemis:(s:GameState,q)=>{
    if(s.op||!Array.isArray(s.cab))return null;
    const m=s.cab.find(p=>p&&p.r===q.r2);
    if(!m)return null;
    const l=lawById(q.law);
    const ln=l?`„${l.n}”`:'ultima lege';
    return{
      t:`${m.n} amenință cu demisia`,
      b:`${B.ROL?.[q.r2]||q.r2}: spune că nu poate aplica ${ln}, fiind contrar convingerilor sale (loialitate ${nf(m.lo??50)}).`,
      r:'cab',
      a:{pop:2,teh:0,dur:1},
      o:[
        ['Îl convingi să rămână','−4 capital politic, loialitate +8',()=>{
          s.pc=clamp((s.pc||0)-4);
          m.lo=clamp((m.lo??50)+8);
          return`${m.n} rămâne în guvern. Loialitatea urcă la ${nf(m.lo)}.`;
        }],
        ['Îi accepți plecarea','Vine un înlocuitor din partid',()=>{
          const n=G.mk(s,q.r2);
          n.pt=m.pt||null;
          n.x0=n.sk;
          s.cab[s.cab.indexOf(m)]=n;
          G.news(s,`${n.n} preia ${B.ROL?.[q.r2]||q.r2}`,`Îi ia locul lui ${m.n}.`,{me:1});
          return`${m.n} a plecat. ${n.n} preia portofoliul.`;
        }],
        ['Amâni aplicarea legii','−1 capital politic, încredere în scădere',()=>{
          s.pc=clamp((s.pc||0)-1);
          G.mood(s,{all:-1});
          m.lo=clamp((m.lo??50)+4);
          return'Legea rămâne în vigoare, dar aplicarea ei se mișcă mai încet.';
        }]
      ]
    };
  },
  pcomis:(s:GameState,q)=>{
    if(s.op||!isElP(s)||!Array.isArray(s.cab))return null;
    const m=s.cab.find(p=>p&&p.r===q.r2);
    if(!m)return null;
    const whyTxt=q.rs==='corr'?`corupția a ajuns la ${nf(G.me(s)?.corr??50)}`:`evaluarea ministrului este ${nf(m.sk??50)} din 100`;
    return{
      t:'Audiere în comisia parlamentară',
      b:`Deputații îl cheamă pe ${m.n} (${B.ROL?.[q.r2]||q.r2}) la explicații: ${whyTxt}.`,
      r:q.r2,
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Mergi tu să răspunzi','O săptămână din agendă, tensiunea scade',()=>{
          s.ag=Math.min(4,(s.ag||0)+1);
          s.pc=clamp((s.pc||0)+1);
          G.mood(s,{cla:1.2});
          return'Ai preluat întrebările în locul ministrului. Comisia s-a calmat.';
        }],
        ['Lași ministrul să se descurce',`Depinde de pregătire (${nf(m.sk??50)})`,()=>{
          if(rnd(s)<clamp(0.25+(m.sk??50)*0.008,0.2,0.92)){
            m.lo=clamp((m.lo??50)+4);
            G.mood(s,{all:0.6});
            return`${m.n} a venit cu toate cifrele pregătite. Audierea s-a încheiat fără scandal.`;
          }
          G.mood(s,{all:-1.6});
          s.pc=clamp((s.pc||0)-2);
          return`${m.n} s-a încurcat în răspunsuri. Ai pierdut 2 capital politic.`;
        }],
        ['Refuzi invitația','−3 capital politic, stabilitate −2',()=>{
          s.pc=clamp((s.pc||0)-3);
          const c=G.me(s);if(c)c.st=clamp((c.st??50)-2);
          return'Comisia a lăsat scaunul gol pentru camere. Stabilitatea scade cu 2 puncte.';
        }]
      ]
    };
  },
  pinit:(s:GameState,q)=>{
    if(s.op||!isElP(s))return null;
    const l=lawById(q.law);
    if(!l||(!q.rep&&s.laws?.[l.id]!=null)||(q.rep&&s.laws?.[l.id]==null))return null;
    return{
      t:'100.000 de semnături pentru o lege',
      b:`Cetățenii au strâns semnături pentru ${q.rep?'abrogarea':'adoptarea'} legii „${l.n}”. ${l.d}`,
      r:'cab',
      a:{pop:1,teh:0,dur:2},
      o:[
        ['Trimiți proiectul la vot','Intră în calendarul parlamentului',()=>{
          const st=ensure(s);
          st.b.push({id:st.n++,law:l.id,rep:q.rep?1:0,by:'cet',m0:s.m,m1:s.m+3,st:'com',pos:null,ad:{},d2:0,sw:0});
          return`Proiectul „${l.n}” intră pe ordinea de zi pentru ${dateOf(s.m+3)}.`;
        }],
        ['Îl preiei ca proiect al tău','Susținere mai mare din partea ta, −2 capital politic',()=>{
          const st=ensure(s);
          const own=ownP(s);
          s.pc=clamp((s.pc||0)-2);
          st.b.push({id:st.n++,law:l.id,rep:q.rep?1:0,by:own?own.n:'cet',m0:s.m,m1:s.m+3,st:'com',pos:'da',ad:{},d2:0,sw:0});
          G.mood(s,{cla:1.5,tin:1.2});
          return`Ai preluat inițiativa „${l.n}”. Votul este în ${dateOf(s.m+3)}.`;
        }],
        ['Explici de ce nu susții','Încredere ușor mai mică, +1 capital politic',()=>{
          s.pc=clamp((s.pc||0)+1);
          G.mood(s,{all:-1});
          return'Ai publicat un comunicat de respingere. Inițiatorii promit să revină.';
        }]
      ]
    };
  },
  pbug:(s:GameState,q)=>{
    if(s.op||!isElP(s))return null;
    const st=ro(s);
    if(!st.bg)return null;
    const req=st.bg.ask.find(a=>a.n===q.n);
    if(!req||st.bg.pos?.[q.n])return null;
    const half=r2(Math.max(0.02,req.x*0.5));
    const oneOff=G.gd(s)*half/100;
    return{
      t:`${q.n} cere bani pentru votul pe buget`,
      b:`Amenință că votează împotriva bugetului pe ${st.bg.y} fără +${pc(req.x,2)} din PIB la ${(G.SP?.[req.k]||req.k).toLowerCase()}.`,
      r:'fin',
      a:{pop:0,teh:2,dur:2},
      o:[
        ['Accepți cererea integral',`+${pc(req.x,2)} din PIB timp de un an`,()=>bgYes(s,q.n)],
        ['Oferi jumătate, o singură dată',`${M(oneOff)} din fond`,()=>{
          const sm=ensure(s);
          G.pay(s,oneOff,req.k,`Compromis bugetar: ${q.n}`);
          if(sm.bg)sm.bg.pos[q.n]='da';
          const p=byName(s,q.n);if(p)p.rel=clamp((p.rel??50)+2);
          return`Ai plătit ${M(oneOff)} din fond. ${q.n} promite votul pentru buget.`;
        }],
        ['Refuzi cererea','Relația cu partenerul scade',()=>bgNo(s,q.n)]
      ]
    };
  },
  psen:(s:GameState,q)=>{
    if(s.op||!isElP(s))return null;
    const b=ro(s).b.find(x=>x.id===q.bid);
    const l=lawById(q.law);
    if(!b||!l)return null;
    return{
      t:'A doua cameră întoarce un proiect',
      b:`Proiectul „${l.n}” revine cu cereri de revizuire din a doua cameră.`,
      r:'cab',
      a:{pop:0,teh:0,dur:1},
      o:[
        ['Accepți forma cu modificări','Reacții mai blânde la adoptare',()=>{
          const sm=ensure(s);
          const bx=sm.b.find(x=>x.id===q.bid);
          if(bx)bx.pos='am';
          return`Ai acceptat amendamentele pentru „${l.n}”. Votul rămâne în ${dateOf(bx?.m1||s.m+1)}.`;
        }],
        ['Insiști pe varianta inițială','−2 capital politic',()=>{
          s.pc=clamp((s.pc||0)-2);
          return'Proiectul merge neschimbat la votul final.';
        }],
        ['Amâni dezbaterea o lună','Vot întârziat',()=>{
          const sm=ensure(s);
          const bx=sm.b.find(x=>x.id===q.bid);
          if(bx)bx.m1+=1;
          return`Votul pentru „${l.n}” se mută în ${dateOf(bx?.m1||s.m+2)}.`;
        }]
      ]
    };
  }
};

// ---------- interfață ----------
export const view=(s:GameState)=>{
  const st=ro(s);
  const bills=[];
  for(const b of st.b){
    const l=lawById(b.law);
    if(!l)continue;
    const v=voteB(s,b);
    const p=byName(s,b.by);
    bills.push({
      id:b.id,n:l.n,d:l.d,by:byLabel(b.by),
      col:p?.c||(b.by==='cet'?'#2d8a3e':b.by==='reg'?'#7b61a8':'#6b7780'),
      rep:b.rep,m1:b.m1,st:ST_LABEL[b.st]||b.st,pos:b.pos,
      y:v.y,tot:v.tot,need:v.need,L:v.L
    });
  }
  const bg=st.bg?{
    y:st.bg.y,m1:st.bg.m1,pv:st.bg.pv,rd:st.bg.rd,
    ask:st.bg.ask.map(a=>({...a,dn:G.SP?.[a.k]||a.k,ans:st.bg!.pos?.[a.n]||null})),
    vote:bgVote(s)
  }:null;
  return{bills,bg,hi:st.hi.slice()};
};

export const hint=(s:GameState)=>{
  const st=ro(s);
  const out=[];
  for(const b of st.b){
    if(b.m1<=s.m+1){
      const l=lawById(b.law);
      if(l)out.push({id:'b'+b.id,t:`Vot ${b.m1<=s.m?'acum':'luna viitoare'}: ${l.n}`});
    }
  }
  if(st.bg&&(st.bg.m1<=s.m+1||st.bg.pv>0)){
    out.push({
      id:'bg'+st.bg.y,
      t:st.bg.pv>0?`Buget provizoriu (${st.bg.pv} ${st.bg.pv===1?'lună':'luni'}): vot în ${dateOf(st.bg.m1)}`:`Vot pentru bugetul ${st.bg.y}: ${dateOf(st.bg.m1)}`
    });
  }
  return out;
};
