// MODUL umbra.js
import type {GameState,Id,Mine,Nums,Ev,UmbraKind,UmbraLawK,UmbraExpK,UmbraPerson,UmbraExp,UmbraState} from './types';
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf,person} from './base';
import * as G from './engine';
import * as A from './ai';

const OPP='Asta decide guvernul.';
// genitivul: „lui Radu Tănase”, dar „Elenei Manea”
export const gen=(p:{n:string;f?:number})=>{const[a,...r]=String(p.n).split(' ');return p.f&&a.endsWith('a')&&/^[A-ZȘȚĂÂÎ]/.test(a)?[a.replace(/ca$/,'căi').replace(/ga$/,'găi').replace(/ia$/,'iei').replace(/a$/,'ei'),...r].join(' '):'lui '+p.n};
const MAX_L=16,MAX_X=14,MAX_LG=10,MAX_AGE=120;
const TALK_CD=3,LAW_CD=8,PROM_LEN=8;

const nrL=(n:number)=>n===1?'o lună':n+(n%100>19||n%100===0&&n>0?' de':'')+' luni';
export const LAWS:Record<string,{n:string;l:string[];d:string}>={
  dec:{n:'Declarații de avere',l:['Neobligatorii','Publice, verificări rare','Publice și verificate automat'],d:'Averile demnitarilor sunt comparate cu veniturile declarate. Scade corupția, dar scade loialitatea miniștrilor și scoate mai repede vechi dosare.'},
  lob:{n:'Registru de lobby',l:['Fără registru','Registru voluntar','Registru obligatoriu, public'],d:'Întâlnirile cu grupurile de interese sunt consemnate. Mai puține oferte ascunse, dar mai multă presiune publică pe relații vechi.'},
  avz:{n:'Protecția avertizorilor',l:['Fără protecție','Protecție parțială','Protecție legală completă'],d:'Angajații care semnalează nereguli sunt apărați. Crește riscul de scurgere a secretelor, dar îmbunătățește libertățile și integritatea.'},
  prc:{n:'Procurori independenți',l:['Sub control politic','Autonomie limitată','Independență garantată'],d:'Anchetele pornesc fără acord politic. Reduce corupția și întărește statul de drept, însă mărește riscul ca vechile înțelegeri să ajungă în dosar.'}
};
const LAW_KS:UmbraLawK[]=['dec','lob','avz','prc'];
const W_WORDS=['Modestă','Stabilă','Mare','Foarte mare','Dominantă'];
const KIND_N:Record<string,string>={min:'Ministru',biz:'Afaceri',adv:'Consilier',off:'Politician'};
const DEF_SEC:Record<string,string>={agr:'agricultură',hra:'industria alimentară',min:'mineritul și energia',raf:'chimie și rafinare',cur:'energie',met:'metalurgie',mas:'utilaje',elc:'electronică',bun:'bunuri de consum',con:'construcții',tra:'transport și comerț',srv:'servicii și finanțe'};
const EXP_T:Record<string,string>={mita:'Înțelegere financiară ascunsă',rude:'Numire a unei rude într-o funcție publică',olig:'Acord tacit cu un patron de presă',pact:'Acord diplomatic secret',spion:'Contact neclar cu o structură externă'};

const fin=(x:any,f=0):number=>Number.isFinite(x)?x:f;
const nz0=(x:number)=>x===0?0:x;
const r1=(x:number)=>nz0(Math.round(fin(x)*10)/10);
const r2=(x:number)=>nz0(Math.round(fin(x)*100)/100);
const r3=(x:number)=>nz0(Math.round(fin(x)*1000)/1000);
const lc=(x:string)=>x?x[0].toLowerCase()+x.slice(1):'';
const deadMe=(s:GameState)=>!s||!s.me||!s.C?.[s.me]||Boolean(s.C[s.me].dead);
const liveC=(s:GameState,id:Id)=>Boolean(id&&id!==s?.me&&D[id]&&s?.C?.[id]&&!s.C[id].dead);
const meObj=(s:GameState):Mine=>(G.me(s)||s?.C?.[s?.me]||{gdp:.05,pop:.1,st:50,corr:45,corr0:45,lib:55,lib0:55,sp:{},sp0:{}}) as Mine;
const gdOf=(s:GameState)=>Math.max(.01,fin(G.gd(s),fin(meObj(s).gdp,.05)));
const secName=(k:string)=>lc((G.SC?.SK as Record<string,{n:string}>)?.[k]?.n||DEF_SEC[k]||'sector economic');
const roleLabel=(r:string)=>G.ROL?.[r]||r||'ministru';
const relAdd=(s:GameState,id:Id,d:number,reason:string)=>{if(!liveC(s,id)||Math.abs(d)<.01)return;const o=why(reason);addRel(s,s.me,id,d);why(o)};
const addLog=(u:UmbraState,m:number,t:string)=>{u.lg.unshift({m:Math.round(fin(m)),t:String(t||'').slice(0,140)});if(u.lg.length>MAX_LG)u.lg.length=MAX_LG};
const amtUnit=(s:GameState,mul:number)=>Math.max(.00005,Number((G.unit(s)*mul).toFixed(5)));
const lawCost=(cur:number,nv:number)=>{const d=Math.abs(nv-cur);return d>=2?6:nv>cur&&nv===2?5:4};
const riskWord=(r:number)=>r<10?'Foarte mic':r<25?'Mic':r<45?'Moderat':r<70?'Ridicat':'Critic';

const law0Of=(s:GameState):Record<UmbraLawK,number>=>{
  const id=s?.me||IDS[0],dev=devOf(id),gov=s?.gov||D[id]?.gov||'dem';
  if(gov==='dem'&&dev>65)return{dec:dev>72?2:1,lob:dev>78?1:0,avz:dev>72?1:0,prc:dev>70?2:1};
  if(gov==='dem')return{dec:1,lob:0,avz:0,prc:1};
  if(gov==='hyb')return{dec:dev>45?1:0,lob:0,avz:0,prc:0};
  return{dec:0,lob:0,avz:0,prc:0};
};

const normFx=(s:GameState,raw:unknown):Nums=>{
  const o:Nums={};
  if(!raw||typeof raw!=='object')return o;
  for(const[cid,v]of Object.entries(raw)){
    if(!liveC(s,cid))continue;
    const x=r1(clamp(fin(v),0,100));
    if(x>0)o[cid]=x;
  }
  const ent=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,3);
  return Object.fromEntries(ent);
};

const normP=(s:GameState,p:any,id:number):UmbraPerson|null=>{
  if(!p||typeof p!=='object'||typeof p.n!=='string'||!p.n)return null;
  const kind:UmbraKind=['min','biz','adv','off'].includes(p.kind)?p.kind:'off';
  return{
    id:Math.max(1,Math.round(fin(p.id,id||1))),
    n:p.n.slice(0,48),
    f:p.f?1:0,
    r:typeof p.r==='string'&&p.r?p.r.slice(0,64):KIND_N[kind],
    rk:typeof p.rk==='string'?p.rk:null,
    kind,
    am:r1(clamp(fin(p.am,50),0,100)),
    lo:r1(clamp(fin(p.lo,50),0,100)),
    it:r1(clamp(fin(p.it,50),0,100)),
    w:r2(clamp(fin(p.w,1),0,4)),
    fx:normFx(s,p.fx),
    inf:r1(clamp(fin(p.inf,30),0,100)),
    st:p.st==='out'?'out':'act',
    kn:p.kn?1:0,
    m0:Math.round(fin(p.m0,0)),
    sec:typeof p.sec==='string'?p.sec:null,
    fn:typeof p.fn==='string'?p.fn.slice(0,48):null,
    med:p.med?1:0,
    pr:p.pr&&typeof p.pr==='object'&&p.pr.k?{k:String(p.pr.k),t:String(p.pr.t||'').slice(0,80),dl:Math.round(fin(p.pr.dl,0)),b:r2(fin(p.pr.b,0))}:null,
    br:p.br?1:0,
    lm:p.lm!=null&&Number.isFinite(p.lm)?Math.round(p.lm):null
  };
};

const normX=(x:any,id:number):UmbraExp=>({
  id:Math.max(1,Math.round(fin(x.id,id||1))),
  k:['mita','rude','olig','pact','spion'].includes(x.k)?x.k:'mita',
  x:r2(clamp(fin(x.x,20),1,100)),
  t:String(x.t||EXP_T[x.k]||'Înțelegere ascunsă').slice(0,140),
  c:x.c&&D[x.c]?x.c:null,
  m0:Math.round(fin(x.m0,0)),
  who:x.who!=null&&Number.isFinite(x.who)?Math.round(x.who):null,
  n:clamp(Math.round(fin(x.n,2)),1,20),
  pl:x.pl===0?0:1,
  lk:x.lk?1:0,
  lm:x.lm!=null&&Number.isFinite(x.lm)?Math.round(x.lm):null,
  ext:x.ext!=null?x.ext:null
});

const mkMinTraits=(name:string)=>({
  am:r1(clamp(28+hash(name+'|am')*56,12,94)),
  it:r1(clamp(18+hash(name+'|it')*70,8,96)),
  w:r2(clamp(hash(name+'|w')*2.3,0,3.2)),
  inf:r1(clamp(28+hash(name+'|inf')*32,14,76))
});

const mkOffBase=(s:GameState,u:UmbraState,kind:UmbraKind,r:string,extra:{sec?:string|null;fn?:string|null}={}):UmbraPerson=>{
  const p=person(s,s.me),n=p.n,h=(k:string)=>hash(`${s.me}|${s.seed||1}|${n}|${k}`);
  const am=r1(clamp((kind==='biz'?46:kind==='adv'?34:42)+h('am')*42,15,92));
  const it=r1(clamp((kind==='biz'?26:kind==='adv'?40:32)+h('it')*54,10,94));
  const w=r2(clamp((kind==='biz'?1.9:kind==='adv'?.6:1.0)+h('w')*(kind==='biz'?1.4:1.1),0,4));
  const lo=r1(clamp(44+h('lo')*32,18,86));
  const inf=r1(clamp((kind==='biz'?42:kind==='adv'?38:34)+h('inf')*28,16,74));
  return{
    id:++u.id,n,f:p.f?1:0,r,rk:null,kind,am,lo,it,w,fx:{},inf,
    st:'act',kn:0,m0:Math.round(fin(s.m)),sec:extra.sec||null,fn:extra.fn||null,
    med:kind==='biz'&&w>=2.8?1:0,pr:null,br:0,lm:null
  };
};

const syncCab=(s:GameState,u:UmbraState)=>{
  const cab=Array.isArray(s.cab)?s.cab:[];
  const seen=new Set();
  for(const cm of cab){
    if(!cm||cm.real||typeof cm.n!=='string'||!cm.n)continue;
    seen.add(cm.n);
    const ex=u.L.find(x=>x.kind==='min'&&x.n===cm.n);
    if(ex){
      ex.st='act';
      ex.rk=cm.r||ex.rk;
      ex.r='Ministru: '+lc(roleLabel(cm.r));
      ex.f=cm.f?1:0;
      if(Number.isFinite(cm.lo))ex.lo=r1(clamp(ex.lo*.7+cm.lo*.3,0,100));
    }else{
      if(u.L.length>=MAX_L)pruneL(u);
      if(u.L.length<MAX_L){
        const tr=mkMinTraits(cm.n);
        u.L.push({
          id:++u.id,n:cm.n.slice(0,48),f:cm.f?1:0,r:'Ministru: '+lc(roleLabel(cm.r)),rk:cm.r||null,
          kind:'min',am:tr.am,lo:r1(clamp(fin(cm.lo,55),5,98)),it:tr.it,w:tr.w,fx:{},
          inf:r1(clamp(tr.inf+(fin(cm.sk,50)-50)*.2,12,88)),st:'act',kn:0,m0:Math.round(fin(s.m)),
          sec:null,fn:null,med:0,pr:null,br:0,lm:null
        });
      }
    }
  }
  for(const x of u.L)if(x.kind==='min'&&x.st==='act'&&!seen.has(x.n))x.st='out';
};

const pruneL=(u:UmbraState)=>{
  const refs=new Set(u.X.filter(e=>!e.lk&&e.who!=null).map(e=>e.who));
  if(u.inv?.who!=null)refs.add(u.inv.who);
  const idx=u.L.findIndex(p=>p.st==='out'&&!refs.has(p.id));
  if(idx>=0){u.L.splice(idx,1);return true}
  const idx2=u.L.findIndex(p=>p.st==='out');
  if(idx2>=0){u.L.splice(idx2,1);return true}
  return false;
};

const pruneX=(u:UmbraState)=>{
  while(u.X.length>=MAX_X){
    const lk=u.X.findIndex(e=>e.lk);
    if(lk>=0){u.X.splice(lk,1);continue}
    let lo=0;
    for(let i=1;i<u.X.length;i++)if(u.X[i].x<u.X[lo].x)lo=i;
    u.X.splice(lo,1);
  }
};

const ro=(s:GameState):UmbraState=>{
  const u=s?.u13;
  if(u&&typeof u==='object'&&Array.isArray(u.L)&&u.law&&u.law0)return u;
  const l0=law0Of(s);
  return{v:1,L:[],id:0,X:[],xid:0,inv:null,law:{...l0},law0:{...l0},cd:{},lg:[],hw:0,b0:0};
};

export const ensure=(s:GameState):UmbraState=>{
  const l0=law0Of(s);
  let fresh=false;
  if(!s.u13||typeof s.u13!=='object'||!Array.isArray(s.u13.L)){
    s.u13={v:1,L:[],id:0,X:[],xid:0,inv:null,law:{...l0},law0:{...l0},cd:{},lg:[],hw:0,b0:0};
    fresh=true;
  }
  const u=s.u13;
  u.v=1;
  if(!u.law0||typeof u.law0!=='object')u.law0={...l0};
  if(!u.law||typeof u.law!=='object')u.law={...u.law0};
  for(const k of LAW_KS){
    u.law0[k]=clamp(Math.round(fin(u.law0[k],l0[k])),0,2);
    u.law[k]=clamp(Math.round(fin(u.law[k],u.law0[k])),0,2);
  }
  if(!Array.isArray(u.L))u.L=[];
  let mx=Math.max(0,Math.round(fin(u.id,0)));
  const cleanL:UmbraPerson[]=[];
  for(const raw of u.L){
    const it=normP(s,raw,mx+1);
    if(!it)continue;
    if(it.id>mx)mx=it.id;
    cleanL.push(it);
    if(cleanL.length>=MAX_L)break;
  }
  u.L=cleanL;u.id=mx;
  if(!Array.isArray(u.X))u.X=[];
  let mxX=Math.max(0,Math.round(fin(u.xid,0)));
  u.X=u.X.filter(x=>x&&typeof x==='object').map(x=>{const nx=normX(x,mxX+1);if(nx.id>mxX)mxX=nx.id;return nx}).slice(0,MAX_X);
  u.xid=mxX;
  if(!u.inv||typeof u.inv!=='object'||!Number.isFinite(u.inv.p))u.inv=null;
  if(!u.cd||typeof u.cd!=='object')u.cd={};
  if(!Array.isArray(u.lg))u.lg=[];
  if(u.lg.length>MAX_LG)u.lg.length=MAX_LG;
  u.hw=r3(Math.max(0,fin(u.hw,0)));
  u.b0=r3(fin(u.b0,0));

  const nonMin=u.L.filter(p=>p.kind!=='min').length;
  if(fresh||nonMin===0){
    const fiL=(()=>{try{const l=G.FI?.list?.(s);return Array.isArray(l)?l.filter(f=>f&&!f.fo&&f.n).sort((a,b)=>fin(b.v)-fin(a.v)):[]}catch{return[]}})();
    const secs=['con','tra','srv','cur','agr','mas'];
    for(let i=0;i<2&&u.L.length<MAX_L;i++){
      const fm=fiL[i]||null,sec=fm?.k||secs[(i+Math.floor(hash(s.me+'b'+i)*secs.length))%secs.length];
      const lbl=fm?`Patron: ${fm.n}`:`Om de afaceri: ${secName(sec)}`;
      u.L.push(mkOffBase(s,u,'biz',lbl,{sec,fn:fm?.n||null}));
    }
    if(u.L.length<MAX_L)u.L.push(mkOffBase(s,u,'adv','Consilier politic'));
    const offRoles=['Lider regional','Veteran de partid','Fost ministru'];
    for(let i=0;i<2&&u.L.length<MAX_L;i++)u.L.push(mkOffBase(s,u,'off',offRoles[i]));
  }
  syncCab(s,u);
  return u;
};

const syncLoBack=(s:GameState,p:UmbraPerson,dLo:number)=>{
  p.lo=r1(clamp(p.lo+dLo,0,100));
  if(p.kind==='min'&&Array.isArray(s.cab)){
    const cm=s.cab.find(x=>x&&!x.real&&x.n===p.n);
    if(cm)cm.lo=r1(clamp(fin(cm.lo,50)+dLo,0,100));
  }
};

const findCabNonReal=(s:GameState,p:UmbraPerson)=>{
  if(!p||p.kind!=='min'||!Array.isArray(s.cab))return null;
  const cm=s.cab.find(x=>x&&!x.real&&x.n===p.n);
  return cm||null;
};

const dismissMin=(s:GameState,p:UmbraPerson)=>{
  p.st='out';
  const cm=findCabNonReal(s,p);
  if(!cm)return false;
  const idx=s.cab.indexOf(cm);
  if(idx<0)return false;
  const nw=G.mk(s,cm.r);
  nw.pt=cm.pt||null;
  s.cab[idx]=nw;
  return nw.n;
};

// ---------- contract public UB ----------
const pubP=(p:UmbraPerson)=>({
  id:p.id,n:p.n,r:p.r,kind:p.kind,
  am:r1(p.am),lo:r1(p.lo),it:r1(p.it),w:r2(p.w),
  fx:{...p.fx},inf:r1(p.inf),st:p.st
});

export const list=(s:GameState)=>ro(s).L.map(pubP);
export const get=(s:GameState,id:number|string)=>{const p=ro(s).L.find(x=>x.id==id);return p?pubP(p):null};

export const tie=(s:GameState,id:number|string,cid:Id,x:number)=>{
  if(!s||!liveC(s,cid)||!Number.isFinite(x))return 0;
  const u=ensure(s),p=u.L.find(q=>q.id==id);
  if(!p)return 0;
  const cur=fin(p.fx[cid],0),nv=r1(clamp(cur+x,0,100));
  if(nv<=0)delete p.fx[cid];
  else p.fx[cid]=nv;
  p.fx=normFx(s,p.fx);
  return fin(p.fx[cid],0);
};

export const leakRisk=(s:GameState)=>{
  if(deadMe(s))return 0;
  const u=ro(s),c=meObj(s);
  const act=u.X.filter(e=>!e.lk&&s.m-e.m0<MAX_AGE);
  if(!act.length)return 0;
  const sev=sum(act,e=>clamp(e.x,1,100)*(0.55+Math.min(1.1,e.n*0.14))*(1+Math.min(.6,(s.m-e.m0)/80)));
  const lawSum=sum(LAW_KS,k=>fin(u.law[k],0));
  const libF=.5+clamp(fin(c.lib,55),0,100)/100*.9;
  const jusF=.8+clamp(fin(G.min(s,'jus')?.sk,50),0,100)/100*.35;
  const lawF=.72+lawSum*.075;
  const opF=s.op?1.2:1;
  const blkF=u.inv?.blk?2:1;
  return Math.round(clamp(sev*.22*libF*jusF*lawF*opF*blkF,1,99));
};

export const addExp=(s:GameState,kind:string,x:number,meta:Partial<UmbraExp>={})=>{
  if(!s||deadMe(s))return 0;
  const u=ensure(s);
  pruneX(u);
  const k=(['mita','rude','olig','pact','spion'].includes(kind)?kind:'mita') as UmbraExpK;
  const e:UmbraExp={
    id:++u.xid,
    k,
    x:r2(clamp(fin(x,20),1,100)),
    t:String(meta?.t||EXP_T[k]).slice(0,140),
    c:meta?.c&&D[meta.c]?meta.c:null,
    m0:Math.round(fin(meta?.m0,s.m)),
    who:meta?.who!=null&&Number.isFinite(meta.who)?Math.round(meta.who):null,
    n:clamp(Math.round(fin(meta?.n,2)),1,20),
    pl:meta?.pl===0?0:1,
    lk:0,
    lm:null,
    ext:meta?.ext!=null?meta.ext:null
  };
  u.X.push(e);
  return e.id;
};

// ---------- ce vrea fiecare persoană (PURE) ----------
export const want=(s:GameState,p:UmbraPerson|null|undefined)=>{
  if(!p)return{t:'Nimic urgent',k:'none',offer:''};
  const c=meObj(s),sec=p.sec?secName(p.sec):'sectorul lui';
  if(p.kind==='biz'){
    if(p.med&&p.inf>=65)return{t:`Sprijin pentru menținerea poziției în ${sec}`,k:'lege',offer:'Expunere favorabilă în presa controlată'};
    if(p.it<42)return{t:`Contract public și reguli mai blânde pentru ${sec}`,k:'contract',offer:'Sprijin financiar sau politic rapid'};
    return{t:`Predictibilitate fiscală pentru ${sec}`,k:'contract',offer:'Stabilitate în mediul de afaceri'};
  }
  if(p.kind==='adv'){
    if(p.am>=62)return{t:'Un rol mai vizibil și acces la decizii',k:'post',offer:'Sprijin în negocierile interne'};
    return{t:'Linie clară de comunicare cu echipa',k:'lege',offer:'Capital politic în ședințele grele'};
  }
  if(p.kind==='min'){
    if(p.am>=66)return{t:'Mai multă autonomie și influență în guvern',k:'post',offer:'Loialitate în momentele tensionate'};
    if(p.it<42)return{t:'Buget mai mare pentru proiectele ministerului',k:'bani',offer:'Sprijin ferm în echipă'};
    return{t:'Mână liberă în ministerul pe care îl conduce',k:'bani',offer:'Continuitate administrativă'};
  }
  if(p.r.includes('regional'))return{t:`Bani pentru infrastructura locală (acum ${pc(fin(c.sp?.inf,2),1)} din PIB)`,k:'bani',offer:'Rețea stabilă de sprijin în teritoriu'};
  if(p.am>=60)return{t:'Revenire într-o funcție de conducere',k:'post',offer:'Sprijinul veteranilor'};
  return{t:'Un cuvânt mai greu în deciziile interne',k:'post',offer:'Liniște în structurile din jur'};
};

// ---------- interacțiuni cu persoanele ----------
export const talkWhy=(s:GameState,id:number|string,how:string)=>{
  if(s?.op)return OPP;
  if(deadMe(s))return'Țara nu mai există ca stat.';
  if(!['asculta','promite','limita','verifica'].includes(how))return'Acțiune necunoscută.';
  const u=ro(s),p=u.L.find(x=>x.id==id);
  if(!p||p.st!=='act')return'Persoana nu mai e activă.';
  if(p.lm!=null&&s.m-p.lm<TALK_CD)return`Ai discutat deja. Poți reveni din ${dateOf(p.lm+TALK_CD)}.`;
  if(how==='asculta'&&G.free(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  if(how==='promite'){
    if(p.pr)return`Există deja o promisiune până în ${dateOf(p.pr.dl)}.`;
    if(fin(s.pc)<2)return'Ai nevoie de 2 capital politic.';
  }
  if(how==='limita'&&fin(s.pc)<4)return'Ai nevoie de 4 capital politic.';
  if(how==='verifica'){
    if(p.kn)return'Profilul acestei persoane este deja cunoscut.';
    if(fin(s.pc)<3)return'Ai nevoie de 3 capital politic.';
  }
  return'';
};

export const meet=(s:GameState,id:number|string,how:string)=>{
  const w=talkWhy(s,id,how);
  if(w)return w;
  const u=ensure(s),p=u.L.find(x=>x.id==id)!,c=meObj(s);
  p.lm=s.m;
  switch(how){
    case'asculta':{
      s.ag=Math.min(4,fin(s.ag)+1);
      syncLoBack(s,p,6+Math.round(rnd(s)*4));
      addLog(u,s.m,`Discuție cu ${p.n}: loialitate crescută.`);
      return`${p.f?'Ai ascultat-o':'L-ai ascultat'} pe ${p.n}. Relația de lucru s-a întărit.`;
    }
    case'promite':{
      s.pc=clamp(fin(s.pc)-2,0,100);
      syncLoBack(s,p,12+Math.round(rnd(s)*5));
      const wt=want(s,p);
      const b=wt.k==='bani'?fin(c.sp?.inf,0):wt.k==='post'?p.inf:wt.k==='contract'?fin(c.sp?.cer,0):sum(LAW_KS,k=>u.law[k]);
      p.pr={k:wt.k,t:wt.t,dl:s.m+PROM_LEN,b:r2(b)};
      addLog(u,s.m,`Promisiune pentru ${p.n}, termen ${dateOf(p.pr.dl)}.`);
      return`Ai promis sprijin pentru ${p.n}. Termenul este ${dateOf(p.pr.dl)}; dacă nu e îndeplinită, devine adversar.`;
    }
    case'limita':{
      s.pc=clamp(fin(s.pc)-4,0,100);
      p.inf=r1(clamp(p.inf-12,5,100));
      syncLoBack(s,p,-10);
      if(p.med&&p.inf<68)p.med=0;
      addLog(u,s.m,`Influență limitată: ${p.n}.`);
      return`Ai restrâns accesul ${gen(p)}. Influența a scăzut la ${nf(p.inf,0)}, iar loialitatea a avut de suferit.`;
    }
    case'verifica':{
      s.pc=clamp(fin(s.pc)-3,0,100);
      p.kn=1;
      if(p.it<52)syncLoBack(s,p,-6);
      let extra='';
      if(p.it<38&&rnd(s)<.45){
        const hasFx=Object.keys(p.fx).length>0;
        addExp(s,hasFx?'spion':'mita',18,{t:`Verificarea de integritate a scos la iveală nereguli la ${p.n}`,who:p.id,n:2,pl:0});
        extra=' Au apărut indicii serioase de integritate slabă.';
      }else if(p.it>=68){
        extra=' Profilul arată integritate ridicată.';
      }
      addLog(u,s.m,`Verificare de integritate: ${p.n}.`);
      return`Verificarea pentru ${p.n} s-a încheiat. Trăsăturile sunt acum vizibile.${extra}`;
    }
    default:return'Acțiune necunoscută.';
  }
};

// ---------- legi și practici curate ----------
export const lawWhy=(s:GameState,k:string,lv:number)=>{
  if(s?.op)return OPP;
  if(deadMe(s))return'Țara nu mai există ca stat.';
  if(!LAWS[k])return'Regulă necunoscută.';
  if(![0,1,2].includes(lv))return'Nivel invalid.';
  const u=ro(s);
  if(u.law[k as UmbraLawK]===lv)return'Nivelul este deja în vigoare.';
  if(fin(u.cd['l_'+k],0)>s.m)return`Poți schimba din nou din ${dateOf(u.cd['l_'+k])}.`;
  const cost=lawCost(u.law[k as UmbraLawK],lv);
  if(fin(s.pc)<cost)return`Ai nevoie de ${cost} capital politic.`;
  return'';
};

export const lawEst=(s:GameState,k:string,lv:number)=>{
  if(!LAWS[k]||![0,1,2].includes(lv))return{corr:0,rev:0,lib:0,lo:0,leak:0,pc:0};
  const u=ro(s),d=lv-u.law[k as UmbraLawK];
  return{
    corr:r2(-d*(k==='prc'?1.0:k==='dec'?.8:k==='avz'?.65:.55)),
    rev:r3(d*(k==='dec'?.04:k==='prc'?.035:.02)),
    lib:r2(d*(k==='avz'?.55:k==='prc'?.45:k==='lob'?.2:.1)),
    lo:r1(-d*(k==='dec'||k==='prc'?3.5:2)),
    leak:Math.round(d*8),
    pc:lawCost(u.law[k as UmbraLawK],lv)
  };
};

export const setLaw=(s:GameState,k:string,lv:number)=>{
  const w=lawWhy(s,k,lv);
  if(w)return w;
  const u=ensure(s),old=u.law[k as UmbraLawK],d=lv-old,cost=lawCost(old,lv);
  s.pc=clamp(fin(s.pc)-cost,0,100);
  u.law[k as UmbraLawK]=lv;
  u.cd['l_'+k]=s.m+LAW_CD;
  for(const p of u.L)if(p.st==='act'&&p.kind==='min')syncLoBack(s,p,-d*(k==='dec'||k==='prc'?3.5:2));
  G.mood(s,d>0?{cla:1.4*d,tin:.9*d,bug:-.5*d}:{cla:-1.8*Math.abs(d),tin:-1.2*Math.abs(d)});
  const msg=`${LAWS[k].n}: ${LAWS[k].l[old].toLowerCase()} devine ${LAWS[k].l[lv].toLowerCase()}.`;
  addLog(u,s.m,msg);
  G.news(s,LAWS[k].n,`${LAWS[k].l[lv]}. Efectele apar treptat, în luni.`,{me:1});
  return msg;
};

// ---------- anchetă activă ----------
export const invWhy=(s:GameState,how:string)=>{
  if(s?.op)return OPP;
  if(deadMe(s))return'Țara nu mai există ca stat.';
  const u=ro(s);
  if(!u.inv)return'Nu există nicio anchetă activă.';
  if(!['coop','block','resign'].includes(how))return'Acțiune necunoscută.';
  if(how==='coop'&&u.inv.st==='coop')return'Colaborezi deja pe deplin cu ancheta.';
  if(how==='block'&&u.inv.blk)return'Ancheta este deja blocată politic.';
  if(how==='block'&&fin(s.pc)<5)return'Ai nevoie de 5 capital politic.';
  if(how==='resign'){
    const p=u.L.find(x=>x.id===u.inv!.who&&x.st==='act');
    if(!p)return'Ancheta nu vizează o persoană activă.';
  }
  return'';
};

export const invDo=(s:GameState,how:string)=>{
  const w=invWhy(s,how);
  if(w)return w;
  const u=ensure(s),inv=u.inv!,c=meObj(s);
  if(how==='coop'){
    inv.st='coop';inv.blk=0;
    inv.p=r1(clamp(inv.p+14,0,100));
    G.mood(s,{cla:1.2,tin:.8});
    addLog(u,s.m,'Cooperare cu ancheta activă.');
    return'Instituțiile primesc acces complet la documente. Ancheta înaintează mai repede.';
  }
  if(how==='block'){
    s.pc=clamp(fin(s.pc)-5,0,100);
    inv.blk=1;inv.st='blk';
    c.lib=clamp(fin(c.lib,55)-1.5,2,98);
    G.mood(s,{cla:-2.2,tin:-1.6});
    addLog(u,s.m,'Anchetă încetinită din decizie politică.');
    return'Ancheta este frânată. Libertățile scad, iar riscul ca detaliile să apară în presă se dublează.';
  }
  const p=u.L.find(x=>x.id===inv.who&&x.st==='act');
  const nm=p?p.n:'persoana vizată';
  if(p){
    p.kn=1;
    if(p.kind==='min')dismissMin(s,p);
    else{p.inf=r1(clamp(p.inf-24,5,100));p.lo=r1(clamp(p.lo-22,0,100));if(p.med&&p.inf<68)p.med=0}
  }
  if(inv.eid!=null){
    const e=u.X.find(x=>x.id===inv.eid);
    if(e){e.lk=1;e.lm=s.m}
  }
  u.inv=null;
  c.corr=clamp(fin(c.corr,45)-.4,4,92);
  G.mood(s,{all:-.8,cla:1.1});
  addLog(u,s.m,`Demisie în timpul anchetei: ${nm}.`);
  G.news(s,`Demisie: ${nm}`,'După plecare, ancheta se încheie pe latura politică.',{me:1});
  return`${nm} se retrage. Tensiunea politică scade treptat.`;
};

const startInv=(s:GameState,u:UmbraState,k:string,who:number|null,eid:number|null=null,coop=0)=>{
  if(u.inv)return false;
  const p=who!=null?u.L.find(x=>x.id===who):null;
  u.inv={k,t:0,p:coop?22:10,who:p?p.id:null,whoN:p?p.n:null,m0:s.m,blk:0,st:coop?'coop':'open',eid};
  return true;
};

// ---------- efecte către motor (PURE) ----------
export const eff=(s:GameState)=>{
  const zero={g:0,st:0,inf:0,exp:0,rev:0,corr:0,lib:0,m:{all:0,cla:0,tin:0,ant:0,nat:0}};
  if(deadMe(s)||!s.u13)return zero;
  const u=ro(s);
  let corr=0,rev=0,lib=0,st=0;
  for(const k of LAW_KS){
    const d=fin(u.law[k],0)-fin(u.law0[k],0);
    if(!d)continue;
    corr+=-d*(k==='prc'?1.0:k==='dec'?.8:k==='avz'?.65:.55);
    rev+=d*(k==='dec'?.04:k==='prc'?.035:.02);
    lib+=d*(k==='avz'?.55:k==='prc'?.45:k==='lob'?.2:.1);
  }
  const oli=u.L.filter(p=>p.st==='act'&&p.kind==='biz'&&p.med&&p.inf>=75).length;
  if(oli>0){corr+=oli*.4;lib-=oli*.45;rev-=oli*.05}
  const openLk=u.X.filter(e=>e.lk&&e.lm!=null&&s.m-e.lm<10).length;
  if(openLk>0){st-=Math.min(1.4,openLk*.45);rev-=Math.min(.15,openLk*.04)}
  if(u.inv){
    st-=u.inv.blk?1.1:.45;
    if(u.inv.blk){lib-=.85;corr+=.5}
  }
  if(u.hw>0)corr+=Math.min(.8,u.hw/Math.max(.01,gdOf(s))*800);
  corr=r2(clamp(corr,-4,4));
  st=r2(clamp(st,-2,2));
  rev=r3(clamp(rev,-.4,.4));
  lib=r2(clamp(lib,-2,2));
  return{g:0,st,inf:0,exp:0,rev,corr,lib,m:{all:0,cla:0,tin:0,ant:0,nat:0}};
};

export const aiEff=()=>({g:0,st:0});

// ---------- pasul lunar ----------
const resolveInv=(s:GameState,u:UmbraState)=>{
  const inv=u.inv!,c=meObj(s),p=inv.who!=null?u.L.find(x=>x.id===inv.who):null;
  const ex=inv.eid!=null?u.X.find(x=>x.id===inv.eid):null;
  const ev=(ex?ex.x/100*.45:.25)+(p?(100-p.it)/100*.28:.12)+u.law.prc*.08+(inv.st==='coop'?.08:-.08);
  const convict=rnd(s)<clamp(ev,.15,.85);
  u.inv=null;
  if(p)p.kn=1;
  if(ex){ex.lk=1;ex.lm=s.m}
  if(convict){
    c.corr=clamp(fin(c.corr,45)-.8,4,92);
    let rep='';
    if(p&&p.st==='act'){
      if(p.kind==='min'){const nw=dismissMin(s,p);if(nw)rep=` ${nw} preia portofoliul.`}
      else{p.inf=r1(clamp(p.inf-22,5,100));p.w=r2(clamp(p.w-.6,0,4));if(p.med&&p.inf<68)p.med=0;syncLoBack(s,p,-14)}
    }
    G.mood(s,{all:inv.blk?-2.4:-1.2,cla:.6});
    addLog(u,s.m,`Anchetă închisă cu măsuri: ${inv.whoN||'dosar intern'}.`);
    G.news(s,`Verdict în ancheta ${inv.whoN||'publică'}`,`Procurorii au confirmat faptele.${rep}`,{me:1,big:1});
  }else{
    if(p&&p.st==='act')syncLoBack(s,p,4);
    G.mood(s,{all:.5});
    addLog(u,s.m,`Anchetă clasată: ${inv.whoN||'dosar intern'}.`);
    G.news(s,`Anchetă clasată: ${inv.whoN||'dosar intern'}`,'Dovezile nu au fost suficiente pentru o decizie.',{me:1});
  }
};

const handleLeak=(s:GameState,u:UmbraState,e:UmbraExp)=>{
  e.lk=1;e.lm=s.m;
  const p=e.who!=null?u.L.find(x=>x.id===e.who):null;
  if(p)p.kn=1;
  try{G.IT?.reveal?.(s,{k:e.k,t:e.t,c:e.c,m0:e.m0,x:e.x,id:e.ext})}catch{}
  if(e.k==='pact'&&e.ext!=null){try{G.PA?.force?.(s,e.ext)}catch{}}
  if(s.op){
    G.mood(s,{all:-clamp(e.x*.04,1.2,3.8),cla:-1.5});
    if(Number.isFinite(s.op.pop))s.op.pop=clamp(s.op.pop-3,0,100);
    addLog(u,s.m,`Scurgere târzie în presă: ${e.t}`);
    G.news(s,'Un dosar vechi iese la lumină',`${e.t} (vechime: ${nrL(Math.max(1,s.m-e.m0))}).`,{me:1,big:1});
    return;
  }
  if(s.q.length<1&&!s.q.some(q=>q.k==='uscand')){
    s.q.push({k:'uscand',eid:e.id});
    addLog(u,s.m,`Scandal public: ${e.t}`);
    return;
  }
  G.mood(s,{all:-clamp(e.x*.035,1,3),cla:-1.4});
  addLog(u,s.m,`Dezvăluire în presă: ${e.t}`);
  G.news(s,'Dezvăluire în presă',`${e.t} (vechime: ${nrL(Math.max(1,s.m-e.m0))}).`,{me:1,big:1});
};

export const step=(s:GameState)=>{
  if(deadMe(s))return;
  const u=ensure(s),c=meObj(s),corr=clamp(fin(c.corr,45),0,100);
  syncCab(s,u);

  // Evoluția oamenilor și promisiunile expirate
  const press=(()=>{try{const l=G.IT?.pressure?.(s);return Array.isArray(l)?l:[]}catch{return[]}})();
  const rivalIds=IDS.filter(i=>liveC(s,i)&&(A.W?.(s,i)?.v?.includes(s.me)||s.C[i].gdp>gdOf(s)*2||near(s.me,i))).slice(0,24);

  for(const p of u.L){
    if(p.st!=='act')continue;
    const amD=p.inf>55?.18:p.inf<30?-.05:.05;
    p.am=r1(clamp(p.am+amD+(rnd(s)-.48)*.45,5,98));
    p.lo=r1(clamp(p.lo+((fin(c.st,50)-50)*.008)+(p.br?-.25:0)+(rnd(s)-.5)*.6,2,99));
    if(p.kind==='biz')p.inf=r1(clamp(p.inf+(corr>50?.22:.04)+(p.w>2.4?.12:0)+(rnd(s)-.48)*.4,10,98));
    else p.inf=r1(clamp(p.inf+(p.am>68?.1:0)+(rnd(s)-.5)*.35,8,92));
    const wD=(corr-35)/100*.018*(p.it<45?1.5:.6);
    if(Math.abs(wD)>.0005)p.w=r2(clamp(p.w+wD,0,4));
    if(p.kind==='biz'&&p.w>=3.2&&p.inf>=72)p.med=1;

    // Legături externe foarte lente, bazate pe interese și presiune
    if(rivalIds.length&&rnd(s)<.035){
      const src=press.length&&rnd(s)<.5?pick(s,press).c:pick(s,rivalIds);
      if(liveC(s,src)){
        const cur=fin(p.fx[src],0);
        if(cur>0||Object.keys(p.fx).length<3){
          p.fx[src]=r1(clamp(cur+(p.it<45?1.4:.7),0,100));
          p.fx=normFx(s,p.fx);
        }
      }
    }

    // Promisiuni
    if(p.pr){
      const ok=p.pr.k==='bani'?fin(c.sp?.inf,0)>=p.pr.b+.05:
               p.pr.k==='contract'?fin(c.sp?.cer,0)>=p.pr.b+.04:
               p.pr.k==='post'?p.kind==='min'||p.inf>=p.pr.b+6:
               sum(LAW_KS,k=>u.law[k])<=p.pr.b;
      if(ok&&s.m>=p.pr.dl-6){
        syncLoBack(s,p,6);
        addLog(u,s.m,`Promisiune îndeplinită: ${p.n}.`);
        p.pr=null;
      }else if(s.m>=p.pr.dl){
        p.pr=null;p.br=1;p.am=r1(clamp(p.am+12,0,100));
        syncLoBack(s,p,-26);
        addLog(u,s.m,`Promisiune încălcată: ${p.n}.`);
        if(!s.op)G.news(s,`Tensiuni cu ${p.n}`,'O promisiune cu termen de opt luni nu a fost respectată.',{me:1});
      }
    }

    // Cu timpul, trăsăturile se mai află
    if(!p.kn&&s.m-p.m0>=24&&rnd(s)<.018+(u.law.dec*.008))p.kn=1;
  }

  // Expirarea secretelor vechi (>120 luni) și scurgerile
  u.X=u.X.filter(e=>e.lk?s.m-(e.lm??e.m0)<36:s.m-e.m0<MAX_AGE);
  const rk=leakRisk(s);
  if(rk>0&&rnd(s)<rk*.0014){
    const cands=u.X.filter(e=>!e.lk&&s.m-e.m0<MAX_AGE);
    if(cands.length){
      const wt=cands.map(e=>Math.max(1,e.x)*(0.7+e.n*.12));
      let rv=rnd(s)*sum(wt),pickE=cands[0];
      for(let i=0;i<cands.length;i++)if((rv-=wt[i])<0){pickE=cands[i];break}
      handleLeak(s,u,pickE);
    }
  }

  // Progresul anchetei active
  if(u.inv){
    u.inv.t++;
    const jus=fin(G.min(s,'jus')?.sk,50);
    const rate=(u.inv.blk?4:u.inv.st==='coop'?18:11)+u.law.prc*3+(jus-50)*.08;
    u.inv.p=r1(clamp(u.inv.p+Math.max(2,rate),0,100));
    if(u.inv.p>=100||u.inv.t>=12)resolveInv(s,u);
  }

  // Evenimente (rar pentru un jucător curat și liniștit)
  if(s.op||s.q.length>=1||(u.cd.ev||0)>s.m)return;
  const lawTight=sum(LAW_KS,k=>u.law[k])/8;
  const shadyMul=clamp(.65+(corr-30)/90-lawTight*.35,.32,1.55);

  const actBiz=u.L.filter(p=>p.st==='act'&&p.kind==='biz');
  const actMin=u.L.filter(p=>p.st==='act'&&p.kind==='min'&&findCabNonReal(s,p));
  const actAll=u.L.filter(p=>p.st==='act');

  // Oligarh peste influență 75 cu presă
  const oli=actBiz.find(p=>p.inf>=75);
  if(oli&&(u.cd.uolig||0)<=s.m&&rnd(s)<.14){
    u.cd.uolig=s.m+30;u.cd.ev=s.m+14;
    s.q.push({k:'uolig',pid:oli.id});
    return;
  }

  if(rnd(s)>.045*shadyMul)return;
  const pool:[string,number][]=[];
  if(actBiz.length&&(u.cd.umita||0)<=s.m)pool.push(['umita',1.15]);
  if(actMin.length&&(u.cd.uruda||0)<=s.m)pool.push(['uruda',1.0]);
  if(actBiz.length&&(u.cd.ulobi||0)<=s.m)pool.push(['ulobi',1.0]);
  if(actAll.length>=2&&(u.cd.ulupta||0)<=s.m)pool.push(['ulupta',.9]);
  if(actMin.length&&!u.inv&&(u.cd.udnav||0)<=s.m)pool.push(['udnav',.55+lawTight*.4]);
  if(actAll.some(p=>p.w>=1.8)&&(u.cd.uavere||0)<=s.m)pool.push(['uavere',.6+u.law.dec*.35]);
  if(!pool.length)return;

  let r=rnd(s)*sum(pool,x=>x[1]),ch=pool[0][0];
  for(const[k,w]of pool)if((r-=w)<0){ch=k;break}
  u.cd[ch]=s.m+24;
  u.cd.ev=s.m+16;

  if(ch==='umita'){
    const p=pick(s,actBiz);
    s.q.push({k:'umita',pid:p.id,amt:amtUnit(s,2.5+rnd(s)*1.5)});
  }else if(ch==='uruda'){
    const p=pick(s,actMin);
    s.q.push({k:'uruda',pid:p.id});
  }else if(ch==='ulobi'){
    const p=pick(s,actBiz);
    s.q.push({k:'ulobi',pid:p.id,sec:p.sec||'con'});
  }else if(ch==='ulupta'){
    const a=pick(s,actAll),rest=actAll.filter(x=>x!==a);
    const b=pick(s,rest);
    s.q.push({k:'ulupta',a:a.id,b:b.id});
  }else if(ch==='udnav'){
    const p=pick(s,actMin);
    s.q.push({k:'udnav',pid:p.id});
  }else if(ch==='uavere'){
    const cands=actAll.filter(p=>p.w>=1.8);
    const p=pick(s,cands);
    s.q.push({k:'uavere',pid:p.id});
  }
};

// ---------- cărți de decizie ----------
export const EVS:Record<string,Ev>={
  umita:(s:GameState,q)=>{
    const u=ensure(s),p=u.L.find(x=>x.id===q.pid&&x.st==='act');
    if(!p)return null;
    const amt=Math.max(.00005,fin(q.amt,amtUnit(s,3))),c=meObj(s);
    const sn=p.sec?secName(p.sec):'sectorul lui';
    return{
      t:`Ofertă privată din partea ${gen(p)}`,
      b:`${p.n} oferă ${M(amt)} pentru bugetul de lucru în schimbul unui contract atribuit direct în ${sn}.`,
      r:'fin',
      a:{pop:0,teh:2,dur:2},
      o:[
        ['Accepți discret',`${M(amt)} în fond, loialitate mare, dar creează un secret cu risc de scurgere`,()=>{
          G.earn(s,amt,'adm','Sprijin privat: '+p.n);
          u.hw=r3(u.hw+amt*.25);
          syncLoBack(s,p,14);p.inf=r1(clamp(p.inf+8,0,100));p.w=r2(clamp(p.w+.4,0,4));
          c.corr=clamp(fin(c.corr,45)+.7,4,92);
          G.mood(s,{ant:1.2});
          addExp(s,'mita',32,{t:`Contract atribuit direct ${gen(p)} contra ${M(amt)}`,who:p.id,n:3});
          addLog(u,s.m,`Înțelegere privată cu ${p.n} (${M(amt)}).`);
          return`Fondul primește ${M(amt)}. Contractul merge spre firma ${gen(p)}, fără licitație deschisă.`;
        }],
        ['Licitație publică','Fără risc de scandal, +2 capital politic',()=>{
          s.pc=clamp(fin(s.pc)+2,0,100);
          syncLoBack(s,p,-6);
          G.mood(s,{cla:1.8,tin:1});
          addLog(u,s.m,`Contract trimis la licitație publică (${p.n}).`);
          return`Refuzi atribuirea directă. Procedura devine publică, iar ${p.n} se retrage rece.`;
        }],
        ['Refuzi și semnalezi','Corupție în scădere, dar pierzi un sprijin',()=>{
          c.corr=clamp(fin(c.corr,45)-.8,4,92);
          syncLoBack(s,p,-16);p.inf=r1(clamp(p.inf-6,5,100));p.kn=1;
          G.mood(s,{cla:1.6,ant:-1});
          addLog(u,s.m,`Ofertă respinsă și semnalată: ${p.n}.`);
          return`Respingi oferta și trimiți nota la control. ${p.n} își pierde din influență.`;
        }]
      ]
    };
  },

  uruda:(s:GameState,q)=>{
    const u=ensure(s),p=u.L.find(x=>x.id===q.pid&&x.st==='act'&&x.kind==='min'&&findCabNonReal(s,x));
    if(!p)return null;
    const c=meObj(s);
    return{
      t:`Numire în familie: ${p.n}`,
      b:`${p.n} (${lc(p.r)}) a propus o rudă apropiată la conducerea unei companii de stat din subordine.`,
      r:'cab',
      a:{pop:2,teh:1,dur:2},
      o:[
        ['Păstrezi numirea','Loialitate și +2 capital politic, creează un secret',()=>{
          syncLoBack(s,p,18);p.w=r2(clamp(p.w+.25,0,4));
          s.pc=clamp(fin(s.pc)+2,0,100);
          c.corr=clamp(fin(c.corr,45)+.6,4,92);
          addExp(s,'rude',26,{t:`${p.n} a numit o rudă la o companie de stat`,who:p.id,n:3});
          addLog(u,s.m,`Numire contestată păstrată: ${p.n}.`);
          return`Numirea rămâne. ${p.n} îți mulțumește în privat, dar informația rămâne consemnată.`;
        }],
        ['Anulezi discret','−1 capital politic, fără scandal',()=>{
          s.pc=clamp(fin(s.pc)-1,0,100);
          syncLoBack(s,p,-10);
          addLog(u,s.m,`Numire oprită discret: ${p.n}.`);
          return`Ceri retragerea dosarului înainte de publicare. ${p.n} acceptă cu nemulțumire.`;
        }],
        ['Revoaci public numirea','Corupție mai mică, dar tensiune în echipă',()=>{
          c.corr=clamp(fin(c.corr,45)-.7,4,92);
          syncLoBack(s,p,-20);p.kn=1;
          G.mood(s,{cla:1.5,tin:1});
          addLog(u,s.m,`Numire anulată public: ${p.n}.`);
          return`Decizia este oprită public. Clasa mijlocie apreciază, iar ${p.n} devine distant.`;
        }]
      ]
    };
  },

  ulobi:(s:GameState,q)=>{
    const u=ensure(s),p=u.L.find(x=>x.id===q.pid&&x.st==='act');
    if(!p)return null;
    const c=meObj(s),sn=secName(q.sec||p.sec||'con');
    return{
      t:`Cerere publică pentru ${sn}`,
      b:`${p.n} vorbește în numele unor firme din ${sn} și cere amânarea unor reguli de control și raportare.`,
      r:'eco',
      a:{pop:0,teh:2,dur:2},
      o:[
        ['Accepți public','Mediul de afaceri e mulțumit, fără secret',()=>{
          G.mood(s,{ant:2.5,cla:-1.5,tin:-1});
          c.imp=clamp(fin(c.imp)+.08,-7,5);
          c.corr=clamp(fin(c.corr,45)+.35,4,92);
          syncLoBack(s,p,12);p.inf=r1(clamp(p.inf+7,0,100));
          addLog(u,s.m,`Reguli relaxate public pentru ${sn}.`);
          return`Relaxarea este anunțată oficial. Firmele din ${sn} își reduc criticile.`;
        }],
        ['Înțelegere în culise','+4 capital politic și loialitate, cu risc de scurgere',()=>{
          s.pc=clamp(fin(s.pc)+4,0,100);
          syncLoBack(s,p,16);p.inf=r1(clamp(p.inf+9,0,100));
          addExp(s,'mita',24,{t:`Excepție acordată discret pentru ${sn} prin ${p.n}`,who:p.id,n:3});
          addLog(u,s.m,`Excepție discretă pentru ${sn} (${p.n}).`);
          return`Excepția intră printr-un act secundar. Primești sprijin politic rapid, dar hârtia există.`;
        }],
        ['Refuzi cererea','−2 capital politic, reguli neschimbate',()=>{
          s.pc=clamp(fin(s.pc)-2,0,100);
          syncLoBack(s,p,-12);p.inf=r1(clamp(p.inf-4,5,100));
          G.mood(s,{cla:1.5,ant:-2});
          addLog(u,s.m,`Cerere de relaxare respinsă: ${sn}.`);
          return`Regulile rămân neschimbate. Grupurile din ${sn} anunță că vor continua presiunea.`;
        }]
      ]
    };
  },

  uolig:(s:GameState,q)=>{
    const u=ensure(s),p=u.L.find(x=>x.id===q.pid&&x.st==='act');
    if(!p)return null;
    const c=meObj(s);
    return{
      t:`${p.n} adună putere și presă`,
      b:`Influența ${gen(p)} a ajuns la ${nf(p.inf,0)} din 100 și controlează o televiziune și un ziar important.`,
      r:'cab',
      a:{pop:0,teh:1,dur:1},
      o:[
        ['Faci o înțelegere','Sprijin media și +5 capital politic, libertăți mai mici și secret',()=>{
          p.med=1;
          syncLoBack(s,p,16);
          s.pc=clamp(fin(s.pc)+5,0,100);
          c.lib=clamp(fin(c.lib,55)-1.2,2,98);
          G.mood(s,{all:2.2});
          addExp(s,'olig',38,{t:`Înțelegere de imagine cu ${p.n}`,who:p.id,n:4});
          addLog(u,s.m,`Acord tacit cu ${p.n}.`);
          return`Tonul televiziunii se îmblânzește peste noapte. În schimb, influența ${gen(p)} devine greu de oprit.`;
        }],
        ['Limitezi concentrarea','−6 capital politic și tensiune scurtă, libertăți și transparență mai bune',()=>{
          s.pc=clamp(fin(s.pc)-6,0,100);
          p.inf=r1(clamp(p.inf-26,10,100));p.med=0;p.kn=1;
          syncLoBack(s,p,-24);
          c.lib=clamp(fin(c.lib,55)+1,2,98);
          c.st=clamp(fin(c.st,50)-2,5,100);
          G.mood(s,{cla:2.5,tin:1.5,ant:-2});
          addLog(u,s.m,`Concentrare de influență oprită: ${p.n}.`);
          return`Regulile de concurență și presă reduc puterea ${gen(p)}. Urmează o perioadă de atacuri dure în spațiul public.`;
        }],
        ['Nu intervii','Fără cost acum, influența continuă să crească',()=>{
          p.med=1;p.inf=r1(clamp(p.inf+6,0,100));
          c.lib=clamp(fin(c.lib,55)-.6,2,98);
          c.st=clamp(fin(c.st,50)-1,5,100);
          addLog(u,s.m,`Creșterea ${gen(p)} lăsată neatinsă.`);
          return`Situația rămâne neschimbată. ${p.n} își consolidează poziția în jurul guvernului.`;
        }]
      ]
    };
  },

  ulupta:(s:GameState,q)=>{
    const u=ensure(s),a=u.L.find(x=>x.id===q.a&&x.st==='act'),b=u.L.find(x=>x.id===q.b&&x.st==='act');
    if(!a||!b||a===b)return null;
    const c=meObj(s);
    const back=(win:UmbraPerson,lose:UmbraPerson)=>{
      syncLoBack(s,win,16);win.inf=r1(clamp(win.inf+8,0,100));
      syncLoBack(s,lose,-22);lose.am=r1(clamp(lose.am+10,0,100));
      let extra='';
      if(lose.lo<24&&rnd(s)<.45){
        if(lose.kind==='min'&&findCabNonReal(s,lose)){
          const nw=dismissMin(s,lose);
          if(nw)extra=` ${lose.n} pleacă și vine ${nw}.`;
        }else{
          lose.st='out';
          extra=` ${lose.n} se retrage și formează o facțiune desprinsă.`;
        }
        G.mood(s,{all:-1.2});
        G.news(s,`Ruptură după disputa dintre ${a.n} și ${b.n}`,`${lose.n} părăsește cercul puterii.`,{me:1});
      }
      addLog(u,s.m,`Dispută tranșată în favoarea ${gen(win)}.`);
      return`Îi dai dreptate ${gen(win)}. ${lose.n} primește decizia cu răceală.${extra}`;
    };
    return{
      t:`Luptă de influență: ${a.n} și ${b.n}`,
      b:`Amândoi vor același post și spun că celălalt blochează proiectele.`,
      r:'cab',
      a:{pop:2,teh:2,dur:0},
      o:[
        [`Susții poziția ${gen(a)}`,`Loialitate crescută la ${a.n}, risc de ruptură cu ${b.n}`,()=>back(a,b)],
        [`Susții poziția ${gen(b)}`,`Loialitate crescută la ${b.n}, risc de ruptură cu ${a.n}`,()=>back(b,a)],
        ['Cauți un compromis','−3 capital politic, nimeni nu e pe deplin mulțumit',()=>{
          s.pc=clamp(fin(s.pc)-3,0,100);
          syncLoBack(s,a,-4);syncLoBack(s,b,-4);
          a.am=r1(clamp(a.am-3,0,100));b.am=r1(clamp(b.am-3,0,100));
          c.st=clamp(fin(c.st,50)+.5,5,100);
          addLog(u,s.m,`Compromis între ${a.n} și ${b.n}.`);
          return'Împarți atribuțiile între ei. Cearta se potolește pentru o vreme.';
        }]
      ]
    };
  },

  uscand:(s:GameState,q)=>{
    const u=ensure(s),e=u.X.find(x=>x.id===q.eid);
    if(!e)return null;
    e.lk=1;e.lm=s.m;
    const p=e.who!=null?u.L.find(x=>x.id===e.who):null;
    if(p)p.kn=1;
    const c=meObj(s),age=Math.max(1,s.m-e.m0);
    return{
      t:'Scandal public',
      b:`Detaliile au ajuns în presă: ${e.t} (faptă veche de ${age} ${age===1?'lună':'luni'}).`,
      r:'jus',
      a:{pop:0,teh:2,dur:1},
      o:[
        ['Îți ceri scuze și faci schimbări','−4 capital politic, pierdere moderată dar scandalul scade',()=>{
          s.pc=clamp(fin(s.pc)-4,0,100);
          c.corr=clamp(fin(c.corr,45)-.6,4,92);
          G.mood(s,{all:-1.6,cla:1.4});
          let extra='';
          if(p&&p.st==='act'){
            if(p.kind==='min'&&findCabNonReal(s,p)){const nw=dismissMin(s,p);if(nw)extra=` ${p.n} pleacă; urmează ${nw}.`}
            else{p.inf=r1(clamp(p.inf-20,5,100));syncLoBack(s,p,-22);if(p.med&&p.inf<68)p.med=0;extra=` Relația cu ${p.n} este întreruptă.`}
          }
          addLog(u,s.m,`Scandal asumat cu măsuri: ${e.t}`);
          G.news(s,'Guvernul își asumă greșeala',`${e.t}.${extra}`,{me:1,big:1});
          return`Anunți scuze publice și retragi sprijinul politic.${extra}`;
        }],
        ['Negi faptele','−2 capital politic, risc ca ancheta să se extindă',()=>{
          s.pc=clamp(fin(s.pc)-2,0,100);
          c.lib=clamp(fin(c.lib,55)-.8,2,98);
          G.mood(s,{all:-2.2,cla:-2});
          startInv(s,u,e.k,e.who,e.id,0);
          addLog(u,s.m,`Scandal negat: ${e.t}`);
          G.news(s,'Guvernul respinge acuzațiile',`${e.t}. Presa și instituțiile cer clarificări.`,{me:1,big:1});
          return'Negarea liniștește o parte din echipă, dar procurorii deschid o verificare formală.';
        }],
        ['Deschizi o anchetă independentă','Corupția scade, ancheta pornește cu cooperare',()=>{
          c.corr=clamp(fin(c.corr,45)-1.0,4,92);
          c.lib=clamp(fin(c.lib,55)+.5,2,98);
          G.mood(s,{all:-.9,cla:2,tin:1.4});
          if(p)syncLoBack(s,p,-12);
          startInv(s,u,e.k,e.who,e.id,1);
          addLog(u,s.m,`Anchetă independentă deschisă: ${e.t}`);
          G.news(s,'Anchetă independentă în scandal',`${e.t}. Documentele sunt predate instituțiilor.`,{me:1,big:1});
          return'Predai dosarul unei comisii independente. Criza durează câteva luni, dar câștigi încredere în procedură.';
        }]
      ]
    };
  },

  udnav:(s:GameState,q)=>{
    const u=ensure(s),p=u.L.find(x=>x.id===q.pid&&x.st==='act'&&x.kind==='min'&&findCabNonReal(s,x));
    if(!p)return null;
    const c=meObj(s);
    return{
      t:`Cerere de ridicare a imunității: ${p.n}`,
      b:`Procurorii solicită aviz pentru a continua verificările privind activitatea ${gen(p)} (${lc(p.r)}).`,
      r:'jus',
      a:{pop:0,teh:0,dur:2},
      o:[
        ['Aprobi cererea','Anchetă cu cooperare, corupție în scădere',()=>{
          p.kn=1;
          c.corr=clamp(fin(c.corr,45)-.8,4,92);
          syncLoBack(s,p,-22);
          G.mood(s,{cla:2,tin:1.5});
          startInv(s,u,'mita',p.id,null,1);
          addLog(u,s.m,`Imunitate ridicată: ${p.n}.`);
          return`Avizul trece rapid. ${p.n} rămâne la dispoziția procurorilor.`;
        }],
        ['Ceri clarificări','−4 capital politic, amânare și risc de scurgere',()=>{
          s.pc=clamp(fin(s.pc)-4,0,100);
          syncLoBack(s,p,10);
          c.corr=clamp(fin(c.corr,45)+.5,4,92);
          G.mood(s,{cla:-1.8});
          addExp(s,'mita',20,{t:`Cererea procurorilor pentru ${p.n} a fost întârziată`,who:p.id,n:4});
          addLog(u,s.m,`Aviz întârziat: ${p.n}.`);
          return'Procedura este amânată prin solicitări suplimentare. Criticii vorbesc despre tragere de timp.';
        }],
        ['Respingi cererea','−6 capital politic, libertăți și încredere în scădere',()=>{
          s.pc=clamp(fin(s.pc)-6,0,100);
          c.lib=clamp(fin(c.lib,55)-1.5,2,98);
          c.corr=clamp(fin(c.corr,45)+1.0,4,92);
          syncLoBack(s,p,20);
          G.mood(s,{cla:-3.5,tin:-2.5});
          addExp(s,'mita',34,{t:`Refuzul ridicării imunității ${gen(p)}`,who:p.id,n:5});
          addLog(u,s.m,`Cerere respinsă pentru ${p.n}.`);
          return`Majoritatea blochează solicitarea. ${p.n} își păstrează funcția, dar reacția publică este puternică.`;
        }]
      ]
    };
  },

  uavere:(s:GameState,q)=>{
    const u=ensure(s),p=u.L.find(x=>x.id===q.pid&&x.st==='act');
    if(!p)return null;
    const c=meObj(s);
    return{
      t:`Nepotrivire în declarația de avere: ${p.n}`,
      b:`Nivelul de avere estimat pentru ${p.n} (${W_WORDS[clamp(Math.round(p.w),0,4)].toLowerCase()}) nu se potrivește cu veniturile declarate.`,
      r:'jus',
      a:{pop:0,teh:0,dur:2},
      o:[
        ['Trimiți la procurori','Anchetă pornită, corupție în scădere',()=>{
          p.kn=1;
          c.corr=clamp(fin(c.corr,45)-.6,4,92);
          syncLoBack(s,p,-16);
          G.mood(s,{cla:1.5,tin:1});
          startInv(s,u,'mita',p.id,null,1);
          addLog(u,s.m,`Sesizare de avere: ${p.n}.`);
          return`Dosarul pleacă la verificare. Profilul ${gen(p)} devine complet transparent.`;
        }],
        ['Ceri rectificarea declarației','Fără scandal acum, mică corecție',()=>{
          p.kn=1;
          p.w=r2(Math.max(0,p.w-.3));
          syncLoBack(s,p,-6);
          c.corr=clamp(fin(c.corr,45)+.2,4,92);
          if(p.it<36)addExp(s,'rude',16,{t:`Rectificare neclară în averea ${gen(p)}`,who:p.id,n:2});
          addLog(u,s.m,`Rectificare de avere cerută ${gen(p)}.`);
          return`${p.n} depune o anexă nouă. Verificările se opresc aici, dar întrebările rămân.`;
        }],
        ['Închizi dosarul intern','Loialitate crescută, creează un secret',()=>{
          syncLoBack(s,p,14);
          c.corr=clamp(fin(c.corr,45)+.7,4,92);
          addExp(s,'mita',22,{t:`Nepotrivire de avere trecută cu vederea la ${p.n}`,who:p.id,n:3});
          addLog(u,s.m,`Nepotrivire de avere ignorată: ${p.n}.`);
          return`Nota internă rămâne în sertar. ${p.n} apreciază sprijinul.`;
        }]
      ]
    };
  }
};

// ---------- interfața către UI (PURE) ----------
export const view=(s:GameState)=>{
  const u=ro(s),rk=leakRisk(s);
  const people=u.L.filter(p=>p.st==='act').map(p=>{
    const kn=Boolean(p.kn);
    const ties=kn?Object.entries(p.fx||{}).filter(([cid])=>D[cid]).map(([cid,sv])=>({c:cid,n:N(cid),s:Math.round(sv)})):[];
    return{
      id:p.id,n:p.n,f:p.f?1:0,r:p.r,kind:p.kind,known:kn,
      am:kn?Math.round(p.am):null,
      lo:kn?Math.round(p.lo):null,
      it:kn?Math.round(p.it):null,
      w:kn?W_WORDS[clamp(Math.round(p.w),0,4)]:'nu se știe',
      inf:Math.round(p.inf),
      want:want(s,p),
      ties,
      med:p.med?1:0,
      pr:p.pr?{k:p.pr.k,t:p.pr.t,dl:p.pr.dl}:null,
      can:{
        asculta:talkWhy(s,p.id,'asculta'),
        promite:talkWhy(s,p.id,'promite'),
        limita:talkWhy(s,p.id,'limita'),
        verifica:talkWhy(s,p.id,'verifica')
      }
    };
  });
  const laws=LAW_KS.map(k=>({
    k,n:LAWS[k].n,ln:LAWS[k].l[u.law[k]],l:u.law[k],l0:u.law0[k],d:LAWS[k].d,
    can:{0:lawWhy(s,k,0),1:lawWhy(s,k,1),2:lawWhy(s,k,2)}
  }));
  const plExps=u.X.filter(e=>!e.lk&&e.pl&&s.m-e.m0<MAX_AGE).sort((a,b)=>b.m0-a.m0).map(e=>({
    id:e.id,k:e.k,t:e.t,age:Math.max(0,s.m-e.m0),x:Math.round(e.x),c:e.c,cn:e.c?N(e.c):null
  }));
  const inv=u.inv?{
    k:u.inv.k,t:u.inv.t,n:u.X.find(e=>e.id===u.inv!.eid)?.t||EXP_T[u.inv.k as UmbraExpK]||EXP_T.mita,p:Math.round(u.inv.p),who:u.inv.who,whoN:u.inv.whoN,
    blk:u.inv.blk?1:0,st:u.inv.st,
    can:{coop:invWhy(s,'coop'),block:invWhy(s,'block'),resign:invWhy(s,'resign')}
  }:null;
  return{
    people,laws,inv,
    expN:plExps.length,
    exps:plExps,
    risk:rk,
    riskW:riskWord(rk),
    riskT:`${riskWord(rk)} (${rk} din 100)`,
    hw:r3(u.hw),
    lg:u.lg.slice()
  };
};

export const hint=(s:GameState)=>{
  const u=ro(s),rk=leakRisk(s);
  if(u.inv)return`Anchetă în desfășurare${u.inv.whoN?' ('+u.inv.whoN+')':''}: ${Math.round(u.inv.p)}%.`;
  if(rk>=45)return`Risc ridicat de scurgere: ${riskWord(rk).toLowerCase()} (${rk} din 100).`;
  const oli=u.L.find(p=>p.st==='act'&&p.kind==='biz'&&p.inf>=75);
  if(oli)return`${oli.n} a ajuns la influență ${Math.round(oli.inf)} din 100.`;
  const pr=u.L.find(p=>p.st==='act'&&p.pr&&p.pr.dl-s.m<=2);
  if(pr)return`Promisiunea către ${pr.n} expiră în ${dateOf(pr.pr!.dl)}.`;
  const n=u.X.filter(e=>!e.lk&&e.pl&&s.m-e.m0<MAX_AGE).length;
  if(n>0)return`${n===1?'Un secret activ':n+' secrete active'} în evidență. Risc de scurgere: ${rk} din 100.`;
  return`${u.L.filter(p=>p.st==='act').length} persoane urmărite în jurul guvernului. Risc de scurgere: ${riskWord(rk).toLowerCase()}.`;
};
