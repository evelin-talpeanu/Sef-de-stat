// Partidele: ideologie, teme, electorat
import type {GameState,Rng,Id,Party,Mine,World,Nums,NewParty} from './types';
import {D,clamp,sum,hash,rnd,nz,rel} from './base';
// ---------- teme: g cui îi vorbesc, h cât de fierbinți sunt acum ----------
/** O temă politică: cui îi vorbește și cât de fierbinte e acum */
export interface Theme{n:string;d:string;g:Nums;h:(c:Mine,d:World)=>number}
export const TEM:Record<string,Theme>={
san:{n:'Spitale',d:'Medici, liste de așteptare, compensate',g:{pen:5,mun:3,bug:2},h:c=>1+(60-c.ix.san)*.02},
edu:{n:'Școală',d:'Profesori, burse, universități',g:{tin:4,cla:3,bug:3},h:c=>1+(60-c.ix.edu)*.02},
soc:{n:'Pensii și ajutoare',d:'Nimeni lăsat în urmă',g:{pen:7,mun:2,ant:-3},h:c=>1+(55-c.ix.soc)*.02},
ind:{n:'Locuri de muncă',d:'Fabrici, salarii, sindicate',g:{mun:7,tin:1,ant:-1},h:(c,d)=>.8+c.un*.05+(c.un-d.un)*.12},
tax:{n:'Taxe mici',d:'Mai mulți bani rămân la oameni și firme',g:{ant:7,cla:4,bug:-3},h:(c)=>1+(c.tx.inc+c.tx.vat+c.tx.corp-c.tx0.inc-c.tx0.vat-c.tx0.corp)*.12},
ant:{n:'Anticorupție',d:'Averi verificate, licitații la vedere',g:{cla:6,tin:4,ant:2,bug:-1},h:c=>.5+c.corr*.014},
ord:{n:'Siguranță',d:'Poliție, pedepse, granițe',g:{nat:4,pen:3,fer:2,tin:-1},h:c=>1+(58-c.ix.ord)*.022},
suv:{n:'Suveranitate',d:'Țara înaintea oricărui bloc',g:{nat:7,fer:4,cla:-3,tin:-1},h:c=>1.05+Math.max(0,c.inf-4)*.04},
agr:{n:'Sat și agricultură',d:'Subvenții, irigații, prețuri corecte',g:{fer:9,nat:1},h:()=>1},
lib:{n:'Libertăți',d:'Presă liberă, drepturi egale',g:{tin:6,cla:3,nat:-5},h:c=>.7+(80-c.lib)*.018},
med:{n:'Climă și natură',d:'Aer curat, păduri, energie verde',g:{tin:6,cla:2,mun:-1,fer:-1},h:c=>1+(58-c.ix.med)*.022},
eur:{n:'Europa și deschidere',d:'Alianțe, comerț, studii în străinătate',g:{cla:4,tin:3,ant:3,nat:-4},h:()=>1}};
// unde stă fiecare grup pe cele două axe
export const GP:Record<string,[number,number]>={tin:[-.25,.55],pen:[-.45,-.35],bug:[-.4,0],mun:[-.55,-.25],cla:[.3,.45],ant:[.75,.35],fer:[-.1,-.5],nat:[.05,-.8]};
export const ideo=(e:number,l:number,th:string[]=[])=>{if(th.includes('med')&&l>.25)return'ecologist';if(l<-.6)return e>.45?'național-conservator':e<-.4?'național-populist':'naționalist';if(e<-.72)return l<-.2?'comunist conservator':'socialist';if(e<-.25)return l<-.3?'social-conservator':l>.6?'stânga progresistă':'social-democrat';if(e>.32)return l<-.25?'conservator':l>.4?(e>.72?'libertarian':'liberal'):'centru-dreapta';return l>.55?'progresist':l<-.25?'creștin-democrat':th.includes('agr')?'agrarian':'centrist'};
type Fam=[k:string,n:string,c:string,th:string[]];
const FAM:Fam[]=[['st','Social-democrații','#d8434e',['soc','san','ind']],['dr','Conservatorii','#2f6fb5',['ord','tax','agr']],['lib','Liberalii','#f2b51d',['tax','edu','eur']],['nat','Naționaliștii','#8a5a2b',['suv','ord','agr']],['ver','Verzii','#4c9a4a',['med','lib','edu']],['reg','Regionaliștii','#7b61a8',['agr','eur','san']],['rad','Stânga radicală','#a3264b',['ind','soc','med']]];
const POS:Record<string,[number,number]>={st:[-.6,.25],dr:[.5,-.45],lib:[.65,.65],nat:[-.05,-.85],ver:[-.4,.85],reg:[.1,.1],rad:[-.95,.2]},FW:Nums={reg:.35,rad:.45,ver:.55};
// România: locuri din presa din 2026, procente din media sondajelor din decembrie 2026, poziții estimate
type RoRow=[n:string,s:number,e:number,l:number,c:string,v:number,th:string[],id:string,g:string|null,na?:number,fx?:number];
const RO:RoRow[]=[['PSD',128,-.45,-.2,'#d8232a',23,['soc','ind','san'],'social-democrat','SD'],['AUR',90,-.1,-.85,'#d9a514',35,['suv','agr','ord'],'naționalist conservator','ECR'],['PNL',79,.5,.05,'#f7d117',16,['tax','eur','ord'],'liberal-conservator','PPE'],['USR',59,.6,.75,'#2d6cdf',10,['ant','edu','eur'],'liberal progresist','RE'],['UDMR',32,.3,.15,'#2f8f4e',5,['eur','agr','edu'],'centru-dreapta, minoritatea maghiară','PPE'],['Neafiliați',18,0,-.2,'#8d99a0',0,[],'parlamentari fără partid',null,1],['Minorități',17,0,.2,'#6fb7c4',0,[],'minoritățile naționale',null,1,1],['SOS',15,-.3,-.95,'#8a3b2b',3.5,['suv','soc','ord'],'naționalist','NI'],['POT',14,.1,-.8,'#6a4b8f',2.5,['suv','tax','ord'],'naționalist',null],['PACE',12,.1,-.75,'#a8643a',1.5,['suv','agr','soc'],'naționalist',null]];
const ROM:Record<string,string>={st:'PSD',dr:'PNL',lib:'USR',nat:'AUR',ver:'USR'};
export const PCOL=['#c2378f','#0f8a83','#3a6fd8','#e0702a','#6d4fc1','#2d8a3e','#b3262e','#1f2f3a'];
// cheia partidului pe care îl conduci: orientare, nume sau partid nou
export const keyOf=(id:Id,k:string)=>id==='ROU'?(ROM[k]||k):k;
const roL=(s:Rng):Party[]=>RO.map(([n,x,e,l,c,v,th,id,g,na,fx])=>({k:n,n,s:x,e,l,c,v,th,id,g,na,fx,rel:52+Math.round((rnd(s)-.5)*14),me:0,gov:0,deal:-1}));
const fam=(s:Rng,[k,n,c,th]:Fam)=>({k,n,e:POS[k][0],l:POS[k][1],c,th,id:ideo(...POS[k],th),rel:Math.round(44+rnd(s)*18),me:0,gov:0,deal:-1});
const tot0=(id:Id)=>clamp(Math.round(Math.cbrt(D[id].pop*1e6)/5)*5+1,41,651);
export const families=Object.fromEntries(FAM.map(f=>[f[0],{k:f[0],n:f[1],e:POS[f[0]][0],l:POS[f[0]][1],c:f[2],th:f[3],id:ideo(...POS[f[0]],f[3])}]));
// parlamentul de la pornire; own = partea ta, când pornești de la putere
export const mkPar=(s:Rng&{me:Id},key?:string|null,own?:any):Party[]=>{key=keyOf(s.me,key!);let L:Party[];if(s.me==='ROU')L=roL(s);
 else{const T=tot0(s.me),w=FAM.map(([k])=>(k===key&&own?0:(.35+rnd(s))*(FW[k]||1))),q=own?.31+rnd(s)*.09:0,W=sum(w);L=FAM.map((f,i)=>({...fam(s,f),s:Math.round(T*(f[0]===key&&own?q:(1-q)*w[i]/W))} as Party)).filter(p=>p.s>T*.03||p.k===key);L[0].s+=T-sum(L,p=>p.s)}
 const m=L.find(p=>p.k===key);if(m){m.me=1;m.rel=86}return L};
export const addNew=(s:GameState,L:Party[],np:NewParty,share?:number)=>{const p={k:'nou',n:np.n,e:np.e,l:np.l,c:np.c,th:np.th.slice(),id:ideo(np.e,np.l,np.th),me:1,gov:0,deal:-1,rel:80,s:0,nw:1} as unknown as Party;if(share){const T=sum(L,q=>q.s);p.s=Math.round(T*share);let u=0;L.forEach(q=>{q.s=Math.round(q.s*(1-share));u+=q.s});p.s=T-u}L.push(p);return p};
// ---------- câți ar vota cu fiecare ----------
export const real=(s:GameState)=>s.par!.filter(p=>!p.na);
const ut=(s:GameState,p:Party,g:string)=>{const G=GP[g],c=s.C[s.me] as Mine,d=D[s.me],a=s.g[g].a;let u=-1.6*Math.hypot(p.e-G[0],p.l-G[1])+(p.k0||0)+(p.x||0);for(const t of p.th||[])u+=(TEM[t].g[g]||0)*.05*clamp(TEM[t].h(c,d),.2,2.2);u+=p.gov?(a-46)*.02:(46-a)*.005;if(p.me&&s.op){const o=s.op;u+=(o.x[g]||0)*.6+o.xx*.5+(o.pop-42)*.008+(o.org-45)*.006+(o.un-60)*.003;u-=Math.max(0,(p.v||0)-34)*.035+(p.k==='UDMR'?Math.max(0,(p.v||0)-7)*.2:0)}return u};
export const target=(s:GameState,L=real(s))=>{const v=L.map(()=>0);for(const g in GP){const e=L.map(p=>Math.exp(ut(s,p,g))),W=sum(e);e.forEach((x,i)=>v[i]+=s.g[g].w*x/W*100)}return v};
export const byG=(s:GameState,p:Party)=>{const L=real(s),i=L.indexOf(p),o:Nums={};for(const g in GP){const e=L.map(q=>Math.exp(ut(s,q,g)));o[g]=e[i]/sum(e)*100}return o};
// potrivește constantele ca procentele să fie cele cerute
export const cal=(s:GameState,want:number[])=>{const L=real(s),W=sum(want);for(let i=0;i<24;i++){const v=target(s,L);L.forEach((p,j)=>p.k0=(p.k0||0)+Math.log(Math.max(.2,want[j]*100/W)/Math.max(.01,v[j]))*.9)}L.forEach((p,j)=>p.v=want[j]*100/W)};
export const ensure=(s:GameState)=>{if(!s.par)return;for(const p of s.par){if(!p.th){const r=s.me==='ROU'?RO.find(x=>x[0]===p.n):null,f=FAM.find(x=>x[1]===p.n);p.k=r?p.n:f?f[0]:p.n;p.th=r?r[6]:f?f[3]:['soc','edu','ord'];p.id=r?r[7]:ideo(p.e,p.l,p.th);if(r){p.g=r[8];p.na=r[9];p.fx=r[10]}}}
 const L=real(s);if(L.some(p=>p.k0==null)){const T=sum(L,p=>p.s);cal(s,L.map(p=>p.v||Math.max(1,p.s/T*100*(.92+hash(p.n+s.m)*.16))))}};
export const drift=(s:GameState)=>{const L=real(s);
// un partid mic devine cunoscut cu timpul, dacă are lider plăcut și filiale
const M=s.op&&L.find(p=>p.me);if(M&&M.k!=='UDMR'&&(M.k0||0)<0)M.k0=Math.min(0,M.k0!+.022*s.op!.pop*s.op!.org/1e4*clamp((22-M.v)/20,0,1));const v=target(s,L);L.forEach((p,i)=>{if(!p.me)p.x=clamp((p.x||0)*.985+nz(s)*.035,-.8,.8);p.v=(p.v??v[i])+(v[i]-(p.v??v[i]))*.3});const T=sum(L,p=>p.v);L.forEach(p=>p.v*=100/T)};
export const near2=(p:{e:number;l:number},q:{e:number;l:number})=>Math.hypot(p.e-q.e,p.l-q.l);
