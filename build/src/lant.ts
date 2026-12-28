// MODUL lant.js
// Resurse și lanțuri de producție: rafinare, cercetare pe ramuri, pachete de investiții, ierarhie globală
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as SC from './sec';
import * as Z from './res';
import {brd} from './tax';
import type {GameState,Id,Nums,Ev,Mine,LantB,LantState} from './types';
/** O verigă de care e nevoie: need cerut, have liber, gap lipsă */
interface NeedRow{k:string;n:string;need:number;have:number;gap:number;days:number;raw?:number;text?:string}
/** Pachetul cerut: sectorul, suma, cât de adânc în lanț, cine plătește */
interface PackAsk{k:string;x:number;mode?:string;m?:string}
interface Branch{n:string;fam:string;k:string[];sec:string[];nd:{n:string;d:string}[]}

const OPP='Asta decide guvernul.';
const r2=(x:number)=>{const v=Math.round((Number.isFinite(x)?x:0)*100)/100;return v===0?0:v};
const r3=(x:number)=>{const v=Math.round((Number.isFinite(x)?x:0)*1000)/1000;return v===0?0:v};
const rM=(x:number)=>{if(!Number.isFinite(x)||x===0)return 0;const d=Math.abs(x)>=0.01?1000:1e6;const v=Math.round(x*d)/d;return v===0?0:v};
const fin=(x:any,f=0):number=>Number.isFinite(x)?x:f;
const lc=(t:string)=>t?t[0].toLowerCase()+t.slice(1):'';
const meOf=(s:GameState):Mine=>(s?.C?.[s.me] as Mine)||{gdp:.05,pop:.1,gr:1.5,inf:3,un:6,st:50,corr:40,ix:{cer:35,adm:45},tx:{res:0},gd0:.05} as unknown as Mine;
const gdOf=(s:GameState)=>Math.max(.01,fin(s?.C?.[s.me]?.gdp,.05));
const liveExt=(s:GameState,i:Id)=>Boolean(i&&i!==s.me&&s?.C?.[i]&&!s.C[i].dead);
const addLog=(x:LantState,s:GameState,t:string)=>{x.lg.unshift({m:s.m,t});if(x.lg.length>10)x.lg.length=10};

// cititori puri (nu creează s.sx / s.rz pe salvări vechi)
const shareP=(s:GameState,k:string)=>s?.sx?fin(SC.share(s,k),0):0;
const vaP=(s:GameState,k:string)=>s?.sx?fin(SC.va(s,k),0):0;
const covP=(s:GameState,k:string)=>s?.sx?fin(SC.cov(s,k),100):100;
const uP=(s:GameState,k:string)=>s?.sx?clamp(fin(s.sx.u?.[k],1),.25,1):1;
const rkP=(s:GameState)=>s?.sx?Math.max(0,fin(SC.rk(s),0)):0;
const trP=(s:GameState,f:string):number=>s?.sx?.tr?.[f]||0;
const priceP=(s:GameState,k:string)=>s?.rz?fin(Z.price(s,k),Z.RS[k]?.p||1):(Z.RS[k]?.p||1)*(k==='oil'?(s?.oil||91)/91:1);
const prodP=(s:GameState,k:string,id=s.me)=>{
  if(!Z.RS[k]||!s?.C?.[id]||s.C[id].dead)return 0;
  if(s.rz)return Math.max(0,fin(Z.prod(s,k,id),0));
  return Math.max(0,fin(Z.base(s,id,k)[0],0));
};
const valP=(s:GameState,k:string,id=s.me)=>prodP(s,k,id)*priceP(s,k);
const listP=(s:GameState,id=s.me)=>{
  if(!s?.C?.[id]||s.C[id].dead)return[];
  if(s.rz)return Z.list(s,id);
  return Z.RK.filter(k=>Z.base(s,id,k)[0]>0||Z.base(s,id,k)[1]>0).sort((a,b)=>valP(s,b,id)-valP(s,a,id));
};
const wshP=(s:GameState,k:string,id:Id)=>{
  if(!Z.RS[k]||!s?.C?.[id]||s.C[id].dead)return 0;
  if(s.rz)return Math.max(0,fin(Z.wsh(s,k,id),0));
  const w=Z.world(k);return w>0?clamp(prodP(s,k,id)/w*100,0,100):0;
};
const oilNeedP=(s:GameState)=>{
  const c=meOf(s),q=G.resOf(s,s.me)[0];
  return Math.max(0,fin(q?.[1],0)*Math.pow(gdOf(s)/Math.max(.01,fin(c.gd0,gdOf(s))),.45));
};
const gasNeedP=(s:GameState)=>{
  const c=meOf(s),q=G.resOf(s,s.me)[1];
  return Math.max(0,fin(q?.[1],0)*Math.pow(gdOf(s)/Math.max(.01,fin(c.gd0,gdOf(s))),.45));
};

// ---------- constante ----------
export const RF=[
  {n:'Fiecare vinde unde vrea',d:'Companiile vând țițeiul brut sau îl rafinează acasă, după prețul pieței.'},
  {n:'Întâi rafinăriile de acasă',d:'Rafinăriile existente sunt alimentate primele până aproape de capacitatea maximă.'},
  {n:'Țiței afară doar după ținta de prelucrare',d:'Exportul de brut se oprește până la ținta stabilită (50%, 75% sau 100%). Companiile sunt forțate să extindă rafinăriile.'}
];
const nrL=(n:number)=>n===1?'o lună':n+(n%100>19||n%100===0&&n>0?' de':'')+' luni';
export const RFT=[50,75,100];

export const BR:Record<LantB,Branch>={
  tit:{n:'Țiței',fam:'carb',k:['oil'],sec:['raf','bun'],nd:[
    {n:'Distilare și carburanți',d:'Rafinăriile scot benzină, motorină și combustibil de aviație din țițeiul brut.'},
    {n:'Lubrifianți și bitum',d:'Uzinele produc uleiuri industriale, parafine și bitum pentru drumuri.'},
    {n:'Etilenă și mase plastice',d:'Unitățile petrochimice fac polimeri, ambalaje și piese turnate.'},
    {n:'Chimie fină și medicamente',d:'Fabricile scot solvenți puri, aditivi și substanțe active farmaceutice.'}
  ]},
  gaz:{n:'Gaze',fam:'carb',k:['gas'],sec:['raf','cur'],nd:[
    {n:'Epurare și transport',d:'Stațiile curăță gazul de sulf și umiditate pentru centrale și rețea.'},
    {n:'Amoniac și îngrășăminte',d:'Combinatele transformă metanul în uree și îngrășăminte pentru ferme.'},
    {n:'Metanol și fibre sintetice',d:'Uzinele produc metanol, rășini și fire industriale pentru fabrici.'},
    {n:'Lichefiere și polimeri speciali',d:'Terminalele lichefiază gazul pentru export și scot materiale avansate.'}
  ]},
  fer:{n:'Fier și oțel',fam:'met',k:['fe','coal','cr','mn'],sec:['met','mas','con'],nd:[
    {n:'Concentrat și pelete',d:'Uzinele spală și pregătesc minereul de fier pentru furnale.'},
    {n:'Oțel brut și bare',d:'Oțelăriile toarnă lingouri, sârmă și profile pentru șantiere.'},
    {n:'Tablă laminată și inox',d:'Laminoarele livrează tablă subțire pentru vehicule, nave și utilaje.'},
    {n:'Aliaje speciale și turbine',d:'Turnătoriile produc oțeluri rezistente la temperaturi înalte pentru motoare.'}
  ]},
  nef:{n:'Cupru, aluminiu și zinc',fam:'met',k:['cu','al','zn','pb','sn','au','ag'],sec:['met','mas','elc'],nd:[
    {n:'Concentrate metalice',d:'Instalațiile de flotație separă metalul util de sterilul din carieră.'},
    {n:'Catozi și aluminiu primar',d:'Topitoriile scot cupru electrolitic, aluminiu și zinc de puritate bună.'},
    {n:'Cabluri, țevi și profile',d:'Fabricile trag cabluri electrice, țevi și carcase ușoare pentru mașini.'},
    {n:'Aliaje ușoare și conductori fini',d:'Uzinele produc aliaje aeronautice și fire de precizie pentru electronică.'}
  ]},
  lit:{n:'Litiu și baterii',fam:'cip',k:['li','co','ni','gr'],sec:['met','elc','mas'],nd:[
    {n:'Săruri tehnice de litiu',d:'Uzinele extrag carbonat tehnic de litiu și grafit brut din zăcăminte.'},
    {n:'Materiale pentru electrozi',d:'Rafinăriile ridică litiul, cobaltul și nichelul la puritate de baterie.'},
    {n:'Celule și acumulatori',d:'Liniile automate asamblează baterii pentru vehicule și stocare electrică.'},
    {n:'Acumulatori cu electrolit solid',d:'Fabricile livrează baterii dense, cu încărcare rapidă și durată dublă.'}
  ]},
  rar:{n:'Pământuri rare și cipuri',fam:'cip',k:['re','ti','w','sb','pt'],sec:['met','elc'],nd:[
    {n:'Oxizi separați',d:'Instalațiile chimice despart elementele rare din concentratul brut.'},
    {n:'Metale de mare puritate',d:'Uzinele livrează neodim, tungsten și titan pur pentru industrie.'},
    {n:'Magneți și plachete',d:'Fabricile fac magneți permanenți pentru motoare și substraturi pentru cipuri.'},
    {n:'Cipuri și senzori de precizie',d:'Liniile de vârf produc microprocesoare, senzori optici și module critice.'}
  ]}
};
export const BRS=Object.keys(BR) as LantB[];
const CER_REQ=[0,28,44,58];
const BR_Q=[0.006,0.01,0.015,0.02];

// Matricea de intrări directe IO[j][i]: valoarea producției sectorului i cerută pentru 1 $ de producție a sectorului j
// Suma pe fiecare rând (coloana în convenția Leontief) este strict ≤ 1 − 1/SC.SK[j].o
export const IO:Record<string,Nums>={
  agr:{agr:.10,raf:.09,cur:.03,mas:.04,tra:.09,srv:.04,con:.02},
  hra:{agr:.34,hra:.08,raf:.04,cur:.03,bun:.04,mas:.02,tra:.10,srv:.04},
  min:{min:.04,raf:.05,cur:.07,met:.04,mas:.06,tra:.06,srv:.04},
  raf:{min:.32,raf:.14,cur:.06,met:.03,mas:.03,tra:.08,srv:.05},
  cur:{min:.24,raf:.05,cur:.12,met:.03,mas:.05,con:.03,srv:.06},
  met:{min:.18,raf:.05,cur:.09,met:.16,mas:.05,con:.02,tra:.08,srv:.04},
  mas:{raf:.04,cur:.03,met:.19,mas:.14,elc:.10,bun:.03,con:.01,tra:.08,srv:.06},
  elc:{raf:.05,cur:.04,met:.09,mas:.05,elc:.21,bun:.02,tra:.07,srv:.09},
  bun:{agr:.06,hra:.02,raf:.11,cur:.04,met:.04,mas:.03,bun:.12,tra:.10,srv:.07},
  con:{min:.03,raf:.07,cur:.02,met:.15,mas:.07,elc:.03,bun:.04,tra:.08,srv:.08},
  tra:{hra:.03,raf:.09,cur:.04,met:.02,mas:.04,bun:.03,tra:.10,srv:.10},
  srv:{raf:.02,cur:.03,elc:.07,bun:.02,tra:.06,srv:.14}
};

const RICH_BUYERS=['CHN','IND','DEU','JPN','KOR','USA','TUR','ITA','NLD','ESP','FRA','GBR'];
const TECH_DONORS=['DEU','USA','JPN','KOR','FRA','NLD','CHE','SWE','GBR','ITA','CHN','CAN'];

// ---------- inițializare ----------
const estUt0=(s:GameState)=>{
  const id=s.me,dv=devOf(id),st=fin(meOf(s).st,50);
  return r3(clamp(.74+dv/100*.13+(st-50)*.0008+(hash(id+'ut0')-.5)*.06,.74,.95));
};
const estNd0=(s:GameState,b:LantB)=>{
  const id=s.me,dv=devOf(id),br=BR[b],t0=clamp(trP(s,br.fam),0,3);
  const sh=Math.max(0,...br.sec.map(k=>shareP(s,k)));
  const adj=(dv>=68&&sh>=3?1:0)-(dv<32&&sh<1.5?1:0);
  return clamp(t0+adj,0,Math.min(4,t0+1));
};

export const ensure=(s:GameState):LantState=>{
  if(s.l12&&s.l12.v===1){
    const x=s.l12;
    x.rf=clamp(Math.round(fin(x.rf,0)),0,2);
    x.rf0=clamp(Math.round(fin(x.rf0,0)),0,2);
    x.tg=RFT.includes(x.tg)?x.tg:75;
    x.ut0=clamp(fin(x.ut0,estUt0(s)),.74,.95);
    x.ut=clamp(fin(x.ut,x.ut0),.5,.97);
    x.nd??={} as LantState['nd'];x.nd0??={} as LantState['nd'];
    for(const b of BRS){
      if(x.nd0[b]==null)x.nd0[b]=estNd0(s,b);
      if(x.nd[b]==null)x.nd[b]=x.nd0[b];
      x.nd[b]=clamp(Math.round(fin(x.nd[b],x.nd0[b])),0,4);
    }
    x.re=x.re&&BR[x.re.b]?x.re:null;
    x.P=Array.isArray(x.P)?x.P.slice(0,3):[];
    x.id=Math.max(0,Math.round(fin(x.id,0)));
    x.ai=x.ai&&typeof x.ai==='object'?x.ai:{};
    x.cd=x.cd&&typeof x.cd==='object'?x.cd:{};
    x.lg=Array.isArray(x.lg)?x.lg.slice(0,10):[];
    x.b0=(x.b0&&typeof x.b0==='object'?x.b0:{}) as LantState['b0'];
    x.b0.pen??={};x.b0.lk??=[];x.b0.imC??=[];
    return x;
  }
  const ut0=estUt0(s),nd0={} as LantState['nd'],nd={} as LantState['nd'];
  for(const b of BRS){nd0[b]=estNd0(s,b);nd[b]=nd0[b]}
  s.l12={
    v:1,rf:0,rf0:0,tg:75,ut0,ut:ut0,
    nd,nd0,re:null,P:[],id:0,ai:{},cd:{},lg:[],
    b0:{rk0:r3(rkP(s)),pen:{},lk:[],imC:[],rfB:0}
  };
  return s.l12;
};

// ---------- A) Rafinăriile primele ----------
export const oilInfo=(s:GameState)=>{
  const prod=prodP(s,'oil');
  if(prod<=0)return null;
  const x=s?.l12,cap=rkP(s),ut=x?clamp(fin(x.ut,x.ut0||.82),.5,.97):estUt0(s);
  const refined=Math.min(prod,cap*ut);
  const ref=clamp(refined/prod*100,0,100);
  const raw=Math.max(0,prod-refined);
  const prodExp=Math.max(0,cap*ut-oilNeedP(s));
  const tg=x&&RFT.includes(x.tg)?x.tg:75;
  return{prod:r2(prod),cap:r2(cap),ut:r3(ut),ref:r2(ref),raw:r2(raw),prodExp:r2(prodExp),tg};
};

const crudeBuyers=(s:GameState)=>{
  const L:Id[]=[];
  if(s?.sx){
    for(const e of SC.cust(s))if(e.o>7&&liveExt(s,e.i)&&!G.atWar(s,s.me,e.i))L.push(e.i);
  }
  for(const i of RICH_BUYERS)if(liveExt(s,i)&&!L.includes(i)&&!G.atWar(s,s.me,i)&&!s.san?.[s.me+'>'+i])L.push(i);
  return L.slice(0,5);
};

export const rfWhy=(s:GameState,l:number,tg?:number)=>{
  if(s.op)return OPP;
  if(![0,1,2].includes(l))return'Regulă necunoscută.';
  const o=oilInfo(s);
  if(!o)return'Țara nu produce țiței.';
  const x=s.l12,cur=x?.rf||0,curTg=x?.tg||75,nextTg=RFT.includes(tg!)?tg:curTg;
  if(l===cur&&(l!==2||tg==null||nextTg===curTg))return l===2?'Regula și ținta sunt deja acestea.':'Regula e deja aceasta.';
  if(l>0){const w=SC.exWhy(s);if(w)return w}
  if((x?.cd?.rf||0)>s.m)return`Regula a fost schimbată recent. O poți modifica din ${dateOf(x!.cd.rf)}.`;
  if(s.pc<4)return`Ai nevoie de 4 capital politic. Ai ${Math.floor(s.pc)}.`;
  return'';
};

export const rfEst=(s:GameState,l:number,tg?:number)=>{
  const o=oilInfo(s);
  if(!o||l===0)return{g:0,rev:0,rel:0};
  const x=s.l12,ut0=x?.ut0??estUt0(s),gd=gdOf(s),c=meOf(s);
  const oilGd=clamp(o.prod*priceP(s,'oil')/gd*100,0,60);
  const dRef1=o.prod>0?clamp((Math.min(o.prod,o.cap*.97)-Math.min(o.prod,o.cap*ut0))/o.prod,0,1):0;
  const ref97=o.prod>0?Math.min(o.prod,o.cap*.97)/o.prod*100:0;
  const wsh=wshP(s,'oil',s.me),txR=fin(c.tx?.res,0);
  if(l===1){
    return{
      g:r2(clamp(dRef1*Math.min(1.5,oilGd*.08),0,.09)),
      rev:r2(clamp(dRef1*oilGd*.006-.015*Math.min(1,oilGd/8),-.08,.06)),
      rel:Math.round(-clamp(1+dRef1*4+wsh*.08,1,5))
    };
  }
  const T=RFT.includes(tg!)?tg!:o.tg;
  const gap=Math.max(0,T-ref97)/100;
  const rev=-clamp(gap*oilGd*.042*(1+txR/12),.02,.42);
  const g=clamp(dRef1*.08-gap*Math.min(.22,oilGd*.02),-.22,.08);
  const rd=-clamp(Math.round(3+gap*9*Math.min(1.5,wsh/10+.5)),2,11);
  return{g:r2(g),rev:r2(rev),rel:rd};
};

export const setRf=(s:GameState,l:number,tg?:number)=>{
  const x=ensure(s),T=RFT.includes(tg!)?tg!:x.tg;
  const w=rfWhy(s,l,l===2?T:undefined);
  if(w)return w;
  const old=x.rf,oldTg=x.tg,est=rfEst(s,l,T);
  s.pc=Math.max(0,s.pc-4);
  x.cd.rf=s.m+6;
  x.rf=l;
  if(l===2)x.tg=T;
  const up=l>old||(l===2&&old===2&&T>oldTg);
  const o=why(up?'Restricții noi la exportul de țiței brut':'Ai relaxat regulile la exportul de țiței');
  const B=crudeBuyers(s);
  if(up){
    for(const i of B)addRel(s,s.me,i,est.rel);
    x.b0.rfB=1;
    G.mood(s,l===2?{nat:2.5,ant:-1.8}:{nat:1,ant:-.5});
  }else{
    for(const i of B)addRel(s,s.me,i,2);
    if(l===0)x.b0.rfB=0;
    G.mood(s,{ant:1.2,nat:-1});
  }
  why(o);
  const txt=l===0?'Companiile pot vinde din nou țițeiul brut oriunde.':l===1?'Rafinăriile de acasă primesc țițeiul cu prioritate, spre 97% utilizare.':`Ținta de rafinare acasă urcă la ${pc(T,0)}. Exportul de brut se limitează până acolo.`;
  addLog(x,s,`Rafinare: ${RF[l].n.toLowerCase()}${l===2?' ('+pc(T,0)+')':''}`);
  G.news(s,`${N(s.me)}: ${RF[l].n.toLowerCase()}`,txt,{me:1});
  return txt;
};

// ---------- B) Cercetare pe ramuri ----------
export const ndCost=(s:GameState,b:LantB)=>{
  if(!BR[b])return 0;
  const x=s?.l12,l=clamp(x?.nd?.[b]??estNd0(s,b),0,3);
  const c=meOf(s),gd=gdOf(s);
  return rM(gd*[.0004,.0008,.0012,.0016][l]*(1+(fin(c.corr,40)-30)*.002));
};
export const ndTime=(s:GameState,b:LantB)=>{
  if(!BR[b])return 12;
  const x=s?.l12,l=clamp(x?.nd?.[b]??estNd0(s,b),0,3),cer=fin(meOf(s).ix?.cer,35);
  return Math.round(clamp(12+l*5+(70-cer)*.14,8,36));
};
// treapta familiei (din ce se poate opri la export) urmează ramura cea mai avansată
const famUp=(s:GameState,b:LantB)=>{const f=BR[b].fam,t=s.sx?.tr;if(t)t[f]=Math.max(t[f]||0,Math.min(3,s.l12!.nd[b]-1))};
export const ndWhy=(s:GameState,b:LantB)=>{
  if(s.op)return OPP;
  const br=BR[b];
  if(!br)return'Ramură necunoscută.';
  const x=s.l12,l=clamp(x?.nd?.[b]??estNd0(s,b),0,4);
  if(l>=4)return'Ai atins ultimul nivel în această ramură.';
  if(x?.re)return`Se lucrează deja la ${BR[x.re.b].n.toLowerCase()} (încă ${nrL(x.re.t)}).`;
  const cer=fin(meOf(s).ix?.cer,0),needC=CER_REQ[l];
  if(cer<needC)return`Cere cercetarea la ${needC} din 100. Ai ${nf(cer,0)}.`;
  const maxSh=Math.max(0,...br.sec.map(k=>shareP(s,k)));
  if(maxSh<.4)return`Niciun sector din ramură nu atinge 0,4% din PIB (maximul tău: ${pc(maxSh,2)}).`;
  const adv=ndCost(s,b)*.2;
  if(fin(s.fund,0)<adv)return`Avansul e ${M(adv)}. Fondul are ${M(fin(s.fund,0))}.`;
  return'';
};
export const ndGo=(s:GameState,b:LantB)=>{
  const x=ensure(s),w=ndWhy(s,b);
  if(w)return w;
  const br=BR[b],l=x.nd[b],cost=ndCost(s,b),t=ndTime(s,b),nd=br.nd[l];
  G.pay(s,cost*.2,'cer','Cercetare: '+br.n.toLowerCase());
  x.re={b,t,T:t,c:rM(cost*.8/t)};
  x.b0.reH=0;
  G.mood(s,{ant:1,cla:.8});
  addLog(x,s,`Cercetare pornită: ${br.n} (${nd.n})`);
  return`${br.n}: începe cercetarea pentru „${nd.n}”. Gata peste ${nrL(t)}, avans ${M(cost*.2)}.`;
};

// multiplicator >= 1 (exact 1 la început) cu care fabricile de acasă absorb materia primă k
export const roomM=(s:GameState,k:string)=>{
  const x=s?.l12;
  if(!x)return 1;
  const b=BRS.find(q=>BR[q].k.includes(k));
  if(!b)return 1;
  const d=Math.max(0,(x.nd?.[b]??0)-(x.nd0?.[b]??0));
  return r3(1+d*.15);
};

// ---------- C) Investiții pe tot lanțul ----------
const spareCap=(s:GameState,k:string)=>{
  const va=vaP(s,k),cv=covP(s,k),u=uP(s,k);
  const fromCov=Math.max(0,1-100/Math.max(cv,1))*va*.45;
  const fromU=u<.99?Math.max(0,(1-u)/Math.max(.25,u))*va:0;
  const inWork=sum((s?.sx?.L||[]) as {k:string;up:number}[],e=>e.k===k?fin(e.up,0):0);
  return Math.max(0,fromCov+fromU+inWork);
};

const rawNeedRows=(s:GameState,vaBySec:Nums)=>{
  const gd=gdOf(s),out:NeedRow[]=[];
  const oilN=vaBySec.raf*SC.SK.raf.o*.00085+vaBySec.tra*SC.SK.tra.o*.00025;
  const oilP=prodP(s,'oil')*.0332;
  if(oilN>gd*.00005){
    out.push({k:'oil',n:'Țiței',need:0,have:0,gap:0,days:0,raw:1,text:`Necesită ${M(oilN)} pe an; producția internă: ${M(oilP)} pe an.`});
  }
  const gasN=vaBySec.cur*SC.SK.cur.o*.0006+vaBySec.raf*SC.SK.raf.o*.0004+vaBySec.met*SC.SK.met.o*.0002;
  const gasP=prodP(s,'gas')*.22;
  if(gasN>gd*.00005){
    out.push({k:'gas',n:'Gaze naturale',need:0,have:0,gap:0,days:0,raw:1,text:`Necesită ${M(gasN)} pe an; producția internă: ${M(gasP)} pe an.`});
  }
  const oreKeys=['fe','al','cu','zn','pb','sn','mn','cr'];
  const oreN=vaBySec.met*SC.SK.met.o*.0012+vaBySec.con*SC.SK.con.o*.00015;
  const oreP=sum(oreKeys,k=>valP(s,k));
  if(oreN>gd*.00005){
    out.push({k:'ore',n:'Minereuri metalice',need:0,have:0,gap:0,days:0,raw:1,text:`Necesită ${M(oreN)} pe an; producția internă: ${M(oreP)} pe an.`});
  }
  const critKeys=['li','co','re','ni','gr','w','sb','pt','ti'];
  const critN=vaBySec.elc*SC.SK.elc.o*.0009+vaBySec.mas*SC.SK.mas.o*.00025;
  const critP=sum(critKeys,k=>valP(s,k));
  if(critN>gd*.00005){
    out.push({k:'crit',n:'Minerale critice',need:0,have:0,gap:0,days:0,raw:1,text:`Necesită ${M(critN)} pe an; producția internă: ${M(critP)} pe an.`});
  }
  return out;
};

export const chainNeed=(s:GameState,k:string,x:number):NeedRow[]=>{
  if(!SC.SK[k]||k==='sta'||!(x>0))return[];
  const KS=SC.KP;
  const cur:Nums={},tot:Nums={};
  for(const j of KS){cur[j]=0;tot[j]=0}
  cur[k]=x*SC.SK[k].o;
  for(let r=0;r<6;r++){
    const nxt:Nums={};for(const j of KS)nxt[j]=0;
    for(const j of KS){
      const d=cur[j];if(d<=1e-12)continue;
      const row=IO[j];if(!row)continue;
      for(const i in row)nxt[i]=(nxt[i]||0)+d*row[i];
    }
    for(const j of KS){tot[j]+=nxt[j];cur[j]=nxt[j]}
  }
  const vaBy:Nums={};
  for(const j of KS)vaBy[j]=tot[j]/SC.SK[j].o;
  const thr=x*.015,big:NeedRow[]=[],rest:NeedRow={k:'rest',n:'Alte sectoare mici',need:0,have:0,gap:0,days:0};
  for(const j of KS){
    const nd=vaBy[j];
    if(nd<=1e-9)continue;
    const hv=spareCap(s,j),gp=Math.max(0,nd-hv),va=vaP(s,j);
    if(nd<thr){rest.need+=nd;rest.have+=Math.min(hv,nd);rest.gap+=gp;continue}
    big.push({k:j,n:SC.SK[j].n,need:rM(nd),have:rM(hv),gap:rM(gp),days:va>1e-8?Math.round(nd/va*365):0});
  }
  big.sort((a,b)=>b.need-a.need);
  if(rest.need>1e-9)big.push({k:'rest',n:rest.n,need:rM(rest.need),have:rM(rest.have),gap:rM(rest.gap),days:0});
  const totVa:Nums={...vaBy};totVa[k]=(totVa[k]||0)+x;
  return big.concat(rawNeedRows(s,totVa));
};

const nice125=(v:number)=>{
  if(!(v>0))return 0.0001;
  const e=Math.floor(Math.log10(v)),b=10**e,f=v/b;
  const n=f<1.5?1:f<3.5?2:f<7.5?5:10;
  return rM(n*b);
};
export const amounts=(s:GameState)=>{
  const gd=gdOf(s);
  const raw=[.0005,.0015,.004,.01].map(p=>nice125(gd*p));
  for(let i=1;i<raw.length;i++)if(raw[i]<=raw[i-1])raw[i]=rM(raw[i-1]*2);
  return raw;
};

const pkTime=(s:GameState,k:string,up:number,m:string)=>{
  const c=meOf(s),gd=gdOf(s),z=up/gd*100;
  return Math.max(6,Math.round(SC.SK[k].t*(m==='stra'?1.1:1)*(1.25-fin(c.ix?.adm,45)*.004)*(z>=.8?1.25:z<.2?.85:1)));
};

const pkProb=(s:GameState,m:string)=>{
  if(m==='stat')return 1;
  const c=meOf(s),cf=s?.sx?.cf||0;
  return clamp((m==='ajut'?.78:.58)+(fin(c.st,50)-55)*.006-fin(brd(c,'corp'),0)*.02-cf*.15-(G.atWar(s,s.me)?.3:0),.15,.95);
};

const pkMissShare=(s:GameState,k:string,x:number,built:Nums)=>{
  const rows=chainNeed(s,k,x).filter(r=>!r.raw&&r.k!=='rest'&&r.k!==k);
  const tot=sum(rows,r=>r.need);
  if(tot<=1e-9)return 0;
  const miss=sum(rows,r=>Math.max(0,r.gap-(built[r.k]||0)));
  return clamp(miss/tot,0,1);
};

const pkCalc=(s:GameState,{k,x,mode='gap',m='ajut'}:PackAsk)=>{
  if(!SC.SK[k]||k==='sta'||!(x>0)||!SC.IM[m])return null;
  const md=['sec','gap','all'].includes(mode)?mode:'gap';
  const rows=chainNeed(s,k,x).filter(r=>!r.raw&&r.k!=='rest'&&r.k!==k);
  const inParts:{k:string;n:string;up:number;t:number}[]=[];
  if(md==='gap'){
    for(const r of rows)if(r.gap>x*.008)inParts.push({k:r.k,n:r.n,up:rM(r.gap),t:pkTime(s,r.k,r.gap,m)});
  }else if(md==='all'){
    for(const r of rows)if(r.need>=x*.015)inParts.push({k:r.k,n:r.n,up:rM(r.need),t:pkTime(s,r.k,r.need,m)});
  }
  const gp=Object.fromEntries(rows.map(r=>[r.k,r.gap]));
  inParts.sort((a,b)=>gp[b.k]-gp[a.k]||b.up-a.up);
  const picked=inParts.slice(0,md==='all'?8:5);
  const maxInT=picked.length?Math.max(...picked.map(p=>p.t)):0;
  const mainT=Math.max(pkTime(s,k,x,m),maxInT?maxInT+2:0);
  const parts=[...picked,{k,n:SC.SK[k].n,up:rM(x),t:mainT}];
  const c=meOf(s),gd=gdOf(s);
  const corrM=1+(fin(c.corr,40)-30)*.002;
  const total=sum(parts,p=>p.up/.24)*corrM;
  const cost=total*SC.IM[m].c;
  const built:Nums={};for(const p of parts)built[p.k]=(built[p.k]||0)+p.up;
  const imp=sum(rows,r=>Math.max(0,r.gap-(built[r.k]||0))*SC.SK[r.k].o);
  const missSh=pkMissShare(s,k,x,built);
  const wf=Math.max(.001,fin(c.pop,.1)*.44*(1-clamp(fin(c.un,6),0,60)/100));
  const T=sum(SC.KP,j=>shareP(s,j)/SC.SK[j].pr)||1;
  const jobs=sum(parts,p=>wf*(p.up/gd*100/SC.SK[p.k].pr)/T);
  const g=sum(parts,p=>p.up)*.75/gd*100*(1-(p=>p)(missSh*.4*(x/Math.max(1e-9,sum(parts,q=>q.up)))));
  return{parts,cost:rM(cost),total:rM(total),t:mainT,p:r2(pkProb(s,m)),imp:rM(imp),jobs:r3(jobs),g:r2(g),missSh:r3(missSh)};
};

export const pkWhy=(s:GameState,o:PackAsk)=>{
  if(s.op)return OPP;
  if(!o||!SC.SK[o.k]||o.k==='sta')return'Sector invalid.';
  if(!(o.x>0))return'Alege o sumă pozitivă.';
  if(!SC.IM[o.m||'ajut'])return'Mod de finanțare invalid.';
  const x=s.l12;
  if((x?.P?.length||0)>=3)return'Ai deja 3 pachete de investiții în lucru.';
  if(x?.P?.some(p=>p.k===o.k))return'Ai deja un pachet în lucru pentru acest sector.';
  const info=pkCalc(s,o);
  if(!info)return'Nu se poate calcula pachetul.';
  const adv=info.cost*.15;
  if(fin(s.fund,0)<adv)return`Avansul e ${M(adv)}. Fondul are ${M(fin(s.fund,0))}.`;
  return'';
};

export const pk=(s:GameState,o:PackAsk)=>{
  const info=pkCalc(s,o||{});
  if(!info)return{parts:[],cost:0,total:0,t:0,p:0,imp:0,jobs:0,g:0,why:'Date invalide.'};
  return{...info,why:pkWhy(s,o)};
};

export const pkGo=(s:GameState,o:PackAsk)=>{
  const x=ensure(s),w=pkWhy(s,o);
  if(w)return w;
  const info=pkCalc(s,o)!,md=(['sec','gap','all'].includes(o.mode!)?o.mode:'gap') as string,m=o.m||'ajut';
  const nm=SC.SK[o.k].n.toLowerCase();
  G.pay(s,info.cost*.15,'inf','Lanț industrial: '+nm);
  if(rnd(s)>info.p){
    G.news(s,`Lanț industrial: firmele amână (${nm})`,'Cer condiții fiscale mai clare și stabilitate mai mare.',{me:1});
    return m==='stra'?'Investitorul străin s-a retras. Avansul s-a dus pe studii.':'Firmele nu au venit cu partea lor. Avansul s-a dus pe studii.';
  }
  x.P.push({
    id:++x.id,k:o.k,mode:md,m,x:rM(o.x),
    c:rM(info.cost*.85/Math.max(1,info.t)),t:info.t,T:info.t,
    parts:info.parts.map(p=>({k:p.k,up:p.up,t:p.t,T:p.t,done:0}))
  });
  G.me(s).imp+=Math.min(.25,info.cost/gdOf(s)*8);
  G.mood(s,{ant:1.2,mun:.8});
  addLog(x,s,`Pachet pornit: ${SC.SK[o.k].n} (+${M(o.x)}, ${info.parts.length} verigi)`);
  G.news(s,`Pachet industrial: ${nm}`,`${info.parts.length===1?'O verigă':info.parts.length+' verigi'}, ${M(info.cost)} de la stat. Gata peste ${nrL(info.t)}.`,{me:1});
  return`Pachetul pentru ${nm} a pornit: ${info.parts.length} verigi, gata peste ${nrL(info.t)}.`;
};

export const pkStop=(s:GameState,id:number|string)=>{
  if(s.op)return OPP;
  const x=ensure(s),j=x.P.findIndex(p=>p.id==id);
  if(j<0)return'Pachetul nu mai există.';
  const p=x.P[j];
  x.P.splice(j,1);
  G.mood(s,{ant:-2,mun:-1});
  addLog(x,s,`Pachet oprit: ${SC.SK[p.k].n}`);
  return'Pachetul s-a oprit. Banii cheltuiți nu se mai întorc.';
};

// ---------- D) Celelalte țări ----------
const ADVANCED=new Set(['CHN','KOR','JPN','TWN','USA','DEU','FRA','NLD','CHE','SWE','GBR']);
export const aiLv=(s:GameState,id:Id,b:LantB)=>{
  if(!BR[b]||!D[id])return 0;
  const dv=devOf(id),h=hash(id+'lb'+b);
  let lv=dv>=76?3:dv>=58?2:dv>=40?1:0;
  if(h>.74&&lv<4)lv++;
  else if(h<.22&&lv>0)lv--;
  if((b==='rar'||b==='lit')&&!ADVANCED.has(id)&&dv<72&&lv>0)lv--;
  const add=s?.l12?.ai?.[id+b]||0;
  return clamp(Math.round(lv+add),0,4);
};

export const rank=(s:GameState,b:LantB)=>{
  if(!BR[b])return[];
  const L:{id:Id;n:string;l:number;v:number;g:number}[]=[];
  for(const i of IDS){
    if(!s.C[i]||s.C[i].dead)continue;
    const l=aiLv(s,i,b),v=sum(BR[b].k,k=>valP(s,k,i));
    L.push({id:i,n:N(i),l,v,g:s.C[i].gdp});
  }
  L.sort((a,b2)=>b2.l-a.l||(b2.v-a.v)||(b2.g-a.g));
  return L.slice(0,6).map(({id,n,l})=>({id,n,l}));
};

// ---------- efecte ----------
export const eff=(s:GameState)=>{
  const x=s?.l12,zero={g:0,st:0,inf:0,exp:0,rev:0,corr:0,lib:0,m:{ant:0,mun:0,nat:0}};
  if(!x||!s?.C?.[s.me]||s.C[s.me].dead)return zero;
  const gd=gdOf(s),c=meOf(s);
  let g=0,inf=0,rev=0,ant=0,mun=0,nat=0;

  // 1) Rafinăriile primele
  const o=oilInfo(s);
  if(o){
    const dUt=o.ut-x.ut0;
    if(Math.abs(dUt)>.002){
      const oilGd=clamp(o.prod*priceP(s,'oil')/gd*100,0,60);
      const gain=o.prod>0?dUt*Math.min(o.cap,o.prod)/o.prod:0;
      g+=gain*Math.min(1.5,oilGd*.08);
      rev+=gain*oilGd*.006;
    }
    if(x.rf===2&&o.ref<x.tg){
      const gap=(x.tg-o.ref)/100,oilGd=clamp(o.prod*priceP(s,'oil')/gd*100,0,60),txR=fin(c.tx?.res,0);
      rev-=clamp(gap*oilGd*.042*(1+txR/12),0,.42);
      g-=clamp(gap*Math.min(.18,oilGd*.016),0,.18);
      inf+=clamp(gap*.06,0,.08);
      nat+=clamp(gap*.3,0,.4);
    }
  }

  // 2) Cercetare pe ramuri peste nivelul de pornire
  let steps=0;
  for(const b of BRS)steps+=Math.max(0,(x.nd?.[b]||0)-(x.nd0?.[b]||0));
  if(steps>0){g+=steps*.018;ant+=Math.min(.4,steps*.05)}

  // 3) Penalități pentru fabrici terminate fără suficiente intrări
  const pen=x.b0?.pen||{};
  for(const k in pen){
    const p=pen[k];if(!p||!(p.ms>0))continue;
    g-=Math.min(.12,fin(p.up,0)*p.ms*.4/gd*100*.35);
    inf+=Math.min(.04,p.ms*.03);
  }

  // 4) Contracte de import și de furnizare (din evenimente)
  for(const e of x.b0?.imC||[])if(e.m>s.m){rev-=fin(e.r,.04);inf+=fin(e.i,.015)}
  for(const e of x.b0?.lk||[])if(e.m>s.m){rev-=fin(e.r,.02)}

  return{
    g:r3(clamp(g,-.25,.25)),
    st:0,
    inf:r3(clamp(inf,-.15,.15)),
    exp:0,
    rev:r3(clamp(rev,-.5,.5)),
    corr:0,
    lib:0,
    m:{ant:r2(clamp(ant,-1.2,1.2)),mun:r2(clamp(mun,-1.2,1.2)),nat:r2(clamp(nat,-1.2,1.2))}
  };
};

export const aiEff=(s:GameState,id:Id)=>{
  const ai=s?.l12?.ai;
  if(!ai||!s?.C?.[id]||s.C[id].dead)return{g:0,st:0};
  let n=0;
  for(const b of BRS)n+=ai[id+b]||0;
  return n>0?{g:r3(Math.min(.35,n*.08)),st:0}:{g:0,st:0};
};

// ---------- pasul lunar ----------
const pickTechPartner=(s:GameState,b:LantB)=>{
  const L=TECH_DONORS.filter(i=>liveExt(s,i)&&!G.atWar(s,s.me,i)&&!s.san?.[i+'>'+s.me]&&rel(s,s.me,i)>-15&&aiLv(s,i,b)>=2);
  return L.length?L.sort((a,b2)=>rel(s,s.me,b2)-rel(s,s.me,a))[0]:null;
};

export const step=(s:GameState)=>{
  const x=ensure(s),c=G.me(s);
  if(!c||c.dead)return;

  // 1) Rafinăriile primele
  const o=oilInfo(s);
  if(o){
    if(x.rf===0){
      const d=x.ut0-x.ut;
      x.ut=r3(clamp(Math.abs(d)<.004?x.ut0:x.ut+d*.15,.5,.97));
    }else{
      const stepU=Math.max(.012,(0.97-x.ut0)/8);
      x.ut=r3(clamp(x.ut+Math.min(Math.max(0,.97-x.ut),stepU),.5,.97));
      if(x.rf===2&&o.ref<x.tg&&o.cap>0&&s.sx){
        s.sx.q.raf=clamp(s.sx.q.raf*1.006,.2,6);
      }
    }
  }

  // 2) Cercetare pe ramuri
  if(x.re){
    x.re.t--;
    G.owe(s,x.re.c,'cer','Cercetare: '+BR[x.re.b].n.toLowerCase());
    if(x.re.t<=0){
      const b=x.re.b,nl=clamp(x.nd[b]+1,0,4),nd=BR[b].nd[nl-1];
      x.nd[b]=nl;x.re=null;famUp(s,b);
      if(s.sx){
        const mul=1+BR_Q[nl-1];
        for(const k of BR[b].sec)s.sx.q[k]=clamp(s.sx.q[k]*mul,.2,6);
      }
      G.mood(s,{ant:2,cla:1.5,nat:1.5});
      addLog(x,s,`Nivel nou: ${BR[b].n}, ${nd.n}`);
      G.news(s,`${BR[b].n}: ${nd.n}`,nd.d,{me:1,big:1});
    }
  }

  // 3) Pachete de investiții pe lanț
  for(const pkg of x.P.slice()){
    pkg.t--;
    G.owe(s,pkg.c,'inf','Lanț industrial: '+SC.SK[pkg.k].n.toLowerCase());
    for(const part of pkg.parts){
      if(part.done)continue;
      part.t--;
      if(part.t>0)continue;
      part.done=1;
      let ms=0;
      if(part.k===pkg.k){
        const built:Nums={};for(const q of pkg.parts)if(q.done)built[q.k]=(built[q.k]||0)+q.up;
        ms=pkMissShare(s,pkg.k,pkg.x,built);
      }
      const effM=1-ms*.4,y=part.up*effM,v=vaP(s,part.k);
      if(s.sx){
        s.sx.q[part.k]=clamp(s.sx.q[part.k]*(1+Math.min(.6,y/Math.max(1e-9,v))),.2,6);
        if(pkg.m==='stat'){
          s.sx.st[part.k]=Math.min(1,s.sx.st[part.k]+part.up/Math.max(1e-9,v+part.up)*(1-s.sx.st[part.k]));
        }
      }
      c.gdp+=y*.75;
      if(part.k===pkg.k&&ms>.12){
        x.b0.pen[pkg.k]={ms:r3(ms),x:rM(pkg.x),up:rM(part.up)};
        const worst=chainNeed(s,pkg.k,pkg.x).find(r=>!r.raw&&r.k!=='rest'&&r.k!==pkg.k&&r.gap>0);
        if(worst&&!s.op&&s.q.length<1&&(x.cd.lgap||0)<=s.m){
          s.q.push({k:'lgap',s:pkg.k,ik:worst.k,ms:r3(ms)});
          x.cd.lgap=s.m+10;
        }
      }
    }
    if(pkg.parts.every(p=>p.done)){
      x.P.splice(x.P.indexOf(pkg),1);
      const p=x.b0.pen[pkg.k];
      G.mood(s,{mun:2.5,ant:1.5});
      addLog(x,s,`Pachet gata: ${SC.SK[pkg.k].n}`);
      G.news(s,`Lanț industrial gata: ${SC.SK[pkg.k].n.toLowerCase()}`,p?`Lucrează la ${pc((1-p.ms*.4)*100,0)}: unele intrări lipsesc încă.`:`Toate cele ${pkg.parts.length} verigi sunt în funcțiune.`,{me:1,big:1});
    }
  }

  // 4) Reevaluare penalități și expirări contracte
  for(const k of Object.keys(x.b0.pen)){
    const p=x.b0.pen[k];
    const now=pkMissShare(s,k,p.x,{});
    if(now<.06)delete x.b0.pen[k];
    else if(now<p.ms)p.ms=r3(now);
  }
  x.b0.imC=x.b0.imC.filter(e=>e.m>s.m);
  x.b0.lk=x.b0.lk.filter(e=>e.m>s.m);

  // 5) Celelalte țări urcă pe scară (~o știre la 5..8 luni pentru lume)
  if((x.cd.ai||0)<=s.m&&rnd(s)<.18){
    const cands:[Id,LantB,string,number][]=[];
    for(const i of IDS){
      if(!liveExt(s,i))continue;
      const ks=listP(s,i);
      if(!ks.length)continue;
      for(const b of BRS){
        if(aiLv(s,i,b)>=4)continue;
        const hit=BR[b].k.find(k=>ks.includes(k));
        if(hit)cands.push([i,b,hit,wshP(s,hit,i)]);
      }
    }
    if(cands.length){
      const [id,b,k,w]=pick(s,cands);
      x.ai[id+b]=(x.ai[id+b]||0)+1;
      x.cd.ai=s.m+5+Math.floor(rnd(s)*4);
      const big=w>20?1:0;
      if(big){
        if(k==='oil')s.oil=clamp(s.oil*(1+Math.min(.06,.015+w*.0008)),35,220);
        else if(s.rz?.px)s.rz.px[k]=clamp((s.rz.px[k]||1)*(1+Math.min(.06,.02+w*.001)),.45,2.8);
      }
      G.news(s,`${N(id)}: pas nou la ${BR[b].n.toLowerCase()}`,big?`Țara dă ${pc(w,0)} din producția lumii de ${Z.RS[k].n.toLowerCase()} și vinde mai puțin brut.`:'Exportatorii urcă spre produse mai scumpe.',{c:id,...(big?{big:1}:{})});
    }
  }

  // 6) Evenimente (doar la putere și cu coada liberă)
  if(!s.op&&s.q.length<1){
    if((x.cd.lsub||0)<=s.m&&x.rf>0&&o&&rnd(s)<.06){
      const i=crudeBuyers(s)[0];
      if(i){s.q.push({k:'lsub',i,rf:x.rf});x.cd.lsub=s.m+14;return}
    }
    if((x.cd.lteh||0)<=s.m&&rnd(s)<.05){
      const b=BRS.find(q=>x.nd[q]<4&&(x.re?.b===q||BR[q].k.some(k=>prodP(s,k)>0)));
      const i=b&&pickTechPartner(s,b);
      if(b&&i){s.q.push({k:'lteh',i,b});x.cd.lteh=s.m+18}
    }
  }
};

// ---------- evenimente ----------
export const EVS:Record<string,Ev>={
  lteh:(s,q:{i:Id;b:LantB})=>{
    const x=ensure(s),br=BR[q.b];
    if(!br||!liveExt(s,q.i)||x.nd[q.b]>=4)return null;
    const nm=N(q.i),bn=br.n.toLowerCase();
    return{
      t:`Tehnologie de prelucrare: ${nm}`,
      b:`${nm} ${V(q.i,'oferă','oferă')} echipamente și ingineri pentru ramura „${bn}”. În schimb, cere un contract de livrare pe 10 ani.`,
      r:'eco',a:{pop:2,teh:0,dur:1},
      o:[
        ['Accepți contractul pe 10 ani','Cercetarea se reduce la jumătate sau urcă o treaptă',()=>{
          let msg:string;
          if(x.re&&x.re.b===q.b){x.re.t=Math.max(1,Math.ceil(x.re.t/2));msg=`Termenul rămas la „${bn}” scade la ${nrL(x.re.t)}.`}
          else if(x.nd[q.b]<4){x.nd[q.b]++;famUp(s,q.b);if(s.sx)for(const k of br.sec)s.sx.q[k]=clamp(s.sx.q[k]*1.012,.2,6);msg=`Ramura „${bn}” urcă direct la nivelul ${x.nd[q.b]}.`}
          else msg='Nivelul maxim era deja atins.';
          x.b0.lk.push({i:q.i,b:q.b,m:s.m+120,r:.02});
          const o=why('Contract tehnologic pe 10 ani');addRel(s,s.me,q.i,10);why(o);
          G.mood(s,{ant:3,nat:-2});
          addLog(x,s,`Tehnologie de la ${nm}: ${br.n}`);
          return`Acord semnat cu ${nm}. ${msg}`;
        }],
        ['Doar un acord parțial','Relație și viteză mai mici, obligații scurte',()=>{
          if(x.re&&x.re.b===q.b)x.re.t=Math.max(1,Math.ceil(x.re.t*.75));
          else if(s.sx)for(const k of br.sec)s.sx.q[k]=clamp(s.sx.q[k]*1.006,.2,6);
          x.b0.lk.push({i:q.i,b:q.b,m:s.m+36,r:.01});
          const o=why('Acord tehnic parțial');addRel(s,s.me,q.i,4);why(o);
          G.mood(s,{ant:1.5});
          return`Înțelegere restrânsă cu ${nm}. Primești consultanță fără să legi exportul pe zece ani.`;
        }],
        ['Refuzi oferta','Fără obligații externe',()=>{
          const o=why('Ai refuzat oferta de tehnologie');addRel(s,s.me,q.i,-3);why(o);
          G.mood(s,{nat:2,ant:-1});
          return`Oferta venită din ${D[q.i].cap} a fost închisă politicos.`;
        }]
      ]
    };
  },
  lsub:(s,q:{i:Id})=>{
    const x=ensure(s),o=oilInfo(s);
    if(!liveExt(s,q.i)||!o||x.rf===0)return null;
    const nm=N(q.i);
    return{
      t:`Protest al cumpărătorilor de țiței: ${nm}`,
      b:`${nm} ${V(q.i,'reclamă','reclamă')} regula de rafinare internă (${RF[x.rf].n.toLowerCase()}). Livrările de țiței brut au scăzut, iar rafinăriile lor pierd marfă.`,
      r:'ext',a:{pop:0,teh:1,dur:1},
      o:[
        ['Compensezi parțial','Plătești o reducere, ca să se liniștească',()=>{
          const c=G.unit(s)*2;
          G.pay(s,c,'adm','Reducere țiței: '+nm);
          const w0=why('Compensație pentru exportul redus de țiței');addRel(s,s.me,q.i,7);why(w0);
          G.mood(s,{nat:-1,ant:1});
          return`Ai virat o compensație de ${M(c)}. Regula de rafinare rămâne în vigoare.`;
        }],
        ['Ții linia fermă','Fără costuri, dar relația scade',()=>{
          const w0=why('Ai menținut restricțiile la exportul de țiței');addRel(s,s.me,q.i,-6);why(w0);
          G.mood(s,{nat:3,ant:-1.5});
          return`Răspunsul e scurt: rafinăriile de acasă au prioritate. ${nm} ${V(q.i,'caută','caută')} alți furnizori.`;
        }],
        ['Relaxezi regula cu o treaptă','Mai mult brut la export, presiune mai mică',()=>{
          x.rf=Math.max(0,x.rf-1);x.cd.rf=s.m+6;
          const w0=why('Ai relaxat regula de rafinare');addRel(s,s.me,q.i,5);why(w0);
          G.mood(s,{ant:2,nat:-2});
          addLog(x,s,`Regulă relaxată: ${RF[x.rf].n.toLowerCase()}`);
          return`Regula coboară la „${RF[x.rf].n}”. Tensiunea scade imediat.`;
        }]
      ]
    };
  },
  lgap:(s,q:{s:string;ik:string;ms:number})=>{
    const x=ensure(s);
    if(!SC.SK[q.s]||!SC.SK[q.ik])return null;
    const sn=SC.SK[q.s].n.toLowerCase(),inm=SC.SK[q.ik].n.toLowerCase(),loss=Math.round(clamp(fin(q.ms,.25)*40,5,40));
    return{
      t:`Lipsă de intrări: ${sn}`,
      b:`Noile fabrici din sectorul „${sn}” merg cu ${pc(loss,0)} sub capacitate pentru că lipsește producția internă de ${inm}.`,
      r:'eco',a:{pop:0,teh:1,dur:1},
      o:[
        ['Contract de import pe doi ani','Acoperi golul contra unui cost lunar la buget',()=>{
          delete x.b0.pen[q.s];
          x.b0.imC.push({k:q.ik,m:s.m+24,r:.045,i:.015});
          G.mood(s,{ant:1});
          return`Contractul pentru ${inm} asigură fabricile la capacitate deplină timp de 24 de luni.`;
        }],
        ['Pornești veriga lipsă acum','Investești imediat în sectorul care lipsește',()=>{
          const sz=amounts(s)[0];
          const w=pkWhy(s,{k:q.ik,x:sz,mode:'sec',m:'ajut'});
          if(w){G.mood(s,{ant:-1});return`Nu poți porni încă șantierul pentru ${inm}: ${lc(w)}`}
          return pkGo(s,{k:q.ik,x:sz,mode:'sec',m:'ajut'});
        }],
        ['Accepți producția mai mică','Nu cheltui bani, dar creșterea rămâne redusă',()=>{
          G.mood(s,{mun:-1.5,ant:-1});
          return`Fabricile de ${sn} lucrează mai încet până când piața acoperă lipsa de ${inm}.`;
        }]
      ]
    };
  }
};

// ---------- interfață ----------
export const view=(s:GameState)=>{
  const x=s?.l12||{rf:0,tg:75,nd:{},nd0:{},re:null,P:[],lg:[]} as unknown as LantState;
  const oil=oilInfo(s);
  const br=BRS.map(b=>{
    const l=clamp(x.nd?.[b]??estNd0(s,b),0,4),l0=x.nd0?.[b]??l;
    const nd=l<4?BR[b].nd[l]:null;
    return{
      b,n:BR[b].n,l,l0,
      next:nd?{n:nd.n,d:nd.d}:null,
      cost:nd?ndCost(s,b):0,
      t:nd?ndTime(s,b):0,
      why:ndWhy(s,b),
      run:x.re&&x.re.b===b?{t:x.re.t,T:x.re.T}:null
    };
  });
  const P=(x.P||[]).map(p=>({
    id:p.id,k:p.k,n:SC.SK[p.k]?.n||p.k,mode:p.mode,x:p.x,t:p.t,
    parts:(p.parts||[]).map(q=>({k:q.k,n:SC.SK[q.k]?.n||q.k,t:q.t,done:!!q.done}))
  }));
  return{
    oil,
    rf:x.rf||0,
    rfL:RF.map((r,i)=>({n:r.n,d:r.d,cur:i===(x.rf||0)})),
    br,
    P,
    lg:(x.lg||[]).slice(0,10)
  };
};

export const hint=(s:GameState)=>{
  const x=s?.l12;
  if(!x||s.op)return'';
  const oil=oilInfo(s);
  if(oil&&x.rf===0&&oil.ref<65)return`Rafinezi acasă doar ${pc(oil.ref,0)} din țiței. Poți cere prioritate pentru rafinăriile tale.`;
  const pen=Object.keys(x.b0?.pen||{})[0];
  if(pen&&SC.SK[pen])return`Sectorul „${SC.SK[pen].n}” merge sub capacitate din lipsa unor intrări interne.`;
  if(!x.re){
    const b=BRS.find(q=>(x.nd?.[q]??0)<4&&!ndWhy(s,q));
    if(b)return`Poți porni cercetarea pe ramura „${BR[b].n}”.`;
  }
  if(!x.P.length&&s.sx){
    const w=SC.KP.find(k=>shareP(s,k)>2&&covP(s,k)<60);
    if(w)return`Acoperirea pentru „${SC.SK[w].n}” e la ${pc(covP(s,w),0)}. Un pachet pe lanț poate reduce importurile.`;
  }
  return'';
};
