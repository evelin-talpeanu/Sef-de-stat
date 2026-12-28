// MODUL firme.js
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as SC from './sec';
import * as T from './tax';
import * as TN from './tran';
import type {GameState,Id,Nums,Ev,Mine,Month,Queued,FirmSz,FirmTxK,FirmTx,Firm,FirmeAx,FirmeLb,FirmeState} from './types';

type AxK=keyof FirmeAx;

const lcS=(x:string)=>x.replace(/^./,c=>c.toLowerCase());
const OPP='Asta decide guvernul.';
const MAXF=26;
const DEF_KS=['agr','hra','min','raf','cur','met','mas','elc','bun','con','tra','srv'];
const RICH_POOL=['USA','DEU','FRA','GBR','NLD','JPN','KOR','CHN','CHE','AUT','ITA','ESP','SWE','CAN','ARE','SGP','BEL','POL','NOR','DNK'];

const r1=(x:number)=>nz0(Math.round((Number.isFinite(x)?x:0)*10)/10);
const r2=(x:number)=>nz0(Math.round((Number.isFinite(x)?x:0)*100)/100);
const r3=(x:number)=>nz0(Math.round((Number.isFinite(x)?x:0)*1000)/1000);
const nz0=(x:number)=>x===0?0:x;
const fin=(x:any,f=0):number=>Number.isFinite(x)?x:f;

export const ACC:Record<number,{n:string;d:string}>={
  0:{n:'Monopol de stat',d:'Doar companiile statului operează aici. Venituri bugetare mai mari, dar concurență și ritm de creștere mai slabe.'},
  1:{n:'Concesiuni și parteneriate',d:'Capitalul privat și cel străin intră doar prin licențe, redevențe și contracte cu statul.'},
  2:{n:'Piață deschisă',d:'Acces liber pentru firme locale și străine, cu concurență deplină și inovare mai rapidă.'},
  3:{n:'Doar capital din țară',d:'Firmele locale concurează liber, însă capitalul străin nu are voie să dețină companii în sector.'}
};

export const TXK:Record<string,string>={
  mic:'Firme mici',
  med:'Firme mijlocii',
  mar:'Firme mari',
  str:'Firme cu capital străin'
};

// Diferențe reale de pornire față de cota generală pe profit (puncte procentuale; 0 = cotă unică)
const TX0:Record<Id,Partial<FirmTx>>={
  ROU:{mic:-9}, // microîntreprinderile plătesc 1% din cifra de afaceri, echivalent cu aproximativ −9 pp
  HUN:{mic:0},
  FRA:{mic:-10},
  ESP:{mic:-3},
  NLD:{mic:-6.8},
  BEL:{mic:-5},
  POL:{mic:-10},
  KOR:{mic:-15,med:-5},
  JPN:{mic:-8},
  CAN:{mic:-6},
  AUS:{mic:-5},
  IND:{mic:0},
  CHN:{mic:-20},
  THA:{mic:-20},
  GBR:{mic:-6},
  LTU:{mic:-10}
};

// Efecte structurale la 24 de luni pe 10% pondere în PIB (față de regimul deschis = 2)
const ACP:Record<number,FirmeAx>={
  0:{g:-.08,rev:.095,un:.045,corr:1.1,inf:.035,ant:-.6,mun:.25,cla:-.3,nat:.45},
  1:{g:-.04,rev:.035,un:.02,corr:.45,inf:.015,ant:-.2,mun:.1,cla:-.1,nat:.15},
  2:{g:0,rev:0,un:0,corr:0,inf:0,ant:0,mun:0,cla:0,nat:0},
  3:{g:-.045,rev:.015,un:.025,corr:.4,inf:.025,ant:-.35,mun:.05,cla:-.15,nat:.55}
};

const BG_ACC:Record<number,number>={0:-2.1,1:-.2,2:.45,3:-.35};

// Rădăcini inventate, fără mărci reale: neutre și românești
const ROOTS_GEN=['Alva','Arden','Aurel','Balta','Belcor','Beran','Brava','Caldor','Celta','Clara','Corano','Crena','Dalten','Derano','Dinara','Dorn','Ebrano','Elvano','Envora','Faro','Fermont','Finora','Florin','Fortis','Galan','Granit','Helios','Heran','Ilvano','Kora','Lamar','Leran','Linden','Lumina','Magran','Meran','Mirano','Mondal','Navaro','Neran','Novara','Obran','Olimar','Orban','Orison','Palan','Panora','Pentar','Polar','Primar','Quoran','Relano','Rivano','Selan','Serano','Solan','Talan','Terran','Toran','Valor','Velan','Veran','Viran','Zetan','Zonar'];

const ROOTS_RO=['Ardeal','Argeș','Arieș','Banat','Bega','Bistrița','Bucegi','Buzău','Carpat','Ceahlău','Cerna','Cibin','Codru','Corbeni','Crișana','Deltaic','Dunărea','Făgăraș','Gorun','Hațeg','Ialomița','Izvorul','Jiul','Lunca','Maramureș','Măgura','Milcov','Motru','Mureș','Olteț','Parâng','Piatra','Prahova','Prutul','Rarău','Retezat','Semenic','Siret','Someș','Stejaru','Suceava','Tarnița','Timiș','Trotuș','Vatra','Vlădeasa','Vrancea','Zărand','Zimbru','Zorile'];

const SWORDS:Record<string,string[]>={agr:['Agro','Cereale','Ferme'],hra:['Alimente','Conserve','Panificație'],min:['Resurse','Minerale','Extracție'],raf:['Chimie','Farma','Polimeri'],cur:['Energie','Electric','Termic'],met:['Metal','Oțel','Aliaje'],mas:['Mecanic','Utilaje','Motor'],elc:['Circuite','Micro','Senzori'],bun:['Textil','Mobilă','Design'],con:['Construct','Beton','Structuri'],tra:['Logistic','Trans','Cargo'],srv:['Digital','Soft','Credit']};

const SUFFIX=['',' Grup',' Vest',' Est',' Sud',' Nord',' Prim'];

const SEC_GRP:Record<string,string>={
  agr:'fermierii și grupurile agricole',
  hra:'procesatorii de alimente',
  min:'companiile miniere și extractive',
  raf:'sectorul chimic și farmaceutic',
  cur:'furnizorii de energie',
  met:'combinatele metalurgice',
  mas:'constructorii de utilaje',
  elc:'companiile de electronică',
  bun:'fabricile de bunuri de consum',
  con:'constructorii',
  tra:'transportatorii și comercianții',
  srv:'companiile de IT și servicii financiare'
};

const keysOf=():string[]=>Array.isArray(SC?.KP)&&SC.KP.length?SC.KP.filter((k:string)=>k!=='sta'):DEF_KS;
const secName=(k:string)=>SC?.SK?.[k]?.n||k;
const secMg=(k:string)=>fin(SC?.SK?.[k]?.mg,.24);
const meObj=(s:GameState):Mine=>(G.me(s)||s?.C?.[s?.me]||{gdp:.05,pop:.1,gr:1.5,inf:3,un:6,st:50,corr:40,y:4,y0:4}) as Mine;
const gdOf=(s:GameState)=>Math.max(.01,fin(G.gd(s),fin(meObj(s).gdp,.05)));
const popOf=(s:GameState)=>Math.max(.01,fin(meObj(s).pop,.1));
const inEU=(s:GameState)=>Boolean(G?.U?.inEU?.(s));
const liveExt=(s:GameState,id:Id|null|undefined)=>Boolean(id&&id!==s.me&&s.C?.[id]&&!s.C[id].dead);
const citRate=(s:GameState)=>{const c=meObj(s),v=c?.rt?.cit;if(Number.isFinite(v))return clamp(v,0,60);const r=T?.rates?.(s.me)?.cit;return Number.isFinite(r)?clamp(r,0,60):20};
const cit0Of=(s:GameState)=>{const c=meObj(s),v=c?.rt0?.cit;return Number.isFinite(v)?clamp(v,0,60):citRate(s)};
const curFr=(s:GameState):number|null=>{const v=TN?.met?.(s)?.fr;return Number.isFinite(v)?v:null};
const workersOf=(s:GameState)=>Math.max(.001,popOf(s)*.44*(1-clamp(fin(meObj(s).un,6),0,60)/100));

const relAdd=(s:GameState,id:Id,d:number,msg:string)=>{
  if(!liveExt(s,id)||!Number.isFinite(d)||Math.abs(d)<.01)return;
  const o=why(msg);
  addRel(s,s.me,id,d);
  why(o);
};

// Citire pură a datelor de sector (fără mutare de stare dacă s.sx lipsește)
const secInfo=(s:GameState,k:string)=>{
  const gd=gdOf(s),pop=popOf(s),mg=secMg(k);
  if(s?.sx){
    const sh=SC.sheet(s,k);
    if(sh&&Number.isFinite(sh.v))return{
      v:Math.max(1e-5,sh.v),
      prof:fin(sh.prof,sh.v*mg),
      sh:Math.max(.1,fin(sh.sh,100/12)),
      st:clamp(fin(sh.st,SC.st0(s.me,k)),0,1),
      u:clamp(fin(sh.u,1),.25,1.2),
      jobs:Math.max(.0001,fin(sh.jobs,workersOf(s)/12))
    };
  }
  const st=clamp(fin(SC?.st0?.(s.me,k),.1),0,1);
  const v=Math.max(1e-5,gd/12);
  return{v,prof:v*mg,sh:100/12,st,u:1,jobs:Math.max(.0001,workersOf(s)/12)};
};

const szOf=(v:number,gd:number):FirmSz=>{
  const q=v/Math.max(.01,gd);
  return q<.0002?'mic':q<.0015?'med':'mar';
};

export const nameF=(seed:number,k:string,id:number,me='')=>{
  const pool=me==='ROU'||me==='MDA'?ROOTS_RO:ROOTS_GEN;
  const ws=SWORDS[k]||SWORDS.srv;
  const h1=Math.floor(hash(`${seed}|${me}|${k}|${id}|r`)*pool.length);
  const h2=Math.floor(hash(`${seed}|${me}|${k}|${id}|w`)*ws.length);
  const h3=Math.floor(hash(`${seed}|${me}|${k}|${id}|s`)*SUFFIX.length);
  const root=pool[h1%pool.length],w=ws[h2%ws.length],suf=id>12?SUFFIX[h3%SUFFIX.length]:'';
  const rev=0;
  return(rev?w+' '+root:root+' '+w)+suf;
};

const uniqueName=(s:GameState,k:string,id:number,used:Set<string>)=>{
  for(let t=0;t<40;t++){
    const n=nameF(s.seed||1,k,id+t*97,s.me);
    if(!used.has(n)){used.add(n);return n}
  }
  const base=nameF(s.seed||1,k,id,s.me)+' '+(id%99+1);
  used.add(base);
  return base;
};

const ac0Of=(s:GameState,k:string)=>{
  const id=s.me,gov=s.gov||D[id]?.gov||'dem',st=clamp(fin(SC?.st0?.(id,k),.1),0,1);
  if(inEU(s)){
    if(k==='cur')return st>=.38?1:2;
    if(k==='tra')return st>=.3?1:2;
    if(k==='min')return st>=.38?1:2;
    return 2;
  }
  if(gov==='aut'){
    if(k==='min'||k==='cur'||k==='srv')return st>=.5?0:hash(id+k+'ac')<.55?3:0;
    if(k==='raf'||k==='tra')return st>=.45?0:1;
    if(k==='elc'||k==='mas')return hash(id+k+'ac')<.5?3:1;
    return hash(id+k+'ac')<.35?1:2;
  }
  if(gov==='mon'){
    if(k==='min'||k==='cur')return st>=.55?0:1;
    if(k==='raf'||k==='tra')return 1;
    return st>=.45?1:2;
  }
  if(gov==='hyb'){
    if(k==='min'||k==='cur')return st>=.6?0:1;
    return st>=.35?1:2;
  }
  if(st>=.65)return 0;
  if(st>=.3)return 1;
  return 2;
};

const mkAc0=(s:GameState):Nums=>{
  const o:Nums={};
  for(const k of keysOf())o[k]=ac0Of(s,k);
  return o;
};

const mkTx0=(s:GameState):FirmTx=>{
  const c0=cit0Of(s),raw=TX0[s.me]||{};
  const o:FirmTx={mic:0,med:0,mar:0,str:0};
  for(const cls of Object.keys(o) as FirmTxK[]){
    const d=fin(raw[cls],0);
    o[cls]=r2(clamp(c0+d,0,60)-c0);
  }
  return o;
};

const pickOwnerDet=(s:GameState,k:string,salt:number):Id|null=>{
  const cands=RICH_POOL.filter(i=>liveExt(s,i)&&!G.atWar(s,s.me,i)&&!s.san?.[i+'>'+s.me]&&!s.san?.[s.me+'>'+i]&&rel(s,s.me,i)>-20);
  if(!cands.length)return null;
  const idx=Math.floor(hash(`${s.me}|${k}|${salt}|${s.seed||1}`)*cands.length);
  return cands[idx%cands.length];
};

const mkStartFirms=(s:GameState,ac0:Nums)=>{
  const gd=gdOf(s),KS=keysOf(),tiny=gd<5;
  const target=tiny
    ?clamp(Math.round(3+Math.log10(Math.max(1,gd*20))*1.2+hash(s.me+'tf'+(s.seed||1))),3,6)
    :clamp(Math.round(10+Math.log10(Math.max(1,gd/5))*2.4+hash(s.me+'tf'+(s.seed||1))*2.2),10,18);
  const open=KS.filter(k=>ac0[k]!==0&&secInfo(s,k).st<.96);
  const pool=open.length?open:KS;
  const scored=pool.map(k=>({k,si:secInfo(s,k),h:hash(`${s.me}|${k}|${s.seed||1}`)})).sort((a,b)=>(b.si.v*(1-b.si.st)*(.7+b.h*.6))-(a.si.v*(1-a.si.st)*(.7+a.h*.6)));
  const L:Firm[]=[],used=new Set<string>();
  let id=0;
  for(let i=0;i<target;i++){
    const pickSec=scored[i%scored.length];
    const k=pickSec.k,si=pickSec.si;
    const privVa=Math.max(gd*.001,si.v*(1-si.st));
    const h=hash(`${s.me}|${k}|${i}|${s.seed||1}`);
    const already=L.filter(f=>f.k===k).length;
    const frac=(already===0?(.04+h*.08):(.012+h*.045))*.95;
    const v=Math.max(.001,r3(privVa*frac));
    const mg=Math.max(.08,secMg(k));
    const p=r3(v/9*(mg/.25)*(.82+h*.36));
    const fo=ac0[k]===1||ac0[k]===2?(hash(`${s.me}|fo|${k}|${i}|${s.seed||1}`)<(ac0[k]===2?.28:.14)?pickOwnerDet(s,k,i):null):null;
    const gr=r2(clamp(fin(meObj(s).gr,1.5)+(h-.5)*2.4,-8,14));
    const b=r2(clamp(.25+hash(`${s.me}|b|${i}|${s.seed||1}`)*.65,0,1.4));
    const m0=-Math.round(18+hash(`${s.me}|m0|${i}|${s.seed||1}`)*280);
    id++;
    L.push({id,n:uniqueName(s,k,id,used),k,v,p,gr,b,m0,fo,sz:szOf(v,gd),neg:0});
  }
  return{L,id};
};

const emptyAx=():FirmeAx=>({g:0,rev:0,un:0,corr:0,inf:0,ant:0,mun:0,cla:0,nat:0});

const ro=(s:GameState):FirmeState=>{
  const st=s?.f11;
  if(st&&typeof st==='object'&&Array.isArray(st.L)&&st.ac&&st.ac0&&st.tx&&st.tx0&&st.ax&&st.sm){
    return st;
  }
  const ac0=mkAc0(s),tx0=mkTx0(s),sm:Nums={};
  for(const k of keysOf())sm[k]=50;
  return{
    v:1,
    L:[],
    id:0,
    ac:{...ac0},
    ac0,
    ax:emptyAx(),
    tx:{...tx0},
    tx0,
    sm,
    lb:{fr0:curFr(s),cit0:cit0Of(s),infEU:0,px:null,txCh:null,acCh:null,tnCh:null},
    cd:{},
    lg:[],
    eh:[],
    ev:0
  };
};

const addLog=(f:FirmeState,m:Month,t:string)=>{
  f.lg.unshift({m,t});
  if(f.lg.length>10)f.lg.length=10;
};

export const ensure=(s:GameState):FirmeState=>{
  if(s.f11&&typeof s.f11==='object'&&Array.isArray(s.f11.L)){
    const f=s.f11;
    f.v=1;
    f.ac0??=mkAc0(s);
    f.ac??={...f.ac0};
    f.ax??=emptyAx();
    f.tx0??=mkTx0(s);
    f.tx??={...f.tx0};
    f.sm??={};
    f.lb??={} as FirmeLb;
    f.cd??={};
    f.lg??=[];
    f.eh??=[];
    if(!Number.isFinite(f.ev))f.ev=f.eh.length;
    if(!Number.isFinite(f.id))f.id=f.L.reduce((a,x)=>Math.max(a,x.id||0),0);
    if(f.lb.cit0==null)f.lb.cit0=cit0Of(s);
    if(f.lb.infEU==null)f.lb.infEU=0;
    if(f.lb.fr0===undefined)f.lb.fr0=curFr(s);
    for(const k of keysOf()){
      if(f.ac0[k]==null)f.ac0[k]=ac0Of(s,k);
      if(f.ac[k]==null)f.ac[k]=f.ac0[k];
      if(!Number.isFinite(f.sm[k]))f.sm[k]=50;
    }
    for(const cls of Object.keys(TXK) as FirmTxK[]){
      if(!Number.isFinite(f.tx0[cls]))f.tx0[cls]=mkTx0(s)[cls];
      if(!Number.isFinite(f.tx[cls]))f.tx[cls]=f.tx0[cls];
    }
    for(const axk of Object.keys(emptyAx()) as AxK[])if(!Number.isFinite(f.ax[axk]))f.ax[axk]=0;
    return f;
  }
  const ac0=mkAc0(s),tx0=mkTx0(s),sm:Nums={};
  for(const k of keysOf())sm[k]=50;
  const init=mkStartFirms(s,ac0);
  const f=s.f11={
    v:1,
    L:init.L,
    id:init.id,
    ac:{...ac0},
    ac0,
    ax:emptyAx(),
    tx:{...tx0},
    tx0,
    sm,
    lb:{fr0:curFr(s),cit0:cit0Of(s),infEU:0,px:null,txCh:null,acCh:null,tnCh:null},
    cd:{},
    lg:[],
    eh:[],
    ev:0
  };
  return f;
};

// ---------- ponderi și impozit pe profit după mărime ----------
export const w=(s:GameState)=>{
  const q=clamp(devOf(s.me)/100,0,1);
  const mar=r3(.45+.10*q);
  const mic=r3(.27-.09*q);
  const med=r3(1-mar-mic);
  return{mic,med,mar};
};

export const strSh=(s:GameState)=>{
  const f=ro(s),KS=keysOf();
  const open=KS.length?sum(KS,k=>fgn(s,k))/KS.length:.7;
  const sz=clamp(Math.log10(1+gdOf(s))/4,0,1);
  let base=.10+open*.16+(1-sz*.4)*.09;
  if(f.L.length){
    const totV=sum(f.L,x=>x.v)||1;
    const foV=sum(f.L.filter(x=>x.fo),x=>x.v);
    base=base*.65+(foV/totV)*.35;
  }
  return r3(clamp(base,.1,.35));
};

const ppCit=(s:GameState)=>{
  const c=meObj(s),r=citRate(s),tk=c?.tk?.cit;
  if(Number.isFinite(tk)&&tk>0&&r>0)return clamp(tk/r,.03,.25);
  return clamp(.09+.04*clamp(devOf(s.me)/100,0,1),.05,.2);
};

const txDevEff=(s:GameState,tx:FirmTx)=>{
  const wt=w(s),sh=strSh(s);
  const avg=wt.mic*fin(tx.mic,0)+wt.med*fin(tx.med,0)+wt.mar*fin(tx.mar,0)+sh*fin(tx.str,0);
  const gap=fin(tx.mar,0)-fin(tx.mic,0);
  const evade=gap>8?(gap-8)*.14*wt.mar:0;
  return avg-evade;
};

export const rate=(s:GameState,cls:string)=>{
  const f=ro(s);
  if(!TXK[cls])return r1(citRate(s));
  return r1(clamp(citRate(s)+fin(f.tx[cls as FirmTxK],0),0,60));
};

export const txWhy=(s:GameState,cls:string,v:number)=>{
  if(s.op)return OPP;
  if(!TXK[cls])return'Categorie de firme necunoscută.';
  if(!Number.isFinite(v)||v<0||v>60)return'Cota trebuie să fie între 0% și 60%.';
  if(Math.abs(v*2-Math.round(v*2))>.01)return'Cota se modifică în pași de 0,5 puncte.';
  const vr=Math.round(v*2)/2;
  if(inEU(s)&&cls==='str'&&Math.abs(vr-citRate(s))>.01){
    return'În Uniune, firmele din alte state membre trebuie taxate la fel ca ale tale.';
  }
  if(Math.abs(vr-rate(s,cls))<.01)return'Aceasta este deja cota aplicată.';
  const f=ro(s);
  if((f.cd['tx_'+cls]||0)>s.m)return'Poți modifica din nou această cotă din '+dateOf(f.cd['tx_'+cls])+'.';
  if(s.pc<3)return'Ai nevoie de 3 capital politic.';
  return'';
};

export const setTx=(s:GameState,cls:string,v:number)=>{
  const why_=txWhy(s,cls,v);
  if(why_)return why_;
  const f=ensure(s),oldR=rate(s,cls),nv=Math.round(v*2)/2,cR=citRate(s);
  s.pc-=3;
  f.tx[cls as FirmTxK]=r2(nv-cR);
  f.cd['tx_'+cls]=s.m+3;
  f.lb.txCh={m:s.m,cls:cls as FirmTxK,d:r2(nv-oldR)};
  const diff=nv-oldR;
  if(cls==='str')G.mood(s,diff>0?{nat:1.2,ant:-1.2}:{ant:1.2,nat:-1});
  else if(cls==='mic')G.mood(s,diff<0?{ant:1.4}:{ant:-1.1});
  else if(cls==='mar')G.mood(s,diff>0?{mun:.8,ant:-1.3}:{ant:1.2,mun:-.6});
  else G.mood(s,diff<0?{ant:1}:{ant:-.8});
  const msg=`${TXK[cls]}: cota pe profit trece de la ${pc(oldR)} la ${pc(nv)}.`;
  addLog(f,s.m,msg);
  return msg;
};

export const estTx=(s:GameState,cls:string,v:number)=>{
  const f=ro(s);
  if(!TXK[cls]||!Number.isFinite(v))return{rev:0,g:0,births:0,leave:0};
  const cR=citRate(s),nv=clamp(Math.round(v*2)/2,0,60);
  const next:FirmTx={...f.tx,[cls as FirmTxK]:nv-cR};
  const dEff=txDevEff(s,next)-txDevEff(s,f.tx);
  const rev=r3(clamp(dEff*ppCit(s),-1.2,1.2));
  const g=r3(clamp(-dEff*.014,-.25,.25));
  const dCls=nv-rate(s,cls);
  const births=r1(cls==='mic'?-dCls*.16:cls==='med'?-dCls*.07:cls==='mar'?-dCls*.02:-dCls*.05);
  let leave=0;
  if(dCls>0&&(cls==='str'||cls==='mar')){
    const foV=sum(f.L.filter(x=>x.fo&&(cls==='str'||x.sz==='mar')),x=>x.v);
    leave=r3(foV*clamp(dCls*(cls==='str'?.035:.012),0,.65));
  }
  return{rev,g,births,leave};
};

// ---------- acces pe piață ----------
export const acc=(s:GameState,k:string)=>{
  const f=ro(s);
  return f.ac[k]!=null?f.ac[k]:ac0Of(s,k);
};

export const fgn=(s:GameState,k:string)=>{
  const a=acc(s,k);
  return a===1||a===2?1:0;
};

export const accWhy=(s:GameState,k:string,a:number)=>{
  if(s.op)return OPP;
  if(!keysOf().includes(k))return'Sectorul nu poate fi modificat.';
  if(![0,1,2,3].includes(a))return'Tip de acces necunoscut.';
  const f=ro(s);
  if(f.ac[k]===a)return'Sectorul are deja acest regim.';
  if((f.cd['ac_'+k]||0)>s.m)return'Poți schimba din nou accesul din '+dateOf(f.cd['ac_'+k])+'.';
  if(inEU(s)){
    if(a===3)return'Regulile pieței unice nu permit excluderea capitalului din alte state membre.';
    if(a===0&&k!=='cur'&&k!=='tra')return'Regulile pieței unice nu permit monopolul de stat în acest sector.';
  }
  if(s.pc<6)return'Ai nevoie de 6 capital politic.';
  return'';
};

const accTarget=(s:GameState)=>{
  const f=ro(s),o=emptyAx();
  for(const k of keysOf()){
    const a=f.ac[k]??f.ac0[k],a0=f.ac0[k],sh=secInfo(s,k).sh/10;
    const p=ACP[a]||ACP[2],p0=ACP[a0]||ACP[2];
    for(const q of Object.keys(o) as AxK[])o[q]+=(p[q]-p0[q])*sh;
  }
  return o;
};

export const accEst=(s:GameState,k:string,a:number)=>{
  if(!keysOf().includes(k)||![0,1,2,3].includes(a))return{g:0,rev:0,un:0,jobs:0,corr:0};
  const f=ro(s),cur=f.ac[k]??f.ac0[k],si=secInfo(s,k),sh=si.sh/10;
  const p=ACP[a]||ACP[2],pc_=ACP[cur]||ACP[2];
  const g=r3((p.g-pc_.g)*sh);
  const rev=r3((p.rev-pc_.rev)*sh);
  const un=r3((p.un-pc_.un)*sh);
  const corr=r2((p.corr-pc_.corr)*sh);
  const jobs=Math.round(-un/100*workersOf(s)*1e6);
  return{g,rev,un,jobs,corr};
};

export const setAcc=(s:GameState,k:string,a:number)=>{
  const why_=accWhy(s,k,a);
  if(why_)return why_;
  const f=ensure(s),oldA=f.ac[k],sn=lcS(secName(k));
  s.pc-=6;
  f.ac[k]=a;
  f.cd['ac_'+k]=s.m+12;
  f.lb.acCh={m:s.m,k,from:oldA,to:a};
  let extra='';
  if(inEU(s)&&a===0&&(k==='cur'||k==='tra')){
    f.lb.infEU=r3((f.lb.infEU||0)+.05);
    const euM=(s.bl?.UE||[]).filter(i=>liveExt(s,i));
    for(const i of euM)relAdd(s,i,-3,'Dosar de infringement: '+sn);
    extra=' Comisia Europeană deschide un dosar de infringement: relații mai reci în Uniune și −0,05% din PIB la fondurile europene.';
  }
  if(a===0||a===3){
    const foL=f.L.filter(x=>x.k===k&&x.fo);
    if(foL.length){
      const owners=[...new Set(foL.map(x=>x.fo as Id))];
      const val=r3(sum(foL,x=>x.v));
      if(a===3)for(const i of owners)relAdd(s,i,-3,'Sector închis capitalului străin: '+sn);
      f.lb.px={sec:k,a,fids:foL.map(x=>x.id),owners,val};
      if(!s.op&&s.q.length<1)s.q.push({k:'fexp',sec:k,a,fids:foL.map(x=>x.id),owners,val});
      extra+=` ${foL.length===1?'O firmă străină':'Firmele străine'} (${M(val)}) ${foL.length===1?'trebuie vândută':'trebuie vândute'} către proprietari locali.`;
    }
  }
  const msg=`${secName(k)}: ${ACC[oldA].n.toLowerCase()} trece la ${ACC[a].n.toLowerCase()}.`;
  addLog(f,s.m,msg);
  G.news(s,`${secName(k)}: ${ACC[a].n.toLowerCase()}`,extra?extra.trim():`Schimbarea își face efectul treptat, în 24 de luni.`,{me:1});
  return msg+extra;
};

// ---------- efecte către motor ----------
export const eff=(s:GameState)=>{
  const zero={g:0,st:0,inf:0,exp:0,rev:0,corr:0,lib:0,m:{ant:0,mun:0,cla:0,nat:0}};
  if(!s||s.C?.[s.me]?.dead||!s.f11||s.m===0)return zero;
  const f=ro(s),ax=f.ax||emptyAx();
  const dTx=txDevEff(s,f.tx)-txDevEff(s,f.tx0);
  const revTx=dTx*ppCit(s);
  const infEU=fin(f.lb?.infEU,0);
  const g=r3(clamp(fin(ax.g,0)-dTx*.014,-.3,.3));
  const rev=r3(clamp(fin(ax.rev,0)+revTx-infEU,-1.2,1.2));
  const corr=r2(clamp(fin(ax.corr,0),-4,4));
  const inf=r3(clamp(fin(ax.inf,0)+dTx*.004,-.3,.3));
  const st=r2(clamp(fin(ax.nat,0)*.3-Math.abs(fin(ax.g,0))*1.2,-1,1));
  return{
    g,st,inf,exp:0,rev,corr,lib:0,
    m:{
      ant:r2(clamp(fin(ax.ant,0)-dTx*.04,-1.5,1.5)),
      mun:r2(clamp(fin(ax.mun,0),-1.5,1.5)),
      cla:r2(clamp(fin(ax.cla,0),-1.5,1.5)),
      nat:r2(clamp(fin(ax.nat,0),-1.5,1.5))
    }
  };
};

export const aiEff=()=>({g:0,st:0});

// ---------- contracte externe și lobby ----------
// firmele nu au adresă: o firmă ține de o provincie după un hash, cu șansa egală cu partea provinciei din PIB
export const of=(s:GameState,k:string,sh:number)=>ro(s).L.filter(x=>hash(k+':'+x.id)<sh);
export const leave=(s:GameState,ids:number[])=>{const f=ro(s),L=f.L.filter(x=>ids.includes(x.id));f.L=f.L.filter(x=>!ids.includes(x.id));if(L.length)f.eh.push([s.m,-L.length]);return L.map(x=>x.n)};
export const list=(s:GameState)=>ro(s).L.map(x=>({id:x.id,n:x.n,k:x.k,v:x.v,sz:x.sz,fo:x.fo||null}));

export const pressure=(s:GameState)=>{
  const f=ro(s),gd=gdOf(s),out:{k:string;n:string;p:number;t:string}[]=[];
  for(const k of keysOf()){
    const fl=f.L.filter(x=>x.k===k);
    if(!fl.length)continue;
    const sv=sum(fl,x=>x.v),shPct=sv/gd*100;
    let p=0,whyTxt='';
    if(shPct>2.4){
      p+=(shPct-2.4)*13+28;
      whyTxt=`Firmele din sector valorează ${pc(shPct)} din PIB.`;
    }
    if(f.lb?.acCh?.k===k&&s.m-f.lb.acCh.m<=6&&f.lb.acCh.to!==2){
      p+=34;
      whyTxt=`Regimul a trecut la „${ACC[f.lb.acCh.to].n.toLowerCase()}”.`;
    }
    if(f.lb?.txCh&&s.m-f.lb.txCh.m<=6&&f.lb.txCh.d>0){
      p+=f.lb.txCh.d*5+20;
      whyTxt=`Impozitul pentru ${TXK[f.lb.txCh.cls].toLowerCase()} a urcat cu ${pc(f.lb.txCh.d)}.`;
    }
    const fr=curFr(s),fr0=f.lb?.fr0;
    if((k==='tra'||k==='con'||k==='mas')&&Number.isFinite(fr)&&Number.isFinite(fr0)&&fr!-fr0!>2.5){
      p+=clamp((fr!-fr0!)*4,0,30);
      whyTxt=`Costurile de transport au urcat cu ${nf(fr!-fr0!,1)} puncte față de început.`;
    }
    const c=meObj(s),cR=citRate(s),c0=fin(f.lb?.cit0,cit0Of(s));
    if(cR-c0>1.5){
      p+=(cR-c0)*4+10;
      if(!whyTxt)whyTxt=`Cota generală pe profit a urcat de la ${pc(c0)} la ${pc(cR)}.`;
    }
    const st_=c?.st;
    if(Number.isFinite(st_)&&st_<40)p+=4;
    p=Math.round(clamp(p,0,100));
    if(p>=25)out.push({k,n:secName(k),p,t:whyTxt||'Sectorul cere taxe mai mici și reguli previzibile.'});
  }
  return out.sort((a,b)=>b.p-a.p).slice(0,3);
};

export const secV=(s:GameState,k:string)=>{
  const f=ro(s),si=secInfo(s,k),fl=f.L.filter(x=>x.k===k).sort((a,b)=>b.v-a.v);
  const sv=sum(fl,x=>x.v)||1;
  const hhi=fl.length?sum(fl,x=>(x.v/sv)**2):0;
  return{
    n:fl.length,
    priv:r1(clamp((1-si.st)*100,0,100)),
    conc:Math.round(clamp(hhi*100,0,100)),
    ac:acc(s,k),
    ac0:f.ac0[k]??ac0Of(s,k),
    firms:fl.map(x=>({...x,kn:secName(x.k)}))
  };
};

export const view=(s:GameState)=>{
  const f=ro(s),wt=w(s),sh=strSh(s),m0=s.m-12;
  const births=(f.eh||[]).filter(e=>e[0]>m0&&e[1]>0).length;
  const deaths=(f.eh||[]).filter(e=>e[0]>m0&&e[1]<0).length;
  const tx:Record<string,{n:string;r:number;d:number;w:number}>={};
  for(const cls of Object.keys(TXK) as FirmTxK[]){
    tx[cls]={
      n:TXK[cls],
      r:rate(s,cls),
      d:r2(fin(f.tx[cls],0)),
      w:cls==='str'?sh:wt[cls]
    };
  }
  return{
    L:f.L.slice().sort((a,b)=>b.v-a.v).map(x=>({...x,kn:secName(x.k)})),
    births,
    deaths,
    press:pressure(s),
    tx,
    lg:(f.lg||[]).slice()
  };
};

export const hint=(s:GameState)=>{
  const f=ro(s),gap=fin(f.tx.mar,0)-fin(f.tx.mic,0);
  if(gap>8)return`Diferența de impozit dintre firmele mari și cele mici e de ${nf(gap,1)} pp: apare riscul de împărțire artificială a firmelor.`;
  const pr=pressure(s)[0];
  if(pr&&pr.p>=50)return`Presiune publică ridicată: ${SEC_GRP[pr.k]||lcS(pr.n)} (${pr.p} din 100).`;
  const closed=keysOf().filter(k=>acc(s,k)===0);
  if(closed.length&&!inEU(s))return`${secName(closed[0])} e monopol de stat. Deschiderea aduce creștere, dar scade veniturile directe.`;
  const str=f.L.filter(x=>x.fo).length;
  if(!str&&f.L.length)return'Nu ai firme cu capital străin în listă; sectoarele deschise atrag mai ușor investiții noi.';
  return`Sectorul privat numără ${f.L.length} firme urmărite, cu ${f.ev} intrări și ieșiri în ultimele 12 luni.`;
};

// ---------- estimarea locurilor de muncă pentru o firmă ----------
const firmJobs=(s:GameState,fm:Firm)=>{
  const f=ro(s),si=secInfo(s,fm.k);
  const fl=f.L.filter(x=>x.k===fm.k);
  const totV=Math.max(.001,sum(fl,x=>x.v));
  const privJobs=si.jobs*Math.max(.1,1-si.st);
  return Math.max(10,Math.round(privJobs*(fm.v/totV)*1e6));
};

// ---------- pasul lunar ----------
const pushQ=(s:GameState,q:Queued)=>{if(!s.op&&s.q.length<1){s.q.push(q);return 1}return 0};

export const step=(s:GameState)=>{
  if(!s||s.C?.[s.me]?.dead)return;
  const f=ensure(s),c=meObj(s),gd=gdOf(s),KS=keysOf();
  const fr=curFr(s),fr0=f.lb.fr0,dFr=Number.isFinite(fr)&&Number.isFinite(fr0)?fr!-fr0!:0;
  const y=fin(c.y,4),y0=fin(c.y0,y),cInf=fin(c.inf,3),cGr=fin(c.gr,1.5),cR=citRate(s);
  const sc=s.sx||null;

  // Detectare schimbări externe (impozit general sau transport) pentru lobby
  if(Number.isFinite(f.lb.lastCit)&&cR-f.lb.lastCit!>.4){
    f.lb.txCh={m:s.m,cls:'mar',d:r2(cR-f.lb.lastCit!)};
  }
  f.lb.lastCit=cR;

  // Actualizare firme existente
  const secGr:Record<string,number[]>={};
  const used=new Set<string>(f.L.map(x=>x.n));
  for(const fm of f.L){
    const si=secInfo(s,fm.k);
    const mg0=secMg(fm.k),mg=si.v>0?si.prof/si.v:mg0;
    const ac=f.ac[fm.k]??f.ac0[fm.k],ac0=f.ac0[fm.k]??2;
    const rNow=cR+fin(f.tx[fm.sz],0)+(fm.fo?fin(f.tx.str,0):0);
    const rStart=fin(f.lb.cit0,cR)+fin(f.tx0[fm.sz],0)+(fm.fo?fin(f.tx0.str,0):0);
    const dTax=rNow-rStart;
    const tgtGr=cGr*.7+(mg-mg0)*26+(si.u-1)*14-dTax*.22-Math.max(0,y-y0)*.45-Math.max(0,cInf-5)*.1-dFr*.09+BG_ACC[ac]+(rnd(s)-.5)*3.6;
    fm.gr=r2(clamp(fm.gr*.78+tgtGr*.22,-25,28));
    fm.v=Math.max(.001,r3(fm.v*(1+fm.gr/1200)));
    const pTgt=fm.v/9*Math.max(-.4,mg/.24)*si.u*(1-dTax*.01)*(1+(rnd(s)-.5)*.18);
    fm.p=r3(fm.p*.75+pTgt*.25);
    if(fm.p<0){
      fm.neg=(fm.neg||0)+1;
      fm.b=r2(clamp(fm.b+.045+Math.max(0,y-y0)*.008,0,2));
    }else{
      fm.neg=0;
      const ratio=fm.p/Math.max(.001,fm.v);
      fm.b=r2(clamp(fm.b+(ratio>.06?-.022:.005)+Math.max(0,y-y0-2)*.005,0,2));
    }
    const nsz=szOf(fm.v,gd);
    if(nsz==='mar'&&fm.sz!=='mar'){
      const msg=`${fm.n} intră în rândul firmelor mari (${M(fm.v)}).`;
      addLog(f,s.m,msg);
      G.news(s,`${fm.n} devine o firmă mare`,`Sector: ${lcS(secName(fm.k))}. Valoare estimată: ${M(fm.v)}.`,{me:1});
    }
    fm.sz=nsz;
    (secGr[fm.k]??=[]).push(fm.gr-BG_ACC[ac0]);
  }

  // Sănătatea firmelor mici și impuls mic spre capacitatea sectorului (sec.js)
  for(const k of KS){
    const ac=f.ac[k]??f.ac0[k],ac0=f.ac0[k]??2;
    const dMic=fin(f.tx.mic,0)-fin(f.tx0.mic,0);
    const smT=clamp(50+(ac===2?0:ac===3?-2:ac===1?-4:-16)-(ac0===2?0:ac0===3?-2:ac0===1?-4:-16)-dMic*1.2-dFr*.25+(cGr-1.5)*1.2,5,95);
    f.sm[k]=r2(f.sm[k]+(smT-f.sm[k])*.12);
    if(sc?.q&&Number.isFinite(sc.q[k])){
      const arr=secGr[k];
      let push=0;
      if(ac===0){
        push=-.00035;
      }else if(arr&&arr.length){
        const avg=sum(arr)/arr.length;
        push=clamp((avg-cGr*.7)*.00018,-.0006,.0006);
      }
      sc.q[k]=clamp(sc.q[k]*(1+push),.2,6);
    }
  }

  // Netezirea efectelor de acces (întârziere ~24 de luni)
  const tgtAx=accTarget(s);
  for(const q of Object.keys(f.ax) as AxK[]){
    const cur=fin(f.ax[q],0),t=fin(tgtAx[q],0);
    let nx=cur+(t-cur)*.085;
    if(t===0&&Math.abs(nx)<.002)nx=0;
    f.ax[q]=r3(nx);
  }

  // Nașteri de firme noi (circa una la 2..4 luni pentru o economie medie)
  if(f.L.length>=MAXF-3){const lo=f.L.slice().sort((a,b)=>a.v-b.v)[0];if(!s.q.some(q=>q.fid===lo.id||q.a===lo.id||q.b===lo.id)&&rnd(s)<.3){f.L=f.L.filter(x=>x!==lo);f.eh.push([s.m,-1])}}
  if(f.L.length<MAXF){
    const pBirth=clamp((gd<5?.14:.28+Math.min(.14,gd/4000))-(fin(f.tx.mic,0)-fin(f.tx0.mic,0))*.008,.05,.46);
    if(rnd(s)<pBirth){
      const open=KS.filter(k=>(f.ac[k]??f.ac0[k])!==0);
      if(open.length){
        const wt=open.map(k=>{
          const si=secInfo(s,k),cnt=f.L.filter(x=>x.k===k).length,ac=f.ac[k]??f.ac0[k];
          return Math.max(.2,(si.prof/Math.max(.001,si.v))/.24*(ac===2?1.4:ac===3?1:.85)/(1+cnt*.35));
        });
        let rv=rnd(s)*sum(wt),pickK=open[0];
        for(let i=0;i<open.length;i++)if((rv-=wt[i])<0){pickK=open[i];break}
        const id=++f.id,si=secInfo(s,pickK);
        const v=Math.max(.001,r3(Math.min(gd*.00018,si.v*.04*(.5+rnd(s)))));
        const fo=fgn(s,pickK)&&rnd(s)<.18?pickOwnerDet(s,pickK,id):null;
        const fm:Firm={id,n:uniqueName(s,pickK,id,used),k:pickK,v,p:r3(v/9*secMg(pickK)/.25),gr:r2(clamp(cGr+1.5+rnd(s)*3,-5,18)),b:r2(.15+rnd(s)*.4),m0:s.m,fo,sz:szOf(v,gd),neg:0};
        f.L.push(fm);
        f.eh.push([s.m,1]);
        addLog(f,s.m,`Firmă nouă: ${fm.n} (${lcS(secName(pickK))}).`);
      }
    }
  }

  // Fuziuni (~o dată pe an)
  if(rnd(s)<.08&&f.L.length>6){
    const pairs:[Firm,Firm,number,string][]=[];
    for(const k of KS){
      if((f.ac[k]??f.ac0[k])===0)continue;
      const fl=f.L.filter(x=>x.k===k);
      if(fl.length<2)continue;
      const sv=sum(fl,x=>x.v)||1;
      for(let i=0;i<fl.length;i++)for(let j=i+1;j<fl.length;j++){
        pairs.push([fl[i],fl[j],(fl[i].v+fl[j].v)/sv,k]);
      }
    }
    if(pairs.length){
      const[a,b,sh,k]=pick(s,pairs);
      if(sh>.45&&(a.sz!=='mic'||b.sz!=='mic')){
        if((f.cd.fuz||0)<=s.m&&pushQ(s,{k:'fuz',a:a.id,b:b.id,sec:k})){
          f.cd.fuz=s.m+18;
        }
      }else{
        const[big,sm]=a.v>=b.v?[a,b]:[b,a];
        big.v=r3(big.v+sm.v*.92);
        big.p=r3(big.p+sm.p);
        big.b=r2(clamp((big.b+sm.b)/2,0,2));
        big.sz=szOf(big.v,gd);
        f.L=f.L.filter(x=>x!==sm);
        f.eh.push([s.m,-1]);
        addLog(f,s.m,`Fuziune: ${big.n} preia ${sm.n}.`);
      }
    }
  }

  // Falimente
  const totW=workersOf(s);
  for(const fm of f.L.slice()){
    if(fm.b<=1.6&&(fm.neg||0)<6)continue;
    const jb=firmJobs(s,fm);
    if(jb/Math.max(1,totW*1e6)>=.0002){
      if((f.cd.ffal||0)<=s.m){
        const loan=Math.max(.001,r3(Math.min(gd*.003,fm.v*.45)));
        const trCost=Math.max(.001,r3(Math.min(gd*.0012,fm.v*.15)));
        if(pushQ(s,{k:'ffal',fid:fm.id,jobs:jb,loan,tr:trCost}))f.cd.ffal=s.m+16;
      }
    }else{
      f.L=f.L.filter(x=>x!==fm);
      f.eh.push([s.m,-1]);
      f.sm[fm.k]=r2(clamp(f.sm[fm.k]-1.5,5,95));
      addLog(f,s.m,`Faliment: ${fm.n} (${lcS(secName(fm.k))}).`);
    }
  }

  // Preluare străină propusă (rar)
  if((f.cd.fmare||0)<=s.m&&!s.op&&s.q.length<1&&rnd(s)<.04){
    const cands=f.L.filter(x=>!x.fo&&(x.sz==='med'||x.sz==='mar')&&fgn(s,x.k));
    if(cands.length){
      const fm=pick(s,cands),by=pickOwnerDet(s,fm.k,s.m+fm.id);
      if(by&&pushQ(s,{k:'fmare',fid:fm.id,by,offer:r3(fm.v*1.12)})){
        f.cd.fmare=s.m+22;
      }
    }
  }

  // Vânzare forțată rămasă în așteptare
  if(f.lb.px&&!s.op&&s.q.length<1){
    const px=f.lb.px;
    const still=f.L.filter(x=>px.fids.includes(x.id)&&x.fo);
    if(still.length){
      pushQ(s,{k:'fexp',sec:px.sec,a:px.a,fids:still.map(x=>x.id),owners:[...new Set(still.map(x=>x.fo as Id))],val:r3(sum(still,x=>x.v))});
    }else f.lb.px=null;
  }

  // Lobby public al sectorului
  if((f.cd.flob||0)<=s.m&&!s.op&&s.q.length<1&&rnd(s)<.16){
    const pr=pressure(s)[0];
    if(pr&&pr.p>=52){
      const fl=f.L.filter(x=>x.k===pr.k);
      const jobs=sum(fl,x=>firmJobs(s,x));
      let rk='ext',d:number|string=0;
      if(f.lb.acCh?.k===pr.k&&s.m-f.lb.acCh.m<=8&&f.lb.acCh.to!==2){rk='ac';d=f.lb.acCh.to}
      else if(f.lb.txCh&&s.m-f.lb.txCh.m<=8&&f.lb.txCh.d>0){rk='tx';d=f.lb.txCh.cls}
      if(pushQ(s,{k:'flob',sec:pr.k,rk,rule:pr.t,jobs,d})){
        f.cd.flob=s.m+18;
      }
    }
  }

  // Evidența nașterilor și închiderilor pe ultimele 12 luni
  f.eh=(f.eh||[]).filter(e=>e[0]>s.m-12);
  f.ev=f.eh.length;
};

// ---------- decizii ----------
export const EVS:Record<string,Ev>={
  flob:(s:GameState,q)=>{
    if(!keysOf().includes(q.sec))return null;
    const f=ensure(s),grp=SEC_GRP[q.sec]||lcS(secName(q.sec));
    const jobs=Math.max(100,Math.round(fin(q.jobs,1000)));
    const comp=Math.max(.001,r3(G.unit(s)*2));
    const softTxt=q.rk==='ac'?'Schimbi regimul cu o treaptă spre piață deschisă':q.rk==='tx'?`Scazi cu 1 pp cota pentru ${TXK[q.d]?.toLowerCase()||'firme'}`:`Compromis de ${M(comp)} din fond`;
    return{
      t:`Presiune publică: ${grp}`,
      b:`${grp[0].toUpperCase()+grp.slice(1)} contestă public regula: ${q.rule} Sectorul invocă aproximativ ${nf(jobs)} locuri de muncă.`,
      r:'eco',
      a:{pop:0,teh:2,dur:2},
      o:[
        ['Îmblânzești regula',softTxt,()=>{
          if(q.rk==='ac'&&f.ac[q.sec]!==2){
            const nx:number=f.ac[q.sec]===0?1:2;
            if(!inEU(s)||nx!==3){f.ac[q.sec]=nx;f.cd['ac_'+q.sec]=s.m+6;f.lb.acCh=null}
          }else if(q.rk==='tx'&&TXK[q.d]){
            const cur=fin(f.tx[q.d as FirmTxK],0);
            if(!(inEU(s)&&q.d==='str')){
              f.tx[q.d as FirmTxK]=r2(clamp(citRate(s)+cur-1,0,60)-citRate(s));
              f.lb.txCh=null;
            }
          }else{
            G.pay(s,comp,'cer','Compromis cu sectorul: '+lcS(secName(q.sec)));
          }
          G.mood(s,{ant:2.5,cla:-1.2});
          addLog(f,s.m,`Compromis cu ${grp}.`);
          return`Guvernul cedează un pas. ${grp[0].toUpperCase()+grp.slice(1)} își opresc campania publică.`;
        }],
        ['Publici discuțiile','Transparență: clasa mijlocie și tinerii apreciază, sectorul se supără',()=>{
          const c=meObj(s);
          c.corr=clamp(fin(c.corr,40)-.8,4,92);
          s.pc=clamp(s.pc+2);
          G.mood(s,{cla:3,tin:2,ant:-3});
          addLog(f,s.m,`Minute publicate: ${grp}.`);
          return'Stenogramele întâlnirilor devin publice. Dezbaterile se mută în presă.';
        }],
        ['Refuzi și menții regula','−2 capital politic, nemulțumire în sector',()=>{
          s.pc=clamp(s.pc-2);
          G.mood(s,{ant:-2.5,mun:1});
          addLog(f,s.m,`Cerere respinsă: ${grp}.`);
          return'Regula rămâne neschimbată. Asociațiile din sector anunță că vor continua criticile.';
        }]
      ]
    };
  },

  ffal:(s:GameState,q)=>{
    const f=ensure(s),fm=f.L.find(x=>x.id===q.fid);
    if(!fm)return null;
    const jb=Math.max(100,Math.round(fin(q.jobs,firmJobs(s,fm))));
    const loan=Math.max(.001,r3(fin(q.loan,Math.min(gdOf(s)*.003,fm.v*.45))));
    const tr=Math.max(.001,r3(fin(q.tr,Math.min(gdOf(s)*.0012,fm.v*.15))));
    return{
      t:`${fm.n} intră în insolvență`,
      b:`Compania din ${lcS(secName(fm.k))} are datorii mari (grad ${nf(fm.b*100,0)}%) și pune în pericol ${nf(jb)} locuri de muncă.`,
      r:'fin',
      a:{pop:0,teh:2,dur:1},
      o:[
        ['Împrumut de salvare',`${M(loan)} din fond`,()=>{
          G.pay(s,loan,'cer','Salvare firmă: '+fm.n);
          fm.b=.85;fm.neg=0;fm.p=Math.max(.001,r3(fm.v*.02));
          meObj(s).corr=clamp(fin(meObj(s).corr,40)+.5,4,92);
          G.mood(s,{mun:2,ant:-1});
          addLog(f,s.m,`Salvare financiară: ${fm.n}.`);
          return`${fm.n} primește bani de la buget și își continuă activitatea sub supraveghere.`;
        }],
        ['Reconversie pentru angajați',`${M(tr)} din fond, firma se închide`,()=>{
          G.pay(s,tr,'soc','Reconversie profesională: '+fm.n);
          f.L=f.L.filter(x=>x!==fm);f.eh.push([s.m,-1]);
          meObj(s).un=clamp(fin(meObj(s).un,6)+.03,.5,48);
          meObj(s).ix.edu=clamp(fin(meObj(s).ix.edu,50)+.3,6,95);
          G.mood(s,{mun:.5,cla:1.5});
          addLog(f,s.m,`Faliment cu reconversie: ${fm.n}.`);
          return`Firma se închide, iar statul deschide cursuri și sprijină relocarea celor ${nf(jb)} angajați.`;
        }],
        ['O lași să cadă','Fără cost direct din fond',()=>{
          f.L=f.L.filter(x=>x!==fm);f.eh.push([s.m,-1]);
          meObj(s).un=clamp(fin(meObj(s).un,6)+.06,.5,48);
          G.mood(s,{mun:-3,ant:1.5});
          addLog(f,s.m,`Faliment lăsat pieței: ${fm.n}.`);
          return`${fm.n} își închide porțile. Activele vor fi vândute la licitație.`;
        }]
      ]
    };
  },

  fuz:(s:GameState,q)=>{
    const f=ensure(s),a=f.L.find(x=>x.id===q.a),b=f.L.find(x=>x.id===q.b);
    if(!a||!b)return null;
    const sv=sum(f.L.filter(x=>x.k===q.sec),x=>x.v)||1;
    const pct=(a.v+b.v)/sv*100;
    return{
      t:`Propunere de fuziune: ${a.n} și ${b.n}`,
      b:`Împreună ar controla ${pc(pct,0)} din sectorul privat (${lcS(secName(q.sec))}).`,
      r:'eco',
      a:{pop:2,teh:1,dur:2},
      o:[
        ['Aprobi fuziunea','Concentrare mai mare, posibil impact în prețuri',()=>{
          const[big,sm]=a.v>=b.v?[a,b]:[b,a];
          big.v=r3(big.v+sm.v);big.p=r3(big.p+sm.p);big.sz=szOf(big.v,gdOf(s));
          f.L=f.L.filter(x=>x!==sm);f.eh.push([s.m,-1]);
          meObj(s).inf=clamp(fin(meObj(s).inf,3)+.05,-1.5,180);
          G.mood(s,{ant:2.5,cla:-2});
          addLog(f,s.m,`Fuziune aprobată: ${big.n}.`);
          return`Consiliul aprobă fuziunea. ${big.n} devine liderul incontestabil al sectorului.`;
        }],
        ['Aprobi cu condiții','Vând o parte din active către un concurent mai mic',()=>{
          const[big,sm]=a.v>=b.v?[a,b]:[b,a];
          const divV=Math.max(.001,r3(sm.v*.25));
          big.v=r3(big.v+sm.v*.75);big.p=r3(big.p+sm.p*.8);big.sz=szOf(big.v,gdOf(s));
          if(f.L.length<MAXF){
            const used=new Set(f.L.map(x=>x.n)),id=++f.id;
            f.L.push({id,n:uniqueName(s,q.sec,id,used),k:q.sec,v:divV,p:r3(divV/9*secMg(q.sec)/.25),gr:r2(fin(meObj(s).gr,1.5)+1),b:.25,m0:s.m,fo:null,sz:szOf(divV,gdOf(s)),neg:0});
            f.eh.push([s.m,1]);
          }
          f.L=f.L.filter(x=>x!==sm);f.eh.push([s.m,-1]);
          meObj(s).corr=clamp(fin(meObj(s).corr,40)-.2,4,92);
          G.mood(s,{ant:1,cla:1});
          addLog(f,s.m,`Fuziune cu condiții: ${big.n}.`);
          return'Fuziunea trece doar după cedarea unei părți din active către un nou operator.';
        }],
        ['Blochezi fuziunea','Păstrezi concurența, nemulțumești companiile',()=>{
          G.mood(s,{cla:2.5,mun:1,ant:-2.5});
          addLog(f,s.m,`Fuziune blocată: ${a.n} și ${b.n}.`);
          return'Fuziunea este respinsă pentru a preveni o poziție dominantă pe piață.';
        }]
      ]
    };
  },

  fexp:(s:GameState,q)=>{
    const f=ensure(s);
    const fl=f.L.filter(x=>(q.fids||[]).includes(x.id)&&x.fo);
    if(!fl.length){f.lb.px=null;return null}
    const owners=[...new Set(fl.map(x=>x.fo as Id))];
    const val=Math.max(.001,r3(sum(fl,x=>x.v)));
    const names=owners.slice(0,3).map(N).join(', ');
    return{
      t:`Răscumpărare în ${lcS(secName(q.sec))}`,
      b:`Schimbarea accesului obligă ${fl.length===1?'o firmă străină':fl.length+' firme străine'} (${M(val)}, capital din ${names}) să treacă la proprietari locali.`,
      r:'eco',
      a:{pop:0,teh:0,dur:2},
      o:[
        ['Despăgubire la valoarea pieței',M(val*.35)+' din fond',()=>{
          G.pay(s,val*.35,'adm','Răscumpărare firme: '+lcS(secName(q.sec)));
          fl.forEach(x=>x.fo=null);f.lb.px=null;
          owners.forEach(i=>relAdd(s,i,-1,'Răscumpărare la prețul pieței'));
          G.mood(s,{nat:1.5,ant:-1});
          addLog(f,s.m,`Răscumpărare integrală: ${lcS(secName(q.sec))}.`);
          return'Transferul se face cu plată completă. Tensiunile diplomatice rămân minime.';
        }],
        ['Preț redus negociat',M(val*.16)+' din fond, relații mai reci',()=>{
          G.pay(s,val*.16,'adm','Răscumpărare parțială: '+lcS(secName(q.sec)));
          fl.forEach(x=>x.fo=null);f.lb.px=null;
          owners.forEach(i=>relAdd(s,i,-6,'Răscumpărare sub prețul pieței'));
          G.mood(s,{nat:2.2,ant:-3});
          addLog(f,s.m,`Răscumpărare la preț redus: ${lcS(secName(q.sec))}.`);
          return'Firmele trec în mâini locale, dar capitalele străine protestează față de evaluare.';
        }],
        ['Preluare fără despăgubire','Fără plată acum, pierderi diplomatice mari',()=>{
          fl.forEach(x=>x.fo=null);f.lb.px=null;
          owners.forEach(i=>relAdd(s,i,-12,'Preluare fără despăgubire'));
          if(inEU(s))(s.bl?.UE||[]).filter(i=>liveExt(s,i)).forEach(i=>relAdd(s,i,-4,'Încălcare reguli investiții'));
          meObj(s).imp=fin(meObj(s).imp,0)-.3;
          G.mood(s,{nat:3,ant:-6,cla:-2});
          addLog(f,s.m,`Preluare forțată: ${lcS(secName(q.sec))}.`);
          return'Statul anulează participațiile străine. Investitorii anunță litigii internaționale.';
        }]
      ]
    };
  },

  fmare:(s:GameState,q)=>{
    const f=ensure(s),fm=f.L.find(x=>x.id===q.fid);
    if(!fm||fm.fo||!liveExt(s,q.by))return null;
    const offer=Math.max(.001,r3(fin(q.offer,fm.v*1.12)));
    return{
      t:`Ofertă străină pentru ${fm.n}`,
      b:`Un grup din ${N(q.by)} oferă ${M(offer)} pentru această companie din ${lcS(secName(fm.k))}.`,
      r:'eco',
      a:{pop:2,teh:0,dur:1},
      o:[
        ['Permiți tranzacția',`Relația cu ${N(q.by)} crește, capital nou`,()=>{
          fm.fo=q.by;fm.v=r3(fm.v*1.1);fm.sz=szOf(fm.v,gdOf(s));
          relAdd(s,q.by,4,'Achiziție aprobată: '+fm.n);
          G.mood(s,{ant:2,nat:-2});
          addLog(f,s.m,`Achiziție străină: ${fm.n} (${N(q.by)}).`);
          return`Tranzacția este aprobată. ${fm.n} primește finanțare și acces la piețe noi.`;
        }],
        ['Ceri garanții pentru locuri de muncă','Poate accepta sau pleca',()=>{
          const sk=fin(G.min(s,'eco')?.sk,50);
          if(rnd(s)<clamp(.52+(sk-50)*.007,.25,.85)){
            fm.fo=q.by;fm.v=r3(fm.v*1.06);fm.sz=szOf(fm.v,gdOf(s));
            relAdd(s,q.by,2,'Tranzacție cu garanții: '+fm.n);
            G.mood(s,{cla:1.5,mun:1.5,ant:.5});
            addLog(f,s.m,`Achiziție cu garanții: ${fm.n}.`);
            return`Investitorul din ${N(q.by)} acceptă condițiile și semnează contractul.`;
          }
          relAdd(s,q.by,-2,'Ofertă retrasă: '+fm.n);
          return`Grupul din ${N(q.by)} consideră condițiile prea stricte și se retrage.`;
        }],
        ['Blochezi vânzarea','Compania rămâne cu capital local',()=>{
          relAdd(s,q.by,-4,'Achiziție blocată: '+fm.n);
          G.mood(s,{nat:3,ant:-2});
          addLog(f,s.m,`Achiziție blocată: ${fm.n}.`);
          return`${fm.n} rămâne sub control local. Relația cu ${N(q.by)} se răcește ușor.`;
        }]
      ]
    };
  }
};
