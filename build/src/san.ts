// Sancțiuni pe feluri, cu motiv și condiție de ridicare
// s.sk={'AAA>BBB':{k:[feluri],m luna,r motivul,c condiția,p termen după ce condiția e îndeplinită}}
// s.san['AAA>BBB'] rămâne greutatea totală; fără intrare în s.sk e un pachet general, ca înainte
import {IDS,D,dist,clamp,sum,rnd,nf,N,V,rel,addRel,why,key,dateOf} from './base';
import type {GameState,Id,War,SanPack,SanKey} from './types';
import * as G from './engine';
import * as A from './ai';
import * as C from './criza';
export const KD:Record<string,{n:string;w:number;z:number;d:string}>={
 ene:{n:'Energie',w:.1,z:.22,d:'Contează mult la țările care vând petrol și gaze'},
 ban:{n:'Bănci și plăți',w:.24,z:.25,d:'Îi scoți din sistemul internațional de plăți. Doare după cât comerț fac cu tine'},
 pia:{n:'Accesul la piața ta',w:.2,z:.4,d:'Mărfurile lor nu mai intră la tine. Doare după cât îți vând'},
 teh:{n:'Tehnologie',w:.2,z:.15,d:'Cipuri, utilaje și programe nu mai pleacă spre ei'},
 tra:{n:'Porturi și zboruri',w:.13,z:.14,d:'Navele și avioanele lor ocolesc țara ta'},
 met:{n:'Metale',w:.12,z:.12,d:'Oțelul, aluminiul și cuprul nu mai trec granița'},
 arm:{n:'Armament',w:.05,z:.05,d:'Nu le vinzi arme și nu cumperi de la ei. Armata lor primește mai greu piese și muniție'},
 lux:{n:'Bunuri de lux',w:.04,z:.04,d:'Economia lor aproape că nu simte'},
 viz:{n:'Vize și conturi',w:.03,z:.01,d:'Oficialii lor nu mai pot veni și nu își mai pot folosi conturile la tine'}};
export const KK=Object.keys(KD);
const sells=(s:GameState,b:Id)=>{const q=G.resOf(s,b);return((q[0][0]-q[0][1])*.0332+(q[1][0]-q[1][1])*.22)/Math.max(.02,s.C[b].gdp)*100>4};
// ce parte din comerțul lui b trece prin a: din mărimea economiilor și din distanță
export const expo=(s:GameState,a:Id,b:Id)=>G.trade(s,a,b);
export const kw=(s:GameState,k:string,a:Id,b:Id)=>k==='ene'&&sells(s,b)?.38:k==='ban'?clamp(.14+expo(s,a,b)*1.3,.14,.42):k==='pia'?clamp(.03+expo(s,a,b)*1.6,.03,.5):KD[k].w;
export const wt=(s:GameState,a:Id,b:Id,L:string[])=>+sum(L,k=>kw(s,k,a,b)).toFixed(3);
// contrabanda: marfa ocolește sancțiunile prin vecinii care nu sancționează și pe mare. Cu cât mai mulți vecini se alătură, cu atât trece mai puțin
export const leak=(s:GameState,b:Id)=>{const L=D[b].b.filter(j=>s.C[j]&&!s.C[j].dead);const sea=L.length?.25:.6,o=L.length?L.filter(j=>!s.san[j+'>'+b]&&!(s.un?.sn?.[b])).length/L.length:0;return +clamp(sea+.75*o-(s.un?.sn?.[b]?.25:0),.15,1).toFixed(3)};
// țara lovită se obișnuiește prin contrabandă: cu toate granițele deschise, în trei ani efectul scade la jumătate; cu vecinii alături, mult mai încet
export const ad=(s:GameState,k:string)=>{const e=s.sk?.[k];return e?clamp(1-(s.m-(e.w0??e.m))/72*leak(s,k.slice(4)),.5,1):1};
// embargo pe arme de la a spre b: nici vânzări, nici cumpărări între ei
export const armE=(s:GameState,a:Id,b:Id)=>!!s.san[a+'>'+b]&&(ensure(s)[a+'>'+b]?.k.includes('arm')??true);
export const ensure=(s:GameState):Record<SanKey,SanPack>=>s.sk??={};
export const of=(s:GameState,a:Id,b:Id)=>s.san[a+'>'+b]?ensure(s)[a+'>'+b]||null:null;
// cât te costă pe tine o sancțiune pusă de tine, față de un pachet general
export const own=(s:GameState,k:string)=>{const e=s.sk?.[k];return e?sum(e.k,x=>KD[x].z)/.9:1};
const agg=(s:GameState,b:Id)=>s.wars.find(w=>w.a[0]===b);
// ---------- motive și condiții ----------
type Why={ok:(s:GameState,b:Id)=>any;n:(s:GameState,b:Id)=>string};
export const RS:Record<string,Why>={
 raz:{ok:(s:GameState,b)=>{const w=agg(s,b);return w&&w.d[0]!==s.me?w:null},n:(s:GameState,b)=>`Atacul împotriva unei țări: ${N(agg(s,b)?.d[0]||b)}`},
 crz:{ok:(s:GameState,b)=>C.withMe(s,b),n:()=>'Criza dintre voi'},
 ras:{ok:(s:GameState,b)=>s.san[b+'>'+s.me],n:()=>'Răspuns la sancțiunile lor'},
 reg:{ok:(s:GameState,b)=>['aut','hyb'].includes(D[b].gov),n:()=>'Libertățile de acolo'},
 rel:{ok:()=>1,n:(s:GameState,b)=>`Relația voastră, acum la ${nf(rel(s,s.me,b))}`}};
type Cond={n:string;t:string;ok:(s:GameState,b:Id)=>any;met:(s:GameState,a:Id,b:Id,e?:SanPack)=>unknown};
export const CD:Record<string,Cond>={
 pace:{n:'Încheie războiul',t:'se încheie războiul pornit de ei',ok:(s:GameState,b)=>agg(s,b),met:(s:GameState,a,b)=>!agg(s,b)},
 crz:{n:'Se încheie criza',t:'se încheie criza',ok:(s:GameState,b)=>C.withMe(s,b),met:(s:GameState,a,b)=>!C.between(s,a,b)},
 ras:{n:'Ridică și ei sancțiunile',t:'își ridică și ei sancțiunile',ok:(s:GameState,b)=>s.san[b+'>'+s.me],met:(s:GameState,a,b)=>!s.san[b+'>'+a]},
 an:{n:'Trece un an',t:'trece un an',ok:()=>1,met:(s:GameState,a,b,e)=>s.m-e!.m>=12},
 rel:{n:'Relația urcă',t:'relația urcă peste −25',ok:(s:GameState,b)=>rel(s,s.me,b)<-25,met:(s:GameState,a,b)=>rel(s,a,b)>-25},
 nic:{n:'Fără condiție',t:'',ok:()=>1,met:()=>false}};
export const opt=(s:GameState,b:Id)=>({r:Object.keys(RS).filter(k=>RS[k].ok(s,b)).map(k=>[k,RS[k].n(s,b)]),c:Object.keys(CD).filter(k=>CD[k].ok(s,b)).map(k=>[k,CD[k].n])});
export const text=(s:GameState,a:Id,b:Id)=>{const e=of(s,a,b);return e?e.k.map(k=>KD[k].n.toLowerCase()).join(', '):'pachet general'};
export const cond=(s:GameState,a:Id,b:Id)=>{const e=of(s,a,b);return e&&e.c!=='nic'?`Cad când ${CD[e.c].t}`:''};
// ---------- tu ----------
export const can=(s:GameState,b:Id)=>{if(s.op)return'Asta decide guvernul.';if(s.C[b].dead)return'Țara nu mai există ca stat.';if(G.U.inEU(s))return G.U.inEU(s,b)?'E stat membru, ca tine.':'Sancțiunile se decid la Bruxelles, împreună.';return''};
export const impose=(s:GameState,b:Id,L:string[],r:string,c:string)=>{const w=can(s,b);if(w)return w;const k=s.me+'>'+b,e=of(s,s.me,b),old=s.san[k]||0;L=KK.filter(x=>L.includes(x));if(!L.length)return'Alege cel puțin un fel de sancțiuni.';if((s.cd['sk'+b]||0)>s.m)return'Ai schimbat deja lista luna aceasta.';
 const O=opt(s,b);if(!O.r.some(x=>x[0]===r))r='rel';if(!O.c.some(x=>x[0]===c))c='nic';const nw=wt(s,s.me,b,L),d=nw-old,o=why('Sancțiunile tale');s.san[k]=nw;s.cd['sk'+b]=s.m+1;ensure(s)[k]={k:L,m:e?.m??s.m,w0:d>.1||!e?s.m:e.w0??e.m,r,c,...(d>0||!e?{fo:s.m+4}:e.fo?{fo:e.fo}:{})};
 if(d>0){addRel(s,s.me,b,-4-20*d);for(const i of IDS){if(i===s.me||i===b||s.C[i].dead)continue;const x=rel(s,i,b);if(x<-40)addRel(s,s.me,i,1+2*d);else if(x>55)addRel(s,s.me,i,-1-3*d);else if(r==='raz'&&D[i].gov==='dem')addRel(s,s.me,i,1.5);else if(r==='rel'&&!e&&D[i].gov==='dem')addRel(s,s.me,i,-1)}}else if(d<0)addRel(s,s.me,b,-8*d);
 why(o);G.news(s,e?`${N(s.me)} ${V(s.me,'schimbă','schimbă')} sancțiunile: ${N(b)}`:`${N(s.me)} ${V(s.me,'impune','impun')} sancțiuni: ${N(b)}`,`${text(s,s.me,b)[0].toUpperCase()+text(s,s.me,b).slice(1)}. ${cond(s,s.me,b)?cond(s,s.me,b)+'.':''}`.trim(),{me:1,big:1,c:b});return e?'Lista a fost schimbată.':'Sancțiuni în vigoare: '+N(b)+'.'};
// ---------- celelalte țări ----------
export const mkAI=(s:GameState,a:Id,b:Id,o:{k?:string[];hard?:number;add?:number;r?:string;c?:string;solo?:number}={})=>{const L=new Set(o.k||(o.hard?['ban','teh','arm','viz','tra']:['arm','viz','ban']));if(sells(s,b)&&!sells(s,a))L.add('ene');if(s.C[a].gdp>2500)L.add('teh');if(o.add)(of(s,a,b)?.k||[]).forEach(k=>L.add(k));const K=KK.filter(k=>L.has(k)),k=a+'>'+b;s.san[k]=Math.max(s.san[k]||0,wt(s,a,b,K));ensure(s)[k]={k:K,m:s.m,r:o.r||'rel',c:o.c||'nic',...(o.solo||s.C[a].gdp<900?{}:{fo:s.m+4})};return s.san[k]};
// aliații și prietenii celui care a pornit sancțiunile, din cei care le-ar pune și ei
export const crew=(s:GameState,a:Id,b:Id)=>IDS.filter(i=>i!==a&&i!==b&&i!==s.me&&!s.C[i].dead&&!s.san[i+'>'+b]&&!G.U.inEU(s,i)&&!G.allies(s,i).has(b)&&!s.tr[key(i,b)]?.com).map((i):[Id,number]=>{const x=rel(s,i,a),y=rel(s,i,b);return[i,x>28&&y<18?(x-y)/130+(G.allies(s,i).has(a)?.25:0)-clamp(expo(s,b,i)*2.5,0,.6):0]}).filter(x=>x[1]>.2).sort((x,y)=>y[1]-x[1]);
const follow=(s:GameState,k:string,e:SanPack,a:Id,b:Id)=>{const L=crew(s,a,b),z=RZ2[e.r]??.35,ok:Id[]=[];for(const[i,p]of L){if(ok.length>=3||(e.co?.length||0)+ok.length>=10)break;if(rnd(s)<clamp(p*z*(a===s.me?.6+(G.min(s,'ext').sk)/120:1),0,.6)){mkAI(s,i,b,{k:e.k.filter(x=>x!=='pia'&&(x!=='ene'||sells(s,b)&&!sells(s,i))),r:e.r,c:e.c==='an'?'rel':e.c,solo:1});ok.push(i)}}if(!ok.length)return;(e.co??=[]).push(...ok);if(a===s.me||b===s.me)G.news(s,`${ok.length===1?`${N(ok[0])} ${V(ok[0],'se alătură','se alătură')} sancțiunilor`:`${ok.length} țări se alătură sancțiunilor`}: ${N(b)}`,`${ok.length>1?ok.map(N).join(', ')+'. ':''}${a===s.me?'Au venit după tine.':'Au venit după '+N(a)+'.'}`,{me:1,big:1,c:b===s.me?a:b});for(const i of ok)A.log(s,i,'Sancțiuni: '+N(b),`Alături de ${N(a)}.`)};
const RZ2:Record<string,number>={raz:.6,crz:.4,reg:.3,rel:.22,ras:.3};
// ocolirea: după un an, comerțul se mută la cineva care nu a pus sancțiuni
const dodge=(s:GameState,e:SanPack,a:Id,b:Id)=>{if(e.oc||s.m-(e.w0??e.m)<12)return;e.oc=1;const i=IDS.filter(i=>i!==a&&i!==b&&!s.C[i].dead&&!s.san[i+'>'+b]&&rel(s,i,b)>-15).sort((x,y)=>expo(s,y,b)*(rel(s,y,b)+60)-expo(s,x,b)*(rel(s,x,b)+60))[0];if(!i)return;const w=why('Comerț mutat din cauza sancțiunilor');addRel(s,i,b,6);why(w);if(a===s.me)G.news(s,`${N(b)} ${V(b,'ocolește','ocolesc')} sancțiunile tale prin alte piețe`,`O parte din comerț trece acum prin ${N(i)}. Efectul scade încet, până la jumătate în al treilea an.`,{me:1,c:b})};
export const lift=(s:GameState,a:Id,b:Id)=>{const k=a+'>'+b;if(!s.san[k])return 0;if(G.U.inEU(s,a)&&s.eu?.sn?.[b])return 0;delete s.san[k];delete ensure(s)[k];return 1};
// ---------- luna ----------
export const step=(s:GameState)=>{const K=ensure(s);for(const k in K)if(!s.san[k])delete K[k];
 for(const k in K){const e=K[k],a=k.slice(0,3),b=k.slice(4),c=s.C[b],met=CD[e.c]?.met(s,a,b,e);if(c.dead||s.C[a].dead){delete s.san[k];delete K[k];continue}
  {const pb=c.pup||c.own,pa=s.C[a].pup||s.C[a].own,why2=pb&&(pb===a||!s.san[a+'>'+pb]&&rel(s,a,pb)>20)?`${N(b)} e acum condusă din ${N(pb)}`:pa&&pa!==b&&!s.san[pa+'>'+b]?`${N(a)} urmează acum linia ${N(pa)}`:'';
   if(why2){delete s.san[k];delete K[k];if(a===s.me||b===s.me)G.news(s,`Sancțiuni ridicate: ${N(a)} și ${N(b)}`,why2+'.',{me:1,c:a===s.me?b:a});continue}}
  if(e.fo){if(s.m<e.fo){if(s.m>e.m)follow(s,k,e,a,b)}else delete e.fo}if(s.C[a].gdp>150)dodge(s,e,a,b);
  if(e.k.includes('arm')){c.mw=clamp(c.mw-.0015,.55,1.8)}
  if(b!==s.me&&e.k.includes('ban')&&s.ai.W[b])s.ai.W[b].ip+=.03*clamp(s.C[a].gdp/8000,.05,1);
  if(a===s.me){if(!met){delete e.p;if(e.c==='ras'&&s.san[b+'>'+a]&&rnd(s)<.05*s.san[k]*clamp(G.share(s,b)*8+.3,.3,1.5)&&lift(s,b,a)){G.news(s,`${N(b)} ${V(b,'ridică','ridică')} sancțiunile: ${N(a)}`,'Era condiția ta. Acum așteaptă același lucru de la tine.',{me:1,big:1,c:b})}continue}
   if(!e.p){e.p=s.m+3;G.news(s,`Condiția ta e îndeplinită: ${N(b)}`,`Ai promis că ridici sancțiunile. Te așteaptă până în ${dateOf(e.p)}.`,{me:1,big:1,c:b})}
   else if(s.m>=e.p){const o=why('Nu ai ridicat sancțiunile, deși condiția era îndeplinită');addRel(s,a,b,-9);for(const i of IDS)if(i!==a&&i!==b&&!s.C[i].dead&&rel(s,i,b)>25)addRel(s,a,i,-2);why(o);e.c='nic';delete e.p;G.news(s,`${N(b)}: sancțiunile au rămas, deși condiția era îndeplinită`,'Relația scade, iar prietenii lor țin minte.',{me:1,c:b})}}
  else if(b===s.me&&met&&rnd(s)<.16&&lift(s,a,b)){G.news(s,`${N(a)} ${V(a,'ridică','ridică')} sancțiunile: ${N(b)}`,'Condiția lor e îndeplinită.',{me:1,big:1,c:a})}}
 // sancțiunile apasă pe cel care a pornit un război
 const sw:Record<Id,number>=A.sw(s);for(const w of s.wars)if(!w.tru&&sw[w.a[0]])w.xa=clamp(w.xa+Math.min(.45,sw[w.a[0]]*.14))};
// ale tale, cu condiția îndeplinită: cer o hotărâre
export const due=(s:GameState)=>s.op?[]:Object.entries(ensure(s)).filter(([k,e])=>k.startsWith(s.me)&&e.p&&s.san[k]).map(([k,e])=>({b:k.slice(4),m:e.p}));
