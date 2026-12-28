// Parlamentul European, alegerile europene și spațiul Schengen
import type {GameState,Id,Party,Dossier,EuState,EpState,EpMine,EuVote,Nums,Ev} from './types';
import {D,K3,clamp,sum,hash,rnd,pick,nz,nf,pc,N,V,addRel,near} from './base';
import {me,app,news,mood,min,free,dateOf,poll,isEl,pay} from './engine';
import {eu,inEU,mem,open,def,lobDir,dn} from './eu';
import * as B from './gov';
// ---------- grupurile: e economie, l libertăți, i integrare ----------
export const PG:Record<string,{n:string;f:string;c:string;e:number;l:number;i:number}>={STG:{n:'Stânga',f:'Stânga',c:'#a3264b',e:-.9,l:.45,i:-.1},SD:{n:'Social-democrații',f:'S&D',c:'#d8434e',e:-.5,l:.35,i:.8},VER:{n:'Verzii',f:'Verzii/ALE',c:'#4c9a4a',e:-.4,l:.85,i:.7},RE:{n:'Liberalii',f:'Renew',c:'#f2b51d',e:.55,l:.6,i:.8},PPE:{n:'Popularii',f:'PPE',c:'#2f6fb5',e:.35,l:-.1,i:.65},ECR:{n:'Conservatorii',f:'ECR',c:'#4d5f8c',e:.45,l:-.65,i:-.4},PFE:{n:'Patrioții',f:'PfE',c:'#8a5a2b',e:.1,l:-.85,i:-.85},ESN:{n:'Suveraniștii',f:'ESN',c:'#5b4636',e:.15,l:-1,i:-1},NI:{n:'Neafiliații',f:'NI',c:'#8d99a0',e:-.05,l:-.3,i:-.35}};
const EP0={PPE:185,SD:136,PFE:85,ECR:81,RE:77,VER:53,STG:45,ESN:27,NI:30};
const ST={DE:96,FR:81,IT:76,ES:61,PL:53,RO:33,NL:31,BE:22,CZ:21,GR:21,HU:21,PT:21,SE:21,AT:20,BG:17,DK:15,FI:15,SK:15,IE:14,HR:12,LT:11,LV:9,SI:9,EE:7,CY:6,LU:6,MT:6};
const SE0:Record<Id,number>=Object.fromEntries(Object.entries(ST).map(([k,v])=>[K3[k],v]));
export const seats=(s:GameState,i:Id)=>SE0[i]||clamp(Math.round(4.6*s.C[i].pop**.68),6,96);
export const groupOf=(p:{g?:string|null;e:number;l:number})=>p.g||(p.l<-.93?'ESN':Object.keys(PG).filter(k=>k!=='NI'&&k!=='ESN').sort((a,b)=>Math.hypot(PG[a].e-p.e,PG[a].l-p.l)-Math.hypot(PG[b].e-p.e,PG[b].l-p.l))[0]);
// împarte n locuri după ponderi, fără rest
export const split=(n:number,w:number[])=>{const W=sum(w)||1,q=w.map(x=>n*x/W),r=q.map(Math.floor);let k=n-sum(r);q.map((x,i)=>[x-r[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(k-->0)r[i]++});return r};
const RO0:[string,number][]=[['PSD',11],['PNL',8],['AUR',6],['USR',3],['UDMR',2],['SOS',2],['Independenți',1]];
const natOf=(s:GameState):EpMine[]=>{if(!s.par||!inEU(s))return[];if(s.me==='ROU'&&!s.ep)return RO0.map(([n,x])=>{const p=s.par!.find(q=>q.n===n);return{n,c:p?.c||'#8d99a0',g:p?groupOf(p):'VER',s:x}});const L=s.par.filter(p=>!p.na),r=split(seats(s,s.me),L.map(p=>p.s**1.05));return L.map((p,i)=>({n:p.n,c:p.c,g:groupOf(p),s:r[i]})).filter(x=>x.s)};
export const ep=(s:GameState):EpState=>{if(s.ep)return s.ep;const n=natOf(s);return s.ep={g:{...EP0},n,y:2024}};
export const epTot=(s:GameState)=>sum(Object.values(ep(s).g));
export const mine=(s:GameState)=>{const p=s.par?.find(p=>p.me),x=p&&ep(s).n.find(q=>q.n===p.n);return x?x.s:0};
// ---------- votul Parlamentului: [economie, libertăți, integrare] ----------
const EV:Record<string,[number,number,number]>={buget:[-.35,.1,.5],agri:[-.05,-.35,.1],co2:[-.4,.6,.3],migr:[-.2,.6,.4],apar:[.15,-.15,.5],ener:[.1,.1,.5],digi:[-.3,.4,.3],indu:[-.15,-.35,.2],locu:[-.7,.3,.2],taxa:[-.7,.2,.4],com:[.6,.05,.3],enl:[0,.15,.6],acc:[0,.15,.6],sge:[.1,.1,.5],sgm:[.1,.1,.5]};
export const epNeed=(d:Dossier)=>!!EV[d.k];
export const epX=(s:GameState,d:Dossier,g:string)=>{const p=PG[g],v=EV[d.k];return clamp(-.03+(p.e*v[0]+p.l*v[1]+p.i*v[2])*.75+(hash(g+d.k+d.id+s.seed)-.5)*.34+(d.el?.[g]||0),-1,1)};
export const epT=(s:GameState,d:Dossier,z?:number)=>{const G=ep(s).g,L=Object.keys(PG).filter(g=>G[g]).map(g=>{const x=epX(s,d,g)+(z?nz(s)*.05:0),y=Math.round(G[g]*clamp(.5+x*1.15,.03,.97));return{g,s:G[g],y,x}}),t=sum(L,q=>q.s),y=sum(L,q=>q.y);return{L,y,t,ok:y>t/2}};
export const epLobP=(s:GameState,g:string)=>{const p=s.par?.find(p=>p.me),own=p&&groupOf(p)===g&&mine(s);return clamp(.3+(own?.28:0)+(p?(1-Math.hypot(PG[g].e-p.e,PG[g].l-p.l))*.16:0)+(s.op?-.05:(min(s,'ext').sk-55)*.005)+Math.min(.12,mine(s)*.006),.06,.88)};
export const epLob=(s:GameState,id:number|string,g:string)=>{const d=eu(s).d.find(x=>x.id==id);if(!d)return'Votul s-a încheiat.';const z=lobDir(s,d)||(s.op?d.oz||0:0);if(!z)return'Alege întâi ce vrei să se întâmple.';d.et??={};if(d.et[g])return'Ai vorbit deja cu ei.';if(free(s)<1)return'Nu mai ai nicio săptămână liberă luna asta.';s.ag++;d.et[g]=1;if(rnd(s)<epLobP(s,g)){d.el??={};d.el[g]=(d.el[g]||0)+z*.3;return`${PG[g].n}: o parte din grup vine spre tine.`}return`${PG[g].n}: te-au ascultat politicos.`};
// ---------- alegerile europene: iunie 2029, apoi din cinci în cinci ani ----------
export const epNext=(s:GameState)=>29+Math.max(0,Math.ceil((s.m-29)/60))*60;
// votul național: procentele partidelor, cu vot de protest împotriva guvernului
const natV=(s:GameState)=>{if(!s.par)return[];const L=s.par.filter(p=>!p.na&&!p.fx),T=sum(L,p=>p.s)||1,own=L.find(p=>p.me),w=L.map(p=>{let x=p.v!=null?p.v/100:p.s/T;if(!s.op&&p.me)x=clamp(.33+(poll(s)-50)*.012,.05,.6);x=Math.max(.004,x)*(p.gov?clamp(1-(52-app(s))*.012,.55,1.15):1.03)*Math.exp(nz(s)*.13);if(p.me&&s.ep?.lst)x*=1+s.ep.lst;return x}),W=sum(w);return L.map((p,i)=>({p,v:w[i]/W*100}))};
export const euVote=(s:GameState):EuVote=>{const E=ep(s),M0=mem(s),g0:Nums={...E.g},T=sum(M0,i=>seats(s,i)),I=inEU(s)&&s.par,own=I?seats(s,s.me):0;
 const hard=clamp(-s.wg*.09+(s.oil-90)*.002,-.15,.3),w=Object.keys(PG).map(g=>(g0[g]||1)*Math.exp(nz(s)*.13+(['PFE','ECR','ESN'].includes(g)?hard:['RE','SD','VER'].includes(g)?-hard*.5:0)));
 const r=split(T-own,w),g:Nums={};Object.keys(PG).forEach((k,i)=>g[k]=r[i]);let L:any[]=[],o0=mine(s);
 if(I){L=natV(s).sort((a,b)=>b.v-a.v);const A=B.al(s,'eur');for(const x of L)if(A.includes(x.p))x.v*=(1-B.loss(s,x.p))*1.04;const jv=sum(L.filter(x=>x.p.me||A.includes(x.p)),x=>x.v),q=L.map(x=>x.v>=5||A.length&&jv>=5&&(x.p.me||A.includes(x.p))?x.v*(A.includes(x.p)?B.kAl(s,'eur',x.p):1):0),z=split(own,sum(q)?q:L.map(x=>x.v));L=L.map((x,i)=>({n:x.p.n,c:x.p.c,g:groupOf(x.p),s:z[i],v:+x.v.toFixed(1),me:x.p.me?1:0,al:A.includes(x.p)?1:0}));B.endAl(s,'eur');L.forEach(x=>g[x.g]+=x.s)}
 Object.assign(E,{g,n:L.filter(x=>x.s),y:2027+Math.floor(s.m/12),lst:0});return{g,g0,L,o0,t:T,own}};
const stepEP=(s:GameState)=>{const E=ep(s),I=inEU(s)&&s.par,k=epNext(s)-s.m;
 // locurile țărilor care intră sau ies
 const T=sum(mem(s),i=>seats(s,i)),t=epTot(s);if(Math.abs(T-t)>6){const G=E.g,K=Object.keys(G),r=split(T,K.map(q=>G[q]));K.forEach((q,i)=>G[q]=r[i])}
 if(k===3&&I)s.q.push({k:'eulista'});
 if(k===0){if(I)s.q.push({k:'eurorez'});else if(mem(s).length){const r=euVote(s),top=Object.entries(r.g).sort((a,b)=>b[1]-a[1])[0];news(s,'Alegeri pentru Parlamentul European',`${PG[top[0]].n} rămân cu cele mai multe locuri: ${top[1]} din ${r.t}.`,{big:1,ue:1})}}
 if(k===55&&s.m>29&&I&&!s.op)s.q.push({k:'comisar'})};
// ---------- Schengen ----------
const OUT=['IRL','CYP'],XT=['NOR','ISL','CHE','LIE'];
export const sg=(s:GameState):EuState&{sg:Id[];sg0:number}=>{const e=eu(s);if(!e.sg){e.sg=s.bl.UE.filter(i=>!OUT.includes(i)&&(s.m<1||e.j==null||i!==s.me)).concat(XT);e.sg0=e.sg.includes(s.me)?1:0}return e as EuState&{sg:Id[];sg0:number}};
export const inSg=(s:GameState,i=s.me)=>sg(s).sg.includes(i);
export const ctl=(s:GameState)=>(sg(s).ct||0)>s.m;
export const sgPot=(s:GameState)=>{const e=s.eu;if(!e?.sg)return 0;return((inSg(s)?1:0)-e.sg0!)*.1-(ctl(s)?.06:0)-((e.oc||0)>s.m?.05:0)};
export const sgC=(s:GameState)=>{const c=me(s);return[['Siguranța cel puțin 45: '+Math.round(c.ix.ord),c.ix.ord>=45],['Administrația cel puțin 45: '+Math.round(c.ix.adm),c.ix.adm>=45],['Corupția sub 50: '+Math.round(c.corr),c.corr<50]]};
export const goSg=(s:GameState)=>{if(!inEU(s)||inSg(s))return'';if(eu(s).d.some(d=>d.k==='sgm'))return'Dosarul e deja pe masă.';if(sgC(s).some(x=>!x[1]))return'Nu îndeplinești toate condițiile.';if(s.pc<6)return'Ai nevoie de 6 capital politic.';s.pc-=6;open(s,'sgm',s.me);return'Cererea e pe masa Consiliului. Votul e peste două luni.'};
export const ctlWhy=(s:GameState)=>!inSg(s)?'Nu ești în Schengen.':ctl(s)?'Controalele sunt active până în '+dateOf(sg(s).ct!)+'.':(s.cd.ctl||0)>s.m?'Le poți relua din '+dateOf(s.cd.ctl)+'.':free(s)<1?'Agenda e plină luna asta.':'';
export const goCtl=(s:GameState)=>{const w=ctlWhy(s);if(w)return w;s.ag++;sg(s).ct=s.m+6;s.cd.ctl=s.m+18;me(s).ix.ord=clamp(me(s).ix.ord+1.5);mood(s,{nat:5,pen:2,ant:-4,tin:-3});for(const i of sg(s).sg)if(i!==s.me)addRel(s,s.me,i,near(s.me,i)?-5:-1);news(s,`${N(s.me)} ${V(s.me,'reintroduce','reintroduc')} controalele la granițe`,'Măsura ține șase luni.',{me:1,big:1,ue:1});return'Controalele au început. Cozile, la fel.'};
const stepSg=(s:GameState)=>{const e=sg(s);if(s.m===2&&!e.sg.includes('CYP')&&inEU(s,'CYP')&&!e.d.some(d=>d.k==='sge'||d.k==='sgm')){const d=open(s,s.me==='CYP'?'sgm':'sge','CYP');if(!inEU(s))news(s,'Cipru cere intrarea în Schengen','Comisia a dat aviz favorabil în decembrie 2026.',{ue:1})}
 for(const i of mem(s))if(i!==s.me&&!e.sg.includes(i)&&i!=='IRL'&&i!=='CYP'&&!e.d.some(d=>d.k==='sge')&&rnd(s)<.03)open(s,'sge',i);
 if(e.ct===s.m)news(s,'Controalele la granițe se opresc','Au trecut cele șase luni.',{me:1,ue:1});
 if(inSg(s)&&inEU(s)&&(s.cd.sgv||0)<=s.m&&rnd(s)<(me(s).ix.ord<45||me(s).corr>52?.045:.02)){const L=e.sg.filter(i=>i!==s.me&&near(s.me,i)&&!s.C[i].dead);if(L.length){s.cd.sgv=s.m+20;s.q.push({k:'sgvecin',id:pick(s,L)})}}};
export const stepEUP=(s:GameState)=>{stepEP(s);stepSg(s)};
// ---------- decizii ----------
export const EVP:Record<string,Ev>={
eulista:(s:GameState)=>inEU(s)&&s.par?{t:'Cine deschide lista pentru Bruxelles?',b:'Alegerile europene sunt peste trei luni. Lumea votează puțin și de obicei supărată.',r:'cab',o:[['O vedetă de televiziune','Voturi în plus, partidul strâmbă din nas',()=>{ep(s).lst=.13;if(s.op)s.op.un=clamp(s.op.un-7);else s.cab.forEach(p=>p.lo=clamp(p.lo-2));return'Afișele sunt gata înaintea programului.'}],['Un om de partid','Partidul e mulțumit',()=>{ep(s).lst=0;if(s.op)s.op.un=clamp(s.op.un+6);else s.cab.forEach(p=>p.lo=clamp(p.lo+3));return'Locul întâi pe listă, după 18 ani de ședințe.'}],['Un expert în fonduri europene','Convinge clasa mijlocie',()=>{ep(s).lst=.05;mood(s,s.op?{}:{cla:2});if(s.op)s.op.x.cla=(s.op.x.cla||0)+.25;return'Știe toate directivele pe de rost. Le și spune.'}]]}:null,
eurorez:(s:GameState,q)=>{if(!inEU(s)||!s.par)return null;q.r??=euVote(s);const o=(q.r as EuVote).L.find(x=>x.me);return{v:'eurorez',t:'Alegerile europene',b:'',o:[['Continuă','',()=>{const d=o?o.s-q.r.o0:0,first=o&&q.r.L[0]===o;s.pc=clamp(s.pc+clamp(d*1.5+(first?6:0),-10,14));if(s.op){s.op.un=clamp(s.op.un+clamp(d*2,-12,12));s.op.mon+=(o?.s||0)*.25;s.op.xx+=clamp(d*.03,-.15,.2)}else{if(s.opp)s.opp.p=clamp(s.opp.p-clamp(d*.7,-5,5));if(!first&&app(s)<42)s.par!.filter(p=>p.gov&&!p.me).forEach(p=>p.rel=clamp(p.rel-6))}
 news(s,'Alegeri europene: '+(o?`${o.n}, ${pc(o.v!)}`:'rezultate finale'),o?`${o.s===1?'Un loc':o.s+' locuri'} din ${q.r.own}${d?`, ${d>0?'cu '+d+' mai multe':'cu '+-d+' mai puține'}`:''}.`:'',{me:1,big:1,ue:1});return''}]]}},
comisar:(s:GameState)=>inEU(s)&&!s.op?{t:'Noua Comisie Europeană își împarte domeniile',b:'Țara ta trimite un comisar. Toată lumea vrea bugetul și nimeni nu recunoaște.',r:'ext',o:[['Buget și fonduri','Folosești mai ușor banii europeni',()=>{eu(s).kom='ban';return'Ați primit bugetul. Telefonul sună deja.'}],['Agricultură','Fermierii sunt mulțumiți',()=>{eu(s).kom='agr';mood(s,{fer:9});return'Comisarul a cerut cizme pentru prima vizită.'}],['Extindere și vecini','Alte țări te ascultă mai ușor',()=>{eu(s).kom='ext';mem(s).forEach(i=>addRel(s,s.me,i,3));return'Un domeniu cu multe drumuri și multe poze.'}]]}:null,
sgvecin:(s:GameState,q)=>{const i=q.id;if(!inSg(s)||!inSg(s,i))return null;return{t:`Controale la graniță: ${N(i)}`,b:`${N(i)} ${V(i,'oprește','opresc')} din nou mașinile care vin de la tine. Coada are deja nouă kilometri.`,r:'ext',a:{dip:1,dur:2},o:[['Protestezi la Bruxelles','Durează, dar e principial',()=>{sg(s).oc=s.m+5;mood(s,{nat:2,ant:-2});addRel(s,s.me,i,-5);return'Comisia a trimis o scrisoare. Coada a rămas.'}],['Patrule comune','Bani și polițiști',()=>{const c=me(s);pay(s,c.gdp*.0005);c.ix.ord=clamp(c.ix.ord+1);addRel(s,s.me,i,5);mood(s,{ant:1});return'După două săptămâni, barierele s-au ridicat.'}],['Faci și tu la fel','Pierd toți',()=>{const e=sg(s);e.oc=e.ct=s.m+6;s.cd.ctl=s.m+18;addRel(s,s.me,i,-9);mood(s,{nat:5,ant:-5,tin:-3});return'Acum sunt două cozi.'}]]}}};
