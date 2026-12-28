// Cablurile submarine: pe unde trece internetul dintre continente, ruperile (accident sau sabotaj), reparațiile și ce poți face
// s.kb22={c starea fiecărui coridor,p pârghiile,nb cablurile tale noi,an anchetele,cd pauze,lg jurnal}
import {D,IDS,clamp,sum,rnd,pick,nf,pc,M,N,V,rel,addRel,devOf,dateOf} from './base';
import * as G from './engine';
import * as MR from './mare';
import type {GameState,Id,Nums,Ev,KablState,KablCut} from './types';
type Eff=Record<string,number>;
/** k cheia, n numele, d ce leagă, m mările de pe drum, x cabluri reale de pe coridor (doar ca exemple), p traseul pe glob, st strâmtorile prin care trece, L cablu lung (mai scump) */
interface Cor{k:string;n:string;d:string;m:string[];x:string[];p:[number,number][];st:number[];L?:1}
export const CR:Cor[]=[
{k:'atl',n:'Atlanticul de Nord',d:'America de Nord și Europa',m:['NS','AE'],x:['MAREA','Dunant','Grace Hopper'],p:[[-74,40],[-55,43],[-35,48],[-15,51],[-5,50]],st:[],L:1},
{k:'med',n:'Marea Mediterană',d:'Europa de Sud, Africa de Nord și Orientul Apropiat',m:['ME'],x:['MedNautilus'],p:[[-5.6,36],[3,38],[12,37],[22,35.5],[32,31.5]],st:[8]},
{k:'red',n:'Marea Roșie și Suez',d:'Europa, Golful și Asia',m:['RE'],x:['AAE-1','SEACOM','EIG'],p:[[32.3,31],[33.5,28],[37.5,21],[42,15],[43.4,12.6],[50,12]],st:[4,3]},
{k:'gol',n:'Golful Persic',d:'Țările din Golf și Oceanul Indian',m:['GU'],x:['FALCON','Gulf Bridge'],p:[[48,29.3],[51,27],[54,26],[56.3,26.5],[58.5,23.6]],st:[1]},
{k:'ind',n:'Oceanul Indian',d:'Golful, India și Asia de Sud-Est',m:['AR','BE'],x:['SEA-ME-WE 5','SEA-ME-WE 6'],p:[[58.5,23.6],[66,19],[72.8,18.9],[80,6],[92,6],[100,3],[103.8,1.3]],st:[0],L:1},
{k:'scs',n:'Marea Chinei de Sud',d:'Singapore, China, Taiwan și Japonia',m:['SC','EA'],x:['APG','SJC'],p:[[103.8,1.3],[109,8],[114.2,22.3],[120,24.5],[127,30],[139.7,35]],st:[]},
{k:'pac',n:'Pacificul',d:'America de Nord, Asia și Oceania',m:['PW','OC','EA'],x:['FASTER','Jupiter','Southern Cross'],p:[[-122.4,37.7],[-140,32],[-157.8,21.3],[-175,26],[165,32],[150,34],[140,35]],st:[],L:1},
{k:'bal',n:'Marea Baltică',d:'Țările din jurul Balticii',m:['BA'],x:['C-Lion1','BCS East-West'],p:[[10.5,54.5],[14,55],[18,56],[21,57.5],[24.9,60.2]],st:[5]},
{k:'bla',n:'Marea Neagră',d:'Balcanii, Ucraina și Caucazul',m:['BL'],x:['Caucasus Cable System'],p:[[28.6,43.2],[32,43.5],[36,43],[41.6,41.6]],st:[6]},
{k:'saf',n:'Atlanticul de Sud',d:'America de Sud, Africa și Europa',m:['SA'],x:['EllaLink','SACS'],p:[[-38.5,-3.7],[-30,5],[-20,20],[-12,33],[-9.1,38.7]],st:[],L:1},
{k:'waf',n:'Africa de Vest',d:'Coasta Atlanticului african',m:['WA'],x:['WACS','ACE','2Africa'],p:[[-9.1,38.7],[-17.4,14.7],[-13,8],[-4,5.3],[3.4,6.4],[9,2],[12,-6],[13,-15],[18.4,-33.9]],st:[],L:1},
{k:'eaf',n:'Africa de Est',d:'Coasta Oceanului Indian african',m:['CP'],x:['EASSy','SEACOM','2Africa'],p:[[18.4,-33.9],[31,-30],[35,-24],[40,-11],[39.7,-4],[45.3,2],[51,11.5],[43.4,12.6]],st:[],L:1},
{k:'car',n:'Caraibe',d:'Statele Unite, Caraibe și nordul Americii de Sud',m:['CA'],x:['ARCOS'],p:[[-80.1,26],[-77.5,21],[-72,19],[-66,18.4],[-61.5,14],[-66.9,10.6]],st:[7]}];
const SEA:Record<string,string[]>={NS:['atl'],BA:['bal'],ME:['med','red'],BL:['bla'],RE:['red'],AR:['ind','red'],GU:['gol','ind'],BE:['ind'],SC:['scs','ind'],EA:['scs','pac'],PW:['pac'],CA:['car','atl'],AE:['atl'],SA:['saf'],WA:['waf'],CP:['eaf'],OC:['pac']};
// pe unde iese internetul unei țări: o parte pe uscat (prin vecini), restul pe coridoarele mărilor ei
const DC:Record<Id,Nums>={};
export const dep=(id:Id):Nums=>{if(DC[id])return DC[id];const{s,own}=MR.seasOf(id),b=D[id].b.length,land=!b?.05:clamp(.15+b*.1+(D[id].r==='eur'?.15:0)+(own?0:.3),.2,.8),K=[...new Set(s.flatMap(x=>SEA[x]||[]))],o:Nums={};for(const k of K)o[k]=(1-land)/K.length;return DC[id]=o};
const WAR=(s:GameState,c:Cor)=>{let t=0;const on=(i:Id)=>MR.seasOf(i).s.some(x=>c.m.includes(x));for(const w of s.wars||[]){if(w.tru)continue;const a=w.a.some(on),d=w.d.some(on);if(a&&d)t+=.03;else if(a||d)t+=.003}return t};
export const PZ=[{n:'Fără pază',d:'Cablurile se păzesc singure.',c:0,f:0},{n:'Patrule și senzori',d:'Nave care urmăresc ce ancorează lângă cabluri.',c:.02,f:.25},{n:'Flotă dedicată',d:'Nave de pază și o navă proprie de reparații.',c:.05,f:.45}];
export const SAT=[{n:'Fără rezervă',d:'Totul trece prin cabluri.',c:0},{n:'Internet prin satelit, de rezervă',d:'Spitalele, băncile și armata rămân legate dacă se rupe un cablu.',c:.01}];
export const ensure=(s:GameState):KablState=>{const z:KablState=s.kb22??={c:{},p:{z:0,s:0},nb:[],an:[],cd:{},lg:[]};for(const c of CR)z.c[c.k]??={x:0,r:0,sab:0,m:0};return z};
const mine=(s:GameState,c:Cor)=>MR.seasOf(s.me).s.some(x=>c.m.includes(x));
/** riscul pe lună: accidente (ancore, cutremure) și tensiune (războaie pe mal, strâmtori închise); paza ta scade sabotajul pe coridoarele tale */
export const risk=(s:GameState,c:Cor)=>{const z=s.kb22,cl=c.st.some(k=>MR.closed(s,k))?.03:0,f=z&&!s.op&&mine(s,c)?PZ[z.p.z].f:0;return{a:.006,t:Math.min(.08,WAR(s,c)+cl)*(1-f)}};
export const red=(s:GameState,id:Id)=>id===s.me&&s.kb22?Math.min(.85,.4+s.kb22.nb.filter(b=>b.m<=s.m).length*.12):.4;
export const loss=(s:GameState,id:Id=s.me)=>{const z=s.kb22;if(!z)return 0;const d=dep(id);let t=0;for(const k in d)t+=d[k]*(z.c[k]?.x||0);return t*(1-red(s,id))*(id===s.me&&!s.op&&z.p.s?.7:1)};
const hurt=(s:GameState,id:Id)=>{const l=loss(s,id);return{g:-l*(1+devOf(id)/60)*2.2,st:-l*6}};
export const eff=(s:GameState):Eff=>{const z=s.kb22;if(!z)return{g:0};const h=hurt(s,s.me);return{g:h.g,st:h.st,exp:s.op?0:PZ[z.p.z].c+SAT[z.p.s].c}};
export const aiEff=(s:GameState,i:Id):Eff=>{const z=s.kb22;if(!z||!Object.values(z.c).some(x=>x.x))return{g:0,st:0};return hurt(s,i)};
// cine ar avea motiv: o țară în război pe coridor sau supărată pe cei de pe mal
const suspect=(s:GameState,c:Cor)=>{const on=(i:Id)=>MR.seasOf(i).s.some(x=>c.m.includes(x)),L:Id[]=[];for(const w of s.wars||[]){if(w.tru)continue;for(const i of[...w.a,...w.d])if(i!==s.me&&on(i)&&!s.C[i]?.dead&&!(w.a.includes(s.me)&&w.a.includes(i))&&!(w.d.includes(s.me)&&w.d.includes(i)))L.push(i)}if(!L.length)for(const i of IDS)if(i!==s.me&&on(i)&&!s.C[i]?.dead&&rel(s,s.me,i)<30)L.push(i);return L.length?pick(s,L):null};
const big=(s:GameState,k:string)=>(dep(s.me)[k]||0)>.04;
export const step=(s:GameState)=>{const z=ensure(s);
 for(const c of CR){const q=z.c[c.k];
  if(q.x){if(s.m>=q.r){q.x=0;q.sab=0;delete q.by;if(big(s,c.k))G.news(s,`Cablurile din ${c.n} merg din nou`,'Navele de reparații au terminat lucrul.',{me:1})}continue}
  const r=risk(s,c),u=rnd(s);if(u>=r.a+r.t)continue;
  const sab=u>=r.a?1:0,x=Math.round((sab?.35+rnd(s)*.35:.15+rnd(s)*.25)*100)/100,war=WAR(s,c)>=.03,mo=Math.round(1+rnd(s)*2+(war?2:0))*(!s.op&&z.p.z===2&&mine(s,c)?.7:1);
  q.x=x;q.r=s.m+Math.max(1,Math.round(mo));q.sab=sab;q.m=s.m;const by=sab?suspect(s,c):null;if(by)q.by=by;else delete q.by;
  z.lg.unshift({m:s.m,k:c.k,x,sab});if(z.lg.length>12)z.lg.pop();
  G.news(s,`Cabluri rupte în ${c.n}`,`≈ ${pc(x*100,0)} din capacitate pierdută. ${sab?'Nimeni nu recunoaște nimic.':'Probabil o ancoră sau o alunecare de teren pe fundul mării.'} Reparația durează ≈ ${q.r-s.m} ${q.r-s.m===1?'lună':'luni'}.`,{me:big(s,c.k)?1:0,big:big(s,c.k)?1:0});
  if(sab&&by&&big(s,c.k)&&!s.op&&!s.q.some(e=>e.k==='kbsab'))s.q.push({k:'kbsab',c:c.k,by,tr:rnd(s)<.7?1:0})}
 for(const b of z.nb)if(b.m===s.m)G.news(s,'Cablul tău nou intră în lucru',`Pe ${CR.find(c=>c.k===b.k)!.n}. Dacă se rupe ceva, traficul are pe unde să ocolească.`,{me:1});
 for(const a of z.an.filter(a=>a.m===s.m)){if(a.tr){addRel(s,s.me,a.by,-6);G.news(s,'Ancheta despre cablurile rupte',`Anchetatorii din mai multe țări spun că urmele duc spre ${N(a.by)}.`,{me:1})}else G.news(s,'Ancheta despre cablurile rupte',`Anchetatorii nu găsesc dovezi de sabotaj. Cel mai probabil a fost un accident.`,{me:1})}
 z.an=z.an.filter(a=>a.m>s.m)};
const why=(s:GameState,k:'z'|'s',i:number)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if(z.p[k]===i)return'Regula de acum.';if((z.cd[k]||0)>s.m)return'Ai schimbat-o de curând. Mai poți din '+dateOf(z.cd[k])+'.';if(s.pc<3)return'Ai nevoie de 3 capital politic.';return''};
export const setWhy=why;
export const set=(s:GameState,k:'z'|'s',i:number)=>{const w=why(s,k,i);if(w)return w;const z=ensure(s),L=k==='z'?PZ:SAT;if(!L[i])return'Varianta nu există.';s.pc-=3;z.p[k]=i;z.cd[k]=s.m+6;G.news(s,L[i].n,L[i].d,{me:1});return L[i].n+'.'};
// un cablu nou pe un coridor al tău: doi ani de lucru, apoi traficul are pe unde să ocolească
export const cost=(s:GameState,k:string)=>{const c=CR.find(x=>x.k===k);return c?(c.L?.55:.3):0};
export const buildWhy=(s:GameState,k:string)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s),c=CR.find(x=>x.k===k);if(!c||!mine(s,c))return'Țara ta nu are țărm pe acest drum.';if(z.nb.filter(b=>b.k===k).length)return'Ai deja un cablu nou aici.';if(z.nb.length>=4)return'Ai destule cabluri noi.';if(s.pc<3)return'Ai nevoie de 3 capital politic.';return''};
export const build=(s:GameState,k:string)=>{const w=buildWhy(s,k);if(w)return w;const z=ensure(s),c=CR.find(x=>x.k===k)!,x=cost(s,k);s.pc-=3;G.pay(s,x,'inf','Cablu submarin nou: '+c.n);z.nb.push({k,m:s.m+24});G.news(s,'Începe un cablu submarin nou',`Pe ${c.n}, gata în ${dateOf(s.m+24)}. Costă ${M(x)}.`,{me:1});return'Cablul e comandat.'};
export const EVS:Record<string,Ev>={
 kbsab:(s,q)=>{const c=CR.find(x=>x.k===q?.c),by=q?.by as Id;if(s.op||!c||!by||s.C[by]?.dead)return null;const l=loss(s);return{t:`Cablurile din ${c.n} au fost tăiate`,b:`Mai multe cabluri s-au rupt deodată. Serviciile bănuiesc ${N(by)}, dar dovezile nu sunt sigure. La tine, internetul spre lume a scăzut cu ≈ ${pc(l*100,0)}.`,r:'ext',a:{pop:1,teh:0,dur:2},o:[
  ['Acuzi public',`Relația cu ${N(by)} se strică. Dacă te înșeli, pierzi credibilitate`,()=>{addRel(s,s.me,by,-12);G.mood(s,{nat:2});if(!q.tr){s.pc=clamp(s.pc-3);addRel(s,s.me,by,-4);return'Peste câteva săptămâni apar semne că a fost o ancoră. Presa străină te ironizează.'}G.me(s).st=clamp(G.me(s).st+1);return`${N(by)} ${V(by,'neagă','neagă')} tot. Aliații tăi te cred.`}],
  ['Ceri o anchetă internațională','2 capital politic. Rezultatul vine în trei luni',()=>{s.pc=clamp(s.pc-2);ensure(s).an.push({m:s.m+3,by,tr:q.tr?1:0});return'Anchetatorii pornesc cu nave și scafandri.'}],
  ['Nu spui nimic','Unii te cred slab, alții prudent',()=>{G.mood(s,{nat:-1.5});return'Reparațiile merg mai departe. Subiectul se stinge.'}]]}}};
export const view=(s:GameState)=>{const z=ensure(s),d=dep(s.me);return{p:z.p,nb:z.nb,lg:z.lg,loss:loss(s),red:red(s,s.me),land:1-sum(Object.values(d)),L:CR.map(c=>{const q=z.c[c.k],r=risk(s,c);return{...c,ex:c.x,dp:d[c.k]||0,mine:mine(s,c),x:q.x,r:q.r,sab:q.sab,by:q.by,risk:1-Math.pow(1-r.a-r.t,12),ten:r.t>=.01}}).sort((a,b)=>b.dp-a.dp||(b.x?1:0)-(a.x?1:0))}};
export const mapL=(s:GameState,all:boolean)=>{const z=s.kb22;if(!z)return[];const d=dep(s.me);return CR.filter(c=>all||z.c[c.k].x).map(c=>({k:c.k,n:c.n,p:c.p,x:z.c[c.k].x,me:d[c.k]?1:0}))};
