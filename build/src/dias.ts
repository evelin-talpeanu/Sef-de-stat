// Diaspora: cei plecați, banii trimiși acasă și votul din străinătate. Pentru toate țările
// s.di21={d stocul plecaților (mil.),d0 la pornire,k mii $ pe an trimiși de un plecat,e0 emigrarea de la pornire,a încrederea diasporei în guvern,t legătura cu țara,p pârghiile,cd pauze,h istoric,r12 banii de acum 12 luni}
import {D,IDS,clamp,sum,nf,M,pc,N,devOf} from './base';
import * as G from './engine';
import * as PO from './dem';
import type {GameState,Id,Nums,DiaState} from './types';
type Eff=Record<string,number>;
// ≈ oameni născuți în țară care trăiesc în alta (milioane) și ≈ banii primiți din afară (% din PIB). Valori rotunjite, după ordinul de mărime din datele ONU și ale Băncii Mondiale; toate sunt estimări
const K0:Record<string,[number,number]>={ROU:[3.9,2.6],MDA:[1.1,13],UKR:[6.1,7.5],POL:[4.8,1],BGR:[1.6,2.5],SRB:[1,7],BIH:[1.7,9],ALB:[1.2,9],MKD:[.7,3],HRV:[.9,6],MNE:[.15,10],LTU:[.6,1.3],LVA:[.4,1.5],GEO:[.85,13],ARM:[1,9],AZE:[1.2,2.5],KAZ:[4.2,.2],UZB:[2,15],TJK:[1,45],KGZ:[.8,25],RUS:[10.8,.4],BLR:[1.5,1.5],IND:[18,3.4],PAK:[6.3,8],BGD:[7.4,5],NPL:[2.2,24],LKA:[1.9,6],PHL:[6.1,9],IDN:[4.6,.8],VNM:[3.4,3.5],CHN:[10,.1],MEX:[11.2,4.2],GTM:[1.4,19],SLV:[1.6,24],HND:[1,26],NIC:[.7,25],HTI:[1.8,20],DOM:[1.6,10],JAM:[1.1,20],COL:[3,2.8],VEN:[6,2],ECU:[1.1,4],PER:[1.5,1.5],EGY:[3.6,6],MAR:[3.3,8],TUN:[.9,6],DZA:[1.9,1],LBN:[.85,28],JOR:[.8,10],NGA:[1.7,4],GHA:[1,5],SEN:[.7,10],GMB:[.15,25],TUR:[3.3,.1],GRC:[1,.3],PRT:[2.1,1.6],ITA:[3.2,.4],ESP:[1.6,.7],DEU:[3.9,.4],GBR:[4.7,.1],IRL:[.8,.1],AFG:[5.9,4]};
// unde se votează deja ușor din străinătate
const V3=['ROU','ITA','DEU','ESP','CHE','AUT','POL','GBR','USA','FRA','PRT','MDA'];
export const RET=[{n:'Fără program',d:'Cine vrea se întoarce singur.',x:0,c:0},{n:'Informare și consulate',d:'Ghiduri, oficii de muncă la consulate, diplome recunoscute mai repede.',x:.0004,c:.03},{n:'Ajutor la întoarcere',d:'Bani de început, chirie pe șase luni, locuri de muncă anunțate în afară.',x:.001,c:.08},{n:'Întoarcere cu scutiri de impozit',d:'Cinci ani fără impozit pe salariu pentru cine revine.',x:.0019,c:.16}];
export const VOT=[{n:'Doar la ambasade',d:'Câteva secții, cozi lungi.',x:.1,c:0},{n:'Secții în orașele mari',d:'Unde trăiesc mulți dintre ai tăi.',x:.22,c:0},{n:'Secții peste tot, trei zile',d:'Mai mulți voluntari și mai multe buletine.',x:.32,c:.01},{n:'Și vot prin corespondență',d:'Plicul pleacă de acasă, prin poștă.',x:.42,c:.015}];
export const TAX=[{n:'Fără taxă',d:'Banii ajung întregi.',x:0,f:1},{n:'1% din fiecare transfer',d:'Bani puțini pentru buget, supărare mare.',x:.01,f:.97},{n:'3% din fiecare transfer',d:'O parte din bani trec pe la rude, fără bancă.',x:.03,f:.88}];
const own=(id:Id,pop:number)=>{const k=K0[id];if(k)return k[0];const m0=PO.vit(id)[7],dv=devOf(id);return Math.round(pop*clamp(2.5-m0*.9+Math.max(0,55-dv)*.03,.3,25)/100*1e3)/1e3};
const kOf=(id:Id,st:number)=>{const k=K0[id],g=D[id].gdp;if(k)return st>0?k[1]/100*g/st:0;const dv=devOf(id);return 2.5*clamp((70-dv)/40,.1,1.2)*Math.min(1,.12*g/Math.max(.001,st*2.5))};
export const ensure=(s:GameState):DiaState=>{const z:DiaState=s.di21??={d:{},d0:{},k:{},e0:{},a:0,t:1,p:{r:0,v:V3.includes(s.me)?3:1,x:0},cd:{},h:[],r12:0};
 for(const id of IDS){if(z.d[id]==null){const c=s.C[id],st=own(id,c?.pop||D[id].pop);z.d[id]=st;z.d0[id]=st;z.k[id]=Math.round(kOf(id,st)*1e4)/1e4;z.e0[id]=Math.max(0,-PO.vit(id)[7])}}
 if(!z.a){const c=G.me(s);z.a=Math.round(clamp(40+(c.lib-50)*.25-(c.corr-40)*.2,15,75));z.a0=z.a;z.v0=z.p.v}z.a0??=z.a;z.v0??=z.p.v;return z};
// salariile din țările gazdă cresc cam ca PIB-ul nominal al lumii; o lume în criză trimite mai puțin
const host=(s:GameState)=>clamp(1+(s.wg||0)*.04,.8,1.1)*Math.pow(1.035,s.m/12);
// banii trimiși acasă pe an (mld. $)
export const rem=(s:GameState,id:Id=s.me)=>{const z=s.di21;if(!z||z.d[id]==null)return 0;const b=z.d[id]*z.k[id]*host(s);return id===s.me?b*z.t*TAX[z.p.x].f:b};
export const remP=(s:GameState,id:Id=s.me)=>rem(s,id)/Math.max(.01,s.C[id].gdp)*100;
const rem0=(s:GameState,id:Id)=>{const z=s.di21!;return z.d0[id]*z.k[id]/Math.max(.01,D[id].gdp)*100};
// cei care revin prin program, la mie de locuitori pe an: dem.ts îi pune în migrație
export const ret=(s:GameState)=>{const z=s.di21;if(!z||s.op)return 0;return z.d[s.me]*RET[z.p.r].x*12/Math.max(.01,G.me(s).pop)*1000};
export const step=(s:GameState)=>{const z=ensure(s);
 for(const id of IDS){const c=s.C[id];if(!c||c.dead)continue;const m=PO.mig(s,id),P=c.pop;let d=z.d[id];
  if(m<0)d+=-m/1000*P/12*.9;else d-=Math.min(d*.0008,m/1000*P/12*.25);
  if(id===s.me&&!s.op)d-=d*RET[z.p.r].x;
  z.d[id]=Math.round(Math.max(0,d*(1-.0007))*1e5)/1e5}
 const c=G.me(s),p=z.p,tg=clamp(40+(c.lib-50)*.25-(c.corr-40)*.2+(G.app(s)-45)*.3+(p.v-z.v0!)*3+p.r*2-p.x*9,5,90);z.a=Math.round((z.a+(tg-z.a)*.05)*100)/100;
 const tt=clamp(1+(p.v-z.v0!)*.04+p.r*.03+(z.a-z.a0!)*.003-p.x*.04,.6,1.15);z.t=Math.round((z.t+(tt-z.t)*.02)*1e4)/1e4;
 const r=rem(s);if(s.m%12===0){z.h.push([s.m,Math.round(z.d[s.me]*1e3)/1e3,Math.round(r*100)/100]);if(z.h.length>40)z.h.shift();if(z.r12&&r<z.r12*.92)G.news(s,'Mai puțini bani de la cei plecați',`≈ ${M(r)} pe an, față de ${M(z.r12)} acum un an.`,{me:1});z.r12=r}};
export const eff=(s:GameState):Eff=>{const z=s.di21;if(!z)return{g:0};const dl=remP(s)-rem0(s,s.me),c=G.me(s),em=Math.max(0,-PO.mig(s)),tx=rem(s)/(TAX[z.p.x].f||1)*TAX[z.p.x].x/Math.max(.01,c.gdp)*100;
 return{g:clamp(dl*.05,-.6,.6)-clamp((em-z.e0[s.me])*.02,-.15,.25),inf:clamp(dl*.03,-.3,.4),rev:clamp(dl*.08,-.6,.6)+tx,exp:s.op?0:RET[z.p.r].c+VOT[z.p.v].c-VOT[z.v0??z.p.v].c}};
export const aiEff=(s:GameState,i:Id):Eff=>{const z=s.di21;if(!z||z.d[i]==null)return{g:0,st:0};return{g:clamp((remP(s,i)-rem0(s,i))*.05,-.6,.6),st:0}};
// cât din voturile exprimate vin din afară și cum votează
export const dv=(s:GameState)=>{const z=s.di21;if(!z)return 0;const c=G.me(s),w=z.d[s.me]*.85,h=c.pop*.78,to=VOT[z.p.v].x;return w*to/Math.max(.001,w*to+h*.52)};
export const poll=(s:GameState,base:number)=>{const z=s.di21;if(!z||s.op||!G.isEl(s))return 0;return dv(s)*(z.a-base)};
const why=(s:GameState,k:string,i:number)=>{if(s.op)return'Asta decide guvernul.';const z=ensure(s);if((z.p as Nums)[k]===i)return'Regula de acum.';if((z.cd[k]||0)>s.m)return'Ai schimbat-o de curând. Mai poți din '+G.dateOf(z.cd[k])+'.';if(s.pc<4)return'Ai nevoie de 4 capital politic.';return''};
export const setWhy=why;
export const set=(s:GameState,k:'r'|'v'|'x',i:number)=>{const w=why(s,k,i);if(w)return w;const z=ensure(s),L=k==='r'?RET:k==='v'?VOT:TAX;if(!L[i])return'Varianta nu există.';const o=z.p[k];s.pc-=4;z.p[k]=i;z.cd[k]=s.m+6;
 if(k==='x')G.mood(s,{all:(o-i)*.6});if(k==='v'&&G.isEl(s)){const u=i-o;for(const p of s.par||[])if(!p.me)p.rel=clamp(p.rel+(p.gov?1:-1.5)*u)}
 G.news(s,L[i].n,L[i].d,{me:1});return L[i].n+'.'};
export const view=(s:GameState)=>{const z=ensure(s),c=G.me(s),m=PO.mig(s),T=IDS.filter(i=>i!==s.me&&!s.C[i]?.dead).map(i=>({i,n:z.d[i],r:remP(s,i)}));
 return{st:z.d[s.me],st0:z.d0[s.me],sh:z.d[s.me]/(c.pop+z.d[s.me])*100,rem:rem(s),rp:remP(s),rp0:rem0(s,s.me),est:!K0[s.me],mig:m,out:Math.max(0,-m)/1000*c.pop*1e6,a:z.a,t:z.t,p:z.p,dv:dv(s)*100,el:G.isEl(s),h:z.h,top:T.sort((a,b)=>b.n-a.n).slice(0,8),topR:T.filter(x=>x.r>0).sort((a,b)=>b.r-a.r).slice(0,8)}};
