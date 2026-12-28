// Muniția pe feluri. Obuzele stau în front.ts (s.fr.am); aici sunt rachetele, antiaeriana, dronele și depozitele celorlalți.
import {D,IDS,clamp,sum,rnd,nf,M,N,V,rel,addRel,near,why,dateOf} from './base';
import * as G from './engine';
import * as FR from './front';
import * as MR from './mare';
import type {GameState,Id,Nums,Ev,MuniState,MuniK,War,Side} from './types';

const ot=(z:Side):Side=>z==='a'?'d':'a',r3=(x:number)=>Math.round(x*1000)/1000,CAP=12;
export const KD:Record<MuniK,{n:string;s:string;d:string;c:number;w:number;t:number}>={
am:{n:'Obuze',s:'obuze',d:'Țin linia frontului. Fără ele, armata luptă mult mai slab.',c:.0012,w:1,t:1},
r:{n:'Rachete',s:'rachete',d:'Lovesc departe: depozite, energie, comandament.',c:.0009,w:.3,t:3},
a:{n:'Antiaeriană',s:'rachete antiaeriene',d:'Oprește rachetele și dronele care vin spre orașe.',c:.001,w:.28,t:3},
d:{n:'Drone',s:'drone',d:'Ieftine, se consumă repede. Văd și lovesc pe front.',c:.0004,w:.55,t:1}};
export const KK=Object.keys(KD) as MuniK[];
type Stoc='r'|'a'|'d';const K3:Stoc[]=['r','a','d'];
export const FO:Record<string,string>={ech:'Din toate',am:'Obuze',r:'Rachete',a:'Antiaeriană',d:'Drone'};
export const TI:Record<string,{n:string;d:string}>={dep:{n:'Depozite și drumuri',d:'Le scade muniția.'},ene:{n:'Centrale și rafinării',d:'Le lovește economia. Civilii rămân fără curent, iar relațiile cu alte țări scad.'},cmd:{n:'Comandament și baze',d:'Armata lor luptă mai slab în luna următoare.'}};
export const LO=['Nu lovești','Rar','Des'];

const lead=(s:GameState,w:War):Side|null=>w.a[0]===s.me?'a':w.d[0]===s.me?'d':null;
const mineW=(s:GameState)=>s.wars.filter(w=>!w.tru&&G.inWar(s,w));
export const ensure=(s:GameState):MuniState=>{if(s.mu20)return s.mu20;const W=mineW(s).length>0,x=(D[s.me].df||1.5)-1.5,b=clamp(3.4+x*.35,2.4,5)*(s.me==='UKR'?.45:W?.75:1);return s.mu20={r:r3(b),a:r3(b),d:r3(b*.9),fo:'ech',lo:0,ti:'dep',tr:[],W:{},dm:0,de:{},cm:0,cd:{},h:[]}};
const log=(s:GameState,t:string)=>{const h=ensure(s).h;h.unshift({m:s.m,t});if(h.length>12)h.pop()};

// ---------- fabrici ----------
/** cât din fabrici merge spre un fel de muniție, față de împărțirea egală */
export const foc=(s:GameState,k:MuniK)=>{const f=s.mu20?.fo||'ech';return f==='ech'?1:f===k?1.6:.75};
// rachetele și dronele cer cipuri, obuzele cer metal
const lack=(s:GameState,k:MuniK)=>{const h=s.sx?.sh;return h?clamp(1-(k==='am'?(h.ore||0)*1.2:(h.chip||0)*(k==='d'?.6:1))-(h.cur||0)*.4,.3,1):1};
export const shell=(s:GameState)=>s.mu20?foc(s,'am')*lack(s,'am'):1;
export const prod=(s:GameState,k:MuniK)=>k==='am'?FR.prodV(s):r3(FR.prodV(s)/Math.max(.01,shell(s))*KD[k].w*foc(s,k)*lack(s,k));
// ce trimit prietenii cât timp lupți
const gift=(s:GameState)=>{let t=0;for(const w of mineW(s)){const z=lead(s,w);if(z&&!w.lim)t+=clamp(G.help(s,w,z)/G.power(s,s.me),0,.9)*.4}return Math.min(.45,t)};

// ---------- cât se consumă ----------
/** loviturile care vin spre orașele tale: 0 deloc, 1 grele */
export const threat=(s:GameState)=>{let t=0;for(const w of mineW(s)){const z=G.side(w,s.me)!,E=w[ot(z)][0],l=lead(s,w);if(!E)continue;const q=Math.pow(clamp(G.power(s,E)/G.power(s,s.me),.02,8),.4);t+=clamp(.5*q,.1,1.3)*(w.lim?.35:1)*(near(s.me,E)?1:.65)*(l?1:.3)*(eAm(s,w,ot(z))<1?.6:1)*(l&&ensure(s).lo&&ensure(s).ti==='ene'?1.2:1)}return Math.min(1.6,t)};
export const use=(s:GameState,k:MuniK):number=>{const x=s.mu20;if(!x)return 0;if(k==='a')return r3(.42*threat(s));if(k==='r')return x.lo&&canHit(s)?r3(x.lo*.32):0;if(k==='d')return r3(Math.min(1.2,sum(mineW(s).filter(w=>lead(s,w)),w=>w.lim?.15:.5)));return 0};
export const cover=(s:GameState)=>{const x=s.mu20,u=use(s,'a');return!x||u<=0?1:clamp((x.a+prod(s,'a'))/u,0,1)};
const canHit=(s:GameState)=>!s.op&&mineW(s).some(w=>lead(s,w));

// ---------- depozitele celorlalți ----------
const st0=(s:GameState,i:Id)=>i==='UKR'?2.8:clamp(3.6+Math.log10(Math.max(.05,s.C[i].gdp))*.5,2.5,6);
/** muniția unei părți, în luni de luptă grea */
export function eAm(s:GameState,w:War,z:Side):number{const i=w[z][0];if(i===s.me)return s.fr?.am??5;const e=s.mu20?.W[w.id];return e?e[z]:st0(s,i)}
const facE=(s:GameState,w:War,z:Side)=>{const i=w[z][0],C=s.C[i],fr=clamp(G.help(s,w,z)/Math.max(.05,G.power(s,i)),0,.9),sn=sum(IDS.filter(j=>s.san[j+'>'+i]&&!s.C[j].dead).slice(0,40),j=>s.C[j].gdp)/120000,bl=MR.clean(s).bl.filter(b=>b.to===i).reduce((a,b)=>Math.max(a,b.p),0);return(.42+.1*Math.log10(Math.max(1,C.gdp))+fr*.4)*(1-Math.min(.2,sn))*(1-bl*.45)};
const useE=(w:War,z:Side)=>.8*(w.lim?.3:1)*(w.id===1?1:clamp(1.05-(w['x'+z]||0)*.002,.8,1.05));
/** muniția se vede în forța de pe front; partea ta e socotită în front.ts */
export const forta=(s:GameState,w:War,z:Side)=>{if(w[z][0]===s.me)return 1;const x=s.mu20,e=eAm(s,w,z);return(e<1?.76+.24*e:e>=6?1.05:1)*(x&&x.cm>0&&w[ot(z)][0]===s.me?1-x.cm:1)};
/** drone multe: vezi și lovești mai bine; fără ele, lupți pe nevăzute */
export const mul=(s:GameState,w:War)=>{const x=s.mu20;return!x||w.lim?1:x.d>1?1.03:x.d>.05?1:.95};

// ---------- cumpărat și trimis ----------
const pend=(s:GameState,k:Stoc)=>sum(ensure(s).tr.filter(t=>t.k===k),t=>t.n);
export const cost=(s:GameState,k:MuniK,q:number)=>k==='am'?FR.amCost(s,q):r3(G.gd(s)*KD[k].c*q*(mineW(s).length?1.35:1)*(q>=4?.95:1)*1e3)/1e3;
export const buyWhy=(s:GameState,k:MuniK,q:number)=>{if(k==='am')return FR.amWhy(s,q);if(s.op)return'Asta decide guvernul.';if(!K3.includes(k as Stoc)||![1,2,4].includes(+q))return'Alege 1, 2 sau 4 luni.';if(ensure(s)[k as Stoc]+pend(s,k as Stoc)>=CAP)return'Depozitele sunt deja pline.';if(!FR.amSeller(s))return'Niciun partener cu relație peste 10 nu poate vinde acum.';const c=cost(s,k,q);return s.fund<c?`Costă ${M(c)}. Fondul are ${M(s.fund)}.`:''};
export const buy=(s:GameState,k:MuniK,q:number)=>{q=+q;const w=buyWhy(s,k,q);if(w)return w;if(k==='am')return FR.buyAm(s,q);const x=ensure(s),i=FR.amSeller(s)!,c=cost(s,k,q),n=r3(Math.min(q,CAP-x[k as Stoc]-pend(s,k as Stoc))),t=KD[k].t+MR.delay(s,i);G.pay(s,c,'apa',`${KD[k].n}: ${N(i)}`);x.tr.push({k:k as Stoc,n,t:s.m+t,by:i});const o=why('Achiziție de muniție');addRel(s,s.me,i,Math.min(4,q));why(o);return`Comandă plasată la ${N(i)}, ${M(c)}. Ajunge ${t<=1?'luna viitoare':`peste ${t} luni`}.`};
export const setFo=(s:GameState,k:string)=>{if(s.op)return'Asta decide guvernul.';if(!FO[k])return'';ensure(s).fo=k;return k==='ech'?'Fabricile lucrează din toate.':`Fabricile fac întâi ${KD[k as MuniK].s}.`};
export const setLo=(s:GameState,l:number)=>{if(s.op)return'Asta decide guvernul.';if(+l&&!canHit(s))return'Nu porți acum un război condus de tine.';ensure(s).lo=clamp(Math.round(+l),0,2);return LO[ensure(s).lo]+'.'};
export const setTi=(s:GameState,k:string)=>{if(s.op)return'Asta decide guvernul.';if(TI[k])ensure(s).ti=k;return TI[k]?.d||''};
/** cui poți trimite: țările care conduc o parte într-un război unde nu lupți tu */
export const need=(s:GameState)=>s.wars.filter(w=>!w.tru&&!G.inWar(s,w)&&w.a.length&&w.d.length).flatMap(w=>(['a','d'] as Side[]).map(z=>({w:w.id,z,i:w[z][0],e:w[ot(z)][0],am:eAm(s,w,z)})));
const giveN=(s:GameState,i:Id,k:MuniK)=>({am:1,r:1.3,a:1.1,d:.8})[k]*clamp(Math.pow(G.power(s,s.me)/G.power(s,i),.8),.03,2.5);
export const giveEst=(s:GameState,i:Id,k:MuniK)=>r3(giveN(s,i,k));
export const giveC=(s:GameState,k:MuniK)=>cost(s,k,1)*.5;
export const giveWhy=(s:GameState,id:number,z:Side,k:MuniK)=>{const w=s.wars.find(w=>w.id==id);if(s.op)return'Asta decide guvernul.';if(!w||w.tru)return'Luptele s-au oprit.';const i=w[z][0],h=k==='am'?FR.ensure(s)!.am:ensure(s)[k as Stoc];if(rel(s,s.me,i)<0)return'Relația e prea rece pentru asta.';if((ensure(s).cd['g'+i]||0)>s.m)return`Următorul transport poate pleca din ${dateOf(ensure(s).cd['g'+i])}.`;if(h<2)return`Mai ai doar ${nf(h,1)} luni pentru tine.`;const c=giveC(s,k);return s.fund<c?`Transportul costă ${M(c)}. Fondul are ${M(s.fund)}.`:''};
export const give=(s:GameState,id:number,z:Side,k:MuniK)=>{const w0=giveWhy(s,id,z,k);if(w0)return w0;const w=s.wars.find(w=>w.id==id)!,i=w[z][0],e=w[ot(z)][0],x=ensure(s),n=giveN(s,i,k);if(k==='am')s.fr!.am=r3(s.fr!.am-1);else x[k as Stoc]=r3(x[k as Stoc]-1);G.pay(s,giveC(s,k),'apa',`Muniție trimisă: ${N(i)}`);const E=x.W[w.id]??={a:eAm(s,w,'a'),d:eAm(s,w,'d')};E[z]=r3(clamp(E[z]+n,0,CAP));x.cd['g'+i]=s.m+2;const o=why('Muniție trimisă');addRel(s,s.me,i,7);addRel(s,s.me,e,-8);why(o);G.mood(s,{nat:-.6,tin:-.4});G.news(s,`${N(s.me)} ${V(s.me,'trimite','trimit')} muniție: ${N(i)}`,`Le ajunge pentru încă ≈ ${nf(n,1)} luni.`,{me:1,war:1,c:i});log(s,`Ai trimis ${KD[k].s}: ${N(i)}`);return`Transportul a plecat. Le ajunge pentru încă ≈ ${nf(n,1)} luni.`};

// ---------- efecte ----------
const E0={g:0,inf:0,exp:0,rev:0,st:0};
export const eff=(s:GameState)=>{const x=s.mu20;return x?.dm?{g:-Math.min(2,x.dm*1.4),inf:x.dm*.5,exp:x.dm*.25,rev:0,st:0}:E0};
export const aiEff=(s:GameState,i:Id)=>{const v=s.mu20?.de[i];return v?{g:-Math.min(2.4,v*1.5),st:-Math.min(8,v*4)}:E0};

// ---------- luna ----------
export const step=(s:GameState)=>{const x=ensure(s),W=mineW(s),act=W.some(w=>lead(s,w)),g=gift(s);
 x.tr=x.tr.filter(t=>{if(t.t>s.m)return true;x[t.k]=r3(clamp(x[t.k]+t.n,0,CAP));log(s,`Au ajuns ${KD[t.k].s}, pentru ${nf(t.n,1)} luni`);return false});
 if(!act)x.lo=0;const cv=cover(s),th=W.length?threat(s):0,hit=x.lo&&canHit(s)?Math.min(1,x.r/Math.max(.01,use(s,'r')))*x.lo:0;
 for(const k of K3){const u=use(s,k),a=x[k];x[k]=r3(clamp(W.length?a+prod(s,k)+g*KD[k].w-u:a+(4-a)*.06+(s.fr&&s.fr.pl>1?prod(s,k)*.2:0),0,CAP));if(W.length&&a>=1&&x[k]<1&&u>0)G.news(s,`Se termină: ${KD[k].s}`,k==='a'?'Orașele rămân fără apărare dacă nu vine alta.':'Fabricile nu țin pasul cu frontul.',{me:1,war:1})}
 // ce trece de antiaeriană
 const bad=th*(1-cv);x.dm=r3(x.dm+(bad-x.dm)*.3);if(x.dm<.004)x.dm=0;if(bad>.05){const c=G.me(s);c.st=clamp(c.st-bad*.6);G.PO.hit(s,s.me,bad*.00002*(c.pop||1));G.mood(s,{all:-bad*.5});if((x.cd.nb||0)<=s.m){x.cd.nb=s.m+5;G.news(s,'Rachetele trec de apărare','Antiaeriana nu are cu ce trage. Sunt lovite orașe și centrale.',{me:1,war:1,big:1})}}
 // loviturile tale
 x.cm=0;const w=W.find(w=>lead(s,w)&&!w.lim)||W.find(w=>lead(s,w));
 if(hit>0&&w){const z=lead(s,w)!,e=w[ot(z)][0],q=hit*clamp(Math.pow(G.power(s,s.me)/G.power(s,e),.3),.4,1.6),E=x.W[w.id]??={a:eAm(s,w,'a'),d:eAm(s,w,'d')};
  if(x.ti==='dep')E[ot(z)]=r3(Math.max(0,E[ot(z)]-.14*q));else if(x.ti==='cmd')x.cm=r3(Math.min(.14,.05*q));else{x.de[e]=r3(Math.min(1.6,(x.de[e]||0)+.16*q));s.C[e].st=clamp(s.C[e].st-.25*q);const o=why('Lovituri în centralele lor');for(const i of IDS)if(i!==s.me&&i!==e&&!s.C[i].dead&&D[i].gov==='dem'&&rel(s,i,e)>-20)addRel(s,s.me,i,-.35*q);why(o);if(!x.cd.nh||x.cd.nh<=s.m){x.cd.nh=s.m+6;G.news(s,`Pene mari de curent: ${N(e)}`,'Rachetele tale au lovit centrale și rafinării.',{me:1,war:1,c:e})}}}
 for(const i in x.de){x.de[i]=r3(x.de[i]*.88);if(x.de[i]<.02)delete x.de[i]}
 // depozitele celorlalți
 const L:MuniState['W']={};for(const w of s.wars){if(!w.a.length||!w.d.length)continue;const E=x.W[w.id]||{a:eAm(s,w,'a'),d:eAm(s,w,'d')};L[w.id]=E;for(const z of['a','d'] as Side[]){if(w[z][0]===s.me)continue;const b=E[z];let v=b+facE(s,w,z)-useE(w,z);if(w.tru)v=b+facE(s,w,z)*.5;if(v<1)v+=(1-v)*.25;if(v>5)v-=(v-5)*.12;E[z]=r3(clamp(v,0,CAP));const l=lead(s,w);if(l&&!w.tru&&b>=1.2&&E[z]<1.2&&(x.cd['e'+w.id]||0)<=s.m){x.cd['e'+w.id]=s.m+8;G.news(s,`${N(w[z][0])}: tragerile se răresc`,'Analiștii cred că depozitele lor sunt aproape goale.',{me:1,war:1,c:w[z][0]})}}}x.W=L;
 if(!s.op&&!s.q.length&&act&&(x.cd.ev||0)<=s.m&&x.a<1&&use(s,'a')>prod(s,'a')&&rnd(s)<.5){s.q.push({k:'muaer'});x.cd.ev=s.m+9}};

// ---------- decizii ----------
export const EVS:Record<string,Ev>={muaer:s=>{const x=ensure(s),i=FR.amSeller(s),c=cost(s,'a',2)*1.15;if(s.op||!mineW(s).length)return null;return{t:'Antiaeriana rămâne fără rachete',b:`Stocul ajunge pentru ${nf(x.a,1)} luni de atacuri grele. Trebuie ales ce rămâne apărat.`,r:'apa',a:{pop:2,teh:0,dur:1},o:[
 ...(i?[['Ceri o livrare urgentă',`${M(c)}, de la ${N(i)}. Ajunge ${MR.delay(s,i)?'cu întârziere, pe drumuri ocolite':'luna viitoare'}`,()=>{G.pay(s,c,'apa','Antiaeriană de urgență');x.tr.push({k:'a',n:2,t:s.m+1+MR.delay(s,i),by:i});const o=why('Livrare urgentă de muniție');addRel(s,s.me,i,2);why(o);return'Livrarea a plecat.'}] as [string,string,()=>any]]:[]),
 ['Aperi întâi orașele','Bazele și depozitele rămân descoperite',()=>{x.a=r3(x.a+.7);if(s.fr)s.fr.am=r3(Math.max(0,s.fr.am-.6));G.mood(s,{all:1});return'Bateriile se mută lângă orașe. O parte din obuze se pierde în depozite.'}],
 ['Aperi întâi centralele și bazele','Orașele se tem mai mult',()=>{x.a=r3(x.a+.7);x.dm=r3(x.dm*.5);G.mood(s,{all:-2.5});G.me(s).st=clamp(G.me(s).st-2);return'Curentul rămâne pornit. Oamenii coboară în adăposturi.'}],
 ['Treci fabricile pe antiaeriană','Celelalte feluri se fac mai încet',()=>setFo(s,'a')]]}}};

// ---------- ce vede ecranul ----------
export const view=(s:GameState)=>{const x=ensure(s),W=mineW(s).filter(w=>lead(s,w));return{fo:x.fo,lo:x.lo,ti:x.ti,war:W.length>0,h:x.h,th:threat(s),cv:cover(s),dm:x.dm,cm:x.cm,gift:gift(s),L:KK.map(k=>{const q=k==='am'?s.fr?.am??5:x[k as Stoc],u=k==='am'?W.length?FR.amUse(s):0:use(s,k),p=prod(s,k),d=u-p-(k==='am'?0:W.length?gift(s)*KD[k].w:0);return{k,n:KD[k].n,d:KD[k].d,q,u,p,left:W.length&&d>.001?q/d:null,tr:k==='am'?sum(s.fr?.tr||[],t=>t.n):pend(s,k as Stoc),lk:lack(s,k)}}),E:W.map(w=>{const z=ot(lead(s,w)!);return{i:w[z][0],am:eAm(s,w,z)}})}};
