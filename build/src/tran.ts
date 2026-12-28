// MODUL tran.js
// Transport și logistică: rețea, politici de mobilitate, întreținere, companie aeriană
import {D,IDS,clamp,sum,rnd,pick,nf,M,pc,N,V,rel,addRel,why,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as SC from './sec';
import * as T from './tax';
import * as X from './cons';
import TD from './trd.json';
import type {GameState,Id,Nums,Ev,Mine,TranK,TranLv,TranMet,TranOwn,TranState} from './types';
/** tramvai km, metrou km, mașini la mie, navetă, congestie, pe jos, marfă pe șine, pasageri, aeroporturi, porturi, compania */
type TranRow=[number,number,number,number,number,number,number,number,number,number,[string,string]?];
interface TranPol{n:string;d:string;c:number;lv:{n:string;d:string;exp:number;rev:number}[];g:Nums}
type TranEv={k:string;nb?:Id|null;w?:string};

const PK:TranK[]=['cong','ev','tic','mk','mar'];
const TR_K=['aut','dru','cf','hsr','met','por','aer','tram','pie','hal','gan','gac','gaf','aeg','aek'];
const HEAVY_MB=new Set(['hsr','met']);
const SL_N=['Întâi compania noastră','Egal pentru toți','Întâi cine aduce rute noi'];
const OIL0=91;
const DEF_ROW:TranRow=[0,0,150,28,30,50,10,0.5,1,0];

const fin=(x:any,f=0):number=>Number.isFinite(x)?x:f;
const r3=(x:number)=>{const y=Math.round(fin(x,0)*1000)/1000;return y===0?0:y};
const r1=(x:number)=>{const y=Math.round(fin(x,0)*10)/10;return y===0?0:y};
const r2=(x:number)=>{const y=Math.round(fin(x,0)*100)/100;return y===0?0:y};
const tdOf=(id:Id):TranRow=>Array.isArray((TD as unknown as Record<Id,TranRow>)[id])?(TD as unknown as Record<Id,TranRow>)[id]:DEF_ROW;
const netOf=(id:Id):number[]=>{const n=X.net?.(id);return Array.isArray(n)&&n.length>=11?n:[0,40,0,1,0,0,0,0,0,0,0]};
const inEU=(s:GameState,id=s.me)=>!!(s.bl?.UE?.includes(id));
const gdOf=(s:GameState,id=s.me)=>Math.max(0.05,fin(s.C?.[id]?.gdp,D[id]?.gdp||0.05));
const popOf=(s:GameState,id=s.me)=>Math.max(0.01,fin(s.C?.[id]?.pop,D[id]?.pop||0.01));
const doneOf=(s:GameState,k:string)=>Math.max(0,fin(s.con?.d?.[k],0));
const oilNow=(s:GameState)=>Math.max(20,fin(s.oil,OIL0));
const ownShare=(o:TranOwn|null)=>o==='S'?1:o==='M'?0.51:0;

export const POL:Record<TranK,TranPol>={
 cong:{
  n:'Taxa de aglomerație',
  d:'Taxă pentru circulația auto în orașele mari.',
  c:6,
  lv:[
   {n:'Fără taxă',d:'Oricine intră cu mașina în oraș fără plată.',exp:0,rev:0},
   {n:'În centru, la ore de vârf',d:'Plată pentru zona centrală în intervalele aglomerate.',exp:0.01,rev:0.08},
   {n:'În tot orașul',d:'Taxă zilnică pentru traficul auto urban.',exp:0.02,rev:0.16},
   {n:'După kilometri',d:'Taxă proporțională cu distanța parcursă în oraș.',exp:0.03,rev:0.24}
  ],
  g:{tin:1.4,cla:-2.1,ant:-1.5,mun:-1.4,fer:-0.5}
 },
 ev:{
  n:'Reguli pentru mașini electrice',
  d:'Măsuri pentru înnoirea parcului auto.',
  c:6,
  lv:[
   {n:'Fără reguli',d:'Piața decide ce tip de mașini se vând.',exp:0,rev:0},
   {n:'Bonus la cumpărare',d:'Statul acoperă o parte din prețul mașinilor electrice.',exp:0.11,rev:0},
   {n:'Cotă obligatorie pentru vânzători',d:'Dealeri și producători trebuie să atingă o cotă electrică.',exp:0.05,rev:0},
   {n:'Fără mașini noi pe benzină',d:'Toate autoturismele noi vândute sunt electrice.',exp:0.03,rev:0}
  ],
  g:{tin:2,cla:0.8,ant:-1.6,mun:-1,fer:-1.5}
 },
 tic:{
  n:'Bilete pentru transport public',
  d:'Subvenții pentru autobuze, tramvaie, metrou și trenuri urbane.',
  c:5,
  lv:[
   {n:'Preț întreg',d:'Călătorii plătesc costul obișnuit al biletului.',exp:0,rev:0},
   {n:'Abonamente ajutate',d:'Elevii, pensionarii și navetiștii au reduceri.',exp:0.09,rev:0},
   {n:'La jumătate',d:'Statul acoperă jumătate din prețul tuturor biletelor.',exp:0.22,rev:0},
   {n:'Gratuit',d:'Transportul public local nu se plătește.',exp:0.38,rev:0}
  ],
  g:{tin:2.8,pen:2.6,mun:2.2,cla:1,ant:-0.8}
 },
 mk:{
  n:'Întreținerea drumurilor',
  d:'Ritmul de reparare a șoselelor, podurilor și căilor ferate.',
  c:4,
  lv:[
   {n:'Doar gropile',d:'Reparații de avarie acolo unde se blochează drumul.',exp:0.04,rev:0},
   {n:'Minimul',d:'Intervenții anuale pe arterele principale.',exp:0.14,rev:0},
   {n:'Plan pe cinci ani',d:'Refaceri programate pentru drumuri și poduri.',exp:0.28,rev:0},
   {n:'Totul la timp',d:'Inspecții dese și întreținere completă a rețelei.',exp:0.46,rev:0}
  ],
  g:{fer:1.8,mun:1.8,ant:1.6,cla:1,pen:0.8}
 },
 mar:{
  n:'Transportul de marfă',
  d:'Echilibrul dintre camioane și calea ferată.',
  c:5,
  lv:[
   {n:'Piața decide',d:'Firmele aleg liber între rutier și feroviar.',exp:0,rev:0},
   {n:'Tarif mai mic pe șine',d:'Reduceri la taxa de acces pentru marfa pe tren.',exp:0.05,rev:0},
   {n:'Ajutor pentru terminale',d:'Sprijin pentru mutarea containerelor pe calea ferată.',exp:0.12,rev:0},
   {n:'Camioanele grele plătesc drumul',d:'Taxă pe kilometru pentru camioanele de mare tonaj.',exp:0.08,rev:0.14}
  ],
  g:{ant:-1.8,fer:-1,tin:1,cla:0.8}
 }
};

const b0Of=(s:GameState,id=s.me):TranLv=>{
 const dev=devOf(id),eu=inEU(s,id),td=tdOf(id),pop=D[id]?.pop||1;
 let cong=0;
 if(['GBR','SWE','SGP'].includes(id))cong=2;
 else if(['NOR','ITA','FRA','DEU','NLD','AUT','BEL','CHE','JPN','KOR','DNK','PRT','ESP','POL','USA','CHN','IDN'].includes(id))cong=1;
 else if(dev>72&&pop>0.5&&td[4]>=30)cong=1;

 let ev=0;
 if(id==='NOR')ev=3;
 else if(['SWE','DNK','NLD','FIN','ISL','CHN','CHE','BEL'].includes(id))ev=2;
 else if(eu||(dev>62&&['GBR','USA','CAN','JPN','KOR','AUS','NZL','SGP','ISR','TWN'].includes(id)))ev=1;

 let tic=0;
 if(['LUX','MLT'].includes(id))tic=3;
 else if(id==='EST')tic=2;
 else if(eu||dev>58)tic=1;

 let mk=0;
 if(['CHE','SGP','JPN','NLD'].includes(id))mk=3;
 else if(dev>66)mk=2;
 else if(dev>45||eu)mk=1;

 let mar=0;
 if(['CHE','AUT'].includes(id))mar=3;
 else if(['DEU','FRA','SWE','NOR','FIN','POL','CZE','BEL','NLD'].includes(id))mar=2;
 else if(eu||td[6]>=24)mar=1;

 return{cong,ev,tic,mk,mar};
};

const al0Of=(id:Id):{n:string|null;own:TranOwn|null;sl:number}=>{
 const raw=tdOf(id)[10];
 if(!Array.isArray(raw)||!raw[0])return{n:null,own:null,sl:1};
 const own=('SMP'.includes(raw[1])?raw[1]:'P') as TranOwn;
 return{n:raw[0],own,sl:own==='S'?0:1};
};

const baseMet=(id:Id):TranMet=>{
 const td=tdOf(id),n0=netOf(id),dev=devOf(id),pop0=Math.max(0.05,D[id]?.pop||1);
 const cars=clamp(fin(td[2],150),5,1200);
 const co=clamp(fin(td[3],28),8,90);
 const cg=clamp(fin(td[4],30),5,95);
 const wk=clamp(fin(td[5],50),5,98);
 const rs=clamp(fin(td[6],10),0,95);
 const air=Math.max(0,fin(td[7],0));
 const pt=clamp(8+Math.min(28,(td[1]/pop0)*0.8+(td[0]/pop0)*0.35)+(wk-45)*0.28+Math.max(0,500-cars)*0.03,4,72);
 const paved=clamp(fin(n0[1],45),0,100);
 const fr=clamp(72-dev*0.52+(cg-30)*0.25+(100-paved)*0.14-Math.min(8,fin(td[9],0)*1.4)-Math.min(5,rs*0.12),8,92);
 return{fr:r2(fr),co:r2(co),cg:r2(cg),wk:r2(wk),mb:0,cars:r1(cars),pt:r1(pt),rs:r1(rs),air:r2(air)};
};

const unitCost=(s:GameState,k:string)=>{
 const fn=X.WK?.[k]?.c;
 if(typeof fn==='function'){
  const v=fin(fn(s),0);
  if(v>0)return v;
 }
 const q=devOf(s.me)/100;
 const F:Nums={
  aut:0.0045+0.0112*q,dru:0.0007+0.0011*q,cf:0.002+0.0065*q,hsr:0.014+0.024*q,
  met:0.05+0.16*q,por:0.35+0.5*q,aer:0.35+1.1*q,tram:0.008+0.022*q,
  pie:0.0006+0.0016*q,hal:0.0012+0.003*q,gan:0.03+0.09*q,gac:0.5+1.6*q,
  gaf:0.08+0.22*q,aeg:0.05+0.16*q,aek:0.2+0.45*q
 };
 return F[k]||0.01;
};

const mbOf=(s:GameState)=>{
 const gd=gdOf(s);
 let tot=0;
 for(const k of TR_K){
  const d=doneOf(s,k);
  if(d>0)tot+=d*unitCost(s,k)*(HEAVY_MB.has(k)?0.022:0.015);
 }
 return r3(clamp(tot/gd*100,0,8));
};

const polScale=(id:Id,m0:TranMet):TranLv=>({
 cong:clamp(0.45+0.55*(m0.cars/450),0.35,1.35),
 ev:clamp(0.45+0.55*(m0.cars/450),0.35,1.35),
 tic:clamp(0.45+0.55*(m0.pt/28),0.4,1.35),
 mk:clamp(0.5+0.5*(devOf(id)/65),0.4,1.25),
 mar:clamp(0.45+0.55*(m0.rs/20),0.35,1.3)
});

const polExpOf=(id:Id,m0:TranMet,x:TranLv)=>{
 const sc=polScale(id,m0);
 let t=0;
 for(const k of PK){
  const lv=clamp(fin(x[k],0),0,3),i=Math.floor(lv),f=lv-i;
  const a=POL[k].lv[i].exp,b=POL[k].lv[Math.min(3,i+1)].exp;
  t+=(a+(b-a)*f)*sc[k];
 }
 return t;
};

const polRevOf=(id:Id,m0:TranMet,x:TranLv,exr=0)=>{
 const sc=polScale(id,m0);
 let t=0;
 for(const k of PK){
  const lv=clamp(fin(x[k],0),0,3),i=Math.floor(lv),f=lv-i;
  const a=POL[k].lv[i].rev,b=POL[k].lv[Math.min(3,i+1)].rev;
  let v=(a+(b-a)*f)*sc[k];
  if(k==='cong'&&exr>0)v*=Math.max(0.5,1-0.3*exr);
  t+=v;
 }
 return t;
};

const c0Of=(id:Id)=>r1(64+devOf(id)*.28);
const snapRead=(s:GameState)=>{
 const t=s.t11,b0=t?.b0||b0Of(s,s.me),al0=al0Of(s.me);
 const lv={} as TranLv,x={} as TranLv;
 for(const k of PK){
  const b=clamp(Math.round(fin(b0[k],0)),0,3);
  lv[k]=clamp(Math.round(fin(t?.lv?.[k],b)),0,3);
  x[k]=clamp(fin(t?.x?.[k],lv[k]),0,3);
 }
 const al=t?.al?{
  own:al0.n?(t.al.own==='S'||t.al.own==='M'||t.al.own==='P'?t.al.own:al0.own):null,
  v:fin(t.al.v,0),
  sl:clamp(Math.round(fin(t.al.sl,al0.sl)),0,2),
  hb:clamp(fin(t.al.hb,0),0,0.2)
 }:{own:al0.own,v:0,sl:al0.sl,hb:0};
 return{
  b0,lv,x,al,al0,
  cond:clamp(fin(t?.cond,c0Of(s.me)),0,100),
  exr:clamp(fin(t?.exr,0),0,1),
  lc:clamp(fin(t?.lc,0),0,1),
  tpb:clamp(fin(t?.tpb,0),0,12),
  cd:t?.cd||{},
  lg:Array.isArray(t?.lg)?t.lg:[]
 };
};

const alCalc=(s:GameState,airNow:number,own:TranOwn|null,sl:number,lc:number,hb:number)=>{
 const al0=al0Of(s.me);
 if(!al0.n)return{v:0,pr:0,ps:0};
 const c=(s.C?.[s.me]||{}) as Mine,adm=fin(c.ix?.adm,50);
 const oilR=oilNow(s)/OIL0;
 const ps=Math.max(0,airNow*clamp(0.45-sl*0.06,0.25,0.6));
 const rev=ps*0.11;
 const slotM=sl===0?0.035:sl===1?0:-0.04;
 const ownM=own==='P'?0.025:own==='M'?0.01:0;
 const mgn=0.045-(oilR-1)*0.24+slotM+ownM-0.02*lc+hb+(adm-50)*0.0008;
 const pr=rev*mgn;
 const v=Math.max(0.05,rev*0.65+Math.max(-0.5,pr)*3.5);
 return{v:r3(v),pr:r3(pr),ps:r2(ps)};
};

const computeMet=(s:GameState,ovX?:TranLv,ovSl?:number,ovOwn?:TranOwn|null)=>{
 const id=s.me,c=(s.C?.[id]||{}) as Mine,td=tdOf(id),n0=netOf(id),m0=baseMet(id);
 const st=snapRead(s);
 const x=ovX||st.x,b0=st.b0;
 const dP={} as TranLv;
 for(const k of PK)dP[k]=x[k]-b0[k];

 const pop0=Math.max(0.05,D[id]?.pop||1);
 const gd0=Math.max(0.01,fin(c.gd0,D[id]?.gdp||0.05));
 const gdR=Math.max(0.2,gdOf(s)/gd0);
 const gdLn=Math.log(gdR);
 const excD=fin(c.rt?.exc,0)-fin(c.rt0?.exc,0);
 const oilR=oilNow(s)/OIL0;

 const needAut=Math.max(60,1.7*Math.sqrt(Math.max(50,D[id]?.ar||100)*pop0));
 const autB=Math.min(2.5,doneOf(s,'aut')/needAut);
 const druB=Math.min(2,doneOf(s,'dru')/(n0[0]*0.04+600*Math.sqrt(pop0)));
 const cfB=Math.min(2,doneOf(s,'cf')/(n0[4]+300*Math.sqrt(pop0)));
 const hsrB=Math.min(2.5,doneOf(s,'hsr')/Math.max(150,n0[5]+needAut*0.45));
 const metB=Math.min(2.2,Math.log1p(doneOf(s,'met')/Math.max(12,td[1],12+pop0*2.2)));
 const tramB=Math.min(2,Math.log1p(doneOf(s,'tram')/Math.max(20,td[0],15+pop0*3.5)));
 const pieB=Math.min(2,doneOf(s,'pie')/Math.max(80,pop0*28));
 const halB=Math.min(1.5,doneOf(s,'hal')/Math.max(15,pop0*4));
 const ganB=Math.min(1.8,doneOf(s,'gan')/Math.max(4,pop0*0.8));
 const gacB=Math.min(1.8,doneOf(s,'gac')/Math.max(1,pop0/12));
 const gafB=Math.min(2,doneOf(s,'gaf')/Math.max(2,pop0*0.35));
 const porB=Math.min(1.8,doneOf(s,'por')/Math.max(2,n0[10]+1));
 const aerB=Math.min(2,doneOf(s,'aer')/Math.max(1,td[8]*0.25+1));
 const aegB=Math.min(1.5,doneOf(s,'aeg')/Math.max(2,td[8]*0.5+2));
 const aekB=Math.min(1.8,doneOf(s,'aek')/Math.max(1,td[9]+1));

 const condDef=Math.max(0,60-st.cond);
 const condFr=condDef*0.35+st.tpb*0.6;
 const condCg=condDef*0.22+st.tpb*0.45;
 const condCo=condDef*0.14+st.tpb*0.28;

 const ptBoost=dP.tic*3.4+dP.cong*2.1*(1-0.25*st.exr)+excD*0.12+metB*11+tramB*5.5+pieB*2.5+halB*1.2+ganB*3.2+gacB*2.8;
 const pt=clamp(m0.pt+ptBoost,2,85);
 const ptD=pt-m0.pt;

 const cars=clamp(m0.cars*(1+gdLn*0.26-ptD*0.0085-dP.cong*0.032*(1-0.3*st.exr)-excD*0.0032),5,1200);
 const carR=m0.cars>0?cars/m0.cars-1:0;

 const cgGrowth=clamp(gdLn*13,-6,16);
 const cg=clamp(m0.cg+carR*34+cgGrowth-dP.cong*5.2*(1-0.3*st.exr)-autB*3.8-druB*1.4-metB*7.5-tramB*3.5-pieB*2.2-ganB*1.8-gacB*2.4-dP.mar*1.3+condCg,5,95);
 const co=clamp(m0.co+(cg-m0.cg)*0.36-metB*4.5-tramB*2.2-hsrB*2-cfB*1.4-ganB*1.8-gacB*2-halB*0.7-autB*1.6-dP.tic*0.5+condCo,8,95);
 const wk=clamp(m0.wk+pieB*11+tramB*3+metB*2+dP.cong*2.2+dP.tic*1-Math.max(0,carR)*8-Math.max(0,cg-m0.cg)*0.14,5,98);
 const rs=clamp(m0.rs+dP.mar*6.5+cfB*4.5+gafB*5.5+hsrB*1.2-Math.max(0,autB*1.2),0,95);
 const fr=clamp(m0.fr+(cg-m0.cg)*0.32+(co-m0.co)*0.25-(rs-m0.rs)*0.22-autB*5.5-druB*2.6-cfB*3.4-hsrB*1.5-porB*4.5-gafB*3.8-aekB*2.8-aerB*1.4-aegB*0.8-dP.mar*1.2+condFr,5,96);

 const slNow=ovSl??st.al.sl;
 const ownNow=ovOwn??st.al.own;
 const slF=st.al0.n?(slNow-st.al0.sl)*0.03:0;
 const ownF=st.al0.n?(ownNow==='P'&&st.al0.own!=='P'?0.04:ownNow!=='P'&&st.al0.own==='P'?-0.02:0):0;
 const lcF=st.lc*0.07;
 const airMul=1+gdLn*0.55-(oilR-1)*0.26+aerB*0.18+aegB*0.09+slF+ownF+lcF;
 const air=m0.air>0?Math.max(0,m0.air*airMul):Math.max(0,(aerB*0.4+aegB*0.15)*(1+lcF));
 const mb=mbOf(s);

 return{
  m:{fr:r2(fr),co:r2(co),cg:r2(cg),wk:r2(wk),mb:r3(mb),cars:r1(cars),pt:r1(pt),rs:r1(rs),air:r2(air)},
  m0,dP,carR,oilR,st
 };
};

export const ensure=(s:GameState):TranState=>{
 if(s.t11&&s.t11.v===1&&s.t11.lv&&s.t11.x&&s.t11.b0&&s.t11.al){
  const t=s.t11;
  t.cd??={};
  if(!Array.isArray(t.lg))t.lg=[];
  if(!Number.isFinite(t.cond))t.cond=c0Of(s.me);
  if(!Number.isFinite(t.exr))t.exr=0;
  if(!Number.isFinite(t.lc))t.lc=0;
  if(!Number.isFinite(t.tpb))t.tpb=0;
  if(!t.tm)t.tm=baseMet(s.me);
  return t;
 }
 const b0=b0Of(s,s.me);
 const al0=al0Of(s.me);
 const m0=baseMet(s.me);
 const av=alCalc(s,m0.air,al0.own,al0.sl,0,0);
 const t=s.t11={
  v:1,
  lv:{...b0},
  x:{...b0},
  b0:{...b0},
  al:{own:al0.own,v:av.v,sl:al0.sl,hb:0},
  cond:c0Of(s.me),
  exr:0,
  lc:0,
  tpb:0,
  tm:{...m0},
  cd:{},
  lg:[]
 };
 return t;
};

const pushLg=(t:TranState,m:number,txt:string)=>{
 t.lg.unshift({m,t:txt});
 if(t.lg.length>8)t.lg.length=8;
};

export const metOf=(s:GameState,id:Id)=>baseMet(id);
export const met=(s:GameState)=>computeMet(s).m;
export const car=(s:GameState)=>met(s).cars;
export const pt=(s:GameState)=>met(s).pt;
export const rs=(s:GameState)=>met(s).rs;
export const air=(s:GameState)=>met(s).air;

export const oilM=(s:GameState)=>{
 const {carR,dP,oilR,m,m0}=computeMet(s);
 const v=1+carR*0.24-dP.ev*0.055-dP.mar*0.018-(m.rs-m0.rs)*0.002-(oilR-1)*0.04;
 return r3(clamp(v,0.75,1.15));
};

export const emM=(s:GameState)=>{
 const {carR,dP,m,m0}=computeMet(s);
 const airD=m0.air>0?(m.air/m0.air-1)*0.03:0;
 const v=1+carR*0.16-dP.ev*0.042-dP.mar*0.014-(m.pt-m0.pt)*0.002+airD;
 return r3(clamp(v,0.85,1.1));
};

export const alV=(s:GameState)=>{
 const {m,st}=computeMet(s);
 return alCalc(s,m.air,st.al.own,st.al.sl,st.lc,st.al.hb);
};

export const eff=(s:GameState)=>{
 const {m,m0,dP,st}=computeMet(s);
 const gd=gdOf(s);
 const g=r3(clamp(-(m.fr-m0.fr)*0.012-(m.co-m0.co)*0.008,-0.35,0.35));
 const stE=r3(clamp(-(m.co-m0.co)*0.06-(m.cg-m0.cg)*0.025+(m.wk-m0.wk)*0.03-Math.max(0,60-st.cond)*0.03,-2,2));
 const inf=r3(clamp((m.fr-m0.fr)*0.008+(Math.max(0,st.x.mar-2)-Math.max(0,st.b0.mar-2))*0.03,-0.2,0.2));

 const expP=polExpOf(s.me,m0,st.x)-polExpOf(s.me,m0,st.b0);
 const mbE=m.mb*(0.1+0.12*st.x.mk);// restul e deja în întreținerea lucrărilor
 const exp=r3(expP+mbE);

 const revP=polRevOf(s.me,m0,st.x,st.exr)-polRevOf(s.me,m0,st.b0,0);
 const al0=alCalc(s,m0.air,st.al0.own,st.al0.sl,0,0);
 const alN=alCalc(s,m.air,st.al.own,st.al.sl,st.lc,st.al.hb);
 const alRev=(ownShare(st.al.own)*alN.pr-ownShare(st.al0.own)*al0.pr)/gd*100;
 const lcRev=-st.lc*0.012*(m0.air>0?clamp(m0.air/Math.max(1,popOf(s)*2),0.2,1.5):0);
 const rev=r3(revP+alRev+lcRev);

 const mood:Nums={tin:0,mun:0,ant:0,pen:0,fer:0,cla:0};
 for(const k of PK){
  const dv=dP[k];
  if(!dv)continue;
  for(const gk in POL[k].g)if(gk in mood)mood[gk]+=dv*POL[k].g[gk]*0.04;
 }
 const cPen=Math.max(0,60-st.cond)*0.008;
 mood.mun-=cPen;mood.cla-=cPen*0.7;
 for(const gk in mood)mood[gk]=r3(clamp(mood[gk],-0.5,0.5));

 return{g,st:stE,inf,exp,rev,lib:0,corr:0,m:mood};
};

export const aiEff=()=>({g:0,st:0});

export const polWhy=(s:GameState,k:TranK,l:number)=>{
 if(s.op)return'Asta decide guvernul.';
 if(!POL[k])return'Politica nu există.';
 if(!Number.isInteger(l)||l<0||l>3)return'Nivel invalid.';
 const st=snapRead(s);
 if(st.lv[k]===l)return'Acest nivel este deja activ.';
 if(Math.abs(l-st.lv[k])!==1)return'Poți schimba politica doar cu câte o treaptă odată.';
 const cd=st.cd['p_'+k]||0;
 if(cd>s.m)return`Ultima schimbare e prea recentă. Poți modifica iar din ${dateOf(cd)}.`;
 const cost=POL[k].c;
 if(fin(s.pc,0)<cost)return`Ai nevoie de ${cost} capital politic. Ai ${Math.floor(fin(s.pc,0))}.`;
 return'';
};

export const setPol=(s:GameState,k:TranK,l:number)=>{
 const w=polWhy(s,k,l);
 if(w)return w;
 const t=ensure(s),old=t.lv[k],dir=l-old;
 s.pc=clamp(fin(s.pc,0)-POL[k].c);
 t.lv[k]=l;
 t.cd['p_'+k]=s.m+6;
 const m:Nums={};
 for(const gk in POL[k].g)m[gk]=r2(POL[k].g[gk]*dir);
 G.mood(s,m);
 const txt=`${POL[k].n}: ${POL[k].lv[l].n.toLowerCase()}.`;
 pushLg(t,s.m,txt);
 return`${POL[k].n} trece la „${POL[k].lv[l].n}”. Efectele apar treptat, în următorul an.`;
};

export const estPol=(s:GameState,k:TranK,l:number)=>{
 const z={co:0,cg:0,fr:0,wk:0,cars:0,pt:0,rs:0,air:0,exp:0,rev:0,oilM:0,emM:0};
 if(!POL[k]||!Number.isInteger(l)||l<0||l>3)return z;
 const st=snapRead(s);
 const keep=Math.pow(11/12,18);
 const x0={...st.x};
 const x1={...st.x,[k]:l+(st.x[k]-l)*keep};
 const a=computeMet(s,x0),b=computeMet(s,x1);
 const exp0=polExpOf(s.me,a.m0,x0),exp1=polExpOf(s.me,a.m0,x1);
 const rev0=polRevOf(s.me,a.m0,x0,st.exr),rev1=polRevOf(s.me,a.m0,x1,st.exr);
 const o0=clamp(1+a.carR*0.24-a.dP.ev*0.055-a.dP.mar*0.018-(a.m.rs-a.m0.rs)*0.002-(a.oilR-1)*0.04,0.75,1.15);
 const o1=clamp(1+b.carR*0.24-b.dP.ev*0.055-b.dP.mar*0.018-(b.m.rs-b.m0.rs)*0.002-(b.oilR-1)*0.04,0.75,1.15);
 const e0=clamp(1+a.carR*0.16-a.dP.ev*0.042-a.dP.mar*0.014-(a.m.pt-a.m0.pt)*0.002,0.85,1.1);
 const e1=clamp(1+b.carR*0.16-b.dP.ev*0.042-b.dP.mar*0.014-(b.m.pt-b.m0.pt)*0.002,0.85,1.1);
 return{
  co:r2(b.m.co-a.m.co),
  cg:r2(b.m.cg-a.m.cg),
  fr:r2(b.m.fr-a.m.fr),
  wk:r2(b.m.wk-a.m.wk),
  cars:r1(b.m.cars-a.m.cars),
  pt:r1(b.m.pt-a.m.pt),
  rs:r1(b.m.rs-a.m.rs),
  air:r2(b.m.air-a.m.air),
  exp:r3(exp1-exp0),
  rev:r3(rev1-rev0),
  oilM:r3(o1-o0),
  emM:r3(e1-e0)
 };
};

export const alSellWhy=(s:GameState)=>{
 if(s.op)return'Asta decide guvernul.';
 const st=snapRead(s);
 if(!st.al0.n)return'Țara nu are o companie aeriană națională.';
 if(st.al.own==='P')return'Compania este deja privată.';
 if((st.cd.al||0)>s.m)return`Compania abia și-a schimbat acționarii. Revino din ${dateOf(st.cd.al)}.`;
 if(fin(s.pc,0)<5)return`Ai nevoie de 5 capital politic. Ai ${Math.floor(fin(s.pc,0))}.`;
 return'';
};

export const alSell=(s:GameState)=>{
 const w=alSellWhy(s);
 if(w)return w;
 const t=ensure(s),al0=al0Of(s.me),v=alV(s).v;
 const sh=ownShare(t.al.own),gain=r3(v*sh);
 t.al.own='P';t.al.v=v;t.cd.al=s.m+12;s.pc=clamp(fin(s.pc,0)-5);
 G.earn(s,gain,'adm','Vânzare companie aeriană');
 G.mood(s,{ant:2.5,mun:-2,cla:-0.8});
 pushLg(t,s.m,`Vânzare ${al0.n}: ${M(gain)}.`);
 G.news(s,`${N(s.me)}: ${al0.n} trece în proprietate privată`,`Statul încasează ${M(gain)}.`,{me:1,big:1});
 return`Ai vândut participația la ${al0.n} pentru ${M(gain)}.`;
};

export const alBuyWhy=(s:GameState)=>{
 if(s.op)return'Asta decide guvernul.';
 const st=snapRead(s);
 if(!st.al0.n)return'Țara nu are o companie aeriană națională.';
 if(st.al.own==='S')return'Compania este deja a statului.';
 if((st.cd.al||0)>s.m)return`Compania abia și-a schimbat acționarii. Revino din ${dateOf(st.cd.al)}.`;
 if(fin(s.pc,0)<6)return`Ai nevoie de 6 capital politic. Ai ${Math.floor(fin(s.pc,0))}.`;
 const cost=r3(alV(s).v*(1-ownShare(st.al.own)));
 if(fin(s.fund,0)<cost)return`Costă ${M(cost)}. Fondul are ${M(fin(s.fund,0))}.`;
 return'';
};

export const alBuy=(s:GameState)=>{
 const w=alBuyWhy(s);
 if(w)return w;
 const t=ensure(s),al0=al0Of(s.me),v=alV(s).v;
 const cost=r3(v*(1-ownShare(t.al.own)));
 t.al.own='S';t.al.v=v;t.cd.al=s.m+12;s.pc=clamp(fin(s.pc,0)-6);
 G.pay(s,cost,'inf','Răscumpărare companie aeriană');
 G.mood(s,{mun:2,ant:-2,cla:0.5});
 pushLg(t,s.m,`Răscumpărare ${al0.n}: ${M(cost)}.`);
 G.news(s,`${N(s.me)}: statul preia integral ${al0.n}`,`Operațiunea costă ${M(cost)}.`,{me:1,big:1});
 return`Statul deține acum integral ${al0.n}. Cost: ${M(cost)}.`;
};

const helpCostOf=(s:GameState)=>r3(clamp(alV(s).v*0.14,0.01,gdOf(s)*0.008));

export const alHelpWhy=(s:GameState)=>{
 if(s.op)return'Asta decide guvernul.';
 const st=snapRead(s);
 if(!st.al0.n)return'Țara nu are o companie aeriană națională.';
 if(st.al.own==='P')return'Compania este privată; bugetul nu acoperă pierderile ei.';
 const v=alV(s);
 if(oilNow(s)<96&&v.pr>=0)return`Compania merge pe profit (${M(v.pr)} pe an), iar petrolul e la ${nf(oilNow(s))} $.`;
 if((st.cd.alh||0)>s.m)return`Ultimul ajutor e recent. Mai poți interveni din ${dateOf(st.cd.alh)}.`;
 const cost=helpCostOf(s);
 if(fin(s.fund,0)<cost)return`Ajutorul costă ${M(cost)}. Fondul are ${M(fin(s.fund,0))}.`;
 return'';
};

export const alHelp=(s:GameState)=>{
 const w=alHelpWhy(s);
 if(w)return w;
 const t=ensure(s),al0=al0Of(s.me),cost=helpCostOf(s);
 G.pay(s,cost,'inf','Sprijin companie aeriană');
 t.al.hb=0.06;t.cd.alh=s.m+12;
 G.mood(s,{mun:1.5,ant:0.8,cla:-0.4});
 pushLg(t,s.m,`Ajutor pentru ${al0.n}: ${M(cost)}.`);
 G.news(s,`${al0.n} primește sprijin de urgență`,`${M(cost)}, la un petrol de ${nf(oilNow(s))} de dolari pe baril.`,{me:1});
 return`Ai trimis ${M(cost)} către ${al0.n} pentru a trece peste prețul ridicat al petrolului.`;
};

export const alSlotWhy=(s:GameState,sl:number)=>{
 if(s.op)return'Asta decide guvernul.';
 if(!Number.isInteger(sl)||sl<0||sl>2)return'Regulă invalidă.';
 const st=snapRead(s);
 if(!st.al0.n&&tdOf(s.me)[8]<=0)return'Țara nu are aeroporturi cu zboruri regulate.';
 if(st.al.sl===sl)return'Această regulă este deja activă.';
 if((st.cd.als||0)>s.m)return`Regula pentru aeroporturi abia s-a schimbat. Revino din ${dateOf(st.cd.als)}.`;
 if(fin(s.pc,0)<3)return`Ai nevoie de 3 capital politic. Ai ${Math.floor(fin(s.pc,0))}.`;
 return'';
};

export const alSlot=(s:GameState,sl:number)=>{
 const w=alSlotWhy(s,sl);
 if(w)return w;
 const t=ensure(s);
 t.al.sl=sl;t.cd.als=s.m+6;s.pc=clamp(fin(s.pc,0)-3);
 if(sl===0)G.mood(s,{mun:0.8,ant:-0.6});
 else if(sl===2)G.mood(s,{ant:1.2,cla:1,mun:-0.8});
 pushLg(t,s.m,`Sloturi aeroport: ${SL_N[sl].toLowerCase()}.`);
 return`Regula pentru sloturi devine „${SL_N[sl]}”.`;
};

const pickBorder=(s:GameState)=>{
 const L=(D[s.me]?.b||[]).filter(i=>s.C?.[i]&&!s.C[i].dead);
 return L.length?L[0]:null;
};

export const step=(s:GameState)=>{
 const t=ensure(s),c=s.C?.[s.me] as Mine;
 if(!c||c.dead)return;
 for(const k of PK){
  const d=t.lv[k]-t.x[k];
  t.x[k]=Math.abs(d)<0.004?t.lv[k]:r3(t.x[k]+d/12);
 }

 // uzura: la nivelul de întreținere de la început rețeaua se strică foarte încet; contează cât adaugi și cât tai
 const pop0=Math.max(0.05,D[s.me]?.pop||1);
 const needAut=Math.max(60,1.7*Math.sqrt(Math.max(50,D[s.me]?.ar||100)*pop0));
 const sz=clamp(doneOf(s,'aut')/needAut+doneOf(s,'hsr')/400+doneOf(s,'met')/40+doneOf(s,'cf')/1000,0,2.2);
 const cv=(x:number)=>x<1?0.2+x*0.35:x<2?0.55+(x-1)*0.3:0.85+(x-2)*0.3;
 const dInf=clamp(fin(c.ix0?.inf,fin(c.ix?.inf,50))-fin(c.ix?.inf,50),-10,30);
 const prevCond=t.cond;
 const delta=clamp(-0.05-(cv(t.b0.mk)-cv(t.x.mk))*1.3-sz*0.1-Math.max(0,dInf)*0.012,-1.5,0.6);
 t.cond=r3(clamp(t.cond+delta,0,100));

 if(t.al.hb>0)t.al.hb=t.al.hb<0.002?0:r3(t.al.hb*0.92);
 if(t.tpb>0)t.tpb=t.tpb<0.05?0:r3(t.tpb*0.9);
 const m=met(s);
 t.tm={...m};
 t.al.v=alV(s).v;

 if(prevCond>=60&&t.cond<60){
  pushLg(t,s.m,`Starea rețelei a coborât la ${nf(t.cond,0)}/100.`);
  G.news(s,'Starea drumurilor și a liniilor coboară sub pragul critic',`Indicele rețelei a ajuns la ${nf(t.cond,0)} din 100. Apar întârzieri și accidente mai dese.`,{me:1,big:1});
 }

 if(!s.op&&Array.isArray(s.q)&&s.q.length<1&&s.m>=2&&(t.cd.ev||0)<=s.m&&rnd(s)<0.09){
  const C:TranEv[]=[];
  if(t.cond<55&&(t.cd.e_tpod||0)<=s.m)C.push({k:'tpod'});
  if(t.lv.mar>=2&&(t.cd.e_tcam||0)<=s.m)C.push({k:'tcam',nb:pickBorder(s)});
  if(t.lv.cong>=1&&(t.cd.e_ttax||0)<=s.m)C.push({k:'ttax'});
  if(t.lv.tic<=1&&(t.cd.e_tbil||0)<=s.m)C.push({k:'tbil'});
  if(tdOf(s.me)[8]>0&&!t.lc&&(t.cd.e_tlow||0)<=s.m)C.push({k:'tlow'});
  if((t.cd.e_tzap||0)<=s.m&&(t.cond<78||rnd(s)<0.35))C.push({k:'tzap',w:rnd(s)<0.5?'zap':'can'});
  if(C.length){
   const ev=pick(s,C);
   t.cd.ev=s.m+6;
   t.cd['e_'+ev.k]=s.m+24;
   s.q.push(ev);
  }
 }

 if(rnd(s)<0.025){
  const i=pick(s,IDS);
  if(i&&i!==s.me&&s.C?.[i]&&!s.C[i].dead&&tdOf(i)[1]>0){
   G.news(s,`${N(i)} ${V(i,'extinde','extind')} rețeaua de metrou`,`Rețeaua pornise de la ${nf(tdOf(i)[1],0)} km.`,{c:i});
  }
 }
};

export const EVS:Record<string,Ev>={
 tbil:(s)=>{
  const t=ensure(s),m=met(s);
  if(t.lv.tic>1)return null;
  const cost=r3(gdOf(s)*0.0012);
  return{
   t:'Nemulțumiri legate de prețul biletelor',
   b:`Călătorii și sindicatele din transport cer bilete mai ieftine. Doar ${pc(m.pt,0)} dintre drumuri se fac cu transportul public, iar naveta durează ${nf(m.co,0)} minute.`,
   r:'tra',
   a:{pop:0,teh:1,dur:2},
   o:[
    ['Subvenționezi abonamentele',`Crești sprijinul cu o treaptă`,()=>{
     if(t.lv.tic<3)t.lv.tic++;
     G.mood(s,{tin:2.5,mun:2.2,pen:2.2,ant:-0.8});
     pushLg(t,s.m,'Bilete subvenționate după proteste.');
     return'Abonamentele scad de luna viitoare, iar autobuzele sunt mai pline.';
    }],
    ['Acord temporar cu operatorii',`${M(cost)} din fond, fără schimbare de lege`,()=>{
     G.pay(s,cost,'inf','Subvenție temporară transport public');
     G.mood(s,{mun:1.5,pen:1});
     return`Sprijinul de ${M(cost)} calmează situația pentru câteva luni.`;
    }],
    ['Păstrezi tarifele actuale','Bugetul rămâne intact, nemulțumirea crește',()=>{
     G.mood(s,{tin:-2,mun:-2.5,pen:-1.8});
     return'Protestele continuă câteva zile, apoi circulația revine la normal.';
    }]
   ]
  };
 },
 ttax:(s)=>{
  const t=ensure(s),m=met(s);
  if(t.lv.cong<1)return null;
  return{
   t:'Șoferii protestează împotriva taxei de aglomerație',
   b:`Congestia e la ${nf(m.cg,0)} din 100, iar orașele au ${nf(m.cars,0)} mașini la mia de locuitori. Șoferii cer eliminarea taxei „${POL.cong.lv[t.lv.cong].n}”.`,
   r:'tra',
   a:{dur:0,teh:2,pop:1},
   o:[
    ['Păstrezi taxa neschimbată','Încasările și efectul asupra traficului rămân',()=>{
     G.mood(s,{cla:-2.4,ant:-1.8,tin:1});
     return'Coloanele de protest se risipesc seara, dar nemulțumirea se vede în sondaje.';
    }],
    ['Scazi taxa cu o treaptă','Mai puțină opoziție, venituri mai mici',()=>{
     if(t.lv.cong>0)t.lv.cong--;
     G.mood(s,{cla:2,ant:1.2,tin:-1});
     pushLg(t,s.m,'Taxa de aglomerație a fost coborâtă.');
     return`Noua regulă este „${POL.cong.lv[t.lv.cong].n}”.`;
    }],
    ['Scutești riveranii','Veniturile din taxă scad cu aproape o treime',()=>{
     t.exr=1;
     G.mood(s,{cla:1.4,mun:1,ant:-0.8});
     pushLg(t,s.m,'Riveranii au fost scutiți de taxa de aglomerație.');
     return'Locuitorii din centru primesc permise gratuite; încasările se reduc.';
    }]
   ]
  };
 },
 tpod:(s)=>{
  const t=ensure(s);
  if(t.cond>=55)return null;
  const repC=r3(gdOf(s)*0.0022),detC=r3(gdOf(s)*0.0007);
  return{
   t:'Un pod important intră în reparații de urgență',
   b:`Starea rețelei a coborât la ${nf(t.cond,0)} din 100. Inginerii au oprit circulația grea pe un tronson cheie și cer o decizie rapidă.`,
   r:'tra',
   a:{teh:0,pop:1,dur:2},
   o:[
    ['Reparație de urgență',`${M(repC)} din fond, starea rețelei urcă cu 8 puncte`,()=>{
     G.pay(s,repC,'inf','Reparație de urgență pod');
     t.cond=r3(clamp(t.cond+8,0,100));
     G.mood(s,{mun:1.5,ant:1.2,fer:1});
     pushLg(t,s.m,`Reparație pod: ${M(repC)}.`);
     return'Echipele lucrează în trei schimburi. Podul se redeschide peste câteva săptămâni.';
    }],
    ['Deviere temporară',`${M(detC)} din fond, blocaje moderate timp de un an`,()=>{
     G.pay(s,detC,'inf','Deviere temporară trafic');
     t.tpb=Math.min(12,t.tpb+3.5);
     G.mood(s,{fer:-1,ant:-1});
     return'Traficul se mută pe rute ocolitoare, iar camioanele fac cu o oră mai mult.';
    }],
    ['Închizi linia pentru un an','Fără cheltuieli acum, fricțiunea logistică urcă',()=>{
     t.tpb=Math.min(12,t.tpb+7.5);
     G.mood(s,{mun:-2.5,cla:-2,fer:-2,ant:-2});
     pushLg(t,s.m,'Tronson major închis temporar.');
     return'Navetiștii și transportatorii caută singuri variante ocolitoare.';
    }]
   ]
  };
 },
 tlow:(s)=>{
  const t=ensure(s),al0=al0Of(s.me),m=met(s);
  return{
   t:'O companie low cost cere taxe de aeroport mai mici',
   b:`Promite 12 rute noi dacă scad tarifele pe aeroporturi. Acum trec ${nf(m.air,1)} milioane de pasageri pe an${al0.n?`, iar ${al0.n} concurează direct pe aceleași destinații`:''}.`,
   r:'tra',
   a:{pop:0,teh:1,dur:2},
   o:[
    ['Accepți reducerea taxelor','Mai mulți pasageri, venituri aeroportuare mai mici',()=>{
     t.lc=1;
     G.mood(s,{tin:2,cla:1.8,mun:0.5,ant:0.5});
     pushLg(t,s.m,'Acord pentru 12 rute low cost noi.');
     return'Primele 12 rute intră în orarul de vară. Aeroporturile se aglomerează.';
    }],
    ['Reducere doar pe aeroporturile regionale','Creștere mai mică, protecție pentru nodul principal',()=>{
     t.lc=0.45;
     G.mood(s,{fer:1.2,cla:0.8});
     pushLg(t,s.m,'Reduceri de taxe pe aeroporturile regionale.');
     return'Orașele secundare primesc zboruri noi, fără să zguduie piața principală.';
    }],
    ['Refuzi cererea','Păstrezi taxele și protejezi operatorii existenți',()=>{
     G.mood(s,{mun:0.8,tin:-0.8});
     return'Rutele anunțate se mută spre un aeroport din apropiere.';
    }]
   ]
  };
 },
 tcam:(s,q)=>{
  const t=ensure(s);
  if(t.lv.mar<2)return null;
  const nb=q.nb&&s.C?.[q.nb]&&!s.C[q.nb].dead?q.nb:null;
  const cost=r3(gdOf(s)*0.0014);
  return{
   t:'Transportatorii blochează un drum național',
   b:`Camioanele au oprit circulația${nb?` spre ${N(nb)}`:' la o intersecție principală'}. Cer relaxarea politicii „${POL.mar.lv[t.lv.mar].n}”.`,
   r:'int',
   a:{pop:0,teh:1,dur:2},
   o:[
    ['Cobori politica cu o treaptă','Drumul se deschide, dar mai multă marfă rămâne pe șosea',()=>{
     if(t.lv.mar>0)t.lv.mar--;
     G.mood(s,{ant:2,fer:1.2,tin:-1});
     pushLg(t,s.m,'Relaxarea regulilor pentru camioane.');
     return`Camioanele pornesc motoarele. Noua regulă este „${POL.mar.lv[t.lv.mar].n}”.`;
    }],
    ['Păstrezi regula și ajuți terminalele',`${M(cost)} din fond pentru trecerea pe tren`,()=>{
     G.pay(s,cost,'inf','Ajutor terminale marfă');
     t.tpb=Math.max(0,t.tpb-1);
     if(nb){const o=why('Fluidizarea traficului la graniță');addRel(s,s.me,nb,2);why(o)}
     G.mood(s,{ant:0.5,cla:0.5});
     return`Ajutorul de ${M(cost)} deblochează discuțiile și traficul se reia.`;
    }],
    ['Degajezi drumul cu poliția','Păstrezi regula, tensiunea cu transportatorii urcă',()=>{
     G.mood(s,{ant:-3,fer:-2,mun:-1});
     if(nb){const o=why('Blocaj prelungit la graniță');addRel(s,s.me,nb,-3);why(o)}
     return'Circulația revine în câteva ore, dar transportatorii anunță procese.';
    }]
   ]
  };
 },
 tzap:(s,q)=>{
  const t=ensure(s),zap=q.w!=='can';
  const cost=r3(gdOf(s)*0.001),repC=r3(gdOf(s)*0.0018);
  return{
   t:zap?'Viscolul oprește zeci de trenuri':'Valul de căldură îndoaie șinele',
   b:zap?`Zăpada a blocat macazurile și liniile regionale. Rețeaua e la ${nf(t.cond,0)} din 100, iar navetiștii stau blocați în gări.`:`Temperaturile extreme impun restricții de viteză pe calea ferată. Rețeaua e la ${nf(t.cond,0)} din 100, iar întârzierile depășesc o oră.`,
   r:'tra',
   a:{pop:0,teh:1,dur:2},
   o:[
    ['Autobuze de schimb și echipe de urgență',`${M(cost)} din fond, paguba de imagine e limitată`,()=>{
     G.pay(s,cost,'inf',zap?'Intervenție viscol transport':'Autobuze de schimb caniculă');
     t.cond=r3(clamp(t.cond+2,0,100));
     G.mood(s,{mun:1,cla:0.8});
     return'Călătorii ajung la destinație cu întârzieri mici, iar liniile repornesc a doua zi.';
    }],
    ['Verificări pe toată rețeaua',`${M(repC)} din fond, starea rețelei crește cu 5 puncte`,()=>{
     G.pay(s,repC,'inf','Verificare și întărire rețea');
     t.cond=r3(clamp(t.cond+5,0,100));
     G.mood(s,{cla:1.2,fer:0.8});
     pushLg(t,s.m,`Inspecție națională a rețelei: ${M(repC)}.`);
     return'Echipele repară punctele slabe pe tronsoanele cele mai circulate.';
    }],
    ['Aștepți să treacă vremea rea','Fără cheltuieli acum, stabilitatea are de suferit',()=>{
     const hit=t.cond<65?2.6:1.2;
     G.mood(s,{mun:-hit,cla:-hit,tin:-1});
     return'Trenurile repornesc abia după ce vremea se potolește, cu multe întârzieri.';
    }]
   ]
  };
 }
};

const nbAvg=(s:GameState)=>{
 const br=(D[s.me]?.b||[]).filter(i=>s.C?.[i]&&!s.C[i].dead);
 const list=br.length?br:IDS.filter(i=>i!==s.me&&s.C?.[i]&&!s.C[i].dead).sort((a,b)=>dist(s.me,a)-dist(s.me,b)).slice(0,4);
 if(!list.length)return{fr:0,co:0,cg:0};
 const ms=list.map(i=>baseMet(i));
 return{
  fr:r1(sum(ms,x=>x.fr)/ms.length),
  co:r1(sum(ms,x=>x.co)/ms.length),
  cg:r1(sum(ms,x=>x.cg)/ms.length)
 };
};

export const view=(s:GameState)=>{
 const st=snapRead(s);
 const m=computeMet(s).m;
 const m0=baseMet(s.me);
 const av=alCalc(s,m.air,st.al.own,st.al.sl,st.lc,st.al.hb);
 return{
  met:m,
  met0:m0,
  pol:PK.map(k=>({
   k,
   n:POL[k].n,
   l:st.lv[k],
   ln:POL[k].lv[st.lv[k]].n,
   ld:POL[k].lv[st.lv[k]].d,
   l0:st.b0[k],
   x:r3(st.x[k]),
   cd:Math.max(0,(st.cd['p_'+k]||0)-s.m)
  })),
  al:{n:st.al0.n,own:st.al.own,v:av.v,pr:av.pr,sl:st.al.sl,ps:av.ps},
  cond:r1(st.cond),
  nb:nbAvg(s),
  st:{hal:doneOf(s,'hal'),gan:doneOf(s,'gan'),gac:doneOf(s,'gac'),gaf:doneOf(s,'gaf')},
  lg:st.lg
 };
};

export const hint=(s:GameState)=>{
 const st=snapRead(s),m=computeMet(s).m,m0=baseMet(s.me),out:{t:string;s:string}[]=[];
 if(m.cg>60)out.push({t:'Aglomerație mare în orașe',s:`Congestia e la ${nf(m.cg,0)} din 100${m.cg>m0.cg+1?' și e în creștere':''}.`});
 else if(m.cg-m0.cg>=5)out.push({t:'Traficul devine tot mai greu',s:`Congestia a urcat cu ${nf(m.cg-m0.cg,1)} puncte de la început.`});
 if(st.cond<60)out.push({t:'Rețea rutieră și feroviară uzată',s:`Starea rețelei a coborât la ${nf(st.cond,0)} din 100.`});
 if(m.fr-m0.fr>=6)out.push({t:'Logistica încetinește economia',s:`Fricțiunea a crescut la ${nf(m.fr,0)} din 100.`});
 const av=alCalc(s,m.air,st.al.own,st.al.sl,st.lc,st.al.hb);
 if(st.al0.n&&st.al.own!=='P'&&av.pr<-0.02)out.push({t:`${st.al0.n} pierde bani`,s:`Pierderea estimată e de ${M(-av.pr)} pe an.`});
 return out;
};
