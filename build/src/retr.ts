// MODUL retr.js
import {D,IDS,clamp,sum,nf,M,N,V,rel,addRel,why} from './base';
import * as G from './engine';
import * as Y from './mil';
import type {GameState,Id,Nums,Ev,ArmModel,ArmState} from './types';
/** Starea armatei după ensure */
type ArmFull=ArmState&Required<Pick<ArmState,'rt'|'mz'|'rz'|'wk'|'ra'|'sv'>>;
interface Row{k:string;v:ArmModel;q:number;mz:number;sv:number}

const BASE_P:Nums={av:48,bo:140,us:14,he:30,el:26,dr:10,tr:85,aw:260,ta:6,bl:2.5,ar:5.5,ml:8,aa:75,sm:450,fg:480,cv:220};
const GEN_P=[0,.4,.95,2,3];
const GEN_UP=[0,.024,.02,.018,.022];
const STR_AGE=[0,.15,.32,.55,.8];
const SALE_R=[0,.06,.11,.16,.2];

export const WAY=[
 {k:'casa',n:'Casare',d:'Scoți echipamentul din uz și recuperezi puțin din valoare ca fier vechi.'},
 {k:'rez',n:'În rezervă',d:'Îl treci în depozit: costă jumătate la întreținere și îl poți readuce în serviciu.'},
 {k:'vand',n:'Vinzi',d:'Îl vinzi unei țări mai sărace, cu acordul producătorului dacă e străin.'},
 {k:'dona',n:'Donezi unui aliat',d:'Îmbunătățești relația și întărești armata unui aliat.'}
];
export const EVS:Record<string,Ev>={};

const r3=(x:number)=>{const v=Math.round((+x||0)*1000)/1000;return v===0?0:v};
const r4=(x:number)=>{const v=Math.round((+x||0)*10000)/10000;return v===0?0:v};
const isObj=(x:unknown)=>x&&typeof x==='object'&&!Array.isArray(x);
const deadMe=(s:GameState)=>!s||!s.C||!s.C[s.me]||!!s.C[s.me].dead;
const unitP=(s:GameState,k:string)=>{const v=Y.mod(s,k);if(!v)return 0;if(v[3]>0)return v[3];return(BASE_P[v[0]]||10)*(GEN_P[v[4]||1]||1)};
const upModel=(s:GameState,k:string,q:number)=>{const v=Y.mod(s,k);if(!v||!(q>0))return 0;return unitP(s,k)*q/1000*(GEN_UP[v[4]||1]||.02)};
const gdpPc=(s:GameState,id:Id)=>{const c=s.C[id];return c&&!c.dead?c.gdp/Math.max(.01,c.pop):Infinity};
const prodPc=(s:GameState,v:ArmModel)=>{const m=(v[2]||[]).filter(i=>D[i]&&s.C[i]&&!s.C[i].dead),L=m.length?m:[s.me];return Math.max(...L.map(i=>gdpPc(s,i)))};
const strOf=(s:GameState,k:string,q:number,mz=0)=>{const v=Y.mod(s,k);if(!v||!(q>0))return 0;const vv=v.slice() as ArmModel;vv[3]=unitP(s,k);vv[4]=v[4]||1;return Y.gainM2x(vv,q)*(1+clamp(mz/q,0,1)*.25)};
const inWork=(s:GameState,k:string)=>sum((Array.isArray(s.ar?.wk)?s.ar.wk:[]).filter(w=>w.k===k),w=>w.q||0);
const catIdx=()=>Object.fromEntries(Object.keys(Y.CA).map((k,i)=>[k,i]));
const basePow=(s:GameState)=>{const c=s.C[s.me];return Math.max(.02,G.power(s,s.me))/Math.max(.55,.55+.45*(c.rd??60)/60)};
const activeRows=(s:GameState)=>{
 if(deadMe(s))return[];
 const ar=s.ar,mzMap=isObj(ar?.mz)?ar!.mz!:{} as Nums,L:Row[]=[];
 for(const k of Y.has(s,s.me)){
  const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])continue;
  const q=Y.cnt(s,s.me,k);if(q<=0)continue;
  const mz=Math.min(q,Math.max(0,mzMap[k]||0));
  L.push({k,v,q,mz,sv:strOf(s,k,q,mz)});
 }
 return L;
};
const catTotal=(s:GameState,cat?:string|null)=>sum(activeRows(s).filter(r=>r.v[0]===cat),r=>r.q);
const newerByMaker=(s:GameState,v:ArmModel)=>{
 const makers=(v[2]||[]).filter(m=>s.C[m]&&!s.C[m].dead);if(!makers.length)return false;
 for(const k2 of Y.KEYS){
  const v2=Y.mod(s,k2);
  if(v2&&v2[0]===v[0]&&(v2[4]||1)>2&&v2[3]>0&&Y.ready(s,k2)&&v2[2].some(m=>makers.includes(m)))return true;
 }
 const own=Array.isArray(s.ar?.own)?s.ar.own:[];
 for(const o of own){
  const v2=o?.v;
  if(v2&&v2[0]===v[0]&&(v2[4]||1)>2&&v2[3]>0&&v2[2].some(m=>makers.includes(m)))return true;
 }
 return false;
};
const moTxt=(n:number)=>n===1?'o lună':n+(n%100>19||n>99&&n%100===0?' de':'')+' luni';

export const ensure=(s:GameState):ArmFull=>{
 const ar=Y.arS(s);
 if(!isObj(ar.rt))ar.rt={};
 if(!isObj(ar.mz))ar.mz={};
 if(!isObj(ar.rz))ar.rz={};
 if(!isObj(ar.w))ar.w={};
 if(!Array.isArray(ar.wk))ar.wk=[];
 ar.ra=ar.ra?1:0;
 ar.sv=Number.isFinite(ar.sv)&&ar.sv!>0?r3(ar.sv!):0;
 return ar as ArmFull;
};

export const canMz=(s:GameState,k:string)=>{
 if(deadMe(s))return'Statul nu mai există.';
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return'Model necunoscut.';
 const g=v[4]||1;
 if(g<=1)return'Nu mai are de unde primi piese și programe noi.';
 if(g===2){
  if(Y.indus(s)>55||newerByMaker(s,v))return'';
  return'Producătorul nu mai fabrică modele noi din acest tip, iar industria ta nu îl poate reface.';
 }
 if(g>=4)return'E deja de vârf, nu are nevoie de modernizare.';
 return'';
};

export const list=(s:GameState,cat?:string|null)=>{
 const all=activeRows(s);if(!all.length)return[];
 const totVal=sum(all,r=>r.sv),ci=catIdx();
 return all
  .filter(r=>!cat||r.v[0]===cat)
  .map(r=>({
   k:r.k,n:r.v[1],c:r.v[0],q:r.q,g:r.v[4]||1,mz:r.mz,
   no:canMz(s,r.k),
   up:r4(upModel(s,r.k,r.q)),
   f:totVal>0?+((r.sv/totVal)*100).toFixed(1):0
  }))
  .sort((a,b)=>(ci[a.c]??99)-(ci[b.c]??99)||a.g-b.g||(a.no?0:1)-(b.no?0:1)||b.up-a.up||a.n.localeCompare(b.n));
};

export const mzCost=(s:GameState,k:string,q:number)=>{
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return 0;
 const n=Math.max(0,Math.floor(+q||0));if(!n)return 0;
 const rate=clamp(((v[4]||1)<=2?.26:.21)*(v[2].includes(s.me)?.92:1.04),.18,.28);
 return r4(unitP(s,k)*n/1000*rate);
};

export const mzTime=(s:GameState,k:string,q:number)=>{
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return 0;
 const n=Math.max(1,Math.floor(+q||1));
 const base=v[5]>0?v[5]:24;
 const lot=(Array.isArray(v[6])&&(v[6][1]||v[6][0]))||n;
 const ind=deadMe(s)?40:Y.indus(s);
 return Math.round(clamp(10+(base/60)*8+((v[4]||1)<=2?3:0)+Math.min(4,(n/lot)*2)-ind*.02,10,24));
};

export const mzWhy=(s:GameState,k:string,q:number)=>{
 if(s.op)return'Asta decide guvernul.';
 if(deadMe(s))return'Statul nu mai există.';
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return'Model necunoscut.';
 const no=canMz(s,k);if(no)return no;
 const wk=Array.isArray(s.ar?.wk)?s.ar.wk:[];
 if(wk.length>=2)return'Poți avea cel mult două programe de modernizare deodată.';
 const cur=Y.cnt(s,s.me,k);if(cur<1)return'Nu ai acest model în serviciu.';
 const already=Math.min(cur,Math.max(0,isObj(s.ar?.mz)?s.ar!.mz![k]||0:0));
 const avail=Math.max(0,cur-already-inWork(s,k));
 if(avail<1)return'Toate bucățile sunt deja modernizate sau în lucru.';
 const n=Math.floor(+q);
 if(!Number.isFinite(n)||n<1)return'Alege o cantitate întreagă.';
 if(n>avail)return`Poți moderniza cel mult ${nf(avail)} bucăți din ${v[1]}.`;
 const c=mzCost(s,k,n);
 if(c>G.gd(s)*.05)return'Costul e prea mare pentru bugetul țării.';
 if((s.fund||0)<c)return`Modernizarea costă ${M(c)}. Fondul are ${M(s.fund||0)}.`;
 return'';
};

export const mzStart=(s:GameState,k:string,q:number)=>{
 const w=mzWhy(s,k,q);if(w)return w;
 const ar=ensure(s),v=Y.mod(s,k),n=Math.floor(+q),c=mzCost(s,k,n),t=mzTime(s,k,n);
 G.pay(s,c,'apa','Modernizare: '+v[1]);
 ar.wk.push({k,q:n,t,T:t});
 G.news(s,`Începe modernizarea: ${nf(n)} × ${v[1]}`,`Cost: ${M(c)}. Echipamentul revine în ${moTxt(t)}.`,{me:1});
 return`Modernizare pornită: ${nf(n)} × ${v[1]}, gata în ${moTxt(t)}.`;
};

export const buyers=(s:GameState,k:string)=>{
 if(deadMe(s))return[];
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return[];
 const lim=prodPc(s,v),unitSale=unitP(s,k)/1000*(SALE_R[v[4]||1]||.06);
 return IDS.filter(i=>
  i!==s.me&&s.C[i]&&!s.C[i].dead&&!(v[2]||[]).includes(i)&&
  rel(s,s.me,i)>5&&!s.san[s.me+'>'+i]&&!G.atWar(s,s.me,i)&&
  gdpPc(s,i)<lim&&(unitSale<=.05||s.C[i].gdp*.05>=unitSale)
 ).sort((a,b)=>((G.atWar(s,b)?10:0)+rel(s,s.me,b))-((G.atWar(s,a)?10:0)+rel(s,s.me,a))).slice(0,4);
};

export const retW=(s:GameState,k:string,q:number,way:string,to?:Id)=>{
 if(s.op)return'Asta decide guvernul.';
 if(deadMe(s))return'Statul nu mai există.';
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return'Model necunoscut.';
 const cur=Y.cnt(s,s.me,k);if(cur<1)return'Nu ai acest model în serviciu.';
 const n=Math.floor(+q);
 if(!Number.isFinite(n)||n<1)return'Alege o cantitate întreagă.';
 if(n>cur)return`Ai doar ${nf(cur)} bucăți în serviciu.`;
 if(!WAY.some(x=>x.k===way))return'Alege ce faci cu echipamentul.';
 if(way==='vand'){
  if(!to||!D[to]||to===s.me||!s.C[to]||s.C[to].dead)return'Alege un cumpărător valid.';
  if(G.atWar(s,s.me,to))return`Ești în război cu ${N(to)}.`;
  if(s.san[s.me+'>'+to])return`${N(to)}: ai sancțiuni active împotriva acestei țări.`;
  if(G.SN.armE(s,to,s.me))return`${N(to)} ${V(to,'are','au')} embargo pe arme împotriva ta: nu cumpără de la tine.`;
  if((v[2]||[]).includes(to))return`${N(to)} ${V(to,'produce','produc')} deja acest model.`;
  const r=rel(s,s.me,to);
  if(r<=5)return`Relația cu ${N(to)} e ${nf(r)}, ar trebui peste 5.`;
  if(gdpPc(s,to)>=prodPc(s,v))return`${N(to)}: nivelul de venit e prea ridicat pentru acest echipament.`;
  if(!(v[2]||[]).includes(s.me)){
   const makers=(v[2]||[]).filter(m=>D[m]&&s.C[m]&&!s.C[m].dead);
   if(makers.length&&!makers.some(m=>rel(s,s.me,m)>0)){
    const m0=makers.slice().sort((a,b)=>rel(s,s.me,b)-rel(s,s.me,a))[0];
    return`${N(m0)} nu ${V(m0,'dă','dau')} acordul de revânzare (relația e ${nf(rel(s,s.me,m0))}).`;
   }
  }
 }
 if(way==='dona'){
  if(!to||!D[to]||to===s.me||!s.C[to]||s.C[to].dead)return'Alege un aliat valid.';
  if(G.atWar(s,s.me,to))return`Ești în război cu ${N(to)}.`;
  if(s.san[s.me+'>'+to])return`${N(to)}: ai sancțiuni active împotriva acestei țări.`;
  if(!G.allies(s,s.me).has(to))return`${N(to)} nu e aliatul tău.`;
 }
 return'';
};

const retExec=(s:GameState,k:string,n:number,way:string,to?:Id)=>{
 const ar=ensure(s),c=G.me(s),v=Y.mod(s,k),cat=v[0],g=v[4]||1;
 const all=activeRows(s),totVal=Math.max(1e-6,sum(all,r=>r.sv));
 const cur=Y.cnt(s,s.me,k),catBefore=sum(all.filter(r=>r.v[0]===cat),r=>r.q);
 const oldMz=Math.min(cur,ar.mz[k]||0),mzLost=Math.max(0,n-(cur-oldMz));
 const partVal=strOf(s,k,n,mzLost),share=clamp(partVal/totVal,0,1);
 const p0=basePow(s),vv=v.slice() as ArmModel;vv[3]=unitP(s,k);vv[4]=v[4]||1;
 const rawLoss=Y.gainM2x(vv,n)*(STR_AGE[g]||.3)*(1+(n>0?mzLost/n:0)*.25);
 const strLoss=Math.min(rawLoss,p0*clamp(share*.75,0,.5));
 const floor=-(c.pb??p0)*.7;
 c.ma=Math.max(floor,(c.ma||0)-strLoss);
 ar.rt[k]=(ar.rt[k]||0)+n;
 if(mzLost>0){ar.mz[k]=Math.max(0,oldMz-mzLost);if(!ar.mz[k])delete ar.mz[k]}
 const upSaved=upModel(s,k,n)*(way==='rez'?.5:1);
 c.rd=clamp((c.rd??60)+clamp(.5+share*10,.5,3),0,100);
 let extra='';
 if(way==='casa'){
  const scrap=unitP(s,k)*n/1000*.04;
  if(scrap>1e-6){G.earn(s,scrap,'apa','Casare: '+v[1]);ar.sv=r3(ar.sv+scrap);extra=` Ai recuperat ${M(scrap)}.`}
  G.mood(s,{mun:.6,nat:-.8});
 }else if(way==='rez'){
  ar.rz[k]=(ar.rz[k]||0)+n;
  G.mood(s,{nat:-.3});
  extra=' Echipamentul rămâne în depozit, la jumătate de întreținere.';
 }else if(way==='vand'){
  const sale=unitP(s,k)*n/1000*(SALE_R[g]||.06);
  if(sale>1e-6){G.earn(s,sale,'apa','Vânzare: '+v[1]);ar.sv=r3(ar.sv+sale)}
  const rg=clamp(1+sale/Math.max(.5,s.C[to!].gdp)*800,1,7);
  const o=why('Vânzare de echipament militar');addRel(s,s.me,to!,rg);why(o);
  s.C[to!].ma=(s.C[to!].ma||0)+Y.gainM2x(vv,n)*(STR_AGE[g]||.3)*1.1;
  (ar.w[to!]??={})[k]=(ar.w[to!][k]||0)+n;
  G.mood(s,{mun:.4,nat:-.4});
  extra=` ${N(to!)}: încasezi ${M(sale)}, relația crește cu ${nf(Math.round(rg))}.`;
 }else if(way==='dona'){
  const val=unitP(s,k)*n/1000,rg=clamp(2+val/Math.max(.5,s.C[to!].gdp)*1500,2,14);
  const o=why('Donație de echipament militar');addRel(s,s.me,to!,rg);why(o);
  s.C[to!].ma=(s.C[to!].ma||0)+Y.gainM2x(vv,n)*(STR_AGE[g]||.3)*1.1;
  (ar.w[to!]??={})[k]=(ar.w[to!][k]||0)+n;
  G.mood(s,{nat:-.6,mun:.3});
  extra=` ${N(to!)}: relația crește cu ${nf(Math.round(rg))}, iar armata aliatului devine mai puternică.`;
 }
 const goneCat=catBefore>0&&catBefore-n<=0;
 if(goneCat)extra+=` Categoria „${Y.CA[cat]}” a rămas fără echipament.`;
 return{msg:`${way==='rez'?'Ai trecut în rezervă':'Ai retras'} ${nf(n)} × ${v[1]}. Economie anuală: ${M(upSaved)}.${extra}`,goneCat};
};

export const ret=(s:GameState,k:string,q:number,way:string,to?:Id)=>{
 const w=retW(s,k,q,way,to);if(w)return w;
 return retExec(s,k,Math.floor(+q),way,to).msg;
};

export const back=(s:GameState,k:string,q:number)=>{
 if(s.op)return'Asta decide guvernul.';
 if(deadMe(s))return'Statul nu mai există.';
 const v=Y.mod(s,k);if(!v||!Y.CA[v[0]])return'Model necunoscut.';
 const ar=ensure(s),stored=ar.rz[k]||0;
 if(stored<1)return'Nu ai acest model în rezervă.';
 const n=Math.floor(+q);
 if(!Number.isFinite(n)||n<1)return'Alege o cantitate întreagă.';
 if(n>stored)return`Ai doar ${nf(stored)} bucăți în rezervă.`;
 const all=activeRows(s),totVal=Math.max(1e-6,sum(all,r=>r.sv));
 const vv=v.slice() as ArmModel;vv[3]=unitP(s,k);vv[4]=v[4]||1;
 const addVal=strOf(s,k,n,0),share=clamp(addVal/(totVal+addVal),0,1);
 const p0=basePow(s),c=G.me(s);
 ar.rz[k]=stored-n;if(!ar.rz[k])delete ar.rz[k];
 ar.rt[k]=Math.max(0,(ar.rt[k]||0)-n);if(!ar.rt[k])delete ar.rt[k];
 const gain=Math.min(Y.gainM2x(vv,n)*(STR_AGE[v[4]||1]||.3),p0*clamp(share*.75,0,.5));
 c.ma=(c.ma||0)+gain;
 c.rd=clamp((c.rd??60)-clamp(.4+share*3,.4,2),0,100);
 return`Ai readus din rezervă ${nf(n)} × ${v[1]}. Întreținerea anuală crește cu ${M(upModel(s,k,n)*.5)}.`;
};

export const oldest=(s:GameState,cat:string|null|undefined,n:number)=>{
 const need=Math.floor(+n||0);if(need<1||deadMe(s))return[];
 const rows=list(s,cat);
 if(!cat)rows.sort((a,b)=>a.g-b.g||(a.no?0:1)-(b.no?0:1)||b.up-a.up||a.n.localeCompare(b.n));
 const out:{k:string;q:number}[]=[];let rem=need;
 for(const r of rows){
  if(rem<=0)break;
  const take=Math.min(r.q,rem);
  if(take>0){out.push({k:r.k,q:take});rem-=take}
 }
 return out;
};

export const retOld=(s:GameState,cat:string|null|undefined,n:number,way='casa',to?:Id)=>{
 if(s.op)return'Asta decide guvernul.';
 if(deadMe(s))return'Statul nu mai există.';
 const plan=oldest(s,cat,n);
 if(!plan.length)return'Nu există echipament de retras în această categorie.';
 for(const p of plan){const w=retW(s,p.k,p.q,way,to);if(w)return w}
 let total=0,saved=0,gone=false;
 for(const p of plan){
  saved+=upModel(s,p.k,p.q)*(way==='rez'?.5:1);
  total+=p.q;
  if(retExec(s,p.k,p.q,way,to).goneCat)gone=true;
 }
 const cName=cat&&Y.CA[cat]?` (${Y.CA[cat].toLowerCase()})`:'';
 return`${way==='rez'?'Ai trecut în rezervă':'Ai retras'} ${nf(total)} bucăți din ${plan.length} ${plan.length===1?'model':'modele'}${cName}. Economie anuală: ${M(saved)}.${gone&&cat&&Y.CA[cat]?` Categoria „${Y.CA[cat]}” a rămas fără echipament.`:''}`;
};

export const byGen=(s:GameState,g:number,cat?:string|null)=>{
 const gen=Math.floor(+g);if(!Number.isFinite(gen)||deadMe(s))return[];
 return list(s,cat).filter(r=>r.g===gen).map(r=>({k:r.k,q:r.q}));
};

export const setAuto=(s:GameState,v:unknown)=>{
 if(s.op)return'Asta decide guvernul.';
 if(deadMe(s))return'Statul nu mai există.';
 const ar=ensure(s);ar.ra=v?1:0;
 return ar.ra?'Retragerea automată e pornită: la fiecare livrare nouă, pleacă întâi cele mai vechi modele din generația 1 sau 2.':'Retragerea automată e oprită.';
};

export const onDeliver=(s:GameState,cat:string|null|undefined,n:number)=>{
 if(deadMe(s)||!cat||!Y.CA[cat])return'';
 const ar=ensure(s);if(!ar.ra)return'';
 const qty=Math.floor(+n||0);if(qty<1)return'';
 const rows=list(s,cat).filter(r=>r.g<3);if(!rows.length)return'';
 let rem=qty,total=0;const parts:string[]=[];
 for(const r of rows){
  if(rem<=0)break;
  const take=Math.min(r.q,rem);if(take<=0)continue;
  retExec(s,r.k,take,'casa');
  parts.push(`${nf(take)} × ${r.n}`);
  total+=take;rem-=take;
 }
 if(!total)return'';
 G.news(s,`Retragere automată: ${nf(total)} bucăți`,`Înlocuite de livrări noi la ${Y.CA[cat].toLowerCase()}: ${parts.slice(0,3).join(', ')}.`,{me:1});
 return`Retragere automată: ${nf(total)} bucăți (${parts.join(', ')}).`;
};

export const eff=(s:GameState)=>{
 if(deadMe(s)||!isObj(s.ar?.rt))return{exp:0};
 const rt=s.ar!.rt!,rz=isObj(s.ar!.rz)?s.ar!.rz!:{} as Nums;
 let saved=0;
 for(const[k,q]of Object.entries(rt)){
  const n=Math.max(0,q||0);if(!n)continue;
  const st=Math.min(n,Math.max(0,rz[k]||0));
  saved+=upModel(s,k,n-st)+upModel(s,k,st)*.5;
 }
 const exp=-clamp(saved/Math.max(.01,G.gd(s))*100,0,.12);
 return{exp:exp===0?0:r4(exp)};
};

export const aiEff=()=>({g:0,st:0});

export const step=(s:GameState)=>{
 if(deadMe(s))return;
 const ar=ensure(s),c=G.me(s),e=eff(s);
 if(e.exp<0)ar.sv=r3(ar.sv+(-e.exp/100)*Math.max(.01,G.gd(s))/12);
 for(const w of ar.wk.slice()){
  w.t--;
  if(w.t>0)continue;
  const idx=ar.wk.indexOf(w);if(idx>=0)ar.wk.splice(idx,1);
  const v=Y.mod(s,w.k);if(!v||!Y.CA[v[0]])continue;
  const cur=Y.cnt(s,s.me,w.k),already=ar.mz[w.k]||0;
  const doneQ=Math.min(Math.max(0,w.q||0),Math.max(0,cur-already));
  if(doneQ<=0)continue;
  ar.mz[w.k]=already+doneQ;
  const vv=v.slice() as ArmModel;vv[3]=unitP(s,w.k);vv[4]=v[4]||1;
  const p0=Math.max(.02,G.power(s,s.me)),gain=Y.gainM2x(vv,doneQ)*.25;
  c.ma=(c.ma||0)+gain;
  G.news(s,`Modernizare gata: ${nf(doneQ)} × ${v[1]}`,`Forța militară crește cu ${nf(gain/p0*100,1)}%.`,{me:1});
  G.mood(s,{nat:1.5,mun:.5});
 }
};

export const tot=(s:GameState)=>{
 if(deadMe(s))return{old:0,bad:0,up:0,sv:r3(s?.ar?.sv||0)};
 const rows=list(s),rz=isObj(s.ar?.rz)?s.ar!.rz!:{} as Nums;
 let up=sum(rows,r=>upModel(s,r.k,r.q));
 for(const[k,q]of Object.entries(rz))if(q>0)up+=upModel(s,k,q)*.5;
 return{
  old:sum(rows.filter(r=>r.g===1),r=>r.q),
  bad:sum(rows.filter(r=>r.g<4&&!!r.no),r=>r.q),
  up:r4(up),
  sv:r3(s.ar?.sv||0)
 };
};
