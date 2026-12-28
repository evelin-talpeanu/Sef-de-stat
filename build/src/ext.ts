// MODUL ext.js
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,rel,addRel,why,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as SC from './sec';
import * as Z from './res';
import * as SF from './compst';
import * as FI from './firme';
import type {GameState,Id,Nums,Ev,Mine,AiGoal,AiGov,Queued,ExtItem,ExtState,ExtSt} from './types';
/** Ce alege jucătorul pentru o investiție: sectorul, țara, cine o face, mărimea, partea */
interface ExtAsk{k:string;id:Id;own?:string;z?:number;sh?:number;sid?:number|string|null}
/** O companie de stat sau privată, cât citește modulul din ea */
interface Firm{id:number|string;n:string;k:string;v:number;fo?:unknown}
interface StFirm{id:number|string;n:string;k:string|string[];md?:string}

export const OW=['Permis','Cu aprobare','Interzis'];

const lcS=(x:string)=>x.replace(/^./,c=>c.toLowerCase());
const KP=['agr','hra','min','raf','cur','met','mas','elc','bun','con','tra','srv'];
const MAX_L=24;
const MAX_LG=10;
const EV_CD=4;
const OPP='Asta decide guvernul.';
const ST_N:Record<string,string>={pend:'Așteaptă răspuns',bld:'În construcție',act:'Activă',frz:'Blocată',arb:'În arbitraj'};
const RK_N:Record<string,string>={war:'război',san:'sancțiuni',cup:'lovitură de stat',nat:'presiune de naționalizare'};
const STRAT=new Set(['min','cur','elc','raf']);
const AGRI_BEST=new Set(['USA','BRA','ARG','UKR','FRA','POL','ROU','HUN','IND','CHN','RUS','CAN','AUS','THA','VNM','IDN','TUR','ESP','ITA','DEU','NLD','DNK','NZL','URY','PRY','MEX','ZAF','KAZ','PAK','GBR','BGR','SRB','COL','PHL','GHA','CIV','KEN','ETH','MYS']);
const ARID=new Set(['SAU','ARE','QAT','KWT','BHR','OMN','EGY','LBY','DZA','MRT','MLI','NER','TCD','YEM','JOR','NAM','BWA','TKM','UZB','MNG','ISL','NOR','FIN','SWE','SGP','MLT','MCO']);
const ELC_HUB=new Set(['TWN','KOR','JPN','CHN','USA','DEU','NLD','SGP','MYS','VNM','IND','MEX','POL','CZE','HUN','ROU','IRL','ISR','FIN','SWE','GBR','FRA','THA','PHL','IDN']);
const TRA_HUB=new Set(['ESP','FRA','ITA','GRC','TUR','THA','MEX','ARE','SGP','NLD','DEU','USA','CHN','JPN','GBR','HRV','PRT','EGY','MAR','POL','AUT','BEL']);
const SRV_HUB=new Set(['IND','ROU','POL','PHL','UKR','EST','IRL','SGP','CHE','LUX','GBR','USA','DEU','NLD','FRA','CAN','AUS','JPN','ISR','SWE','DNK']);
const INV_POOL=['SAU','ARE','QAT','KWT','CHN','NOR','JPN','DEU','USA','KOR','FRA','GBR','NLD','CHE','SGP','CAN','ITA','ESP','AUT','SWE'];
const NAME_P=['Valera','Kestrel','Nordvik','Solmara','Tarcus','Calder','Borealis','Altera','Marenko','Rovira','Kaldor','Halvorn','Sorell','Talora','Darrow','Linden','Maris','Ostra','Pellon','Ravel','Selva','Tiber','Varen','Wester'];
const SEC_S:Record<string,string>={agr:'Agro',hra:'Alim',min:'Resurse',raf:'Chem',cur:'Power',met:'Metal',mas:'Mecanic',elc:'Circuite',bun:'Textil',con:'Construct',tra:'Logistica',srv:'Systems'};
const SEC_DEF:Record<string,string>={agr:'Agricultură',hra:'Alimente și băuturi',min:'Minerit, petrol și gaze',raf:'Rafinare, chimie și medicamente',cur:'Curent, căldură și apă',met:'Metale și materiale',mas:'Mașini și utilaje',elc:'Electronică și cipuri',bun:'Haine, mobilă și alte bunuri',con:'Construcții',tra:'Comerț, transport și turism',srv:'Finanțe, IT și servicii'};
const PROF_R:Nums={agr:.12,hra:.13,min:.19,raf:.15,cur:.13,met:.11,mas:.12,elc:.16,bun:.10,con:.11,tra:.12,srv:.18};
const Z_FAC=[.0008,.0016,.0028];
const Z_TM=[.85,1,1.25];
const RP_OK=[0,.5,1];

const nz0=(x:number)=>x===0?0:x;
const num=(x:any,fb=0):number=>Number.isFinite(x)?x:fb;
const r1=(x:number)=>nz0(Math.round(num(x)*10)/10);
const r2=(x:number)=>nz0(Math.round(num(x)*100)/100);
const r3=(x:number)=>nz0(Math.round(num(x)*1000)/1000);
const isK=(k:unknown):k is string=>typeof k==='string'&&KP.includes(k);
const secN=(k:string)=>SC?.SK?.[k]?.n||SEC_DEF[k]||k;
const isDead=(s:GameState)=>(id?:Id)=>!id||!D[id]||!s?.C?.[id]||!!s.C[id].dead;
const inEU=(s:GameState,id=s?.me)=>Boolean(id===s?.me&&G?.U?.inEU?G.U.inEU(s):(s?.bl?.UE?s.bl.UE.includes(id):G?.BL?.UE?.m?.includes(id)));
const hasWar=(s:GameState,a:Id,b?:Id)=>{try{return Boolean(s?.wars?.length&&G.atWar(s,a,b))}catch{return false}};
const hasSan=(s:GameState,a:Id,b:Id)=>Boolean(s?.san?.[a+'>'+b]||s?.san?.[b+'>'+a]);
const gdOf=(s:GameState)=>Math.max(.01,num(s?.C?.[s?.me]?.gdp,num(D[s?.me]?.gdp,.05)));
const cGdp=(s:GameState,id:Id)=>Math.max(.01,num(s?.C?.[id]?.gdp,num(D[id]?.gdp,.05)));
const cPop=(s:GameState,id:Id)=>Math.max(.01,num(s?.C?.[id]?.pop,num(D[id]?.pop,.01)));
const cSt=(s:GameState,id:Id)=>clamp(num(s?.C?.[id]?.st,50),0,100);
const cGr=(s:GameState,id:Id)=>num(s?.C?.[id]?.gr,num(D[id]?.gr,1.5));
const extSk=(s:GameState)=>{try{return clamp(num(G.min(s,'ext')?.sk,50),0,100)}catch{return 50}};
const citOf=(s:GameState)=>{const c=s?.C?.[s?.me] as Mine;return clamp(num(c?.rt?.cit,num(c?.rt0?.cit,20)),0,60)};
const cit0Of=(s:GameState)=>{const c=s?.C?.[s?.me] as Mine;return clamp(num(c?.rt0?.cit,20),0,60)};
const fgnOk=(s:GameState,k:string)=>{try{const v=FI?.fgn?.(s,k);return v==null?1:v?1:0}catch{return 1}};
const sfList=(s:GameState):StFirm[]=>{try{const l=SF?.list?.(s);return Array.isArray(l)?l:[]}catch{return[]}};
const sfGet=(s:GameState,id?:number|string|null):StFirm|null=>{if(!id)return null;try{const x=SF?.get?.(s,id);if(x)return x}catch{}return sfList(s).find(x=>x.id===id)||null};
const fiList=(s:GameState):Firm[]=>{try{const l=FI?.list?.(s);return Array.isArray(l)?l:[]}catch{return[]}};
const aiW=(s:GameState,id:Id):AiGov|null=>{if(!id||id===s?.me)return null;try{return s?.ai?.W?.[id]||null}catch{return null}};
const wInfo=(s:GameState,id:Id)=>{const w=aiW(s,id);return w||{d:num(D[id]?.debt,40),i:num(D[id]?.inf,3),b:num(D[id]?.bal,-2),o:'cen',v:[] as Id[],g:[] as AiGoal[],y:-24}};
const fSh=(x:ExtItem)=>x.dir==='i'?clamp(100-num(x.sh,0),0,100):clamp(num(x.sh,100),0,100);
const ourSh=(x:ExtItem)=>x.dir==='i'?clamp(num(x.sh,0),0,100):clamp(num(x.sh,100),0,100);
const actP=(x:ExtItem)=>x.st==='act'?Math.max(0,num(x.p)):0;
const curV=(s:GameState,x:ExtItem)=>x.dir==='o'?num(x.v)*ourSh(x)/100:num(x.v)*fSh(x)/100;
const logAdd=(st:ExtState,s:GameState,t:string)=>{st.lg.unshift({m:num(s.m),t:String(t||'')});if(st.lg.length>MAX_LG)st.lg.length=MAX_LG};
const relAdd=(s:GameState,id:Id,d:number,reason:string)=>{if(!id||id===s.me||Math.abs(d)<.01)return;const o=why(reason);addRel(s,s.me,id,d);why(o)};
const mkFn=(s:GameState,id:Id,k:string)=>{const p=pick(s,NAME_P),q=SEC_S[k]||'Group';return`${p} ${q}`};
const mkFnDet=(seed:string,k:string)=>{const i=Math.floor(hash(seed+'fn')*NAME_P.length);return`${NAME_P[i]} ${SEC_S[k]||'Group'}`};
const canEv=(s:GameState,st:ExtState)=>!s.op&&Array.isArray(s.q)&&s.q.length<1&&num(st.cd?.ev,0)<=num(s.m);
const pushEv=(s:GameState,st:ExtState,q:Queued)=>{s.q.push(q);st.cd.ev=num(s.m)+EV_CD};
const profitRate=(s:GameState,k:string,cid:Id)=>{const f=fit(s,k,cid),base=PROF_R[k]||.12,gr=cGr(s,cid);return clamp(base*(.45+f/90)*clamp(1+(gr-1.5)*.025,.8,1.2),.03,.32)};

const ow0Of=(s:GameState)=>{
  const id=s?.me,d=D[id]||{},eu=inEU(s,id),o:Nums={};
  for(const k of KP){
    let st=0;
    try{st=num(SC?.st0?.(id,k),0)}catch{st=k==='cur'?.45:k==='min'?.35:0}
    if(eu)o[k]=k==='min'||k==='cur'||(k==='raf'&&st>=.3)?1:0;
    else if(d.gov==='aut')o[k]=st>=.45?2:st>=.25?1:0;
    else if(d.gov==='dem')o[k]=(k==='min'||k==='cur')&&st>=.3?1:0;
    else o[k]=(k==='min'||k==='cur')&&st>=.4?2:st>=.2?1:0;
  }
  return o;
};

const stock0=(s:GameState)=>{
  const id=s?.me,d=D[id]||{},gdp=Math.max(.05,num(d.gdp,.05)),dv=devOf(id||IDS[0]),h=hash((id||'')+'e12');
  const closed=d.gov==='aut'&&['PRK','IRN','CUB','VEN'].includes(id)?.2:d.gov==='aut'?.55:1;
  const hub=new Set(['NLD','LUX','CHE','SGP','IRL','GBR','BEL','SWE','DNK']).has(id)?1.7:1;
  const oF=(dv>70?.28+h*.22:dv>40?.06+h*.12:.01+h*.04)*closed*hub;
  const iF=(dv>70?.26+h*.2:dv>40?.18+h*.18:.12+h*.15)*closed*Math.min(1.4,hub);
  return{out0:r3(gdp*oF),in0:r3(gdp*iF)};
};

const normItem=(x:any):ExtItem|null=>{
  if(!x||typeof x!=='object'||!isK(x.k)||!x.c||!D[x.c])return null;
  const dir=x.dir==='i'?'i':'o';
  const own=x.own==='st'?'st':'pr';
  const st=['pend','bld','act','frz','arb'].includes(x.st)?x.st:(num(x.t)>0?'bld':'act');
  const rp=r3(clamp(num(x.rp,dir==='o'?own==='st'?.5:.6:.65),0,1));
  return{
    id:Math.max(1,Math.round(num(x.id,1))),
    dir,
    c:x.c,
    k:x.k,
    own,
    fn:typeof x.fn==='string'&&x.fn?x.fn.slice(0,42):mkFnDet(x.c+x.k+x.id,x.k),
    sid:own==='st'&&x.sid!=null?x.sid:null,
    sh:r1(clamp(num(x.sh,dir==='o'?100:0),dir==='o'?25:0,100)),
    v:r3(Math.max(.0001,num(x.v,.01))),
    t:Math.max(0,Math.round(num(x.t,0))),
    T:Math.max(1,Math.round(num(x.T,12))),
    p:r3(Math.max(0,num(x.p,0))),
    rp,
    m0:Math.round(num(x.m0,0)),
    re:r3(clamp(num(x.re,1-rp),0,1)),
    st,
    dm:Math.round(num(x.dm,0)),
    at:Math.max(0,Math.round(num(x.at,0))),
    ct:r3(Math.max(0,num(x.ct,0))),
    loc:Math.max(0,Math.round(num(x.loc,0))),
    cf:num(x.cf,0)|0,
    nat:num(x.nat,0)|0,
    rk:typeof x.rk==='string'?x.rk:'',
    z:clamp(Math.round(num(x.z,1)),1,3)
  };
};

const ro=(s:GameState):ExtState=>{
  const e=s?.e12 as ExtState;
  if(e&&typeof e==='object'&&Array.isArray(e.L)&&e.ow&&e.ow0)return e;
  const o0=ow0Of(s),b=stock0(s);
  return{
    v:1,
    L:Array.isArray(e?.L)?e.L:[],
    id:num(e?.id,0),
    ow:e?.ow&&typeof e.ow==='object'?{...o0,...e.ow}:{...o0},
    ow0:e?.ow0&&typeof e.ow0==='object'?{...o0,...e.ow0}:{...o0},
    off:Array.isArray(e?.off)?e.off:[],
    cd:e?.cd&&typeof e.cd==='object'?e.cd:{},
    lg:Array.isArray(e?.lg)?e.lg:[],
    b0:r3(num(e?.b0,0)),
    in0:r3(num(e?.in0,b.in0)),
    out0:r3(num(e?.out0,b.out0)),
    fp:r2(clamp(num(e?.fp,0),0,45))
  };
};

export const ensure=(s:GameState):ExtState=>{
  const o0=ow0Of(s),b=stock0(s);
  const st=s.e12&&typeof s.e12==='object'?s.e12:(s.e12={} as ExtState);
  st.v=1;
  if(!Array.isArray(st.L))st.L=[];
  const clean:ExtItem[]=[];
  let mx=Math.max(0,Math.round(num(st.id,0)));
  for(const raw of st.L){
    const it=normItem(raw);
    if(!it)continue;
    if(it.id>mx)mx=it.id;
    clean.push(it);
    if(clean.length>=MAX_L)break;
  }
  st.L=clean;
  st.id=mx;
  if(!st.ow0||typeof st.ow0!=='object')st.ow0={...o0};
  if(!st.ow||typeof st.ow!=='object')st.ow={...st.ow0};
  for(const k of KP){
    const d0=clamp(Math.round(num(st.ow0[k],o0[k])),0,2);
    st.ow0[k]=d0;
    st.ow[k]=clamp(Math.round(num(st.ow[k],d0)),0,2);
  }
  if(!Array.isArray(st.off))st.off=[];
  if(st.off.length>4)st.off.length=4;
  if(!st.cd||typeof st.cd!=='object')st.cd={};
  if(!Array.isArray(st.lg))st.lg=[];
  if(st.lg.length>MAX_LG)st.lg.length=MAX_LG;
  st.b0=r3(num(st.b0,0));
  st.in0=r3(Math.max(0,num(st.in0,b.in0)));
  st.out0=r3(Math.max(0,num(st.out0,b.out0)));
  st.fp=r2(clamp(num(st.fp,0),0,45));
  return st;
};

// ---------- potrivirea unei țări pentru un sector (PURE) ----------
const resScore=(s:GameState,id:Id,kind:string)=>{
  const r=Z?.raw?.(id)||{};
  const q=G.resOf(s,id)||[[0,0],[0,0]];
  const oil=num(q[0]?.[0])+num(r.o)*.08;
  const gas=num(q[1]?.[0])+num(r.g)*.008;
  const coal=num(r.c?.[0])+num(r.c?.[1])*.01;
  if(kind==='ene')return clamp(Math.log10(1+oil*.06+gas*.5+coal*.15)*36,0,100);
  let ore=0;
  const m=r.m||{};
  for(const mk in m)ore+=num(m[mk]?.[0])*.02+num(m[mk]?.[1])*.003;
  if(kind==='met')return clamp(Math.log10(1+ore+coal*.2)*34+Math.log10(1+gas*.25+oil*.02)*16,0,100);
  return clamp(Math.log10(1+oil*.05+gas*.45+coal*.12+ore)*38,0,100);
};

const fitBase=(s:GameState,k:string,id:Id):number=>{
  const d=D[id],gdp=cGdp(s,id),pop=cPop(s,id),dv=devOf(id),gdpp=gdp*1000/pop;
  const ar=Math.max(1,num(d.ar,1000)),arPp=ar/pop;
  const lat=Math.abs(num(d.ll?.[0],30));
  const mkt=clamp(Math.log10(1+gdp)*21,8,92);
  const gr=clamp(cGr(s,id), -4, 9);
  switch(k){
    case'agr':{
      let x=clamp(Math.log10(1+arPp/400)*34,12,72);
      if(AGRI_BEST.has(id))x+=24;
      if(ARID.has(id))x-=28;
      if(lat>60)x-=22;
      else if(lat>52)x-=6;
      return clamp(x,6,96);
    }
    case'hra':{
      const ag=fitBase(s,'agr',id);
      return clamp(ag*.58+mkt*.34+(gdpp<25000?8:2),10,96);
    }
    case'min':return clamp(18+resScore(s,id,'min')*.82,8,98);
    case'raf':return clamp(16+resScore(s,id,'ene')*.46+dv*.38+mkt*.12,10,97);
    case'cur':return clamp(22+resScore(s,id,'ene')*.44+mkt*.26+dv*.18,12,96);
    case'met':return clamp(18+resScore(s,id,'met')*.62+(gdpp<28000?12:4)+mkt*.12,10,97);
    case'mas':{
      const wage=gdpp>=2500&&gdpp<=26000?24:gdpp>26000&&gdpp<=55000?14:gdpp>55000?6:10;
      const edu=dv>30?clamp((dv-25)*.9,10,56):clamp(dv*.5,4,18);
      return clamp(12+edu+wage+mkt*.22,8,96);
    }
    case'elc':{
      const wage=gdpp>=3000&&gdpp<=32000?20:gdpp>32000?10:8;
      const edu=dv>35?clamp((dv-30)*.95,12,56):clamp(dv*.45,4,18);
      const hub=ELC_HUB.has(id)?18:0;
      return clamp(10+edu+wage+hub+mkt*.14,8,98);
    }
    case'bun':{
      const wage=clamp(46-Math.log10(Math.max(1,gdpp/800))*22,6,48);
      const wf=clamp(Math.log10(1+pop)*18,4,34);
      const devOk=dv>=18&&dv<=65?14:dv<18?6:4;
      return clamp(12+wage+wf+devOk,8,95);
    }
    case'con':return clamp(22+mkt*.34+clamp(gr*7,-12,32)+Math.min(18,Math.log10(1+pop)*9),10,96);
    case'tra':{
      const hub=TRA_HUB.has(id)?18:0;
      const nbr=Math.min(12,(d.b?.length||0)*2.5);
      return clamp(16+mkt*.4+dv*.24+hub+nbr,10,97);
    }
    case'srv':{
      const hub=SRV_HUB.has(id)?16:0;
      const edu=dv>40?clamp((dv-32)*.85,12,50):clamp(dv*.45,4,18);
      return clamp(10+mkt*.32+edu+hub+(gdpp>=4000&&gdpp<=22000?10:0),8,98);
    }
    default:return 0;
  }
};

const riskOf=(s:GameState,k:string,id:Id)=>{
  if(id===s.me){
    const st=ro(s),c=(s.C[s.me]||{}) as Mine;
    let r=clamp(48-cSt(s,id)*.45+num(c.corr,40)*.18+(hasWar(s,id)?32:0)+st.fp*.6,4,95);
    if(st.ow[k]===2)r=95;
    return r1(r);
  }
  const stv=cSt(s,id),w=wInfo(s,id),d=D[id]||{},rl=rel(s,s.me,id);
  let r=34+(60-stv)*.55+(hasWar(s,s.me,id)?48:hasWar(s,id)?24:0)+(hasSan(s,s.me,id)?36:0);
  r+=rl<0?Math.min(24,-rl*.3):-(Math.min(12,rl*.12));
  r+=Math.max(0,num(w.i,3)-8)*.7+Math.max(0,num(w.d,40)-85)*.12;
  if(d.gov==='aut')r+=STRAT.has(k)?12:5;
  else if(d.gov==='hyb')r+=4;
  return r1(clamp(r,3,98));
};

export const fit=(s:GameState,k:string,id:Id)=>{
  if(!isK(k)||isDead(s)(id))return 0;
  const base=fitBase(s,k,id),stv=cSt(s,id);
  let mul=.42+.58*(stv/100);
  if(id===s.me){
    const st=ro(s),dt=cit0Of(s)-citOf(s);
    if(st.ow[k]===2||!fgnOk(s,k))return 0;
    if(st.ow[k]===1)mul*=.86;
    mul*=clamp(1+dt*.018,.7,1.25);
    mul*=clamp(1-st.fp*.012,.45,1);
    if(hasWar(s,id))mul*=.42;
    return r1(clamp(base*mul,0,100));
  }
  const rl=rel(s,s.me,id),w=wInfo(s,id);
  if(hasWar(s,s.me,id))mul*=.1;
  else if(hasWar(s,id))mul*=.38;
  if(hasSan(s,s.me,id))mul*=.25;
  mul*=clamp(.78+rl*.0032,.32,1.12);
  const dKm=dist(s.me,id);
  mul*=clamp(1.06-dKm/65000,.84,1.06);
  mul*=clamp(1+(num(w.b,-2)>0?.03:-Math.max(0,num(w.i,3)-12)*.008),.78,1.06);
  return r1(clamp(base*mul,0,100));
};

export const top=(s:GameState,k:string,n=8)=>{
  if(!isK(k))return[];
  const L:{id:Id;n:string;fit:number;gdp:number;rel:number;st:number;war:boolean;san:boolean;risk:number}[]=[],dead=isDead(s);
  for(const id of IDS){
    if(id===s.me||dead(id))continue;
    const f=fit(s,k,id);
    L.push({
      id,
      n:N(id),
      fit:f,
      gdp:r2(cGdp(s,id)),
      rel:rel(s,s.me,id),
      st:Math.round(cSt(s,id)),
      war:hasWar(s,id),
      san:hasSan(s,s.me,id),
      risk:riskOf(s,k,id)
    });
  }
  L.sort((a,b)=>b.fit-a.fit||b.gdp-a.gdp);
  return L.slice(0,Math.max(1,Math.min(20,Math.round(num(n,8)))));
};

// ---------- propunerea jucătorului ----------
const hostAcc=(s:GameState,k:string,id:Id,sh:number)=>{
  const rl=rel(s,s.me,id),w=wInfo(s,id),d=D[id]||{};
  let p=.46+rl*.0055+(extSk(s)-50)*.0025;
  if(d.gov==='aut'&&STRAT.has(k))p-=.18;
  else if(d.gov==='hyb'&&STRAT.has(k))p-=.08;
  if(sh<=50)p+=.12;
  else if(sh>=85)p-=.08;
  if(Array.isArray(w.v)&&w.v.includes(s.me))p-=.3;
  if(Array.isArray(w.g)&&w.g.some(g=>g.k==='cre'))p+=.08;
  if(inEU(s,s.me)&&inEU(s,id))p+=.14;
  if(hasWar(s,s.me,id)||hasSan(s,s.me,id))return 0;
  return r2(clamp(p,.05,.95));
};

export const opt=(s:GameState,o:ExtAsk)=>{
  const k=o?.k,id=o?.id;
  if(!isK(k)||isDead(s)(id)||id===s.me){
    return{cost:0,v:0,t:0,months:0,prof:0,pt:0,p:0,risk:100,fit:0,host:{jobs:0,g:0},why:'Țara sau sectorul nu e valid.'};
  }
  const own=o?.own==='st'?'st':'pr';
  const z=clamp(Math.round(num(o?.z,1)),1,3);
  const sh=r1(clamp(num(o?.sh,own==='st'?60:75),25,100));
  const gd=gdOf(s),hg=cGdp(s,id),hp=cPop(s,id);
  const rawV=gd*Z_FAC[z-1];
  const v=r3(clamp(rawV,Math.min(gd*.01,.003),Math.max(.005,Math.min(hg*.04,gd*.012))));
  const sc=own==='st'?sfGet(s,o?.sid):null;
  const scFit=sc&&Array.isArray(sc.k)&&sc.k.includes(k)?1.06:1;
  const scExp=sc&&sc.md==='exp'?1.05:1;
  const cost=r3(own==='st'?v*(sh/100):v*(sh/100)*.1);
  const t0=num(SC?.SK?.[k]?.t,18);
  const t=clamp(Math.round(t0*Z_TM[z-1]*(1.2-devOf(id)*.003)),6,42);
  const ft=fit(s,k,id);
  const pt=r3(v*profitRate(s,k,id)*scFit*scExp);
  const prof=r3(pt*(sh/100));
  const risk=riskOf(s,k,id);
  const p=r2(clamp(hostAcc(s,k,id,sh)+(sc?.md==='exp'?.04:0),.05,.95));
  const wg=num(SC?.SK?.[k]?.wg,.45),pr=Math.max(.4,num(SC?.SK?.[k]?.pr,1));
  const jobs=Math.max(15,Math.round(v/(Math.max(.5,hg/hp))*100000*(.6+wg)/pr));
  const g=r3(clamp(v/hg*6,.001,.25));
  return{cost,v,t,months:t,prof,pt,p,risk,fit:ft,host:{jobs,g},why:''};
};

export const proWhy=(s:GameState,o:ExtAsk)=>{
  if(s.op)return OPP;
  const st=ro(s);
  if(!isK(o?.k))return'Alege un sector productiv.';
  if(!o?.id||o.id===s.me||isDead(s)(o.id))return'Alege o țară străină activă.';
  if(hasWar(s,s.me,o.id))return'Sunteți în război.';
  if(hasSan(s,s.me,o.id))return'Sancțiunile dintre voi blochează investiția.';
  if(st.L.length>=MAX_L)return`Ai ajuns la limita de ${MAX_L} de proiecte și filiale.`;
  if(st.L.some(x=>x.dir==='o'&&x.st==='pend'&&x.c===o.id&&x.k===o.k))return'Există deja o propunere trimisă aici în acest sector.';
  if(o?.own==='st'&&o?.sid!=null){
    const L=sfList(s);
    if(L.length&&!L.some(x=>x.id===o.sid))return'Compania de stat aleasă nu mai există.';
  }
  if(num(s.pc)<4)return'Ai nevoie de 4 capital politic.';
  if(G.free(s)<1)return'Agenda e plină luna asta. Ai nevoie de o săptămână liberă.';
  const q=opt(s,o);
  if(num(s.fund)<q.cost)return`Costă ${M(q.cost)}. Fondul are ${M(s.fund)}.`;
  return'';
};

export const pro=(s:GameState,o:ExtAsk)=>{
  const w=proWhy(s,o);
  if(w)return w;
  const st=ensure(s),q=opt(s,o),own=o?.own==='st'?'st':'pr';
  const z=clamp(Math.round(num(o?.z,1)),1,3);
  const sh=r1(clamp(num(o?.sh,own==='st'?60:75),25,100));
  const sc=own==='st'?sfGet(s,o?.sid):null;
  const fi=own==='pr'?fiList(s).find(x=>!x.fo&&x.k===o.k):null;
  const fn=sc?sc.n:fi?fi.n:own==='st'?`Compania Națională ${SEC_S[o.k]}`:mkFn(s,o.id,o.k);
  const rp=own==='st'?.5:.6;
  s.pc=clamp(num(s.pc)-4,0,100);
  s.ag=num(s.ag)+1;
  G.pay(s,q.cost,'adm',`Investiție externă: ${N(o.id)}`);
  st.L.push({
    id:++st.id,
    dir:'o',
    c:o.id,
    k:o.k,
    own,
    fn,
    sid:sc?sc.id:null,
    sh,
    v:q.v,
    t:q.t,
    T:q.t,
    p:0,
    rp,
    m0:num(s.m),
    re:r3(1-rp),
    st:'pend',
    dm:num(s.m)+1,
    at:0,
    ct:q.cost,
    loc:0,
    cf:0,
    nat:0,
    rk:'',
    z
  });
  logAdd(st,s,`Propunere trimisă: ${fn}, ${N(o.id)} (${M(q.v)}).`);
  return`Propunerea a plecat către ${N(o.id)}. Răspunsul vine luna viitoare.`;
};

// ---------- reguli de proprietate străină ----------
export const owWhy=(s:GameState,k:string,l:number)=>{
  if(s.op)return OPP;
  if(!isK(k))return'Sector invalid.';
  const lv=Math.round(num(l,-1));
  if(lv<0||lv>2)return'Nivel invalid.';
  const st=ro(s);
  if(st.ow[k]===lv)return'Regula e deja aceasta.';
  if(num(st.cd?.['ow'+k],0)>num(s.m))return`Poți schimba din nou din ${dateOf(st.cd['ow'+k])}.`;
  if(lv===2&&inEU(s))return'În Uniunea Europeană poți cere aprobare prealabilă, nu poți interzice total capitalul străin.';
  if(num(s.pc)<4)return'Ai nevoie de 4 capital politic.';
  return'';
};

export const setOw=(s:GameState,k:string,l:number)=>{
  const w=owWhy(s,k,l);
  if(w)return w;
  const st=ensure(s),lv=Math.round(l),old=st.ow[k];
  s.pc=clamp(num(s.pc)-4,0,100);
  st.ow[k]=lv;
  st.cd['ow'+k]=num(s.m)+12;
  const d=lv-old;
  G.mood(s,{nat:d*1.5,ant:-d*1.6});
  if(lv===2){
    for(const x of st.L)if(x.dir==='i'&&x.k===k&&!x.cf)x.cf=1;
    if(canEv(s,st)){
      const x=st.L.find(q=>q.dir==='i'&&q.k===k&&q.cf===1);
      if(x){x.cf=2;pushEv(s,st,{k:'xbuy',id:x.id})}
    }
  }
  const n=lcS(secN(k));
  logAdd(st,s,`Capital străin în ${n}: ${OW[lv].toLowerCase()}.`);
  G.news(s,`Reguli noi pentru capitalul străin: ${n}`,`Nivelul trece de la ${OW[old].toLowerCase()} la ${OW[lv].toLowerCase()}.`,{me:1});
  return`${secN(k)}: ${OW[lv].toLowerCase()}.`;
};

// ---------- repatriere și vânzare ----------
export const setRpWhy=(s:GameState,id:number,x:number)=>{
  if(s.op)return OPP;
  const it=ro(s).L.find(q=>q.id===id&&q.dir==='o');
  if(!it)return'Filiala nu mai există.';
  if(it.own!=='st')return'Politica de repatriere se stabilește doar pentru companiile de stat.';
  if(!RP_OK.some(v=>Math.abs(v-num(x,-1))<.001))return'Alege 0%, 50% sau 100%.';
  return'';
};

export const setRp=(s:GameState,id:number,x:number)=>{
  const w=setRpWhy(s,id,x);
  if(w)return w;
  const st=ensure(s),it=st.L.find(q=>q.id===id&&q.dir==='o')!;
  const val=RP_OK.find(v=>Math.abs(v-num(x))<.001)!;
  it.rp=val;
  it.re=r3(1-val);
  logAdd(st,s,`${it.fn}: ${pc(val*100,0)} din profit vine acasă.`);
  return`${it.fn}: ${pc(val*100,0)} din profit se întoarce, ${pc((1-val)*100,0)} se reinvestește.`;
};

// sancțiuni pe bănci sau pe investiții între tine și țara gazdă: participația nu se poate vinde
export const frozen=(s:GameState,c:Id)=>{const k=(x:string)=>s.san[x]?(s.sk?.[x]?.k||['ban']).includes('ban'):false;return k(c+'>'+s.me)?`${N(c)} te sancționează`:k(s.me+'>'+c)?`tu sancționezi ${N(c)}`:''};
export const selW=(s:GameState,id:number)=>{
  if(s.op)return OPP;
  const it=ro(s).L.find(q=>q.id===id&&q.dir==='o');
  if(!it)return'Filiala nu mai există.';
  if(it.own!=='st')return'Statul nu poate vinde participația unei firme private.';
  if(it.st==='pend')return'Propunerea așteaptă încă răspunsul țării gazdă.';
  if(it.st==='arb')return'Dosarul e în arbitraj internațional.';
  if(it.st==='frz')return'Activele sunt blocate acum.';
  if(frozen(s,it.c))return`Înghețată de sancțiuni: ${frozen(s,it.c)}. Nu se poate vinde până nu se ridică.`;
  if(num(s.pc)<2)return'Ai nevoie de 2 capital politic.';
  return'';
};

export const sel=(s:GameState,id:number)=>{
  const w=selW(s,id);
  if(w)return w;
  const st=ensure(s),i=st.L.findIndex(q=>q.id===id&&q.dir==='o'),it=st.L[i];
  const stf=clamp(.65+cSt(s,it.c)*.004,.6,1.02);
  const price=r3(it.v*(ourSh(it)/100)*(it.st==='act'?.86:.66)*stf);
  s.pc=clamp(num(s.pc)-2,0,100);
  G.earn(s,price,'adm',`Vânzare filială: ${it.fn}`);
  st.L.splice(i,1);
  relAdd(s,it.c,-1,`Vânzare filială: ${it.fn}`);
  logAdd(st,s,`Ai vândut ${it.fn} (${N(it.c)}): ${M(price)}.`);
  G.news(s,`Filială vândută în străinătate: ${it.fn}`,`${N(it.c)}: încasare de ${M(price)}.`,{me:1,c:it.c});
  return`Ai vândut participația pentru ${M(price)}.`;
};

// ---------- indicatori și efecte (PURE) ----------
export const bop=(s:GameState)=>{
  const st=ro(s);
  let inc=0,outc=0;
  for(const x of st.L){
    if(x.st!=='act')continue;
    if(x.dir==='o')inc+=actP(x)*(ourSh(x)/100)*num(x.rp);
    else outc+=actP(x)*(fSh(x)/100)*num(x.rp);
  }
  inc=r3(inc+num(st.pi));outc=r3(outc+num(st.po));
  return{in:inc,out:outc,net:r3(inc-outc)};
};

export const out=(s:GameState)=>{
  const st=ro(s);
  let tot=num(st.out0);
  for(const x of st.L)if(x.dir==='o'&&x.st!=='pend'&&x.st!=='arb')tot+=curV(s,x);
  return r3(tot);
};

export const inn=(s:GameState)=>{
  const st=ro(s);
  let tot=num(st.in0);
  for(const x of st.L)if(x.dir==='i'&&x.st!=='pend')tot+=curV(s,x);
  return r3(tot);
};

export const eff=(s:GameState)=>{
  const st=ro(s);
  const diffOw=sum(KP,k=>num(st.ow[k])-num(st.ow0[k]));
  if(!st.L.length&&diffOw===0&&st.fp===0){
    return{g:0,st:0,inf:0,exp:0,rev:0,corr:0,lib:0,m:{nat:0,ant:0,mun:0}};
  }
  const gd=gdOf(s),bp=bop(s);
  let stRev=0,prIn=0,iVa=0,iTax=0,iAct=0,oAct=0,bad=0,locB=0;
  for(const x of st.L){
    if(x.st==='frz'||x.st==='arb')bad++;
    if(x.st!=='act')continue;
    if(x.dir==='o'){
      oAct++;
      const ours=actP(x)*(ourSh(x)/100)*num(x.rp);
      if(x.own==='st')stRev+=ours;
      else prIn+=ours;
    }else{
      iAct++;
      iVa+=actP(x)*.3;
      iTax+=actP(x)*.08;
      if(x.loc>=40)locB+=.015;
    }
  }
  const netPct=bp.net/gd*100;
  const bopDrag=netPct<-1.5?clamp((-netPct-1.5)*.08,0,.14):0;
  const bopInf=netPct<-1.5?clamp((-netPct-1.5)*.09,0,.2):0;
  const g=r3(clamp((prIn+iVa)/gd*100*.2+locB*.5-bopDrag-diffOw*.006,.0*-1-.3,.3));
  const rev=r3(clamp((stRev+iTax)/gd*100,-.6,.6));
  const stb=r3(clamp((iAct+oAct)*.015-bad*.24-Math.abs(diffOw)*.06,-1,1));
  const inf=r3(clamp(bopInf,-.2,.2));
  const m={
    nat:r2(clamp(diffOw*.12-iAct*.05+oAct*.04,-1.2,1.2)),
    ant:r2(clamp(-diffOw*.14+(iAct+oAct)*.06-st.fp*.02,-1.2,1.2)),
    mun:r2(clamp(iAct*.06-bad*.08,-1,1))
  };
  return{g:nz0(g),st:nz0(stb),inf:nz0(inf),exp:0,rev:nz0(rev),corr:0,lib:0,m};
};

export const aiEff=(s:GameState,id:Id)=>{
  const e=s?.e12;
  if(!e||!Array.isArray(e.L)||!e.L.length||isDead(s)(id)||id===s?.me)return{g:0,st:0};
  const hg=cGdp(s,id);
  let vSum=0;
  for(const x of e.L){
    if(x.dir==='o'&&x.c===id&&(x.st==='act'||x.st==='bld')){
      vSum+=num(x.v)*(x.st==='act'?1:.25);
    }
  }
  if(vSum<=0)return{g:0,st:0};
  const ratio=vSum/hg;
  return{
    g:r3(clamp(ratio*6,0,.25)),
    st:r3(clamp(ratio*10,0,.6))
  };
};

// ---------- pasul lunar ----------
const refuseWhy=(s:GameState,x:ExtItem)=>{
  const w=wInfo(s,x.c),rl=rel(s,s.me,x.c),d=D[x.c]||{};
  if(Array.isArray(w.v)&&w.v.includes(s.me))return`Te consideră rival strategic. Relația e ${nf(rl)}.`;
  if(rl<-10)return`Relația cu ${N(x.c)} e prea rece (${nf(rl)}).`;
  if(STRAT.has(x.k)&&(d.gov==='aut'||d.gov==='hyb'))return`Regulile locale limitează intrarea străinilor în ${lcS(secN(x.k))}.`;
  return`Au invocat riscurile economice și piața locală (stabilitate ${nf(cSt(s,x.c),0)} din 100).`;
};

const resolvePend=(s:GameState,st:ExtState,x:ExtItem)=>{
  if(isDead(s)(x.c)||hasWar(s,s.me,x.c)||hasSan(s,s.me,x.c)){
    if(x.ct>0)G.earn(s,x.ct,'adm',`Investiție anulată: ${N(x.c)}`);
    st.L.splice(st.L.indexOf(x),1);
    logAdd(st,s,`Propunere anulată: ${x.fn}, ${N(x.c)}.`);
    G.news(s,`Investiție blocată înainte de start: ${N(x.c)}`,'Banii rezervați se întorc în fond.',{me:1,c:x.c});
    return;
  }
  const acp=hostAcc(s,x.k,x.c,x.sh),r=rnd(s);
  if(r<acp){
    x.st='bld';
    x.m0=s.m;
    relAdd(s,x.c,2,`Investiție acceptată: ${lcS(secN(x.k))}`);
    logAdd(st,s,`${N(x.c)}: a aprobat ${x.fn}.`);
    G.news(s,`${N(x.c)}: aprobare pentru ${x.fn}`,`Lucrările pentru ${lcS(secN(x.k))} durează ${x.T} luni.`,{me:1,c:x.c});
    return;
  }
  if(r<acp+.24&&x.sh>45){
    const nsh=Math.max(25,Math.min(50,Math.round(x.sh-15)));
    const refund=r3(x.ct*(1-nsh/x.sh));
    if(refund>0)G.earn(s,refund,'adm',`Diferență participație: ${x.fn}`);
    x.ct=r3(Math.max(0,x.ct-refund));
    x.sh=nsh;
    x.st='bld';
    x.m0=s.m;
    relAdd(s,x.c,1,`Parteneriat acceptat: ${lcS(secN(x.k))}`);
    logAdd(st,s,`${N(x.c)}: cere participație de ${pc(nsh,0)} la ${x.fn}.`);
    G.news(s,`${N(x.c)}: aprobă cu participație mai mică`,`Guvernul gazdă a cerut un partener local mai mare. Partea ta e acum ${pc(nsh,0)}.`,{me:1,c:x.c});
    return;
  }
  if(x.ct>0)G.earn(s,x.ct,'adm',`Propunere respinsă: ${N(x.c)}`);
  st.L.splice(st.L.indexOf(x),1);
  const rs=refuseWhy(s,x);
  logAdd(st,s,`${N(x.c)}: a respins ${x.fn}.`);
  G.news(s,`${N(x.c)}: refuză investiția propusă`,rs,{me:1,c:x.c});
};

const spawnPrivateOut=(s:GameState,st:ExtState)=>{
  const gd=gdOf(s);
  if(gd<=100||st.L.length>=MAX_L)return;
  st.cd.prv=s.m+5+Math.floor(rnd(s)*5);
  const pool=fiList(s).filter(f=>!f.fo&&isK(f.k)).sort((a,b)=>num(b.v)-num(a.v)).slice(0,5);
  const f=pool.length?pick(s,pool):null;
  const k=f?f.k:pick(s,KP);
  const cands=top(s,k,6).filter(q=>!q.war&&!q.san&&q.rel>-20&&q.fit>=42);
  if(!cands.length)return;
  const tgt=pick(s,cands.slice(0,3));
  const hg=cGdp(s,tgt.id);
  const v=r3(clamp((f?.v?num(f.v)*.22:gd*.001),gd*.0004,Math.max(.005,Math.min(gd*.003,hg*.03))));
  const sh=pick(s,[50,65,80,100]);
  const T=clamp(Math.round(num(SC?.SK?.[k]?.t,18)*(1.15-devOf(tgt.id)*.003)),8,38);
  const fn=f?.n||mkFn(s,tgt.id,k);
  st.L.push({
    id:++st.id,
    dir:'o',
    c:tgt.id,
    k,
    own:'pr',
    fn,
    sid:null,
    sh,
    v,
    t:T,
    T,
    p:0,
    rp:.6,
    m0:s.m,
    re:.4,
    st:'bld',
    dm:0,
    at:0,
    ct:0,
    loc:0,
    cf:0,
    nat:0,
    rk:'',
    z:v>gd*.0018?2:1
  });
  logAdd(st,s,`Firmă privată afară: ${fn}, ${N(tgt.id)} (${M(v)}).`);
  G.news(s,`${fn} investește în ${N(tgt.id)}`,`${secN(k)}, ${M(v)}, participație de ${pc(sh,0)}.`,{me:1,c:tgt.id});
};

const spawnForeignIn=(s:GameState,st:ExtState)=>{
  if(st.L.length>=MAX_L)return;
  const open=KP.filter(k=>st.ow[k]<2&&fgnOk(s,k));
  if(!open.length){st.cd.fgn=s.m+6;return}
  const dt=cit0Of(s)-citOf(s);
  const baseP=clamp(.48+(cSt(s,s.me)-50)*.007+dt*.025-st.fp*.015,.12,.9);
  if(rnd(s)>baseP){st.cd.fgn=s.m+4+Math.floor(rnd(s)*4);return}
  const invs=INV_POOL.filter(i=>i!==s.me&&!isDead(s)(i)&&!hasWar(s,s.me,i)&&!hasSan(s,s.me,i)&&rel(s,s.me,i)>-25);
  if(!invs.length){st.cd.fgn=s.m+6;return}
  const k=pick(s,open);
  const ft=fit(s,k,s.me);
  if(ft<22){st.cd.fgn=s.m+5;return}
  const ci=pick(s,invs);
  const gd=gdOf(s),cg=cGdp(s,ci);
  const v=r3(clamp(gd*(.0007+rnd(s)*.0016),.002,Math.max(.005,Math.min(gd*.004,cg*.008))));
  const T=clamp(Math.round(num(SC?.SK?.[k]?.t,18)*(1.18-devOf(s.me)*.003)),8,38);
  const fn=mkFn(s,ci,k);
  if(st.ow[k]===1){
    if(!canEv(s,st))return;
    st.cd.fgn=s.m+6+Math.floor(rnd(s)*5);
    pushEv(s,st,{k:'xin',c:ci,sk:k,v,fn,t:T});
    return;
  }
  st.cd.fgn=s.m+6+Math.floor(rnd(s)*5);
  st.L.push({
    id:++st.id,
    dir:'i',
    c:ci,
    k,
    own:'pr',
    fn,
    sid:null,
    sh:0,
    v,
    t:T,
    T,
    p:0,
    rp:.65,
    m0:s.m,
    re:.35,
    st:'bld',
    dm:0,
    at:0,
    ct:0,
    loc:0,
    cf:0,
    nat:0,
    rk:'',
    z:v>gd*.0015?2:1
  });
  logAdd(st,s,`Investiție străină: ${fn} (${N(ci)}), ${M(v)}.`);
  G.news(s,`${N(ci)}: investiție nouă în ${lcS(secN(k))}`,`${fn}, ${M(v)}, gata peste ${T} luni.`,{me:1,c:ci});
};

const spawnOffer=(s:GameState,st:ExtState)=>{
  if(!canEv(s,st)||st.L.length>=MAX_L)return;
  const open=KP.filter(k=>st.ow[k]<2&&fgnOk(s,k));
  const invs=INV_POOL.filter(i=>i!==s.me&&!isDead(s)(i)&&!hasWar(s,s.me,i)&&!hasSan(s,s.me,i)&&rel(s,s.me,i)>-30);
  if(!open.length||!invs.length)return;
  const ci=pick(s,invs);
  const k=pick(s,open);
  const gd=gdOf(s),cg=cGdp(s,ci);
  const v=r3(clamp(gd*(.001+rnd(s)*.0018),.003,Math.max(.006,Math.min(gd*.005,cg*.01))));
  const T=clamp(Math.round(num(SC?.SK?.[k]?.t,18)*.95),8,36);
  const fn=mkFn(s,ci,k);
  const w=wInfo(s,ci);
  const whyK=Array.isArray(w.g)&&w.g.some(g=>g.k==='com')?'piețe noi pentru export':rel(s,s.me,ci)>35?'relații bune și acces regional':'diversificarea producției';
  st.cd.off=s.m+8+Math.floor(rnd(s)*7);
  pushEv(s,st,{k:'xoff',c:ci,sk:k,v,fn,t:T,wy:whyK});
};

// investițiile private vechi intră în stocul general, ca lista să rămână despre ce e nou
const fold=(s:GameState,st:ExtState)=>{while(st.L.filter(x=>x.own==='pr').length>12){const x=st.L.filter(x=>x.own==='pr'&&x.st==='act').sort((a,b)=>a.m0-b.m0)[0];if(!x)return;const o=x.dir==='o',sh=(o?ourSh(x):fSh(x))/100;st[o?'out0':'in0']=r3(num(st[o?'out0':'in0'])+x.v*sh);st[o?'pi':'po']=r3(num(st[o?'pi':'po'])+actP(x)*sh*num(x.rp));st.L.splice(st.L.indexOf(x),1)}};
export const step=(s:GameState)=>{
  const st=ensure(s),c=G.me(s),gd=gdOf(s);fold(s,st);
  if(st.fp>0)st.fp=r2(Math.max(0,st.fp-.25));

  if(st.cd.prv==null)st.cd.prv=s.m+5+Math.floor(rnd(s)*5);
  if(st.cd.fgn==null)st.cd.fgn=s.m+5+Math.floor(rnd(s)*6);
  if(st.cd.off==null)st.cd.off=s.m+8+Math.floor(rnd(s)*7);

  for(const x of st.L.slice()){
    if(!st.L.includes(x))continue;
    if(x.st==='pend'){
      if(x.dir==='o'&&s.m>=x.dm)resolvePend(s,st,x);
      continue;
    }
    if(x.st==='arb'){
      x.at=Math.max(0,x.at-1);
      if(x.at<=0){
        st.L.splice(st.L.indexOf(x),1);
        const winP=clamp(.38+devOf(x.c)*.003+(extSk(s)-50)*.002+(rel(s,s.me,x.c)>0?.08:-.04),.2,.78);
        if(rnd(s)<winP){
          const rec=r3(x.v*(ourSh(x)/100)*(.55+rnd(s)*.28));
          if(x.own==='st')G.earn(s,rec,'adm',`Arbitraj câștigat: ${x.fn}`);
          else c.imp=clamp(num(c.imp)+Math.min(.15,rec/gd*8),-7,5);
          logAdd(st,s,`Arbitraj câștigat (${N(x.c)}): ${M(rec)}.`);
          G.news(s,`Arbitraj câștigat: ${x.fn}`,`${N(x.c)}: recuperare de ${M(rec)}.`,{me:1,big:1,c:x.c});
        }else{
          logAdd(st,s,`Arbitraj pierdut: ${x.fn}, ${N(x.c)}.`);
          G.news(s,`Arbitraj pierdut: ${x.fn}`,`${N(x.c)}: investiția nu se mai recuperează.`,{me:1,c:x.c});
        }
      }
      continue;
    }

    // risc extern: război, sancțiuni sau lovitură de stat
    if(x.dir==='o'){
      const war=hasWar(s,s.me,x.c),san=hasSan(s,s.me,x.c),dead=isDead(s)(x.c);
      if(dead){
        st.L.splice(st.L.indexOf(x),1);
        logAdd(st,s,`Active pierdute: ${x.fn} (stat dispărut).`);
        continue;
      }
      if(war||san){
        if(x.st!=='frz'){
          x.st='frz';
          x.rk=war?'war':'san';
          logAdd(st,s,`Filială blocată: ${x.fn}, ${N(x.c)} (${RK_N[x.rk]}).`);
          G.news(s,`Active blocate în ${N(x.c)}`,`${x.fn}: activitatea e suspendată din cauza ${war?'războiului':'sancțiunilor'}.`,{me:1,c:x.c});
        }
        continue;
      }else if(x.st==='frz'){
        x.st=x.t>0?'bld':'act';
        x.rk='';
        logAdd(st,s,`Filială deblocată: ${x.fn}, ${N(x.c)}.`);
      }
    }

    if(x.st==='bld'){
      x.t=Math.max(0,x.t-1);
      if(x.t<=0){
        x.st='act';
        const cid=x.dir==='o'?x.c:s.me;
        x.p=r3(x.v*profitRate(s,x.k,cid));
        if(x.dir==='o'){
          relAdd(s,x.c,3+Math.round(rnd(s)*3),`Investiție deschisă: ${x.fn}`);
        }else{
          relAdd(s,x.c,2,`Investiție străină deschisă: ${x.fn}`);
          G.mood(s,{mun:.8,ant:.6});
        }
        logAdd(st,s,`${x.fn} (${N(x.c)}) intră în producție.`);
        G.news(s,`Producția începe: ${x.fn}`,`${secN(x.k)}, ${N(x.c)}.`,{me:1,c:x.c});
      }
      continue;
    }

    if(x.st==='act'){
      const cid=x.dir==='o'?x.c:s.me;
      const targetP=x.v*profitRate(s,x.k,cid)*(x.loc>=40?.97:1);
      x.p=r3(Math.max(0,x.p+(targetP-x.p)*.15));
      const reinv=x.p*(1-num(x.rp));
      if(reinv>0){
        const cap=Math.max(.02,Math.min(x.v*1.02,cGdp(s,cid)*.06));
        x.v=r3(Math.min(cap,x.v+reinv/12*.55));
      }
      if(x.dir==='o'&&!x.nat&&canEv(s,st)){
        const hst=cSt(s,x.c),w=wInfo(s,x.c),rl=rel(s,s.me,x.c);
        const coup=w.o==='put'&&s.m-num(w.y,-99)<=6;
        const pNat=coup?.16:hst<28?.045:rl<-25?.035:hasWar(s,x.c)?.02:0;
        if(pNat>0&&rnd(s)<pNat){
          x.nat=1;
          x.rk=coup?'cup':'nat';
          pushEv(s,st,{k:'xnat',id:x.id,rk:x.rk});
        }
      }
    }
  }

  // dacă există active străine într-un sector interzis fără decizie încă
  if(canEv(s,st)){
    const fb=st.L.find(x=>x.dir==='i'&&x.cf===1);
    if(fb){fb.cf=2;pushEv(s,st,{k:'xbuy',id:fb.id})}
  }

  // efect balanță de plăți asupra impulsului/inflației când net < -1.5% PIB
  const bp=bop(s),netPct=bp.net/gd*100;
  if(netPct<-1.5){
    c.imp=clamp(num(c.imp)-Math.min(.04,(-netPct-1.5)*.015),-7,5);
  }

  // investiții private autonome afară (5..9 luni, PIB > 100 mld. $)
  if(s.m>=st.cd.prv)spawnPrivateOut(s,st);
  // investiții străine autonome acasă
  if(s.m>=st.cd.fgn)spawnForeignIn(s,st);
  // oferte străine de tip joint venture (8..14 luni)
  if(s.m>=st.cd.off)spawnOffer(s,st);
};

// ---------- evenimente de decizie ----------
export const EVS:Record<string,Ev>={
  xin:(s,q)=>{
    if(!q||!isK(q.sk)||!q.c||isDead(s)(q.c))return null;
    const n=lcS(secN(q.sk)),st=ensure(s),gd=gdOf(s);
    const go=(loc:number)=>{
      if(st.L.length>=MAX_L)return'Nu mai ai loc pentru proiecte noi anul acesta.';
      st.L.push({
        id:++st.id,dir:'i',c:q.c,k:q.sk,own:'pr',fn:q.fn||mkFnDet(q.c+q.sk,q.sk),sid:null,
        sh:0,v:r3(q.v),t:q.t,T:q.t,p:0,rp:loc>=40?.55:.65,m0:s.m,re:loc>=40?.45:.35,
        st:'bld',dm:0,at:0,ct:0,loc,cf:0,nat:0,rk:'',z:q.v>gd*.0015?2:1
      });
      relAdd(s,q.c,loc>=40?2:4,`Aprobare investiție: ${n}`);
      G.mood(s,{mun:loc>=40?2.5:1.5,ant:1.5,nat:loc>=40?.5:-1});
      logAdd(st,s,`Ai aprobat ${q.fn} (${N(q.c)})${loc>=40?', cu 40% furnizori locali':''}.`);
      G.news(s,`Investiție aprobată: ${q.fn}`,`${N(q.c)}, ${n}, ${M(q.v)}.`,{me:1,c:q.c});
      return`Investiția pornește. Lucrările durează ${q.t} luni.`;
    };
    return{
      t:`Cerere de investiție: ${n}`,
      b:`${N(q.c)}: compania ${q.fn} vrea să investească ${M(q.v)} în ${n}, cu termen de construcție de ${q.t} luni.`,
      r:'eco',
      a:{pop:1,teh:0,dur:2},
      o:[
        ['Aprobi fără condiții','Pornește repede, relații mai bune',()=>go(0)],
        ['Ceri 40% furnizori locali','Șansă bună de acceptare, câștigă și firmele de acasă',()=>{
          const ch=clamp(.46+rel(s,s.me,q.c)*.004+extSk(s)*.002,.2,.88);
          if(rnd(s)<ch)return go(40);
          relAdd(s,q.c,-2,'Condiții pentru investiție');
          logAdd(st,s,`${N(q.c)}: a refuzat condiția de furnizori locali.`);
          return`${N(q.c)}: compania a renunțat după condiția de 40% furnizori locali.`;
        }],
        ['Refuzi cererea','Sectorul rămâne protejat, relația scade puțin',()=>{
          relAdd(s,q.c,-4,`Investiție respinsă: ${n}`);
          G.mood(s,{nat:1.5,ant:-1});
          logAdd(st,s,`Ai respins cererea ${q.fn} (${N(q.c)}).`);
          return'Cererea a fost respinsă oficial.';
        }]
      ]
    };
  },

  xbuy:(s,q)=>{
    const st=ensure(s),x=st.L.find(it=>it.id===q?.id&&it.dir==='i');
    if(!x||isDead(s)(x.c))return null;
    const fval=r3(x.v*(fSh(x)/100)*.9),n=lcS(secN(x.k));
    return{
      t:`Capital străin rămas în ${n}`,
      b:`Ai interzis investițiile străine noi în ${n}, dar ${x.fn} (${N(x.c)}) are deja active de ${M(x.v*(fSh(x)/100))} în țară.`,
      r:'fin',
      a:{teh:0,pop:1,dur:2},
      o:[
        ['Răscumperi partea străină',`Cost: ${M(fval)} din fond`,()=>{
          G.pay(s,fval,'adm',`Răscumpărare: ${x.fn}`);
          st.L=st.L.filter(it=>it.id!==x.id);
          relAdd(s,x.c,-3,`Răscumpărare: ${x.fn}`);
          logAdd(st,s,`Răscumpărare: ${x.fn} (${M(fval)}).`);
          G.news(s,`Statul răscumpără ${x.fn}`,`${N(x.c)}: compensație de ${M(fval)}.`,{me:1,c:x.c});
          return`Ai răscumpărat partea străină cu ${M(fval)}.`;
        }],
        ['Îi lași să termine contractul','Fără costuri, dar nu mai intră alții',()=>{
          x.cf=2;
          relAdd(s,x.c,1,'Respectarea contractului existent');
          G.mood(s,{nat:-1.5,ant:1});
          logAdd(st,s,`${x.fn}: lăsată să continue până la final.`);
          return'Contractul existent merge mai departe. Nu vor mai fi aprobări noi.';
        }],
        ['Naționalizezi fără despăgubire','Relația scade cu 15, investitorii devin prudenți',()=>{
          st.L=st.L.filter(it=>it.id!==x.id);
          relAdd(s,x.c,-15,`Naționalizare: ${x.fn}`);
          st.fp=r2(clamp(st.fp+18,0,45));
          G.mood(s,{nat:4,ant:-5});
          logAdd(st,s,`Naționalizare: ${x.fn} (${N(x.c)}).`);
          G.news(s,`Naționalizare în ${n}: ${x.fn}`,`Relația cu ${N(x.c)} scade cu 15 puncte.`,{me:1,big:1,c:x.c});
          return`Activele au trecut la stat. Relația cu ${N(x.c)} a scăzut cu 15 puncte.`;
        }]
      ]
    };
  },

  xnat:(s,q)=>{
    const st=ensure(s),x=st.L.find(it=>it.id===q?.id&&it.dir==='o');
    if(!x||isDead(s)(x.c))return null;
    const ourVal=r3(x.v*(ourSh(x)/100)),rs=q.rk==='cup'?'după lovitura de stat':'pe fondul tensiunilor politice';
    return{
      t:`Risc de naționalizare: ${N(x.c)}`,
      b:`${N(x.c)}: autoritățile vor să preia ${x.fn} ${rs}. Partea ta valorează ${M(ourVal)}.`,
      r:'ext',
      a:{teh:0,dur:1,pop:2},
      o:[
        ['Negociezi despăgubiri','Recuperezi o parte acum și închizi disputa',()=>{
          const frac=clamp(.32+(extSk(s)-40)*.004+rel(s,s.me,x.c)*.002,.22,.62);
          const rec=r3(ourVal*frac);
          if(x.own==='st')G.earn(s,rec,'adm',`Despăgubire: ${x.fn}`);
          else G.me(s).imp=clamp(num(G.me(s).imp)+Math.min(.1,rec/gdOf(s)*6),-7,5);
          st.L=st.L.filter(it=>it.id!==x.id);
          relAdd(s,x.c,-4,`Negociere active: ${x.fn}`);
          logAdd(st,s,`Despăgubire negociată (${N(x.c)}): ${M(rec)}.`);
          G.news(s,`Acord de despăgubire cu ${N(x.c)}`,`${x.fn}: recuperare de ${M(rec)}.`,{me:1,c:x.c});
          return`Ai recuperat ${M(rec)} din valoarea de ${M(ourVal)}.`;
        }],
        ['Mergi la arbitraj internațional','Durează 18 luni, rezultat incert',()=>{
          const fee=x.own==='st'?r3(ourVal*.04):0;
          if(fee>0)G.pay(s,fee,'adm',`Taxe arbitraj: ${x.fn}`);
          x.st='arb';
          x.at=18;
          relAdd(s,x.c,-10,`Arbitraj internațional: ${x.fn}`);
          logAdd(st,s,`Arbitraj pornit: ${x.fn} (${N(x.c)}), 18 luni.`);
          return`Dosarul ajunge la arbitraj. Verdictul vine peste 18 luni${fee>0?` (taxe ${M(fee)})`:''}.`;
        }],
        ['Accepți pierderea','Păstrezi relația diplomatică',()=>{
          st.L=st.L.filter(it=>it.id!==x.id);
          relAdd(s,x.c,4,`Cedare amiabilă: ${x.fn}`);
          G.mood(s,{nat:-2,ant:-1.5});
          logAdd(st,s,`Pierdere acceptată: ${x.fn} (${N(x.c)}).`);
          return`Ai renunțat la activele de ${M(ourVal)} pentru a păstra relația cu ${N(x.c)}.`;
        }]
      ]
    };
  },

  xoff:(s,q)=>{
    if(!q||!isK(q.sk)||!q.c||isDead(s)(q.c))return null;
    const n=lcS(secN(q.sk)),st=ensure(s),gd=gdOf(s);
    const go=(loc:number)=>{
      if(st.L.length>=MAX_L)return'Nu mai ai loc pentru proiecte noi.';
      st.L.push({
        id:++st.id,dir:'i',c:q.c,k:q.sk,own:'pr',fn:q.fn||mkFnDet(q.c+q.sk,q.sk),sid:null,
        sh:50,v:r3(q.v),t:q.t,T:q.t,p:0,rp:loc>=40?.5:.6,m0:s.m,re:loc>=40?.5:.4,
        st:'bld',dm:0,at:0,ct:0,loc,cf:0,nat:0,rk:'',z:q.v>gd*.0015?2:1
      });
      relAdd(s,q.c,loc>=40?3:5,`Parteneriat industrial: ${n}`);
      G.mood(s,{ant:2,mun:loc>=40?3:2,nat:loc>=40?.5:-1});
      logAdd(st,s,`Parteneriat 50/50 cu ${N(q.c)}: ${q.fn} (${M(q.v)}).`);
      G.news(s,`Parteneriat 50/50 cu ${N(q.c)}`,`${q.fn}, ${n}, ${M(q.v)}.`,{me:1,c:q.c});
      return`Parteneriatul începe. Capacitatea e gata peste ${q.t} luni.`;
    };
    return{
      t:`Ofertă de parteneriat: ${N(q.c)}`,
      b:`${N(q.c)}: propune un parteneriat 50/50 în ${n}, în valoare de ${M(q.v)}, cu interes pentru ${q.wy||'acces pe piața locală'}.`,
      r:'eco',
      a:{teh:0,pop:1,dur:2},
      o:[
        ['Accepți parteneriatul 50/50',`Gata în ${q.t} luni, relația crește`,()=>go(0)],
        ['Ceri 40% furnizori locali','Condiție pentru firmele de acasă, risc de refuz',()=>{
          const ch=clamp(.44+rel(s,s.me,q.c)*.004+extSk(s)*.003,.2,.86);
          if(rnd(s)<ch)return go(40);
          relAdd(s,q.c,-2,'Refuz după cererea de furnizori locali');
          logAdd(st,s,`${N(q.c)}: a retras oferta de parteneriat.`);
          return`${N(q.c)}: partenerii au retras oferta după cererea de furnizori locali.`;
        }],
        ['Refuzi oferta','Relația scade puțin',()=>{
          relAdd(s,q.c,-3,`Ofertă refuzată: ${n}`);
          G.mood(s,{nat:1.2,ant:-1});
          logAdd(st,s,`Ai refuzat oferta de la ${N(q.c)}.`);
          return'Oferta a fost refuzată politicos.';
        }]
      ]
    };
  }
};

// ---------- vizualizare și indicii (PURE) ----------
const mapItem=(s:GameState,x:ExtItem)=>{
  const ourS=ourSh(x),forS=fSh(x),ourV=r3(num(x.v)*ourS/100);
  const ourP=x.st==='act'?r3(num(x.p)*ourS/100):0;
  return{
    id:x.id,
    dir:x.dir,
    c:x.c,
    cn:D[x.c]?N(x.c):x.c,
    k:x.k,
    kn:secN(x.k),
    own:x.own,
    fn:x.fn,
    sid:x.sid,
    sh:ourS,
    fsh:forS,
    v:x.v,
    ourV,
    t:x.t,
    T:x.T,
    p:x.p,
    ourP,
    rp:x.rp,
    re:x.re,
    st:x.st,
    stn:ST_N[x.st]||x.st,
    rk:x.rk,
    rkn:RK_N[x.rk]||'',
    loc:x.loc,
    at:x.at,
    sellW:x.dir==='o'?selW(s,x.id):''
  };
};

export const view=(s:GameState)=>{
  const st=ro(s);
  return{
    out:st.L.filter(x=>x.dir==='o').map(x=>mapItem(s,x)),
    inn:st.L.filter(x=>x.dir==='i').map(x=>mapItem(s,x)),
    bop:bop(s),
    ow:KP.map(k=>({k,n:secN(k),l:st.ow[k],l0:st.ow0[k],ln:OW[st.ow[k]]})),
    lg:st.lg.slice(),
    totOut:out(s),
    totIn:inn(s),
    fp:st.fp
  };
};

export const hint=(s:GameState)=>{
  const st=ro(s),ours=st.L.filter(x=>x.dir==='o');
  const frz=ours.filter(x=>x.st==='frz');
  if(frz.length)return`${frz.length===1?`O filială e blocată`:`${frz.length} filiale sunt blocate`}: ${frz.slice(0,2).map(x=>N(x.c)).join(', ')}.`;
  const arb=ours.filter(x=>x.st==='arb');
  if(arb.length)return`${arb[0].fn} (${N(arb[0].c)}) e în arbitraj: încă ${arb[0].at} luni.`;
  const risky=ours.filter(x=>(x.st==='act'||x.st==='bld')&&(cSt(s,x.c)<35||rel(s,s.me,x.c)<-20||hasWar(s,x.c)));
  if(risky.length)return`Risc ridicat pentru ${risky[0].fn} (${N(risky[0].c)}): stabilitate ${nf(cSt(s,risky[0].c),0)}, relație ${nf(rel(s,s.me,risky[0].c),0)}.`;
  return'';
};
