// Apără legea: după o lege nepopulară, guvernul promite un rezultat în 12 luni. Supărarea scade pe loc la jumătate;
// dacă promisiunea nu e ținută, revine mai mare. s.ap27. Pragurile sunt ale jocului, nu date reale.
import {clamp,nf,dateOf} from './base';
import * as G from './engine';
import {LAWS} from './laws';
import type {GameState,Law,Nums,AplState,AplK} from './types';

export const COST=4;
export const WIN=6;
const OP='În opoziție nu poți face promisiuni în numele guvernului.';
const r1=(x:number)=>Math.round(x*10)/10;

export const ensure=(s:GameState):AplState=>s.ap27??={p:{},h:[]};
const lawOf=(id:string)=>LAWS.find(x=>x.id===id);
const kOf=(s:GameState,l:Law)=>l.lv?G.lvM(l,G.lvI(s,l)):1;

// ce se poate promite: doar ce legea chiar împinge în sensul bun, plus stabilitatea, oricând
export const KD:Record<AplK,{n:string;v:(s:GameState)=>number;u:string;dn:number;e?:string;min:number}>={
 un:{n:'Șomajul scade',v:s=>G.me(s).un,u:'%',dn:1,e:'un',min:.3},
 gr:{n:'Economia crește mai repede',v:s=>G.me(s).gr,u:'%',dn:0,e:'g',min:.15},
 inf:{n:'Inflația scade',v:s=>G.me(s).inf,u:'%',dn:1,e:'pr',min:.3},
 corr:{n:'Corupția scade',v:s=>G.me(s).corr,u:' din 100',dn:1,e:'corr',min:1.5},
 st:{n:'Țara rămâne la fel de stabilă',v:s=>G.me(s).st,u:' din 100',dn:0,min:0}};
const good=(k:AplK,l:Law)=>{const e=KD[k].e;if(!e)return true;const x=l.e[e]||0;return KD[k].dn?x<0:x>0};
export const opts=(l:Law)=>(Object.keys(KD) as AplK[]).filter(k=>good(k,l));
export const target=(s:GameState,l:Law,k:AplK)=>{const d=KD[k],e=d.e?Math.abs(l.e[d.e]||0)*kOf(s,l)*.5:0,x=Math.max(d.min,e),v=d.v(s);return r1(d.dn?v-x:v+x)};

// grupurile supărate de lege, cu cât
export const hurt=(s:GameState,l:Law):Nums=>{const k=kOf(s,l),o:Nums={};for(const[g,x]of Object.entries(l.g||{}))if(x*k<0)o[g]=x*k;return o};

export const why=(s:GameState,id:string,k?:AplK)=>{if(s.op)return OP;const l=lawOf(id);if(!l)return'Legea nu există.';const m=s.laws[id];if(m==null)return'Legea nu e în vigoare.';
 if(m<0||s.m-m>WIN)return`Se poate apăra doar în primele ${WIN} luni de la vot.`;if(ensure(s).p[id])return'Ai promis deja ceva pentru legea asta.';
 if(!Object.keys(hurt(s,l)).length)return'Legea n-a supărat pe nimeni.';if(k&&!opts(l).includes(k))return'Legea nu are cum să aducă asta.';
 if(s.pc<COST)return`Ai nevoie de ${COST} capital politic.`;return''};

export const defend=(s:GameState,id:string,k:AplK)=>{const w=why(s,id,k);if(w)return w;const l=lawOf(id)!,z=ensure(s),h=hurt(s,l),x:Nums={};
 for(const[g,v]of Object.entries(h))x[g]=-v*.5;G.mood(s,x);s.pc=clamp(s.pc-COST);
 const v0=KD[k].v(s),t=target(s,l,k);z.p[id]={k,m:s.m,v0,t,x};
 G.news(s,`Guvernul apără legea: ${l.n}`,`Promisiunea: ${KD[k].n.toLowerCase()}, de la ${nf(v0,1)}${KD[k].u} la ${nf(t,1)}${KD[k].u} până în ${dateOf(s.m+12)}. Supărarea scade la jumătate cât timp oamenii așteaptă.`,{me:1});
 return`Ai promis: ${KD[k].n.toLowerCase()}, până la ${nf(t,1)}${KD[k].u}, până în ${dateOf(s.m+12)}.`};

export const met=(s:GameState,p:{k:AplK;t:number})=>{const v=KD[p.k].v(s);return KD[p.k].dn?v<=p.t+1e-9:v>=p.t-1e-9};

export const step=(s:GameState)=>{const z=s.ap27;if(!z)return;for(const[id,p]of Object.entries(z.p)){const l=lawOf(id);
 if(!l||s.laws[id]==null){delete z.p[id];continue}if(s.m<p.m+12)continue;const ok=met(s,p),v=KD[p.k].v(s);
 if(ok){const o:Nums={};for(const g of Object.keys(p.x))o[g]=1;G.mood(s,o);G.news(s,`Promisiune ținută: ${l.n}`,`${KD[p.k].n}: ${nf(v,1)}${KD[p.k].u}, ținta era ${nf(p.t,1)}${KD[p.k].u}. Cei supărați de lege o acceptă mai ușor.`,{me:1})}
 else{const o:Nums={};for(const[g,x]of Object.entries(p.x))o[g]=-x*1.6;G.mood(s,o);s.pc=clamp(s.pc-3);G.news(s,`Promisiune încălcată: ${l.n}`,`${KD[p.k].n}: ținta era ${nf(p.t,1)}${KD[p.k].u}, acum e ${nf(v,1)}${KD[p.k].u}. Supărarea revine, mai mare decât la vot.`,{me:1,big:1})}
 z.h.unshift({id,k:p.k,m:s.m,ok:ok?1:0});z.h.length=Math.min(z.h.length,8);delete z.p[id]}};

export const view=(s:GameState,id:string)=>{const l=lawOf(id);if(!l)return null;const z=s.ap27,p=z?.p[id];
 return{p:p?{...p,n:KD[p.k].n,u:KD[p.k].u,now:KD[p.k].v(s),end:dateOf(p.m+12),ok:met(s,p)}:null,
  last:z?.h.find(x=>x.id===id)||null,w:why(s,id),o:opts(l).map(k=>({k,n:KD[k].n,u:KD[k].u,now:KD[k].v(s),t:target(s,l,k),w:why(s,id,k)}))}};
