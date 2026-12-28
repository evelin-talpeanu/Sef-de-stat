// Arme chimice și biologice: tratate, programe secrete, protecție, folosire în război și urmările ei
// s.cb24. Totul e abstract: niveluri, luni și consecințe politice, fără detalii tehnice.
import {D,IDS,clamp,rnd,pick,nf,pc,N,V,rel,addRel,dateOf} from './base';
import * as G from './engine';
import * as SN from './san';
import type {GameState,Id,Ev,CbState,War} from './types';
type K='c'|'b';type Eff=Record<string,number>;
export const KN:Record<K,{n:string;a:string;t:string;tn:string;mo:number}>={
 c:{n:'Arme chimice',a:'chimic',t:'Convenția privind armele chimice',tn:'OIAC',mo:18},
 b:{n:'Arme biologice',a:'biologic',t:'Convenția privind armele biologice',tn:'ONU',mo:30}};
// ≈ din memorie, rotunjit: cine nu a ratificat tratatele la sfârșitul lui 2026
const OUT:Record<K,Id[]>={c:['EGY','PRK','SSD','ISR'],b:['ISR','EGY','SYR','SOM','HTI','ERI','DJI']};
// singurul arsenal pe care estimările publice îl dau ca existent; restul apar doar în joc
const AI0:Record<Id,{c:number;b:number;x:number}>={PRK:{c:1,b:.5,x:1}};
export const DEF=[
 {n:'Fără pregătire',d:'Spitalele obișnuite și pompierii.',c:0},
 {n:'Măști, antidoturi și laboratoare',d:'Armata și spitalele mari au echipament, iar laboratoarele recunosc repede ce s-a folosit.',c:.02},
 {n:'Protecție civilă completă',d:'Adăposturi, stocuri pentru toată populația, exerciții. O epidemie se oprește mai repede.',c:.06}];
export const PRG:Record<K,number>={c:.04,b:.06};
const alive=(s:GameState,i:Id)=>!!s.C[i]&&!s.C[i].dead;
const gv=(s:GameState,i:Id)=>i===s.me?G.gv(s):D[i].gov;
export const ensure=(s:GameState):CbState=>{if(s.cb24)return s.cb24;const me=s.me,a=AI0[me];
 const z:CbState={p:{c:a?1:0,b:a?1:0,d:0},r:{c:a?a.c:0,b:a?a.b:0},x:{c:a?a.x:0,b:a?a.x:0},t:{c:OUT.c.includes(me)?0:1,b:OUT.b.includes(me)?0:1},q:null,u:[],ai:{},inv:[],h:[],cd:{},lg:[]};
 for(const[i,v]of Object.entries(AI0))if(i!==me)z.ai[i]={...v};return s.cb24=z};
const defOf=(s:GameState,i:Id)=>i===s.me?(s.cb24?.p.d||0):clamp(Math.round((D[i].gdp>800?1.4:D[i].gdp>150?.8:.2)),0,2);
const isT=(s:GameState,i:Id,k:K)=>i===s.me?!!ensure(s).t[k]:!OUT[k].includes(i);
const ready=(s:GameState,i:Id,k:K)=>{const z=ensure(s);return(i===s.me?z.r[k]:z.ai[i]?.[k]||0)>=1};
const losing=(w:War,i:Id)=>{const z=w.a.includes(i)?1:-1;return(w.f||0)*z<-20};
// în războiul w, partea care a folosit arme chimice luptă mai bine trei luni, mai puțin dacă dușmanul e pregătit
export const forta=(s:GameState,w:War,z:'a'|'d')=>{const c=s.cb24;if(!c?.u.length)return 1;const me=w[z],en=w[z==='a'?'d':'a'];let f=1;
 for(const u of c.u)if(s.m-u.m<3&&me.includes(u.by)&&en.includes(u.to))f=Math.max(f,u.k==='c'?1.3-.06*defOf(s,u.to):1.08);return f};
const tell=(s:GameState,t:string)=>{ensure(s).lg.unshift({m:s.m,t});s.cb24!.lg.length=Math.min(s.cb24!.lg.length,20)};
// urmările unei folosiri: victime, relații, sancțiuni, anchetă
const used=(s:GameState,by:Id,to:Id,k:K)=>{const z=ensure(s),dto=defOf(s,to),L=s.C[to],me=by===s.me;
 z.u.push({k,by,to,m:s.m});z.u=z.u.filter(u=>s.m-u.m<36);
 const dead=L.pop*(k==='c'?.00015:.0012)*(1-.35*dto);L.pop=Math.max(.01,L.pop-dead);
 if(to===s.me)z.h.push({m:s.m,n:k==='c'?2:6,g:k==='c'?-.3:-1.6*(1-.3*dto),st:(k==='c'?-4:-7)*(1-.3*dto)});
 else{L.st=clamp((L.st??50)-(k==='c'?4:8));if(k==='b')z.h.push({m:s.m,n:6,g:-2,st:-5,to})}
 const sev=k==='c'?1:1.6;
 for(const i of IDS){if(i===by||!alive(s,i))continue;addRel(s,by,i,i===to?-60:-(gv(s,i)==='dem'?24:12)*sev);if(D[i].gdp>300&&gv(s,i)==='dem'&&!G.allies(s,i).has(by)&&rnd(s)<.8)SN.mkAI(s,i,by,{hard:1,add:1,k:['ban','teh','arm','viz','tra'],r:'rel',c:'rel'})}
 z.inv.push({m:s.m+3,by,to,k});
 if(k==='b'){const nb=D[to].b.filter(i=>alive(s,i));for(const n of nb.slice(0,4))if(rnd(s)<.12){z.h.push({m:s.m,n:4,g:-1,st:-3,to:n});if(n===s.me)z.h.push({m:s.m,n:4,g:-.8*(1-.3*(z.p.d)),st:-3*(1-.3*z.p.d)});G.news(s,`Boala trece granița: ${N(n)}`,`Primele cazuri apar la ${N(n)}, lângă granița cu ${N(to)}.`,{c:n})}
  if(me&&rnd(s)<.3*(1-.35*z.p.d)){z.h.push({m:s.m,n:6,g:-1.2*(1-.3*z.p.d),st:-5*(1-.3*z.p.d)});G.news(s,'Boala ajunge și la tine','Soldații întorși de pe front aduc primele cazuri. Spitalele se umplu.',{me:1,big:1})}}
 G.news(s,`Atac ${KN[k].a} în ${N(to)}`,`${me?'Trupele tale au folosit':N(by)+' '+V(by,'a folosit','au folosit')} arme ${k==='c'?'chimice':'biologice'}. ≈ ${nf(dead*1e6,0)} morți în primele zile. Lumea condamnă.`,{c:to,big:1,war:1,me:me||to===s.me?1:0});
 tell(s,`${N(by)} folosește arme ${k==='c'?'chimice':'biologice'} în ${N(to)}`);
 if(me){const dm=G.isEl(s);G.mood(s,dm?{all:-7,nat:2}:{all:-2});G.me(s).st=clamp(G.me(s).st-(dm?4:1.5));if(rnd(s)<.08)s.q.push({k:'cbmut',k2:k})}
 if(to===s.me){G.mood(s,{all:-3,nat:4})}
 return dead};
export const qWhy=(s:GameState,k:K,to:Id)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if(!z.p[k]||z.r[k]<1)return z.p[k]?`Programul nu e gata: ${pc(z.r[k]*100,0)}.`:'Nu ai un program de arme.';if(!G.atWar(s,s.me,to))return'Nu ești în război cu această țară.';if(s.pc<6)return'Ai nevoie de 6 capital politic.';return''};
// pasul unu: ordinul se pregătește; pasul doi: confirmi în aceeași lună
export const arm=(s:GameState,k:K,to:Id)=>{const w=qWhy(s,k,to);if(w)return w;ensure(s).q={k,to,m:s.m};return`Ordinul e pregătit: arme ${k==='c'?'chimice':'biologice'}, ținta: ${N(to)}. Confirmă luna aceasta sau renunță.`};
export const disarm=(s:GameState)=>{ensure(s).q=null;return'Ordinul e anulat.'};
export const fire=(s:GameState)=>{const z=ensure(s),q=z.q;z.q=null;if(!q||q.m!==s.m)return'Ordinul a expirat.';const w=qWhy(s,q.k,q.to);if(w)return w;s.pc-=6;z.x[q.k]=1;const d=used(s,s.me,q.to,q.k);
 return`Atacul a avut loc. ≈ ${nf(d*1e6,0)} morți. ${q.k==='c'?'Trupele tale înaintează mai ușor trei luni.':'Boala se întinde la ei luni de zile, și poate scăpa de sub control.'} Sancțiunile vin imediat, iar ancheta peste trei luni.`};
// pârghiile tale
export const setWhy=(s:GameState,f:'d'|'c'|'b',v:number)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if(z.p[f]===v)return'Ești deja aici.';if((z.cd[f]||0)>s.m)return'Ai schimbat de curând. Mai poți din '+dateOf(z.cd[f])+'.';if(s.pc<3)return'Ai nevoie de 3 capital politic.';return''};
export const set=(s:GameState,f:'d'|'c'|'b',v:number)=>{const w=setWhy(s,f,v);if(w)return w;const z=ensure(s);s.pc-=3;z.cd[f]=s.m+6;z.p[f]=v;
 if(f==='d')return DEF[v].n+'.';if(v)return`Programul secret pornește. ${z.t[f]?`Ești în ${KN[f].t}: dacă se află, inspectorii vin, iar sancțiunile urmează.`:'Nu ai semnat tratatul, dar vecinii tot se vor teme.'}`;
 return'Programul se oprește. Ce s-a făcut se distruge în următorul an.'};
export const trWhy=(s:GameState,k:K)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if(s.pc<(z.t[k]?6:3))return`Ai nevoie de ${z.t[k]?6:3} capital politic.`;return''};
export const treaty=(s:GameState,k:K)=>{const w=trWhy(s,k);if(w)return w;const z=ensure(s);if(z.t[k]){s.pc-=6;z.t[k]=0;IDS.forEach(i=>i!==s.me&&alive(s,i)&&addRel(s,s.me,i,gv(s,i)==='dem'?-14:-6));G.news(s,`${N(s.me)} ${V(s.me,'iese','ies')} din ${KN[k].t}`,'Vecinii cer explicații, iar marile democrații vorbesc de sancțiuni.',{me:1,big:1});tell(s,`Ieși din ${KN[k].t}`);return'Ai ieșit din tratat.'}
 s.pc-=3;z.t[k]=1;IDS.forEach(i=>i!==s.me&&alive(s,i)&&addRel(s,s.me,i,4));G.news(s,`${N(s.me)} ${V(s.me,'semnează','semnează')} ${KN[k].t}`,z.p[k]?'Inspectorii vor veni curând.':'Diplomații salută pasul.',{me:1});tell(s,`Intri în ${KN[k].t}`);return'Ai intrat în tratat.'};
// ce se află despre programul tău
const expose=(s:GameState,k:K)=>{const z=ensure(s);z.x[k]=1;const T=z.t[k];IDS.forEach(i=>i!==s.me&&alive(s,i)&&addRel(s,s.me,i,(gv(s,i)==='dem'?-12:-5)*(T?1.3:.8)));
 G.news(s,`Program secret de arme ${k==='c'?'chimice':'biologice'} în ${N(s.me)}`,'Un serviciu de informații străin publică imagini cu laboratoarele. Guvernul tău tace.',{me:1,big:1});tell(s,`Se află de programul tău de arme ${k==='c'?'chimice':'biologice'}`);if(T)s.q.push({k:'cbins',k2:k})};
export const step=(s:GameState)=>{const z=ensure(s);
 for(const k of['c','b'] as K[]){if(z.p[k])z.r[k]=Math.min(1,z.r[k]+1/KN[k].mo);else z.r[k]=Math.max(0,z.r[k]-1/12);
  if(z.p[k]&&!z.x[k]&&rnd(s)<(.008+z.r[k]*.012)*(z.t[k]?1.6:1))expose(s,k);if(!z.p[k]&&z.r[k]<=0)z.x[k]=0}
 z.h=z.h.filter(h=>s.m-h.m<h.n);
 for(const v of z.inv.filter(v=>v.m<=s.m)){const ok=rnd(s)<.85,by=v.by;if(alive(s,by)){if(ok){IDS.forEach(i=>i!==by&&alive(s,i)&&addRel(s,by,i,-6));G.news(s,`Raportul anchetei: ${N(by)}`,`Anchetatorii ${KN[v.k].tn} spun că arma a venit de la ${N(by)}.`,{c:by,big:1,me:by===s.me?1:0})}else G.news(s,`Raportul anchetei despre ${N(v.to)}`,'Probele nu ajung pentru o concluzie sigură. Fiecare parte își păstrează versiunea.',{c:v.to})}}
 z.inv=z.inv.filter(v=>v.m>s.m);
 // celelalte țări: programe noi doar în războaie pierdute, folosire rară și doar când pierd
 for(const w of s.wars){if(w.tru)continue;for(const side of['a','d'] as const){const i=w[side][0];if(!i||i===s.me||!alive(s,i)||gv(s,i)==='dem'||!losing(w,i))continue;const a=z.ai[i]??={c:0,b:0,x:0};
  if(!a.c&&rnd(s)<.004)a.c=.01;const en=w[side==='a'?'d':'a'][0];if(a.c>=1&&en&&rnd(s)<.05&&!z.u.some(u=>u.by===i&&s.m-u.m<6)){a.x=1;used(s,i,en,'c')}}}
 for(const a of Object.values(z.ai))if(a.c>0&&a.c<1)a.c=Math.min(1,a.c+1/KN.c.mo);
 for(const i of Object.keys(z.ai))if(!alive(s,i))delete z.ai[i]};
export const eff=(s:GameState):Eff=>{const z=s.cb24;if(!z)return{g:0};let g=0,st=0;for(const h of z.h)if(!h.to&&s.m-h.m<h.n){g+=h.g;st+=h.st}
 return{g,st,exp:DEF[z.p.d].c+(z.p.c?PRG.c:0)+(z.p.b?PRG.b:0)}};
export const aiEff=(s:GameState,i:Id):Eff=>{const z=s.cb24;if(!z?.h.length)return{g:0,st:0};let g=0,st=0;for(const h of z.h)if(h.to===i&&s.m-h.m<h.n){g+=h.g;st+=h.st}return{g,st}};
export const EVS:Record<string,Ev>={
 cbins:(s,q)=>{const k=q?.k2 as K,z=ensure(s);if(s.op||!z.p[k])return null;const T=KN[k];return{t:`${T.tn} cere inspecții`,b:`După dezvăluiri, ${T.t} îți cere să primești inspectorii în 30 de zile. Marile democrații așteaptă răspunsul.`,r:'ext',a:{pop:1,teh:0,dur:2},o:[
  ['Primești inspectorii','Programul se închide. 4 capital politic. Relațiile își revin în parte',()=>{z.p[k]=0;z.r[k]=0;z.x[k]=0;s.pc=clamp(s.pc-4);IDS.forEach(i=>i!==s.me&&addRel(s,s.me,i,5));G.mood(s,{nat:-2});return'Inspectorii sigilează laboratoarele. Stocurile se distrug sub supraveghere.'}],
  ['Tragi de timp','Ceri amânări și negi. Sancțiunile pot veni oricum',()=>{IDS.forEach(i=>{if(i!==s.me&&alive(s,i)&&D[i].gdp>500&&gv(s,i)==='dem'&&rnd(s)<.5)SN.mkAI(s,i,s.me,{k:['teh','arm'],r:'rel',c:'rel'})});addRel(s,s.me,pick(s,IDS.filter(i=>i!==s.me&&D[i].gdp>1000)),-6);return'Inspectorii așteaptă la graniță. Câteva țări îți opresc exporturile de tehnologie.'}],
  ['Ieși din tratat','Nimeni nu mai are drept să intre. Relațiile se strică mult',()=>{z.t[k]=0;s.pc=clamp(s.pc-2);IDS.forEach(i=>{if(i!==s.me&&alive(s,i)){addRel(s,s.me,i,gv(s,i)==='dem'?-16:-6);if(D[i].gdp>300&&gv(s,i)==='dem'&&rnd(s)<.7)SN.mkAI(s,i,s.me,{hard:1,add:1,k:['ban','teh','arm','viz'],r:'rel',c:'rel'})}});G.mood(s,{nat:3,all:-2});return`Ieși din ${T.t}. Ambasadorii sunt chemați acasă.`}]]}},
 cbmut:(s,q)=>{if(s.op)return null;const dm=G.isEl(s);return{t:'Ofițerii refuză ordinul',b:'Un general și câțiva ofițeri spun public că nu vor mai executa ordine de acest fel. Unii cer demisia ta.',r:'ext',a:{pop:1,teh:0,dur:2},o:[
  ['Îi scoți din armată','Arăți că ordinele se respectă. Armata e nemulțumită',()=>{G.me(s).st=clamp(G.me(s).st-3);G.mood(s,{nat:1,all:-2});return'Generalul pleacă. Alți ofițeri tac, dar nu uită.'}],
  ['Promiți că nu se mai întâmplă','Pierzi 5 capital politic, dar liniștești armata',()=>{s.pc=clamp(s.pc-5);G.me(s).st=clamp(G.me(s).st+1);if(dm)G.mood(s,{all:1});return'Scandalul se domolește.'}]]}}};
export const view=(s:GameState)=>{const z=ensure(s);return{p:z.p,r:z.r,x:z.x,t:z.t,q:z.q,lg:z.lg.slice(0,10),h:z.h.filter(h=>!h.to),
 wars:s.wars.filter(w=>G.side(w,s.me)).map(w=>{const e=w[G.side(w,s.me)==='a'?'d':'a'][0];return{e,ed:defOf(s,e),ai:z.ai[e]}}).filter(x=>x.e),
 known:Object.entries(z.ai).filter(([,a])=>a.x).map(([i,a])=>({i,c:a.c>=1,b:a.b>=1,real:!!AI0[i]})),out:OUT,cd:z.cd}};
