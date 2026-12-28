// Rutele maritime: strâmtori închise, porturi blocate, escortă. Navele ocolesc singure pe drumul cel mai scurt rămas.
import {D,IDS,clamp,sum,rnd,nf,pc,M,N,V,rel,addRel,near,why,devOf,dateOf} from './base';
import * as G from './engine';
import * as CZ from './criza';
import RT from './rute.json';
import type {GameState,Id,Nums,Ev,MareState,MareStr,War,Side} from './types';

// ---------- mările și drumurile dintre ele ----------
const BZ=['NS','BA','ME','BL','RE','AR','GU','BE','SC','EA','PW','CA','AE','SA','WA','CP','OC'];
const BT:Record<string,string>={
NS:'GBR IRL ISL NOR BEL NLD FRA DEU DNK PRT ESP SWE',BA:'POL EST LVA LTU FIN SWE DNK DEU RUS',
ME:'ESP FRA ITA MCO MLT SVN HRV BIH MNE ALB GRC CYP TUR SYR LBN ISR EGY LBY TUN DZA MAR PSE',BL:'ROU BGR UKR GEO TUR RUS',
RE:'EGY SDN ERI SAU JOR ISR YEM',AR:'YEM OMN DJI SOM IND PAK MDV KEN',GU:'IRN IRQ KWT SAU BHR QAT ARE',BE:'IND LKA BGD MMR THA MYS IDN SGP',
SC:'SGP MYS IDN THA KHM VNM PHL BRN TLS CHN TWN',EA:'CHN TWN JPN KOR PRK RUS PHL',PW:'USA CAN MEX GTM SLV NIC HND CRI PAN COL ECU PER CHL',
CA:'USA MEX BLZ GTM HND NIC CRI PAN COL VEN CUB JAM HTI DOM BHS KNA ATG DMA LCA VCT GRD BRB TTO GUY SUR',AE:'USA CAN',SA:'BRA URY ARG',
WA:'MAR MRT SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA CMR GNQ GAB COG COD AGO STP CPV NAM ZAF',CP:'ZAF MOZ MDG COM MUS SYC TZA',
OC:'AUS NZL PNG FJI FSM KIR MHL NRU PLW SLB TON TUV VUT WSM'};
// [mare, mare, km pe apă, strâmtoarea prin care treci]
const DR:[string,string,number,number?][]=[['BA','NS',900,5],['NS','ME',3200,8],['NS','AE',5800],['NS','CA',8000],['NS','SA',9500],['NS','WA',7000],['ME','WA',6000,8],['ME','AE',8500,8],['ME','CA',10000,8],['ME','SA',9500,8],['ME','BL',1700,6],['ME','RE',2600,4],['RE','AR',2800,3],['AR','GU',1500,1],['AR','BE',3000],['BE','SC',2900,0],['BE','SC',4300,9],['BE','OC',6500],['OC','SC',5500],['SC','EA',2900],['EA','OC',7500],['EA','PW',9800],['PW','OC',11500],['PW','CA',3800,7],['CA','AE',3000],['CA','SA',7000],['AE','SA',9000],['SA','WA',6500],['WA','CP',5000],['SA','CP',7000],['CP','AR',6500],['CP','BE',7500],['CP','OC',10000],['PW','SA',9500],['AE','WA',9000],['CA','WA',9000]];
export interface StrDef{n:string;lon:number;lat:number;q:number;c:Id[]}
// țările de pe mal; Capul Bunei Speranțe e ocean deschis
const CT:Id[][]=[['IDN','MYS','SGP'],['IRN','OMN'],[],['YEM','DJI','ERI'],['EGY'],['DNK','SWE'],['TUR'],['PAN'],['ESP','MAR','GBR'],['IDN']];
export const ST:StrDef[]=(RT.s as [string,number,number,number][]).map(([n,lon,lat,q],i)=>({n,lon,lat,q,c:CT[i]}));
export const KS=ST.map((_,i)=>i).filter(i=>i!==2);
// mii de barili pe zi care nu mai ajung dacă strâmtoarea se închide pentru toți
const OILB=[2500,17000,0,1800,1500,1200,1500,500,800,200];
// taxele de trecere, ca puncte de creștere pentru țara care ține canalul
const TOLL:Record<number,[Id,number]>={4:['EGY',.9],7:['PAN',2.2]};
const CO:Record<Id,number[]>={};BZ.forEach((b,i)=>BT[b].split(' ').forEach(c=>(CO[c]??=[]).push(i)));
export const coast=(i:Id)=>!!CO[i];
// o țară fără ieșire la mare folosește portul celui mai apropiat vecin
const PO:Record<Id,number[]>={};const port=(i:Id):number[]=>PO[i]??=CO[i]||(()=>{let L=[i];const seen=new Set(L);for(let k=0;k<4;k++){L=L.flatMap(x=>D[x].b).filter(x=>D[x]&&!seen.has(x)&&(seen.add(x),1));const c=L.filter(x=>CO[x]);if(c.length)return[...new Set(c.flatMap(x=>CO[x]))]}return[0]})();
/** mările unei țări (sau ale vecinului prin care iese la mare) și dacă are țărm propriu */
export const seasOf=(i:Id)=>({s:port(i).map(x=>BZ[x]),own:!!CO[i]});
const TB=new Map<number,{d:Float64Array;u:Int32Array}>(),NB=BZ.length;
const tab=(mask:number)=>{let t=TB.get(mask);if(t)return t;const d=new Float64Array(NB*NB).fill(Infinity),u=new Int32Array(NB*NB);for(let i=0;i<NB;i++)d[i*NB+i]=900;
 for(const[a,b,q,k]of DR){if(k!=null&&mask>>k&1)continue;const x=BZ.indexOf(a),y=BZ.indexOf(b);if(q<d[x*NB+y]){d[x*NB+y]=d[y*NB+x]=q;u[x*NB+y]=u[y*NB+x]=k==null?0:1<<k}}
 for(let k=0;k<NB;k++)for(let i=0;i<NB;i++)for(let j=0;j<NB;j++){if(i===j||i===k||j===k)continue;const q=d[i*NB+k]+d[k*NB+j];if(q<d[i*NB+j]){d[i*NB+j]=q;u[i*NB+j]=u[i*NB+k]|u[k*NB+j]}}
 TB.set(mask,t={d,u});return t};
/** drumul pe mare dintre două țări, când strâmtorile din mask sunt închise */
export const route=(a:Id,b:Id,mask=0)=>{const t=tab(mask);let km=Infinity,use=0;for(const x of port(a))for(const y of port(b)){const q=t.d[x*NB+y];if(q<km){km=q;use=t.u[x*NB+y]}}return{km,use}};
// cât din comerțul dintre două țări merge pe apă
const EU=new Set(['eur','cau']);
const seaS=(a:Id,b:Id)=>(D[a].b.includes(b)?.12:EU.has(D[a].r)&&EU.has(D[b].r)?.3:.92)*(CO[a]&&CO[b]?1:.7);

// ---------- starea ----------
export const ensure=(s:GameState):MareState=>s.mr20??={st:[],bl:[],es:0,ls:{},cd:{},h:[]};
export const clean=(s:GameState):MareState=>s.mr20||{st:[],bl:[],es:0,ls:{},cd:{},h:[]};
export const busy=(s:GameState)=>!!(s.mr20&&(s.mr20.st.length||s.mr20.bl.length));
export const held=(s:GameState,by:Id)=>clean(s).st.filter(x=>x.by===by);
export const closed=(s:GameState,k:number)=>clean(s).st.find(x=>x.k===k);
const log=(s:GameState,t:string)=>{const h=ensure(s).h;h.unshift({m:s.m,t});if(h.length>12)h.pop()};
// flota, în puncte: portavioanele și submarinele cântăresc cel mai mult
const NW:Nums={'Portavioane și portelicoptere':12,Submarine:2.4,'Distrugătoare':3,Fregate:2,Corvete:.8};
export const nv=(s:GameState,i:Id):number=>{if(!s.C[i]||s.C[i].dead||!CO[i])return 0;let n=0,x=0;for(const[t,l] of G.Y.navy(s,i) as [string,[string,number][]][]){const q=sum(l,e=>e[1]);n+=q;x+=q*(NW[t]||1)}const T=G.milOf(s,i)[9]||0;return(x+Math.max(0,T-n)*.12)*clamp((devOf(i)-12)/55,.15,1.15)*clamp(s.C[i].mw,.2,1.4)};
const hits=(x:MareStr,a:Id,b:Id)=>x.by!==a&&x.by!==b&&!x.ok.includes(a)&&!x.ok.includes(b)&&(x.vs==null||x.vs===a||x.vs===b);
const esc=(s:GameState)=>[0,.3,.55][clean(s).es]*clamp(nv(s,s.me)/14,.15,1);

// ---------- pagubele ----------
/** cât din comerțul pe mare al unei țări se pierde sau se scumpește, 0..1 */
export const lossOf=(s:GameState,i:Id):number=>{const z=clean(s);if(!z.st.length&&!z.bl.length)return 0;const bm=z.bl.filter(b=>b.to===i),own=bm.length?Math.max(...bm.map(b=>b.p)):0;let t=0;
 for(const j of IDS){if(j===i||s.C[j].dead)continue;const w=G.trade(s,j,i);if(w<.001)continue;const q=w*seaS(i,j),jb=z.bl.filter(b=>b.to===j).reduce((a,b)=>Math.max(a,b.p),0);let mask=0,p=0;const r0=route(i,j);
  for(const x of z.st)if(hits(x,i,j)){mask|=1<<x.k;if(r0.use>>x.k&1)p=Math.max(p,x.p)}
  let l=0;if(p){const r=route(i,j,mask);l=(r.km===Infinity?.9:clamp((r.km-r0.km)/r0.km*.24,.02,.4))*p*(i===s.me?1-esc(s):1)}
  t+=q*Math.max(l,Math.max(own,jb)*.85)}return clamp(t)};
/** cât cântărește comerțul pe mare într-o economie: mic la țările mari, mare la cele mici */
const open=(s:GameState,i:Id)=>clamp(.75-.14*Math.log10(Math.max(.05,s.C[i].gdp)),.12,.6);
const toll=(s:GameState,i:Id)=>sum(clean(s).st,x=>TOLL[x.k]?.[0]===i?TOLL[x.k][1]*x.p*(x.vs?.2:1):0);
const EF0={g:0,inf:0,exp:0,rev:0,st:0};
const gOf=(s:GameState,i:Id,l:number)=>Math.min(6,l*open(s,i)*16)+toll(s,i);
export const eff=(s:GameState)=>{const z=s.mr20;if(!z)return EF0;const l=z.ls[s.me]||0,o=open(s,s.me),mine=z.st.filter(x=>x.by===s.me).length+z.bl.filter(b=>b.by===s.me).length;return{g:-gOf(s,s.me,l),inf:Math.min(4,l*o*14),exp:[0,.03,.08][z.es]+mine*.06,rev:0,st:0}};
export const aiEff=(s:GameState,i:Id)=>{const l=s.mr20?.ls[i];return l||s.mr20?.st.length&&toll(s,i)?{g:-gOf(s,i,l||0),st:-Math.min(10,(l||0)*open(s,i)*40)}:EF0};
/** petrolul care nu mai trece, în mii de barili pe zi; hz e partea din Ormuz numărată deja la războaie */
export const oilX=(s:GameState,hz:number)=>sum(clean(s).st,x=>{const q=OILB[x.k]*x.p*(x.vs?.12:1);return x.k===1?Math.max(0,q-hz):q});
/** cât din marfa unui furnizor ajunge la tine: 1 tot, 0 nimic */
export const cargo=(s:GameState,i:Id):number=>{const z=s.mr20;if(!z||!z.st.length&&!z.bl.length)return 1;if(D[s.me].b.includes(i)||seaS(s.me,i)<.35)return 1;const b=z.bl.filter(b=>b.to===i||b.to===s.me).reduce((a,x)=>Math.max(a,x.p),0);let mask=0,p=0;const r0=route(i,s.me);for(const x of z.st)if(hits(x,i,s.me)){mask|=1<<x.k;if(r0.use>>x.k&1)p=Math.max(p,x.p)}const l=p?(route(i,s.me,mask).km===Infinity?1:.08)*p*(1-esc(s)):0;return clamp(1-Math.max(l,b*.9))};
/** cu câte luni întârzie o livrare pe mare de la un partener */
export const delay=(s:GameState,i:Id|null)=>i&&busy(s)?cargo(s,i)<.6?2:cargo(s,i)<.95?1:0:0;
/** partea din comerțul pe mare al țării care trece prin fiecare strâmtoare */
export const expo=(s:GameState,i:Id):number[]=>{const o=ST.map(()=>0);let t=0;for(const j of IDS){if(j===i||s.C[j].dead)continue;const w=G.trade(s,j,i)*seaS(i,j);if(!(w>0))continue;t+=w;const u=route(i,j).use;if(u)for(const k of KS)if(u>>k&1)o[k]+=w}return o.map(x=>t?x/t:0)};
const users=(s:GameState,k:number)=>IDS.filter(i=>!s.C[i].dead).map(i=>({i,x:expo(s,i)[k]})).filter(e=>e.x>.08).sort((a,b)=>b.x*Math.sqrt(s.C[b.i].gdp)-a.x*Math.sqrt(s.C[a.i].gdp));

// ---------- închiderea unei strâmtori ----------
const reach=(s:GameState,i:Id,k:number)=>ST[k].c.includes(i)?1:ST[k].c.some(c=>near(i,c))?.8:clamp(nv(s,i)/500,0,.9);
export const strong=(s:GameState,i:Id,k:number,vs:Id|null)=>{const f=nv(s,i)*reach(s,i,k)+(ST[k].c.includes(i)?14:0),o=vs?nv(s,vs)*.6:Math.max(8,...ST[k].c.filter(c=>c!==i).map(c=>nv(s,c)*.5));return clamp(.35+.55*f/(f+o+6),.3,.95)};
const canH=(s:GameState,i:Id,k:number)=>ST[k].c.includes(i)||nv(s,i)*reach(s,i,k)>=25;
export const closeWhy=(s:GameState,k:number,vs:Id|null)=>{if(s.op)return'Asta decide guvernul.';const x=closed(s,k);if(x)return x.by===s.me?'Ții deja drumul închis.':`Drumul e deja închis de ${N(x.by)}.`;if((clean(s).cd['s'+k]||0)>s.m)return`Drumul abia s-a redeschis. Poți încerca din ${dateOf(clean(s).cd['s'+k])}.`;if(!canH(s,s.me,k))return'Nu ești pe mal și flota ta e prea mică pentru asta.';if(vs&&(vs===s.me||s.C[vs]?.dead))return'Alege altă țară.';if(s.pc<8)return'Ai nevoie de 8 capital politic.';return''};
const shut=(s:GameState,by:Id,k:number,vs:Id|null)=>{const z=ensure(s);z.st=z.st.filter(x=>x.k!==k);const x:MareStr={k,by,vs,m:s.m,p:+strong(s,by,k,vs).toFixed(3),ok:[]};z.st.push(x);const me=by===s.me,wo=why(me?'Ai închis: '+ST[k].n:'Închiderea unei strâmtori');
 try{for(const c of ST[k].c)if(c!==by&&!s.C[c].dead)addRel(s,by,c,-18);if(vs)addRel(s,by,vs,-22);else for(const u of users(s,k).slice(0,60))if(u.i!==by&&!ST[k].c.includes(u.i))addRel(s,by,u.i,-Math.min(24,3+u.x*40))}finally{why(wo)}
 const e=expo(s,s.me)[k];G.news(s,`${ST[k].n}: ${N(by)} ${V(by,'oprește','opresc')} ${vs?`navele care merg spre sau vin din ${N(vs)}`:'navele'}`,me?'Alte țări cer explicații.':e>.02?`Pe aici trece ≈ ${pc(e*100,0)} din comerțul tău pe mare.`:'Transportatorii caută alte drumuri.',{big:1,me:me||vs===s.me?1:0,c:by});log(s,`${ST[k].n}: drum închis de ${N(by)}${vs?', pentru '+N(vs):''}`);return x};
export const close=(s:GameState,k:number,vs:Id|null)=>{const w=closeWhy(s,k,vs);if(w)return w;s.pc-=8;const x=shut(s,s.me,k,vs);G.mood(s,{nat:3,ant:-4,cla:-1.5});return`Drum închis${vs?' pentru '+N(vs):''}: ${ST[k].n}. Oprești ≈ ${pc(x.p*100,0)} din nave.`};
const free=(s:GameState,x:MareStr,t:string,b='')=>{const z=ensure(s);z.st=z.st.filter(y=>y!==x);z.cd['s'+x.k]=s.m+6;G.news(s,`Drum redeschis: ${ST[x.k].n}`,b||t,{big:1,me:x.by===s.me?1:0,c:x.by});log(s,`${ST[x.k].n}: ${t.toLowerCase().replace(/\.$/,'')}`)};
export const lift=(s:GameState,k:number)=>{if(s.op)return'Asta decide guvernul.';const x=closed(s,k);if(!x||x.by!==s.me)return'Nu tu ții drumul închis.';free(s,x,'Ai ridicat blocada.');const wo=why('Ai redeschis: '+ST[k].n);for(const u of users(s,k).slice(0,40))if(u.i!==s.me)addRel(s,s.me,u.i,Math.min(8,1+u.x*12));why(wo);return'Navele trec din nou.'};
/** o criză pierdută redeschide tot ce ține închis țara */
export const yieldAll=(s:GameState,by:Id)=>{for(const x of held(s,by))free(s,x,'Redeschis după presiuni.')};

// ---------- redeschiderea ----------
export const askCost=(s:GameState)=>G.gd(s)*.0006;
export const askP=(s:GameState,x:MareStr)=>clamp(.35+rel(s,s.me,x.by)*.006+(G.min(s,'ext').sk-50)*.004-(x.vs===s.me?.35:0)-(G.atWar(s,s.me,x.by)?.5:0),.02,.92);
export const askWhy=(s:GameState,k:number)=>{const x=closed(s,k);if(s.op)return'Asta decide guvernul.';if(!x||x.by===s.me)return'Nu ai cu cine negocia.';if(x.ok.includes(s.me))return'Navele tale trec deja.';if(G.atWar(s,s.me,x.by))return'Sunteți în război.';if((clean(s).cd['a'+k]||0)>s.m)return`Ai întrebat deja. Mai poți din ${dateOf(clean(s).cd['a'+k])}.`;if(s.fund<askCost(s))return`Costă ${M(askCost(s))}. Fondul are ${M(s.fund)}.`;return''};
export const ask=(s:GameState,k:number)=>{const w=askWhy(s,k);if(w)return w;const x=closed(s,k)!,c=askCost(s),z=ensure(s);z.cd['a'+k]=s.m+3;if(rnd(s)<askP(s,x)){G.pay(s,c,'cer','Trecere prin '+ST[k].n);x.ok.push(s.me);const wo=why('Trecere negociată');addRel(s,s.me,x.by,3);if(x.vs)addRel(s,s.me,x.vs,-6);why(wo);G.news(s,`Navele tale trec din nou: ${ST[k].n}`,`Înțelegere cu ${N(x.by)}.`,{me:1,c:x.by});return`Înțelegerea e semnată. Navele tale trec, pentru ${M(c)}.`}return`${N(x.by)} ${V(x.by,'refuză','refuză')} deocamdată.`};
// cine ar veni cu nave alături de tine
const coal=(s:GameState,x:{by:Id},me:Id)=>IDS.filter(i=>i!==me&&i!==x.by&&!s.C[i].dead&&nv(s,i)>6&&rel(s,me,i)>35&&rel(s,i,x.by)<5&&!G.allies(s,x.by).has(i)).sort((a,b)=>nv(s,b)-nv(s,a)).slice(0,5);
export const opP=(s:GameState,x:{by:Id;p:number;k?:number})=>{const L=coal(s,x,s.me),k=x.k,r=k==null?near(s.me,x.by)?.9:clamp(nv(s,s.me)/120,.1,.8):reach(s,s.me,k),a=nv(s,s.me)*Math.max(r,.12)+sum(L,i=>nv(s,i)*.35),b=nv(s,x.by)*(near(s.me,x.by)?1:.8)+(k!=null&&ST[k].c.includes(x.by)?16:4)+G.power(s,x.by)*2;return{p:clamp(a/(a+b)*1.15-.1,.02,.93),L}};
export const opCost=(s:GameState)=>G.gd(s)*.0015;
const opNo=(s:GameState,x:{by:Id}|undefined)=>{if(s.op)return'Asta decide guvernul.';if(!x||x.by===s.me)return'Nu ai ce deschide cu forța.';if(nv(s,s.me)<3)return'Nu ai o flotă care să poată face asta.';if((clean(s).cd.op||0)>s.m)return`Flota se reface până în ${dateOf(clean(s).cd.op)}.`;if(s.pc<10)return'Ai nevoie de 10 capital politic.';if(s.fund<opCost(s))return`Costă ${M(opCost(s))}. Fondul are ${M(s.fund)}.`;return''};
export const opWhy=(s:GameState,k:number)=>opNo(s,closed(s,k));
const sail=(s:GameState,x:{by:Id;p:number;k?:number},n:string,ok:()=>void)=>{const{p,L}=opP(s,x);s.pc-=10;ensure(s).cd.op=s.m+4;G.pay(s,opCost(s),'apa','Operațiune navală: '+n);const wo=why('Operațiunea navală: '+n);addRel(s,s.me,x.by,-20);for(const i of L)addRel(s,s.me,i,3);why(wo);const c=G.me(s),e=s.C[x.by];
 let r;if(rnd(s)<p){e.mw=clamp(e.mw-.025,.25,1.8);c.mw=clamp(c.mw-.006,.25,1.8);ok();G.mood(s,{nat:4,ant:3});r='Reușită. Navele trec din nou.'}else{c.mw=clamp(c.mw-.022,.25,1.8);x.p=clamp(x.p-.08,.2,.95);G.mood(s,{nat:-3,tin:-2,all:-1});G.news(s,`Operațiune navală oprită: ${n}`,'Navele tale s-au întors cu pagube.',{me:1,war:1,big:1,c:x.by});r='Navele s-au întors cu pagube. Drumul rămâne închis.'}
 if(!G.atWar(s,s.me,x.by)&&!CZ.between(s,s.me,x.by)&&rnd(s)<.5)CZ.start(s,x.by,s.me,'bani');return r};
export const force=(s:GameState,k:number)=>{const w=opWhy(s,k);if(w)return w;const x=closed(s,k)!;return sail(s,x,ST[k].n,()=>free(s,x,'Redeschis cu forța.',`${N(s.me)} ${V(s.me,'a escortat','au escortat')} primul convoi.`))};

// ---------- blocada porturilor ----------
export const blockWhy=(s:GameState,to:Id)=>{if(s.op)return'Asta decide guvernul.';if(!CO[to])return'Nu are ieșire la mare.';if(clean(s).bl.some(b=>b.by===s.me&&b.to===to))return'Porturile sunt deja blocate.';if(!G.atWar(s,s.me,to)&&(CZ.withMe(s,to)?.lv||0)<2)return'Se poate doar în război sau într-o criză ajunsă la presiune economică.';const a=nv(s,s.me)*(near(s.me,to)?1:clamp(nv(s,s.me)/120,.05,.8)),b=nv(s,to);if(a<4||a<b*1.2)return`Flota ta nu ajunge: ≈ ${nf(a,0)} puncte acolo, ei au ${nf(b,0)}.`;if(s.pc<6)return'Ai nevoie de 6 capital politic.';return''};
const lay=(s:GameState,by:Id,to:Id)=>{const a=nv(s,by)*(near(by,to)?1:clamp(nv(s,by)/120,.05,.8)),b=nv(s,to),p=clamp(.3+.6*a/(a+b*2+8),.3,.9);ensure(s).bl.push({by,to,m:s.m,p:+p.toFixed(3)});const wo=why(by===s.me?'Ai blocat porturile: '+N(to):'Blocada porturilor');for(const i of IDS)if(i!==by&&i!==to&&!s.C[i].dead){const t=G.trade(s,to,i);if(t>.03)addRel(s,by,i,-Math.min(12,t*80))}addRel(s,by,to,-15);why(wo);G.news(s,`Porturi blocate: ${N(to)}`,`${N(by)} ${V(by,'oprește','opresc')} navele care intră și ies.`,{big:1,war:1,me:by===s.me||to===s.me?1:0,c:by===s.me?to:by});log(s,`${N(by)} ${V(by,'blochează','blochează')} porturile: ${N(to)}`);return p};
export const block=(s:GameState,to:Id)=>{const w=blockWhy(s,to);if(w)return w;s.pc-=6;const p=lay(s,s.me,to);G.mood(s,{nat:3,ant:-2,cla:-2});return`Porturile sunt blocate. Oprești ≈ ${pc(p*100,0)} din nave.`};
export const unblock=(s:GameState,to:Id)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s),n=z.bl.length;z.bl=z.bl.filter(b=>!(b.by===s.me&&b.to===to));if(z.bl.length===n)return'Nu ții nicio blocadă acolo.';log(s,`Ai ridicat blocada: ${N(to)}`);const wo=why('Ai ridicat blocada');addRel(s,s.me,to,5);why(wo);return'Blocada s-a ridicat.'};
export const onMe=(s:GameState)=>clean(s).bl.filter(b=>b.to===s.me);
export const brkWhy=(s:GameState,by:Id)=>opNo(s,onMe(s).find(b=>b.by===by));
export const brk=(s:GameState,by:Id)=>{const w=brkWhy(s,by);if(w)return w;const x=onMe(s).find(b=>b.by===by)!;return sail(s,x,'porturile tale',()=>{const z=ensure(s);z.bl=z.bl.filter(b=>b!==x);z.cd['b'+by]=s.m+8;G.news(s,'Blocada porturilor tale a fost ruptă',`Navele intră din nou. Adversar: ${N(by)}.`,{me:1,big:1,war:1,c:by})})};
export const EN=[{n:'Fără escortă',d:'Navele comerciale merg singure.'},{n:'În zonele de risc',d:'Navele de război însoțesc convoaiele când se închide un drum.'},{n:'Permanentă',d:'Convoaie apărate pe toate drumurile lungi. Costă mult și ține flota departe.'}];
export const setEs=(s:GameState,k:number)=>{if(s.op)return'Asta decide guvernul.';k=clamp(Math.round(k),0,2);if(k&&nv(s,s.me)<3)return'Nu ai nave potrivite pentru escortă.';ensure(s).es=k;return EN[k].n+'.'};

// ---------- luna ----------
const lead=(s:GameState,i:Id):[War,Side]|null=>{for(const w of s.wars)if(!w.tru)for(const z of['a','d'] as Side[])if(w[z][0]===i)return[w,z];return null};
const ai=(s:GameState)=>{const z=ensure(s);
 for(const w of s.wars){if(w.tru||!w.a.length||!w.d.length)continue;for(const y of['a','d'] as Side[]){const i=w[y][0],e=w[y==='a'?'d':'a'][0];if(i===s.me||s.C[i].dead||s.C[e].dead)continue;const L=KS.filter(k=>ST[k].c.includes(i)&&!closed(s,k)&&(z.cd['s'+k]||0)<=s.m),weak=G.power(s,e)>G.power(s,i)*1.6;
  if(L.length){const all=i==='IRN'&&weak,k=all?1:L[0];if((!w.lim||all)&&rnd(s)<(all?w.lim?.02:.09:weak?.05:.03))shut(s,i,k,all?null:e)}
  if(w.id!==1&&!w.lim&&CO[e]&&(z.cd['b'+i]||0)<=s.m&&!z.bl.some(b=>b.by===i&&b.to===e)){const a=nv(s,i)*(near(i,e)?1:clamp(nv(s,i)/120,.05,.8));if(a>8&&a>nv(s,e)*1.8&&rnd(s)<.1)lay(s,i,e)}}
  // gruparea de pe malul yemenit intră în joc doar dacă Israelul poartă un război mare
  if(!w.lim&&[...w.a,...w.d].includes('ISR')&&s.me!=='YEM'&&!s.C.YEM.dead&&!closed(s,3)&&(z.cd.s3||0)<=s.m&&rnd(s)<.04)shut(s,'YEM',3,null)}
 // și în lipsa unui război, un gest de presiune poate opri navele câteva luni
 for(const[i,k,e,p]of[['IRN',1,'USA',.004],['YEM',3,'ISR',.006]] as [Id,number,Id,number][])if(i!==s.me&&!s.C[i].dead&&!s.C[e].dead&&rel(s,i,e)<-55&&!closed(s,k)&&(z.cd['s'+k]||0)<=s.m&&s.m>2&&rnd(s)<p)shut(s,i,k,null);
 // cine ține închis trebuie să reziste presiunii flotelor care au nevoie de drum
 for(const x of z.st.slice()){const U=users(s,x.k).filter(u=>u.i!==x.by&&!x.ok.includes(u.i)&&(x.vs==null||x.vs===u.i)),P=sum(U,u=>u.i===s.me?0:nv(s,u.i)*Math.min(1,u.x*2)*(rel(s,u.i,x.by)<20?1:.2)),h=nv(s,x.by)+20;x.p=clamp(x.p-clamp(P/h*.007,.004,.08)-(s.m-x.m>6?.012:0),0,.95);
  if(x.p<.28){free(s,x,'Flotele care aveau nevoie de drum au spart blocada.');continue}
  if(x.by!==s.me){const wl=lead(s,x.by),mad=x.vs&&(G.atWar(s,x.by,x.vs)||rel(s,x.by,x.vs)<-70);if(!wl&&!mad&&rnd(s)<.4){free(s,x,'Închiderea s-a încheiat.');continue}}
  else if(!s.op&&s.m-x.m>0){const u=U.find(u=>u.i!==s.me&&!s.C[u.i].dead&&!CZ.between(s,s.me,u.i)&&!G.atWar(s,s.me,u.i)&&!G.allies(s,s.me).has(u.i)&&G.power(s,u.i)>G.power(s,s.me)*.8);if(u&&rnd(s)<.16)CZ.start(s,u.i,s.me,'mar')}}
 for(const b of z.bl.slice()){const over=s.C[b.by].dead||s.C[b.to].dead||!G.atWar(s,b.by,b.to)&&!(CZ.between(s,b.by,b.to))||s.wars.some(w=>w.tru&&G.side(w,b.by)&&G.side(w,b.to)&&G.side(w,b.by)!==G.side(w,b.to));if(over){z.bl=z.bl.filter(q=>q!==b);G.news(s,`Porturile se redeschid: ${N(b.to)}`,'Blocada s-a încheiat.',{me:b.to===s.me||b.by===s.me?1:0,c:b.to===s.me?b.by:b.to});log(s,`Blocadă încheiată: ${N(b.to)}`)}else if(nv(s,b.by)<nv(s,b.to)*.8)b.p=clamp(b.p-.08,.2,.9)}};
export const step=(s:GameState)=>{const z=ensure(s);z.st=z.st.filter(x=>!s.C[x.by].dead&&!(x.vs&&s.C[x.vs].dead));ai(s);const L:Nums={};if(z.st.length||z.bl.length)for(const i of IDS){if(s.C[i].dead)continue;const l=lossOf(s,i),o=z.ls[i]||0,n=o+(l-o)*.6;if(n>.002)L[i]=+n.toFixed(4)}else for(const i in z.ls){const n=z.ls[i]*.4;if(n>.004)L[i]=+n.toFixed(4)}z.ls=L;
 const b=onMe(s)[0];if(b){const c=G.me(s);c.st=clamp(c.st-.3*b.p);G.mood(s,{tin:-.4,mun:-.5,ant:-.5});if(!s.op&&!s.q.length&&(z.cd.ev||0)<=s.m){s.q.push({k:'mrblo',id:b.by});z.cd.ev=s.m+9}}
 else if(!s.op&&!s.q.length&&(z.cd.ev||0)<=s.m&&(L[s.me]||0)>.06){const x=z.st.filter(x=>x.by!==s.me&&!x.ok.includes(s.me)).sort((a,b)=>expo(s,s.me)[b.k]-expo(s,s.me)[a.k])[0];if(x){s.q.push({k:'mrstr',i:x.k});z.cd.ev=s.m+12}}};

// ---------- decizii ----------
export const EVS:Record<string,Ev>={
 mrstr:(s,q)=>{const x=closed(s,q?.i);if(s.op||!x||x.by===s.me)return null;const e=expo(s,s.me)[x.k],c=askCost(s),f=G.gd(s)*.0008;return{t:`${ST[x.k].n}: navele tale nu mai trec`,b:`${N(x.by)} ${V(x.by,'ține','țin')} drumul închis. Pe aici trecea ≈ ${pc(e*100,0)} din comerțul tău pe mare.`,r:'ext',a:{pop:1,teh:0,dur:2},o:[
  ['Negociezi trecerea',askWhy(s,x.k)||`${M(c)}, ≈ ${pc(askP(s,x)*100,0)} șanse`,()=>ask(s,x.k)],
  ['Trimiți nave de escortă',`Costă ${pc(.03,2)} din PIB pe an`,()=>setEs(s,Math.max(1,clean(s).es))],
  ['Ajuți firmele să ocolească',M(f)+' acum',()=>{G.pay(s,f,'cer','Transport pe drumuri ocolite');G.mood(s,{ant:3});ensure(s).ls[s.me]=(clean(s).ls[s.me]||0)*.5;return'Firmele primesc bani pentru drumul mai lung.'}],
  ['Aștepți','Prețurile cresc cât drumul rămâne închis',()=>{G.mood(s,{ant:-2});return'Aștepți ca alții să rezolve.'}]]}},
 mrblo:(s,q)=>{const b=onMe(s).find(b=>b.by===q?.id);if(s.op||!b)return null;const f=G.gd(s)*.0012,o=opP(s,b),w=brkWhy(s,b.by);return{t:'Porturile tale sunt blocate',b:`${N(b.by)} ${V(b.by,'oprește','opresc')} ≈ ${pc(b.p*100,0)} din navele care intră și ies.`,r:'apa',a:{pop:2,teh:0,dur:1},o:[
  ...(w?[]:[['Trimiți flota să rupă blocada',`${M(opCost(s))}, 10 capital politic, ≈ ${pc(o.p*100,0)} șanse`,()=>brk(s,b.by)] as [string,string,()=>any]]),
  ['Muți marfa pe uscat',`${M(f)}, aduce înapoi o parte din comerț`,()=>{G.pay(s,f,'inf','Transport pe uscat în timpul blocadei');b.p=clamp(b.p-.12,.2,.95);return'Trenurile și camioanele preiau o parte din marfă.'}],
  ['Împarți rezervele','Oamenii primesc mai puțin, dar egal',()=>{G.mood(s,{ant:-3,mun:1,nat:2});G.me(s).st=clamp(G.me(s).st+1.5);return'Magazinele vând cu porția.'}]]}}
};

// ---------- ce vede ecranul ----------
export const view=(s:GameState)=>{const z=clean(s),E=expo(s,s.me);return{es:z.es,nv:nv(s,s.me),loss:z.ls[s.me]||0,bl:z.bl,on:onMe(s),h:z.h,sea:CO[s.me]?1:0,L:KS.map(k=>({k,...ST[k],x:closed(s,k),e:E[k]})).sort((a,b)=>(b.x?1:0)-(a.x?1:0)||b.e-a.e||b.q-a.q)}};
export const top=(s:GameState,k:number)=>users(s,k).slice(0,6);
export const holdP=(s:GameState,k:number,vs:Id|null)=>strong(s,s.me,k,vs);
export const mapL=(s:GameState)=>{const z=clean(s);return[...z.st.map(x=>({lon:ST[x.k].lon,lat:ST[x.k].lat,n:ST[x.k].n.replace(/^(Strâmtoarea|Canalul) /,''),t:`${ST[x.k].n}. Drum închis de ${N(x.by)}${x.vs?', pentru '+N(x.vs):''}`,k:'s'+x.k,p:x.p})),...z.bl.map(b=>({id:b.to,n:'Porturi blocate',t:`${N(b.to)}, de ${N(b.by)}`,k:'b'+b.to,p:b.p}))]};
