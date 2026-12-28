// MODUL pact.js
import type {GameState,Id,Mine,Ev,SecretPact,Concession,PactState} from './types';

// ce trimite interfața: o propunere, o ofertă la licitație, o concesiune acordată
export interface PactAsk{c:Id;k:string;g:string;sec?:number|boolean}
export interface BidAsk{c:Id;k:string;ty?:string;cost?:number;v?:number;T?:number}
interface ResVal{k:string;p:number;rv:number;val:number}
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as Z from './res';
import * as EX from './ext';
import * as FI from './firme';
import * as UB from './umbra';
import * as IT from './spion';

const OPP='Asta decide guvernul.';
const MAX_P=12;
const MAX_C=14;
const MAX_OF=4;
const MAX_LG=10;

const num=(x:any,fb=0):number=>Number.isFinite(x)?x:fb;
const nz0=(x:number)=>x===0?0:x;
const r1=(x:number)=>nz0(Math.round(num(x)*10)/10);
const r2=(x:number)=>nz0(Math.round(num(x)*100)/100);
const r3=(x:number)=>nz0(Math.round(num(x)*1000)/1000);
const lc=(t:string)=>t?t[0].toLowerCase()+t.slice(1):'';

const nrA=(n:number)=>n===1?'un an':n+(n%100>19?' de':'')+' ani';
export const KP:Record<string,{n:string;d:string;per:number;t:number}>={
  alegeri:{n:'Sprijin în campanie',d:'Sprijin discret pentru campanie înainte de alegeri',per:1,t:48},
  mina:{n:'Concesiune pe 30 de ani',d:'Acces pe termen lung la un zăcământ strategic',per:0,t:360},
  baza:{n:'Folosirea unui port sau aeroport',d:'Acces logistic și tehnic pe termen lung',per:0,t:120},
  vot:{n:'Vot la ONU',d:'Sprijin coordonat la voturile din Consiliul de Securitate',per:0,t:36},
  arme:{n:'Arme',d:'Transfer discret de echipament militar',per:0,t:24},
  bani:{n:'Bani',d:'Finanțare rapidă în afara procedurilor publice',per:0,t:24},
  tehn:{n:'Tehnologie',d:'Transfer de licențe și cunoștințe industriale',per:0,t:24},
  neutr:{n:'Neutralitate în conflict',d:'Angajament de neintervenție față de partener',per:0,t:36}
};

export const TY:Record<string,{n:string;d:string;shIn:number;shOut:number}>={
  conc:{n:'Redevență',d:'Partenerul suportă investiția și plătește un procent fix din producție',shIn:22,shOut:78},
  psa:{n:'Împărțirea producției',d:'Producția se împarte după recuperarea costurilor',shIn:38,shOut:62},
  jv:{n:'Societate mixtă',d:'Participație și administrare comună',shIn:51,shOut:49}
};

export const INFRA:Record<string,string>={port:'Port strategic',cale:'Coridor feroviar'};
const RES_FB=['cu','li','gas','oil','au','fe'];
const COMP_P=['Valera','Kaldor','Solmara','Nordvik','Tarcus','Calder','Altera','Marenko','Rovira','Borealis','Halvorn','Sorell','Talora','Linden','Ostra','Pellon','Ravel','Varen'];
const COMP_S=['Resurse','Mining','Energy','Infra','Mineral','Extract'];

const compName=(seed:string,k:string)=>{
  const p=COMP_P[Math.floor(hash(seed+'cp')*COMP_P.length)];
  const q=k==='port'||k==='cale'?'Infra':COMP_S[Math.floor(hash(seed+'cs')*COMP_S.length)];
  return `${p} ${q}`;
};

const resName=(k:string):string=>INFRA[k]||Z?.RS?.[k]?.n||k;
const isDead=(s:GameState,id:Id)=>!id||!D[id]||!s?.C?.[id]||!!s.C[id].dead;
const validId=(s:GameState,id:Id)=>Boolean(id&&id!==s?.me&&!isDead(s,id));
const gdOf=(s:GameState)=>Math.max(.05,num(s?.C?.[s?.me]?.gdp,num(D[s?.me]?.gdp,.05)));
const cGdp=(s:GameState,id:Id)=>Math.max(.05,num(s?.C?.[id]?.gdp,num(D[id]?.gdp,.05)));
const cSt=(s:GameState,id:Id)=>clamp(num(s?.C?.[id]?.st,50),0,100);
const hasWar=(s:GameState,a:Id,b?:Id)=>{try{return Boolean(s?.wars?.length&&G.atWar(s,a,b))}catch{return false}};
const hasSan=(s:GameState,a:Id,b:Id)=>Boolean(s?.san?.[a+'>'+b]||s?.san?.[b+'>'+a]);
const extSk=(s:GameState)=>{try{return clamp(num(G.min(s,'ext')?.sk,50),0,100)}catch{return 50}};
const aiW=(s:GameState,id:Id)=>{try{return A?.W?.(s,id)||s?.ai?.W?.[id]||null}catch{return s?.ai?.W?.[id]||null}};
const isElSafe=(s:GameState)=>{try{return Boolean(G.isEl(s))}catch{return false}};
const elInSafe=(s:GameState)=>{try{return num(G.elIn(s),99)}catch{return 99}};
const freeSafe=(s:GameState)=>{try{return num(G.free(s),0)}catch{return 0}};
const unitSafe=(s:GameState)=>Math.max(.000025,gdOf(s)*.0005);
const pwSafe=(s:GameState,id:Id)=>{try{return Math.max(.02,num(G.power(s,id),.02))}catch{return .02}};
const isRival=(s:GameState,a:Id,b:Id)=>{const w=aiW(s,a);return Array.isArray(w?.v)&&w.v.includes(b)};

const relAdd=(s:GameState,id:Id,d:number,reason:string)=>{
  if(!validId(s,id)||!Number.isFinite(d)||Math.abs(d)<.01)return;
  const o=why(reason);
  try{addRel(s,s.me,id,d)}finally{why(o)}
};

const addLog=(st:PactState,s:GameState,t:string)=>{
  st.lg.unshift({m:num(s.m),t:String(t||'')});
  if(st.lg.length>MAX_LG)st.lg.length=MAX_LG;
};

const emptyState=(s:GameState):PactState=>({
  v:1,
  lr:{},
  ld:{},
  P:[],
  C:[],
  of:[],
  ch:{},
  cd:{},
  lg:[],
  id:0,
  b0:0,
  op0:s?.op?1:0
});

const ro=(s:GameState):PactState=>{
  const k=s?.k13;
  if(k&&typeof k==='object'&&Array.isArray(k.P)&&Array.isArray(k.C)&&k.lr&&k.ch&&k.cd)return k;
  return emptyState(s);
};

const normPact=(x:any):SecretPact|null=>{
  if(!x||typeof x!=='object'||!x.c||!D[x.c]||!KP[x.k]||!KP[x.g])return null;
  const st=['act','inq','end'].includes(x.st)?x.st:'act';
  return{
    id:Math.max(1,Math.round(num(x.id,1))),
    c:x.c,
    k:x.k,
    g:x.g,
    m0:Math.round(num(x.m0,0)),
    t:Math.max(12,Math.round(num(x.t,24))),
    sec:x.sec?1:0,
    per:x.per?1:0,
    lk:x.lk?1:0,
    pub:x.pub?1:0,
    st
  };
};

const normConc=(x:any):Concession|null=>{
  if(!x||typeof x!=='object'||!x.c||!D[x.c]||!x.k)return null;
  const ty=TY[x.ty]?x.ty:'conc';
  const dir=x.dir==='o'?'o':'i';
  const st=['act','bid','dsp'].includes(x.st)?x.st:'act';
  return{
    id:Math.max(1,Math.round(num(x.id,1))),
    dir,
    c:x.c,
    k:String(x.k),
    n:typeof x.n==='string'&&x.n?x.n.slice(0,40):compName(x.c+x.k+x.id,x.k),
    ty,
    sh:r1(clamp(num(x.sh,dir==='i'?TY[ty].shIn:TY[ty].shOut),5,95)),
    t0:Math.round(num(x.t0,0)),
    T:clamp(Math.round(num(x.T,120)),12,360),
    v:r3(Math.max(.0001,num(x.v,.005))),
    sec:x.sec?1:0,
    st,
    dm:Math.round(num(x.dm,0)),
    pid:x.pid?Math.round(num(x.pid,0)):0,
    ...(x.co?{co:r3(num(x.co,0))}:{})
  };
};

export const ensure=(s:GameState):PactState=>{
  const st=s.k13&&typeof s.k13==='object'?s.k13:(s.k13={} as PactState);
  st.v=1;
  st.lr=st.lr&&typeof st.lr==='object'?st.lr:{};
  st.ld=st.ld&&typeof st.ld==='object'?st.ld:{};
  st.ch=st.ch&&typeof st.ch==='object'?st.ch:{};
  st.cd=st.cd&&typeof st.cd==='object'?st.cd:{};
  st.lg=Array.isArray(st.lg)?st.lg.slice(0,MAX_LG):[];
  st.of=Array.isArray(st.of)?st.of.filter(o=>o&&o.c&&D[o.c]&&KP[o.k]&&KP[o.g]).slice(0,MAX_OF):[];
  let mx=Math.max(0,Math.round(num(st.id,0)));
  const pOut:SecretPact[]=[];
  if(Array.isArray(st.P))for(const r of st.P){
    const x=normPact(r);if(!x)continue;
    if(x.id>mx)mx=x.id;pOut.push(x);if(pOut.length>=MAX_P)break;
  }
  const cOut:Concession[]=[];
  if(Array.isArray(st.C))for(const r of st.C){
    const x=normConc(r);if(!x)continue;
    if(x.id>mx)mx=x.id;cOut.push(x);if(cOut.length>=MAX_C)break;
  }
  for(const o of st.of)if(num(o.id,0)>mx)mx=Math.round(num(o.id,0));
  st.P=pOut;
  st.C=cOut;
  st.id=mx;
  st.b0=r3(num(st.b0,0));
  st.op0=s?.op?1:0;
  for(const k of Object.keys(st.ch)){
    const v=Math.round(clamp(num(st.ch[k],0),0,2));
    if(v>0&&D[k]&&!s?.C?.[k]?.dead)st.ch[k]=v;else delete st.ch[k];
  }
  for(const k of Object.keys(st.lr)){
    if(!D[k]||!Number.isFinite(st.lr[k]))delete st.lr[k];
    else st.lr[k]=r1(clamp(st.lr[k],-180,180));
  }
  return st;
};

// ---------- relațiile dintre birouri (lrel) ----------
const baseLr=(s:GameState,id:Id)=>rel(s,s.me,id)*.5+(hash(key(s.me,id)+'lr'+(s.seed||1))-.5)*24;
const leadSig=(s:GameState,id:Id)=>{const c=s?.C?.[id] as{lead?:unknown;l?:unknown}|undefined;return `${c?.lead??c?.l??''}|${aiW(s,id)?.y??''}`};

export const lrel=(s:GameState,id:Id)=>{
  if(!validId(s,id))return 0;
  const off=num(ro(s).lr?.[id],0);
  return Math.round(clamp(baseLr(s,id)+off,-100,100));
};

export const lrWord=(x:number)=>{
  const v=num(x,0);
  if(v>=55)return'Încredere solidă';
  if(v>=25)return'Colaborare bună';
  if(v>=5)return'Corect';
  if(v>=-5)return'Neutru';
  if(v>-15)return'Rece';
  if(v>-45)return'Tensionat';
  return'Ruptură';
};

const addLr=(s:GameState,id:Id,dx:number)=>{
  if(!validId(s,id)||!Number.isFinite(dx)||Math.abs(dx)<.05)return;
  const st=ensure(s),cur=lrel(s,id),nxt=clamp(cur+dx,-100,100),b=baseLr(s,id);
  const off=r1(clamp(nxt-b,-180,180));
  if(Math.abs(off)<.05)delete st.lr[id];else st.lr[id]=off;
};

// ---------- canale discrete ----------
export const chan=(s:GameState,id:Id)=>{
  if(!validId(s,id))return 0;
  return clamp(Math.round(num(ro(s).ch?.[id],0)),0,2);
};

export const callWhy=(s:GameState,id:Id)=>{
  if(s?.op)return OPP;
  if(!validId(s,id))return'Țara nu mai există ca stat.';
  if(hasWar(s,s.me,id)&&chan(s,id)<1)return'Sunteți în război. Deschide întâi un canal discret.';
  const cd=num(ro(s).cd?.['cl'+id],0);
  if(cd>num(s.m))return`Ai sunat recent. Revino din ${dateOf(cd)}.`;
  if(freeSafe(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  return'';
};

export const call=(s:GameState,id:Id)=>{
  const w=callWhy(s,id);if(w)return w;
  const st=ensure(s),before=lrel(s,id),ch=chan(s,id);
  s.ag=num(s.ag)+1;
  st.cd['cl'+id]=num(s.m)+4;
  const gain=Math.round(clamp(4+rnd(s)*5+(ch?1:0),4,9));
  addLr(s,id,gain);
  const after=lrel(s,id),cr=rel(s,s.me,id);
  let extra='';
  if(after>=25&&cr<0){relAdd(s,id,1,'Convorbire directă între birouri');extra=' Relația dintre birouri ține discuțiile deschise.'}
  else if(after<=-20&&cr>15)extra=' Răceala dintre birouri încă încetinește dosarele.';
  addLog(st,s,`Telefon direct: ${N(id)} (${lrWord(after).toLowerCase()}, ${nf(after)}).`);
  return`Convorbire cu biroul din ${N(id)}: relația dintre conduceri urcă de la ${nf(before)} la ${nf(after)} (${lrWord(after).toLowerCase()}).${extra}`;
};

export const openWhy=(s:GameState,id:Id)=>{
  if(s?.op)return OPP;
  if(!validId(s,id))return'Țara nu mai există ca stat.';
  const cur=chan(s,id);
  if(cur>=2)return'Canalul discret e deja la nivel maxim.';
  const cost=cur===0?3:5;
  if(num(s.pc)<cost)return`Ai nevoie de ${cost} capital politic.`;
  if(freeSafe(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  return'';
};

export const open=(s:GameState,id:Id)=>{
  const w=openWhy(s,id);if(w)return w;
  const st=ensure(s),cur=chan(s,id),cost=cur===0?3:5;
  s.pc=clamp(num(s.pc)-cost,0,100);
  s.ag=num(s.ag)+1;
  st.ch[id]=cur+1;
  addLr(s,id,3);
  addLog(st,s,`Canal discret (nivel ${cur+1}): ${N(id)}.`);
  return cur===0
    ?`Canal discret deschis cu ${N(id)}. Poți discuta chiar și sub sancțiuni sau război, iar relația recuperează +0,3 pe lună.`
    :`Canalul discret cu ${N(id)} trece la nivelul 2. Escaladarea scade și mai mult, însă riscul de dezvăluire crește.`;
};

export const closeWhy=(s:GameState,id:Id)=>{
  if(s?.op)return OPP;
  if(!chan(s,id))return'Nu există un canal discret activ cu această țară.';
  return'';
};

export const closeCh=(s:GameState,id:Id)=>{
  const w=closeWhy(s,id);if(w)return w;
  const st=ensure(s);
  delete st.ch[id];
  addLr(s,id,-2);
  addLog(st,s,`Canal discret închis: ${N(id)}.`);
  return`Canalul discret cu ${N(id)} a fost închis.`;
};

// ---------- resurse disponibile (PURE) ----------
const resInfo=(s:GameState,id:Id,k:string):ResVal|null=>{
  if(!Z?.RS?.[k])return null;
  const rawProd=id===s.me&&!s.rz?(Z.base?Z.base(s,id,k)?.[0]||0:0):(Z.prod?Z.prod(s,k,id):0);
  const rawRes=id===s.me&&!s.rz?(Z.base?Z.base(s,id,k)?.[1]||0:0):(Z.base?Z.base(s,id,k)?.[1]||0:0);
  const p=Math.max(0,num(rawProd)),rv=Math.max(0,num(rawRes));
  const val=p>0?p*num(Z.RS[k].p,.05):(rv>0?rv*num(Z.RS[k].p,.05)*.03:0);
  return{k,p,rv,val:Math.max(0,val)};
};

const countryRes=(s:GameState,id:Id):ResVal[]=>{
  if(isDead(s,id)||!Z?.RS)return[];
  let keys:string[]=[];
  if(id===s.me&&!s.rz){
    keys=Object.keys(Z.RS).filter(k=>{const b=Z.base?Z.base(s,id,k):[0,0];return num(b[0])>0||num(b[1])>0});
  }else if(Z.list){
    try{keys=Z.list(s,id)||[]}catch{keys=[]}
  }
  return keys.map(k=>resInfo(s,id,k) as ResVal).filter(x=>x&&x.val>0).sort((a,b)=>b.val-a.val);
};

const pickBestRes=(s:GameState,id:Id,skip=new Set<string>())=>{
  const L=countryRes(s,id);
  for(const x of L)if(!skip.has(x.k))return x;
  return{k:RES_FB[Math.floor(hash((id||'')+'rf')*RES_FB.length)],p:0,rv:0,val:cGdp(s,id)*.015};
};

// ---------- riscul de dezvăluire (PURE) ----------
const leakBase=(s:GameState,secP:SecretPact[],chN:number)=>{
  if(!secP.length&&!chN)return 0;
  let ubR=0,itP=0,itL=0;
  try{ubR=clamp(num(UB?.leakRisk?.(s),0),0,100)}catch{}
  try{const pr=IT?.pressure?.(s);if(Array.isArray(pr)&&pr.length)itP=Math.max(...pr.map(x=>clamp(num(x?.p,0),0,100)))}catch{}
  try{itL=clamp(num(IT?.lvl?.(s),0),0,100)}catch{}
  const corr=clamp(num((s?.C?.[s?.me] as Mine)?.corr,35),0,100);
  const lib=clamp(num((s?.C?.[s?.me] as Mine)?.lib,50),0,100);
  if(!secP.length)return r1(clamp(chN*2.2+ubR*.08+itP*.07-itL*.06,0,16));
  const perN=secP.filter(p=>p.per).length;
  const risk=secP.length*4.6+perN*6.5+chN*1.5+ubR*.24+itP*.18+(corr-35)*.11+(lib-50)*.1-itL*.15;
  return r1(clamp(risk,1,85));
};

export const leakYr=(s:GameState)=>{
  const st=ro(s),secP=st.P.filter(p=>p.sec&&p.st==='act'),chN=Object.keys(st.ch).length;
  return leakBase(s,secP,chN);
};

// ---------- acorduri secrete și publice ----------
const pactDur=(k:string,g:string)=>k==='mina'||g==='mina'?360:k==='baza'||g==='baza'?120:k==='alegeri'||g==='alegeri'?48:Math.max(KP[k]?.t||24,KP[g]?.t||24);
const pactAmt=(s:GameState,c:Id,sec:number|boolean)=>r3(clamp(Math.min(unitSafe(s)*(sec?5:3),cGdp(s,c)*.008),gdOf(s)*.0006,gdOf(s)*.012));

export const pacts=(s:GameState)=>ro(s).P.filter(p=>p.st!=='end').map(p=>({
  id:p.id,c:p.c,n:N(p.c),k:p.k,g:p.g,m0:p.m0,t:p.t,sec:p.sec?1:0,per:p.per?1:0,st:p.st,
  left:Math.max(0,p.m0+p.t-num(s.m)),
  give:KP[p.k]?.n||p.k,
  get:KP[p.g]?.n||p.g
}));

const linkConcession=(s:GameState,st:PactState,p:SecretPact)=>{
  const gd=gdOf(s);
  if(p.k==='mina'){
    const used=new Set(st.C.filter(x=>x.dir==='i'&&x.st==='act').map(x=>x.k));
    const r=pickBestRes(s,s.me,used);
    if(st.C.length<MAX_C&&!st.C.some(x=>x.pid===p.id)){
      const v=r3(clamp(Math.max(gd*.003,r.val*.28),gd*.002,gd*.015));
      st.C.push({id:++st.id,dir:'i',c:p.c,k:r.k,n:compName(p.c+r.k+p.id,r.k),ty:'conc',sh:p.sec?12:24,t0:num(s.m),T:360,v,sec:p.sec?1:0,st:'act',dm:0,pid:p.id});
    }
  }
  if(p.g==='mina'){
    const used=new Set(st.C.filter(x=>x.dir==='o'&&x.c===p.c&&x.st==='act').map(x=>x.k));
    const r=pickBestRes(s,p.c,used);
    if(st.C.length<MAX_C&&!st.C.some(x=>x.pid===p.id&&x.dir==='o')){
      const v=r3(clamp(Math.max(gd*.0025,r.val*.22),gd*.0015,gd*.012));
      st.C.push({id:++st.id,dir:'o',c:p.c,k:r.k,n:compName(s.me+r.k+p.id,r.k),ty:'conc',sh:p.sec?75:60,t0:num(s.m),T:360,v,sec:p.sec?1:0,st:'act',dm:0,pid:p.id});
    }
  }
};

const addUmbraExp=(s:GameState,p:SecretPact,amt:number)=>{
  try{
    UB?.addExp?.(s,'pact',amt,{t:`Acord ${p.sec?'secret':'confidențial'} cu guvernul din ${N(p.c)}: ${lc(KP[p.k].n)} pentru ${lc(KP[p.g].n)}`,c:p.c,m0:num(s.m)});
    if(p.sec){
      const list=UB?.list?.(s);
      const act=Array.isArray(list)?list.filter(x=>x&&x.st==='act'&&!(x as{real?:unknown}).real):[];
      if(act.length){
        const cand=act.sort((a,b)=>(num(b.am)+num(b.inf))-(num(a.am)+num(a.inf)))[0];
        if(cand?.id!=null)UB?.tie?.(s,cand.id,p.c,p.per?10:6);
      }
    }
  }catch{}
};

const applyPactStart=(s:GameState,st:PactState,p:SecretPact)=>{
  const c=p.c,me=G.me(s),sec=!!p.sec,mul=sec?1:.6;
  const amt=pactAmt(s,c,sec);
  if(p.g==='bani')G.earn(s,amt,'adm',`Împrumut ${sec?'discret':'extern'}: ${N(c)}`);
  if(p.k==='bani')G.pay(s,r3(amt*.6),'adm',`Finanțare externă: ${N(c)}`);
  if(p.g==='alegeri'){
    G.mood(s,{all:r1(3.2*mul),nat:r1(1.4*mul)});
    s.camp=num(s.camp)+(sec?3:1.5);
  }
  if(p.g==='arme'){
    me.ma=num(me.ma)+Math.max(.008,pwSafe(s,s.me)*(sec?.05:.03));
    me.rd=clamp(num(me.rd,60)+(sec?3:2));
  }
  if(p.k==='arme')me.mw=Math.max(.5,num(me.mw,1)-.008*mul);
  if(p.g==='tehn'){
    if(me.ix)me.ix.cer=clamp(num(me.ix.cer,50)+(sec?2:1.2));
    me.imp=clamp(num(me.imp)+.08*mul,-7,5);
  }
  if(p.g==='vot'){
    s.tk??={};
    s.tk[c]??={last:null,ins:0,vot:null,dat:null,ced:null,h:[]};
    s.tk[c].vot=Math.max(num(s.tk[c].vot,0),num(s.m)+(sec?30:18));
  }
  if(p.k==='vot'){
    s.tk??={};
    s.tk[c]??={last:null,ins:0,vot:null,dat:null,ced:null,h:[]};
    s.tk[c].dat=Math.max(num(s.tk[c].dat,0),num(s.m)+24);
  }
  if(p.k==='mina'||p.g==='mina')linkConcession(s,st,p);
  if(!sec&&(p.k==='baza'||p.k==='neutr')){
    const w=aiW(s,c);
    for(const v of w?.v||[])if(validId(s,v))relAdd(s,v,-4,`Acord public cu ${N(c)}`);
  }
  relAdd(s,c,sec?5:8,`Acord: ${lc(KP[p.g].n)}`);
  addLr(s,c,sec?7:5);
  if(sec)addUmbraExp(s,p,p.per?16:9);
  if(!sec)G.news(s,`Acord public semnat: ${N(c)}`,`Primim: ${lc(KP[p.g].n)}. Dăm: ${lc(KP[p.k].n)}.`,{me:1,c});
  addLog(st,s,`Acord ${sec?'secret':'public'} cu ${N(c)}: ${lc(KP[p.k].n)} / ${lc(KP[p.g].n)}.`);
};

export const force=(s:GameState,id:number|string)=>{
  const st=ensure(s);
  const p=st.P.find(x=>x.id===Number(id));
  if(!p||!p.sec||p.st==='end')return'';
  p.sec=0;p.pub=1;p.lk=1;p.st='inq';
  for(const x of st.C)if(x.pid===p.id)x.sec=0;
  const hit=p.per?-4.5:-2.6;
  G.mood(s,{all:hit,cla:-2,tin:-1.5});
  const me=G.me(s);
  me.st=clamp(num(me.st,50)-(p.per?4.5:2.5));
  relAdd(s,p.c,-6,`Acord secret făcut public`);
  addLr(s,p.c,-8);
  const w=aiW(s,p.c);
  for(const v of w?.v||[])if(validId(s,v))relAdd(s,v,-3,`Acord secret dezvăluit cu ${N(p.c)}`);
  G.news(s,`Acord secret dezvăluit: ${N(p.c)}`,`Detaliile privind „${lc(KP[p.k].n)}” și „${lc(KP[p.g].n)}” au ajuns în presă.`,{me:1,big:1,c:p.c});
  addLog(st,s,`Dezvăluire: acordul cu ${N(p.c)} a devenit public.`);
  try{IT?.reveal?.(s,{k:'pact',c:p.c,t:`Acord dezvăluit: ${N(p.c)}`})}catch{}
  if(!s.op&&Array.isArray(s.q)&&s.q.length<1&&!s.q.some(q=>q.k==='kanul'&&q.id===p.id)){
    st.cd.an=num(s.m)+2;
  }
  return`Acordul cu guvernul din ${N(p.c)} a devenit public. Încrederea scade cu ${nf(Math.abs(hit),1)} puncte.`;
};

const pactGainCostText=(s:GameState,c:Id,k:string,g:string,sec:number|boolean)=>{
  const amt=pactAmt(s,c,sec);
  const gain=g==='bani'?`${M(amt)} intră în fond acum`
    :g==='alegeri'?`Sprijin de campanie (${sec?'mai puternic':'moderat'}) înainte de alegeri`
    :g==='arme'?`Creștere rapidă a dotării militare${sec?' fără anunț public':''}`
    :g==='tehn'?`Licențe industriale și impuls economic`
    :g==='mina'?`Concesiune minieră în ${N(c)} pe 30 de ani`
    :g==='vot'?`Sprijin garantat la votul din Consiliul de Securitate`
    :g==='baza'?`Acces logistic într-un port sau aeroport din ${N(c)}`
    :`Angajament de neutralitate din partea guvernului din ${N(c)}`;
  const cost=k==='bani'?`${M(r3(amt*.6))} din fond`
    :k==='mina'?`Concesiune pe 30 de ani (${sec?'redevență mică, fără dezbatere':'redevență publică'})`
    :k==='baza'?`Folosirea unui port sau aeroport pe 10 ani`
    :k==='vot'?`Vot aliniat la ONU timp de 2 ani`
    :k==='arme'?`O parte din stocul militar`
    :k==='tehn'?`Transfer de cunoștințe industriale`
    :`Promisiune de neutralitate timp de 3 ani`;
  return{gain,cost};
};

export const propWhy=(s:GameState,o:PactAsk)=>{
  if(s?.op)return OPP;
  const c=o?.c,k=o?.k,g=o?.g,sec=o?.sec?1:0;
  if(!validId(s,c))return'Alege o țară străină activă.';
  if(!KP[k]||!KP[g])return'Alege ce oferi și ce ceri.';
  if(k===g)return'Nu poți oferi și cere același lucru.';
  if(k==='alegeri')return'Sprijinul în campanie poate fi doar cerut, nu oferit.';
  if(g==='alegeri'&&!isElSafe(s))return'Nu ai alegeri competitive în regimul actual.';
  if(g==='alegeri'&&elInSafe(s)>18)return'Alegerile sunt prea departe. Revino cu cel mult 18 luni înainte.';
  if(hasWar(s,s.me,c)&&chan(s,c)<1)return'Sunteți în război. Deschide întâi un canal discret.';
  const st=ro(s);
  if(st.P.filter(p=>p.st!=='end').length>=MAX_P)return`Ai ajuns la limita de ${MAX_P} acorduri active.`;
  if(st.P.some(p=>p.c===c&&p.k===k&&p.g===g&&p.st==='act'))return'Aveți deja acest acord în vigoare.';
  const cd=num(st.cd?.['pr'+c],0);
  if(cd>num(s.m))return`Ai trimis recent o propunere către ${N(c)}. Revino din ${dateOf(cd)}.`;
  const cost=sec?6:4;
  if(num(s.pc)<cost)return`Ai nevoie de ${cost} capital politic.`;
  if(freeSafe(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  return'';
};

export const propEst=(s:GameState,o:PactAsk)=>{
  const c=o?.c,k=o?.k,g=o?.g,sec=o?.sec?1:0;
  if(!validId(s,c)||!KP[k]||!KP[g]||k===g)return{p:0,gain:'',cost:'',leak:0};
  const r=rel(s,s.me,c),lr=lrel(s,c),w=aiW(s,c),ch=chan(s,c),d=D[c]||{};
  let p=.34+r*.0045+lr*.004+(extSk(s)-50)*.0025+ch*.08;
  if(isRival(s,c,s.me))p-=.28;
  if(k==='mina'||k==='baza')p+=.14;
  if(k==='bani'&&num(w?.b,-1)<-3)p+=.12;
  if(g==='alegeri')p-=.1;
  if(sec&&(k==='alegeri'||g==='alegeri'||k==='arme'||g==='arme'))p+=.07;
  if(sec&&d.gov==='dem')p-=.08;
  p=r2(clamp(p,.05,.93));
  const{gain,cost}=pactGainCostText(s,c,k,g,sec);
  const per=g==='alegeri'?1:0;
  const leak=sec?r1(clamp(leakYr(s)+5+(per?8:0)+(k==='mina'?4:0),4,85)):0;
  return{p,gain,cost,leak};
};

export const prop=(s:GameState,o:PactAsk)=>{
  const w=propWhy(s,o);if(w)return w;
  const st=ensure(s),sec=o.sec?1:0,est=propEst(s,o);
  s.pc=clamp(num(s.pc)-(sec?6:4),0,100);
  s.ag=num(s.ag)+1;
  st.cd['pr'+o.c]=num(s.m)+4;
  if(rnd(s)>=est.p){
    addLr(s,o.c,-2);
    if(sec)try{UB?.addExp?.(s,'pact',4,{t:`Propunere discretă respinsă de guvernul din ${N(o.c)}`,c:o.c,m0:num(s.m)})}catch{}
    return`Guvernul din ${N(o.c)} respinge propunerea. Relația: ${nf(rel(s,s.me,o.c))}, legătura dintre birouri: ${nf(lrel(s,o.c))}.`;
  }
  const p:SecretPact={id:++st.id,c:o.c,k:o.k,g:o.g,m0:num(s.m),t:pactDur(o.k,o.g),sec,per:o.g==='alegeri'?1:0,lk:0,pub:sec?0:1,st:'act'};
  st.P.push(p);
  applyPactStart(s,st,p);
  return`Acord ${sec?'secret':'public'} semnat cu ${N(o.c)}: primești ${lc(KP[o.g].n)}, dai ${lc(KP[o.k].n)}.${sec?` Risc estimat de dezvăluire: ${pc(est.leak,0)} pe an.`:''}`;
};

export const endPactWhy=(s:GameState,id:number|string)=>{
  if(s?.op)return OPP;
  const p=ro(s).P.find(x=>x.id===Number(id)&&x.st!=='end');
  if(!p)return'Acordul nu mai este activ.';
  if(num(s.pc)<4)return'Ai nevoie de 4 capital politic.';
  return'';
};

export const endPact=(s:GameState,id:number|string)=>{
  const w=endPactWhy(s,id);if(w)return w;
  const st=ensure(s),p=st.P.find(x=>x.id===Number(id)&&x.st!=='end')!;
  s.pc=clamp(num(s.pc)-4,0,100);
  const linked=st.C.filter(x=>x.pid===p.id);
  let arb=0;
  for(const x of linked){arb+=r3(x.v*.35);st.C.splice(st.C.indexOf(x),1)}
  if(arb>0)G.pay(s,arb,'adm',`Arbitraj reziliere: ${N(p.c)}`);
  p.st='end';
  st.P=st.P.filter(x=>x.st!=='end');
  relAdd(s,p.c,-12,`Acord reziliat: ${lc(KP[p.k].n)}`);
  addLr(s,p.c,-14);
  addLog(st,s,`Acord reziliat cu ${N(p.c)}${arb>0?` (${M(arb)} arbitraj)`:''}.`);
  return`Ai reziliat acordul cu ${N(p.c)}.${arb>0?` Despăgubiri de arbitraj: ${M(arb)}.`:''} Relația scade cu 12 puncte.`;
};

// ---------- concesiuni externe și interne ----------
const concRisk=(s:GameState,id:Id)=>{
  const stv=cSt(s,id),w=aiW(s,id),d=D[id]||{};
  let r=32+(62-stv)*.65+(hasWar(s,id)?22:0)+(hasSan(s,s.me,id)?32:0)+Math.max(0,num(w?.i,3)-8)*.7+(d.gov==='aut'?8:d.gov==='hyb'?4:0);
  return Math.round(clamp(r,5,95));
};

export const conc=(s:GameState)=>ro(s).C.map(x=>({
  ...x,
  cn:N(x.c),
  kn:resName(x.k),
  tyn:TY[x.ty]?.n||x.ty,
  net:r3(x.dir==='o'?x.v*x.sh/100*.38:x.v*(100-x.sh)/100*.18),
  left:Math.max(0,x.t0+x.T-num(s.m))
}));

export const deals=(s:GameState)=>{
  if(isDead(s,s.me))return[];
  const gd=gdOf(s),myDev=devOf(s.me),st=ro(s),u=unitSafe(s);
  const held=new Set(st.C.filter(x=>x.dir==='o').map(x=>x.c+'|'+x.k));
  const out=[];
  for(const id of IDS){
    if(!validId(s,id)||hasWar(s,s.me,id)||hasSan(s,s.me,id))continue;
    const rl=rel(s,s.me,id);
    if(rl<-10)continue;
    const dv=devOf(id);
    if(dv>Math.max(72,myDev+8))continue;
    const rs=countryRes(s,id);
    if(!rs.length)continue;
    const top=rs[0];
    if(held.has(id+'|'+top.k))continue;
    const tyKeys=['conc','psa','jv'];
    const ty=tyKeys[Math.floor(hash(id+top.k+(s.seed||1))*3)];
    const v=r3(clamp(top.val*.22,Math.max(.002,gd*.0006),Math.max(.008,gd*.008)));
    const net=r3(v*TY[ty].shOut/100*.38),cost=r3(Math.max(net*(5.2+hash(id+top.k+'c')*2.4),u*1.5));
    const risk=concRisk(s,id);
    const p=r2(clamp(.42+rl*.005+lrel(s,id)*.004+(extSk(s)-50)*.003+(cGdp(s,id)<gd?.08:-.06)-(risk-45)*.003,.12,.92));
    const score=(v/gd)*100+(rl+50)*.006-risk*.005+hash(id+(s.seed||1))*.25;
    out.push({c:id,cn:N(id),k:top.k,n:resName(top.k),ty,tyn:TY[ty].n,cost,v,net,T:ty==='conc'?240:180,risk,p,_sc:score});
  }
  return out.sort((a,b)=>b._sc-a._sc).slice(0,10).map(({_sc,...rest})=>rest);
};

export const bidWhy=(s:GameState,deal:BidAsk)=>{
  if(s?.op)return OPP;
  const c=deal?.c,k=deal?.k;
  if(!validId(s,c)||!k)return'Oferta nu mai este valabilă.';
  if(hasWar(s,s.me,c))return'Sunteți în război.';
  if(hasSan(s,s.me,c))return'Sancțiunile blochează participarea.';
  const st=ro(s);
  if(st.C.length>=MAX_C)return`Ai ajuns la limita de ${MAX_C} concesiuni.`;
  if(st.C.some(x=>x.dir==='o'&&x.c===c&&x.k===k))return'Ai deja o concesiune sau ofertă pentru acest zăcământ.';
  if(num(s.pc)<4)return'Ai nevoie de 4 capital politic.';
  if(freeSafe(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  const cost=num(deal.cost,0);
  if(num(s.fund)<cost)return`Costul ofertei e ${M(cost)}. Fondul are ${M(num(s.fund))}.`;
  return'';
};

export const bid=(s:GameState,deal:BidAsk)=>{
  const w=bidWhy(s,deal);if(w)return w;
  const st=ensure(s),ty=TY[deal.ty!]?deal.ty!:'conc';
  const cost=r3(Math.max(.001,num(deal.cost,unitSafe(s)*2)));
  const v=r3(Math.max(.001,num(deal.v,cost*1.6)));
  const T=clamp(Math.round(num(deal.T,240)),60,360);
  const dm=num(s.m)+2+Math.floor(rnd(s)*2);
  s.pc=clamp(num(s.pc)-4,0,100);
  s.ag=num(s.ag)+1;
  G.pay(s,cost,'adm',`Ofertă concesiune: ${N(deal.c)}`);
  st.C.push({id:++st.id,dir:'o',c:deal.c,k:deal.k,n:compName(s.me+deal.c+deal.k+st.id,deal.k),ty,sh:TY[ty].shOut,t0:num(s.m),T,v,co:cost,sec:0,st:'bid',dm,pid:0});
  addLog(st,s,`Ofertă depusă: ${lc(resName(deal.k))}, ${N(deal.c)}.`);
  return`Ofertă depusă pentru ${lc(resName(deal.k))} (${N(deal.c)}). Concurezi cu alți cumpărători; rezultatul vine în ${dateOf(dm)}.`;
};

const ownUnusedDeposits=(s:GameState)=>{
  const used=new Set(ro(s).C.filter(x=>x.dir==='i').map(x=>x.k));
  const L=countryRes(s,s.me).filter(x=>!used.has(x.k)).map(x=>x.k);
  for(const k of Object.keys(INFRA))if(!used.has(k))L.push(k);
  return L;
};

export const grantWhy=(s:GameState,o:BidAsk)=>{
  if(s?.op)return OPP;
  const c=o?.c,k=o?.k;
  if(!validId(s,c))return'Alege o țară parteneră activă.';
  if(hasWar(s,s.me,c))return'Sunteți în război.';
  if(hasSan(s,s.me,c))return'Sancțiunile blochează concesiunea.';
  if(!k||!(INFRA[k]||Z?.RS?.[k]))return'Alege un zăcământ sau obiectiv strategic valid.';
  const st=ro(s);
  if(st.C.length>=MAX_C)return`Ai ajuns la limita de ${MAX_C} concesiuni.`;
  if(st.C.some(x=>x.dir==='i'&&x.k===k))return'Acest zăcământ sau obiectiv este deja concesionat.';
  if(!INFRA[k]&&!ownUnusedDeposits(s).includes(k))return'Zăcământul nu este disponibil pentru concesiune.';
  if(num(s.pc)<3)return'Ai nevoie de 3 capital politic.';
  if(freeSafe(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  return'';
};

export const grant=(s:GameState,o:BidAsk)=>{
  const w=grantWhy(s,o);if(w)return w;
  const st=ensure(s),gd=gdOf(s),ty=TY[o.ty!]?o.ty!:'conc';
  const T=clamp(Math.round(num(o.T,180)),36,360);
  const info=INFRA[o.k]?{val:gd*.006}:resInfo(s,s.me,o.k);
  const v=r3(clamp(num(info?.val,gd*.004)*.24,gd*.0015,gd*.012));
  const bonus=r3(clamp(v*.55,gd*.0008,gd*.008));
  s.pc=clamp(num(s.pc)-3,0,100);
  s.ag=num(s.ag)+1;
  G.earn(s,bonus,'adm',`Bonus concesiune: ${lc(resName(o.k))}`);
  st.C.push({id:++st.id,dir:'i',c:o.c,k:o.k,n:compName(o.c+o.k+st.id,o.k),ty,sh:TY[ty].shIn,t0:num(s.m),T,v,sec:0,st:'act',dm:0,pid:0});
  relAdd(s,o.c,7,`Concesiune acordată: ${lc(resName(o.k))}`);
  addLr(s,o.c,4);
  G.mood(s,{ant:1.8,nat:-1.5,mun:.8});
  addLog(st,s,`Concesiune acordată (${N(o.c)}): ${lc(resName(o.k))}, bonus ${M(bonus)}.`);
  G.news(s,`Concesiune semnată: ${resName(o.k)}`,`Partener din ${N(o.c)}, pe ${nrA(Math.round(T/12))}. Bonus la semnare: ${M(bonus)}.`,{me:1,c:o.c});
  return`Concesiune acordată către ${N(o.c)}. Ai încasat ${M(bonus)} în fond; cota statului este ${pc(TY[ty].shIn,0)}.`;
};

export const endConcWhy=(s:GameState,id:number|string)=>{
  if(s?.op)return OPP;
  if(!ro(s).C.some(x=>x.id===Number(id)))return'Concesiunea nu mai există.';
  if(num(s.pc)<3)return'Ai nevoie de 3 capital politic.';
  return'';
};

export const endConc=(s:GameState,id:number|string)=>{
  const w=endConcWhy(s,id);if(w)return w;
  const st=ensure(s),i=st.C.findIndex(x=>x.id===Number(id)),x=st.C[i];
  s.pc=clamp(num(s.pc)-3,0,100);
  const fee=x.dir==='i'?r3(x.v*.35):0;
  if(fee>0)G.pay(s,fee,'adm',`Reziliere concesiune: ${x.n}`);
  st.C.splice(i,1);
  relAdd(s,x.c,x.dir==='i'?-10:-4,`Concesiune încheiată înainte de termen`);
  addLr(s,x.c,-6);
  addLog(st,s,`Concesiune încheiată: ${x.n} (${N(x.c)}).`);
  return x.dir==='i'
    ?`Ai încheiat concesiunea cu ${N(x.c)}. Cost de arbitraj: ${M(fee)}.`
    :`Ai retras concesiunea externă din ${N(x.c)}.`;
};

// ---------- efecte (PURE) ----------
export const eff=(s:GameState)=>{
  const st=ro(s);
  const actP=st.P.filter(p=>p.st==='act'||p.st==='inq');
  const actC=st.C.filter(x=>x.st==='act');
  const chN=Object.keys(st.ch).length;
  if(!actP.length&&!actC.length&&!chN){
    return{g:0,st:0,inf:0,exp:0,rev:0,corr:0,lib:0,m:{all:0,nat:0,ant:0,cla:0}};
  }
  const gd=gdOf(s);
  let rev=0,g=0,stb=0,corr=0,mAll=0,mNat=0,mAnt=0,mCla=0;
  for(const x of actC){
    const pct=num(x.v)/gd*100;
    if(x.dir==='o'){
      rev+=pct*(num(x.sh)/100)*.38;
      g+=pct*.03;
    }else{
      rev-=pct*((100-num(x.sh))/100)*.18;
      g+=pct*.04;
      mNat-=.06;
      mAnt+=.05;
    }
  }
  for(const p of actP){
    if(p.st==='inq'){stb-=.8;mAll-=.2;mCla-=.15;continue}
    if(p.sec&&p.per)corr+=1.2;
    if(p.g==='tehn')g+=.04;
    if(p.k==='baza'){rev+=.06;if(p.sec)stb-=.15}
    if(p.k==='mina'&&!actC.some(x=>x.pid===p.id))rev-=.05;
  }
  return{
    g:r3(clamp(g,-.15,.15)),
    st:r3(clamp(stb,-1.5,1.5)),
    inf:0,
    exp:0,
    rev:r3(clamp(rev,-.8,.8)),
    corr:r2(clamp(corr,0,2)),
    lib:0,
    m:{
      all:r2(clamp(mAll,-.4,.4)),
      nat:r2(clamp(mNat,-.4,.4)),
      ant:r2(clamp(mAnt,-.4,.4)),
      cla:r2(clamp(mCla,-.4,.4))
    }
  };
};

export const aiEff=(s:GameState,id:Id)=>{
  const list=s?.k13?.C;
  if(!Array.isArray(list)||!list.length||!validId(s,id))return{g:0,st:0};
  const hg=cGdp(s,id);
  let vOut=0,hasIn=0;
  for(const x of list){
    if(x.st!=='act'||x.c!==id)continue;
    if(x.dir==='o')vOut+=num(x.v);
    else hasIn=1;
  }
  if(!vOut&&!hasIn)return{g:0,st:0};
  const ratio=vOut/hg*100;
  return{
    g:r3(clamp(ratio*.12+(hasIn?.02:0),0,.25)),
    st:r3(clamp(ratio*.2,0,.5))
  };
};

// ---------- pasul lunar ----------
const pickOffer=(s:GameState,st:PactState)=>{
  if(s.op||!Array.isArray(s.q)||s.q.length>=1||st.P.length>=MAX_P||st.of.length>=MAX_OF)return;
  if(num(st.cd.of,0)>num(s.m))return;
  const nearEl=isElSafe(s)&&elInSafe(s)>=1&&elInSafe(s)<=10;
  const pTry=nearEl?.11:.035;
  if(rnd(s)>pTry)return;
  const cands:[Id,number][]=[];
  for(const id of IDS){
    if(!validId(s,id)||hasWar(s,s.me,id)||hasSan(s,s.me,id))continue;
    const rl=rel(s,s.me,id);
    if(rl<-35)continue;
    const w=aiW(s,id),g=cGdp(s,id);
    const wt=(g>300?1.8:g>80?1:.45)*(near(s.me,id)?1.6:1)*(1+clamp((rl+20)/100,0,1))*(isRival(s,id,s.me)?0.25:1);
    if(wt>.2)cands.push([id,wt]);
  }
  if(!cands.length)return;
  let r=rnd(s)*sum(cands,x=>x[1]),c=cands[0][0];
  for(const[id,wt]of cands)if((r-=wt)<0){c=id;break}
  let give='vot',get='bani',per=0;
  if(nearEl&&!st.cd.key0){
    give='mina';get='alegeri';per=1;st.cd.key0=1;
  }else{
    const w=aiW(s,c),pairs=[['mina','bani'],['baza','tehn'],['vot','bani'],['neutr','arme'],['mina','tehn']];
    if(w?.v?.some((v:Id)=>rel(s,s.me,v)>-20))pairs.push(['baza','arme'],['neutr','bani']);
    [give,get]=pick(s,pairs);
  }
  const t=pactDur(give,get),id=++st.id;
  st.of.push({id,c,k:give,g:get,t,sec:1,per,m0:num(s.m),dl:num(s.m)+3});
  st.cd.of=num(s.m)+22+Math.floor(rnd(s)*8);
  s.q.push({k:'koferta',id,c,give,get,t,sec:1,per});
};

const tryProxy=(s:GameState,st:PactState)=>{
  if(s.op||!Array.isArray(s.q)||s.q.length>=1||num(st.cd.px,0)>num(s.m))return;
  if(rnd(s)>.025)return;
  const big=IDS.filter(i=>validId(s,i)&&cGdp(s,i)>250&&(aiW(s,i)?.v?.length||0)>0);
  if(!big.length)return;
  const A_=pick(s,big),rv=(aiW(s,A_)?.v||[]).filter((v:Id)=>validId(s,v)&&v!==A_);
  if(!rv.length)return;
  const B_=pick(s,rv);
  const thr=IDS.filter(i=>validId(s,i)&&i!==A_&&i!==B_&&devOf(i)<62&&cSt(s,i)<58&&!hasWar(s,s.me,i));
  if(!thr.length)return;
  const T_=pick(s,thr);
  st.cd.px=num(s.m)+16;
  s.q.push({k:'kproxy',A:A_,B:B_,T:T_});
};

export const step=(s:GameState)=>{
  if(!s||isDead(s,s.me))return;
  const st=ensure(s),m=num(s.m);
  // pierderea puterii: noul guvern poate dezvălui acorduri secrete
  const nowOp=s.op?1:0;
  if(nowOp&&!st.op0){
    let rev=0;
    for(const p of st.P.slice()){
      if(p.sec&&p.st==='act'&&rev<2&&rnd(s)<.5){force(s,p.id);rev++}
    }
  }
  st.op0=nowOp;

  // expirarea ofertelor
  st.of=st.of.filter(o=>m<num(o.dl,m+1));

  // schimbarea conducerii în străinătate (reset lrel la 0) + discuții din talk.js
  for(const id of IDS){
    if(!validId(s,id))continue;
    const tracked=st.lr[id]!=null||st.ch[id]!=null||st.P.some(p=>p.c===id)||st.C.some(x=>x.c===id)||cGdp(s,id)>500;
    if(tracked){
      const sig=leadSig(s,id);
      if(st.ld[id]==null)st.ld[id]=sig;
      else if(st.ld[id]!==sig){
        st.ld[id]=sig;
        st.lr[id]=r1(clamp(-baseLr(s,id),-180,180));
      }
    }else if(aiW(s,id)?.y===m&&st.lr[id]!=null){
      st.lr[id]=r1(clamp(-baseLr(s,id),-180,180));
    }
    if(s.tk?.[id]?.last===m)addLr(s,id,2);
  }

  // canale discrete: recuperare ușoară + risc mic de dezvăluire
  for(const id of Object.keys(st.ch)){
    if(!validId(s,id)){delete st.ch[id];continue}
    const lv=st.ch[id];
    if(rel(s,s.me,id)<60)relAdd(s,id,lv>=2?.45:.3,'Canal discret activ');
    if(!s.op&&s.q.length<1&&num(st.cd.cn,0)<=m){
      const pCh=(hasWar(s,s.me,id)||hasSan(s,s.me,id)?.009:.004)*lv;
      if(rnd(s)<pCh){
        st.cd.cn=m+24;
        s.q.push({k:'kcanal',c:id});
      }
    }
  }

  // acorduri: expirare și dezvăluiri
  const secList=st.P.filter(p=>p.sec&&p.st==='act');
  for(const p of st.P.slice()){
    if(isDead(s,p.c)||m>=p.m0+p.t){
      st.P.splice(st.P.indexOf(p),1);
      continue;
    }
    if(p.st==='inq'&&!s.op&&s.q.length<1&&num(st.cd.an,0)<=m){
      st.cd.an=m+18;
      s.q.push({k:'kanul',id:p.id,c:p.c,give:p.k,get:p.g,per:p.per});
    }
  }
  if(secList.length&&!s.op&&s.q.length<1&&num(st.cd.lk,0)<=m){
    const yr=leakYr(s);
    const pMon=1-Math.pow(1-clamp(yr,0,85)/100,1/12);
    const keyStory=secList.find(p=>p.k==='mina'&&p.g==='alegeri'&&m-p.m0>=18);
    const extra=keyStory?.012:0;
    if(rnd(s)<pMon+extra){
      const picked=keyStory||secList.slice().sort((a,b)=>(b.per-a.per)||(a.m0-b.m0))[0];
      picked.sec=0;picked.lk=1;picked.pub=1;picked.st='inq';
      for(const x of st.C)if(x.pid===picked.id)x.sec=0;
      st.cd.lk=m+16;
      st.cd.an=m+2;
      try{IT?.reveal?.(s,{k:'pact',c:picked.c,t:`Acord dezvăluit: ${N(picked.c)}`})}catch{}
      s.q.push({k:'kleak',id:picked.id,c:picked.c,give:picked.k,get:picked.g,per:picked.per});
    }
  }

  // concesiuni: licitații în așteptare, expirări și riscuri
  for(const x of st.C.slice()){
    if(isDead(s,x.c)){
      st.C.splice(st.C.indexOf(x),1);
      addLog(st,s,`Concesiune pierdută: ${x.n} (stat dispărut).`);
      continue;
    }
    if(x.st==='bid'){
      if(m<x.dm)continue;
      const rl=rel(s,s.me,x.c),lr=lrel(s,x.c);
      const winP=clamp(.45+rl*.004+lr*.003+(extSk(s)-50)*.0025-(concRisk(s,x.c)-45)*.002,.15,.9);
      if(rnd(s)<winP){
        x.st='act';x.t0=m;
        relAdd(s,x.c,5,`Concesiune câștigată: ${lc(resName(x.k))}`);
        addLog(st,s,`Licitație câștigată: ${x.n} (${N(x.c)}).`);
        G.news(s,`Concesiune câștigată: ${N(x.c)}`,`${resName(x.k)}, venit estimat ${M(r3(x.v*x.sh/100*.38))} pe an.`,{me:1,c:x.c});
      }else{
        const refund=r3(num(x.co,x.v*.5)*.92);
        G.earn(s,refund,'adm',`Garanție returnată: ${N(x.c)}`);
        st.C.splice(st.C.indexOf(x),1);
        addLog(st,s,`Licitație pierdută: ${N(x.c)} (${lc(resName(x.k))}).`);
        G.news(s,`Licitație pierdută: ${N(x.c)}`,`Alt cumpărător a oferit mai mult pentru ${lc(resName(x.k))}. Garanția (${M(refund)}) se întoarce.`,{me:1,c:x.c});
      }
      continue;
    }
    if(m>=x.t0+x.T){
      st.C.splice(st.C.indexOf(x),1);
      G.news(s,`Concesiune încheiată la termen: ${x.n}`,`${N(x.c)}: contractul pentru ${lc(resName(x.k))} a expirat.`,{me:1,c:x.c});
      continue;
    }
    if(x.dir==='o'&&x.st==='act'&&!s.op&&s.q.length<1&&num(st.cd.cc,0)<=m){
      const rk=concRisk(s,x.c),newGov=aiW(s,x.c)?.y===m;
      const pEv=newGov?.14:(rk>58?.018:.004);
      if(rnd(s)<pEv){
        st.cd.cc=m+18;
        s.q.push({k:'kconc',id:x.id,c:x.c,kn:resName(x.k),mode:hasWar(s,x.c)?'war':newGov?'gov':'sh'});
      }
    }
  }

  pickOffer(s,st);
  tryProxy(s,st);
};

// ---------- evenimente decizionale ----------
export const EVS:Record<string,Ev>={
  koferta:(s:GameState,q:any)=>{
    if(!validId(s,q?.c)||!KP[q?.give]||!KP[q?.get])return null;
    const c=q.c,k=q.give,g=q.get,sec=q.sec?1:0,per=q.per?1:0;
    const dropOf=()=>{if(s.k13?.of)s.k13.of=s.k13.of.filter(o=>o.id!==q.id)};
    const tTxt=Math.round(num(q.t,pactDur(k,g))/12);
    const {gain,cost}=pactGainCostText(s,c,k,g,1);
    return{
      t:`Ofertă discretă: ${N(c)}`,
      b:`Un intermediar venit din ${N(c)} propune o înțelegere pe ${nrA(+tTxt||1)}. Oferă: ${lc(KP[g].n)}. Cere: ${lc(KP[k].n)}.`,
      r:'ext',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Accepți în secret',`${gain}; cost: ${lc(cost)}. Creează risc de dezvăluire`,()=>{
          dropOf();const st=ensure(s);
          const p:SecretPact={id:++st.id,c,k,g,m0:num(s.m),t:num(q.t,pactDur(k,g)),sec:1,per,lk:0,pub:0,st:'act'};
          st.P.push(p);applyPactStart(s,st,p);
          return`Acordul secret cu guvernul din ${N(c)} a fost semnat. Documentul rămâne departe de parlament.`;
        }],
        ['Accepți public, prin parlament','Câștig mai mic, fără expunere și fără risc de scandal',()=>{
          dropOf();const st=ensure(s);
          const p:SecretPact={id:++st.id,c,k,g,m0:num(s.m),t:num(q.t,pactDur(k,g)),sec:0,per:0,lk:0,pub:1,st:'act'};
          st.P.push(p);applyPactStart(s,st,p);
          return`Acordul cu ${N(c)} trece prin procedura publică. Câștigul e mai modest, dar nimic nu rămâne ascuns.`;
        }],
        ['Refuzi oferta','Relația scade puțin, fără obligații viitoare',()=>{
          dropOf();ensure(s);addLr(s,c,-3);relAdd(s,c,-2,'Ofertă refuzată');
          return`Ai respins propunerea venită din ${N(c)}. Relația dintre birouri scade cu 3 puncte.`;
        }]
      ]
    };
  },

  kleak:(s:GameState,q:any)=>{
    if(!validId(s,q?.c)||!KP[q?.give]||!KP[q?.get])return null;
    const c=q.c,k=q.give,g=q.get,per=q.per?1:0;
    const markInq=()=>{const st=ensure(s),p=st.P.find(x=>x.id===Number(q.id));if(p){p.sec=0;p.lk=1;p.pub=1;p.st='inq'}st.cd.an=num(s.m)+2};
    return{
      t:`Dezvăluire: acord cu ${N(c)}`,
      b:`Presa a publicat fragmente dintr-un acord confidențial cu guvernul din ${N(c)}. Au cerut: ${lc(KP[k].n)}. Au dat: ${lc(KP[g].n)}. ${per?'Opoziția cere anchetă parlamentară.':'Se cer explicații publice.'}`,
      r:'jus',
      a:{teh:0,pop:1,dur:2},
      o:[
        ['Recunoști și deschizi anchetă','Scădere imediată a încrederii, dosarul merge în parlament',()=>{
          markInq();G.mood(s,{all:-3.5,cla:-2});G.me(s).st=clamp(num(G.me(s).st,50)-2);
          G.news(s,`Anchetă parlamentară: acordul cu ${N(c)}`,`Documentele au fost trimise comisiei.`,{me:1,big:1,c});
          return`Ai confirmat acordul și ai cerut o anchetă parlamentară. Stabilitatea scade cu 2 puncte.`;
        }],
        ['Negi detaliile și trimiți acte la verificare','Impact mai mic acum, tensiuni cu partenerul extern',()=>{
          markInq();s.pc=clamp(num(s.pc)-4,0,100);G.mood(s,{all:-2});relAdd(s,c,-5,'Negare după dezvăluire');
          G.me(s).st=clamp(num(G.me(s).st,50)-1);
          return`Ai contestat fragmentele publicate. Capitalul politic scade cu 4 puncte, iar dosarul rămâne deschis.`;
        }],
        ['Limitezi dezbaterea publică','Proteste mai mari și risc nou de expunere',()=>{
          markInq();G.mood(s,{all:-3,cla:-5,tin:-5});G.me(s).st=clamp(num(G.me(s).st,50)-3);
          try{UB?.addExp?.(s,'pact',12,{t:`Tentativă de blocare a dezvăluirilor: ${N(c)}`,c,m0:num(s.m)})}catch{}
          return`Încercarea de a reduce dezbaterea amplifică protestele. Stabilitatea scade cu 3 puncte.`;
        }]
      ]
    };
  },

  kanul:(s:GameState,q:any)=>{
    if(!validId(s,q?.c))return null;
    const c=q.c,st=ro(s),p=st.P.find(x=>x.id===Number(q.id));
    if(!p)return null;
    const linked=st.C.filter(x=>x.pid===p.id);
    const arb=r3(Math.max(gdOf(s)*.0015,sum(linked,x=>x.v)*.35));
    return{
      t:`Cerere de anulare: ${N(c)}`,
      b:`După anchetă, strada și parlamentul cer anularea acordului cu ${N(c)} (${lc(KP[p.k].n)}). Arbitrajul internațional este estimat la ${M(arb)}.`,
      r:'ext',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Anulezi acordul',`Cost ${M(arb)}, relația scade, tensiunea internă se calmează`,()=>{
          const st2=ensure(s),px=st2.P.find(x=>x.id===Number(q.id));
          if(px){st2.P=st2.P.filter(x=>x!==px)}
          st2.C=st2.C.filter(x=>x.pid!==Number(q.id));
          G.pay(s,arb,'adm',`Arbitraj anulare: ${N(c)}`);
          relAdd(s,c,-18,'Anulare după scandal');addLr(s,c,-22);
          G.mood(s,{all:2.5,nat:3});G.me(s).st=clamp(num(G.me(s).st,50)+1.5);
          G.news(s,`Acord anulat: ${N(c)}`,`Cost de arbitraj: ${M(arb)}. Relația se răcește puternic.`,{me:1,big:1,c});
          return`Ai anulat acordul. Arbitrajul costă ${M(arb)}, iar relația cu ${N(c)} coboară cu 18 puncte.`;
        }],
        ['Renegociezi în public',`Cost ${M(r3(arb*.35))}, cota statului crește cu 12%`,()=>{
          const st2=ensure(s),px=st2.P.find(x=>x.id===Number(q.id));
          if(px){px.st='act';px.sec=0;px.per=0;px.pub=1}
          for(const x of st2.C)if(x.pid===Number(q.id)){x.sec=0;if(x.dir==='i')x.sh=r1(clamp(x.sh+12,5,90))}
          G.pay(s,r3(arb*.35),'adm',`Renegociere publică: ${N(c)}`);
          relAdd(s,c,-6,'Renegociere publică');G.mood(s,{all:.5,nat:-1});
          return`Acordul rămâne public cu condiții refăcute. Cost: ${M(r3(arb*.35))}.`;
        }],
        ['Menții acordul','Fără arbitraj, dar nemulțumire internă puternică',()=>{
          const st2=ensure(s),px=st2.P.find(x=>x.id===Number(q.id));
          if(px){px.st='act';px.sec=0;px.pub=1}
          s.pc=clamp(num(s.pc)-5,0,100);relAdd(s,c,4,'Acord menținut');
          G.mood(s,{all:-5,nat:-4});G.me(s).st=clamp(num(G.me(s).st,50)-4);
          return`Ai păstrat acordul în vigoare. Scapi de arbitraj, dar stabilitatea scade cu 4 puncte.`;
        }]
      ]
    };
  },

  kcanal:(s:GameState,q:any)=>{
    if(!validId(s,q?.c)||!chan(s,q.c))return null;
    const c=q.c;
    return{
      t:`Canal discret expus: ${N(c)}`,
      b:`Un reporter a aflat despre întâlnirile discrete purtate cu trimiși din ${N(c)}. Relația oficială este ${nf(rel(s,s.me,c))}.`,
      r:'ext',
      a:{teh:0,dur:1,pop:2},
      o:[
        ['Îl treci în format oficial','Fără secret, ușoară scădere la conservatori',()=>{
          const st=ensure(s);delete st.ch[c];relAdd(s,c,3,'Canal trecut în format oficial');G.mood(s,{nat:-2,cla:1});
          return`Ai confirmat contactele cu ${N(c)} și le-ai trecut la nivel diplomatic oficial.`;
        }],
        ['Închizi canalul imediat','Oprește scandalul, dar răcește discuțiile',()=>{
          const st=ensure(s);delete st.ch[c];relAdd(s,c,-5,'Canal închis brusc');addLr(s,c,-7);
          return`Canalul discret cu ${N(c)} a fost rupt. Legătura dintre birouri scade cu 7 puncte.`;
        }],
        ['Păstrezi legătura sub altă formă','Menține dialogul, dar crește riscul de expunere',()=>{
          const st=ensure(s);st.ch[c]=1;G.mood(s,{all:-1.5});
          try{UB?.addExp?.(s,'pact',6,{t:`Continuarea contactelor discrete cu ${N(c)}`,c,m0:num(s.m)})}catch{}
          return`Canalul coboară la un nivel mai redus, însă discuțiile continuă departe de camere.`;
        }]
      ]
    };
  },

  kconc:(s:GameState,q:any)=>{
    const x=ro(s).C.find(i=>i.id===Number(q?.id)&&i.dir==='o');
    if(!x||!validId(s,x.c))return null;
    const c=x.c,drop=14,fee=r3(x.v*.25);
    const reason=q.mode==='war'?'Luptele din regiune au blocat exploatarea':q.mode==='gov'?'Noul guvern cere revizuirea contractului':'Guvernul gazdă cere o cotă mai mare din venituri';
    return{
      t:`Concesiune contestată: ${N(c)}`,
      b:`${reason} la ${x.n} (${lc(resName(x.k))}). Partea ta actuală este ${pc(x.sh,0)}.`,
      r:'eco',
      a:{teh:0,dur:1,pop:2},
      o:[
        ['Accepți o cotă mai mică',`Partea ta scade cu ${drop} pp, contractul continuă`,()=>{
          const st=ensure(s),cx=st.C.find(i=>i.id===Number(q.id));
          if(cx)cx.sh=r1(clamp(cx.sh-drop,15,90));
          relAdd(s,c,3,'Renegociere concesiune');
          return`Ai cedat ${drop} puncte procentuale din cotă. Exploatarea continuă în ${N(c)}.`;
        }],
        ['Mergi la arbitraj',`Cost ${M(fee)}, păstrezi șansele de a salva contractul`,()=>{
          G.pay(s,fee,'adm',`Arbitraj concesiune: ${N(c)}`);
          relAdd(s,c,-10,'Litigiu concesiune');
          const st=ensure(s),cx=st.C.find(i=>i.id===Number(q.id));
          if(rnd(s)<.58)return`Arbitrajul menține contractul pentru ${x.n}. Cost: ${M(fee)}.`;
          if(cx)st.C=st.C.filter(i=>i!==cx);
          return`Arbitrajul a fost pierdut. Concesiunea ${x.n} din ${N(c)} se închide.`;
        }],
        ['Renunți și retragi investiția',`Recuperezi ${M(r3(x.v*.22))}, contractul se închide`,()=>{
          const st=ensure(s),rec=r3(x.v*.22);
          st.C=st.C.filter(i=>i.id!==Number(q.id));
          G.earn(s,rec,'adm',`Retragere concesiune: ${N(c)}`);
          relAdd(s,c,-6,'Retragere concesiune');
          return`Ai retras echipa din ${N(c)} și ai recuperat ${M(rec)}.`;
        }]
      ]
    };
  },

  kproxy:(s:GameState,q:any)=>{
    if(!validId(s,q?.A)||!validId(s,q?.B)||!validId(s,q?.T))return null;
    const A_=q.A,B_=q.B,T_=q.T,u=unitSafe(s),cost=r3(u*1.5);
    return{
      t:`Rivali în ${N(T_)}`,
      b:`Guvernele din ${N(A_)} și ${N(B_)} concurează pentru influență în ${N(T_)}. Ambele îți cer sprijinul.`,
      r:'ext',
      a:{dur:0,teh:2,pop:3},
      o:[
        [`Sprijini: ${N(A_)}`,`Cost ${M(cost)}, relația cu ${N(A_)} crește, cu ${N(B_)} scade`,()=>{
          G.pay(s,cost,'adm',`Sprijin regional: ${N(A_)}`);
          relAdd(s,A_,9,`Sprijin în disputa din ${N(T_)}`);relAdd(s,B_,-8,`Ai susținut rivalul: ${N(A_)}`);relAdd(s,T_,3,'Sprijin regional');addLr(s,A_,5);
          return`Ai susținut poziția venită din ${N(A_)}. Cost: ${M(cost)}.`;
        }],
        [`Sprijini: ${N(B_)}`,`Cost ${M(cost)}, relația cu ${N(B_)} crește, cu ${N(A_)} scade`,()=>{
          G.pay(s,cost,'adm',`Sprijin regional: ${N(B_)}`);
          relAdd(s,B_,9,`Sprijin în disputa din ${N(T_)}`);relAdd(s,A_,-8,`Ai susținut rivalul: ${N(B_)}`);relAdd(s,T_,3,'Sprijin regional');addLr(s,B_,5);
          return`Ai susținut poziția venită din ${N(B_)}. Cost: ${M(cost)}.`;
        }],
        ['Propui o mediere','Consumă 3 capital politic și o săptămână',()=>{
          s.pc=clamp(num(s.pc)-3,0,100);s.ag=Math.min(4,num(s.ag)+1);
          relAdd(s,A_,3,'Mediere regională');relAdd(s,B_,3,'Mediere regională');relAdd(s,T_,5,'Mediere regională');
          s.C[T_].st=clamp(cSt(s,T_)+3);
          return`Ai adus părțile la discuții despre ${N(T_)}. Stabilitatea locală crește ușor.`;
        }],
        ['Rămâi deoparte','Fără cost, ambele capitale rămân ușor nemulțumite',()=>{
          relAdd(s,A_,-2,'Neutralitate în dispută');relAdd(s,B_,-2,'Neutralitate în dispută');
          return`Nu te-ai implicat în competiția pentru ${N(T_)}.`;
        }]
      ]
    };
  }
};

// ---------- vedere și indiciu (PURE) ----------
export const view=(s:GameState)=>{
  const st=ro(s);
  const relList=IDS.filter(id=>validId(s,id)).map(id=>{
    const r=rel(s,s.me,id),lr=lrel(s,id),ch=chan(s,id);
    const has=st.P.some(p=>p.c===id)||st.C.some(x=>x.c===id)||ch>0||st.lr[id]!=null;
    const sc=(has?400:0)+Math.log10(1+cGdp(s,id))*40+(near(s.me,id)?35:0)+Math.abs(r)*.4;
    return{c:id,n:N(id),v:lr,x:`${lrWord(lr)} (${nf(lr)})`,rel:r,ch,_sc:sc};
  }).sort((a,b)=>b._sc-a._sc).slice(0,12).map(({_sc,...rest})=>rest);

  const chList=Object.keys(st.ch).filter(id=>validId(s,id)).map(id=>({
    c:id,n:N(id),lv:st.ch[id],rel:rel(s,s.me,id),lr:lrel(s,id)
  }));

  const pList=pacts(s).map(p=>({
    id:p.id,c:p.c,n:p.n,k:p.k,g:p.g,gt:p.get,kt:p.give,left:p.left,sec:p.sec,per:p.per,st:p.st
  }));

  const cAll=conc(s);
  return{
    lead:relList,
    chan:chList,
    pacts:pList,
    off:st.of.map(o=>({id:o.id,c:o.c,n:N(o.c),k:o.k,g:o.g,kt:KP[o.k]?.n||o.k,gt:KP[o.g]?.n||o.g,t:o.t,sec:o.sec?1:0,per:o.per?1:0,dl:o.dl})),
    conc:{in:cAll.filter(x=>x.dir==='i'),out:cAll.filter(x=>x.dir==='o')},
    deals:deals(s),
    leak:leakYr(s),
    lg:st.lg.slice()
  };
};

export const hint=(s:GameState)=>{
  const st=ro(s);
  if(st.P.some(p=>p.st==='inq'))return'Un acord dezvăluit se află în anchetă parlamentară și cere o decizie.';
  const lk=leakYr(s),secN=st.P.filter(p=>p.sec&&p.st==='act').length;
  if(secN>0&&lk>=25)return`Ai ${secN} acorduri secrete active, cu risc de dezvăluire de ${pc(lk,0)} pe an.`;
  if(st.of.length)return`Există o ofertă diplomatică în așteptare: ${N(st.of[0].c)}.`;
  const chN=Object.keys(st.ch).length;
  if(chN>0)return`${chN===1?'Un canal discret activ':`${chN} canale discrete active`} mențin dialogul deschis.`;
  if(st.C.length)return`Urmărești ${st.C.length} concesiuni active sau în licitație.`;
  return'Niciun acord secret în vigoare. Poți folosi telefoanele directe, canalele discrete sau piața de concesiuni.';
};
