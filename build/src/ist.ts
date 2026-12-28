// MODUL ist.js
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import {PAR,PK,REG,GRI} from './isp';
import P0 from './ist.json';
import type {GameState,Id,Nums,World,IspE,Ev,IstState,IstQ,IstTr,IstOther} from './types';

interface ForceRow{n:string;c?:string;s?:number;y?:number;lo?:number}

const PI:Nums=Object.fromEntries(PK.map((k,i)=>[k,i]));
const NP=PK.length;
const r1=(x:number)=>nz0(Math.round((Number.isFinite(x)?x:0)*10)/10);
const r2=(x:number)=>nz0(Math.round((Number.isFinite(x)?x:0)*100)/100);
const r3=(x:number)=>nz0(Math.round((Number.isFinite(x)?x:0)*1000)/1000);
const nz0=(x:number)=>x===0?0:x;
const appOf=(s:GameState)=>{const a=G.app(s);return Number.isFinite(a)?a:50};
const inEU=(s:GameState,id:Id=s.me)=>Boolean(s.bl?.UE?s.bl.UE.includes(id):G.BL?.UE?.m?.includes(id));
const isMonR=(r:string)=>r==='abs'||r==='mcon'||r==='mpar';
const isAuthR=(r:string)=>r==='abs'||r==='part'||r==='junt';
const isMonRep=(a:string,b:string)=>isMonR(a)!==isMonR(b);
const isAuthShift=(s:GameState,r:string)=>G.isEl(s)&&isAuthR(r);
const EU_GUARD=new Set(['jud','pre','par','ant']);
const REF_HARD=new Set(['lim','nam','reg']);
const PHN=['Redactarea textului','Votul de aprobare','Referendum','Tranziție'];
const OPP='Asta decide guvernul.';

const fallbackReg=(id:Id)=>{
  const d=D[id]||{} as Partial<World>;
  if(d.gov==='mon')return d.ex==='pm'?'mpar':'mcon';
  if(d.gov==='aut')return'part';
  if(d.ex==='pres')return'prez';
  return'rpar';
};

const baseOf=(id:Id)=>{
  const row=P0&&typeof P0==='object'?(P0 as unknown as Record<string,string[]>)[id]:null;
  const r=row&&REG[row[0]]?row[0]:fallbackReg(id);
  const str=row&&typeof row[1]==='string'?row[1]:'';
  const def=REG[r]?.p||{};
  const p:number[]=new Array(NP);
  for(let i=0;i<NP;i++){
    const ch=str.charCodeAt(i)-48;
    p[i]=ch>=0&&ch<=3?ch:clamp(Math.round(def[PK[i]]??2),0,3);
  }
  return{r,p};
};

const normArr=(a:unknown,fb:number[]):number[]=>{
  const out:number[]=new Array(NP);
  for(let i=0;i<NP;i++){
    const v=Array.isArray(a)?a[i]:NaN;
    out[i]=Number.isFinite(v)?clamp(Math.round(v),0,3):fb[i];
  }
  return out;
};

const normX=(a:unknown,fb:number[]):number[]=>{
  const out:number[]=new Array(NP);
  for(let i=0;i<NP;i++){
    const v=Array.isArray(a)?a[i]:NaN;
    out[i]=Number.isFinite(v)?r2(clamp(v,0,3)):fb[i];
  }
  return out;
};

const ro=(s:GameState):IstState=>{
  const st=s&&s.i10&&typeof s.i10==='object'?s.i10:null;
  if(st&&Array.isArray(st.p)&&st.p.length===NP&&Array.isArray(st.p0)&&st.p0.length===NP&&Array.isArray(st.x)&&st.x.length===NP&&REG[st.r]){
    return st;
  }
  const b=baseOf(s?.me);
  const r=st&&REG[st.r]?st.r:b.r;
  const r0=st&&REG[st.r0]?st.r0:b.r;
  const p=normArr(st?.p,b.p);
  const p0=normArr(st?.p0,b.p);
  const x=normX(st?.x,p);
  return{
    v:1,r,r0,p,p0,x,
    q:st?.q&&PAR[st.q.k]?st.q:null,
    tr:st?.tr&&REG[st.tr.r]?st.tr:null,
    cd:st?.cd&&typeof st.cd==='object'?st.cd:{},
    o:st?.o&&typeof st.o==='object'?st.o:{},
    lg:Array.isArray(st?.lg)?st.lg:[]
  };
};

export const ensure=(s:GameState):IstState=>{
  const b=baseOf(s?.me);
  const st=s.i10&&typeof s.i10==='object'?s.i10:(s.i10={} as IstState);
  st.v=1;
  if(!REG[st.r])st.r=b.r;
  if(!REG[st.r0])st.r0=b.r;
  st.p=normArr(st.p,b.p);
  st.p0=normArr(st.p0,b.p);
  st.x=normX(st.x,st.p);
  if(st.q&&(!PAR[st.q.k]||!Number.isInteger(st.q.l)||st.q.l<0||st.q.l>3))st.q=null;
  if(st.q){
    if(!Number.isInteger(st.q.from))st.q.from=st.p[PI[st.q.k]];
    if(!Number.isFinite(st.q.m0))st.q.m0=s.m||0;
    if(!Number.isFinite(st.q.m1))st.q.m1=st.q.m0+2;
    st.q.ref=st.q.ref?1:0;
    st.q.b=r3(clamp(Number.isFinite(st.q.b)?st.q.b:0,-0.16,0.16));
    if(!Number.isFinite(st.q.pm))st.q.pm=-1;
    if(st.q.stg!=='ref')st.q.stg='vote';
  }
  if(st.tr&&!REG[st.tr.r])st.tr=null;
  if(st.tr){
    st.tr.ph=clamp(Math.round(Number.isFinite(st.tr.ph)?st.tr.ph:0),0,3);
    if(!Number.isFinite(st.tr.m0))st.tr.m0=s.m||0;
    if(!Number.isFinite(st.tr.nx))st.tr.nx=st.tr.m0+3;
    st.tr.sup=r1(clamp(Number.isFinite(st.tr.sup)?st.tr.sup:50,0,100));
    if(!Number.isFinite(st.tr.pm))st.tr.pm=-1;
    st.tr.skip=st.tr.skip?1:0;
    st.tr.auth=st.tr.auth?1:0;
  }
  if(!st.cd||typeof st.cd!=='object')st.cd={};
  if(!st.o||typeof st.o!=='object')st.o={};
  if(!Array.isArray(st.lg))st.lg=[];
  if(st.lg.length>12)st.lg.length=12;
  return st;
};

const addLog=(st:IstState,m:number,t:string)=>{
  st.lg.unshift({m,t});
  if(st.lg.length>12)st.lg.length=12;
};

export const cur=(s:GameState,k:string)=>{
  const i=PI[k];
  if(i==null)return 0;
  return ro(s).p[i];
};

export const levOf=(s:GameState,id:Id)=>{
  if(id===s.me)return ro(s).p.slice();
  const b=baseOf(id).p;
  const ov=ro(s).o[id]?.p;
  if(ov&&typeof ov==='object'){
    for(const[k,v]of Object.entries(ov)){
      const i=PI[k];
      if(i!=null&&Number.isFinite(v))b[i]=clamp(Math.round(v),0,3);
    }
  }
  return b;
};

export const regOf=(s:GameState,id:Id)=>{
  if(id===s.me)return ro(s).r;
  const ov=ro(s).o[id]?.r;
  if(ov&&REG[ov])return ov;
  return baseOf(id).r;
};

export const name=(s:GameState,id:Id)=>REG[regOf(s,id)]?.n||'';

const interpE=(arr:number[],x:number)=>{
  const v=clamp(x,0,arr.length-1);
  const lo=Math.floor(v);
  const hi=Math.min(arr.length-1,lo+1);
  return arr[lo]+(arr[hi]-arr[lo])*(v-lo);
};

export const eff=(s:GameState)=>{
  const st=ro(s);
  let g=0,sb=0,inf=0,lib=0,corr=0,law=0,put=0;
  for(let i=0;i<NP;i++){
    const x=st.x[i],p0=st.p0[i];
    if(Math.abs(x-p0)<1e-9)continue;
    const e=PAR[PK[i]].e;
    if(e.g)g+=interpE(e.g,x)-e.g[p0];
    if(e.st)sb+=interpE(e.st,x)-e.st[p0];
    if(e.inf)inf+=interpE(e.inf,x)-e.inf[p0];
    if(e.lib)lib+=interpE(e.lib,x)-e.lib[p0];
    if(e.corr)corr+=interpE(e.corr,x)-e.corr[p0];
    if(e.law)law+=interpE(e.law,x)-e.law[p0];
    if(e.put)put+=interpE(e.put,x)-e.put[p0];
  }
  if(st.tr&&st.tr.ph===3)sb-=6;
  return{
    g:r3(clamp(g,-0.4,0.4)),
    st:r3(clamp(sb,-8,8)),
    inf:r3(clamp(inf,-0.5,4)),
    exp:0,
    rev:0,
    lib:r3(clamp(lib,-30,30)),
    corr:r3(clamp(corr,-18,18)),
    law:r3(clamp(law,-35,45)),
    put:r3(clamp(put,-1,1)),
    m:{} as Nums
  };
};

export const aiEff=(s:GameState,id:Id)=>{
  if(!id||id===s.me||!s.C?.[id]||s.C[id].dead)return{g:0,st:0};
  const ov=ro(s).o[id]?.p;
  if(!ov||typeof ov!=='object')return{g:0,st:0};
  const b=baseOf(id).p;
  let g=0,sb=0;
  for(const[k,v]of Object.entries(ov)){
    const i=PI[k];
    if(i==null||!Number.isFinite(v))continue;
    const l=clamp(Math.round(v),0,3);
    const e=PAR[k].e;
    if(e.g)g+=e.g[l]-e.g[b[i]];
    if(e.st)sb+=e.st[l]-e.st[b[i]];
  }
  return{g:r3(clamp(g,-0.3,0.3)),st:r3(clamp(sb,-5,5))};
};

export const lawM=(s:GameState)=>r3(Math.max(0.6,1+eff(s).law/100));
export const cou=(s:GameState)=>r3(clamp(1+eff(s).put,0.4,2));

const conflictOf=(p:number[],k:string,l:number)=>{
  if(k==='cam'&&l===0){
    if(p[PI.par]>1)return'Nu poți desființa parlamentul cât timp există mai multe partide.';
    if(p[PI.nam]>=3)return'Nu poți desființa parlamentul cât timp el numește guvernul.';
    if(p[PI.mot]>=2)return'Nu poți desființa parlamentul cât timp guvernul poate cădea prin moțiune.';
  }
  if(k==='par'&&l>=2&&p[PI.cam]===0)return'Nu poți permite mai multe partide fără parlament.';
  if(k==='nam'&&l>=3&&p[PI.cam]===0)return'Parlamentul nu poate numi guvernul dacă nu există camere parlamentare.';
  if(k==='mot'&&l>=2&&p[PI.cam]===0)return'Guvernul nu poate cădea prin moțiune fără parlament.';
  return'';
};

const execUp=(k:string,from:number,l:number)=>{
  if(k==='vet')return l>from;
  if(['nam','dec','lim','cam','mot','diz','bug','par','jud','ccr','ant','sec','pre','ref','tra'].includes(k))return l<from;
  return false;
};

export const chWay=(s:GameState,k:string)=>{
  const p=PAR[k];
  if(!p)return{k:'maj',n:'Majoritate simplă',need:0.5};
  if(!G.isEl(s)){
    if(cur(s,'dec')<=1)return{k:'dec',n:'Decret',need:0};
    return{k:'maj',n:'Aviz în consiliu',need:0.5};
  }
  if(p.t==='lege')return{k:'maj',n:'Majoritate simplă',need:0.5};
  if(REF_HARD.has(k)&&cur(s,'ref')>=1)return{k:'ref',n:'Două treimi și referendum',need:0.667};
  return{k:'tr',n:'Două treimi din parlament',need:0.667};
};

export const chCost=(s:GameState,k:string,l:number)=>{
  const p=PAR[k];
  if(!p)return 0;
  let c=p.c;
  if(p.t==='lege')c*=0.7;
  if(appOf(s)<40)c*=1.25;
  if(!G.isEl(s))c*=0.75;
  if(inEU(s)&&EU_GUARD.has(k)&&l<1&&cur(s,k)>=1)c+=4;
  return Math.max(1,Math.round(c));
};

export const chWhy=(s:GameState,k:string,l:number)=>{
  if(s.op)return OPP;
  if(G.me(s)?.dead)return'Statul nu mai există.';
  if(!PAR[k]||!Number.isInteger(l)||l<0||l>3)return'Parametru sau treaptă invalidă.';
  const st=ro(s);
  const from=st.p[PI[k]];
  if(l===from)return'Această treaptă este deja în vigoare.';
  if(st.q)return'O altă reformă instituțională este deja în lucru.';
  if(st.tr)return'O tranziție constituțională este deja în curs.';
  if(Math.abs(l-from)>1)return'Poți schimba o singură treaptă o dată.';
  if((st.cd?.[k]||0)>s.m)return'După votul respins, poți relua reforma din '+dateOf(st.cd[k])+'.';
  if(G.isEl(s)&&((k==='par'&&l<2)||(k==='cam'&&l===0)))return'Întâi trebuie schimbată forma de stat.';
  const cf=conflictOf(st.p,k,l);
  if(cf)return cf;
  const cost=chCost(s,k,l);
  if((s.pc||0)<cost)return`Ai nevoie de ${nf(cost)} capital politic. Ai ${nf(Math.floor(s.pc||0))}.`;
  return'';
};

export const est=(s:GameState,k:string,l:number)=>{
  const p=PAR[k];
  if(!p||!Number.isInteger(l)||l<0||l>3)return{lib:0,corr:0,st:0,g:0,law:0,put:0};
  const from=cur(s,k);
  const d=(ek:keyof IspE)=>p.e[ek]?r3(p.e[ek]![l]-p.e[ek]![from]):0;
  return{lib:d('lib'),corr:d('corr'),st:d('st'),g:d('g'),law:d('law'),put:d('put')};
};

export const forc=(s:GameState,k:string,l:number)=>{
  const p=PAR[k];
  if(!p)return{y:0,tot:0,need:0,L:[] as ForceRow[]};
  const st=ro(s);
  const from=st.p[PI[k]];
  const dLib=p.e.lib?p.e.lib[l]-p.e.lib[from]:0;
  const upEx=execUp(k,from,l);
  const qB=st.q&&st.q.k===k&&st.q.l===l?(st.q.b||0):0;

  if(G.isEl(s)&&Array.isArray(s.par)&&s.par.length){
    const tot=sum(s.par,x=>x.s||0);
    const way=chWay(s,k);
    const need=way.k==='maj'?Math.floor(tot/2)+1:Math.ceil(tot*2/3);
    const ap=appOf(s);
    const L=s.par.map(pt=>{
      const seats=pt.s||0;
      const vp=Number.isFinite(pt.v)?pt.v:(tot?seats/tot*100:0);
      let pr=pt.me?0.94:pt.gov?0.48+((pt.rel??50)-50)/110:0.26+((pt.rel??50)-50)/220;
      if(dLib!==0)pr+=dLib*(pt.l||0)*0.045;
      if(k==='reg'){
        if(pt.k==='reg')pr+=(l-from)*0.28;
        if(pt.k==='nat'||(pt.l||0)<=-0.6)pr-=(l-from)*0.2;
      }
      if(k==='sis'||k==='pra'){
        const want=k==='sis'?(l-from):(from-l);
        if(vp<8)pr+=want*0.22;
        else if(vp>=16)pr-=want*0.16;
      }
      if(upEx){
        if(!pt.gov&&!pt.me)pr-=0.26;
        if((pt.l||0)>0.3&&!pt.me)pr-=0.12;
      }
      if(pt.deal>=s.m)pr+=0.25;
      pr+=qB*(pt.me?0.25:1);
      pr+=(ap-48)*0.004;
      if(way.k==='maj'&&pt.gov)pr+=0.08;
      pr=clamp(pr,0.02,pt.me?0.99:0.96);
      const y=clamp(Math.round(seats*pr),0,seats);
      return{n:pt.n,c:pt.c,s:seats,y};
    });
    return{y:sum(L,x=>x.y),tot,need,L:L as ForceRow[]};
  }

  const facs=Array.isArray(s.fac)?s.fac:[];
  const dAnt=k==='ant'?l-from:0;
  const dTra=k==='tra'?l-from:0;
  const dJud=k==='jud'?l-from:0;
  const dSec=k==='sec'?l-from:0;
  const dArm=k==='arm'?l-from:0;
  const dPar=k==='par'?l-from:0;
  const dNam=k==='nam'?l-from:0;
  const dLim=k==='lim'?l-from:0;
  const dReg=k==='reg'?l-from:0;
  const dDec=k==='dec'?l-from:0;
  const L=facs.map(f=>{
    let dl=0;
    if(f.k==='arm'){
      dl=-dArm*10+(upEx?3:0)-(dLib>3?3:0);
    }else if(f.k==='srv'){
      dl=-dSec*9+(dLib<0?3:dLib>2?-3:0);
    }else if(f.k==='olg'){
      dl=-dAnt*8-dTra*6-dJud*5;
    }else if(f.k==='par'){
      dl=-dPar*8-dNam*5-dLim*5;
    }else if(f.k==='prv'){
      dl=dReg*9;
    }
    if(dDec>0)dl+=1;
    return{n:f.n,lo:Math.round(clamp(dl,-18,18))};
  });
  return{y:0,tot:0,need:0,L:L as ForceRow[]};
};

const refEstOf=(s:GameState,q:IstQ)=>{
  const p=PAR[q.k];
  const dLib=p.e.lib?p.e.lib[q.l]-p.e.lib[q.from]:0;
  const st=G.me(s)?.st??50;
  return clamp(44+(appOf(s)-45)*0.45+dLib*1.4+(st-50)*0.16+(q.b||0)*100,12,88);
};

export const start=(s:GameState,k:string,l:number)=>{
  const w=chWhy(s,k,l);
  if(w)return w;
  if(G.free(s)<1)return'Agenda e plină luna asta.';
  const st=ensure(s);
  const cost=chCost(s,k,l);
  const way=chWay(s,k);
  const from=st.p[PI[k]];
  s.pc=clamp((s.pc||0)-cost);
  s.ag=Math.min(4,(s.ag||0)+1);
  const dur=G.isEl(s)?(PAR[k].t==='lege'?2:4):(way.k==='dec'?1:2);
  const ref=way.k==='ref'?1:0;
  st.q={k,l,from,m0:s.m,m1:s.m+dur,ref,b:0,pm:-1,stg:'vote'};
  return`${PAR[k].n}: ai pornit trecerea de la „${PAR[k].l[from][0]}” la „${PAR[k].l[l][0]}”. Cost: ${nf(cost)} capital politic. ${way.k==='dec'?'Decretul intră în vigoare':'Votul are loc'} în ${dateOf(st.q.m1)}.`;
};

export const pushWhy=(s:GameState)=>{
  if(s.op)return OPP;
  const q=ro(s).q;
  if(!q)return'Nu există nicio reformă instituțională în lucru.';
  if(q.pm===s.m)return'Ai mobilizat deja sprijin pentru reformă luna aceasta.';
  if((q.b||0)>=0.16)return'Ai atins deja limita maximă de sprijin suplimentar.';
  if((s.pc||0)<3)return'Ai nevoie de 3 capital politic.';
  return'';
};

export const push=(s:GameState)=>{
  const w=pushWhy(s);
  if(w)return w;
  const q=ensure(s).q!;
  s.pc=clamp((s.pc||0)-3);
  q.b=r3(Math.min(0.16,(q.b||0)+0.04));
  q.pm=s.m;
  return`Ai negociat susținere pentru ${PAR[q.k].n.toLowerCase()}. Bonusul ajunge la ${pc(q.b*100,0)}.`;
};

export const stopWhy=(s:GameState)=>{
  if(s.op)return OPP;
  if(!ro(s).q)return'Nu există nicio reformă instituțională în lucru.';
  return'';
};

export const stop=(s:GameState)=>{
  const w=stopWhy(s);
  if(w)return w;
  const st=ensure(s);
  const k=st.q!.k;
  st.q=null;
  s.pc=clamp((s.pc||0)-2);
  return`Ai retras proiectul pentru ${PAR[k].n.toLowerCase()}. Ai pierdut 2 capital politic.`;
};

const applyReform=(s:GameState,st:IstState,q:IstQ,howText:string)=>{
  const p=PAR[q.k];
  const dLib=p.e.lib?p.e.lib[q.l]-p.e.lib[q.from]:0;
  const dCorr=p.e.corr?p.e.corr[q.l]-p.e.corr[q.from]:0;
  const fBefore=Array.isArray(s.fac)?forc(s,q.k,q.l).L:null;
  st.p[PI[q.k]]=q.l;
  if(fBefore&&Array.isArray(s.fac)){
    for(let i=0;i<s.fac.length;i++){
      const d=fBefore[i]?.lo||0;
      if(d)s.fac[i].lo=clamp((s.fac[i].lo??50)+d,0,100);
    }
  }
  if(dLib>0)G.mood(s,{tin:clamp(dLib*0.6,0,5),cla:clamp(dLib*0.4,0,4),nat:-clamp(dLib*0.25,0,3)});
  else if(dLib<0)G.mood(s,{tin:clamp(dLib*0.7,-6,0),cla:clamp(dLib*0.5,-5,0),nat:clamp(-dLib*0.3,0,3)});
  if(dCorr<0)G.mood(s,{cla:clamp(-dCorr*0.4,0,3),ant:clamp(-dCorr*0.3,0,2)});
  if(Math.abs(dLib)>=2){
    const o=why(`Reformă: ${p.n}`);
    const dl=dLib>0?3:-3;
    for(const id of IDS){
      if(id!==s.me&&s.C?.[id]&&!s.C[id].dead&&D[id]?.gov==='dem')addRel(s,s.me,id,dl);
    }
    why(o);
  }
  addLog(st,s.m,`${p.n}: „${p.l[q.l][0]}” (${howText}).`);
  G.news(s,`${p.n}: ${p.l[q.l][0]}`,`Trecere de la „${p.l[q.from][0]}” (${howText}). Efectele se așază treptat în 18 luni.`,{me:1,big:p.t==='cons'?1:0});
  if(dLib<=-3&&!s.op&&(s.q||[]).length<1){
    (s.q??=[]).push({k:'ireac',lk:q.k,dl:dLib,tr:0});
  }
};

const failReform=(s:GameState,st:IstState,q:IstQ,howText:string)=>{
  const p=PAR[q.k];
  const c=G.me(s);
  st.cd[q.k]=s.m+6;
  if(c)c.st=clamp((c.st??50)-2);
  addLog(st,s.m,`${p.n}: respins (${howText}).`);
  G.news(s,`Reforma respinsă: ${p.n}`,`${howText}. Stabilitatea scade cu 2 puncte. Reluare posibilă din ${dateOf(st.cd[q.k])}.`,{me:1});
};

export const trInfo=(reg:string,s?:GameState)=>{
  const R=REG[reg];
  if(!R)return{gov:'',ex:'',changes:[] as {k:string;from:number;to:number}[]};
  const p=s?ro(s).p:baseOf('ROU').p;
  const changes:{k:string;from:number;to:number}[]=[];
  for(const[k,to]of Object.entries(R.p)){
    const from=p[PI[k]];
    if(from!==to)changes.push({k,from,to});
  }
  return{gov:R.gov,ex:R.ex,changes};
};

export const trCost=(s:GameState,reg:string)=>{
  if(isAuthShift(s,reg))return 40;
  const n=trInfo(reg,s).changes.length;
  return clamp(25+Math.round(Math.max(0,n-4)*2),25,40);
};

export const trWhy=(s:GameState,reg:string)=>{
  if(s.op)return OPP;
  if(G.me(s)?.dead)return'Statul nu mai există.';
  if(!REG[reg])return'Formă de stat invalidă.';
  const st=ro(s);
  if(reg===st.r)return'Aceasta este deja forma de stat actuală.';
  if(st.tr)return'O tranziție constituțională este deja în curs.';
  if(st.q)return'O reformă instituțională este deja în lucru.';
  if((st.cd?.tr||0)>s.m)return'După tranziția eșuată, poți încerca din nou în '+dateOf(st.cd.tr)+'.';
  if(isAuthShift(s,reg)){
    const c=G.me(s),ap=appOf(s);
    if((c?.st??50)>=45&&ap<=62)return`Pentru un regim fără alegeri libere, stabilitatea trebuie să fie sub 45 (acum ${nf(c?.st??50)}) sau încrederea peste ${pc(62,0)} (acum ${pc(ap,0)}).`;
  }
  const cost=trCost(s,reg);
  if((s.pc||0)<cost)return`Ai nevoie de ${nf(cost)} capital politic. Ai ${nf(Math.floor(s.pc||0))}.`;
  return'';
};

export const trStart=(s:GameState,reg:string)=>{
  const w=trWhy(s,reg);
  if(w)return w;
  if(G.free(s)<1)return'Agenda e plină luna asta.';
  const st=ensure(s);
  const cost=trCost(s,reg);
  const auth=isAuthShift(s,reg)?1:0;
  s.pc=clamp((s.pc||0)-cost);
  s.ag=Math.min(4,(s.ag||0)+1);
  const c=G.me(s),ap=appOf(s);
  let sup=46+(ap-48)*0.45+((c?.st??50)-50)*0.12;
  if(auth)sup-=12;
  sup=r1(clamp(sup,15,85));
  st.tr={r:reg,ph:0,m0:s.m,nx:s.m+3,sup,pm:-1,skip:0,auth};
  if(auth){
    const o=why(`Tranziție spre ${REG[reg].n}`);
    for(const id of IDS){
      if(id!==s.me&&s.C?.[id]&&!s.C[id].dead&&D[id]?.gov==='dem')addRel(s,s.me,id,-25);
    }
    why(o);
    if(inEU(s)){
      G.news(s,'Avertisment din Uniunea Europeană',`Tranziția spre ${REG[reg].n} atrage critici oficiale și discuții privind fondurile și dreptul de vot.`,{me:1,big:1});
    }
  }
  addLog(st,s.m,`Începe tranziția spre ${REG[reg].n}.`);
  G.news(s,`Tranziție constituțională: ${REG[reg].n}`,`Redactarea textului durează trei luni. Susținerea inițială: ${pc(sup,0)}.`,{me:1,big:1});
  return`Ai început tranziția spre ${REG[reg].n}. Cost: ${nf(cost)} capital politic. Redactarea se încheie în ${dateOf(st.tr.nx)}.`;
};

export const trPushWhy=(s:GameState)=>{
  if(s.op)return OPP;
  const tr=ro(s).tr;
  if(!tr)return'Nu există nicio tranziție constituțională în curs.';
  if(tr.ph>=3)return'Votul a trecut deja. Urmează perioada de tranziție.';
  if(tr.pm===s.m)return'Ai susținut deja tranziția luna aceasta.';
  if((s.pc||0)<5)return'Ai nevoie de 5 capital politic.';
  return'';
};

export const trPush=(s:GameState)=>{
  const w=trPushWhy(s);
  if(w)return w;
  const tr=ensure(s).tr!;
  s.pc=clamp((s.pc||0)-5);
  tr.sup=r1(clamp(tr.sup+6,0,100));
  tr.pm=s.m;
  return`Susținerea pentru tranziția spre ${REG[tr.r].n} a urcat la ${pc(tr.sup,0)}.`;
};

export const trStopWhy=(s:GameState)=>{
  if(s.op)return OPP;
  if(!ro(s).tr)return'Nu există nicio tranziție constituțională în curs.';
  return'';
};

export const trStop=(s:GameState)=>{
  const w=trStopWhy(s);
  if(w)return w;
  const st=ensure(s);
  const rn=REG[st.tr!.r].n;
  const inPh3=st.tr!.ph===3;
  st.tr=null;
  s.pc=clamp((s.pc||0)-4);
  if(inPh3&&G.me(s))G.me(s).st=clamp((G.me(s).st??50)-3);
  addLog(st,s.m,`Tranziția spre ${rn} a fost oprită.`);
  return`Ai oprit tranziția spre ${rn}. Cost: 4 capital politic${inPh3?' și 3 puncte de stabilitate':''}.`;
};

export const trSkipWhy=(s:GameState)=>{
  if(s.op)return OPP;
  const st=ro(s);
  if(!st.tr||st.tr.ph!==2)return'Poți sări peste referendum doar în etapa de referendum.';
  if(isMonRep(st.r,st.tr.r))return'Între monarhie și republică referendumul este obligatoriu.';
  if(G.isEl(s)||st.p[PI.dec]>1)return'Doar un regim bazat pe decrete poate sări peste referendum.';
  return'';
};

export const trSkip=(s:GameState)=>{
  const w=trSkipWhy(s);
  if(w)return w;
  const st=ensure(s),tr=st.tr!;
  const c=G.me(s);
  if(c)c.st=clamp((c.st??50)-8);
  const o=why('Referendum anulat în tranziție');
  for(const id of IDS){
    if(id!==s.me&&s.C?.[id]&&!s.C[id].dead&&D[id]?.gov==='dem')addRel(s,s.me,id,-15);
  }
  why(o);
  tr.skip=1;
  tr.ph=3;
  tr.nx=s.m+6;
  addLog(st,s.m,`Referendum ocolit pentru ${REG[tr.r].n} (stabilitate −8).`);
  G.news(s,`Referendum anulat: ${REG[tr.r].n}`,'Tranziția continuă fără vot popular. Stabilitatea scade cu 8 puncte, iar relațiile cu democrațiile scad cu 15.',{me:1,big:1});
  return`Ai ocolit referendumul. Stabilitatea scade cu 8 puncte, iar tranziția de șase luni începe până în ${dateOf(tr.nx)}.`;
};

const stepQ=(s:GameState,st:IstState)=>{
  const q=st.q;
  if(!q||s.m<q.m1)return;
  const p=PAR[q.k];
  if(q.stg==='ref'){
    const pct=r1(clamp(refEstOf(s,q)+(rnd(s)-0.5)*10,8,92));
    if(pct>=50)applyReform(s,st,q,`referendum: ${pc(pct,1)} pentru`);
    else failReform(s,st,q,`referendum respins cu ${pc(pct,1)}`);
    st.q=null;
    return;
  }
  if(G.isEl(s)){
    const f=forc(s,q.k,q.l);
    const y=clamp(Math.round(f.y+(rnd(s)-0.5)*f.tot*0.08),0,f.tot);
    if(y>=f.need){
      if(q.ref){
        q.stg='ref';
        q.m1=s.m+2;
        G.news(s,`Referendum peste două luni: ${p.n}`,`Parlamentul a votat ${y} din ${f.tot}. Decizia finală merge la cetățeni în ${dateOf(q.m1)}.`,{me:1});
        return;
      }
      applyReform(s,st,q,`${y} de voturi din ${f.tot}`);
    }else{
      failReform(s,st,q,`${y} din ${f.tot}, necesar ${f.need}`);
    }
    st.q=null;
    return;
  }
  const way=chWay(s,q.k);
  if(way.k==='dec'){
    applyReform(s,st,q,'decret');
    st.q=null;
    return;
  }
  const facs=Array.isArray(s.fac)&&s.fac.length?s.fac:[];
  const wl=facs.length?sum(facs,f=>f.lo*f.w)/Math.max(0.01,sum(facs,f=>f.w)):55;
  const sc=wl+(q.b||0)*100+(rnd(s)-0.5)*10;
  if(sc>=45)applyReform(s,st,q,`consiliu: ${nf(sc,0)} din 100`);
  else failReform(s,st,q,`consiliul a respins (${nf(sc,0)} din 100)`);
  st.q=null;
};

const stepTr=(s:GameState,st:IstState)=>{
  const tr=st.tr;
  if(!tr)return;
  const c=G.me(s),ap=appOf(s);
  const drift=(ap-48)*0.04+((c?.st??50)-50)*0.02+(rnd(s)-0.5)*3.5;
  tr.sup=r1(clamp(tr.sup+drift,5,95));

  if(tr.auth&&rnd(s)<0.35){
    if(c)c.st=clamp((c.st??50)-2);
    tr.sup=r1(clamp(tr.sup-2.5,5,95));
    if(!s.op&&(s.q||[]).length<1&&(st.cd.pr||0)<=s.m){
      st.cd.pr=s.m+2;
      (s.q??=[]).push({k:'ireac',lk:'',dl:-3,tr:1});
    }else if((st.cd.prn||0)<=s.m){
      st.cd.prn=s.m+3;
      G.news(s,'Proteste împotriva tranziției',`Mii de oameni contestă trecerea spre ${REG[tr.r].n}. Susținerea coboară la ${pc(tr.sup,0)}.`,{me:1});
    }
  }

  if(s.m<tr.nx)return;
  const R=REG[tr.r];
  if(tr.ph===0){
    tr.ph=1;
    tr.nx=s.m+2;
    G.news(s,`Proiectul constituțional e gata: ${R.n}`,`Votul de aprobare are loc în ${dateOf(tr.nx)}. Susținere: ${pc(tr.sup,0)}.`,{me:1});
    return;
  }
  if(tr.ph===1){
    let ok=false,how='';
    if(G.isEl(s)&&Array.isArray(s.par)&&s.par.length){
      const tot=sum(s.par,x=>x.s||0);
      const pct=clamp(50+(tr.sup-48)*0.72+(rnd(s)-0.5)*14,15,96);
      const y=clamp(Math.round(tot*pct/100),0,tot);
      const need=Math.ceil(tot*2/3);
      ok=y>=need;
      how=`${y} din ${tot} de voturi, necesar ${need}`;
    }else{
      const facs=Array.isArray(s.fac)&&s.fac.length?s.fac:[];
      const wl=facs.length?sum(facs,f=>f.lo*f.w)/Math.max(0.01,sum(facs,f=>f.w)):tr.sup;
      const sc=wl+(tr.sup-50)*0.35+(rnd(s)-0.5)*8;
      ok=sc>=52;
      how=`sprijin ponderat ${nf(sc,0)} din 100`;
    }
    if(!ok){
      const pen=tr.auth?12:6;
      if(c)c.st=clamp((c.st??50)-pen);
      st.cd.tr=s.m+12;
      addLog(st,s.m,`Tranziția spre ${R.n} a eșuat (${how}).`);
      G.news(s,`Tranziție eșuată: ${R.n}`,`Aprobarea a picat (${how}). Stabilitatea scade cu ${pen} puncte.`,{me:1,big:1});
      st.tr=null;
      return;
    }
    tr.ph=2;
    tr.nx=s.m+2;
    G.news(s,`Tranziție aprobată: ${R.n}`,`Trecere de etapă (${how}). Referendumul este programat pentru ${dateOf(tr.nx)}.`,{me:1,big:1});
    return;
  }
  if(tr.ph===2){
    const pct=r1(clamp(tr.sup+(rnd(s)-0.5)*12,8,92));
    if(pct<50){
      const pen=tr.auth?12:6;
      if(c)c.st=clamp((c.st??50)-pen);
      st.cd.tr=s.m+12;
      addLog(st,s.m,`Referendum respins pentru ${R.n} (${pc(pct,1)}).`);
      G.news(s,`Referendum respins: ${R.n}`,`Doar ${pc(pct,1)} dintre votanți au susținut schimbarea. Stabilitatea scade cu ${pen} puncte.`,{me:1,big:1});
      st.tr=null;
      return;
    }
    tr.ph=3;
    tr.nx=s.m+6;
    G.news(s,`Referendum aprobat: ${R.n}`,`${pc(pct,1)} au votat pentru. Urmează șase luni de tranziție instituțională.`,{me:1,big:1});
    return;
  }
  for(const[k,v]of Object.entries(R.p))st.p[PI[k]]=v;
  st.r=tr.r;
  st.tr=null;
  if(typeof G.setReg==='function')G.setReg(s,R.gov,R.ex);
  addLog(st,s.m,`Noua formă de stat: ${R.n}.`);
  G.news(s,`Noua formă de stat: ${R.n}`,'Tranziția constituțională s-a încheiat, iar noile instituții sunt în vigoare.',{me:1,big:1});
};

const stepEvents=(s:GameState,st:IstState)=>{
  if(s.op||(s.q||[]).length>=1||(st.cd.ev||0)>s.m)return;
  if(st.q){
    if(['jud','ccr','ant'].includes(st.q.k)&&rnd(s)<0.22){
      st.cd.ev=s.m+4;
      (s.q??=[]).push({k:'ijud',rk:st.q.k});
      return;
    }
    if(G.isEl(s)&&rnd(s)<0.18){
      st.cd.ev=s.m+4;
      (s.q??=[]).push({k:'iparl',rk:st.q.k});
      return;
    }
    if(PAR[st.q.k].t==='cons'&&rnd(s)<0.15){
      st.cd.ev=s.m+4;
      (s.q??=[]).push({k:'icons',md:'q',rk:st.q.k});
      return;
    }
    if(st.p[PI.arm]<=1&&rnd(s)<0.2){
      st.cd.ev=s.m+4;
      (s.q??=[]).push({k:'igen',md:'q'});
      return;
    }
    return;
  }
  if(st.tr){
    if(st.tr.ph===0&&rnd(s)<0.22){
      st.cd.ev=s.m+4;
      (s.q??=[]).push({k:'icons',md:'tr',rn:REG[st.tr.r].n});
      return;
    }
    if(st.p[PI.arm]<=1&&rnd(s)<0.22){
      st.cd.ev=s.m+4;
      (s.q??=[]).push({k:'igen',md:'tr'});
      return;
    }
    return;
  }
  if(st.p[PI.reg]<=1&&Array.isArray(s.gv?.rg)){
    const L:{i:number;n:string}[]=[];
    for(let i=0;i<s.gv.rg.length;i++){
      const rg=s.gv.rg[i];
      if(rg&&!rg.out&&rg.sup>45)L.push({i,n:rg.n});
    }
    if(L.length&&rnd(s)<0.08){
      const x=pick(s,L);
      st.cd.ev=s.m+6;
      (s.q??=[]).push({k:'ireg',ri:x.i,rn:x.n});
    }
  }
};

const stepWorld=(s:GameState,st:IstState)=>{
  if(s.m<6||rnd(s)>=1/9)return;
  const cands:{id:Id;k:string;from:number;to:number;dir:number}[]=[];
  for(const id of IDS){
    if(id===s.me||!s.C?.[id]||s.C[id].dead)continue;
    const d=D[id],c=s.C[id];
    let opts:string[]|null=null,dir=0;
    if(d.gov!=='dem'){opts=['lim','pre','jud'];dir=-1;}
    else if(c.st<35){opts=['dec'];dir=-1;}
    else if(c.st>=60&&devOf(id)>=68){opts=['tra','reg','vas'];dir=1;}
    if(!opts)continue;
    const levs=levOf(s,id);
    for(const k of opts){
      const from=levs[PI[k]];
      const to=from+dir;
      if(to<0||to>3||conflictOf(levs,k,to))continue;
      cands.push({id,k,from,to,dir});
    }
  }
  if(!cands.length)return;
  const ch=pick(s,cands);
  const ov:IstOther=st.o[ch.id]||(st.o[ch.id]={});
  ov.p=ov.p&&typeof ov.p==='object'?ov.p:{};
  ov.p[ch.k]=ch.to;
  s.C[ch.id].st=clamp((s.C[ch.id].st??50)+(ch.dir>0?2:-2),5,95);
  G.news(s,`${N(ch.id)}: ${PAR[ch.k].n.toLowerCase()} trece la „${PAR[ch.k].l[ch.to][0]}”`,`Anterior era „${PAR[ch.k].l[ch.from][0]}”.`,{c:ch.id});
};

// un regim căzut altfel decât prin reformă (revoluție, mișcarea ta) aduce regulile noului tip de stat
const sync=(s:GameState,st:IstState)=>{const e=G.isEl(s)?1:0;if(st.el==null)st.el=e;if(st.el===e)return;st.el=e;const r=e?((s.ex||D[s.me].ex)==='pres'?'prez':'rpar'):'part';if((REG[st.r].gov==='dem')===!!e)return;st.r=r;st.tr=null;st.q=null;for(const[k,v]of Object.entries(REG[r].p))st.p[PI[k]]=v};
export const step=(s:GameState)=>{
  const st=ensure(s);sync(s,st);
  if(s.C?.[s.me]&&!s.C[s.me].dead){
    for(let i=0;i<NP;i++){
      const d=st.p[i]-st.x[i];
      if(Math.abs(d)>0.005){
        const nx=st.x[i]+d/18;
        st.x[i]=Math.abs(st.p[i]-nx)<0.01?st.p[i]:r2(nx);
      }else{
        st.x[i]=st.p[i];
      }
    }
    stepQ(s,st);
    stepTr(s,st);
    stepEvents(s,st);
  }
  stepWorld(s,st);
};

export const EVS:Record<string,Ev>={
  ireac:(s,q)=>{
    if(s.op)return null;
    const trTxt=q.tr?'tranziția constituțională':(q.lk&&PAR[q.lk]?`schimbarea la „${PAR[q.lk].n}”`:'ultima reformă instituțională');
    const c=G.me(s);
    if(!c||c.dead)return null;
    return{
      t:'Proteste în capitală',
      b:`Mii de oameni protestează față de ${trTxt} (libertăți ${nf(q.dl||-3)}). Cer oprirea măsurii.`,
      r:'int',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Deschizi dialog public','−3 capital politic, stabilitate +2',()=>{
          const st=ensure(s);
          s.pc=clamp((s.pc||0)-3);
          c.st=clamp((c.st??50)+2);
          G.mood(s,{tin:2,cla:2});
          if(st.tr)st.tr.sup=r1(clamp(st.tr.sup-2,5,95));
          return'Au început discuții publice. Tensiunea în stradă scade, iar stabilitatea urcă cu 2 puncte.';
        }],
        ['Menții măsura fără negocieri','Stabilitate −3',()=>{
          c.st=clamp((c.st??50)-3);
          G.mood(s,{tin:-3,cla:-2});
          return'Protestele continuă câteva seri. Stabilitatea scade cu 3 puncte.';
        }],
        ['Împrăștii mulțimea','Libertăți −3, relații cu democrațiile −5',()=>{
          s.flags=s.flags||{};
          s.flags.lib=r2((s.flags.lib||0)-3);
          c.lib=clamp((c.lib??50)-3);
          c.st=clamp((c.st??50)+2);
          G.mood(s,{tin:-5,cla:-4,nat:2});
          const o=why('Dispersarea protestelor');
          for(const id of IDS){
            if(id!==s.me&&s.C?.[id]&&!s.C[id].dead&&D[id]?.gov==='dem')addRel(s,s.me,id,-5);
          }
          why(o);
          return'Străzile s-au eliberat. Libertățile scad cu 3 puncte, iar relațiile cu democrațiile pierd 5 puncte.';
        }]
      ]
    };
  },
  ijud:(s,q)=>{
    if(s.op)return null;
    const st=ro(s);
    if(!st.q||!['jud','ccr','ant'].includes(st.q.k))return null;
    const pn=PAR[st.q.k].n;
    return{
      t:'Judecătorii contestă reforma',
      b:`Magistrații cer oprirea schimbării la „${pn}”, invocând riscuri pentru independența justiției.`,
      r:'jus',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Oprești reforma','−2 capital politic, stabilitate +2',()=>{
          const sm=ensure(s);
          sm.q=null;
          s.pc=clamp((s.pc||0)-2);
          if(G.me(s))G.me(s).st=clamp((G.me(s).st??50)+2);
          G.mood(s,{cla:2});
          return`Ai oprit reforma pentru ${pn.toLowerCase()}. Stabilitatea urcă cu 2 puncte.`;
        }],
        ['Amâni o lună pentru consultări','Vot întârziat cu o lună, sprijin +4',()=>{
          const sm=ensure(s);
          if(!sm.q)return'Reforma nu mai este în lucru.';
          sm.q.m1+=1;
          sm.q.b=r3(Math.min(0.16,(sm.q.b||0)+0.04));
          return`Votul pentru ${pn.toLowerCase()} se mută în ${dateOf(sm.q.m1)}, cu sprijin crescut.`;
        }],
        ['Continui fără modificări','Stabilitate −3, sprijin −3',()=>{
          const sm=ensure(s);
          if(G.me(s))G.me(s).st=clamp((G.me(s).st??50)-3);
          if(sm.q)sm.q.b=r3(Math.max(-0.08,(sm.q.b||0)-0.03));
          return'Reforma merge înainte în calendar. Stabilitatea scade cu 3 puncte.';
        }]
      ]
    };
  },
  ireg:(s,q)=>{
    if(s.op)return null;
    const rg=s.gv?.rg?.[q.ri];
    if(!rg||rg.out)return null;
    const invX=G.unit(s)*3;
    return{
      t:`${rg.n}: cerere de competențe locale`,
      b:`Sprijinul regional pentru autonomie este la ${pc(rg.sup,0)}. Autoritățile locale cer mai multă putere decât permite legea actuală.`,
      r:'dez',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Promiți analiză de descentralizare','−3 capital politic, sprijin autonomist −6',()=>{
          s.pc=clamp((s.pc||0)-3);
          rg.sup=r1(clamp(rg.sup-6,2,95));
          if(G.me(s))G.me(s).st=clamp((G.me(s).st??50)+2);
          return`${rg.n}: sprijinul pentru autonomie scade la ${pc(rg.sup,0)}.`;
        }],
        ['Aloci fonduri regionale',`${M(invX)} din fond`,()=>{
          G.pay(s,invX,'inf',`Investiții locale: ${rg.n}`);
          rg.sup=r1(clamp(rg.sup-4,2,95));
          return`Ai alocat ${M(invX)} pentru ${rg.n}. Sprijinul scade la ${pc(rg.sup,0)}.`;
        }],
        ['Respingi cererea','Stabilitate −2, sprijin autonomist +5',()=>{
          rg.sup=r1(clamp(rg.sup+5,2,95));
          if(G.me(s))G.me(s).st=clamp((G.me(s).st??50)-2);
          G.mood(s,{nat:2});
          return`Ai respins solicitarea. În ${rg.n} sprijinul urcă la ${pc(rg.sup,0)}.`;
        }]
      ]
    };
  },
  iparl:(s,q)=>{
    if(s.op)return null;
    const st=ro(s);
    if(!st.q||!G.isEl(s))return null;
    const pn=PAR[st.q.k].n;
    return{
      t:'Parlamentul cere un compromis',
      b:`Comisia de specialitate întoarce proiectul pentru „${pn}” și cere modificări tehnice înainte de vot.`,
      r:'cab',
      a:{pop:0,teh:0,dur:1},
      o:[
        ['Accepți amânarea de două luni','Sprijin suplimentar +8',()=>{
          const sm=ensure(s);
          if(!sm.q)return'Proiectul nu mai este în lucru.';
          sm.q.m1+=2;
          sm.q.b=r3(Math.min(0.16,(sm.q.b||0)+0.08));
          return`Votul se mută în ${dateOf(sm.q.m1)}. Sprijinul suplimentar urcă la ${pc(sm.q.b*100,0)}.`;
        }],
        ['Refuzi amendamentele','Sprijin −4, stabilitate −2',()=>{
          const sm=ensure(s);
          if(sm.q)sm.q.b=r3(Math.max(-0.08,(sm.q.b||0)-0.04));
          if(G.me(s))G.me(s).st=clamp((G.me(s).st??50)-2);
          return'Proiectul rămâne la votul inițial. Stabilitatea scade cu 2 puncte.';
        }]
      ]
    };
  },
  icons:(s,q)=>{
    if(s.op)return null;
    const st=ro(s);
    const isTr=q.md==='tr';
    if(isTr&&!st.tr)return null;
    if(!isTr&&!st.q)return null;
    const subj=isTr?REG[st.tr!.r].n:PAR[st.q!.k].n;
    return{
      t:'Greșeală semnalată în text',
      b:`Experții constituționali au găsit o neconcordanță în proiectul pentru „${subj}”.`,
      r:'jus',
      a:{pop:0,teh:0,dur:1},
      o:[
        ['Corectezi textul într-o lună','Calendar întârziat cu o lună',()=>{
          const sm=ensure(s);
          if(isTr&&sm.tr){
            sm.tr.nx+=1;
            return`Textul va fi corectat. Următoarea etapă trece în ${dateOf(sm.tr.nx)}.`;
          }
          if(!isTr&&sm.q){
            sm.q.m1+=1;
            return`Textul va fi corectat. Votul trece în ${dateOf(sm.q.m1)}.`;
          }
          return'Proiectul nu mai este activ.';
        }],
        ['Continui cu textul actual','Susținere −6, stabilitate −2',()=>{
          const sm=ensure(s);
          if(G.me(s))G.me(s).st=clamp((G.me(s).st??50)-2);
          if(isTr&&sm.tr){
            sm.tr.sup=r1(clamp(sm.tr.sup-6,5,95));
            return`Ai păstrat textul. Susținerea scade la ${pc(sm.tr.sup,0)}.`;
          }
          if(!isTr&&sm.q){
            sm.q.b=r3(Math.max(-0.08,(sm.q.b||0)-0.06));
            return'Ai păstrat textul. Sprijinul pentru reformă scade, iar stabilitatea pierde 2 puncte.';
          }
          return'Proiectul nu mai este activ.';
        }]
      ]
    };
  },
  igen:(s,q)=>{
    if(s.op)return null;
    const st=ro(s);
    if(!st.q&&!st.tr)return null;
    const payX=G.unit(s)*3;
    const arm=Array.isArray(s.fac)?s.fac.find(f=>f.k==='arm'):null;
    return{
      t:'Întrebări din partea generalilor',
      b:'Conducerea armatei cere clarificări privind statutul și bugetul forțelor armate după schimbările propuse.',
      r:'apa',
      a:{pop:1,teh:1,dur:0},
      o:[
        ['Garantezi buget suplimentar',`${M(payX)} din fond`,()=>{
          const sm=ensure(s);
          G.pay(s,payX,'apa','Garanții pentru armată');
          if(arm)arm.lo=clamp((arm.lo??50)+10,0,100);
          if(sm.tr)sm.tr.sup=r1(clamp(sm.tr.sup+4,5,95));
          return`Ai alocat ${M(payX)} armatei. Tensiunea cu militarii scade.`;
        }],
        ['Oferi loc în consiliul consultativ','−4 capital politic, libertăți −2',()=>{
          s.pc=clamp((s.pc||0)-4);
          s.flags=s.flags||{};
          s.flags.lib=r2((s.flags.lib||0)-2);
          if(G.me(s))G.me(s).lib=clamp((G.me(s).lib??50)-2);
          if(arm)arm.lo=clamp((arm.lo??50)+5,0,100);
          return'Generalii primesc un rol consultativ. Libertățile scad cu 2 puncte.';
        }],
        ['Refuzi garanții speciale','Stabilitate −3, libertăți +2',()=>{
          s.flags=s.flags||{};
          s.flags.lib=r2((s.flags.lib||0)+2);
          if(G.me(s)){
            G.me(s).lib=clamp((G.me(s).lib??50)+2);
            G.me(s).st=clamp((G.me(s).st??50)-3);
          }
          if(arm)arm.lo=clamp((arm.lo??50)-12,0,100);
          return'Armata primește aceleași reguli ca restul instituțiilor. Stabilitatea scade cu 3 puncte.';
        }]
      ]
    };
  }
};

export const view=(s:GameState)=>{
  const st=ro(s);
  const groups=Object.entries(GRI).map(([g,gn])=>({
    g,
    n:gn,
    rows:PK.filter(k=>PAR[k].g===g).map(k=>{
      const i=PI[k],l=st.p[i],l0=st.p0[i];
      return{
        k,
        n:PAR[k].n,
        t:PAR[k].t,
        l,
        ln:PAR[k].l[l][0],
        ld:PAR[k].l[l][1],
        l0,
        x:r2(st.x[i]),
        mv:Math.abs(st.x[i]-l)>0.01?1:0
      };
    })
  }));
  const q=st.q?{
    k:st.q.k,
    n:PAR[st.q.k].n,
    l:st.q.l,
    ln:PAR[st.q.k].l[st.q.l][0],
    from:st.q.from,
    fn:PAR[st.q.k].l[st.q.from][0],
    m0:st.q.m0,
    m1:st.q.m1,
    d0:dateOf(st.q.m0),
    d1:dateOf(st.q.m1),
    ref:st.q.ref,
    stg:st.q.stg||'vote',
    b:r3(st.q.b||0),
    way:chWay(s,st.q.k),
    sup:forc(s,st.q.k,st.q.l),
    refEst:st.q.ref?r1(refEstOf(s,st.q)):null
  }:null;
  const tr=st.tr?{
    r:st.tr.r,
    n:REG[st.tr.r]?.n||'',
    ph:st.tr.ph,
    phN:PHN[st.tr.ph]||'',
    m0:st.tr.m0,
    nx:st.tr.nx,
    d0:dateOf(st.tr.m0),
    dn:dateOf(st.tr.nx),
    sup:r1(st.tr.sup),
    auth:st.tr.auth?1:0,
    skip:st.tr.skip?1:0,
    canSkip:!trSkipWhy(s),
    info:trInfo(st.tr.r,s)
  }:null;
  return{
    r:st.r,
    name:REG[st.r]?.n||'',
    groups,
    q,
    tr,
    lg:st.lg.slice()
  };
};
