import {D,IDS,K3,BL,NUKE,clamp,sum,hash,rnd,pick,nz,LUNI,dateOf,nf,M,pc,sg,N,V,key,rel,rel0,addRel,why,dist,near,person,devOf} from './base';
import * as T from './tax';
import {LAWS} from './laws';
import type {GameState,Gov,Id,War,Side,Country,Mine,World,Nums,Party,Faction,Minister,Law,Decision,Queued,NewsOpt,StartOpt,BookLine,Treaty,Snap,Group,TaxK,TaxG,Pair,Month,Sides,Vote,Election,Score,Promise_} from './types';
export * from './base';export {LAWS};
import {EV,evPool} from './events';
import * as U from './eu';
import * as P from './par';
import * as O from './op';
import * as Z from './res';
import * as Y from './mil';
import * as X from './cons';
import * as B from './gov';
import * as A from './ai';
import * as SN from './san';
import * as CZ from './criza';
import * as UN from './onu';
import * as TK from './talk';
import * as OG from './org';
import * as SC from './sec';
import * as TZ from './trez';
import * as PO from './dem';
import * as FA from './fam';
import * as OM from './oam';
import * as PV from './prov';
import * as IN from './ist';
import * as PM from './parl';
import * as TN from './tran';
import * as FI from './firme';
import * as SF from './compst';
import * as EX from './ext';
import * as LN from './lant';
import * as UB from './umbra.js';
import * as IT from './spion.js';
import * as PA from './pact.js';
import * as BO from './boli';
import * as CL from './clima';
import * as GV from './soc';
import * as FR from './front';
import * as MU from './muni';
import * as MR from './mare';
import * as AT from './atom';
import * as RT from './retr';
import * as ST from './stiin';
import * as SPA from './spatiu';
import * as RB from './reb';
import * as CB from './bnc';
import * as BU from './burs';
import * as CA from './cauz';
import * as DI from './dias';
import * as KB from './cabl';import * as FD from './fed';import * as CW from './chim';import * as MT from './marte';import * as AP from './apl';
export {AP,MT,CW,FD,KB,DI,MU,MR,CA,CB,BU,RB,LN,UB,IT,PA,TN,FI,SF,EX,IN,PM,BL,ST,SPA,FA,OM,PV,FR,AT,RT,PO,BO,CL,GV,U,P,O,Z,Y,X,B,A,SN,CZ,UN,TK,OG,SC,TZ};
// crizele, ONU, convorbirile și organizațiile: și pentru salvările mai vechi
export const fix3=(s:GameState)=>{A.ensure(s);SN.ensure(s);CZ.ensure(s);UN.ensure(s);TK.ensure(s);OG.ensure(s);SC.ensure(s);TZ.ensure(s);PO.ensure(s);BO.ensure(s);CL.ensure(s);GV.ensure(s);FR.ensure(s);AT.ensure(s);RT.ensure(s);ST.ensure(s);SPA.ensure(s);FA.ensure(s);OM.ensure(s);IN.ensure(s);PM.ensure(s);TN.ensure(s);SF.ensure(s);FI.ensure(s);EX.ensure(s);LN.ensure(s);PA.ensure(s);UB.ensure(s);IT.ensure(s);RB.ensure(s);CB.ensure(s);BU.ensure(s)};
Object.assign(EV,B.EVG,U.EVU,U.EVP,O.EVO,Z.EVR,Y.EVM,X.EVC,SC.EVS,BO.EVS,CL.EVS,GV.EVS,FR.EVS,AT.EVS,ST.EVS,SPA.EVS,FA.EVS,OM.EVS,PV.EVS,IN.EVS,PM.EVS,TN.EVS,FI.EVS,SF.EVS,EX.EVS,LN.EVS,UB.EVS,IT.EVS,PA.EVS,RB.EVS,CB.EVS,BU.EVS,MU.EVS,MR.EVS,KB.EVS,CW.EVS,MT.EVS);
export {EV};
// oameni, boli, climă, sindicate: ce adaugă la economia ta și la a altora
type Eff=Record<string,any>;
export const CBN='Banca centrală';
export const E5L=(s:GameState):[string,Eff][]=>s.dm&&s.gv?[['Populația care muncește',PO.eff(s)],['Epidemiile',BO.eff(s)],['Clima și mediul',CL.eff(s)],['Sindicatele și regiunile',GV.eff(s)],['Frontul',FR.eff(s)],['Amenințarea nucleară',AT.eff(s)],['Întreținerea armamentului',RT.eff(s)],['Știința',ST.eff(s)],['Programul spațial',SPA.eff(s)],['Politicile pentru familii',FA.eff(s)],['Refugiații și hrana',OM.eff(s)],['Diaspora',DI.eff(s)],['Cablurile submarine',KB.eff(s)],['Uniri între state',FD.eff(s)],['Arme chimice și biologice',CW.eff(s)],['Marte',MT.eff(s)],['Provinciile',PV.eff(s)],['Instituțiile statului',IN.eff(s)],['Parlamentul',PM.eff(s)],...(s.e12?[['Transportul',TN.eff(s)],['Firmele',FI.eff(s)],['Companiile de stat',SF.eff(s)],['Investițiile din străinătate',EX.eff(s)]]:[]) as [string,Eff][],...(s.k13?[['Lanțurile de producție',LN.eff(s)],['Culisele puterii',UB.eff(s)],['Serviciile secrete',IT.eff(s)],['Concesiunile',PA.eff(s)]]:[]) as [string,Eff][],...(s.r15?[['Rebelii',RB.eff(s)]]:[]) as [string,Eff][],...(s.c16?[[CBN,CB.eff(s)],['Bursa',BU.eff(s)]]:[]) as [string,Eff][],...(s.mu20?[['Loviturile asupra orașelor',MU.eff(s)],['Rutele maritime',MR.eff(s)]]:[]) as [string,Eff][]]:[];
const E5=(s:GameState):Eff[]=>E5L(s).map(e=>e[1]);
export const e5=(s:GameState,k:string)=>sum(E5(s),e=>e[k]||0);
const a5=(s:GameState,i:Id):Eff[]=>s.gv?[BO.aiEff(s,i),CL.aiEff(s,i),GV.aiEff(s,i),FR.aiEff(s,i),AT.aiEff(s,i),ST.aiEff(s,i),SPA.aiEff(s,i),OM.aiEff(s,i),DI.aiEff(s,i),KB.aiEff(s,i),FD.aiEff(s,i),CW.aiEff(s,i),PV.aiEff(s,i),IN.aiEff(s,i),EX.aiEff(s,i),...(s.k13?[LN.aiEff(s,i),IT.aiEff(s,i),PA.aiEff(s,i)]:[]),...(s.r15?[RB.aiEff(s,i)]:[]),...(s.mu20?[MU.aiEff(s,i),MR.aiEff(s,i)]:[])]:[];
// ---------- domenii, impozite, grupuri ----------
export const SP:Record<string,string>={san:'Sănătate',edu:'Educație',soc:'Pensii și ajutoare',inf:'Infrastructură',apa:'Apărare',ord:'Ordine și justiție',cer:'Cercetare și industrie',adm:'Administrație'};
export const TX:Record<string,string>={vat:'TVA și accize',inc:'Venituri și contribuții',corp:'Profitul firmelor',dut:'Taxe vamale',bld:'Impozit pe clădiri',res:'Resurse naturale',oth:'Alte venituri'};
export const GR:Record<string,{n:string;s:Nums;l:number;t:Partial<Record<TaxK,number>>;u:number;[k:string]:any}>={tin:{n:'Tinerii',s:{edu:.35,med:.2,cer:.1,inf:.05},l:.16,t:{pit:.6,se:.8,sr:.3,vat:.3,exc:.5,wl:-.5,bld:.3},u:1.5},pen:{n:'Pensionarii',s:{san:.35,soc:.55,ord:.1},l:0,t:{vat:.8,vr:1.8,exc:.4,wl:-.5,bld:1.7},u:.1},bug:{n:'Bugetarii',s:{adm:.35,edu:.15,san:.1},l:.02,t:{pit:1,se:1.1,vat:.2,bld:.7},u:.3},mun:{n:'Muncitorii',s:{san:.2,soc:.25,inf:.12},l:0,t:{vat:1,vr:1.5,exc:1.2,pit:1,se:1.6,sr:.6,div:-.3,wl:-.8,bld:.8},u:1.6},cla:{n:'Clasa mijlocie',s:{edu:.2,san:.15,inf:.12,ord:.1},l:.08,t:{pit:2.2,se:1.8,sr:.7,vat:.7,vr:.5,exc:.5,div:1,wl:.6,bld:1.8},u:.8},ant:{n:'Antreprenorii',s:{adm:.18,inf:.18,cer:.1},l:.04,t:{cit:3.2,sr:2.2,div:2.4,wl:4,dut:.6,se:.4,bld:1.2},u:0},fer:{n:'Fermierii',s:{inf:.2,soc:.15,med:.05},l:0,t:{vat:.6,vr:.9,exc:1.2,wl:.4,dut:-1.2,bld:1.4},u:.3},nat:{n:'Conservatorii',s:{ord:.3,apa:.25},l:-.14,t:{vat:.5,exc:.5,pit:.5,se:.4,wl:.5,bld:.8},u:.4}};
export const ROL=B.ROL;
const RI:Record<string,string>={san:'san',soc:'mun',edu:'edu',cer:'edu',inf:'tra',med:'med',ord:'int',adm:'dez',apa:'apa'};
export const TR:Record<string,string[]>={teh:['Tehnocrat','Știe meseria. Nu-i pasă de sondaje'],pop:['Popular','Lumea îl place, bugetul mai puțin'],loi:['Loial','Nu te trădează'],amb:['Ambițios','Bun, dar se uită la scaunul tău'],dur:['Dur','Rezolvă repede, supără repede'],dip:['Diplomat','Se înțelege cu toată lumea'],dat:['Cu datorii politice','Partidul l-a impus']};
export const ORI:Record<string,{n:string;d:string;e:number;l:number}>={st:{n:'Stânga',d:'Servicii publice, salarii, pensii',e:-.6,l:.25},lib:{n:'Liberal',d:'Piață liberă și libertăți',e:.65,l:.65},dr:{n:'Dreapta',d:'Taxe mici, ordine, tradiție',e:.5,l:-.45},nat:{n:'Suveranist',d:'Țara înainte de toate',e:-.05,l:-.85},ver:{n:'Verde',d:'Climă, drepturi, orașe',e:-.4,l:.85}};
const FACT:[string,string,number,number[]][]=[['arm','Armata',.32,[0,-.6]],['srv','Serviciile secrete',.24,[0,-.9]],['olg','Marii oameni de afaceri',.2,[.8,0]],['par','Partidul',.14,[-.4,-.4]],['prv','Șefii din provincie',.1,[0,-.2]]];
export const gv=(s:GameState)=>s.gov||D[s.me].gov;
export const isEl=(s:GameState)=>['dem','hyb'].includes(gv(s));
export const pres=(s:GameState)=>(s.ex||D[s.me].ex)==='pres';
export const title=(id:Id,s?:GameState)=>({pres:'președinte',pm:'prim-ministru',aut:'conducător',mon:'suveran'} as Record<string,string>)[s&&s.me===id&&s.ex||D[id].ex];
const DIF=['Relaxat','Normal','Necruțător'];
// ---------- indicatori de pornire ----------
export {devOf,T};
const FRAG=new Set('HTI SDN SSD SOM YEM LBY MLI MMR AFG CAF COD SYR BFA NER'.split(' '));
export const stab0=(id:Id)=>clamp(48+devOf(id)*.32+(D[id].gov==='dem'?5:D[id].gov==='mon'?8:0)-(FRAG.has(id)?28:0)-(id==='UKR'?10:0)+(hash(id+'s')-.5)*8,8,92);
export const lib0=(id:Id)=>clamp({dem:66+devOf(id)*.28,hyb:46,mon:27,aut:15}[D[id].gov]+(hash(id+'l')-.5)*8);
export const corr0=(id:Id)=>clamp(82-devOf(id)*.68+{dem:-6,hyb:6,mon:-4,aut:8}[D[id].gov]+(hash(id+'c')-.5)*10,4,92);
// ---------- armata ----------
const pw0=(id:Id)=>{const d=D[id];return d.mil?Math.pow(1/d.mil[0],1.25):Math.max(.03,.05+d.gdp*d.df/100*.12+d.pop*.002)};
const PW=Object.fromEntries(IDS.map(i=>[i,pw0(i)]));
// inventarul: din joc sau schimbat din editor
export const milOf=(s:GameState,id:Id)=>s.C[id].mil||D[id].mil||[0,D[id].tr||0,0,0,0,0,0,0,0,0,0,0,0,0];
export const resOf=(s:GameState,id:Id)=>[s.C[id].oil||D[id].oil,s.C[id].gas||D[id].gas];
const IW=[0,1e-4,2e-5,1/150,1/200,1/200,1/100,1/40,1/60,1/50,1/8,4],inv=(m:number[])=>IW.reduce((t,w,i)=>t+w*m[i],0);
export const pwOf=(id:Id,m:number[])=>{const a=inv(milOf({C:{[id]:{}}} as unknown as GameState,id)),b=inv(m);return b>=a?PW[id]+.057*(b-a):PW[id]*(b+.5)/(a+.5)};
const pb=(s:GameState,id:Id)=>s.C[id].pb??PW[id];
export const nuke=(s:GameState,id:Id)=>s.C[id].nk!=null?!!s.C[id].nk:NUKE.has(id);
export const power=(s:GameState,id:Id)=>{const c=s.C[id];return Math.max(.02,(pb(s,id)*c.mw+c.ma)*(.55+.45*c.rd/60))};
export const rankOf=(s:GameState,f:(i:Id)=>number,id:Id)=>{const x=f(id);return 1+IDS.filter(i=>!s.C[i].dead&&f(i)>x).length};
export const ARM:Record<string,{n:string;d:string;c:number;p:number;t:number}>={drone:{n:'Drone și apărare antiaeriană',d:'Ieftine, ajung repede. Eficiente în apărare',c:.12,p:.5,t:4},tanc:{n:'Blindate și artilerie',d:'Forță la sol, livrare în rate',c:.25,p:.8,t:9},avion:{n:'Avioane de luptă',d:'Scumpe, dar schimbă echilibrul',c:.5,p:1.7,t:16},nava:{n:'Nave și submarine',d:'Te ajută să lupți departe de casă',c:.6,p:1.7,t:22},cyb:{n:'Comandament cibernetic',d:'Protejează statul și spionajul',c:.08,p:.2,t:6}};
export const armCost=(s:GameState,k:string)=>ARM[k].c/100*gd(s)*(1+(s.bought[k]||0)*.15);
export const armGain=(s:GameState,k:string)=>Math.max(ARM[k].p*.018*Math.pow(Math.max(.05,armCost(s,k)),.8),pb(s,s.me)*ARM[k].p*.035);
// ---------- acces rapid ----------
export const me=(s:GameState)=>s.C[s.me] as Mine,gd=(s:GameState)=>s.C[s.me].gdp;
export const unit=(s:GameState)=>gd(s)*.0005;
export const app=(s:GameState)=>sum(Object.keys(GR),k=>s.g[k].w*s.g[k].a);
export const news=(s:GameState,t:string,b='',o:NewsOpt={})=>{s.news.unshift({m:s.m,t,b,...o});if(s.news.length>200){let i=s.news.length-1;while(i>60&&(s.news[i].me||s.news[i].big))i--;s.news.splice(i>60?i:s.news.length-1,1)}};
export const mood=(s:GameState,o:Nums)=>{for(const[k,v]of Object.entries(o)){const f=(g:Group)=>{g.x=clamp(g.x+v*(v>0?clamp(1-g.x/18,.08,1):clamp(1+g.x/34,.15,1)),-32,18)};if(k==='all')Object.values(s.g).forEach(f);else if(s.g[k])f(s.g[k])}};
// registrul: fiecare plată sau încasare hotărâtă de tine intră în bugetul ultimelor 12 luni
let cur:{t:string;k:string}|null=null;
export const setCur=(t?:string,k?:string)=>{const o=cur;cur=t?{t,k:k!}:null;return o};
export const book=(s:GameState,x:number,k?:string,t?:string)=>{if(!(Math.abs(x)>1e-9))return;const L=s.bk??=[],K=k||cur?.k||'adm',T=t||cur?.t||'Alte decizii',e=L.find(e=>e.m===s.m&&e.k===K&&e.t===T);if(e)e.x+=x;else L.push({m:s.m,k:K,x,t:T})};
export const book12=(s:GameState)=>(s.bk||[]).filter(e=>e.m>s.m-12);
export const oneP=(s:GameState)=>sum(book12(s),e=>e.x)/gd(s)*100;
export const pay=(s:GameState,x:number,k?:string,t?:string)=>{if(!(x>0))return;book(s,x,k,t);if(x<=s.fund){s.fund-=x}else{const r=x-s.fund;s.fund=0;me(s).db+=r}};
export const earn=(s:GameState,x:number,k?:string,t?:string)=>{if(!(x>0))return;book(s,-x,k,t);s.fund+=x};
// plăți lunare care merg direct la datorie: rate, șantiere, cercetare
export const owe=(s:GameState,x:number,k?:string,t?:string)=>{if(!x)return;book(s,x,k,t);me(s).db+=x};
// măriri permanente: x e partea din domeniu, m când începe
export const permX=(s:GameState,k:string,x:number)=>me(s).sp[k]*x/100*gd(s);
export const perm=(s:GameState,k:string,x:number,t?:string,m?:number)=>{const T=t||cur?.t||'Decizie';if(m!>s.m){(s.due??=[]).push({m:m!,k,x,t:T});return}const c=me(s),d=c.sp[k]*x;c.sp[k]+=d;CA.perm(s,k,d,T);(s.prm??=[]).push({m:s.m,k,x:d,t:T});if(s.prm.length>40)s.prm.shift()};
const RK:Record<string,string>={eco:'cer',san:'san',edu:'edu',int:'ord',apa:'apa',tra:'inf',ene:'inf',med:'inf',mun:'soc',jus:'ord',agr:'cer',cul:'edu',dez:'inf'},EK:Record<string,string>={inund:'inf',cutremur:'soc',pana:'inf',refug:'soc',ciber:'adm',falim:'cer',chirii:'soc',ai:'cer',polu:'inf',autos:'inf',tren:'inf',auton:'adm',spatiu:'cer',olimp:'adm',paine:'soc',exod:'soc',camion:'cer',fabr:'cer',banca:'cer',tarif:'cer',clanu:'cer',seceta:'cer',gaz:'cer',sant:'inf',sport:'adm',dezbatere:'soc',aniv:'adm'};
export const domOf=(k:string,r?:string)=>EK[k]||RK[r!]||'adm';
export const min=(s:GameState,r:string):Minister=>B.find(s,r);
export const mk=(s:GameState,r:string):Minister=>{const p=person(s,s.me);const t=pick(s,Object.keys(TR));let sk=38+rnd(s)*38,lo=50+rnd(s)*30;if(t==='teh')sk+=14;if(t==='loi')lo+=18;if(t==='amb'){sk+=9;lo-=12}if(t==='dat'){sk-=8;lo-=4}return{...p,r,t,sk:Math.round(clamp(sk,20,95)),lo:Math.round(clamp(lo,15,98)),m:s.m,age:34+Math.floor(rnd(s)*32)}};
export const mkCab=(s:GameState)=>{s.cab=[];return B.fillCab(s)};
export const candidates=(s:GameState,r:string)=>{s.cand=s.cand||{};if(!s.cand[r]||s.cand[r].m!==s.m)PM.pool(s,r);return s.cand[r].l};
export const hire=(s:GameState,r:string,i:number)=>{const n=candidates(s,r)[i],o=min(s,r);if(!n)return'Candidatul nu mai e disponibil.';const cs=r==='prm'?10:4;if(s.pc<cs)return`Ai nevoie de ${cs} capital politic.`;if(s.pr&&!s.pr.mon&&r!=='cab'&&s.pr.rel<42&&rnd(s)<s.pr.w*(42-s.pr.rel)/45){s.pc-=1;s.cand[r].l.splice(i,1);return`Președintele refuză numirea: ${n.n}. Alege alt nume.`}s.pc-=cs;n.pt=o?.pt||null;{const i=s.cab.indexOf(o);if(i<0)s.cab.push({...n,m:s.m});else s.cab[i]={...n,r,m:s.m}}delete s.cand[r];{const p=o?.pt&&s.par?.find(p=>p.n===o.pt&&!p.me);if(p)p.rel=clamp(p.rel-4)}if(o&&o.t==='pop')mood(s,{all:-1.5});if(isEl(s)&&o&&o.t==='dat')s.par!.filter(p=>p.gov&&!p.me).forEach(p=>p.rel=clamp(p.rel-6));news(s,`${n.n} preia ${(ROL as Record<string,string>)[r]}`,o?`Îi ia locul lui ${o.n}.`:'',{me:1});return n.n+' intră în guvern.'};
// ---------- legi ----------
export const lawF=(s:GameState,l:Law)=>s.laws[l.id]==null?0:clamp((s.m-s.laws[l.id]+1)/12,0,1);
// legi cu valori: treapta aleasă (lvI), cât din efect dă pe o cheie (lvM), iar lawK trece treptat, în 12 luni, de la treapta veche la cea nouă
export const lvI=(s:GameState,l:Law)=>!l.lv?0:s.llv?.[l.id]??l.lv.d;
export const lvM=(l:Law,i:number,k?:string)=>{const o=l.lv?.o[i];return!o?1:k&&o.x?.[k]!=null?o.x[k]:o.m};
export const lawK=(s:GameState,l:Law,k?:string)=>{if(!l.lv)return 1;const n=lvM(l,lvI(s,l),k),p=s.llp?.[l.id];if(!p)return n;const f=clamp((s.m-p.t+1)/12,0,1),o=lvM(l,p.i,k);return o+(n-o)*f};
export const lm=(s:GameState,k:string)=>{let t=0;for(const l of LAWS)if(s.laws[l.id]!=null&&l.e[k])t+=l.e[k]*(lawF(s,l)*lawK(s,l,k)-(s.law0[l.id]?1:0));for(const l of LAWS)if(s.law0[l.id]&&s.laws[l.id]==null&&l.e[k])t-=l.e[k]*clamp((s.m-(s.rep[l.id]||0)+1)/12,0,1);return t+U.eul(s,k)};
// același lucru ca lm, dar pe nume de lege, pentru raportul lunar
export const lmL=(s:GameState,k:string):[string,number][]=>{const L:[string,number][]=[];for(const l of LAWS){const v=l.e[k];if(!v)continue;if(s.laws[l.id]!=null){const x=v*(lawF(s,l)*lawK(s,l,k)-(s.law0[l.id]?1:0));if(x)L.push(['Legea „'+l.n+'”',x])}else if(s.law0[l.id])L.push(['Fără legea „'+l.n+'”',-v*clamp((s.m-(s.rep[l.id]||0)+1)/12,0,1)])}const u=U.eul(s,k);if(u)L.push(['Regulile europene',u]);return L};
export const lawOk=(s:GameState,l:Law)=>{const g=gv(s);if(l.gov&&!l.gov.includes(g))return'Nu se aplică în regimul tău.';if(l.no&&l.no.some(x=>s.laws[x]!=null))return'Se bate cap în cap cu „'+LAWS.find(x=>l.no!.includes(x.id)&&s.laws[x.id]!=null)!.n+'”.';if(l.ok&&!l.ok(s,D[s.me],me(s)))return l.why!;if(s.lcd[l.id]>s.m)return'O poți relua din '+dateOf(s.lcd[l.id])+'.';return''};
export const lawCost=(s:GameState,l:Law,i?:number)=>Math.round(l.c*(l.lv?.6+.4*lvM(l,i??lvI(s,l)):1)*(isEl(s)?1:.8)*(app(s)>58?.85:1)*(isEl(s)?B.chF(s):1)*IN.lawM(s));
export const enact=(s:GameState,l:Law,rep?:any,r?:any,lv?:number)=>{const id=l.id,m0=l.lv&&rep?lvM(l,lvI(s,l)):1;if(s.llp)delete s.llp[id];if(rep){delete s.laws[id];s.rep[id]=s.m;if(s.llv)delete s.llv[id]}else{s.laws[id]=s.m;if(l.lv&&lv!=null&&lv!==l.lv.d)(s.llv??={})[id]=lv;else if(s.llv)delete s.llv[id]}const k=rep?-m0:l.lv?lvM(l,lvI(s,l)):1;const o:Nums={};for(const[g,x]of Object.entries(l.g||{}))o[g]=x*k;mood(s,o);if(isEl(s))for(const p of s.par!)if(p.gov&&!p.me){const al=(p.e*l.v[0]+p.l*l.v[1])*k;p.rel=clamp(p.rel+(al<-.2?al*13:al*4))}const wo=why('Legea: '+l.n);if(l.w)for(const[i,x]of Object.entries(l.w)){if(i==='dem')IDS.forEach(j=>D[j].gov==='dem'&&addRel(s,s.me,j,x*k));else if(i==='nbr')D[s.me].b.forEach(j=>addRel(s,s.me,j,x*k))}why(wo);
  s.cnt.laws++;news(s,(rep?'Abrogată: ':isEl(s)?'Votată: ':'Decret: ')+l.n+(l.lv&&!rep?', '+l.lv.o[lvI(s,l)].n:''),isEl(s)?`${r.y} de voturi din ${r.tot}. Efectele apar treptat, în 12 luni.`:'Efectele apar treptat, în 12 luni.',{me:1,big:1})};
export const voteOf=(s:GameState,l:Law,rep?:any,lv?:number)=>{const v=rep?[-l.v[0],-l.v[1]]:l.v,a=app(s),lc=l.lv&&!rep?l.c*(.6+.4*lvM(l,lv??lvI(s,l))):l.c;let y=0;const L=s.par!.map(p=>{const n=Math.hypot(...v)||1,al=(p.e*v[0]+p.l*v[1])/n;let x=.4+al*.8+(p.me?.75:p.gov?.23:-.2)+(p.rel-50)/120+(a-46)/140-(lc-12)*.008-(!rep&&gv(s)==='dem'&&l.v[1]<=-.9&&p.l>-.5&&!p.me?.16:0)-(l.pw&&!rep&&!p.me?(p.gov?.14:.5):0)+(p.deal>=s.m?.38:0);x=clamp((x-.5)*2.3+.5,.02,p.me?.99:.97);y+=x*p.s;return{p,x,n:Math.round(x*p.s)}});return{L,y:sum(L,x=>x.n),tot:sum(s.par!,p=>p.s)}};
export const passLaw=(s:GameState,id:string,rep?:any,lv?:number):Vote|{err:string}=>{const l=LAWS.find(x=>x.id===id)!,w=rep?'':lawOk(s,l);if(w)return{err:w};if(l.lv&&lv!=null&&!l.lv.o[lv])return{err:'Treapta nu există.'};const c=lawCost(s,l,rep?undefined:lv);if(s.pc<c)return{err:`Îți trebuie ${c} capital politic. Ai ${Math.floor(s.pc)}.`};s.pc-=c;let r:Vote={ok:1,l,rep};
 if(isEl(s)){const v=voteOf(s,l,rep,lv);r.L=v.L.map(x=>{const n=clamp(Math.round(x.p.s*clamp(x.x+nz(s)*.07,0,1)),0,x.p.s);x.p.deal=-1;return{n:x.p.n,c:x.p.c,s:x.p.s,y:n}});r.y=sum(r.L!,x=>x.y);r.tot=v.tot;r.ok=r.y>v.tot/2}
 else for(const f of s.fac!){const al=(f.v[0]*l.v[0]+f.v[1]*l.v[1])*(rep?-1:1);f.lo=clamp(f.lo+al*9)}
 if(r.ok&&!rep&&isEl(s)&&rnd(s)<B.vetoP(s,l)){r.veto=1;s.lcd[id]=s.m+1;s.q.push({k:'prlege',id,y:r.y,t:r.tot,lv});news(s,'Legea se întoarce în parlament: '+l.n,`${s.pr!.n} cere reexaminarea.`,{me:1,big:1})}
 else if(r.ok)enact(s,l,rep,r,lv);
 else{s.lcd[id]=s.m+4;mood(s,{all:-1});news(s,'Parlamentul respinge: '+l.n,`${r.y} de voturi din ${r.tot}. Era nevoie de ${Math.floor(r.tot!/2)+1}.`,{me:1,big:1})}
 return r};
// schimbarea treptei unei legi în vigoare: vot ca la o lege nouă, în direcția schimbării; efectele trec treptat în 12 luni
export const amendCost=(s:GameState,l:Law,i:number)=>Math.max(4,Math.round(lawCost(s,l,l.lv?.d)*(.35+.45*Math.abs(lvM(l,i)-lvM(l,lvI(s,l))))));
export const amendLaw=(s:GameState,id:string,i:number):Vote|{err:string}=>{const l=LAWS.find(x=>x.id===id);if(!l?.lv||!l.lv.o[i])return{err:'Legea nu are trepte.'};if(s.laws[id]==null)return{err:'Legea nu e în vigoare.'};const o=lvI(s,l);if(i===o)return{err:'Asta e treapta de acum.'};if(s.lcd[id]>s.m)return{err:'O poți relua din '+dateOf(s.lcd[id])+'.'};const c=amendCost(s,l,i);if(s.pc<c)return{err:`Îți trebuie ${c} capital politic. Ai ${Math.floor(s.pc)}.`};s.pc-=c;
 const dm=lvM(l,i)-lvM(l,o),up=dm>0,L2:Law={...l,c:l.c*(.35+.45*Math.abs(dm))/.6,lv:undefined};let r:Vote={ok:1,l,rep:0};
 if(isEl(s)){const v=voteOf(s,L2,!up);r.L=v.L.map(x=>{const n=clamp(Math.round(x.p.s*clamp(x.x+nz(s)*.07,0,1)),0,x.p.s);x.p.deal=-1;return{n:x.p.n,c:x.p.c,s:x.p.s,y:n}});r.y=sum(r.L!,x=>x.y);r.tot=v.tot;r.ok=r.y>v.tot/2}
 else for(const f of s.fac!){const al=(f.v[0]*l.v[0]+f.v[1]*l.v[1])*Math.sign(dm);f.lo=clamp(f.lo+al*6)}
 if(r.ok){(s.llp??={})[id]={i:o,t:s.m};if(i===l.lv.d&&s.llv)delete s.llv[id];else(s.llv??={})[id]=i;const g:Nums={};for(const[k,x]of Object.entries(l.g||{}))g[k]=x*dm;mood(s,g);s.cnt.laws++;news(s,l.n+': '+l.lv.o[o].n+' devine '+l.lv.o[i].n,(isEl(s)?`${r.y} de voturi din ${r.tot}. `:'')+'Efectele se schimbă treptat, în 12 luni.',{me:1,big:1})}
 else{s.lcd[id]=s.m+4;mood(s,{all:-.5});news(s,'Parlamentul respinge schimbarea: '+l.n,`${r.y} de voturi din ${r.tot}. Era nevoie de ${Math.floor(r.tot!/2)+1}.`,{me:1,big:1})}
 return r};
// ---------- partide ----------
const near2=P.near2;
const govt=(s:GameState)=>{const A:Party[]=B.al(s,'parl'),own=s.par!.find(p=>p.me)!,tot=sum(s.par!,p=>p.s);s.par!.forEach(p=>p.gov=p.me?1:0);let n=own.s;for(const p of s.par!.filter(p=>!p.me).sort((a,b)=>(A.includes(b)?9:0)-(A.includes(a)?9:0)+near2(own,a)-a.rel/90-near2(own,b)+b.rel/90)){if(!A.includes(p)){if(n>tot*.52)break;if(near2(own,p)>1.45||p.rel<22)continue}p.gov=1;n+=p.s}return n>tot/2};
export const govSeats=(s:GameState)=>[sum(s.par!.filter(p=>p.gov),p=>p.s),sum(s.par!,p=>p.s)];
// schimbarea formei de stat: partide, facțiuni, alegeri, președinte și camere după noile reguli
export const setReg=(s:GameState,gov:Gov,ex:string)=>{const e0=isEl(s),x0=s.ex||D[s.me].ex,c=me(s);s.gov=gov;s.ex=ex;const e1=isEl(s);s.camp=0;s.p0=null;s.q=s.q.filter(q=>!['motiune','suspendare','prlege','puci','revolta'].includes(q.k));
 if(e0&&!e1){const a=app(s);s.oldp=s.par!.map(p=>({n:p.n,me:p.me}));s.fac=FCT(s);s.fac.forEach(f=>f.lo=clamp(Math.round(f.lo-6+(a-48)*.2)));s.par=null;s.co=null;s.pr=null;s.ch=null;s.prom=[];c.el=null;s.cab.forEach(p=>p.pt=null)}
 else if(!e0&&e1){s.fac=null;s.par=P.mkPar(s,s.ori,true);P.ensure(s);if(!govt(s)){const own=s.par.find(p=>p.me)!;for(const p of s.par.filter(p=>!p.gov).sort((a,b)=>near2(own,a)-near2(own,b))){p.gov=1;const[g,t]=govSeats(s);if(g>t/2)break}}s.par.forEach(p=>{if(p.gov&&!p.me)p.rel=Math.max(54,p.rel)});c.el=s.m+12;s.opp=s.opp||{...person(s,s.me),p:46};B.ensure(s)}
 else if(e1){if(x0!==ex){s.pr=null;c.el??=s.m+24;B.ensure(s)}}
 else s.fac!.forEach(f=>{if(f.k==='par')f.n=FCT(s).find(q=>q.k==='par')!.n});
 for(const p of['L','cand'])if((s as Eff)[p]&&p==='cand')s.cand={};s.cab=B.fillCab(s)};
// ---------- partidă nouă ----------
const FCT=(s:GameState):Faction[]=>{const d=D[s.me],id=s.me;return FACT.map(([k,n,w,v])=>({k,n:k==='par'&&(s.gov||d.gov)==='mon'?'Familia domnitoare':k==='par'&&id==='IRN'?'Clerul':n,w,v,lo:Math.round(54+rnd(s)*22-(s.hard-1)*5)}))};
export const newGame=(id:Id,o:StartOpt={}):GameState=>{const d=D[id],dev=devOf(id),s={v:1,seed:o.seed??1,rs:(o.seed??1)|0,m:0,me:id,name:o.name||'Conducătorul',ori:o.ori||'lib',op:null,so:o.op||o.par||o.np?{op:o.op,par:o.par,np:o.np,len:o.len??120}:null,hard:o.hard??1,len:o.len??120,sc:o.sc||null,dr:{},bl:Object.fromEntries(Object.entries(BL).map(([k,b])=>[k,b.m.slice()])),tr:{},san:{},wars:[],news:[],q:[],cnt:{laws:0,trips:0,deals:0},laws:{},law0:{},rep:{},lcd:{},flags:{},cd:{},bought:{},ord:[],ag:0,done:{},pc:36,oil:91,wg:0,C:{},hist:[],prom:[],t0:0} as unknown as GameState;
 for(const i of IDS){const x=D[i];s.C[i]={gdp:x.gdp,pop:x.pop,gr:x.gr,st:Math.round(stab0(i)),mw:1,ma:0,rd:60,l:x.l,el:x.el,gd0:x.gdp}}
 const c=me(s);Object.assign(c,{db:d.gdp*d.debt/100,inf:d.inf,un:d.un,ie:d.ie,imp:0,pot:clamp(d.gr*.5+(dev<40?2.6:dev<65?1.9:1)*.5+.2,.6,6.5)});
 // buget
 const exp=d.rev-d.bal,pr=Math.max(9,exp-d.ie);let df=Math.min(d.df,pr*.62);const q=dev/100,L=(a:number,b:number)=>a+(b-a)*q,rest=pr-df,w:Nums={san:L(.13,.21),edu:L(.18,.13),soc:L(.12,.43),inf:L(.2,.09),ord:L(.1,.05),cer:L(.04,.06),adm:L(.23,.09)},W=sum(Object.values(w));
 c.sp={apa:df};for(const k in w)c.sp[k]=rest*w[k]/W;c.ie=Math.max(0,exp-pr);
 const rv=Math.min(d.rev*.6,(d.oil[0]*.0332+d.gas[0]*.22)/d.gdp*45),r2=d.rev-rv;T.init(c,id,r2,BL.UE.m.includes(id),d.rev);c.tx.res=rv;
 c.tx0={...c.tx};c.sp0={...c.sp};
 const h=(k:string)=>(hash(id+k)-.5)*14;c.ix={san:dev+h('a')-4,edu:dev+h('b'),soc:dev*.9+h('c')-2,inf:dev+h('d')-3,ord:dev*.6+26+h('e')-(FRAG.has(id)?20:0),cer:dev*.95+h('f')-10,adm:dev*.85+h('g'),apa:50+h('h'),med:62-Math.abs(dev-55)*.2+h('i')};
 for(const k in c.ix)c.ix[k]=clamp(c.ix[k],6,95);c.ix0={...c.ix};c.lib=lib0(id);c.lib0=c.lib;c.corr=corr0(id);c.corr0=c.corr;c.st=stab0(id);
 c.x0=(d.oil[1]-d.oil[0])*.0332/d.gdp*100+(d.gas[1]-d.gas[0])*.22/d.gdp*100;
 for(const l of LAWS)if(l.i&&l.i(d,dev,id)&&!lawOk(s,l)){s.laws[l.id]=-24;s.law0[l.id]=1}
 // grupuri
 const old=d.r==='eur'||['JP','KR','US','CA','AU','NZ','UY','CN'].includes(d.k)?1:0,W2:Nums={tin:old?.11:.21,pen:old?.21:.07,bug:.12,mun:.19,cla:L(.06,.21),ant:.07,fer:L(.24,.03),nat:.13},w2=sum(Object.values(W2));
 s.g={};for(const k in GR){const a=50+[5,0,-5][s.hard]+(hash(id+k+s.seed)-.5)*14;s.g[k]={w:W2[k]/w2,a,b:a-3,x:0}}
 if(o.op)s.opp={...person(s,id),p:50};else if(isEl(s)){s.par=P.mkPar(s,o.np?null:o.par||s.ori,!o.np);if(o.np)P.addNew(s,s.par,o.np,.31+rnd(s)*.08);if(!govt(s)){const own=s.par.find(p=>p.me)!;for(const p of s.par.filter(p=>!p.gov).sort((a,b)=>near2(own,a)-near2(own,b))){p.gov=1;const[g,t]=govSeats(s);if(g>t/2)break}}s.par.forEach(p=>{if(p.gov&&!p.me)p.rel=Math.max(56,p.rel+8)});s.opp={...person(s,id),p:44+rnd(s)*8}}
 else s.fac=FCT(s);
 s.cab=mkCab(s);if(s.par)P.ensure(s);B.ensure(s);s.fund=gd(s)*.004;
 startWars(s);U.eu(s);A.ensure(s);fix3(s);
 c.y0=yieldOf(s);c.rk=c.y0-Math.max(1,c.ie/Math.max(8,d.debt)*100);
 if(!o.op)news(s,`${s.name} preia conducerea: ${N(id)}`,d.l?`Îi ia locul lui ${d.l}.`:'Un nou început.',{me:1,big:1});
 for(const w of s.wars)if(w.t)news(s,w.t,w.b||'');
 if(o.op){s.fac=isEl(s)?null:FCT(s);O.startOp(s,o)}else if(s.par)P.ensure(s);
 s.hist.push(snap(s));MU.ensure(s);MR.ensure(s);CA.ensure(s);if(!s.op)s.q.push({k:'promisiuni'});return s};
const startWars=(s:GameState)=>{const L:{a:string[];d:string[];f:number;ex:number[];lim?:number;t:string;b?:string;tru?:number}[]=[{a:['RU'],d:['UA'],f:22,ex:[52,58],t:'Rusia și Ucraina: armistițiul de sărbători se apropie de sfârșit',b:'Statele Unite împing spre negocieri. Pe front, tunurile tac doar pe alocuri.',tru:1},{a:['IL','US'],d:['IR'],f:14,ex:[24,46],lim:1,t:'Războiul din Iran ține petrolul la 91 de dolari',b:'Tancurile petroliere ocolesc strâmtoarea Ormuz.'},{a:['PK'],d:['AF'],f:8,ex:[26,30],lim:1,t:'Lupte la granița dintre Pakistan și Afganistan'}];
 for(const w of L)s.wars.push({id:s.wars.length+1,a:w.a.map(k=>K3[k]),d:w.d.map(k=>K3[k]),f:w.f,xa:w.ex[0],xd:w.ex[1],m0:-6,st:'def',tru:w.tru||0,lim:w.lim||0,t:w.t,b:w.b});s.wid=4};
export const snap=(s:GameState)=>{const c=me(s);return{m:s.m,g:+c.gdp.toFixed(3),r:+c.gr.toFixed(2),i:+c.inf.toFixed(2),u:+c.un.toFixed(2),d:+(c.db/c.gdp*100).toFixed(1),b:+bal(s).toFixed(2),a:+app(s).toFixed(1),st:Math.round(c.st),p:+power(s,s.me).toFixed(3)}};
// ---------- bugetul ----------
export const revP=(s:GameState)=>{const c=me(s),o=1+(s.oil/91-1)*.5;return sum(Object.entries(c.tx),([k,v])=>v*(k==='res'?o*Z.oldF(s):1)*(k==='res'||k==='oth'?1+(c.corr0-c.corr)*.0025:1))*(1+(c.gr-c.pot)*.006)+Z.revN(s)+SC.rev(s)+e5(s,'rev')+lm(s,'rev')+(s.eu?U.euRev(s):0)};
export const warP=(s:GameState)=>sum(s.wars.filter(w=>inWar(s,w)&&!w.tru),w=>w.lim?.3:s.me==='UKR'&&w.id===1?0:1.4)*(s.wars.some(w=>inWar(s,w)&&w.st==='of')?1.3:1);
export const expP=(s:GameState)=>{const c=me(s);return e5(s,'exp')+sum(Object.values(c.sp))+c.ie+lm(s,'exp')+Math.max(-1,(c.un-D[s.me].un)*.14)+warP(s)+Z.creep(s)+Y.upk(s)+X.upk(s)+(s.tz?TZ.eff(s).ie:0)};
// balS: bugetul obișnuit; bal: cu tot cu deciziile ultimelor 12 luni
export const balS=(s:GameState)=>revP(s)-expP(s);
export const bal=(s:GameState)=>balS(s)-oneP(s);
export const yieldOf=(s:GameState)=>{const c=me(s),d=c.db/c.gdp*100;return clamp(1.6+c.inf*.28+Math.max(0,d-55)*.016+Math.max(0,-bal(s)-3)*.32+Math.max(0,55-c.st)*.05+(s.flags.def||0)-(s.flags.imf>s.m?1.5:0)+(s.eu?U.euY(s):0)+(s.tz?TZ.eff(s).y:0)+(s.c16?CB.y(s):0),.4,38)};
// corecții de pornire, după ratingurile publice cunoscute (estimare)
const RA:Record<Id,number>={DEU:6,ITA:-8,GRC:-9,ARG:-24,IND:14,HUN:-7,MEX:-9,VEN:-12,UKR:-10,CHN:16,ROU:-5,POL:-1,TUR:-2,BRA:-4,USA:3,JPN:0,ZAF:-8,IDN:0,EGY:4,CHE:4,BLR:-14,CUB:-14,LBN:-14,PRK:-20,RUS:-14,IRN:-14};
export const RAT=['AAA','AA','A','BBB','BB','B','CCC','D'];
export const rating=(s:GameState)=>{const c=me(s),d=c.db/c.gdp*100,dv=devOf(s.me);let x=dv*.62+c.st*.24+(100-c.corr)*.2-Math.max(0,d-55)*.1-Math.max(0,-bal(s)-3)*2-Math.min(20,Math.max(0,c.inf-3)*.9)-7-(s.wars.some(w=>inWar(s,w)&&!w.lim)?9:0);x+=RA[s.me]||0;if(s.flags.def>0)x-=22;return RAT[x>78?0:x>68?1:x>57?2:x>45?3:x>35?4:x>25?5:x>12?6:7]};
export const fixT=(s:GameState)=>T.ensure(me(s),s.me,U.inEU(s));
export const setTax=(s:GameState,k:TaxK,v:number)=>T.set(me(s),s.me,k,v,U.inEU(s));
// știrea despre cotele schimbate, o dată pe lună
const taxNews=(s:GameState)=>{const c=me(s),L=T.TL.map((k):[TaxK,number,number]=>[k,c.rl[k]??c.rl.vat,c.rt[k]??c.rt.vat]).filter(([k,a,b])=>Math.abs(a-b)>.004&&!(k==='vr'&&c.rt.vr==null));c.rl={...c.rt};if(!L.length)return;const f=(x:number)=>nf(x,2).replace(/,?0+$/,'')+'%',l=([k,a,b]:[TaxK,number,number])=>`${T.TT[k].n.toLowerCase().replace('tva','TVA')} ${a<.004?`apare, cu ${f(b)}`:b<.004?'dispare':`${b>a?'urcă':'scade'} de la ${f(a)} la ${f(b)}`}`,t=l(L[0]);const d=sum(T.TL.map(k=>c.tb[k]))-(c.tbl||0);news(s,t[0].toUpperCase()+t.slice(1),L.length>1?'Tot de luna asta: '+L.slice(1).map(l).join('; ')+'.':d>0?'Noile cote se văd pe facturi și fluturași din această lună.':'La minister se refac tabelele cu încasări.',{me:1})};
export const setSp=(s:GameState,k:string,v:number)=>{const c=me(s);c.sp[k]=clamp(v,.1,Math.max(3,c.sp0[k]*2.2))};
export const fundUp=(s:GameState)=>{if(s.done.fund===s.m)return'O singură dată pe lună.';s.done.fund=s.m;const x=gd(s)*.0025;me(s).db+=x;s.fund+=x;return'Fondul a crescut cu '+M(x)+', din împrumut.'};
// ---------- război ----------
export const inWar=(s:GameState,w:War,id=s.me)=>w.a.includes(id)||w.d.includes(id);
export const side=(w:Sides,id:Id):Side|null=>w.a.includes(id)?'a':w.d.includes(id)?'d':null;
export const atWar=(s:GameState,a:Id,b?:Id)=>s.wars.some(w=>b?(side(w,a)&&side(w,b)&&side(w,a)!==side(w,b)):side(w,a));
const reach=(s:GameState,id:Id,E:Id[])=>E.some(e=>near(id,e))?1:clamp(.22+milOf(s,id)[11]*.05+milOf(s,id)[9]*.0006,.12,.75);
export const wPow=(s:GameState,w:Sides,z:Side):number=>{const L=w[z],E=w[z==='a'?'d':'a'];return sum(L,(i)=>{const x=power(s,i)*reach(s,i,E)*(i===L[0]?1:.45)*(z==='d'&&i===L[0]?1.3:1)*(w.id===1&&i==='RUS'?.28:1);return x})+armU(s,w,z)+help(s,w,z)};
// armamentul primit: o armată folosește doar cât are oameni pentru el, iar pachetele foarte mari ajung mai greu pe front
const armX=(s:GameState,w:Sides,z:Side)=>power(s,w[z][0])*(z==='d'?1.1:.6)+.25;
export const armU=(s:GameState,w:Sides,z:Side)=>Math.min(w['h'+z]||0,armX(s,w,z));
export const armAdd=(s:GameState,w:War,z:Side,x:number)=>{w['h'+z]=(w['h'+z]||0)+(x>1?Math.pow(x,.8):Math.max(0,x))*.05};
// sprijin din afară: arme și bani de la prietenii care nu luptă
export const help=(s:GameState,w:Sides,z:Side)=>{const L=w[z][0],e=w[z==='a'?'d':'a'][0];if(!w.id)return 0;let t=0;for(const i of IDS){if(pb(s,i)<.5||s.C[i].dead||i===s.me||w.a.includes(i)||w.d.includes(i))continue;const r=rel(s,i,L)-Math.max(0,rel(s,i,e))*.7;if(r>45)t+=power(s,i)*.05*r/100}return Math.min(t,power(s,L)*(z==='d'?.9:.35)+.05)};
const morale=(x:number)=>1-clamp(x-35,0,65)*.0075;
export const odds=(s:GameState,T:Id)=>{const al=[...allies(s,T)].filter(i=>i!==s.me&&!allies(s,s.me).has(i)),w={a:[s.me],d:[T,...al]},a=wPow(s,w,'a'),d=wPow(s,w,'d');return{r:a/d,al}};
export const allies=(s:GameState,id:Id)=>{const o=new Set<Id>();for(const[k,b]of Object.entries(BL))if(b.ally&&s.bl[k].includes(id))s.bl[k].forEach(i=>i!==id&&!s.C[i].dead&&o.add(i));for(const[k,t]of Object.entries(s.tr))if(t.all){if(k.slice(0,3)===id)o.add(k.slice(3));if(k.slice(3)===id)o.add(k.slice(0,3))}for(const[a,b]of DEF){if(a===id)o.add(b);if(b===id)o.add(a)}if(s.og?.length)for(const i of OG.ally(s,id))o.add(i);return o};
const DEF=['US JP','US KR','US AU','US PH','US IL','US TW','US NZ','SA PK','RU KP','CN KP','AZ TR'].map(x=>x.split(' ').map(k=>K3[k]));
export const declare=(s:GameState,A:Id,T:Id,o:{y?:string}={})=>{const w:War={id:s.wid++,a:[A],d:[T],f:0,xa:0,xd:0,m0:s.m,st:'of',tru:0},wo=why(A===s.me?'Ai atacat: '+N(T):T===s.me?'V-a atacat':'Războiul: '+N(A)+' și '+N(T));
 for(const i of allies(s,T)){if(i===A||s.C[i].dead||atWar(s,i)&&i!==s.me)continue;if(i===s.me){s.q.push({k:'aliat',w:w.id,id:T});continue}if(rnd(s)<clamp(.35+rel(s,i,T)/160-Math.max(0,rel(s,i,A))/110,.05,.95)&&(near(i,T)||power(s,i)>1.5||power(s,A)<power(s,i)*3))w.d.push(i)}
 w.d=w.d.slice(0,1).concat(w.d.slice(1).sort((a,b)=>power(s,b)-power(s,a)).slice(0,9));
 delete s.tr[key(A,T)];addRel(s,A,T,-120);s.wars.push(w);U.mutual(s,w);
 for(const i of IDS)if(i!==A&&i!==T&&!s.C[i].dead){const r=rel(s,i,T);addRel(s,A,i,-(D[i].gov==='dem'?9:3)-Math.max(0,r)*.22);if(A===s.me&&r>35&&D[i].gdp>300&&rnd(s)<.55)SN.mkAI(s,i,A,{hard:1,add:1,k:['ban','teh','arm','viz','tra','met'],r:'raz',c:'pace'})}
 news(s,`${N(A)} ${V(A,'declară','declară')} război: ${N(T)}`,(o.y?o.y+' ':'')+(w.d.length>1?`De partea apărării intră și ${w.d.slice(1,5).map(N).join(', ')}${w.d.length>5?' și alții':''}.`:'Nimeni nu sare încă în ajutor.'),{big:1,war:1,me:A===s.me||T===s.me?1:0,c:A});
 if(A===s.me||T===s.me){mood(s,A===s.me?{nat:9,tin:-7,cla:-3,pen:-3}:{all:9});if(T===s.me)s.pc=clamp(s.pc+15)}
 why(wo);return w};
const endWar=(s:GameState,w:War,t:string,b:string,o:NewsOpt={})=>{s.wars=s.wars.filter(x=>x!==w);for(const i of[...w.a,...w.d])s.C[i].rd=clamp(s.C[i].rd,25,90);news(s,t,b,{big:1,war:1,me:inWar(s,w)?1:0,...o})};
export const peaceTerms=(s:GameState,w:War)=>{const z=side(w,s.me),f=z==='a'?w.f:-w.f,ex=z==='a'?w.xd:w.xa,E=w[z==='a'?'d':'a'][0];const p=(k:string)=>clamp(({alb:-.2+ex*.007+f*.008+(w.tru?.06:0),rep:-.35+ex*.008+f*.011,ter:-.6+ex*.008+f*.012,ced:.45+ex*.003-f*.006} as Nums)[k]+(min(s,'ext').sk-55)*.002,.01,.97);return{E,p}};
export const offerPeace=(s:GameState,id:number,k:string)=>{const w=s.wars.find(x=>x.id===id);if(!w)return'Războiul s-a încheiat.';if(s.done['pc'+id]===s.m)return'Ai trimis deja o ofertă luna asta.';s.done['pc'+id]=s.m;const{E,p}=peaceTerms(s,w),z=side(w,s.me);
 if(z&&w[z][0]!==s.me)  {w[z]=w[z].filter(i=>i!==s.me);w[z].forEach(i=>addRel(s,s.me,i,-18));addRel(s,s.me,E,12);news(s,`${N(s.me)} se retrage din război`,'Aliații vorbesc despre trădare.',{me:1,big:1});return'Te-ai retras din război.'}
 if(rnd(s)>p(k)){w['x'+z]+=2;return N(E)+V(E,' respinge',' resping')+' oferta.'}
 settle(s,w,k,s.me,E);return'Pace. '+N(E)+V(E,' a semnat',' au semnat')+'.'};
export const settle=(s:GameState,w:War,k:string,A:Id,E:Id)=>{const a=s.C[A],e=s.C[E];
 if(k==='alb'){const oc=FR.occ(s,w),z=oc&&!w.lim&&oc.q>=.02;if(z)FR.noteCed(s,oc.id,oc.by,oc.q);endWar(s,w,`Pace între ${N(A)} și ${N(E)}`,z?`Luptele se opresc pe linia frontului. ${N(oc.by)} ${V(oc.by,'ține','țin')} teritoriul ocupat, dar puține țări îl recunosc.`:'Fiecare rămâne cu ce avea.')}
 if(k==='rep'){const x=e.gdp*.05;if(A===s.me){owe(s,-x*.6,'apa','Despăgubiri de război');earn(s,x*.4,'apa','Despăgubiri de război')}if(E===s.me)owe(s,x,'apa','Despăgubiri de război');endWar(s,w,`${N(E)} ${V(E,'plătește','plătesc')} despăgubiri`,`Pacea costă ${M(x)}.`)}
 if(k==='ter'||k==='ced'){const[W,L]=k==='ter'?[A,E]:[E,A],oc=FR.occ(s,w),qz=oc&&oc.by===W?clamp(oc.q,.04,.6):.05,q=w.id===1?.03:Math.min(.3,qz*.8);FR.noteCed(s,L,W,qz);const pv=PV.cede(s,L,W,qz,w.id===1?.2:.8);if(!pv)for(const f of['gdp','pop'] as const){const x=s.C[L][f]*q;s.C[L][f]-=x;s.C[W][f]+=x}if(W===s.me)me(s).db+=0;s.C[L].st=clamp(s.C[L].st-10);IDS.forEach(i=>i!==W&&i!==L&&addRel(s,W,i,-6));endWar(s,w,`${N(L)} ${V(L,'cedează','cedează')} teritorii: ${N(W)}`,pv?`${pv.names.join(', ')}. Acolo trăiesc ${nf(pv.pop,1)} milioane de oameni.`:'Harta se schimbă, iar supărarea rămâne.')}
 addRel(s,A,E,k==='alb'?20:8);
 if(A===s.me||E===s.me){const win=A===s.me?({alb:4,rep:10,ter:12,ced:-14} as Nums)[k]:({alb:4,rep:-12,ter:-14,ced:12} as Nums)[k];mood(s,{all:win,nat:win*.6});s.cnt.wars=(s.cnt.wars||0)+(win>5?1:0)}};
export const victory=(s:GameState,L:Id,k:string)=>{const l=s.C[L],c=me(s);if(k==='reg'){l.pup=s.me;addRel(s,s.me,L,140);IDS.forEach(i=>i!==L&&addRel(s,s.me,i,D[i].gov==='dem'?-7:-3));news(s,`Guvern nou, prieten: ${N(L)}`,'Decizii mari se iau de acum cu telefonul la tine.',{me:1,big:1})}
 if(k==='rep'){const x=l.gdp*.12;owe(s,-x*.6,'apa','Despăgubiri de război');earn(s,x*.4,'apa','Despăgubiri de război');l.gdp-=x*.5;news(s,`${N(L)} ${V(L,'plătește','plătesc')} ${M(x)}`,'Trupele tale se retrag.',{me:1,big:1})}
 if(k==='an'){PV.annex(s,L,s.me);c.gdp+=l.gdp*.7;c.pop+=l.pop;c.db+=l.gdp*.1;c.st=clamp(c.st-12);l.dead=1;l.own=s.me;s.wars=s.wars.filter(w=>{w.a=w.a.filter(i=>i!==L);w.d=w.d.filter(i=>i!==L);return w.a.length&&w.d.length});for(const b in s.bl)s.bl[b]=s.bl[b].filter(i=>i!==L);IDS.forEach(i=>{if(i===L||i===s.me)return;addRel(s,s.me,i,D[i].gov==='dem'?-34:-16);if(D[i].gdp>300&&D[i].gov==='dem'&&!allies(s,s.me).has(i))s.san[i+'>'+s.me]=2});news(s,`${N(s.me)} ${V(s.me,'anexează','anexează')}: ${N(L)}`,'Marile democrații răspund cu sancțiuni.',{me:1,big:1})}
 if(k==='out'){IDS.forEach(i=>i!==L&&addRel(s,s.me,i,5));addRel(s,s.me,L,30);news(s,'Trupele se întorc acasă','Lumea nu se aștepta la asta.',{me:1,big:1})}};
const stepWars=(s:GameState)=>{for(const w of s.wars.slice()){if(!s.wars.includes(w))continue;const A=w.a[0],T=w.d[0],mine=side(w,s.me);if(w.tru>0){w.tru--;if(!w.tru&&!mine)news(s,`Armistițiul a expirat: ${N(A)} și ${N(T)}`,'Luptele reîncep.',{war:1});if(w.tru||rnd(s)<.12){if(rnd(s)<.05&&!mine){settle(s,w,'alb',A,T);continue}}continue}
 const st=mine&&w[mine][0]===s.me?w.st:'nor',mul=({of:1.3,def:.72,nor:1,uz:.9} as Nums)[st]||1;let a=wPow(s,w,'a')*morale(w.xa),d=wPow(s,w,'d')*morale(w.xd);if(mine&&w[mine][0]===s.me){const x=FR.mulP(s,w);if(mine==='a')a*=x;else d*=x}a*=MU.forta(s,w,'a')*CW.forta(s,w,'a');d*=MU.forta(s,w,'d')*CW.forta(s,w,'d');if(mine==='a')a*=mul;if(mine==='d')d*=st==='def'?1.22:st==='of'?1.12:1;
 let en=1,df=clamp(13*Math.log(a/d),-11,11)*(w.lim?.35:1)+nz(s)*3.2;if(mine&&st==='def')df*=.6;if(D[A].mil&&s.m-w.m0<2&&mine)df*=1.2;if(df*w.f>0)df*=1-Math.abs(w.f)/150;{const ag=(w.id===1?58:0)+s.m-w.m0,lr=Math.abs(Math.log(a/d));en=Math.max(ag<3?1:Math.max(.04,1/(1+(ag-3)/4)),clamp((lr-1.2)/.8,0,1));df*=en}
 // război limitat: lovituri și ciocniri la graniță, fără invazie, cât timp nu ordoni tu ofensiva
 if(w.lim){const mv=st==='of'&&(mine==='a'?w.f>0:w.f<0);df-=w.f*(!mv?.16:(D[A].b||[]).includes(T)?0:.08)}w.lf=w.f;w.f=FR.adv(s,w,df,en);
 const k=w.lim?.5:1;w.xa=clamp(w.xa+(1.1+(d/a)*1.1+(st==='of'&&mine==='a'?1.2:0))*k);w.xd=clamp(w.xd+(1.1+(a/d)*1.1+(st==='of'&&mine==='d'?1.2:0)+(st==='uz'&&mine==='a'?1.4:0))*k);if(st==='uz'&&mine==='d')w.xa=clamp(w.xa+1.4);for(const h of['ha','hd'])if(w[h])w[h]=w[h]<.002?0:+(w[h]*.88).toFixed(4);
 for(const[z,q]of[['a',d/a],['d',a/d]] as [Side,number][])for(const i of w[z]){const c=s.C[i];c.mw=clamp(c.mw-.0045*clamp(q,.3,3)*k*(i===w[z][0]?1:.4),.25,1.6);if(s.m-w.m0>=6&&c.mw<1)c.mw+=(1-c.mw)*.008;if(i!==s.me){c.gr-=(i===w[z][0]?.12:.02)*k;c.st=clamp(c.st-(i===w[z][0]?.35:.04)*k)}}
 if(mine){const x=mine==='a'?w.xa:w.xd,m=mine==='a'?1:-1;mood(s,{all:-.35*k-(x>45?.45:0),tin:-.4*k,nat:df*m*.12});me(s).st=clamp(me(s).st-.25*k)}
 // descurajare nucleară
 const lose=w.f>0?w.d:w.a,win=w.f>0?w.a:w.d;
 if(Math.abs(w.f)>72&&lose.slice(0,1).some(i=>nuke(s,i))){w.f=Math.sign(w.f)*70;if(win[0]===s.me){if(!s.q.some(q=>q.k==='nuclear'))s.q.push({k:'nuclear',w:w.id,id:lose[0]})}else{settle(s,w,'alb',A,T);continue}}
 if(Math.abs(w.f)>=100){const W=win[0],Lz=lose[0];if(Lz===s.me){s.over={k:'cucerit',t:'Capitala a căzut',b:`Armata din ${N(W)} ocupă ${D[s.me].cap}. Mandatul tău se termină aici.`};return}
  if(W===s.me){endWar(s,w,`Victorie: ${N(Lz)} ${V(Lz,'capitulează','capitulează')}`,'Acum trebuie să hotărăști ce urmează.');s.q.push({k:'victorie',id:Lz});mood(s,{all:7,nat:12});continue}
  s.C[Lz].pup=W;s.C[Lz].st=clamp(s.C[Lz].st-20);s.C[Lz].l='';addRel(s,W,Lz,100);endWar(s,w,`${N(W)} ${V(W,'câștigă','câștigă')} războiul: ${N(Lz)}`,'Un guvern nou, ales de învingător, preia puterea.');continue}
 if(!mine||w[mine][0]!==s.me){const x=(w.xa+w.xd)/2;if(s.m-w.m0>5&&rnd(s)<clamp((x-48)*.0022,.004,.12)){if(rnd(s)<.4){w.tru=3+Math.floor(rnd(s)*5);news(s,`Armistițiu între ${N(A)} și ${N(T)}`,`Convenit pentru ${w.tru} luni.`,{war:1})}else settle(s,w,Math.abs(w.f)<30?'alb':w.f>0?(rnd(s)<.5?'ter':'rep'):'alb',A,T)}}
 else{const ex=mine==='a'?w.xd:w.xa,f=mine==='a'?w.f:-w.f;if(s.m-w.m0>2&&rnd(s)<clamp((ex-42)*.004+Math.max(0,f)*.002,0,.25)&&!s.q.some(q=>q.k==='pace'))s.q.push({k:'pace',w:w.id,o:f>42?'rep':'alb'})}
 }};
// ---------- diplomație ----------
export const tr=(s:GameState,a:Id,b:Id):Treaty=>s.tr[key(a,b)]||{};
// comerțul: mărimea economiei, distanța, granița, blocurile, relațiile de la început, războiul și energia
const nE=(s:GameState,i:Id)=>{const[o,g]=resOf(s,i);return(o[0]-o[1])*.0332+(g[0]-g[1])*.22};
const BLT=['MERC','ASEAN','GCC'];
const relT=(a:Id,b:Id)=>{const u=rel0(a,b);return u<-25?.08+.92*Math.pow(Math.max(0,u+100)/75,1.6):1+.004*(u+25)};
// țările foarte mari se măsoară din zona lor economică, nu din mijlocul hărții; peste oceane distanța contează mai puțin
const TP:Record<Id,number[]>={RUS:[55.5,40],CHN:[31.5,117.5],CAN:[44.5,-78.5],AUS:[-34.5,149],BRA:[-21.5,-46],USA:[37.5,-90]},NAF=['USA','CAN','MEX'],EAU=['RUS','BLR','KAZ','ARM','KGZ'],TD:Record<Pair,number>={};
const tDist=(a:Id,b:Id)=>TD[key(a,b)]??=(()=>{const[p,l]=TP[a]||D[a].ll,[q,m]=TP[b]||D[b].ll,R=Math.PI/180,d=Math.max(350,6371*Math.acos(clamp(Math.sin(p*R)*Math.sin(q*R)+Math.cos(p*R)*Math.cos(q*R)*Math.cos((l-m)*R),-1,1)));return Math.pow(d>4500?4500*Math.pow(d/4500,.4):d,1.15)})();
const trW=(s:GameState,b:Id,E:Nums,W:War[])=>{const o:Nums={},ub=s.bl.UE.includes(b),L=BLT.filter(k=>s.bl[k]?.includes(b));let t=0;
 for(const i of IDS){if(i===b||s.C[i].dead)continue;const r0=rel0(b,i),ui=s.bl.UE.includes(i);let w=Math.pow(Math.max(.05,s.C[i].gdp),.92)/tDist(b,i)*relT(b,i);
  if(D[b].b.includes(i)&&r0>-40)w*=1.6;if(D[b].r===D[i].r)w*=1.15;
  if(ub&&ui)w*=2.6;else if(NAF.includes(b)&&NAF.includes(i))w*=1.45;else if(EAU.includes(b)&&EAU.includes(i))w*=5;else if(L.some(k=>s.bl[k].includes(i)))w*=1.75;else if(s.tr[key(b,i)]?.com||ub!==ui&&(U.TC0.has(ub?i:b)||s.eu?.tc?.includes(ub?i:b)))w*=1.45;
  if(r0>-40&&(E[b]>5&&E[i]<-5||E[b]<-5&&E[i]>5))w*=1.25;
  if(W.some(w=>w.a.includes(b)&&w.d.includes(i)||w.d.includes(b)&&w.a.includes(i)))w*=.1;
  o[i]=w;t+=w}
 for(const i in o)o[i]/=t||1;return o};
// ce parte din comerțul lui b se face cu a
export const trade=(s:GameState,a:Id,b:Id)=>{if(s._tw?.m!==s.m){const E:Nums={};for(const i of IDS)E[i]=nE(s,i);Object.defineProperty(s,'_tw',{value:{m:s.m,E,W:s.wars.filter(w=>!w.tru),r:{}},enumerable:false,configurable:true,writable:true})}const c=s._tw!;return(c.r[b]??=trW(s,b,c.E,c.W))[a]||0};
export const share=(s:GameState,id:Id)=>trade(s,id,s.me);
export const same=(s:GameState,a:Id,b:Id,L:string[])=>L.some(k=>s.bl[k].includes(a)&&s.bl[k].includes(b));
export const WK=4;
export const free=(s:GameState)=>WK-s.ag;
const spend=(s:GameState,n:number)=>{if(s.ag+n>WK)return`Nu mai ai ${n===1?'nicio săptămână liberă':'destule săptămâni libere'} luna asta.`;s.ag+=n;return''};
export const DIP:Record<string,{n:string;d:string;w:number}>={vizita:{n:'Vizită oficială',d:'Relații mai bune, imagine bună acasă',w:1},com:{n:'Acord comercial',d:'Creștere economică pentru ambele țări',w:1},nag:{n:'Pact de neagresiune',d:'Scade riscul de război',w:1},all:{n:'Alianță militară',d:'Vă apărați reciproc',w:2},aid:{n:'Ajutor financiar',d:'Cumperi bunăvoință',w:0},arme:{n:'Trimite armament',d:'Pentru o țară aflată în război',w:0},med:{n:'Mediază pacea',d:'Îți pui numele pe masa negocierilor',w:2},spy:{n:'Operațiune secretă',d:'Slăbești un rival sau afli ce pregătește',w:1},san:{n:'Impune sancțiuni',d:'Lovești economia lor și, puțin, pe a ta',w:0},san0:{n:'Ridică sancțiunile',d:'Un semn de dezgheț',w:0},cere:{n:'Cere sprijin',d:'Bani sau armament de la un prieten mai bogat',w:1},rupe:{n:'Rupe tratatele',d:'Anulezi acordurile dintre voi',w:0},razboi:{n:'Declară război',d:'Nu se poate lua înapoi',w:0}};
export const accept=(s:GameState,id:Id,k:string)=>{const M_=k==='com'&&U.inEU(s,id)&&!U.inEU(s)?U.mem(s):null,r=(M_?sum(M_ as Id[],i=>rel(s,s.me,i)*s.C[i].gdp)/sum(M_ as Id[],i=>s.C[i].gdp):rel(s,s.me,id))+(min(s,'ext').sk-55)*.35+(min(s,'ext').t==='dip'?6:0),c=me(s);const same2=D[id].gov===D[s.me].gov?4:0;let need=({com:18,nag:-22,all:66,vizita:-45} as Nums)[k];if(need==null)return 1;if(k==='all')need-=clamp(Math.log2(power(s,s.me)/power(s,id))*5,-14,18);if(k==='com'&&same(s,s.me,id,['UE','MERC','ASEAN','GCC']))return 0;return clamp(.5+(r+same2-need)*.026,.02,.97)};
export const dipWhy=(s:GameState,id:Id,k:string)=>{const t=tr(s,s.me,id),W=atWar(s,s.me,id);if(s.C[id].dead)return'Țara nu mai există ca stat.';if(W&&k!=='spy')return'Sunteți în război.';if(k==='all'&&s.fr?.tac!>s.m)return`La pace ai promis că nu intri în alianțe noi până în ${dateOf(s.fr!.tac)}.`;if(k==='com'&&t.com)return'Aveți deja un acord.';if(k==='com'&&same(s,s.me,id,['UE','MERC','ASEAN','GCC']))return'Sunteți deja în aceeași piață comună.';if(k==='com'&&U.inEU(s))return'Comerțul se negociază la Bruxelles, pentru toată Uniunea.';if(k==='san'&&U.inEU(s))return U.inEU(s,id)?'E stat membru, ca tine.':'Sancțiunile se decid la Bruxelles, împreună.';if(k==='san0'&&U.inEU(s)&&s.san[s.me+'>'+id]&&U.eu(s).sn[id])return'Sancțiunile sunt comune. Cad doar dacă nu se prelungesc.';if(k==='nag'&&t.nag)return'Pactul există deja.';if(k==='all'&&allies(s,s.me).has(id))return'Sunteți deja aliați.';if(k==='arme'){const w=s.wars.find(w=>side(w,id));if(!w)return'Nu e în război.';const z=side(w,id)!;if((w['h'+z]||0)>=armX(s,w,z))return'Au deja cât armament pot folosi. O parte se consumă în fiecare lună de luptă.'}if(k==='med'){const w=s.wars.find(w=>side(w,id));if(!w)return'Nu e în război.';if(inWar(s,w))return'Ești parte din conflict.'}if(k==='san'&&s.san[s.me+'>'+id]&&U.inEU(s))return'Sancțiunile sunt deja active.';if(k==='san0'&&!s.san[s.me+'>'+id])return'Nu ai impus sancțiuni.';if(k==='rupe'&&!t.com&&!t.nag&&!t.all)return'Nu aveți tratate semnate în joc.';if(k==='cere'&&(D[id].gdp/D[id].pop<gd(s)/me(s).pop*1.1||s.C[id].gdp<gd(s)*.4))return'Nu are mai mult decât tine.';if(k==='razboi'&&allies(s,s.me).has(id))return'E aliatul tău. Rupe întâi alianța.';if((s.cd[k+id]||0)>s.m)return'Mai încearcă din '+dateOf(s.cd[k+id])+'.';if(s.ag+DIP[k].w>WK)return'Agenda e plină luna asta.';return''};
const DM:Record<string,string>={vizita:'Vizita ta',com:'Acord comercial',nag:'Pact de neagresiune',all:'Alianță militară',aid:'Ajutorul tău',arme:'Armament trimis',med:'Medierea ta',spy:'Operațiune secretă',san:'Sancțiunile tale',san0:'Ai ridicat sancțiunile',cere:'Ai cerut sprijin',rupe:'Ai rupt tratatele',razboi:'Război'};
export const diplo=(s:GameState,id:Id,k:string)=>{const y=dipWhy(s,id,k);if(y)return y;const o=why(DM[k]);let r;try{r=diplo1(s,id,k)!;if((k==='com'||k==='all')&&r.startsWith('Semnat'))A.foes(s,id,k==='all'?-5:-2,`Ai semnat cu rivalul lor: ${N(id)}`)}finally{why(o)}return r};
const diplo1=(s:GameState,id:Id,k:string)=>{const n=N(id),T=s.tr[key(s.me,id)]??={},cd=(m:number)=>s.cd[k+id]=s.m+m,u=unit(s);s.ag+=DIP[k].w;
 switch(k){
 case'vizita':cd(6);s.cnt.trips++;if(rnd(s)>accept(s,id,k)){addRel(s,s.me,id,-2);return`${n}: vizita e amânată „din motive de calendar”.`}{const g=6+rnd(s)*6+(min(s,'ext').sk-50)*.06;addRel(s,s.me,id,g);mood(s,{cla:1,ant:.8});s.pc=clamp(s.pc+1);news(s,`${s.name} ${['ajunge','face o vizită oficială','e primit cu onoruri'][Math.floor(rnd(s)*2)]} în capitala ${D[id].cap}`,'Relații +'+Math.round(g)+'.',{me:1,c:id});return`Vizită reușită. Relația cu ${n} a crescut cu ${Math.round(g)}.`}
 case'com':case'nag':case'all':if(rnd(s)>accept(s,id,k)){cd(5);addRel(s,s.me,id,-1);return`${n} ${V(id,'refuză','refuză')} deocamdată.`}if(k==='com'&&U.inEU(s,id)){U.mem(s).forEach((i:Id)=>{(s.tr[key(s.me,i)]??={}).com=s.m+1;i!==id&&addRel(s,s.me,i,5)});s.cnt.deals++;addRel(s,s.me,id,7);mood(s,{ant:4,fer:-2});news(s,`Acord comercial: ${N(s.me)} și Uniunea Europeană`,'Vămile scad pentru toate țările membre.',{me:1,big:1,c:id});return'Semnat: acord comercial cu toată Uniunea Europeană.'}T[k]=s.m+1;s.cnt.deals++;addRel(s,s.me,id,({com:7,nag:9,all:14})[k]);if(k==='com')mood(s,{ant:2.5,fer:-1.2});if(k==='all'){mood(s,{nat:2});IDS.forEach(i=>rel(s,i,id)<-50&&addRel(s,s.me,i,-10))}news(s,`${DIP[k].n}: ${N(s.me)} și ${n}`,{com:'Vămile scad în ambele sensuri.',nag:'Cele două armate se retrag de la graniță.',all:'Un atac asupra uneia înseamnă un atac asupra amândurora.'}[k],{me:1,big:1,c:id});return`Semnat: ${DIP[k].n.toLowerCase()} cu ${n}.`;
 case'aid':{cd(3);const x=u*2;pay(s,x,'adm','Ajutor: '+n);const g=clamp(x/Math.max(.02,s.C[id].gdp)*900,1.5,18);addRel(s,s.me,id,g);mood(s,{nat:-1.2,mun:-.6,tin:.5});s.C[id].st=clamp(s.C[id].st+g*.2);news(s,`${N(s.me)} ${V(s.me,'trimite','trimit')} ajutor: ${n}`,M(x)+'.',{me:1,c:id});return`Ai trimis ${M(x)}. Relația a crescut cu ${Math.round(g)}.`}
 case'arme':{cd(1);const x=u*2.5,w=s.wars.find(w=>side(w,id))!,z=side(w,id)!;pay(s,x,'apa','Armament trimis: '+n);me(s).mw=Math.max(.5,me(s).mw-.006);armAdd(s,w,z,x);addRel(s,s.me,id,9);w[z==='a'?'d':'a'].forEach(i=>addRel(s,s.me,i,-8));mood(s,{nat:-.8});news(s,`${N(s.me)} ${V(s.me,'trimite','trimit')} armament: ${n}`,`Pachetul valorează ${M(x)}.`,{me:1,c:id,war:1});return`Armamentul a plecat. Cost: ${M(x)}.`}
 case'med':{cd(4);const w=s.wars.find(w=>side(w,id))!,A=w.a[0],B=w.d[0],p=clamp(.04+(w.xa+w.xd)*.0022+(rel(s,s.me,A)+rel(s,s.me,B))*.0012+(min(s,'ext').sk-50)*.003+Math.min(.12,power(s,s.me)*.006)+(w.tru?.08:0),.02,.7);if(rnd(s)<p){settle(s,w,'alb',A,B);addRel(s,s.me,A,15);addRel(s,s.me,B,15);IDS.forEach(i=>addRel(s,s.me,i,5));mood(s,{all:6});s.pc=clamp(s.pc+15);s.cnt.pace=(s.cnt.pace||0)+1;return'Pacea s-a semnat la masa ta. Lumea întreagă a văzut.'}if(rnd(s)<.35&&!w.tru){w.tru=3;addRel(s,s.me,A,4);addRel(s,s.me,B,4);news(s,`Armistițiu de trei luni: ${N(A)} și ${N(B)}`,'Negociat cu medierea ta.',{me:1,big:1,war:1});return'Ai obținut un armistițiu de trei luni.'}addRel(s,s.me,A,2);addRel(s,s.me,B,2);return'Părțile au plecat fără acord. Măcar s-au așezat la masă.'}
 case'spy':{cd(4);const p=clamp(.52+(min(s,'ext').sk+min(s,'int').sk-110)*.004+(s.bought.cyb||0)*.06-devOf(id)*.002,.15,.88);if(rnd(s)<p){const x=s.C[id];x.st=clamp(x.st-6);x.gr-=.5;x.rd=clamp(x.rd-6,15);s.flags['sp'+id]=s.m+12;news(s,`Pană misterioasă în ${D[id].cap}`,'Nimeni nu revendică nimic.',{c:id});return`Reușită. ${n} ${V(id,'pierde','pierd')} stabilitate și capacitate militară, iar timp de un an îi vezi forța reală.`}addRel(s,s.me,id,-22);mood(s,{cla:-2});news(s,`${n} ${V(id,'expulzează','expulzează')} diplomați: ${N(s.me)}`,'O rețea de spionaj a fost descoperită.',{me:1,big:1,c:id});return'Agenții au fost prinși. Relația s-a prăbușit cu 22 de puncte.'}
 case'san':s.san[s.me+'>'+id]=1;addRel(s,s.me,id,-24);IDS.forEach(i=>{const r=rel(s,i,id);if(r<-40)addRel(s,s.me,i,3);if(r>55)addRel(s,s.me,i,-4)});news(s,`${N(s.me)} ${V(s.me,'impune','impun')} sancțiuni: ${n}`,'',{me:1,big:1,c:id});return'Sancțiuni în vigoare: '+n+'.';
 case'san0':delete s.san[s.me+'>'+id];addRel(s,s.me,id,12);return'Sancțiunile au fost ridicate.';
 case'cere':{cd(14);const p=clamp(.1+rel(s,s.me,id)*.009,.02,.85);if(rnd(s)>p){addRel(s,s.me,id,-3);return n+V(id,' regretă',' regretă')+', dar refuză.'}const x=Math.min(u*7,s.C[id].gdp*.0015);earn(s,x,'adm','Sprijin primit: '+n);addRel(s,s.me,id,-5);mood(s,{nat:-2});news(s,`${n} ${V(id,'acordă','acordă')} sprijin financiar: ${N(s.me)}`,M(x)+'.',{me:1,c:id});return`Ai primit ${M(x)} în fond.`}
 case'rupe':delete s.tr[key(s.me,id)];addRel(s,s.me,id,-26);news(s,`${N(s.me)} ${V(s.me,'rupe','rup')} tratatele cu ${n}`,'',{me:1,c:id});return'Tratatele au fost anulate.';
 case'razboi':declare(s,s.me,id);return'Război. '+n+'.'}};
// ---------- blocuri ----------
export const canJoin:Record<string,(s:GameState)=>true|string>={UE:(s:GameState)=>['eur','cau'].includes(D[s.me].r)&&s.me!=='RUS'||'Doar pentru țări europene.',NATO:(s:GameState)=>['eur','cau','nam'].includes(D[s.me].r)&&s.me!=='RUS'||'Doar pentru țări europene și nord-americane.',BRICS:()=>true,ASEAN:(s:GameState)=>['sea'].includes(D[s.me].r)||'Doar pentru Asia de Sud-Est.',OTSC:(s:GameState)=>['eur','cau','cas'].includes(D[s.me].r)||'Doar pentru spațiul ex-sovietic și vecini.',GCC:(s:GameState)=>D[s.me].r==='mena'||'Doar pentru Orientul Mijlociu.',LA:()=>'Se intră prin limbă și istorie, nu prin cerere.',UA:(s:GameState)=>s.bl.UA.includes(s.me)||'Doar pentru Africa.',MERC:(s:GameState)=>D[s.me].r==='lat'||'Doar pentru America Latină.',G7:(s:GameState)=>rankOf(s,(i:Id)=>s.C[i].gdp,s.me)<=9||'Doar pentru primele nouă economii.'};
export const crit=(s:GameState,b:string)=>{const c=me(s),avg=sum(s.bl[b],i=>rel(s,s.me,i)*s.C[i].gdp)/sum(s.bl[b],i=>s.C[i].gdp),L:[string,boolean][]=[['Relații bune cu membrii: '+Math.round(avg)+' din 25',avg>=25]];if(b==='UE')L.push(['Libertăți: '+Math.round(c.lib)+' din 62',c.lib>=62],['Corupție sub 45: '+Math.round(c.corr),c.corr<45],['Deficit sub 4%: '+pc(-bal(s)),bal(s)>-4],['Fără război pe teritoriu',!atWar(s,s.me)]);if(b==='NATO')L.push(['Apărare de cel puțin 2% din PIB: '+pc(c.sp.apa),c.sp.apa>=2],['Libertăți: '+Math.round(c.lib)+' din 50',c.lib>=50],['Fără război pe teritoriu',!atWar(s,s.me)]);if(b==='G7')L.push(['Libertăți: '+Math.round(c.lib)+' din 60',c.lib>=60]);return L};
export const apl=(s:GameState,b:string)=>b==='UE'?s.ju:s.join?.b===b?s.join:null;
export const joinB=(s:GameState,b:string)=>{if(b==='UE'?s.ju:s.join)return'Ai deja o candidatură în lucru.';if(s.pc<12)return'Ai nevoie de 12 capital politic.';s.pc-=12;if(b==='UE')s.ju={p:0};else s.join={b,p:0};news(s,`${N(s.me)} ${V(s.me,'cere','cer')} aderarea la ${BL[b].n}`,'',{me:1,big:1});return'Cererea a fost depusă.'};
export const leaveB=(s:GameState,b:string)=>{if(b==='UE')return U.goOut(s);if(s.pc<20)return'Ai nevoie de 20 capital politic.';s.pc-=20;s.bl[b]=s.bl[b].filter(i=>i!==s.me);const wo=why('Ai ieșit din '+BL[b].n);s.bl[b].forEach(i=>addRel(s,s.me,i,-26));why(wo);mood(s,{nat:5,cla:-4});news(s,`${N(s.me)} ${V(s.me,'părăsește','părăsesc')} ${BL[b].n}`,'',{me:1,big:1});return'Ai ieșit din '+BL[b].n+'.'};
const stepJoin=(s:GameState)=>{const j=s.join;if(!j)return;const L=crit(s,j.b),ok=L.filter(x=>x[1]).length/L.length;j.p=clamp(j.p+(ok===1?({NATO:5} as Nums)[j.b]||7:ok>=.6?.8:-1.5));if(j.p>=100){s.bl[j.b].push(s.me);const wo=why('Ai intrat în '+BL[j.b].n);s.bl[j.b].forEach(i=>addRel(s,s.me,i,22));why(wo);mood(s,{all:8,nat:-4});news(s,`${N(s.me)} ${V(s.me,'intră','intră')} în ${BL[j.b].n}`,'Steagul se ridică la ora prânzului.',{me:1,big:1});s.cnt.join=(s.cnt.join||0)+1;s.join=null}};
// ---------- agenda ----------
export const AGN=(s:GameState)=>[...(s.pr?[['prez',s.pr.mon?(s.pr.t==='șef de stat'?'Audiență la șeful statului':'Audiență la palat'):'Întâlnire cu președintele',s.pr.mon?'Un sfat și puțin capital politic':'Mai puține legi trimise înapoi',1]]:[]),['teren','Vizită în teritoriu','Câștigi încredere la muncitori și fermieri',1],['tv','Interviu la oră de vârf','De obicei ajută. Uneori nu',1],['grup','Întâlnire cu un grup social','Alegi pe cine asculți',1],isEl(s)?['partid','Negociază cu un partid','Votează cu tine data viitoare',1]:['clan','Cină cu un om puternic','O facțiune devine mai loială',1],['min','Ședință cu un ministru','Domeniul lui avansează mai repede',1],['inv','Întâlnire cu investitorii','Un mic impuls economic',1],['arm','Inspecție la armată','Trupele sunt mai pregătite',1],['stat','Weekend cu consilierii','Aduni capital politic',1],...(isEl(s)&&elIn(s)<=8?[['camp','Miting de campanie','Contează la alegeri',1]]:[])];
export const elIn=(s:GameState)=>me(s).el==null?99:me(s).el!-s.m;
export const agDo=(s:GameState,k:string,x?:any)=>{if(s.done['ag'+k]===s.m&&k!=='camp')return'Ai făcut asta deja luna aceasta.';const e=spend(s,1);if(e)return'!'+e;s.done['ag'+k]=s.m;const cb=min(s,'cab').sk;
 switch(k){case'prez':s.pr!.rel=clamp(s.pr!.rel+7+cb*.03);if(s.pr!.mon)s.pc=clamp(s.pc+2);return s.pr!.mon?'O oră de discuții și un ceai foarte bun.':`${s.pr!.n} a ascultat. Ați convenit să vă sunați înainte de conferințe.`;
 case'teren':{const g=2.5+rnd(s)*2.5;mood(s,{mun:g,fer:g+1,pen:g*.6});return'Ai strâns mâini două zile. Muncitorii și fermierii au apreciat.'}
 case'tv':{const r=rnd(s)+(cb-50)*.005;if(r>.32){mood(s,{all:2.4});s.pc=clamp(s.pc+2);return'Interviu bun. Fragmentele circulă peste tot.'}mood(s,{all:-1.8});return'O întrebare incomodă, un răspuns slab. Fragmentul circulă peste tot.'}
 case'grup':mood(s,{[x]:7,[({tin:'nat',nat:'tin',mun:'ant',ant:'mun',fer:'cla',cla:'fer',pen:'tin',bug:'ant'} as Record<string,string>)[x]]:-1.8});return GR[x].n+' au plecat mulțumiți.';
 case'partid':{const p=s.par![x];p.rel=clamp(p.rel+7+cb*.05);p.deal=s.m+2;return`${p.n}: înțelegere pentru următorul vot, valabilă două luni.`}
 case'clan':{const f=s.fac![x];f.lo=clamp(f.lo+11);return f.n+': mai aproape de tine.'}
 case'min':{const p=min(s,x);p.lo=clamp(p.lo+5);p.sk=clamp(p.sk+1.5);const c=me(s);for(const q in RI)if(RI[q]===x)c.ix[q]=clamp(c.ix[q]+.9);if(x==='fin')c.imp+=.15;if(x==='eco'||x==='fon')c.imp+=.1;if(x==='jus')c.corr=clamp(c.corr-.6);if(x==='ene')c.inf-=.05;if(x==='agr')mood(s,{fer:2});if(x==='cul')mood(s,{tin:1,nat:1});if(x==='ext')s.pc=clamp(s.pc+2);return`${p.n} iese din ședință cu o listă lungă.`}
 case'inv':me(s).imp+=.1;mood(s,{ant:3.5,mun:-.6});return'Trei companii promit investiții.';
 case'arm':me(s).rd=clamp(me(s).rd+4);mood(s,{nat:3});return'Trupele sunt mai pregătite.';
 case'stat':s.pc=clamp(s.pc+4+cb*.05);return'Ai adunat capital politic.';
 case'camp':s.camp=(s.camp||0)+1;mood(s,{all:.8});return'Piața a fost plină.'}};
// ---------- achiziții militare ----------
export const buyArm=(s:GameState,k:string)=>{if(s.ord.length>=4)return'Ai deja patru comenzi în lucru.';const c=armCost(s,k),g=armGain(s,k);if(s.fund<c*.3)return`Avansul e ${M(c*.3)}. Fondul are ${M(s.fund)}.`;pay(s,c*.3,'apa','Armament: '+ARM[k].n.toLowerCase());s.ord.push({k,g,t:ARM[k].t,r:c*.7/ARM[k].t});s.bought[k]=(s.bought[k]||0)+1;news(s,'Contract nou pentru armată: '+ARM[k].n.toLowerCase(),`${M(c)}, livrare în ${ARM[k].t} luni.`,{me:1});return'Contract semnat. Livrare în '+ARM[k].t+' luni.'};
// ---------- promisiuni ----------
type Goal={t:(s:GameState,v:number)=>string;v:(s:GameState,c:Mine)=>number;n:(s:GameState,c:Mine)=>number;lo?:number;ok:(s:GameState,c:Mine)=>unknown};
const PROM:Record<string,Goal>={un:{t:(s:GameState,v:number)=>`Șomaj sub ${pc(v)}`,v:(s:GameState,c:Mine)=>Math.max(1.5,+(c.un*.84).toFixed(1)),n:(s:GameState,c:Mine)=>c.un,lo:1,ok:(s:GameState,c:Mine)=>c.un>3},inf:{t:(s:GameState,v:number)=>`Inflație sub ${pc(v)}`,v:(s:GameState,c:Mine)=>Math.max(2.5,+(c.inf*.62).toFixed(1)),n:(s:GameState,c:Mine)=>c.inf,lo:1,ok:(s:GameState,c:Mine)=>c.inf>3.6},def:{t:(s:GameState,v:number)=>`Deficit sub ${pc(v)} din PIB`,v:(s:GameState)=>Math.max(1,+(-bal(s)*.6).toFixed(1)),n:(s:GameState)=>-bal(s),lo:1,ok:(s:GameState)=>bal(s)<-3},pib:{t:(s:GameState,v:number)=>`Economie mai mare cu ${v}%, fără inflație`,v:(s:GameState,c:Mine)=>Math.round(c.pot*3.3),n:(s:GameState)=>s.rg||0,ok:()=>1},san:{t:(s:GameState,v:number)=>`Sănătatea la ${v} din 100`,v:(s:GameState,c:Mine)=>Math.round(Math.min(97,c.ix.san+6)),n:(s:GameState,c:Mine)=>c.ix.san,ok:(s:GameState,c:Mine)=>c.ix.san<88},edu:{t:(s:GameState,v:number)=>`Educația la ${v} din 100`,v:(s:GameState,c:Mine)=>Math.round(Math.min(97,c.ix.edu+6)),n:(s:GameState,c:Mine)=>c.ix.edu,ok:(s:GameState,c:Mine)=>c.ix.edu<88},inr:{t:(s:GameState,v:number)=>`Infrastructura la ${v} din 100`,v:(s:GameState,c:Mine)=>Math.round(Math.min(97,c.ix.inf+7)),n:(s:GameState,c:Mine)=>c.ix.inf,ok:(s:GameState,c:Mine)=>c.ix.inf<86},cor:{t:(s:GameState,v:number)=>`Corupția sub ${v}`,v:(s:GameState,c:Mine)=>Math.round(c.corr-7),n:(s:GameState,c:Mine)=>c.corr,lo:1,ok:(s:GameState,c:Mine)=>c.corr>22},com:{t:(s:GameState,v:number)=>`${v} acorduri internaționale noi`,v:()=>5,n:(s:GameState)=>s.cnt.deals-(s.prd||0),ok:()=>1},aut:{t:(s:GameState,v:number)=>`${v} km de autostradă deschiși`,v:(s:GameState)=>X.pkm(s),n:(s:GameState)=>X.done(s,'aut')-(s.prk||0),ok:(s:GameState)=>X.pkm(s)>0},ord:{t:(s:GameState,v:number)=>`Siguranța la ${v} din 100`,v:(s:GameState,c:Mine)=>Math.round(Math.min(97,c.ix.ord+6)),n:(s:GameState,c:Mine)=>c.ix.ord,ok:(s:GameState,c:Mine)=>c.ix.ord<86},arm:{t:(s:GameState,v:number)=>`Armată cu ${v}% mai puternică`,v:()=>12,n:(s:GameState)=>(power(s,s.me)/s.pw0-1)*100,ok:()=>1}};
export const promL=(s:GameState)=>{const c=me(s),L=Object.keys(PROM).filter(k=>PROM[k].ok(s,c)).map(k=>({k,v:PROM[k].v(s,c),h:hash(k+s.seed+s.t0)})).sort((a,b)=>a.h-b.h).slice(0,6);return L.map(x=>({k:x.k,v:x.v,t:PROM[x.k].t(s,x.v)}))};
export const promSet=(s:GameState,L:Pick<Promise_,'k'|'v'|'t'>[])=>{const e=elIn(s),d=isEl(s)&&e>=14&&e<60?e-1:36;s.prd=s.cnt.deals;s.prk=X.done(s,'aut');s.pw0=power(s,s.me);s.rg=0;s.prom=L.map(p=>({...p,m:s.m+d,s0:PROM[p.k].n(s,me(s))}))};
export const promN=(s:GameState,p:Promise_)=>PROM[p.k].n(s,me(s)),promOk=(s:GameState,p:Promise_)=>PROM[p.k].lo?promN(s,p)<=p.v:promN(s,p)>=p.v,promP=(s:GameState,p:Promise_)=>clamp((promN(s,p)-p.s0)/((p.v-p.s0)||1)*100);
// ---------- alegeri ----------
export const poll=(s:GameState)=>{const a=app(s),b=clamp(50+(a-44)*.62+(s.camp||0)*.55-(s.opp!.p-47)*.42+(gv(s)==='hyb'?6+(60-me(s).lib)*.08:0)+(s.laws.presa!=null?3:0)+B.pollB(s),12,88);return clamp(b+DI.poll(s,b),12,88)};
export const election=(s:GameState)=>{const A:Party[]=B.al(s,'parl'),p=poll(s),v=clamp(p+nz(s)*4.2,8,92),c=me(s),r:Election={y:Math.round(v*10)/10,p};c.el=s.m+(pres(s)?(['US'].includes(D[s.me].k)?48:60):48);
 if(pres(s)){r.ok=v>50;const o=s.par!.find(q=>q.me),t=sum(s.par!,q=>q.s);reseat(s,clamp(.36+(v-50)*.012,.16,.62));govt(s)}else{reseat(s,clamp(.34+(v-50)*.013,.1,.6));const q=s.par!.find(q=>q.me)!,T=sum(s.par!,p=>p.s);r.sh=q.s;r.ok=govt(s)&&(q.s>=T*.275||A.length>0&&q.s+sum(A,p=>p.s)>=T*.36&&A.every(p=>p.s<=q.s))}r.al=A.map(p=>p.n);B.doneEl(s);
 r.par=s.par!.map(q=>({n:q.n,s:q.s,c:q.c,me:q.me,gov:q.gov}));s.camp=0;return r};
const reseat=(s:GameState,own:number)=>{const A:Party[]=B.al(s,'parl');for(const p of A)own*=1-(B.kAl(s,'parl',p)-1)*.12;const tot=sum(s.par!,p=>p.s);s.par=s.par!.filter(p=>!p.na||p.fx);const oth=s.par.filter(p=>!p.me),w=oth.map(p=>(p.fx?p.s:(p.s+(p.v??p.s/tot*100)*tot/100)/2)*(.75+rnd(s)*.5)*(A.includes(p)?1.12*B.kAl(s,'parl',p):1)),W=sum(w);let u=0;oth.forEach((p,i)=>{p.s=Math.max(1,Math.round(tot*(1-own)*w[i]/W));u+=p.s;p.rel=clamp(p.rel+(rnd(s)-.45)*14);p.deal=-1});s.par.find(p=>p.me)!.s=tot-u};
export const afterEl=(s:GameState,r:Election)=>{if(!r.ok){s.over={k:'alegeri',t:pres(s)?'Ai pierdut alegerile':'Nu ai mai strâns majoritatea',b:pres(s)?`${s.opp!.n} câștigă cu ${nf(100-r.y,1)}%. Îți strângi lucrurile din birou.`:`${s.opp!.n} formează noul guvern.`};return}s.t0=s.m;s.cnt.el=(s.cnt.el||0)+1;s.pc=clamp(s.pc+30);for(const g of Object.values(s.g))g.b+=(50-g.b)*.4;s.opp={...person(s,s.me),p:43+rnd(s)*7};news(s,pres(s)?`${s.name} câștigă alegerile cu ${nf(r.y,1)}%`:`${s.name} rămâne la putere`,'Un nou mandat începe.',{me:1,big:1});B.reform(s);if(s.par!.some(p=>p.gov&&!p.me&&!p.na))s.q.push({k:'negoc'});s.q.push({k:'promisiuni'})};
// ---------- luna ----------
// ce gândește un grup: listă de motive [nume, puncte]
export const gx=(s:GameState,k:string)=>{const c=me(s),d=D[s.me],w=c.ix,w0=c.ix0,G=GR[k],g=s.g[k],L:[string,number][]=[['Ce au moștenit de la predecesori',g.b+3-50]];
 const er=Math.min(13,(s.m-s.t0)*.24)+Math.min(7,(s.m-(s.gm||0))*.05)+(s.hard-1)*6;let q=0,top='',tv=0;for(const j in G.s){const v=(w[j]-w0[j])*G.s[j]*1.5;q+=v;if(Math.abs(v)>Math.abs(tv)){tv=v;top=j}}
 L.push([top==='med'?'Mediul':SP[top]||'Serviciile publice',q>0?14*Math.tanh(q/14):q]);
 L.push(['Mersul economiei',clamp((c.gr-1.6)*1.5,-9,5)]);
 L.push(['Prețurile',-infP(c.inf)+(d.inf>14?infP(d.inf)-Math.max(0,(d.inf-3.2)*.2475-Math.min(9,(d.inf-3.2)*.25)):0)]);
 L.push(['Locurile de muncă',-(c.un-d.un)*(1+G.u*.5)]);L.push(['Libertățile',(c.lib-c.lib0)*G.l*1.3]);L.push(['Corupția',-(c.corr-c.corr0)*.22]);
 let x=0;for(const j in G.t){const v=c.tb[j as TaxK],q=v*G.t[j as TaxK]!;x-=q*(q>0?2.3:1.5)}L.push(['Taxele',x]);
 const l=lm(s,'gr_'+k);L.push([s.op?'Legile guvernului':'Legile tale',l>0?7*Math.tanh(l/7):l]);L.push(['Întâmplările recente',g.x]);if(g.e)L.push(['Schimbat din editor',g.e]);L.push(['Oboseala puterii',-er]);L.push(['',50]);return L};
// supărarea din prețuri crește fără salturi: peste 14% fiecare punct în plus doare mai puțin
const infP=(x:number)=>Math.min(10.8,Math.max(0,x-3.2))*.55+Math.max(0,x-14)*.2475;
// apăsări pe economie, folosite și de raportul lunar
export const sanS=(s:GameState)=>sum(Object.keys(s.san),k=>{const[a,x]=k.split('>');return x===s.me?share(s,a)*s.san[k]*SN.ad(s,k)*2.6:a===s.me?share(s,x)*1.1*SN.own(s,k):0})+(s.un?.sn[s.me]?.7:0);
export const comS=(s:GameState)=>sum(Object.entries(s.tr),([k,t])=>{if(!t.com||!k.includes(s.me))return 0;const o=k.slice(0,3)===s.me?k.slice(3):k.slice(0,3);return Math.min(.14,.02+share(s,o)*.9)});
export const warS=(s:GameState)=>sum(s.wars.filter(x=>inWar(s,x)&&!x.tru),x=>x.lim?.5:s.me==='UKR'&&x.id===1?.5:2.2);
export const oilS=(s:GameState)=>{const c=me(s);return clamp(-(s.oil-(s.oa??s.oil))*.011*c.x0*(1-(min(s,'ene').sk-55)*.008)*(s.og?.length?1-OG.eff(s).en/100:1),-3,3)};
const econ=(s:GameState)=>{const c=me(s),d=D[s.me],w=c.ix,w0=c.ix0;const dT=(g:TaxG)=>T.brd(c,g),tG=sum(T.TL.map(k=>c.tb[k]*T.GE[k])),tU=sum(Object.entries(T.UE).map(([k,v])=>c.tb[k as TaxK]*v));T.colStep(c,s.me);taxNews(s);c.tbl=sum(T.TL.map(k=>c.tb[k]));
 for(const q of (s.due||[]).slice())if(s.m>=q.m){s.due!.splice(s.due!.indexOf(q),1);perm(s,q.k,q.x,q.t);news(s,`${SP[q.k]}: începe a doua parte a măririi`,q.t+'.',{me:1})}
 if(s.bk)s.bk=s.bk.filter(e=>e.m>s.m-13);
 const b=balS(s),db=b-(c.lb??b);c.lb=b;c.imp=clamp(c.imp*.9-db*.42,-7,5);
 const san=sanS(s),com=comS(s);
 const mine=s.wars.filter(x=>inWar(s,x)&&!x.tru),war=warS(s);
 s.oa=(s.oa??91)+(s.oil-(s.oa??91))*.05;const oilE=oilS(s);mood(s,{fer:(min(s,'agr').sk-55)*.005,tin:(min(s,'cul').sk-55)*.003,nat:(min(s,'cul').sk-55)*.003});
 const pot=c.pot+.9*Math.tanh(((w.edu-w0.edu)*.018+(w.inf-w0.inf)*.024+(w.cer-w0.cer)*.024+(w.adm-w0.adm)*.012+(c.corr0-c.corr)*.02)/.9)-tG+.9*Math.tanh(lm(s,'g')/.9)+.6*Math.tanh(com/.6)+(min(s,'eco').sk-55)*.008-san-war+U.euPot(s)+(s.og?.length?OG.eff(s).g:0)+(s.tz?TZ.eff(s).g:0)+e5(s,'g')+(c.st<40?(c.st-40)*.05:0)-Math.max(0,c.y-c.y0-1.5||0)*.09-Math.max(0,c.inf-9)*.022;
 c.gp=pot;const t=clamp(pot+c.imp+s.wg+oilE,-13,11);c.gr+=(t-c.gr)*.13+nz(s)*.16;c.gr=clamp(c.gr,-14,12);CA.crestere(s);
 const anc=c.inf>9?c.inf*.8+.7:clamp(d.r==='eur'||devOf(s.me)>65?2.3:3.8);
 const it=anc+(c.gr-pot)*.3+(s.oil-s.oa)*.03*Math.max(0,.6+Math.min(2,c.x0*.4))+Math.max(0,-b-6)*.35+lm(s,'pr')+(s.og?.length?OG.eff(s).inf:0)+(s.tz?TZ.eff(s).inf:0)+e5(s,'inf')+san*1.2+war*.6+Math.max(0,dT('vat')-(c.vl||0))*1.6,vl0=c.vl||0;c.vl=(c.vl||0)+(dT('vat')-(c.vl||0))*.09;
 c.inf+=(it-c.inf)*.085+nz(s)*.09;c.inf=clamp(c.inf,-1.5,180);{const v=c.vl;c.vl=vl0;CA.preturi(s);c.vl=v}
 const un=clamp(d.un+(c.ub||0)+lm(s,'un')-(c.gr-pot)*.5-(pot-c.pot)*.55+tU,.6,45);c.un+=(un-c.un)*.07+nz(s)*.04;c.un=clamp(c.un,.5,48);
 if(!s.dm||!s.fr||!s.nu||!s.sp7||!s.o8||!s.p9||!s.i10||!s.p10||!s.t11||!s.f11||!s.h11||!s.e12||!s.l12||!s.u13||!s.i13||!s.k13)fix3(s);PO.step(s);for(const e of E5(s))if(e.m)mood(s,e.m);
 c.db+=-b/1200*c.gdp;CA.mark(s,'Populația care muncește');const g0=c.gdp;c.gdp*=1+(c.gr+clamp(c.inf,0,3)*.8+.2)/1200;CA.pib(s,g0);s.rg=((1+(s.rg||0)/100)*(1+c.gr/1200)-1)*100;
 c.y=yieldOf(s);const eff=Math.max(.6,c.y-c.rk);c.ie+=(c.db/c.gdp*eff-c.ie)*.018;
 {const f=gd(s)*.00034;s.fund+=f;c.db+=f}if(s.flags.def>0)s.flags.def=Math.max(0,s.flags.def-.14);
 // domenii
 for(const k in w){if(k==='med'){const x=clamp(w0.med+(c.ixb?.med||0)+lm(s,'med')-(w.inf-w0.inf)*.08+(min(s,'med').sk-55)*.08);w.med+=(x-w.med)*.04;continue}
  const sp=c.sp[k],n=c.sp0[k]*(1+(s.m)*.0007),p=min(s,RI[k]),x=clamp(w0[k]+(100-w0[k]*.55)*.62*Math.log(Math.max(.15,sp/n))+(p.sk-55)*.12-(p.t==='dat'?2:0)+lm(s,k)+(c.ixb?.[k]||0)-(war?3:0));w[k]+=(x-w[k])*.045}
 c.lib=clamp(c.lib+(clamp(c.lib0+lm(s,'lib')+e5(s,'lib')+(s.flags.lib||0))-c.lib)*.12);c.corr=clamp(c.corr+(clamp(c.corr0+lm(s,'corr')+e5(s,'corr')+(c.sp0.ord-c.sp.ord)*3-(w.adm-w0.adm)*.12+(s.flags.corr||0)+(min(s,'jus').sk<45?2:-1))-c.corr)*.05);
 const a=app(s),sx=clamp(stab0(s.me)+(c.sb||0)+(a-48)*.42+(w.ord-w0.ord)*.3-(c.un-d.un)*1.1-Math.max(0,c.inf-d.inf-2)*.5+lm(s,'stab')+e5(s,'st')-(mine.length?7:0));c.st=clamp(c.st+(sx-c.st)*.07);
 c.rd=clamp(c.rd+(clamp(60+(c.rb||0)+(c.sp.apa/c.sp0.apa-1)*55+(min(s,'apa').sk-55)*.25+lm(s,'rd')+(s.og?.length?OG.eff(s).rd:0))-c.rd)*.06);c.mw=clamp(c.mw+(c.sp.apa/c.sp0.apa-1)*.003+(mine.length?0:Math.max(0,1-c.mw)*.02),.25,1.8);
 for(const o of s.ord.slice()){if(Y.stuck(s,o))continue;o.t--;owe(s,o.r,'apa','Armament: '+(o.k==='m'?Y.mod(s,o.md!)?.[1]||'livrări':ARM[o.k].n.toLowerCase()));if(o.k==='m'){Y.tick(s,o as Required<typeof o>);if(o.t<=0)s.ord.splice(s.ord.indexOf(o),1);continue}if(o.t<=0){c.ma+=o.g;s.ord.splice(s.ord.indexOf(o),1);news(s,'Livrare pentru armată: '+ARM[o.k].n.toLowerCase(),`Forța militară crește cu ${nf(o.g/power(s,s.me)*100,1)}%.`,{me:1});if(o.k==='nava')mood(s,{nat:2})}}
 // grupuri
 for(const k in GR){const g=s.g[k],x=sum(gx(s,k),q=>q[1]);
  g.x*=.93;g.a=clamp(g.a+(clamp(x,3,96)-g.a)*.2,2,98)}
 };
const party=(s:GameState)=>{const a=app(s),c=me(s);s.pc=clamp(s.pc+clamp(2.1+(a-45)*.075+(min(s,'cab').sk-50)*.02+(s.cab[0].r==='prm'?(s.cab[0].sk-50)*.012:0)-(s.hard-1)*.4,.4,6));
 for(const p of s.cab){p.lo=clamp(p.lo+(a-46)*.02+(p.t==='loi'?.3:p.t==='amb'?-.55:0)+nz(s)*.6);if(p.t==='pop')mood(s,{all:.05})}
 if(isEl(s)){for(const p of s.par!){if(p.me){p.rel=clamp(p.rel+(a-40)*.03+(80-p.rel)*.02);continue}p.rel=clamp(p.rel+((p.gov?52+(a-48)*1.1:46)-p.rel)*.045+nz(s)*2.2)}P.ensure(s);P.drift(s);s.opp!.p=clamp(s.opp!.p+(50-a)*.035+nz(s)*.9+(47-s.opp!.p)*.03,25,72);
  for(const p of s.par!)if(p.gov&&!p.me&&p.rel<34&&!s.q.some(q=>q.k==='partener')&&(s.cd.partener||0)<=s.m){s.q.push({k:'partener',n:p.n});s.cd.partener=s.m+5}
  const[g,t]=govSeats(s);if(!pres(s)&&g<=t/2&&(s.cd.mot||0)<=s.m&&elIn(s)>2&&rnd(s)<.34){s.q.push({k:'motiune'});s.cd.mot=s.m+7}
  if(pres(s)&&a<28&&g<t*.45&&rnd(s)<.06&&!s.q.length)s.q.push({k:'suspendare'})}
 else{for(const f of s.fac!)f.lo=clamp(f.lo+((51+(a-48)*.65+(f.k==='arm'?(c.sp.apa/c.sp0.apa-1)*40:0)+(f.k==='srv'?(c.sp.ord/c.sp0.ord-1)*30:0)+(f.k==='olg'?(c.gr-c.pot)*2-T.brd(c,'corp')*8:0))-f.lo)*.045+nz(s)*2.4);const L=sum(s.fac!,f=>f.lo*f.w);if(L<41&&rnd(s)<(42-L)*.02*IN.cou(s)&&!s.q.length)s.q.push({k:'puci',f:s.fac!.slice().sort((x,y)=>x.lo*x.w**-.2-y.lo*y.w**-.2)[0].k})}
 if(a<25&&c.st<46&&rnd(s)<.1&&!s.q.length)s.q.push({k:'revolta'})};
const HOT=[['IND','PAK'],['CHN','TWN'],['PRK','KOR'],['ETH','ERI'],['DZA','MAR'],['RWA','COD'],['VEN','GUY'],['ARM','AZE'],['SRB','XKX'],['THA','KHM'],['TUR','GRC'],['EGY','ETH'],['ISR','LBN'],['CHN','PHL'],['SAU','IRN'],['RUS','GEO']];
// petrolul scump din războaie: cât pompează țările lovite și cât trece pe lângă ele prin strâmtoarea Ormuz
const HZ:Record<Id,number>={IRN:7500,OMN:7500,SAU:4000,ARE:3500,QAT:2500,KWT:2500,IRQ:2500,BHR:1500};
// partea din Ormuz deja numărată la țările aflate în război
const HZT=(m:Nums)=>sum(Object.keys(HZ),c=>Math.min(m[c]||0,HZ[c]*.7));
export const oilT=(s:GameState)=>{const m:Nums={},put=(c:Id,x:number)=>{m[c]=Math.max(m[c]||0,x)},pr=(c:Id)=>resOf(s,c)[0][0];
 for(const w of s.wars){if(!w.a.length||!w.d.length)continue;const k=w.tru?.25:w.lim?.55:1,a=wPow(s,w,'a'),d=wPow(s,w,'d'),qa=clamp(d/a||0,.1,1),qd=clamp(a/d||0,.1,1);
  w.d.forEach((c,j)=>put(c,(pr(c)*(j?.12:1)+(j?0:HZ[c]||0))*k*qd));
  w.a.forEach((c,j)=>put(c,(pr(c)*(j?.08:w.lim?.12:.4)*qa+(j?0:(HZ[c]||0)*.8*qa))*k))}
 return 73+Math.min(90,(sum(Object.values(m))+MR.oilX(s,HZT(m)))/440)};
const world=(s:GameState)=>{s.wg=clamp(s.wg*.96+nz(s)*.16,-3.2,1.8);if(rnd(s)<.004){s.wg-=2;news(s,'Bursele lumii se prăbușesc','Economiștii vorbesc deja despre recesiune globală.',{big:1})}
 const ot=oilT(s),o1=s.oq??ot;if(Math.abs(ot-o1)>5)news(s,ot>o1?'Războiul scumpește petrolul':'Petrolul se ieftinește după lupte',ot>o1?`Barilul poate urca în lunile următoare cu până la ${nf(ot-o1)} $.`:`Barilul poate coborî în lunile următoare cu până la ${nf(o1-ot)} $.`,{big:1});s.oq=Math.abs(ot-o1)>5?ot:o1;s.oil=clamp(s.oil+(ot+s.wg*7-s.oil)*.05+nz(s)*4.2,32,190);
 const SW:Nums=A.sw(s);for(const i of IDS){if(i===s.me)continue;const c=s.C[i],d=D[i];if(c.dead)continue;const sn=SW[i]||0,X5=a5(s,i);c.gr+=(clamp(d.gr,-1,6.5)*.75+.5+s.wg-Math.min(4,sn)+SC.aiG(s,i)-clamp((s.oil-(s.oa??91))*.008*((q=>(q[1]-q[0])*.0332/(c.oil?c.gdp:d.gdp)*100)(resOf(s,i)[0])),-2,2)+(c.gb||0)+sum(X5,e=>e.g)+A.grw(s,i)+(s.og?.length?OG.grw(s,i):0)-c.gr)*.09+nz(s)*.22;c.gr=clamp(c.gr,-12,11);c.gdp*=1+(c.gr+2)/1200;c.st=clamp(c.st+(clamp(stab0(i)+(c.sb||0)+sum(X5,e=>e.st))-c.st)*.03+c.gr*.03-.05+nz(s)*.7);c.mw=clamp(c.mw+(1-c.mw)*.012,.25,1.8);c.rd=clamp(c.rd+(60+(c.rb||0)-c.rd)*.05);
  if(c.el!=null&&s.m>=c.el){c.el+=d.ex==='pres'&&i!=='USA'?60:48;if(i==='UKR'&&atWar(s,i)){c.el=s.m+6;continue}A.elect(s,i)}}
 if(rnd(s)<.12){const i=pick(s,IDS.filter(i=>i!==s.me&&!s.C[i].dead&&(D[i].gdp>120||near(s.me,i)))),c=s.C[i],n=N(i);const L=[[`${n} ${V(i,'anunță','anunță')} un program spațial`,'Prima lansare, peste doi ani.'],[`${n} ${V(i,'investește','investesc')} masiv în energie nucleară`,''],[`${n} ${V(i,'deschide','deschid')} granițele pentru muncitori străini`,'']];const x=pick(s,L);news(s,x[0],x[1],{c:i})}
 const cr=IDS.filter(i=>i!==s.me&&!s.C[i].dead&&s.C[i].st<20&&D[i].gov!=='dem');if(cr.length&&rnd(s)<.035){const i=pick(s,cr);s.C[i].l='';s.C[i].st+=14;const wo=why('Lovitură de stat la ei');addRel(s,s.me,i,-rel(s,s.me,i)*.4);why(wo);news(s,`Lovitură de stat în ${D[i].cap}`,A.coup(s,i),{big:1,c:i})}
 if(s.wars.length<7){for(const[a,b]of HOT){if([a,b].includes(s.me)||s.C[a].dead||s.C[b].dead||atWar(s,a)||atWar(s,b))continue;const r=rel(s,a,b);if(r<-30&&rnd(s)<.0008*(nuke(s,a)&&nuke(s,b)?.4:1)*(a==='CHN'?.7:1)*(-r/60)){const w=declare(s,a,b,{y:`Relația dintre ele coborâse la ${nf(r)}.`});if(rnd(s)<.55)w.lim=1;break}}}
 // amenințări la adresa ta
 if(s.op&&!atWar(s,s.me)&&(s.cd.ult||0)<=s.m&&!s.q.length){const L=IDS.filter(i=>!s.C[i].dead&&!atWar(s,i)&&rel(s,s.me,i)<-50&&(near(i,s.me)||power(s,i)>8)&&!tr(s,s.me,i).nag);for(const i of L){const x=power(s,i)*reach(s,i,[s.me]),y=wPow(s,{a:[i],d:[s.me,...allies(s,s.me)]},'d');if(x>y*.75&&!nuke(s,s.me)&&rnd(s)<.013*(1+(s.hard-1)*.4)){s.q.push({k:'ultimatum',id:i});s.cd.ult=s.m+14;break}}}
 for(const k of Object.keys(s.san)){const[a,b]=k.split('>');if(b===s.me&&(s.ai.sn as Nums)[k]==null&&!s.sk?.[k]&&rel(s,a,b)>22&&rnd(s)<.12){delete s.san[k];news(s,`${N(a)} ${V(a,'ridică','ridică')} sancțiunile: ${N(b)}`,'',{me:1,c:a})}}
 if(!s.sx||!s.un)fix3(s);A.step(s);SN.step(s);UN.step(s);TK.step(s);OG.step(s);
};
export const current=(s:GameState):Decision|null=>{while(s.q.length){const q=s.q[0],e=EV[q.k],r=e&&e(s,q,H);if(r)return{...r,q};s.q.shift()}return null};
export const choose=(s:GameState,i:number)=>{const d=current(s);if(!d||!d.o[i])return'';s.q.shift();const r=track(s,d.q.k,d,()=>d.o[i][2]());s.dec=(s.dec||0)+1;return typeof r==='string'?r:''};
// rulează o decizie și ține minte ce a schimbat în buget: s.bx={x,k,p:[{k,x}],b}
export const track=(s:GameState,k:string,d:{t:string;r?:string},f:()=>any)=>{const L0=new Map((s.bk||[]).map(e=>[e,e.x])),np=(s.prm||[]).length,o=setCur(d.t,domOf(k,d.r)),P0=new Set(s.prm||[]),wo=why(d.t.startsWith('Se votează')?'Voturile tale la Bruxelles':d.t);let r;CA.hot(s);try{r=f()}finally{cur=o;why(wo);CA.mark(s,d.t)}
 const by:Nums={};let x=0;for(const e of s.bk||[]){const v=e.x-(L0.get(e)||0);if(Math.abs(v)>1e-9){x+=v;by[e.k]=(by[e.k]||0)+v}}const p=(s.prm||[]).filter(q=>!P0.has(q)).map(q=>({k:q.k,x:q.x}));s.bx=Math.abs(x)>1e-9||p.length?{x,k:Object.keys(by).sort((a,b)=>Math.abs(by[b])-Math.abs(by[a]))[0],p,b:bal(s)}:null;return r};
export const advice=(s:GameState,d:Decision)=>{if(s.op||!d.r||!d.o||d.o.length<2)return null;const p=min(s,d.r);const i=(p.sk>=40?d.ai:null)??d.a?.[p.t]??Math.floor(hash(p.n+d.t+s.m)*d.o.length);return d.o[i]?{p,i}:null};
const luna=(s:GameState)=>{if(s.over||current(s))return s;const p=snap(s);s.last=p;CA.ensure(s);CA.hot(s);s.m++;s.ag=0;econ(s);CA.mark(s,'Mersul economiei');Z.stepR(s);CA.mark(s,'Zăcămintele');Y.stepM(s);CA.mark(s,'Exporturile de arme');X.stepC(s);CA.mark(s,'Construcții terminate','Lipsa de curent');SC.step(s);CA.mark(s,'Lipsurile și fabricile noi','Lipsa de gaze și petrol');TZ.step(s);CA.mark(s,'Trezoreria');BO.step(s);CA.mark(s,'Epidemiile');CL.step(s);CA.mark(s,'Dezastrele naturale');GV.step(s);CA.mark(s,'Sindicatele și regiunile');RT.step(s);CA.mark(s,'Întreținerea armamentului');ST.step(s);CA.mark(s,'Știința');SPA.step(s);CA.mark(s,'Programul spațial');FA.step(s);CA.mark(s,'Politicile pentru familii');OM.step(s);CA.mark(s,'Refugiații și hrana');DI.step(s);CA.mark(s,'Diaspora');KB.step(s);CA.mark(s,'Cablurile submarine');FD.step(s);CA.mark(s,'Uniri între state');CW.step(s);CA.mark(s,'Arme chimice și biologice');MT.step(s);CA.mark(s,'Marte');AP.step(s);CA.mark(s,'Promisiunile pentru legi');PV.step(s);CA.mark(s,'Provinciile');IN.step(s);CA.mark(s,'Instituțiile statului');PM.step(s);CA.mark(s,'Parlamentul');TN.step(s);CA.mark(s,'Transportul');SF.step(s);CA.mark(s,'Companiile de stat');FI.step(s);CA.mark(s,'Firmele');EX.step(s);CA.mark(s,'Investițiile din străinătate');LN.step(s);CA.mark(s,'Lanțurile de producție');UB.step(s);CA.mark(s,'Culisele puterii');IT.step(s);CA.mark(s,'Serviciile secrete');PA.step(s);CA.mark(s,'Concesiunile');CB.step(s);CA.mark(s,'Banca centrală');BU.step(s);CA.mark(s,'Bursa');RB.step(s);CA.mark(s,'Rebelii');if(s.over)return s;if(s.op)O.stepOp(s);else party(s);CA.mark(s,'Politica');stepWars(s);CA.mark(s,'Războiul');if(!s.over){FR.step(s);MU.step(s);MR.step(s);AT.step(s)}if(s.over)return s;world(s);stepJoin(s);{const wo=why('Voturile de la Bruxelles');U.stepEU(s);why(wo)}B.step(s);
 for(const p of s.prom.slice())if(s.m>=p.m||(['com'].includes(p.k)&&promOk(s,p))){const ok=promOk(s,p);s.prom.splice(s.prom.indexOf(p),1);mood(s,{all:ok?5:-5});s.pc=clamp(s.pc+(ok?12:-8));s.cnt[ok?'kept':'broken']=(s.cnt[ok?'kept':'broken']||0)+1;news(s,(ok?'Promisiune ținută: ':'Promisiune încălcată: ')+p.t.toLowerCase(),ok?'Capital politic +12.':'Opoziția o repetă la fiecare conferință.',{me:1,big:1})}
 const c=me(s);if((c.db/c.gdp*100>60||c.y>13)&&c.y>c.y0+5.5&&c.y>9.5&&(s.cd.fmi||0)<=s.m){s.q.push({k:'fmi'});s.cd.fmi=s.m+15}
 const rt=RAT.indexOf(rating(s));if(s.rt!=null&&rt>s.rt&&(s.cd.rat||0)<=s.m){s.q.push({k:'rating',r:RAT[rt]});s.cd.rat=s.m+9}s.rt=rt;
 if(!s.op&&!s.q.length&&rnd(s)<.44){const k=evPool(s,H);if(k){s.q.push(k);s.cd['e_'+k.k]=s.m+(k.cd||26)}}
 if(isEl(s)&&elIn(s)===0){if(s.me==='UKR'&&atWar(s,s.me)){c.el=s.m+6;news(s,'Alegerile se amână','Legea marțială e încă în vigoare.',{me:1})}else if(s.op)s.q=[...s.q.filter(q=>!['opcade','oplege','opreact','opdezb'].includes(q.k)),{k:'opaleg'}];else s.q=[...s.q.filter(q=>!['partener'].includes(q.k)),{k:'alegeri'}]}
 if(!s.op&&isEl(s)&&elIn(s)===2&&!(s.me==='UKR'&&atWar(s,s.me)))s.q.push({k:'dezbatere'});
 if(s.op){O.drain(s);if(s.over)return s}
 s.hist.push(snap(s));if(s.hist.length>600)s.hist.shift();
 if(!s.over&&s.len&&s.m>=s.len)s.over={k:'final',win:1,t:'Timpul tău s-a încheiat',b:s.op?`${Math.round((s.m-s.op.m0)/12)} ani în opoziție. ${s.op.mv?'Mișcarea ta':'Partidul tău'} are acum ${nf(O.vv(s),1)}% susținere.`:`${Math.round((s.m-(s.p0?.m||0))/12)} ani la conducere. ${(q=>q>=64?'Manualele au deja un capitol despre tine.':q>=40?'Istoricii încă se ceartă pe tine.':'Succesorul tău preferă să nu te pomenească.')(score(s).tot)}`};
 if(s.sc&&!s.over){const x=SCN.find(q=>q.id===s.sc);if(x&&x.w(s))s.over={k:'final',win:1,t:'Provocare reușită: '+x.n,b:x.d};else if(x&&s.m>=x.m)s.over={k:'final',t:'Timpul a expirat: '+x.n,b:x.d}}
 return s};
export const step=(s:GameState)=>{const m=s.m;luna(s);if(s.m>m)CA.close(s);return s};
// ---------- scor ----------
const best=(s:GameState,r:Score):Score=>s.gsc&&s.gsc.tot>r.tot?s.gsc:r;
export const score=(s:GameState):Score=>{if(s.op)return best(s,O.opScore(s));const c=me(s),z=s.p0,d=z?{un:z.un,inf:z.inf,debt:z.db,bal:z.bal}:D[s.me],i0=z?z.ix:c.ix0,h=s.hist.filter(x=>x.m>=(z?z.m:0)),y=Math.max(1,(s.m-(z?z.m:0))/12);if(!h.length)h.push(snap(s));const A=sum(h,x=>x.a)/h.length,rg=(c.gdp/(z?z.gdp:c.gd0))**(1/Math.max(1,y))*100-100;
 const pr=clamp(36+(rg-3.2)*9+(d.un-c.un)*2.2+(d.inf>5?Math.min(16,(d.inf-c.inf)*1.3):-(Math.max(0,c.inf-5))*2)),fi=clamp(52-(c.db/c.gdp*100-d.debt)*.75+(bal(s)-d.bal)*2.6),po=clamp((A-22)*1.75),av=sum(IDS.filter(i=>i!==s.me&&!s.C[i].dead),i=>rel(s,s.me,i)*Math.sqrt(D[i].gdp))/sum(IDS.filter(i=>i!==s.me),i=>Math.sqrt(D[i].gdp)),inf=clamp(34+av*1+s.cnt.deals*1.1+(power(s,s.me)/(z?z.pw:pb(s,s.me))-1)*26+(s.cnt.pace||0)*7+(s.cnt.join||0)*8+(s.cnt.eup||0)*2),se=clamp(48+sum(['san','edu','soc','inf','ord'],k=>c.ix[k]-i0[k])*1.5+((z?z.corr:c.corr0)-c.corr)*.8+((s.cnt.kept||0)-(s.cnt.broken||0))*3);
 const tot=Math.round((pr*.25+fi*.15+po*.25+inf*.15+se*.2)*Math.min(1,.5+s.m/96)*[.9,1,1.12][s.hard]+(s.over&&s.over.win?6:0));
 return best(s,{tot,p:([['Prosperitate',pr],['Finanțe publice',fi],['Popor',po],['Influență',inf],['Servicii publice',se]] as [string,number][]).map((x):[string,number]=>[x[0],Math.round(x[1])]),t:tot>=78?'Părintele națiunii':tot>=64?'Om de stat':tot>=52?'Conducător respectat':tot>=40?'Un mandat ca oricare altul':tot>=26?'O notă de subsol':'Un avertisment pentru urmași'})};
export const SCN=[{id:'ro',c:'ROU',n:'Disciplina București',d:'După doi ani, deficit sub 3% din PIB și încredere peste 45%.',m:36,h:'România, 3 ani',w:(s:GameState)=>bal(s)>-3&&app(s)>45&&s.m>=24},{id:'ua',c:'UKR',n:'Pace dreaptă',d:'Încheie războiul fără să cedezi teritorii.',m:48,h:'Ucraina, 4 ani',w:(s:GameState)=>s.m>0&&!atWar(s,'UKR')&&s.C.UKR.pop>D.UKR.pop*.95},{id:'md',c:'MDA',n:'A douăzeci și opta stea',d:'Du Republica Moldova în Uniunea Europeană.',m:72,h:'Republica Moldova, 6 ani',w:(s:GameState)=>s.bl.UE.includes('MDA')},{id:'ar',c:'ARG',n:'Prețuri cuminți',d:'Coboară inflația sub 10% fără să-ți pierzi scaunul.',m:48,h:'Argentina, 4 ani',w:(s:GameState)=>me(s).inf<10&&s.m>5},{id:'tw',c:'TWN',n:'Insula',d:'Rezistă opt ani fără război cu China.',m:97,h:'Taiwan, 8 ani',w:(s:GameState)=>s.m>=96&&!atWar(s,'TWN')},{id:'it',c:'ITA',n:'Muntele de datorii',d:'Coboară datoria sub 110% din PIB.',m:96,h:'Italia, 8 ani',w:(s:GameState)=>me(s).db/gd(s)*100<110},{id:'ht',c:'HTI',n:'Un stat de la zero',d:'Adu stabilitatea din Haiti la 52.',m:84,h:'Haiti, 7 ani',w:(s:GameState)=>me(s).st>=52},{id:'ng',c:'NGA',n:'Uriașul Africii',d:'Intră în primele 40 de economii ale lumii.',m:120,h:'Nigeria, 10 ani',w:(s:GameState)=>rankOf(s,(i:Id)=>s.C[i].gdp,'NGA')<=40}];
export const H={A,B,MR:(s:GameState)=>B.MR(s),perm,permX,book,earn,owe,T,me,gd,unit,app,news,mood,pay,min,N,V,D,IDS,M,pc,nf,rel,addRel,rnd,pick,clamp,isEl,pres,power,near,atWar,inWar,side,allies,bal,yieldOf,rating,govSeats,elIn,poll,election,afterEl,promL,promSet,declare,settle,victory,reach,wPow,person,ROL,GR,SP,NUKE,dist,sum,same,share,key,devOf,BL,hash,voteOf,dateOf,tr,cand:candidates};
