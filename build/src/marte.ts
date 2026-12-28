// Marte: misiuni pe rând (orbită, robot, roci aduse acasă, echipaj, așezare), doar în ferestrele de lansare, cursa cu SUA și China
// s.mt25. Costuri și termene ≈, rotunjite; pașii celorlalte țări după 2026 sunt simulați.
import {IDS,clamp,rnd,hash,nf,pc,M,N,V,addRel,dateOf} from './base';
import * as G from './engine';
import type {GameState,Id,Month,Ev,MarsState,MarsMis,MarsK} from './types';
type Eff=Record<string,number>;
// fereastra spre Marte se deschide la ≈ 26 de luni: ianuarie 2029, martie 2031, aprilie 2033 ...
export const WIN=(m:Month)=>((m-24)%26+26)%26<2;
export const nextWin=(m:Month)=>{for(let i=m;i<m+30;i++)if(WIN(i))return i;return m};
export const MS:Record<MarsK,{n:string;d:string;c:number;b:number;tr:number;st:number;pc:number;p:number;g:number;need:MarsK|null}>={
 orb:{n:'Sondă pe orbită',d:'Fotografiază planeta și caută locuri bune de aterizare.',c:.6,b:14,tr:7,st:0,pc:3,p:.82,g:.005,need:null},
 rov:{n:'Robot pe suprafață',d:'Aterizează și cercetează solul, gheața și radiațiile.',c:2.5,b:26,tr:7,st:0,pc:4,p:.7,g:.01,need:'orb'},
 smp:{n:'Roci aduse acasă',d:'Robotul strânge probe, o rachetă le aduce pe Pământ.',c:6,b:30,tr:7,st:26,pc:5,p:.66,g:.015,need:'rov'},
 om:{n:'Echipaj pe Marte',d:'Patru oameni zboară șapte luni, stau ≈ un an și jumătate și se întorc.',c:80,b:44,tr:7,st:26,pc:10,p:.64,g:.025,need:'smp'},
 col:{n:'Așezare permanentă',d:'Locuințe, sere și energie pentru primii locuitori care rămân.',c:50,b:36,tr:7,st:0,pc:10,p:.75,g:.02,need:'om'}};
export const lc=(x:string)=>x.replace(/^./,c=>c.toLowerCase());
export const KS:MarsK[]=['orb','rov','smp','om','col'];
export const SUP=[{n:'Doar întreținere',d:'Aceiași oameni, aprovizionați la fiecare fereastră.',c:3,a:0},{n:'Creștere',d:'Încă ≈ 12 oameni la fiecare fereastră.',c:8,a:12},{n:'Oraș',d:'Încă ≈ 40 de oameni la fiecare fereastră.',c:20,a:40}];
// ≈ ce au făcut deja până în 2026 (date publice), apoi ținte simulate pentru SUA și China
const DONE0:Record<Id,MarsK[]>={USA:['orb','rov'],CHN:['orb','rov'],IND:['orb'],ARE:['orb'],RUS:['orb']};
const AIT:Record<Id,Partial<Record<MarsK,[number,number]>>>={USA:{smp:[60,110],om:[105,185],col:[170,250]},CHN:{smp:[50,70],om:[100,185],col:[170,250]}};
const alive=(s:GameState,i:Id)=>!!s.C[i]&&!s.C[i].dead;
const gd=(s:GameState)=>Math.max(1,G.me(s).gdp);
export const ensure=(s:GameState):MarsState=>{if(s.mt25)return s.mt25;const ai:MarsState['ai']={};
 for(const[i,L]of Object.entries(DONE0)){ai[i]={d:{},t:{}};for(const k of L)ai[i].d[k]=-1}
 for(const[i,T]of Object.entries(AIT))for(const[k,r]of Object.entries(T))ai[i].t[k as MarsK]=Math.round(r![0]+(r![1]-r![0])*hash(`${s.seed??0}mt${i}${k}`));
 const me=ai[s.me];const z:MarsState={ms:[],d:me?{...me.d}:{},ai,first:{},col:null,sup:0,lg:[],cd:0};delete ai[s.me];return s.mt25=z};
const tell=(s:GameState,t:string)=>{const z=ensure(s);z.lg.unshift({m:s.m,t});z.lg.length=Math.min(z.lg.length,20)};
const sp=(s:GameState)=>s.sp7;
const coop=(s:GameState)=>{const c=sp(s)?.coop;return(c==='USA'||c==='CHN')&&c!==s.me?c:null};
export const cost=(s:GameState,k:MarsK)=>Math.round(MS[k].c*(coop(s)?.4:1)*100)/100;
export const odds=(s:GameState,k:MarsK)=>{const z=ensure(s);let p=MS[k].p+(coop(s)?.06:0)+((sp(s)?.lv||0)>=3?.04:0)+clamp(((G.me(s)?.ix?.cer??50)-50)*.0015,-.05,.06);
 if(k==='om'&&sp(s)?.om?.[s.me]!=null)p+=.06;if(z.d.om!=null&&k==='col')p+=.05;return clamp(p,.3,.95)};
export const why=(s:GameState,k:MarsK)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s),m=MS[k],lv=sp(s)?.lv||0;
 if(k==='col'?!!z.col:z.d[k]!=null)return'Ai făcut deja asta.';if(z.ms.some(x=>x.k===k))return'Misiunea e deja în lucru.';
 if(m.need&&z.d[m.need]==null&&!z.ms.some(x=>x.k===m.need))return`Întâi ${MS[m.need].n.replace(/^./,c=>c.toLowerCase())}.`;
 if(lv<2)return'Ai nevoie de un program spațial cu zboruri cu oameni.';if((k==='om'||k==='col')&&lv<3)return'Ai nevoie de programul lunar.';
 if(s.pc<m.pc)return`Ai nevoie de ${m.pc} capital politic.`;return''};
// comanzi misiunea: se construiește, pleacă la prima fereastră după ce e gata, plătești lunar până ajunge
export const order=(s:GameState,k:MarsK)=>{const w=why(s,k);if(w)return w;const z=ensure(s),m=MS[k],pre=z.ms.find(x=>x.k===m.need),l=nextWin(Math.max(s.m+m.b,pre?pre.a+1:0)),c=cost(s,k);s.pc-=m.pc;
 const x:MarsMis={k,o:s.m,l,a:l+m.tr,r:m.st?l+m.tr+m.st+m.tr:0,c,p:odds(s,k),st:0};z.ms.push(x);tell(s,`Comanzi: ${m.n.replace(/^./,c=>c.toLowerCase())}`);
 return`${m.n}: pleacă în ${dateOf(l)}, ajunge în ${dateOf(x.a)}. Costă ≈ ${M(c)}, plătiți lunar până atunci. Șansă de reușită ≈ ${pc(x.p*100,0)}.`};
export const cancel=(s:GameState,k:MarsK)=>{const z=ensure(s),x=z.ms.find(y=>y.k===k);if(s.op||!x)return'Nu ai ce opri.';if(x.st)return'Misiunea e deja în zbor.';z.ms=z.ms.filter(y=>y!==x);G.mood(s,{all:-.5});tell(s,`Oprești: ${MS[k].n.replace(/^./,c=>c.toLowerCase())}`);return'Misiunea se oprește. Banii cheltuiți nu se întorc.'};
export const supWhy=(s:GameState,i:number)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if(!z.col)return'Nu ai o așezare.';if(z.sup===i)return'Ești deja aici.';if(z.cd>s.m)return'Mai poți schimba din '+dateOf(z.cd)+'.';return''};
export const setSup=(s:GameState,i:number)=>{const w=supWhy(s,i);if(w)return w;const z=ensure(s);z.sup=i;z.cd=s.m+6;return SUP[i].n+'.'};
const glory=(s:GameState,k:MarsK,first:boolean)=>{const big=k==='om'||k==='col',f=first?1:.45;G.mood(s,{all:(big?5:1.5)*f,nat:(big?4:1)*f});if(big){G.me(s).st=clamp(G.me(s).st+2*f);IDS.forEach(i=>i!==s.me&&alive(s,i)&&addRel(s,s.me,i,(first?3:1)))}};
const firstOf=(s:GameState,k:MarsK,id:Id)=>{const z=ensure(s);if(k!=='om'&&k!=='col')return false;if(z.first[k])return false;z.first[k]=id;return true};
const won=(s:GameState,x:MarsMis)=>{const z=ensure(s),k=x.k,m=MS[k];z.d[k]=s.m;
 if(k==='col'){z.col={n:12,h:80,m0:s.m};z.sup=1}
 const f=firstOf(s,k,s.me);glory(s,k,f);tell(s,`${m.n}: reușită${f?', prima din lume':''}`);
 G.news(s,k==='om'?`Primii oameni ${f?'pe Marte':'tăi pe Marte'}: ${N(s.me)}`:k==='col'?`Așezare permanentă pe Marte: ${N(s.me)}`:`${m.n}: ${N(s.me)} reușește`,k==='om'?'Echipajul a aterizat. Peste un an și jumătate pornește spre casă.':k==='col'?'Doisprezece oameni rămân acolo.':'Datele ajung la laboratoarele tale.',{me:1,big:k==='om'||k==='col'?1:0})};
const lost=(s:GameState,x:MarsMis)=>{const k=x.k,m=MS[k],cr=k==='om'||k==='col',z=ensure(s);tell(s,`${m.n}: eșec`);
 z.ms=z.ms.filter(q=>q!==x);for(let go=1;go;){go=0;for(const y of z.ms){const nd=MS[y.k].need;if(nd&&z.d[nd]==null&&!z.ms.some(q=>q.k===nd)){z.ms=z.ms.filter(q=>q!==y);tell(s,`${MS[y.k].n}: se oprește, pasul dinainte a eșuat`);go=1;break}}}
 if(cr){G.mood(s,{all:-6});G.me(s).st=clamp(G.me(s).st-3)}else G.mood(s,{all:-.5});
 G.news(s,cr?`Tragedie pe drumul spre Marte`:`${m.n}: misiunea ${N(s.me)} eșuează`,cr?'Legătura cu echipajul s-a pierdut. Țara e în doliu.':'Semnalul s-a pierdut la aterizare. Inginerii caută cauza.',{me:1,big:cr?1:0})};
export const step=(s:GameState)=>{const z=ensure(s);
 for(const x of z.ms.slice()){if(!x.st&&s.m>=x.l)x.st=1;
  if(x.st===1&&s.m>=x.a){if(x.k==='om'&&!x.q&&rnd(s)<.3){x.q=1;s.q.push({k:'mtcrew'});continue}
   if(rnd(s)<x.p){x.st=2;won(s,x)}else{lost(s,x);z.ms=z.ms.filter(y=>y!==x);continue}}
  if(x.st===2&&(!x.r||s.m>=x.r)){z.ms=z.ms.filter(y=>y!==x);if(x.r){tell(s,`${MS[x.k].n}: înapoi acasă`);G.news(s,x.k==='om'?'Echipajul de pe Marte s-a întors acasă':'Probele de pe Marte au ajuns',x.k==='om'?'Capsula a amerizat. Astronauții sunt bine.':'Laboratoarele încep analizele.',{me:1});G.mood(s,{all:x.k==='om'?2:.5})}}}
 const c=z.col;if(c){c.h=clamp(c.h+2.5,0,100);if(WIN(s.m)&&!WIN(s.m-1)&&SUP[z.sup].a){c.n+=SUP[z.sup].a;tell(s,`Sosesc ${SUP[z.sup].a} oameni noi pe Marte`)}
  if(rnd(s)<.015){c.h-=15+rnd(s)*20;tell(s,'Așezarea pe Marte: furtună de praf');if(c.h<25)s.q.push({k:'mtcol'})}}
 // SUA și China: fiecare pas la luna lui, cu șansă de eșec, dacă țara e întreagă și bogată
 for(const[i,a]of Object.entries(z.ai)){if(!alive(s,i)||s.C[i].gdp<500)continue;for(const k of KS){const t=a.t[k];if(t==null||a.d[k]!=null||s.m<t||!WIN(s.m-7))continue;
  if(MS[k].need&&a.d[MS[k].need!]==null)continue;if(rnd(s)<(k==='om'?.82:.88)){a.d[k]=s.m;const f=firstOf(s,k,i);G.news(s,k==='om'?`${f?'Primii oameni pe Marte':'Încă un echipaj pe Marte'}: ${N(i)}`:k==='col'?`${N(i)} ${V(i,'începe','încep')} o așezare pe Marte`:`${N(i)} ${V(i,'aduce','aduc')} roci de pe Marte`,'Știre simulată, din mersul jocului.',{c:i,big:k==='om'?1:0});
   if(f&&(k==='om'||k==='col')){IDS.forEach(j=>j!==i&&alive(s,j)&&addRel(s,i,j,1));if(z.ms.some(x=>x.k===k))G.mood(s,{nat:-2})}}else{a.t[k]=t+26;G.news(s,`${N(i)}: misiune spre Marte pierdută`,'Știre simulată, din mersul jocului.',{c:i})}}}};
export const eff=(s:GameState):Eff=>{const z=s.mt25;if(!z)return{g:0};let exp=0,g=0;
 for(const x of z.ms)if(s.m<x.a)exp+=x.c/Math.max(1,x.a-x.o)*12;
 if(z.col)exp+=SUP[z.sup].c*(coop(s)?.4:1);for(const k of KS)if(z.d[k]!=null&&z.d[k]!>=0)g+=MS[k].g;
 return{g:Math.min(.06,g),exp:exp/gd(s)*100,st:0}};
export const aiEff=():Eff=>({g:0,st:0});
export const EVS:Record<string,Ev>={
 mtcrew:(s)=>{const z=ensure(s),x=z.ms.find(y=>y.k==='om'&&y.st===1);if(s.op||!x)return null;return{t:'Problemă la nava spre Marte',b:`Un motor dă semne de avarie cu câteva săptămâni înainte de sosire. Inginerii estimează șansele de aterizare la ≈ ${pc(x.p*85,0)}.`,r:'ext',a:{pop:1,teh:1,dur:2},o:[
  ['Continui aterizarea','Dacă reușește, intri în istorie. Dacă nu, pierzi echipajul',()=>{x.p*=.85;return'Echipajul se pregătește de coborâre.'}],
  ['Te întorci fără aterizare','Oamenii sunt salvați. Misiunea se pierde, iar banii nu se întorc',()=>{z.ms=z.ms.filter(y=>y!==x);G.mood(s,{all:-1});tell(s,'Echipajul se întoarce fără să aterizeze');return'Nava ocolește planeta și pornește spre casă.'}]]}},
 mtcol:(s)=>{const z=ensure(s),c=z.col;if(s.op||!c)return null;return{t:'Așezarea de pe Marte e în pericol',b:`După furtună, serele și o parte din panouri nu mai merg. Starea așezării: ${nf(c.h,0)} din 100. Acolo trăiesc ${nf(c.n,0)} oameni.`,r:'ext',a:{pop:1,teh:1,dur:2},o:[
  ['Rezistă până vine ajutorul','Jumătate din șanse să treacă',()=>{if(rnd(s)<.5){c.h=40;return'Echipajul repară ce poate. Așezarea rezistă.'}z.col=null;G.mood(s,{all:-8});G.me(s).st=clamp(G.me(s).st-4);tell(s,'Așezarea de pe Marte e pierdută');G.news(s,'Așezarea de pe Marte e pierdută','Țara e în doliu.',{me:1,big:1});return'Legătura se pierde. Nimeni nu a supraviețuit.'}],
  ['Evacuezi pe toți','Oamenii se întorc la prima fereastră. Așezarea se închide',()=>{z.col=null;delete z.d.col;G.mood(s,{all:-3});tell(s,'Evacuezi așezarea de pe Marte');return'Toți locuitorii pornesc spre casă.'}]]}}};
export const view=(s:GameState)=>{const z=ensure(s);return{d:z.d,ms:z.ms,col:z.col,sup:z.sup,lg:z.lg.slice(0,10),first:z.first,nw:nextWin(s.m),coop:coop(s),
 rivals:Object.entries(z.ai).filter(([i])=>alive(s,i)).map(([i,a])=>({i,d:KS.filter(k=>a.d[k]!=null)}))}};
