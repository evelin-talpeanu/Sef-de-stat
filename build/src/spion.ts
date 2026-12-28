// MODUL spion.js
import type {GameState,Id,Mine,War,Queued,Ev,Side,Nums,SpionState,SpionBu,SpionBuK} from './types';
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf,person} from './base';
import * as G from './engine';
import * as A from './ai';
import * as Z from './res';
import * as EX from './ext';
import * as FI from './firme';
import * as UB from './umbra';
import * as PA from './pact';

const OPP='Asta decide guvernul.';
const MAX_F=6,MAX_O=3,MAX_AG=4,MAX_LG=10,MAX_KN=32,MAX_AIE=6;

const BU_KEYS:SpionBuK[]=['int','ext','cyb'];
const BU_NAME:Record<string,string>={
  int:'Contraspionaj',
  ext:'Informații externe',
  cyb:'Apărare cibernetică'
};
const BU_COST:Record<string,number[]>={
  int:[.04,.09,.16,.25],
  ext:[.02,.07,.15,.26],
  cyb:[.02,.06,.12,.20]
};
const BU_LVL={
  int:[10,24,38,50],
  ext:[10,26,42,56],
  cyb_i:[3,8,14,20],
  cyb_o:[2,6,11,16]
};

const OV_L=['Puternic','Echilibrat','Slab'];
const OV_D=[
  'Libertățile rămân protejate, dar rezultatele vin mai încet.',
  'Echilibru între ritmul de lucru și controlul parlamentar.',
  'Reacție mai rapidă, însă crește riscul de abuz și scandal.'
];
const OV_LVL=[-5,0,7];
const OV_OWN=[-6,0,8];

const KT:Record<string,string>={
  alegeri:'Interferență electorală',
  media:'Campanie de dezinformare',
  om:'Cârtiță în administrație',
  ciber:'Atac cibernetic',
  bani:'Finanțare opacă'
};
const K_LIST=['alegeri','media','om','ciber','bani'];

const OK:Record<string,{n:string;t:number;cost:number;pc:number;p:number;rk:number}>={
  afla:{n:'Culegere de informații',t:3,cost:1.5,pc:3,p:.08,rk:0},
  influ:{n:'Influență discretă',t:5,cost:3,pc:5,p:-.04,rk:.12},
  proxy:{n:'Sprijin acoperit în conflict',t:4,cost:4,pc:6,p:-.06,rk:.14},
  contra:{n:'Protecție electorală',t:4,cost:2.5,pc:4,p:.10,rk:-.04}
};

const nz0=(x:number)=>x===0?0:x;
const num=(x:any,fb=0):number=>Number.isFinite(x)?x:fb;
const r1=(x:number)=>nz0(Math.round(num(x)*10)/10);
const r2=(x:number)=>nz0(Math.round(num(x)*100)/100);
const r3=(x:number)=>nz0(Math.round(num(x)*1000)/1000);
const alive=(s:GameState,id:Id)=>Boolean(id&&D[id]&&s?.C?.[id]&&!s.C[id].dead);
const gdOf=(s:GameState)=>Math.max(.01,num(G?.gd?.(s),num(s?.C?.[s?.me]?.gdp,num(D[s?.me]?.gdp,.05))));
const unitOf=(s:GameState)=>Math.max(.0001,num(G?.unit?.(s),gdOf(s)*.0005));
const meOf=(s:GameState):Mine=>(G?.me?.(s)||s?.C?.[s?.me]||{gdp:.05,pop:.1,gr:1.5,inf:3,un:6,st:50,corr:40,lib:55,ix:{ord:50,adm:50}}) as Mine;
const safeRel=(s:GameState,a:Id,b:Id)=>a&&b&&D[a]&&D[b]?num(rel(s,a,b),0):0;
const minSk=(s:GameState,r:string)=>{try{return clamp(num(G?.min?.(s,r)?.sk,50),0,100)}catch{return 50}};
const isElOf=(s:GameState)=>{try{return Boolean(G?.isEl?.(s))}catch{return false}};
const elInOf=(s:GameState)=>{try{return num(G?.elIn?.(s),99)}catch{return 99}};
const atWarOf=(s:GameState,a:Id,b?:Id)=>{try{return Boolean(s?.wars?.length&&G?.atWar?.(s,a,b))}catch{return false}};
const inWarOf=(s:GameState,w:War)=>{try{return Boolean(w&&G?.inWar?.(s,w))}catch{return false}};
const sideOf=(w:War,id:Id):Side|null=>{try{return G?.side?.(w,id)||null}catch{return null}};
const alliesOf=(s:GameState,id:Id):Set<Id>=>{try{const a=G?.allies?.(s,id);return a instanceof Set?a:new Set<Id>()}catch{return new Set<Id>()}};
const sameOf=(s:GameState,a:Id,b:Id,L:string[])=>{try{return Boolean(G?.same?.(s,a,b,L))}catch{return false}};
const aiW=(s:GameState,id:Id)=>{if(!id||id===s?.me||!alive(s,id))return null;try{return A?.W?.(s,id)||null}catch{return null}};
const ubList=(s:GameState)=>{try{const l=UB?.list?.(s);return Array.isArray(l)?l:[]}catch{return[]}};
const ubGet=(s:GameState,id:number|string)=>{try{return UB?.get?.(s,id as Id)||null}catch{return null}};
const ubLeak=(s:GameState)=>{try{return clamp(num(UB?.leakRisk?.(s),0),0,100)}catch{return 0}};
const paPacts=(s:GameState)=>{try{const l=PA?.pacts?.(s);return Array.isArray(l)?l:[]}catch{return[]}};
const paLrel=(s:GameState,id:Id)=>{try{return num(PA?.lrel?.(s,id),0)}catch{return 0}};
const zList=(s:GameState,id:Id)=>{try{const l=Z?.list?.(s,id);return Array.isArray(l)?l:[]}catch{return[]}};
const exView=(s:GameState)=>{try{return EX?.view?.(s)||null}catch{return null}};
const fiList=(s:GameState)=>{try{const l=FI?.list?.(s);return Array.isArray(l)?l:[]}catch{return[]}};
const relAdd=(s:GameState,id:Id,x:number,reason:string)=>{if(!id||id===s.me||!alive(s,id)||!Number.isFinite(x)||Math.abs(x)<.5)return;const o=why(reason);try{addRel(s,s.me,id,x)}finally{why(o)}};
const logAdd=(st:SpionState,s:GameState,t:string)=>{st.lg.unshift({m:num(s.m),t:String(t||'').slice(0,120)});if(st.lg.length>MAX_LG)st.lg.length=MAX_LG};
const canEv=(s:GameState,st:SpionState)=>!s.op&&Array.isArray(s.q)&&s.q.length<1&&num(st.cd?.ev,0)<=num(s.m);
const pushEv=(s:GameState,st:SpionState,q:Queued,cool=14)=>{s.q.push(q);st.cd.ev=num(s.m)+cool};
const pWord=(p:number)=>p>=70?'puternică':p>=45?'moderată':'redusă';
const costOf=(bu:SpionBu)=>r3(BU_COST.int[clamp(Math.round(num(bu?.int,1)),0,3)]+BU_COST.ext[clamp(Math.round(num(bu?.ext,1)),0,3)]+BU_COST.cyb[clamp(Math.round(num(bu?.cyb,1)),0,3)]);
const invName=(s:GameState,id:Id)=>{try{return person(s,id||s.me).n}catch{return'un intermediar'}};
const fmtMo=(n:number)=>{n=Math.max(1,Math.round(num(n,1)));return n===1?'o lună':n+(n%100>19||n>99&&n%100===0?' de':'')+' luni'};
const lcS=(x:string)=>x?x[0].toLowerCase()+x.slice(1):'';

const baseBu=(s:{me:Id}):SpionBu=>{
  const id=s?.me,d=D[id]||{gdp:50,pop:5,df:1.5,gov:'dem'};
  const dv=devOf(D[id]?id:IDS[0]);
  const df=num(d.df,1.5);
  const gov=d.gov||'dem';
  return{
    int:clamp(Math.round(dv/38+(gov==='aut'?.8:gov==='hyb'?.3:0)+(df>2.4?.4:0)),0,3),
    ext:clamp(Math.round(dv/42+(num(d.gdp,0)>400?.5:0)+(df>2.5?.5:0)),0,3),
    cyb:clamp(Math.round(dv/36+(gov==='dem'&&dv>65?.3:0)-.1),0,3)
  };
};
const baseOv=(s:{me:Id})=>{
  const id=s?.me,d=D[id]||{},gov=d.gov||'dem';
  const dv=devOf(D[id]?id:IDS[0]);
  return gov==='dem'?(dv>=72?0:1):gov==='hyb'?1:2;
};

const mkInit=(s:{me:Id}):SpionState=>{
  const bu0=baseBu(s),ov0=baseOv(s);
  return{
    v:1,
    bu:{...bu0},
    bu0,
    ov:ov0,
    ov0,
    F:[],
    O:[],
    ag:[],
    kn:{},
    cd:{},
    lg:[],
    b0:costOf(bu0),
    id:0,
    stD:0,
    libD:0,
    aiE:{}
  };
};

// ---------- pornire și citire pură ----------
export const ensure=(s:GameState):SpionState=>{
  if(!s||typeof s!=='object')return mkInit({me:IDS[0]});
  if(!s.i13||typeof s.i13!=='object'){s.i13=mkInit(s);return s.i13}
  const x=s.i13,def=mkInit(s);
  x.v=1;
  if(!x.bu0||typeof x.bu0!=='object')x.bu0={...def.bu0};
  if(!x.bu||typeof x.bu!=='object')x.bu={...x.bu0};
  for(const k of BU_KEYS){
    x.bu0[k]=clamp(Math.round(num(x.bu0[k],def.bu0[k])),0,3);
    x.bu[k]=clamp(Math.round(num(x.bu[k],x.bu0[k])),0,3);
  }
  x.ov0=clamp(Math.round(num(x.ov0,def.ov0)),0,2);
  x.ov=clamp(Math.round(num(x.ov,x.ov0)),0,2);
  x.b0=r3(costOf(x.bu0));
  x.id=Math.max(0,Math.round(num(x.id,0)));
  x.stD=r3(clamp(num(x.stD,0),-1.5,1.5));
  x.libD=r3(clamp(num(x.libD,0),-2,2));
  x.F=Array.isArray(x.F)?x.F.filter(e=>e&&D[e.c]&&KT[e.k]).slice(0,MAX_F).map(e=>({
    id:Math.max(1,Math.round(num(e.id,1))),
    c:e.c,
    k:e.k,
    p:r1(clamp(num(e.p,30),10,100)),
    t:Math.max(1,Math.round(num(e.t,6))),
    seen:r3(clamp(num(e.seen,0),0,1)),
    m0:Math.round(num(e.m0,num(s.m,0))),
    ev:e.ev?1:0
  })):[];
  x.O=Array.isArray(x.O)?x.O.filter(e=>e&&D[e.c]&&OK[e.k]).slice(0,MAX_O).map(e=>({
    id:Math.max(1,Math.round(num(e.id,1))),
    c:e.c,
    k:e.k,
    t:Math.max(1,Math.round(num(e.t,1))),
    T:Math.max(1,Math.round(num(e.T,3))),
    p:r2(clamp(num(e.p,.5),.05,.98)),
    rk:r2(clamp(num(e.rk,.3),.05,.95)),
    cost:r3(Math.max(0,num(e.cost,0))),
    m0:Math.round(num(e.m0,num(s.m,0))),
    wid:e.wid!=null?Math.round(num(e.wid,0)):null,
    sd:e.sd==='a'||e.sd==='d'?e.sd:null
  })):[];
  x.ag=Array.isArray(x.ag)?x.ag.filter(e=>e&&D[e.c]&&e.st!=='out').slice(0,MAX_AG).map(e=>({
    id:Math.max(1,Math.round(num(e.id,1))),
    c:e.c,
    n:typeof e.n==='string'&&e.n?e.n.slice(0,48):'Sursă externă',
    k:e.k==='sur'?'sur':'dublu',
    m0:Math.round(num(e.m0,num(s.m,0))),
    dt:Math.round(num(e.dt,num(s.m,0)+10)),
    risk:r1(clamp(num(e.risk,22),0,100)),
    fd:Math.max(0,Math.round(num(e.fd,0))),
    st:'act'
  })):[];
  if(!x.kn||typeof x.kn!=='object')x.kn={};
  const knOut:Nums={};
  for(const[cid,val]of Object.entries(x.kn)){
    if(!D[cid])continue;
    const v=r1(clamp(num(val,0),0,100));
    if(v>=1)knOut[cid]=v;
  }
  x.kn=knOut;
  if(!x.cd||typeof x.cd!=='object')x.cd={};
  x.lg=Array.isArray(x.lg)?x.lg.filter(e=>e&&typeof e.t==='string').slice(0,MAX_LG).map(e=>({m:Math.round(num(e.m,0)),t:e.t.slice(0,120)})):[];
  if(!x.aiE||typeof x.aiE!=='object')x.aiE={};
  const ae:Record<Id,[number,number]>={};
  for(const[cid,v]of Object.entries(x.aiE)){
    if(!D[cid]||!Array.isArray(v))continue;
    const pen=r2(clamp(num(v[0],0),0,6)),mo=Math.round(num(v[1],0));
    if(pen>0&&mo>0)ae[cid]=[pen,mo];
  }
  x.aiE=ae;
  return x;
};

const ro=(s:GameState):SpionState=>s?.i13&&typeof s.i13==='object'?s.i13:mkInit(s||{me:IDS[0]});

// ---------- capabilități (PURE) ----------
const calcLvl=(s:GameState,bu:SpionBu,ov:number)=>{
  const c=meOf(s),sk=minSk(s,'int'),corr=clamp(num(c.corr,40),0,100),lib=clamp(num(c.lib,55),0,100);
  const cybB=Math.min(8,num(s?.bought?.cyb,0)*2.5);
  return Math.round(clamp(
    BU_LVL.int[clamp(bu.int,0,3)]+
    BU_LVL.cyb_i[clamp(bu.cyb,0,3)]+
    sk*.22-(corr-40)*.16+(lib-50)*.04+
    OV_LVL[clamp(ov,0,2)]+cybB,
    5,98
  ));
};
const calcOwn=(s:GameState,bu:SpionBu,ov:number)=>{
  const c=meOf(s),skE=minSk(s,'ext'),skI=minSk(s,'int'),corr=clamp(num(c.corr,40),0,100),lib=clamp(num(c.lib,55),0,100);
  return Math.round(clamp(
    BU_LVL.ext[clamp(bu.ext,0,3)]+
    BU_LVL.cyb_o[clamp(bu.cyb,0,3)]+
    skE*.20+skI*.06-(corr-40)*.12+(50-lib)*.04+
    OV_OWN[clamp(ov,0,2)],
    5,98
  ));
};

export const lvl=(s:GameState)=>{const st=ro(s);return calcLvl(s,st.bu,st.ov)};
export const own=(s:GameState)=>{const st=ro(s);return calcOwn(s,st.bu,st.ov)};
export const pressure=(s:GameState)=>ro(s).F.filter(e=>alive(s,e.c)).map(e=>({c:e.c,k:e.k,p:r1(e.p)}));

// ---------- efecte economice și sociale (PURE) ----------
export const eff=(s:GameState)=>{
  const st=ro(s);
  const exp=r3(costOf(st.bu)-num(st.b0,costOf(st.bu0)));
  const stVal=r3(clamp(num(st.stD,0),-1.5,1.5));
  const ovLib=(num(st.ov0,1)-num(st.ov,1))*1.2;
  const libVal=r3(clamp(ovLib+num(st.libD,0),-2,2));
  return{g:0,st:stVal,inf:0,exp,rev:0,corr:0,lib:libVal,m:0};
};

export const aiEff=(s:GameState,id:Id)=>{
  const e=s?.i13?.aiE?.[id];
  if(!e||!alive(s,id)||!Array.isArray(e)||num(e[1],0)<=0)return{g:0,st:0};
  return{g:0,st:r2(-clamp(num(e[0],0),0,6))};
};

// ---------- buget și control parlamentar ----------
export const buWhy=(s:GameState,k:string,l:number|string)=>{
  if(s?.op)return OPP;
  if(!BU_KEYS.includes(k as SpionBuK))return'Linie bugetară necunoscută.';
  const lv=Math.round(num(l,-1));
  if(lv<0||lv>3)return'Nivelul poate fi între 0 și 3.';
  const st=ro(s);
  if(st.bu[k as SpionBuK]===lv)return'Finanțarea e deja la acest nivel.';
  if(num(s?.pc,0)<2)return'Ai nevoie de 2 capital politic.';
  return'';
};

export const buEst=(s:GameState,k:string,l:number|string)=>{
  const st=ro(s);
  if(!BU_KEYS.includes(k as SpionBuK))return{d:0,cost:0,lvl:lvl(s),own:own(s),lib:eff(s).lib};
  const lv=clamp(Math.round(num(l,st.bu[k as SpionBuK])),0,3);
  const next={...st.bu,[k]:lv};
  return{
    d:r3(BU_COST[k][lv]-BU_COST[k][st.bu[k as SpionBuK]]),
    cost:r3(BU_COST[k][lv]),
    lvl:calcLvl(s,next,st.ov),
    own:calcOwn(s,next,st.ov),
    lib:eff(s).lib
  };
};

export const setBu=(s:GameState,k:string,l:number|string)=>{
  const w=buWhy(s,k,l);if(w)return w;
  const st=ensure(s),lv=clamp(Math.round(num(l,st.bu[k as SpionBuK])),0,3),old=st.bu[k as SpionBuK];
  s.pc=clamp(num(s.pc,0)-2);
  st.bu[k as SpionBuK]=lv;
  const d=BU_COST[k][lv]-BU_COST[k][old];
  logAdd(st,s,`${BU_NAME[k]}: nivel ${lv}/3 (${d>=0?'+':''}${pc(d,2)} PIB).`);
  return`${BU_NAME[k]}: nivelul trece de la ${old} la ${lv} (${d>=0?'+':''}${pc(d,2)} din PIB pe an).`;
};

export const ovWhy=(s:GameState,l:number|string)=>{
  if(s?.op)return OPP;
  const lv=Math.round(num(l,-1));
  if(lv<0||lv>2)return'Nivelul de control poate fi 0, 1 sau 2.';
  if(ro(s).ov===lv)return'Acest regim de control e deja activ.';
  if(num(s?.pc,0)<4)return'Ai nevoie de 4 capital politic.';
  return'';
};

export const setOv=(s:GameState,l:number|string)=>{
  const w=ovWhy(s,l);if(w)return w;
  const st=ensure(s),lv=clamp(Math.round(num(l,st.ov)),0,2),old=st.ov;
  s.pc=clamp(num(s.pc,0)-4);
  st.ov=lv;
  if(lv<old)G.mood(s,{cla:1.5,tin:1,nat:-1});
  else G.mood(s,{nat:1,cla:-1.5,tin:-1.5});
  logAdd(st,s,`Controlul parlamentului: ${OV_L[lv].toLowerCase()}.`);
  return`Controlul parlamentului: ${OV_L[lv].toLowerCase()}. ${OV_D[lv]}`;
};

// ---------- cunoștințe și operațiuni proprii ----------
const findProxyWar=(s:GameState,c:Id)=>{
  if(!Array.isArray(s?.wars))return null;
  return s.wars.find(w=>!w.tru&&!inWarOf(s,w)&&sideOf(w,c))||null;
};

export const opEst=(s:GameState,o:{c:Id;k:string})=>{
  const c=o?.c,k=o?.k,st=ro(s),cfg=OK[k]||OK.afla;
  const u=unitOf(s),cost=r3(Math.max(.001,u*cfg.cost));
  const kn=num(st.kn?.[c],0);
  const hasAg=st.ag.some(a=>a.c===c&&a.st==='act');
  const dev=c&&D[c]?devOf(c):50;
  const govPen=c&&D[c]?.gov==='aut'?.08:0;
  const ow=calcOwn(s,st.bu,st.ov);
  const p=r2(clamp(.46+ow*.0045-dev*.0028-govPen+kn*.002+(hasAg?.12:0)+cfg.p,.15,.92));
  const risk=r2(clamp(.52-ow*.003+dev*.0022+cfg.rk-(st.ov===0?.06:st.ov===2?-.05:0),.15,.82));
  const t=Math.max(2,cfg.t+(st.ov===2?-1:st.ov===0?1:0));
  return{p,cost,risk,t,pc:cfg.pc};
};

export const opWhy=(s:GameState,o:{c:Id;k:string})=>{
  if(s?.op)return OPP;
  const c=o?.c,k=o?.k;
  if(!alive(s,c)||c===s.me)return'Țara aleasă nu e disponibilă.';
  if(!OK[k])return'Tip de operațiune necunoscut.';
  const st=ro(s);
  if(st.O.length>=MAX_O)return`Ai deja ${MAX_O} operațiuni active.`;
  if(st.O.some(x=>x.c===c&&x.k===k))return`Există deja o operațiune de acest tip în ${N(c)}.`;
  if(k==='proxy'&&!findProxyWar(s,c))return`${N(c)}: nu e parte într-un conflict potrivit pentru sprijin acoperit.`;
  if(k==='contra'&&!alliesOf(s,s.me).has(c)&&safeRel(s,s.me,c)<20)return`Protecția electorală se aplică doar pentru un aliat sau un partener cu relația de cel puțin 20.`;
  if(num(st.cd?.['op_'+c],0)>num(s.m,0))return`${N(c)}: serviciile cer o pauză până în ${dateOf(st.cd['op_'+c])}.`;
  const est=opEst(s,o);
  if(num(s?.pc,0)<est.pc)return`Ai nevoie de ${est.pc} capital politic. Ai ${nf(Math.floor(num(s.pc,0)),0)}.`;
  if(num(s?.fund,0)<est.cost)return`Costă ${M(est.cost)}. Fondul are ${M(num(s.fund,0))}.`;
  return'';
};

export const opGo=(s:GameState,o:{c:Id;k:string})=>{
  const w=opWhy(s,o);if(w)return w;
  const st=ensure(s),c=o.c,k=o.k,est=opEst(s,o);
  const war=k==='proxy'?findProxyWar(s,c):null;
  s.pc=clamp(num(s.pc,0)-est.pc);
  G.pay(s,est.cost,'adm',`Operațiune: ${N(c)}`);
  st.O.push({
    id:++st.id,
    c,
    k,
    t:est.t,
    T:est.t,
    p:est.p,
    rk:est.risk,
    cost:est.cost,
    m0:s.m,
    wid:war?war.id:null,
    sd:war?sideOf(war,c):null
  });
  st.cd['op_'+c]=s.m+Math.max(4,est.t+2);
  logAdd(st,s,`Operațiune pornită (${N(c)}): ${lcS(OK[k].n)}.`);
  return`Operațiunea „${OK[k].n}” pentru ${N(c)} a pornit. Cost: ${M(est.cost)}, durată estimată: ${fmtMo(est.t)}, șansă de reușită: ${pc(est.p*100,0)}.`;
};

export const op=(s:GameState,o:{c:Id;k:string})=>opGo(s,o);

// ---------- agenți dubli ----------
export const feedWhy=(s:GameState,id:number|string)=>{
  if(s?.op)return OPP;
  const st=ro(s),a=st.ag.find(x=>x.id==id&&x.st==='act');
  if(!a)return'Agentul nu mai e activ.';
  if(!alive(s,a.c))return'Țara țintă nu mai există ca stat.';
  if(num(st.cd?.['fd_'+a.id],0)>num(s.m,0))return`Poți trimite date noi abia din ${dateOf(st.cd['fd_'+a.id])}.`;
  if(num(s?.pc,0)<2)return'Ai nevoie de 2 capital politic.';
  return'';
};

export const feedAgent=(s:GameState,id:number|string)=>{
  const w=feedWhy(s,id);if(w)return w;
  const st=ensure(s),a=st.ag.find(x=>x.id==id&&x.st==='act')!;
  s.pc=clamp(num(s.pc,0)-2);
  st.cd['fd_'+a.id]=s.m+3;
  a.fd=(a.fd||0)+1;
  a.risk=r1(clamp(a.risk+16,0,100));
  if(a.risk>75&&rnd(s)<.34){
    st.ag=st.ag.filter(x=>x.id!==a.id);
    relAdd(s,a.c,-12,'Operațiune cu agent dublu descoperită');
    logAdd(st,s,`Agentul dublu (${N(a.c)}) a fost deconspirat.`);
    G.news(s,`Agent compromis în relația cu ${N(a.c)}`,'O sursă folosită pentru date false a fost descoperită.',{me:1,c:a.c});
    return`${a.n}: datele false nu au trecut verificarea. Agentul a dispărut, iar relația cu ${N(a.c)} scade cu 12 puncte.`;
  }
  const gain=8+Math.round(rnd(s)*6);
  st.kn[a.c]=r1(clamp(num(st.kn[a.c],0)+gain,0,100));
  logAdd(st,s,`Date false trimise spre ${N(a.c)} (+${gain} informații).`);
  return`Canalul a funcționat. Informațiile despre ${N(a.c)} urcă cu ${gain} puncte, iar riscul de expunere ajunge la ${nf(a.risk,0)}%.`;
};

// ---------- scurgeri și dezvăluiri ----------
export const reveal=(s:GameState,meta:{k?:string;c?:Id|null;t?:string;m0?:number;x?:number;id?:number|string|null}={})=>{
  const st=ensure(s);
  const c=meta?.c&&alive(s,meta.c)?meta.c:null;
  const txt=typeof meta?.t==='string'&&meta.t?meta.t.slice(0,110):'informații sensibile';
  const me=meOf(s);
  me.st=clamp(num(me.st,50)-4.5,0,100);
  st.stD=r3(clamp(st.stD-1.1,-1.5,1.5));
  G.mood(s,{all:-3,cla:-4,tin:-3,nat:-1.5});
  if(c)relAdd(s,c,-14,'Scandal declanșat de scurgeri de informații');
  const body=c
    ?`Apar detalii despre „${txt}”. Oamenii ies în stradă, se deschide o anchetă, iar relația cu ${N(c)} pierde 14 puncte.`
    :`Apar detalii despre „${txt}”. Se deschide o anchetă, iar încrederea publică scade.`;
  G.news(s,'Anchetă și proteste după o scurgere de informații',body,{me:1,big:1,...(c?{c}:{})});
  logAdd(st,s,`Scurgere publică: ${txt}.`);
  return c
    ?`Dezvăluirea despre „${txt}” provoacă proteste, o anchetă și o criză în relația cu ${N(c)}.`
    :`Dezvăluirea despre „${txt}” provoacă proteste și o anchetă oficială.`;
};

// ---------- funcții interne de simulare ----------
const pruneKn=(st:SpionState)=>{
  const ent=Object.entries(st.kn).filter(([,v])=>v>=2).sort((a,b)=>b[1]-a[1]).slice(0,MAX_KN);
  st.kn=Object.fromEntries(ent.map(([k,v])=>[k,r1(clamp(v,0,100))]));
};

const pickActor=(s:GameState)=>{
  const resCount=zList(s,s.me).length;
  const ex=exView(s);
  const exC=new Set(Array.isArray(ex?.inn)?ex.inn.map(x=>x.c):[]);
  const cand:[Id,number][]=[];
  let tot=0;
  for(const id of IDS){
    if(id===s.me||!alive(s,id))continue;
    const c=s.C[id];
    if(num(c.gdp,0)<15&&!near(s.me,id))continue;
    const r=safeRel(s,s.me,id);
    if(r>35)continue;
    const w=aiW(s,id);
    let wt=0;
    if(r<-10)wt+=(-r)*.8;
    if(w?.v?.includes(s.me))wt+=35;
    if(s.san?.[s.me+'>'+id]||s.san?.[id+'>'+s.me])wt+=28;
    if(atWarOf(s,s.me,id))wt+=40;
    if(resCount>0&&num(c.gdp,0)>300)wt+=12;
    if(D[id]?.gov!==D[s.me]?.gov)wt+=8;
    if(exC.has(id))wt+=6;
    if(paLrel(s,id)<-25)wt+=8;
    if(wt<=0)continue;
    wt+=Math.log10(1+num(c.gdp,1))*9+(near(s.me,id)?16:0);
    if(wt>4){cand.push([id,wt]);tot+=wt}
  }
  if(!cand.length)return null;
  let roll=rnd(s)*tot;
  for(const[id,wt]of cand)if((roll-=wt)<=0)return id;
  return cand[0][0];
};

const spawnForeign=(s:GameState)=>{
  const st=ensure(s);
  if(st.F.length>=MAX_F||num(st.cd.fam,0)>s.m)return;
  const preEl=isElOf(s)&&elInOf(s)<=9;
  const p=clamp(.065+(devOf(s.me)>55?.015:0)+(preEl?.065:0)+(atWarOf(s,s.me)?.04:0)-st.F.length*.025,.01,.18);
  if(rnd(s)>=p)return;
  const c=pickActor(s);
  if(!c||(!atWarOf(s,s.me,c)&&st.F.some(e=>e.c===c)))return;
  const pool=preEl?['alegeri','media','bani','media','alegeri','om','ciber']:K_LIST;
  const k=pick(s,pool);
  const str=r1(clamp(28+rnd(s)*44+(preEl&&k==='alegeri'?12:0),18,88));
  st.F.push({
    id:++st.id,
    c,
    k,
    p:str,
    t:7+Math.floor(rnd(s)*10),
    seen:r3(rnd(s)*.12),
    m0:s.m,
    ev:0
  });
  st.cd.fam=s.m+(preEl?4:7);
};

const stepForeign=(s:GameState)=>{
  const st=ensure(s),lv=lvl(s),preEl=isElOf(s)&&elInOf(s)<=12;
  let hidSt=0,elHit=0;
  for(const f of st.F.slice()){
    if(!alive(s,f.c)||--f.t<=0){
      st.F=st.F.filter(x=>x!==f);
      continue;
    }
    const rate=(.038+lv*.0022+(f.k==='ciber'?st.bu.cyb*.035:0)+(st.ov===2?.025:st.ov===0?-.015:0))*(.7+rnd(s)*.6);
    f.seen=r3(clamp(f.seen+rate,0,1));
    const pw=(f.p/100)*(1-f.seen*.45);
    if(f.k==='alegeri'&&preEl){elHit+=pw*.18;G.mood(s,{all:-pw*.16})}
    else if(f.k==='media'){hidSt-=pw*.18;G.mood(s,{cla:-pw*.14,nat:pw*.06})}
    else if(f.k==='om'){hidSt-=pw*.12}
    else if(f.k==='ciber'){hidSt-=pw*.20}
    else if(f.k==='bani'){hidSt-=pw*.14;G.mood(s,{mun:-pw*.08,ant:-pw*.06})}
    if(f.seen>=.65&&!f.ev&&canEv(s,st)&&num(st.cd.iam,0)<=s.m){
      f.ev=1;
      st.cd.iam=s.m+12;
      pushEv(s,st,{k:'iamest',fid:f.id,c:f.c,kt:f.k},10);
    }
  }
  if(elHit>0&&s.opp&&Number.isFinite(s.opp.p)){
    s.opp.p=clamp(s.opp.p+Math.min(.22,elHit),25,72);
  }
  if(hidSt<0){
    st.stD=r3(clamp(st.stD+Math.max(-.25,hidSt),-1.5,1.5));
  }
};

const stepOwn=(s:GameState)=>{
  const st=ensure(s);
  for(const o of st.O.slice()){
    if(!alive(s,o.c)){st.O=st.O.filter(x=>x!==o);continue}
    o.t--;
    if(o.t>0)continue;
    st.O=st.O.filter(x=>x!==o);
    if(rnd(s)<o.p){
      if(o.k==='afla'){
        const gain=20+Math.round(rnd(s)*10);
        st.kn[o.c]=r1(clamp(num(st.kn[o.c],0)+gain,0,100));
        logAdd(st,s,`Informații obținute: ${N(o.c)} (+${gain}).`);
        G.news(s,`Raport discret: ${N(o.c)}`,`Serviciile externe aduc informații noi (+${gain} la cunoaștere).`,{me:1,c:o.c});
      }else if(o.k==='influ'){
        if(safeRel(s,s.me,o.c)<0||aiW(s,o.c)?.v?.includes(s.me)){
          s.C[o.c].st=clamp(num(s.C[o.c].st,50)-3.5,0,100);
          logAdd(st,s,`Influență discretă reușită în ${N(o.c)}.`);
        }else{
          relAdd(s,o.c,7,'Climat politic mai favorabil');
          s.C[o.c].st=clamp(num(s.C[o.c].st,50)+1.5,0,100);
          logAdd(st,s,`Relația cu ${N(o.c)} se încălzește discret.`);
        }
      }else if(o.k==='proxy'){
        const w=s.wars?.find(x=>x.id===o.wid);
        if(w&&o.sd){
          w['h'+o.sd]=r3(num(w['h'+o.sd],0)+clamp(o.cost*.08,.02,.35));
          relAdd(s,o.c,5,'Sprijin discret în conflict');
          logAdd(st,s,`Sprijinul acoperit a ajuns: ${N(o.c)}.`);
        }else{
          logAdd(st,s,`Conflictul din ${N(o.c)} s-a oprit înainte de livrare.`);
        }
      }else if(o.k==='contra'){
        s.C[o.c].st=clamp(num(s.C[o.c].st,50)+4,0,100);
        relAdd(s,o.c,8,'Protecție electorală pentru un partener');
        if(st.aiE[o.c])delete st.aiE[o.c];
        logAdd(st,s,`Alegerile partenerului ${N(o.c)} au fost protejate.`);
      }
    }else if(rnd(s)<o.rk){
      const hit=10+Math.round(rnd(s)*15);
      relAdd(s,o.c,-hit,'Operațiune secretă deconspirată');
      G.mood(s,{cla:-1.5,nat:-.5});
      try{UB?.addExp?.(s,'spion',18,{t:`Operațiune eșuată: ${N(o.c)}`,c:o.c,m0:s.m})}catch{}
      logAdd(st,s,`Operațiune deconspirată: ${N(o.c)} (relație −${hit}).`);
      G.news(s,`${N(o.c)}: operațiune acoperită descoperită`,`Relația scade cu ${hit} de puncte.`,{me:1,big:1,c:o.c});
      if(canEv(s,st))pushEv(s,st,{k:'irasp',c:o.c},12);
    }else{
      logAdd(st,s,`Operațiunea din ${N(o.c)} a eșuat fără urme.`);
    }
  }
};

const stepAgentsAndEvents=(s:GameState)=>{
  const st=ensure(s);
  if(!canEv(s,st))return;
  // idublu
  const due=st.ag.find(a=>a.st==='act'&&alive(s,a.c)&&s.m>=a.dt);
  if(due){
    pushEv(s,st,{k:'idublu',aid:due.id},10);
    return;
  }
  // iom: persoane inventate din UB cu legătură externă > 60
  if(num(st.cd.iom,0)<=s.m&&rnd(s)<.07+lvl(s)*.0012){
    const ppl=ubList(s).filter(p=>p&&p.st!=='out'&&p.fx&&typeof p.fx==='object');
    let hit:{p:typeof ppl[number];cid:Id;val:number}|null=null;
    for(const p of ppl){
      for(const[cid,val]of Object.entries(p.fx)){
        if(alive(s,cid)&&cid!==s.me&&num(val,0)>60){hit={p,cid,val:Math.round(val as number)};break}
      }
      if(hit)break;
    }
    if(hit){
      st.cd.iom=s.m+18;
      pushEv(s,st,{k:'iom',pid:hit.p.id,pn:hit.p.n,pr:hit.p.r||'demnitar',c:hit.cid,tx:hit.val},14);
      return;
    }
  }
  // isant: doar când există un secret real (pact secret sau expunere UB)
  if(num(st.cd.isant,0)<=s.m){
    const secPacts=paPacts(s).filter(p=>p&&p.sec&&alive(s,p.c));
    const lr=ubLeak(s);
    if((secPacts.length||lr>=25)&&rnd(s)<.035+clamp(lr-20,0,60)*.0008){
      const sp=secPacts.length?pick(s,secPacts):null;
      const c=sp?sp.c:pickActor(s);
      if(c){
        st.cd.isant=s.m+22;
        pushEv(s,st,{
          k:'isant',
          c,
          pid:sp?sp.id:null,
          sec:sp?'pact':'ub',
          txt:sp?(sp.t||'un acord nepublicat'):'un dosar sensibil al unor persoane apropiate guvernului'
        },14);
        return;
      }
    }
  }
  // istab: control parlamentar slab
  if(st.ov===2&&num(st.cd.istab,0)<=s.m&&rnd(s)<.032){
    st.cd.istab=s.m+20;
    pushEv(s,st,{k:'istab'},14);
  }
};

const stepAi=(s:GameState)=>{
  const st=ensure(s);
  for(const[cid,v]of Object.entries(st.aiE)){
    if(!alive(s,cid)||v[1]<=1)delete st.aiE[cid];
    else st.aiE[cid]=[v[0],v[1]-1];
  }
  if(num(s.m,0)<num(st.cd.ai,5)||rnd(s)>=.22)return;
  const cand=IDS.filter(id=>id!==s.me&&alive(s,id)&&num(s.C[id].gdp,0)>120&&aiW(s,id)?.v?.some((v:Id)=>v!==s.me&&alive(s,v)&&!atWarOf(s,id,v)));
  if(!cand.length)return;
  const a=pick(s,cand);
  const rivals=aiW(s,a)!.v.filter((v:Id)=>v!==s.me&&alive(s,v)&&!atWarOf(s,a,v));
  const b:Id=pick(s,rivals);
  if(!a||!b)return;
  const drop=8+Math.round(rnd(s)*6);
  addRel(s,a,b,-drop);
  s.C[b].st=clamp(num(s.C[b].st,50)-2,0,100);
  if(Object.keys(st.aiE).length<MAX_AIE)st.aiE[b]=[2.2,6];
  G.news(s,`${N(b)}: suspiciuni de interferență externă`,`Relația dintre ${N(a)} și ${N(b)} pierde ${drop} puncte.`,{c:b});
  st.cd.ai=s.m+8+Math.floor(rnd(s)*5);
};

// ---------- pasul lunar ----------
export const step=(s:GameState)=>{
  const st=ensure(s);
  st.stD=Math.abs(st.stD)<.02?0:r3(st.stD*.88);
  st.libD=Math.abs(st.libD)<.02?0:r3(st.libD*.88);
  for(const a of st.ag.slice()){
    if(!alive(s,a.c))st.ag=st.ag.filter(x=>x!==a);
  }
  spawnForeign(s);
  stepForeign(s);
  stepOwn(s);
  stepAgentsAndEvents(s);
  stepAi(s);
  if(s.m%6===0)pruneKn(st);
};

// ---------- decizii ----------
export const EVS:Record<string,Ev>={
  iamest:(s:GameState,q:Queued)=>{
    const st=ensure(s);
    const c=q?.c;
    if(!alive(s,c))return null;
    const f=st.F.find(e=>e.id===q.fid);
    const kt=KT[q.kt||f?.k]||'activități ostile';
    const dropF=()=>{if(f)st.F=st.F.filter(x=>x!==f)};
    return{
      t:'Amestec străin confirmat',
      b:`Contraspionajul leagă acțiuni de tip „${lcS(kt)}” de guvernul din capitala ${D[c].cap} (${N(c)}). Nivelul de presiune e ${pWord(f?.p||50)}.`,
      r:'int',
      a:{dur:0,dip:1,teh:2},
      o:[
        ['Faci cazul public','Oprești operațiunea; relația scade tare',()=>{
          dropF();
          relAdd(s,c,-16,'Interferență externă făcută publică');
          G.mood(s,{nat:3,cla:2});
          logAdd(st,s,`Amestec străin făcut public: ${N(c)}.`);
          G.news(s,`Rețea externă demascată: ${N(c)}`,`Dovezile vizează ${lcS(kt)}.`,{me:1,big:1,c});
          return`Cazul e public. Relația cu ${N(c)} scade cu 16 puncte, iar operațiunea se oprește.`;
        }],
        ['Protest discret la ambasadă','Mai puțin scandal, rezultat parțial',()=>{
          dropF();
          relAdd(s,c,-5,'Avertisment discret privind interferența');
          s.pc=clamp(num(s.pc,0)+2);
          logAdd(st,s,`Avertisment discret transmis: ${N(c)}.`);
          return`Ai transmis dovezile pe canal diplomatic. Operațiunea se retrage fără zgomot public.`;
        }],
        ['Îl folosești și îl urmărești','Poți recruta un agent dublu',()=>{
          dropF();
          if(st.ag.length<MAX_AG&&rnd(s)<.65+lvl(s)*.002){
            const ag={id:++st.id,c,n:invName(s,c),k:'dublu',m0:s.m,dt:s.m+6+Math.floor(rnd(s)*13),risk:22,fd:0,st:'act'};
            st.ag.push(ag);
            logAdd(st,s,`Agent dublu recrutat pe relația cu ${N(c)}.`);
            return`Rețeaua rămâne sub control. ${ag.n} acceptă să coopereze ca agent dublu.`;
          }
          st.kn[c]=r1(clamp(num(st.kn[c],0)+10,0,100));
          logAdd(st,s,`Urmărirea rețelei a adus date despre ${N(c)}.`);
          return`Nu ai reușit recrutarea, dar urmărirea a adus 10 puncte de informații despre ${N(c)}.`;
        }]
      ]
    };
  },

  iom:(s:GameState,q:Queued)=>{
    const st=ensure(s);
    const p=ubGet(s,q?.pid);
    const c=q?.c;
    if(!p||p.st==='out'||!alive(s,c))return null;
    const nm=p.n||q.pn||'o persoană apropiată guvernului';
    return{
      t:'Legătură străină suspectă',
      b:`Un raport intern arată că ${nm} (${p.r||q.pr||'consilier'}) are o legătură neobișnuit de strânsă (${nf(num(q.tx,65),0)}%) cu intermediari externi din ${D[c].cap} (${N(c)}).`,
      r:'jus',
      a:{dip:0,teh:1,dur:2},
      o:[
        ['Confrunți persoana în privat','Reduci legătura fără scandal public',()=>{
          try{UB?.tie?.(s,p.id,c,-35)}catch{}
          s.pc=clamp(num(s.pc,0)-2);
          logAdd(st,s,`Legătură externă tăiată în privat (${N(c)}).`);
          return`Discuția rămâne între patru pereți. ${nm} își reduce contactele legate de ${N(c)}.`;
        }],
        ['Lași legătura sub urmărire','Aduni informații, risc de scurgere',()=>{
          try{UB?.tie?.(s,p.id,c,-10)}catch{}
          st.kn[c]=r1(clamp(num(st.kn[c],0)+14,0,100));
          st.stD=r3(clamp(st.stD-.3,-1.5,1.5));
          logAdd(st,s,`Supraveghere discretă: +14 informații despre ${N(c)}.`);
          return`Echipa notează fiecare întâlnire. Informațiile despre ${N(c)} urcă cu 14 puncte.`;
        }],
        ['Publici dovezile','Relația scade, credibilitatea crește',()=>{
          try{UB?.tie?.(s,p.id,c,-60)}catch{}
          const me=meOf(s);
          me.corr=clamp(num(me.corr,40)-1.5,2,96);
          G.mood(s,{cla:2.5,tin:1.5});
          relAdd(s,c,-14,'Dezvăluiri despre legături neautorizate');
          logAdd(st,s,`Cazul unei legături externe (${N(c)}) a devenit public.`);
          G.news(s,`Contacte externe neautorizate investigate`,`Cazul îl implică pe ${nm} și intermediari legați de ${N(c)}.`,{me:1,c});
          return`Dosarul ajunge public. Relația cu ${N(c)} scade cu 14 puncte, iar corupția percepută coboară.`;
        }]
      ]
    };
  },

  irasp:(s:GameState,q:Queued)=>{
    const st=ensure(s);
    const c=q?.c;
    if(!alive(s,c))return null;
    return{
      t:'Diplomați expulzați',
      b:`După operațiunea descoperită, ${N(c)} ${V(c,'cere','cer')} plecarea a doi diplomați ai tăi în 48 de ore.`,
      r:'ext',
      a:{dur:0,dip:1,teh:2},
      o:[
        ['Răspunzi cu expulzări în oglindă','Arăți fermitate, criza continuă',()=>{
          relAdd(s,c,-10,'Expulzări reciproce de diplomați');
          G.mood(s,{nat:3,cla:-1});
          logAdd(st,s,`Expulzări reciproce cu ${N(c)}.`);
          return`Doi diplomați trimiși de ${N(c)} părăsesc capitala. Relația mai pierde 10 puncte.`;
        }],
        ['Răspuns calm și canale închise','Oprești escaladarea',()=>{
          relAdd(s,c,4,'Calm diplomatic după incident');
          G.mood(s,{nat:-1.5,cla:1});
          logAdd(st,s,`Tensionarea cu ${N(c)} a fost temperată.`);
          return`Eviți un schimb public de replici. Tensiunea cu ${N(c)} scade ușor.`;
        }],
        ['Negi totul oficial','Încerci să reduci daunele',()=>{
          if(rnd(s)<.45){
            G.mood(s,{nat:1});
            return`Comunicatul rezistă suficient cât subiectul să treacă în plan secund.`;
          }
          relAdd(s,c,-8,'Negare respinsă după dovezi noi');
          G.mood(s,{cla:-2});
          return`Apar detalii noi care contrazic comunicatul. Relația cu ${N(c)} mai pierde 8 puncte.`;
        }]
      ]
    };
  },

  idublu:(s:GameState,q:Queued)=>{
    const st=ensure(s);
    const a=st.ag.find(x=>x.id===q?.aid&&x.st==='act');
    if(!a||!alive(s,a.c))return null;
    const c=a.c,u=unitOf(s),costSafe=r3(Math.max(.001,u*1.5)),costKeep=r3(Math.max(.001,u*2.5));
    return{
      t:'Agentul dublu cere o decizie',
      b:`${a.n} (relația cu ${N(c)}) spune că verificările interne s-au înăsprit și cere fie retragerea, fie o acoperire mai scumpă. Riscul actual: ${nf(a.risk,0)}%.`,
      r:'int',
      a:{dip:0,teh:1,dur:2},
      o:[
        ['Îl retragi în siguranță',M(costSafe),()=>{
          G.pay(s,costSafe,'adm','Retragere agent dublu');
          st.ag=st.ag.filter(x=>x.id!==a.id);
          st.kn[c]=r1(clamp(num(st.kn[c],0)+10,0,100));
          logAdd(st,s,`Agent dublu retras din ${N(c)}.`);
          return`${a.n} iese din circuit fără zgomot. Ultimul dosar adaugă 10 puncte la cunoașterea despre ${N(c)}.`;
        }],
        ['Îl menții activ cu acoperire nouă',M(costKeep),()=>{
          G.pay(s,costKeep,'adm','Acoperire agent dublu');
          if(rnd(s)<clamp(a.risk/120,.1,.75)){
            st.ag=st.ag.filter(x=>x.id!==a.id);
            relAdd(s,c,-14,'Agent dublu deconspirat');
            logAdd(st,s,`Agentul dublu (${N(c)}) a fost prins.`);
            return`Acoperirea cedează. Operațiunea se oprește, iar relația cu ${N(c)} pierde 14 puncte.`;
          }
          a.dt=s.m+10;
          a.risk=r1(clamp(a.risk+18,0,100));
          st.kn[c]=r1(clamp(num(st.kn[c],0)+12,0,100));
          logAdd(st,s,`Agent dublu menținut activ (${N(c)}).`);
          return`${a.n} continuă cu o acoperire nouă. Informațiile despre ${N(c)} cresc cu 12 puncte.`;
        }],
        ['Rupi orice contact','Fără costuri, dar poate vorbi',()=>{
          st.ag=st.ag.filter(x=>x.id!==a.id);
          st.stD=r3(clamp(st.stD-.4,-1.5,1.5));
          logAdd(st,s,`Contact întrerupt cu agentul dublu (${N(c)}).`);
          return`Legătura se încheie brusc. Rămâne o mică incertitudine privind ce va spune dacă e interogat.`;
        }]
      ]
    };
  },

  isant:(s:GameState,q:Queued)=>{
    const st=ensure(s);
    const c=q?.c;
    if(!alive(s,c))return null;
    const isPact=q.sec==='pact'&&q.pid!=null;
    if(isPact&&!paPacts(s).some(p=>p.id===q.pid&&p.sec))return null;
    const cost=r3(Math.max(.002,unitOf(s)*3.5));
    return{
      t:'Mesaj de șantaj prin intermediar',
      b:`Un intermediar legat de ${N(c)} amenință că face public „${q.txt||'un secret sensibil'}”. Cere tăcere și un gest concret până la sfârșitul lunii.`,
      r:'cab',
      a:{dur:2,dip:0,teh:1},
      o:[
        ['Plătești discret tăcerea',M(cost),()=>{
          G.pay(s,cost,'adm','Concesie discretă sub presiune');
          try{UB?.addExp?.(s,'mita',18,{t:`Plată discretă legată de ${N(c)}`,c,m0:s.m})}catch{}
          logAdd(st,s,`Șantaj temperat prin plată (${N(c)}).`);
          return`Amenințarea se amână pentru moment, însă urmele plății pot deveni la rândul lor o vulnerabilitate.`;
        }],
        ['Faci tu totul public, dinainte','Daune controlate, fără șantaj',()=>{
          if(isPact){try{PA?.force?.(s,q.pid)}catch{}}
          s.pc=clamp(num(s.pc,0)-3);
          G.mood(s,{all:-2,cla:1});
          logAdd(st,s,`Ai anticipat șantajul prin publicare (${N(c)}).`);
          G.news(s,'Publicare preventivă de documente',`Guvernul desecretizează detalii despre „${q.txt||'acorduri sensibile'}” înaintea apariției lor pe surse.`,{me:1,c});
          return`Pierzi 3 capital politic și puțină încredere, dar șantajul își pierde muniția.`;
        }],
        ['Refuzi șantajul','Risc mare de scurgere publică',()=>{
          if(rnd(s)<.25){
            s.pc=clamp(num(s.pc,0)+3);
            logAdd(st,s,`Șantajul dinspre ${N(c)} s-a dovedit o cacealma.`);
            return`Termenul trece fără să apară nimic. Intermediarul nu mai scrie.`;
          }
          if(isPact){try{PA?.force?.(s,q.pid)}catch{}}
          try{UB?.addExp?.(s,'spion',30,{t:q.txt||'scurgere externă',c,m0:s.m})}catch{}
          return reveal(s,{c,t:q.txt||'informații sensibile'});
        }]
      ]
    };
  },

  istab:(s:GameState)=>{
    const st=ensure(s);
    return{
      t:'Scandal privind abuzul de supraveghere',
      b:'Presa scrie că serviciile au folosit metode excesive fără mandat clar, profitând de controlul parlamentar slab.',
      r:'jus',
      a:{teh:0,pop:1,dur:2},
      o:[
        ['Întărești controlul parlamentar','Treci la nivel echilibrat',()=>{
          st.ov=1;
          G.mood(s,{cla:3,tin:2,nat:-1});
          logAdd(st,s,'Controlul parlamentar a fost întărit după scandal.');
          return`Comisia primește atribuții mai clare, iar controlul urcă la nivelul „${OV_L[1]}”.`;
        }],
        ['Deschizi o anchetă internă','Rezultate parțiale, fără schimbarea regulilor',()=>{
          s.pc=clamp(num(s.pc,0)-3);
          st.libD=r3(clamp(st.libD-.8,-2,2));
          G.mood(s,{cla:-2,tin:-2});
          logAdd(st,s,'Anchetă internă privind abuzul de supraveghere.');
          return`Câteva persoane sunt retrase din funcție, dar criticii cer schimbarea legii.`;
        }],
        ['Menții regimul actual','Rapid, dar libertățile pierd teren',()=>{
          st.libD=r3(clamp(st.libD-1.6,-2,2));
          G.mood(s,{cla:-4,tin:-4,nat:2});
          logAdd(st,s,'Controlul slab a fost menținut în ciuda criticilor.');
          return`Serviciile păstrează ritmul rapid, însă încrederea în respectarea libertăților scade.`;
        }]
      ]
    };
  }
};

// ---------- vizualizare și indicii (PURE) ----------
const knFacts=(s:GameState,c:Id,x:number)=>{
  const facts:string[]=[];
  const w=aiW(s,c);
  if(!w)return facts;
  if(x>=30){
    const oN=A?.OR?.[w.o]?.n||'necunoscută';
    facts.push(`Orientare: ${oN.toLowerCase()}. Datorie ${pc(num(w.d,0),0)}, sold ${pc(num(w.b,0),1)}, inflație ${pc(num(w.i,0),1)}.`);
  }
  if(x>=60){
    const rv=Array.isArray(w.v)?w.v.filter((id:Id)=>alive(s,id)).map(N):[];
    facts.push(rv.length?`Rivali urmăriți: ${rv.join(', ')}.`:'Fără rivali declarați în ultimul an.');
  }
  if(x>=85){
    let gs:string[]=[];
    try{const L=A?.goals?.(s,c);if(Array.isArray(L))gs=L.map(g=>g.t).filter(Boolean)}catch{}
    if(gs.length)facts.push(`Obiective actuale: ${gs.join('; ')}.`);
    else if(Array.isArray(w.g)&&w.g.length)facts.push(`Priorități active: ${w.g.length}.`);
  }
  return facts;
};

export const view=(s:GameState)=>{
  const st=ro(s);
  const lines=BU_KEYS.map(k=>{
    const l=st.bu[k],l0=st.bu0[k];
    return{
      k,
      n:BU_NAME[k],
      l,
      l0,
      d:r3(BU_COST[k][l]-BU_COST[k][l0]),
      cost:r3(BU_COST[k][l])
    };
  });
  const press=st.F.filter(e=>alive(s,e.c)).map(e=>({
    c:e.seen>=.5?e.c:null,
    n:e.seen>=.5?N(e.c):'Origine neclară',
    kt:e.seen>=.5?KT[e.k]:'Semne neclare',
    p:pWord(e.p)
  }));
  const ops=st.O.filter(e=>alive(s,e.c)).map(e=>({
    id:e.id,
    c:e.c,
    n:N(e.c),
    kt:OK[e.k]?.n||e.k,
    t:e.t
  }));
  const agents=st.ag.filter(e=>alive(s,e.c)&&e.st==='act').map(e=>({
    id:e.id,
    c:e.c,
    cn:N(e.c),
    n:e.n,
    k:e.k,
    m0:e.m0,
    risk:e.risk,
    fd:e.fd,
    dt:e.dt
  }));
  const kn=Object.entries(st.kn)
    .filter(([c,x])=>alive(s,c)&&x>=10)
    .sort((a,b)=>b[1]-a[1])
    .slice(0,12)
    .map(([c,x])=>({
      c,
      n:N(c),
      x:Math.round(x),
      facts:knFacts(s,c,x)
    }));
  return{
    lines,
    ov:st.ov,
    ovL:OV_L[clamp(st.ov,0,2)],
    lvl:calcLvl(s,st.bu,st.ov),
    own:calcOwn(s,st.bu,st.ov),
    press,
    ops,
    agents,
    kn,
    lg:st.lg.slice()
  };
};

export const hint=(s:GameState)=>{
  const st=ro(s);
  const seen=st.F.filter(e=>alive(s,e.c)&&e.seen>=.5);
  if(seen.length)return`Semnale de amestec extern confirmate: ${seen.slice(0,2).map(e=>N(e.c)).join(', ')}.`;
  const ag=st.ag.find(e=>e.st==='act'&&e.risk>=65&&alive(s,e.c));
  if(ag)return`Risc ridicat pentru agentul dublu (${N(ag.c)}): ${nf(ag.risk,0)}%.`;
  if(st.ov===2)return'Controlul parlamentar e slab: risc crescut de scandal privind supravegherea.';
  if(st.F.length>=2)return`Contraspionajul semnalează ${st.F.length} fire neclare active.`;
  return'';
};
