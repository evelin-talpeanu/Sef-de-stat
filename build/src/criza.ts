// Crize între state, în trepte: cerere, linie roșie, presiune economică, mobilizare, apoi retragere sau război
import type {GameState,Id,Month,Crisis,CrSide,Support} from './types';
// s.cr=[{id,a cine cere,b cui,k ce cere,T,x,lv treapta 0..3,m0,tn cine e la rând,dl termenul tău,hd ezitări la rând,of cine a propus un compromis,un ONU ține pe loc până în,xs sprijin cerut de tine,ps partea ta în criza altora,st 'on',h cronologie}]
// s.crh crizele încheiate, s.cg cât ești crezut (−1..1), s.crn următorul număr
import {IDS,D,clamp,sum,rnd,pick,nz,nf,M,pc,N,V,key,rel,addRel,why,near,dateOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as SN from './san';
import * as MR from './mare';
export const LV=['Cerere','Linie roșie','Presiune economică','Mobilizare'];
export const ensure=(s:GameState)=>{if(!s.cr){s.cr=[];s.crh=[];s.crn=1;s.cg=0;for(const z of s.ai?.cz||[])if(!s.C[z.a].dead&&!s.C[z.b].dead)start(s,z.a,z.b,'trup',{q:1});if(s.ai)s.ai.cz=[]}return s.cr};
export const list=(s:GameState)=>(s.cr||[]).filter((c:Crisis)=>c.st==='on');
export const get=(s:GameState,id:number|string)=>list(s).find((c:Crisis)=>c.id==id);
export const between=(s:GameState,a:Id,b:Id)=>list(s).find((c:Crisis)=>c.a===a&&c.b===b||c.a===b&&c.b===a);
export const withMe=(s:GameState,b:Id)=>between(s,s.me,b);
export const sideOf=(c:Crisis,i:Id):CrSide|null=>c.a===i?'a':c.b===i?'b':null;
const ot=(z:CrSide|null):CrSide=>z==='a'?'b':'a';
const inU=(s:GameState,i:Id)=>s.bl.UE.includes(i);
const mkt=(s:GameState,a:Id,b:Id)=>['UE','MERC','ASEAN','GCC'].some(k=>s.bl[k].includes(a)&&s.bl[k].includes(b));
// ---------- ce se poate cere ----------
interface Demand{ok:(s:GameState,a:Id,b:Id)=>unknown;n:(c:{T?:Id|null;x?:number})=>string;d:string;e?:string;y:(s:GameState,a:Id,b:Id,c:Crisis)=>void;T?:(s:GameState,a:Id,b:Id)=>Id|null;x?:(s:GameState,a:Id,b:Id)=>number}
export const DM:Record<string,Demand>={
 trup:{ok:(s:GameState,a:Id,b:Id)=>near(a,b),n:()=>'Retragerea trupelor de la graniță',d:'Armata lor pierde din pregătire',e:'Armata ta pierde din pregătire',y:(s:GameState,a:Id,b:Id)=>{s.C[b].rd=clamp(s.C[b].rd-7,15)}},
 mar:{ok:(s:GameState,a:Id,b:Id)=>MR.held(s,b).length&&!MR.held(s,a).length,n:()=>'Redeschiderea drumului pe mare',d:'Navele trec din nou',e:'Navele trec din nou',y:(s:GameState,a:Id,b:Id)=>MR.yieldAll(s,b)},
 san:{ok:(s:GameState,a:Id,b:Id)=>s.san[b+'>'+a]&&!(inU(s,b)&&s.eu?.sn?.[a]),n:()=>'Ridicarea sancțiunilor',d:'Comerțul repornește',e:'Sancțiunile tale se ridică',y:(s:GameState,a:Id,b:Id)=>SN.lift(s,b,a)},
 ali:{ok:(s:GameState,a:Id,b:Id)=>DM.ali.T!(s,a,b),T:(s:GameState,a:Id,b:Id)=>{let t:Id|null=null,q=-24;for(const k in s.tr)if(s.tr[k].all&&k.includes(b)){const i=k.startsWith(b)?k.slice(3):k.slice(0,3);if(i!==a&&!s.C[i].dead&&rel(s,a,i)<q){q=rel(s,a,i);t=i}}return t},n:c=>`Ieșirea din alianța militară cu ${N(c.T!)}`,d:'Tratatul se rupe',e:'Alianța voastră se rupe',y:(s:GameState,a:Id,b:Id,c:Crisis)=>{delete s.tr[key(b,c.T!)]?.all;addRel(s,b,c.T!,-12)}},
 com:{ok:(s:GameState,a:Id,b:Id)=>!inU(s,a)&&!inU(s,b)&&!mkt(s,a,b)&&!s.tr[key(a,b)]?.com,n:()=>'Trecere liberă pentru mărfuri',d:'Se semnează un acord comercial',y:(s:GameState,a:Id,b:Id)=>{(s.tr[key(a,b)]??={}).com=s.m+1}},
 bani:{ok:()=>1,x:(s:GameState,a:Id,b:Id)=>Math.min(s.C[a].gdp*.003,s.C[b].gdp*.003),n:c=>`Despăgubiri de ${M(c.x!)}`,d:'Banii intră în fond',e:'Banii pleacă din fond',y:(s:GameState,a:Id,b:Id,c:Crisis)=>{if(b===s.me)G.pay(s,c.x!,'adm','Despăgubiri: '+N(a));else if(s.ai.W[b])s.ai.W[b].d+=c.x!/s.C[b].gdp*100;if(a===s.me)G.earn(s,c.x!,'adm','Despăgubiri: '+N(b))}}};
export const dem=(c:Crisis)=>DM[c.k].n(c);
export const demL=(s:GameState,a:Id,b:Id)=>Object.keys(DM).filter(k=>DM[k].ok(s,a,b)).map(k=>({k,n:DM[k].n({T:DM[k].T?.(s,a,b),x:DM[k].x?.(s,a,b)}),d:DM[k].d}));
// ---------- cine pe cine susține ----------
export const sup=(s:GameState,c:Crisis)=>{const o:Support={a:[],b:[]},Aa=G.allies(s,c.a),Ab=G.allies(s,c.b);for(const i of IDS){if(i===c.a||i===c.b||s.C[i].dead)continue;if(i===s.me){if(c.ps)o[c.ps].push([i,G.power(s,i),.5]);continue}const x=Aa.has(i),y=Ab.has(i),p=G.power(s,i);if(x&&y)continue;const ra=rel(s,i,c.a),rb=rel(s,i,c.b);if(x&&rb<ra)o.a.push([i,p,.5]);else if(y&&ra<rb)o.b.push([i,p,.5]);else if(p>.6&&ra-rb>45&&ra>35)o.a.push([i,p,.12]);else if(p>.6&&rb-ra>45&&rb>35)o.b.push([i,p,.12]);else if(c.xs?.includes(i))o[sideOf(c,s.me)!]?.push([i,p,.3])}for(const z of['a','b']as CrSide[])o[z].sort((x,y)=>y[1]*y[2]-x[1]*x[2]).splice(6);return o};
const str=(s:GameState,c:Crisis,z:CrSide,S:Support)=>G.power(s,c[z])*(near(c.a,c.b)?1:clamp(.3+G.power(s,c[z])*.05,.3,1))+sum(S[z],x=>x[1]*x[2]);
// de câte ori e mai puternică partea z, cu tot cu susținători
export const ratio=(s:GameState,c:Crisis,z:CrSide,S:Support=sup(s,c))=>str(s,c,z,S)/str(s,c,ot(z),S);
// cât de hotărâtă e o țară: peste zero urcă, sub zero caută o ieșire
const will=(s:GameState,c:Crisis,z:CrSide,S:Support)=>{const i=c[z],j=c[ot(z)],C=s.C[i],w=s.ai.W[i],r=ratio(s,c,z,S);return .32*clamp(Math.log2(r),-2.5,2.5)+(-rel(s,i,j)-25)*.005+({aut:.1,hyb:.04,mon:0,dem:-.08}as Record<string,number>)[D[i].gov]-(C.st<38?.2:0)-(w&&w.b<-6?.1:0)-(G.nuke(s,j)&&!G.nuke(s,i)?.35:G.nuke(s,j)?.45:0)*(c.lv>0?1:.4)-c.lv*.15+(z==='a'?.12:0)-Math.min(.3,(s.m-c.m0)*.02)-(j===s.me?(s.cg||0)*.18:0)};
export const mood=(s:GameState,c:Crisis,z:CrSide)=>{const x=will(s,c,z,sup(s,c));return x>.2?'Par hotărâți să meargă mai departe':x>-.25?'Șovăie':x>-.6?'Caută o ieșire onorabilă':'Par gata să cedeze'};
export const facts=(s:GameState,c:Crisis,z:CrSide)=>{const S=sup(s,c),i=c[z],j=c[ot(z)],r=ratio(s,c,z,S),L:string[]=[];L.push(r>1.2?`Forța lor, cu tot cu susținători, e de ${nf(r,1)} ori mai mare`:r<.83?`Forța cealaltă, cu tot cu susținători, e de ${nf(1/r,1)} ori mai mare`:'Forțele sunt apropiate');L.push(`Relația dintre voi: ${nf(rel(s,i,j))}`);if(s.C[i].st<45)L.push(`Stabilitatea lor e de ${nf(s.C[i].st)} din 100`);if(s.ai.W[i]?.b<-5)L.push(`Deficitul lor e de ${pc(-s.ai.W[i].b)} din PIB`);if(G.nuke(s,j))L.push('Știu că ai arme nucleare');if(j===s.me&&Math.abs(s.cg||0)>.15)L.push(s.cg>0?'Au văzut că nu cedezi ușor':'Au văzut că ai mai cedat');return L};
// ---------- cronologie și știri ----------
const add=(c:Crisis,m:Month,i:Id|null,t:string)=>{c.h.push({m,i,t});if(c.h.length>14)c.h.splice(1,1)};
const mine=(s:GameState,c:Crisis)=>sideOf(c,s.me)!;
const say=(s:GameState,c:Crisis,t:string,b:string,o:{x?:number;big?:boolean|number;l?:string}={})=>{if(mine(s,c))G.news(s,t,b,{me:1,big:1,war:1,c:c.a===s.me?c.b:c.a,...o});else A.out(s,c.a,t,b,o.x??1.2,{war:1,big:o.big,l:o.l||t});if(!mine(s,c))A.log(s,c.b,o.l||t,b)};
export function start(s:GameState,a:Id,b:Id,k:string,o:{q?:number;y?:string}={}):Crisis|null{if(between(s,a,b)||G.atWar(s,a,b))return null;s.cr??=[];s.crh??=[];s.crn??=1;s.cg??=0;const c={id:s.crn++,a,b,k,lv:0,m0:s.m,tn:'b',hd:0,h:[],st:'on'}as unknown as Crisis;if(DM[k].T)c.T=DM[k].T!(s,a,b);if(DM[k].x)c.x=DM[k].x!(s,a,b);c.dl=s.m+2;s.cr.push(c);add(c,s.m,a,`${N(a)} ${V(a,'cere','cer')}: ${lc(dem(c))}`);if(!o.q){const w=why('Criza dintre voi');addRel(s,a,b,-6);why(w);say(s,c,b===s.me?`${N(a)} ${V(a,'îți cere','îți cer')}: ${lc(dem(c))}`:a===s.me?`Criză deschisă de tine: ${N(b)}`:`Criză între ${N(a)} și ${N(b)}`,b===s.me?`Așteaptă un răspuns până în ${dateOf(c.dl)}.`:o.y||`${N(a)} ${V(a,'cere','cer')}: ${lc(dem(c))}. Relația dintre ele e la ${nf(rel(s,a,b))}.`)}return c}
const lc=(t:string)=>t[0].toLowerCase()+t.slice(1);
// ---------- urcarea unei trepte ----------
const up=(s:GameState,c:Crisis,z:CrSide)=>{const i=c[z],j=c[ot(z)],w=why('Criza dintre voi');c.hd=0;delete c.of;
 if(c.lv>=3){why(w);const y=`Criza a durat ${mo(s.m-c.m0)}. Cererea era: ${lc(dem(c))}.`;add(c,s.m,i,`${N(i)} ${V(i,'începe','încep')} războiul`);close(s,c,'raz');const q=G.declare(s,i,j,{y});if(i!==s.me&&j!==s.me&&rnd(s)<.65)q.lim=1;return'raz'}
 c.lv++;const I=N(i);
 if(c.lv===1){addRel(s,i,j,-4);add(c,s.m,i,`${I} ${V(i,'trage','trag')} o linie roșie`);say(s,c,`Linie roșie: ${I} și ${N(j)}`,z==='a'?`Cererea rămâne: ${lc(dem(c))}. Următorul pas sunt măsurile economice.`:`Cererea a fost respinsă public: ${lc(dem(c))}.`,{x:.6})}
 else if(c.lv===2){addRel(s,i,j,-9);let t='expulzează diplomați și blochează contracte';if(!inU(s,i)){if(i===s.me){const k=i+'>'+j,L=[...new Set([...(SN.of(s,i,j)?.k||[]),'ban','tra','met','viz'])];s.san[k]=Math.max(s.san[k]||0,SN.wt(s,i,j,L));SN.ensure(s)[k]={k:L,m:s.m,r:'crz',c:'crz'}}else SN.mkAI(s,i,j,{r:'crz',c:'crz',add:1,k:['ban','tra','viz','arm']});c.sz=[...(c.sz||[]),i+'>'+j];t='impune sancțiuni'}else{t=D[i].pl?'expulzează diplomați și blochează contracte':t;s.C[j].gr-=.25}add(c,s.m,i,`${I} ${t==='impune sancțiuni'?V(i,'impune','impun')+' sancțiuni':t}`);say(s,c,`Presiune economică: ${I} și ${N(j)}`,`${I} ${t==='impune sancțiuni'?V(i,'impune','impun')+' sancțiuni':t}. Cererea: ${lc(dem(c))}.`)}
 else{addRel(s,i,j,-9);s.C[i].rd=clamp(s.C[i].rd+8);if(i===s.me)G.pay(s,G.unit(s)*3,'apa','Mobilizare: '+N(j));else if(s.ai.W[i])s.ai.W[i].p-=.1;if(s.C[i].gdp>800||G.power(s,i)>6)s.wg-=.12;if(D[i].r==='mena'||D[j].r==='mena')s.oil=clamp(s.oil+3,32,190);add(c,s.m,i,`${I} ${V(i,'mobilizează','mobilizează')} trupe`);say(s,c,`Mobilizare: ${I} și ${N(j)}`,'De aici se poate merge spre retragere sau spre război.',{big:s.C[i].gdp>300||near(i,s.me)})}
 why(w);return'up'};
const mo=(n:number)=>{n=Math.max(1,n);return n===1?'o lună':n+(n%100>19||n>99&&n%100===0?' de':'')+' luni'};
const close=(s:GameState,c:Crisis,e:string)=>{c.st=e;s.cr=s.cr.filter(x=>x!==c);if(e!=='raz')for(const k of c.sz||[])if(SN.ensure(s)[k]?.c==='crz'){delete s.san[k];delete s.sk![k]}s.crh.unshift({a:c.a,b:c.b,k:c.k,T:c.T,x:c.x,lv:c.lv,m0:c.m0,m:s.m,e,h:c.h.slice(-8),me:mine(s,c)?1:0});if(s.crh.length>12){const i=s.crh.findLastIndex(x=>!x.me);s.crh.splice(i<0?12:i,1)}for(const i of[c.a,c.b])if(s.ai.W[i])s.ai.W[i].c.gr=s.m+30;s.cd['cr'+key(c.a,c.b)]=s.m+18};
// ---------- cum se termină ----------
export const yieldBy=(s:GameState,c:Crisis,z:CrSide)=>{const L=c[z],W=c[ot(z)],k=1+c.lv*.3,w=why(L===s.me?'Ai cedat în criză':W===s.me?'Au cedat în criză':'');add(c,s.m,L,z==='b'?`${N(L)} ${V(L,'acceptă','acceptă')} cererea`:`${N(L)} ${V(L,'renunță','renunță')} la cerere`);if(z==='b')DM[c.k].y(s,c.a,c.b,c);if(L!==s.me)s.C[L].st=clamp(s.C[L].st-3*k);if(W!==s.me)s.C[W].st=clamp(s.C[W].st+2);addRel(s,L,W,-3);why(w);
 if(L===s.me){G.mood(s,{nat:-6*k,all:-1.5*k,cla:1});s.pc=clamp(s.pc-3*k);s.cg=clamp(s.cg-.22*k,-1,1)}if(W===s.me){G.mood(s,{nat:5*k,all:1.5*k});s.pc=clamp(s.pc+5*k);s.cg=clamp(s.cg+.16*k,-1,1);s.cnt.crz=(s.cnt.crz||0)+1}
 say(s,c,z==='b'?`${N(L)} ${V(L,'cedează','cedează')}: ${lc(dem(c))}`:`${N(L)} ${V(L,'renunță','renunță')} la cerere, criza cu ${N(W)} s-a încheiat`,`După ${mo(s.m-c.m0)}. ${ratio(s,c,ot(z))>1.3?'Forța celeilalte părți era mai mare.':s.C[L].st<42?'Acasă aveau deja destule probleme.':'Prețul devenise mai mare decât miza.'}`,{l:'Criză încheiată: '+N(z==='b'?c.a:c.b)});close(s,c,z)};
const middle=(s:GameState,c:Crisis)=>{const w=why('Compromis în criză');addRel(s,c.a,c.b,9);why(w);add(c,s.m,null,'Compromis semnat');if(mine(s,c)){G.mood(s,{cla:2,nat:-2});s.pc=clamp(s.pc+3);s.cnt.crz=(s.cnt.crz||0)+1}say(s,c,`Compromis: ${N(c.a)} și ${N(c.b)}`,`Cererea era: ${lc(dem(c))}. Fiecare a primit o parte.`,{l:'Compromis în criză'});close(s,c,'mid')};
const fade=(s:GameState,c:Crisis)=>{add(c,s.m,null,'Criza se stinge fără învingător');if(mine(s,c)){const w=why('Criza s-a stins');addRel(s,c.a,c.b,2);why(w)}say(s,c,`Criza se stinge: ${N(c.a)} și ${N(c.b)}`,'Nimeni nu a mai făcut un pas. Cererea a rămas pe hârtie.',{x:.2});close(s,c,'sting')};
const accMid=(s:GameState,c:Crisis,z:CrSide)=>clamp(.52-will(s,c,z,sup(s,c))*.9,.08,.92);
// ---------- mutarea unei țări ----------
const canWar=(s:GameState,c:Crisis,z:CrSide)=>{const i=c[z],j=c[ot(z)];return!(G.nuke(s,i)&&G.nuke(s,j))&&!G.nuke(s,j)&&!G.atWar(s,i)&&!(G.atWar(s,j)&&j!==s.me)&&s.wars.length<7&&!G.allies(s,i).has(j)&&!s.tr[key(i,j)]?.nag&&(near(i,j)||G.power(s,i)>5)};
const turn=(s:GameState,c:Crisis)=>{const z=c.tn,i=c[z],o=ot(z),j=c[o],S=sup(s,c),x=will(s,c,z,S)+nz(s)*.42;const pass=()=>{c.tn=o;c.dl=s.m+2};
 if(c.of&&c.of!==z){delete c.of;if(rnd(s)<accMid(s,c,z))return middle(s,c);add(c,s.m,i,`${N(i)} ${V(i,'refuză','refuză')} compromisul`)}
 if(x>.18&&!(c.un!>s.m)){if(c.lv<3){up(s,c,z);return pass()}
  if(z==='a'&&x>.3&&canWar(s,c,z)&&rnd(s)<(j===s.me?clamp((ratio(s,c,z,S)-.75)*.3,0,.45)*(1+(s.hard-1)*.3):.24)){up(s,c,z);return}}
 if(x<-.62){yieldBy(s,c,z);return}
 if(x<-.18){if(j===s.me){if(!c.of){c.of=z;add(c,s.m,i,`${N(i)} ${V(i,'propune','propun')} un compromis`);G.news(s,`${N(i)} ${V(i,'propune','propun')} un compromis`,`Răspunsul tău, până în ${dateOf(s.m+2)}.`,{me:1,big:1,c:i})}return pass()}if(rnd(s)<accMid(s,c,o))return middle(s,c)}
 c.hd++;add(c,s.m,i,`${N(i)} ${V(i,'ține','țin')} poziția`);if(c.hd>=3)return fade(s,c);pass()};
// ---------- tu ----------
export const canOpen=(s:GameState,b:Id)=>{if(s.op)return'Asta decide guvernul.';if(s.C[b].dead)return'Țara nu mai există ca stat.';if(G.atWar(s,s.me,b))return'Sunteți în război.';if(between(s,s.me,b))return'Aveți deja o criză deschisă.';if(G.allies(s,s.me).has(b))return'E aliatul tău.';if(rel(s,s.me,b)>35)return`Relația e prea bună: ${nf(rel(s,s.me,b))}.`;if((s.cd['cr'+key(s.me,b)]||0)>s.m)return'O poți relua din '+dateOf(s.cd['cr'+key(s.me,b)])+'.';if(list(s).filter((c:Crisis)=>mine(s,c)).length>=2)return'Ai deja două crize deschise.';if(s.pc<5)return'Ai nevoie de 5 capital politic.';if(G.free(s)<1)return'Agenda e plină luna asta.';return''};
export const openBy=(s:GameState,b:Id,k:string)=>{const w=canOpen(s,b);if(w)return w;if(!DM[k]?.ok(s,s.me,b))return'Cererea nu mai are temei.';s.ag++;s.pc-=5;start(s,s.me,b,k);return'Cererea a plecat. Răspunsul vine în câteva săptămâni.'};
export const upW=(s:GameState,c:Crisis)=>{const z=mine(s,c),l=c.lv;if(c.un!>s.m)return`Consiliul de Securitate a cerut calm până în ${dateOf(c.un!)}.`;if(l<2&&s.pc<2+l)return`Ai nevoie de ${2+l} capital politic.`;if(l===3&&G.allies(s,s.me).has(c[ot(z)]))return'E aliatul tău.';return''};
export const upT=(s:GameState,c:Crisis)=>{const j=c[ot(mine(s,c))];return[['Tragi o linie roșie','2 capital politic. Dacă apoi cedezi, te costă mai mult'],['Treci la presiune economică',inU(s,s.me)?'3 capital politic. Expulzezi diplomați și blochezi contracte; sancțiunile se decid la Bruxelles':'3 capital politic. Intră în vigoare sancțiuni pe bănci, porturi, metale și vize'],['Mobilizezi armata',`${M(G.unit(s)*3)} din fond, armata devine mai pregătită`],['Începi războiul',`${N(j)}: forța lor, cu tot cu susținători, e de ${nf(ratio(s,c,ot(mine(s,c))),1)} ori a ta. Nu se poate lua înapoi`]][c.lv]};
export const myTurn=(s:GameState,c:Crisis)=>!s.op&&c[c.tn]===s.me;
export const act=(s:GameState,id:number|string,k:string)=>{const c=get(s,id);if(!c||!mine(s,c))return'Criza s-a încheiat.';const z=mine(s,c),j=c[ot(z)];
 if(k==='sus'){if(c.xm===s.m)return'Ai cerut deja sprijin luna aceasta.';if(G.free(s)<1)return'Agenda e plină luna asta.';const S=sup(s,c),has=new Set([...S.a,...S.b].map(x=>x[0])),L=IDS.filter(i=>i!==s.me&&i!==j&&!s.C[i].dead&&!has.has(i)&&rel(s,i,s.me)>32&&rel(s,i,j)<rel(s,i,s.me)).sort((x,y)=>G.power(s,y)-G.power(s,x)).slice(0,5);if(!L.length)return'Nu mai e nimeni de convins acum.';s.ag++;c.xm=s.m;c.xs??=[];const ok=L.filter(i=>rnd(s)<clamp((rel(s,i,s.me)-rel(s,i,j)*.6)*.011+(G.min(s,'ext').sk-50)*.004,.05,.9));c.xs!.push(...ok);const w=why('Te-au susținut în criză');ok.forEach(i=>{addRel(s,i,j,-5)});why(w);if(!ok.length)return'Toți au promis că urmăresc situația cu atenție.';add(c,s.m,s.me,`De partea ta: ${ok.map(N).join(', ')}`);return'De partea ta: '+ok.map(N).join(', ')+'.'}
 if(!myTurn(s,c))return'Acum e rândul lor.';
 if(k==='da'){if(!c.of)return'Nu mai e nicio ofertă.';middle(s,c);return'Compromisul e semnat.'}
 if(k==='ced'){yieldBy(s,c,z);return z==='b'?'Ai acceptat cererea.':'Ai renunțat la cerere.'}
 const pass=()=>{c.tn=ot(z);c.dl=s.m+2;delete c.of};
 if(k==='up'){const w=upW(s,c);if(w)return w;if(c.lv<2)s.pc-=2+c.lv;const l=c.lv,r=up(s,c,z);if(r==='raz')return'Războiul a început.';if(l===0)G.mood(s,{nat:2});if(l===1)G.mood(s,{nat:2,ant:-2});if(l===2)G.mood(s,{nat:4,tin:-3,pen:-2});pass();return['Linia roșie e trasă.','Măsurile economice au intrat în vigoare.','Trupele sunt în mișcare.'][l]}
 if(k==='mid'){if(G.free(s)<1)return'Agenda e plină luna asta.';s.ag++;const p=accMid(s,c,ot(z));if(rnd(s)<p){middle(s,c);return'Au acceptat compromisul.'}add(c,s.m,s.me,'Ai propus un compromis, refuzat');c.hd=0;pass();return'Au refuzat compromisul.'}
 c.hd++;add(c,s.m,s.me,'Ții poziția');if(c.hd>=3){fade(s,c);return'Criza s-a stins fără învingător.'}pass();return'Ai rămas pe poziție.'};
export const pMid=(s:GameState,c:Crisis)=>accMid(s,c,ot(mine(s,c)));
// de partea cui ești în criza altora
export const take=(s:GameState,id:number|string,z:CrSide)=>{const c=get(s,id);if(!c||mine(s,c))return'Criza s-a încheiat.';if(s.op)return'Asta decide guvernul.';if(c.ps)return'Ai luat deja poziție.';if(G.free(s)<1)return'Agenda e plină luna asta.';s.ag++;c.ps=z;const w=why('Le-ai ținut partea în criză'),o=c[ot(z)];addRel(s,s.me,c[z],9);why('Ai ținut partea celorlalți în criză');addRel(s,s.me,o,-11);why(w);add(c,s.m,s.me,`${N(s.me)} ${V(s.me,'susține','susțin')} public: ${N(c[z])}`);G.news(s,`${N(s.me)} ${V(s.me,'ia','iau')} poziție într-o criză: ${N(c[z])}`,`Cealaltă parte e ${N(o)}.`,{me:1,c:c[z]});return'Declarația a fost citită în ambele capitale.'};
// ---------- luna ----------
export const step=(s:GameState)=>{ensure(s);s.cg*=.985;
 for(const c of s.cr.slice()){if(s.C[c.a].dead||s.C[c.b].dead||G.atWar(s,c.a,c.b)){close(s,c,'alt');continue}if(DM[c.k].T&&!s.tr[key(c.b,c.T!)]?.all||c.k==='san'&&!s.san[c.b+'>'+c.a]||c.k==='mar'&&!MR.held(s,c.b).length){fade(s,c);continue}if(s.m<=c.m0)continue;
  if(c[c.tn]===s.me){if(s.op){if(s.m>=c.dl){if(rnd(s)<.4)middle(s,c);else{c.hd++;c.tn=ot(c.tn);if(c.hd>=3)fade(s,c)}}continue}if(s.m<c.dl)continue;c.hd++;s.cg=clamp(s.cg-.07,-1,1);add(c,s.m,s.me,'Nu ai răspuns');delete c.of;if(c.hd>=3){fade(s,c);continue}c.tn=ot(c.tn)}else turn(s,c)}
 const z=list(s),free=(i:Id)=>!z.some((c:Crisis)=>c.a===i||c.b===i);
 if(z.filter((c:Crisis)=>!mine(s,c)).length<3&&rnd(s)<.12){const L:[Id,Id,number][]=[];for(const i of IDS){if(i===s.me||s.C[i].dead||!free(i))continue;const w=s.ai.W[i];if((w.c.gr||0)>s.m)continue;for(const v of w.v){if(v===s.me||s.C[v].dead||!near(i,v)||!free(v)||G.atWar(s,i,v)||s.tr[key(i,v)]?.nag||G.allies(s,i).has(v))continue;const r=rel(s,i,v);if(r<-45&&G.power(s,i)>G.power(s,v)*.7)L.push([i,v,-r])}}if(L.length){let q=rnd(s)*sum(L,x=>x[2]),e=L[0];for(const x of L)if((q-=x[2])<0){e=x;break}const[a,b]=e,K=Object.keys(DM).filter(k=>DM[k].ok(s,a,b)),k=rnd(s)<.45?'trup':pick(s,K);start(s,a,b,k)}}
 // cereri la adresa ta
 if(!s.op&&!G.atWar(s,s.me)&&!z.some((c:Crisis)=>mine(s,c))&&(s.cd.ult||0)<=s.m&&s.m>3)for(const i of IDS){if(i===s.me||s.C[i].dead||G.atWar(s,i)||G.allies(s,s.me).has(i))continue;const r=rel(s,s.me,i);if(r>-38)continue;const n=near(i,s.me),p=G.power(s,i);if(!n&&p<8||s.tr[key(i,s.me)]?.nag)continue;const q=p/G.power(s,s.me);if(q<.6||rnd(s)>.011*(1+(s.hard-1)*.4)*clamp(-r/55,.6,1.6)*(q>1.5?1.2:.8))continue;const K=Object.keys(DM).filter(k=>DM[k].ok(s,i,s.me));start(s,i,s.me,s.san[s.me+'>'+i]&&K.includes('san')?'san':pick(s,K));s.cd.ult=s.m+16;break}};
export const need=(s:GameState)=>s.op?[]:list(s).filter((c:Crisis)=>c[c.tn]===s.me);
