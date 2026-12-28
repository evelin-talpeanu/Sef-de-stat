// Uniri pașnice între state: confederație, federație sau unire. Propunere, răspuns, campanie, referendumuri, apoi urmările
// s.fd23={pr proiectul în lucru,cf confederațiile tale,dn unirile făcute,cd pauze,lg jurnal}
import {D,IDS,clamp,rnd,nz,nf,N,V,rel,addRel,devOf,dateOf} from './base';
import * as G from './engine';
import * as PV from './prov';
import * as U from './eu';
import type {GameState,Id,Nums,FedState,FedProj} from './types';
type Eff=Record<string,number>;
export const FORMS:Record<'cf'|'fd'|'un',{n:string;d:string;c:number;t:number}>={
 cf:{n:'Confederație',d:'Rămâneți două state. Piață comună, granițe deschise, politică externă împreună.',c:5,t:4},
 fd:{n:'Federație',d:'Un singur stat. Partenerul devine o regiune cu guvern, parlament și limbă proprii.',c:8,t:6},
 un:{n:'Unire',d:'Un singur stat, aceleași reguli peste tot. Partenerul se împarte în județe.',c:8,t:6}};
export type FormK=keyof typeof FORMS;
export const ensure=(s:GameState):FedState=>s.fd23??={pr:null,cf:[],dn:[],cd:{},lg:[]};
const alive=(s:GameState,i:Id)=>!!s.C[i]&&!s.C[i].dead;
const govOf=(s:GameState,i:Id)=>i===s.me?G.gv(s):D[i].gov;
// cât din oamenii partenerului au cultura ta principală
export const kin=(s:GameState,to:Id)=>{const a=PV.mix(s,s.me).main,b=PV.mix(s,to).cu.find(x=>x[0]===a);return b?b[1]:0};
// cine s-ar opune: puteri mari care nu te plac și țin la partener sau îi sunt vecine
export const foes=(s:GameState,to:Id)=>IDS.filter(i=>i!==s.me&&i!==to&&alive(s,i)&&D[i].gdp>700&&rel(s,i,s.me)<-10&&(D[to].b.includes(i)||rel(s,i,to)>rel(s,i,s.me)+40)).sort((a,b)=>D[b].gdp-D[a].gdp).slice(0,3);
const regime=(s:GameState,to:Id)=>{const a=govOf(s,s.me),b=govOf(s,to);return a===b?6:(a==='dem')!==(b==='dem')?-10:-3};
// sprijinul de pornire, în procente: la tine și la partener
export const base=(s:GameState,to:Id,f:FormK)=>{const k=kin(s,to),r=rel(s,s.me,to),dv=devOf(s.me)-devOf(to),sz=G.me(s).pop/Math.max(.05,s.C[to].pop),fm=f==='cf'?8:f==='fd'?0:-6;
 const them=clamp(12+k*.28+r*.12+dv*.35-Math.max(0,Math.log(sz))*3.5+regime(s,to)+fm+(D[to].b.includes(s.me)?3:0)-foes(s,to).length*3,3,92);
 const me=clamp(30+k*.3+r*.15-Math.max(0,dv)*.25+regime(s,to)+(f==='cf'?6:0),5,95);return{me:Math.round(me*10)/10,them:Math.round(them*10)/10}};
export const why=(s:GameState,to:Id,f:FormK)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if(!alive(s,to)||to===s.me)return'Țara nu mai există.';if(z.pr)return'Ai deja un proiect de unire în lucru.';if(z.cf.some(c=>c.to===to)&&f==='cf')return'Sunteți deja în confederație.';
 if((z.cd[to]||0)>s.m)return'Au refuzat de curând. Mai poți încerca din '+dateOf(z.cd[to])+'.';if(G.atWar(s,s.me,to))return'Sunteți în război.';if(s.C[to].pup&&s.C[to].pup!==s.me)return'Guvernul de acolo ascultă de altă țară.';
 if(f!=='cf'&&U.inEU(s,to)&&!U.inEU(s))return'Partenerul e în Uniunea Europeană, tu nu.';if(f!=='cf'&&s.C[to].pop>G.me(s).pop*1.5)return'Partenerul e mult mai mare: ar fi el cel care te preia.';
 if(s.pc<FORMS[f].c)return`Ai nevoie de ${FORMS[f].c} capital politic.`;return''};
// răspunsul partenerului: guvernul lui se uită la sprijinul de acasă, la relația cu tine și la cine se opune
export const ask=(s:GameState,to:Id,f:FormK)=>{const w=why(s,to,f);if(w)return w;const z=ensure(s),b=base(s,to,f),F=foes(s,to),sc=b.them+rel(s,s.me,to)*.15+(govOf(s,to)==='dem'?0:10)+nz(s)*6;s.pc-=FORMS[f].c;
 if(sc<34){z.cd[to]=s.m+12;addRel(s,s.me,to,-4);z.lg.unshift({m:s.m,t:`${N(to)} refuză: ${FORMS[f].n.toLowerCase()}`});G.news(s,`${N(to)} ${V(to,'refuză','refuză')} propunerea`,`Guvernul de acolo spune că nu e momentul pentru ${FORMS[f].n.toLowerCase()}.`,{me:1,big:1});return'Propunerea a fost refuzată.'}
 const p:FedProj={to,f,m0:s.m,ref:s.m+FORMS[f].t,me:b.me,them:b.them,fo:F,a:[],cnd:sc<46&&f!=='cf'?'au':''};z.pr=p;
 for(const i of F){addRel(s,i,s.me,-8);G.news(s,`${N(i)} ${V(i,'avertizează','avertizează')}`,`${V(i,'Spune','Spun')} că ${FORMS[f].n.toLowerCase()} cu ${N(to)} ar schimba echilibrul din regiune.`,{c:i})}
 z.lg.unshift({m:s.m,t:`${N(to)} acceptă discuțiile: ${FORMS[f].n.toLowerCase()}`});G.news(s,`Discuții despre ${FORMS[f].n.toLowerCase()}: ${N(s.me)} și ${N(to)}`,`Referendumurile ar fi în ${dateOf(p.ref)}.${p.cnd?' Partenerul cere autonomie largă pentru regiunile lui.':''}`,{me:1,big:1});return'Discuțiile încep.'};
// pârghiile din campanie; fiecare o singură dată
export const ACT:Record<string,{n:string;d:string;c:number;w?:'b'}>={
 cmp:{n:'Campanie la ei',d:'Concerte, burse, emisiuni. Unii o văd ca amestec.',c:3},
 inv:{n:'Promiți investiții',d:'Drumuri, spitale și pensii mai mari la ei, plătite din bugetul tău zece ani, tot mai puțin.',c:2,w:'b'},
 min:{n:'Garanții pentru minorități',d:'Limba și școlile lor rămân, scrise în tratat.',c:2},
 tmp:{n:'Amâni referendumurile',d:'Trei luni în plus pentru campanie. Entuziasmul scade puțin.',c:2}};
export const actWhy=(s:GameState,k:string)=>{const p=s.fd23?.pr;if(s.op)return'Asta decide guvernul.';if(!p)return'Nu ai un proiect în lucru.';if(p.a.includes(k))return'Ai făcut deja asta.';if(s.pc<ACT[k].c)return`Ai nevoie de ${ACT[k].c} capital politic.`;if(p.ref-s.m<1)return'Votul e luna asta.';return''};
export const act=(s:GameState,k:string)=>{const w=actWhy(s,k);if(w)return w;const p=s.fd23!.pr!;s.pc-=ACT[k].c;p.a.push(k);
 if(k==='cmp'){G.pay(s,G.me(s).gdp*.0002,'adm','Campanie pentru unire');if(rnd(s)<.25){p.bo=(p.bo||0)-2;return'Presa de acolo vorbește despre amestec străin. Sprijinul scade puțin.'}p.bo=(p.bo||0)+4;return'Sprijinul crește la ei.'}
 if(k==='inv'){p.bo=(p.bo||0)+5;p.bm=(p.bm||0)-3;p.iv=1;return'Ei sunt mai convinși. La tine, unii se întreabă cine plătește.'}
 if(k==='min'){p.bo=(p.bo||0)+3;p.bm=(p.bm||0)-1;return'Minoritățile de acolo sunt mai liniștite.'}
 p.ref+=3;p.bm=(p.bm||0)-1;p.bo=(p.bo||0)-1;return'Votul se mută în '+dateOf(p.ref)+'.'};
export const cancel=(s:GameState)=>{const z=ensure(s);if(s.op||!z.pr)return'Nu ai ce opri.';const to=z.pr.to;z.pr=null;z.cd[to]=s.m+12;addRel(s,s.me,to,-6);G.mood(s,{all:-1});G.news(s,'Proiectul de unire se oprește',`Discuțiile cu ${N(to)} se încheie fără rezultat.`,{me:1});return'Proiectul s-a oprit.'};
// unirea propriu-zisă: partenerul intră în țara ta
const merge=(s:GameState,p:FedProj)=>{const to=p.to,l=s.C[to],c=G.me(s),z=ensure(s),dbt=((s.ai?.W?.[to]?.d)??45)/100*l.gdp,n=PV.annex(s,to,s.me);
 c.gdp+=l.gdp;c.pop+=l.pop;c.db+=dbt;l.dead=1;l.own=s.me;
 if(s.di21&&s.di21.d[to])s.di21.d[s.me]=(s.di21.d[s.me]||0)+s.di21.d[to];
 s.wars=s.wars.filter(w=>{w.a=w.a.filter(i=>i!==to);w.d=w.d.filter(i=>i!==to);return w.a.length&&w.d.length});for(const b in s.bl)s.bl[b]=s.bl[b].filter(i=>i!==to);
 if(p.f==='fd'||p.cnd==='au'){const P=PV.ensure(s);for(const k of Object.keys(P.ow||{}))if(P.ow[k]===s.me&&PV.origin(k)===to){P.au[k]=1;P.un[k]=clamp((P.un[k]||0)-25,0,100)}}
 const k=1,gap=clamp((devOf(s.me)-devOf(to))/100,0,.5),sh=l.pop/c.pop;z.dn.push({to,f:p.f,m:s.m,tr:Math.round(gap*sh*10*100)/100+(p.iv?.08:0),pop:l.pop,gdp:l.gdp});
 c.st=clamp(c.st-(p.f==='fd'?2:4));G.mood(s,{all:5*k,nat:3});
 for(const i of p.fo)if(alive(s,i))addRel(s,s.me,i,-15);IDS.forEach(i=>{if(i!==s.me&&alive(s,i)&&D[i].gov==='dem'&&!p.fo.includes(i))addRel(s,s.me,i,2)});
 return n};
export const step=(s:GameState)=>{const z=ensure(s),p=z.pr;
 // confederațiile: o țară dispărută iese singură
 z.cf=z.cf.filter(c=>alive(s,c.to));for(const c of z.cf)if(rel(s,s.me,c.to)<88)addRel(s,s.me,c.to,.5);
 if(!p)return;if(!alive(s,p.to)||G.atWar(s,s.me,p.to)){z.pr=null;G.news(s,'Proiectul de unire cade','Condițiile nu mai există.',{me:1});return}
 const b=base(s,p.to,p.f);p.me=clamp(p.me+(b.me+(p.bm||0)-p.me)*.15+nz(s)*.8,2,98);p.them=clamp(p.them+(b.them+(p.bo||0)-p.them)*.15-p.fo.length*.3+nz(s)*1.2,2,98);
 if(s.m<p.ref)return;
 const dm=G.isEl(s),dt=['dem','hyb'].includes(govOf(s,p.to)),ym=dm?p.me+nz(s)*6:100,yt=dt?p.them+nz(s)*6:p.them+18+nz(s)*8,F=FORMS[p.f];z.pr=null;
 const res=`${dm?`La tine: ${nf(ym,1)}% pentru. `:''}${dt?`La ei: ${nf(yt,1)}% pentru.`:`Conducerea de acolo ${yt>50?'semnează':'refuză să semneze'}.`}`;
 if(ym>50&&yt>50){if(p.f==='cf'){z.cf.push({to:p.to,m:s.m});addRel(s,s.me,p.to,15);G.mood(s,{all:2});for(const i of p.fo)if(alive(s,i))addRel(s,s.me,i,-8)}else merge(s,p);
  z.lg.unshift({m:s.m,t:`${F.n} cu ${N(p.to)}: da`});G.news(s,p.f==='cf'?`Confederație: ${N(s.me)} și ${N(p.to)}`:`${N(p.to)} ${V(p.to,'intră','intră')} în ${N(s.me)}`,res,{me:1,big:1});return}
 z.cd[p.to]=s.m+24;s.pc=clamp(s.pc-5);G.mood(s,{all:-2});addRel(s,s.me,p.to,-5);z.lg.unshift({m:s.m,t:`${F.n} cu ${N(p.to)}: nu`});G.news(s,`Referendumul pentru ${F.n.toLowerCase()} pică`,res,{me:1,big:1})};
export const leave=(s:GameState,to:Id)=>{const z=ensure(s);if(s.op)return'Asta decide guvernul.';if(!z.cf.some(c=>c.to===to))return'Nu sunteți în confederație.';if(s.pc<4)return'Ai nevoie de 4 capital politic.';s.pc-=4;z.cf=z.cf.filter(c=>c.to!==to);addRel(s,s.me,to,-20);z.cd[to]=s.m+24;G.news(s,`Confederația cu ${N(to)} se desface`,'Granițele și vămile revin.',{me:1,big:1});return'Ai ieșit din confederație.'};
// efecte: piață comună în confederație, transferuri spre regiunea mai săracă după unire (zece ani, tot mai mici)
export const eff=(s:GameState):Eff=>{const z=s.fd23;if(!z)return{g:0};const c=G.me(s);let g=0,st=0,exp=0;
 for(const f of z.cf){const r=clamp(s.C[f.to].gdp/Math.max(1,c.gdp),0,1);g+=Math.min(.4,.1+r*.6);st+=.6}
 for(const d of z.dn){const y=(s.m-d.m)/12;if(y<10)exp+=d.tr*(1-y/10);if(y<3)g+=.15}
 return{g,st,exp}};
export const aiEff=(s:GameState,i:Id):Eff=>{const z=s.fd23;if(!z||!z.cf.some(c=>c.to===i))return{g:0,st:0};return{g:Math.min(.5,.15+G.me(s).gdp/Math.max(1,s.C[i].gdp)*.02),st:1}};
// cu cine s-ar putea: vecini, oameni de aceeași cultură, aceeași regiune
export const cands=(s:GameState)=>IDS.filter(i=>i!==s.me&&alive(s,i)&&!s.C[i].pup&&(D[s.me].b.includes(i)||kin(s,i)>=20||(D[i].r===D[s.me].r&&rel(s,s.me,i)>40))).map(i=>{const f:FormK=kin(s,i)>=50?'un':'cf',b=base(s,i,f);return{i,k:kin(s,i),r:rel(s,s.me,i),b,f,fo:foes(s,i)}}).sort((a,b)=>b.b.them+b.b.me-a.b.them-a.b.me).slice(0,8);
export const view=(s:GameState)=>{const z=ensure(s);return{pr:z.pr,cf:z.cf,dn:z.dn,lg:z.lg.slice(0,8),C:s.op?[]:cands(s),el:G.isEl(s)}};
