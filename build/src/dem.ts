// Populația pe 17 grupe de vârstă: nașteri, decese, migrație, pensii. Pentru toate țările
import {D,IDS,clamp,sum,nf,M,pc,N,devOf,addRel,why,rel} from './base';
import * as G from './engine';
import {bon} from './stiin';
import * as FA from './fam';
import V0 from './dem.json';
import type {GameState,Id,Nums,DemState} from './types';
export const AG=['0-4','5-9','10-14','15-19','20-24','25-29','30-34','35-39','40-44','45-49','50-54','55-59','60-64','65-69','70-74','75-79','80+'];
// cum se împarte o grupă mare în cele de cinci ani: țările tinere au baza lată
const cut=(t:number,n:number,r:number)=>{const w=Array.from({length:n},(_,i)=>r**i),z=sum(w);return w.map(x=>t*x/z)};
export const start=(id:Id)=>{const v=V0[id],young=v[0],r=clamp(1-(young-16)*.0045,.86,1.03),ol=cut(v[3],3,clamp(.86-(young-15)*.005,.66,.88));let lo=.45,hi=1.25;for(let i=0;i<24;i++){const q=(lo+hi)/2;cut(v[2],8,q)[7]>ol[0]*1.22?hi=q:lo=q}const r2=(lo+hi)/2;
 return[...cut(v[0],3,clamp(1.05-(young-13)*.005,.88,1.06)),...cut(v[1],2,r),...cut(v[2],8,r2),...ol,v[4]].map(x=>Math.round(x*1e4)/1e6)};
const FW=[0,0,0,.25,1.05,1.7,1.9,1.3,.7,.1,0,0,0,0,0,0,0],MW=[.5,.4,.4,.9,2.3,2.4,1.8,1.2,.7,.5,.3,.2,.2,.15,.1,.05,.02],MZ=sum(MW);
// deces pe an, la o vârstă, după speranța de viață
const dth=(g:number,e:number)=>{const h=Math.exp((80-e)*.07*(1-g/22)),x=g===16?86:g*5+2.5;return Math.min(.35,.0000225*Math.exp(.0975*x)*h+(g===0?.001*Math.exp((80-e)*.12):0)+(g>2?.0003*Math.exp((80-e)*.09):0))};
export const vit=(id:Id)=>V0[id];
// ---------- pârghiile tale ----------
export const IMG=[{n:'Granițe închise pentru muncitori',d:'Vin doar rude și refugiați',x:-.7},{n:'Doar meserii căutate',d:'Medici, ingineri, constructori',x:-.25},{n:'Ca acum',d:'Regulile de la început',x:0},{n:'Deschis pentru muncitori',d:'Vize rapide, locuri de muncă ocupate repede',x:1}];
export const ensure=(s:GameState):DemState=>{const d:DemState=s.dm??={p:{},im:2,ra:null,rt:null,h:[],x:{},c:{}};d.p??={};for(const i of IDS)if(!d.p[i]||d.p[i].length!==17)d.p[i]=start(i);
 if(d.ra==null){const v=V0[s.me];d.ra=[v[8],v[9]];d.r0=[v[8],v[9]]}d.im??=2;d.x??={};d.h??=[];d.c??={};d.k0??=rat(s,s.me,d.r0);d.pn??=pn0(s);d.w0??=G.me(s)?wk(s,s.me):0;return d};
const P=(s:GameState,id:Id)=>s.dm?.p?.[id]||start(id);
// partea din oameni trecută de o vârstă
const over=(a:number[],y:number)=>{const g=Math.min(16,Math.floor(y/5)),f=g===16?0:(y-g*5)/5;return sum(a.slice(g+1))+a[g]*(1-f)};
export const age=(s:GameState,id:Id=s.me)=>id===s.me&&s.dm?.ra?s.dm.ra:[V0[id][8],V0[id][9]];
export const old=(s:GameState,id:Id=s.me,r=age(s,id))=>{const a=P(s,id);return(over(a,r[0])+over(a,r[1]))/2};
const kids=(a:number[])=>sum(a.slice(0,4));
export const wk=(s:GameState,id:Id=s.me,r=age(s,id))=>Math.max(.05,1-kids(P(s,id))-old(s,id,r));   // 20 de ani până la pensie
export const rat=(s:GameState,id:Id=s.me,r=age(s,id))=>old(s,id,r)/wk(s,id,r);
const pn0=(s:GameState)=>{const c=G.me(s),q=clamp(.22+old(s,s.me)*1.9,.2,.72);return Math.round((c.sp0?.soc||8)*q*1000)/1000};
export const med=(s:GameState,id:Id=s.me)=>{const a=P(s,id);let t=0;for(let g=0;g<17;g++){if(t+a[g]>=.5)return g*5+(.5-t)/a[g]*5;t+=a[g]}return 80};
export const tfr=(s:GameState,id:Id=s.me)=>{const t0=V0[id][5],y=s.m/12,lim=t0>2.1?1.95:Math.max(1.05,Math.min(t0,1.6));let t=lim+(t0-lim)*Math.exp(-y*.035);
 if(id===s.me){const c=G.me(s),d=s.dm||{};t*=1+clamp((c.ix.soc-c.ix0.soc)*.0025+(c.ix.edu-c.ix0.edu)*.001-(c.un-D[id].un)*.006-Math.max(0,c.inf-9)*.002,-.15,.1)+clamp((d as Partial<DemState>).fb||0,-.2,.3)+clamp(s.f8?FA.birth(s):0,-.15,.3)}return Math.max(.6,t)};
export const life=(s:GameState,id:Id=s.me)=>{const e=V0[id][6]+s.m/12*(V0[id][6]<72?.18:.1);return id===s.me?clamp(e+(G.me(s).ix.san-G.me(s).ix0.san)*.06+bon(s,'life'),45,92):clamp(e,45,91)};
// migrația, la mia de locuitori pe an
export const mig=(s:GameState,id:Id=s.me)=>{const m0=V0[id][7],c=s.C[id],ex=s.dm?.x?.[id]||0,war=(s.wars||[]).some(w=>w.d.includes(id)&&!w.tru&&!w.lim);let m=m0*Math.exp(-s.m/12*.03)-(war?4:0)+ex+clamp((c.st-45)*.02,-1.5,0)*(devOf(id)<60?1:.5);
 if(id===s.me){const z=G.me(s),q=IMG[s.dm?.im??2].x,pull=clamp((devOf(id)-40)*.05,0,3)+Math.max(0,m0)*.45;m+=clamp((z.gr-z.pot)*.22-(z.un-D[id].un)*.35+(z.lib-z.lib0)*.03,-4,4)+q*pull*1.6+(G.DI?.ret(s)||0)}return clamp(m,-45,45)};
// oameni care fug: tot ce adaugi se stinge în vreo doi ani
export const flee=(s:GameState,id:Id,x:number)=>{const d=ensure(s);d.x[id]=Math.round(clamp((d.x[id]||0)+x,-40,40)*100)/100};
// cine moare sau pleacă, pe grupe de vârstă. x = milioane de oameni
const KW:Record<string,number[]>={sol:[0,0,0,.6,3,3,2.4,1.8,1.1,.6,.2,.05,0,0,0,0,0],fam:[7,2,1,.6,.6,.6,.6,.7,.8,1,1.3,1.7,2.3,3.2,4.5,6,8],ref:[1.7,1.7,1.5,1.1,1,1.2,1.3,1.2,1,.8,.7,.6,.6,.5,.4,.3,.2],all:Array(17).fill(1)};
const take=(s:GameState,id:Id,x:number,k:string)=>{const d=s.dm,c=s.C[id],a=d?.p?.[id];if(!c||!(x>0))return null;const y=Math.min(x,c.pop*.6);if(!a){c.pop=Math.max(.0005,c.pop-y);return null}const w=KW[k]||KW.all,t=a.reduce((x,v,g)=>x+v*w[g],0)||1,o=a.map((v,g)=>Math.min(v*.85,y/c.pop*v*w[g]/t)),z=sum(o),n=1-z;d.p[id]=a.map((v,g)=>Math.round((v-o[g])/n*1e6)/1e6);const L=o.map(v=>v*c.pop);c.pop=Math.max(.0005,c.pop*n);return L};
export const hit=(s:GameState,id:Id,x:number,k='all')=>{take(s,id,x,k)};
export const move=(s:GameState,from:Id,to:Id|null|undefined,x:number,k='all')=>{const L=take(s,from,x,k),c=to&&s.C[to],a=to&&s.dm?.p?.[to];if(!c||c.dead)return;const y=L?sum(L):Math.min(x,s.C[from].pop);if(L&&a){const N0=c.pop+y;s.dm!.p[to]=a.map((v,g)=>Math.round((v*c.pop+L[g])/N0*1e6)/1e6)}c.pop+=y};
// oamenii de 20 la 39 de ani, față de început: din ei vin soldații
export const men=(s:GameState,id:Id=s.me)=>{const a=P(s,id),b=start(id),q=(x:number[])=>x[4]+x[5]+x[6]+x[7];return clamp(q(a)*s.C[id].pop/Math.max(1e-6,q(b)*D[id].pop),.05,2)};
export const young=(s:GameState,id:Id=s.me)=>{const a=P(s,id);return(a[4]+a[5]+a[6]+a[7])*s.C[id].pop};
const run=(s:GameState,d:DemState,id:Id)=>{const a=d.p[id],e=life(s,id),t=tfr(s,id),m=mig(s,id)/1000,n=new Array(17);let z=0;const b=sum(a,(x:number,g?:number)=>0);let br=0;for(let g=3;g<10;g++)br+=a[g]*FW[g];br=br*.488*t/35/12;
 for(let g=0;g<17;g++){const q=dth(g,e)/12;let x=a[g]*(1-q)+m/12*MW[g]/MZ;const out=g<16?a[g]/60:0,inn=g?a[g-1]/60:br;x+=inn-out;n[g]=Math.max(.00001,x);z+=n[g]}
 for(let g=0;g<17;g++)n[g]=Math.round(n[g]/z*1e6)/1e6;d.p[id]=n;return clamp(z,.97,1.03)};
// cum arată țara peste niște ani dacă totul merge ca acum
export const proj=(s:GameState,y:number)=>{const d={...ensure(s)};d.p={[s.me]:d.p[s.me].slice()};const q={...s,dm:d};let pop=G.me(s).pop;for(let i=0;i<y*12;i++){pop*=run(q,d,s.me);q.m++}return{a:d.p[s.me],pop,med:med(q),tfr:tfr(q),life:life(q),old:old(q),wk:wk(q),kids:kids(d.p[s.me])}};
export const step=(s:GameState)=>{const d=ensure(s);for(const id of IDS){const c=s.C[id];if(c.dead)continue;const z=run(s,d,id);c.pop*=z;if(id===s.me)d.z=Math.round((z-1)*12e4)/100;if(d.x[id]){d.x[id]=Math.round(d.x[id]*93)/100;if(Math.abs(d.x[id])<.05)delete d.x[id]}}
 // războaiele mari scot oamenii din casă
 if(!s.o8)for(const w of s.wars||[]){if(w.tru||w.lim)continue;for(const id of w.d.slice(0,1)){if(s.C[id].dead||(s.m-(w.m0||0))>30)continue;const nb=(D[id].b||[]).filter(j=>!s.C[j].dead&&!w.a.includes(j)).sort((x,y)=>devOf(y)-devOf(x)).slice(0,3);if(!nb.length)continue;flee(s,id,-1.6);const o=s.C[id].pop*.0016/12*14;for(const j of nb)flee(s,j,Math.min(1.5,o/nb.length/Math.max(.05,s.C[j].pop)*1000*.12))}}
 // pensiile: când sunt mai mulți pensionari la un om care muncește, costul urcă singur
 const c=G.me(s),r=rat(s),k=d.kl??r;d.kl=Math.round(r*1e5)/1e5;const x=clamp(d.pn!*(r-k)/Math.max(.1,d.k0!),-.4,.4);if(Math.abs(x)>1e-6){c.sp.soc=Math.max(.2,c.sp.soc+x);c.sp0.soc=Math.max(.2,c.sp0.soc+x);d.px=(d.px||0)+x}
 if(d.rt){const g=d.rt;for(const i of[0,1])d.ra![i]=Math.round((g.a[i]+(g.b[i]-g.a[i])*clamp((s.m-g.m)/g.t,0,1))*100)/100;if(s.m>=g.m+g.t)d.rt=null}
 if(s.m%12===0){d.h.push([Math.round(c.pop*1000)/1000,Math.round(med(s)*10)/10,Math.round(1/r*100)/100]);if(d.h.length>60)d.h.shift()}};
// forța de muncă ține economia: contează schimbarea față de început, nu nivelul
export const eff=(s:GameState)=>{const d=s.dm;if(!d?.p?.[s.me])return{g:0};const z=G.me(s),w=wk(s);const t=Math.log(w/(d.w0||w))*100/Math.max(1,(s.m+6)/12);const im=IMG[d.im].x*clamp((devOf(s.me)-40)*.004,0,.18);return{g:clamp(t*.35,-.6,.6)+im}};
// ---------- vârsta de pensionare ----------
export const raWhy=(s:GameState,b:number[])=>{const d=s.dm;if(s.op)return'Asta decide guvernul.';if(!d)return'Încă nu.';if(d.rt)return`Vârsta se schimbă deja, până la ${nf(d.rt.b[0],1).replace(',0','')} de ani.`;if((d.c.ra||0)>s.m)return'Ai schimbat-o de curând. Mai așteaptă '+(d.c.ra-s.m)+' luni.';if(b[0]<55||b[1]<50||b[0]>70||b[1]>70)return'Prea departe de ce există în lume.';if(Math.abs(b[0]-d.ra![0])<.1&&Math.abs(b[1]-d.ra![1])<.1)return'E vârsta de acum.';const k=raC(s,b);return s.pc<k?`Ai nevoie de ${k} capital politic.`:''};
export const raC=(s:GameState,b:number[])=>{const a=s.dm!.ra!,u=(b[0]+b[1]-a[0]-a[1])/2;return Math.round(u>0?6+u*4:3)};
export const raEff=(s:GameState,b:number[])=>{const d=s.dm!,x=d.pn!*(rat(s,s.me,b)-rat(s))/Math.max(.1,d.k0!);return{x,w:(wk(s,s.me,b)-wk(s))*G.me(s).pop,y:Math.max(1,Math.abs(b[0]-d.ra![0]),Math.abs(b[1]-d.ra![1]))*2}};
export const setRa=(s:GameState,b:number[])=>{const w=raWhy(s,b);if(w)return w;const d=ensure(s),k=raC(s,b),e=raEff(s,b),u=(b[0]+b[1]-d.ra![0]-d.ra![1])/2;s.pc-=k;d.rt={a:d.ra!.slice(),b:b.slice(),m:s.m,t:Math.round(e.y*12)};d.c.ra=s.m+30;G.mood(s,u>0?{mun:-3.2*u,pen:-1.2*u,bug:-1.8*u,tin:-.8*u,ant:1.2*u}:{mun:-2.4*u,pen:-1.4*u,bug:-1.4*u,ant:.9*u});
 G.news(s,`Vârsta de pensionare ${u>0?'crește':'scade'} treptat`,`Bărbați ${yr(b[0])}, femei ${yr(b[1])}, în ${Math.round(e.y)} ani.`,{me:1,big:1});return`Vârsta ajunge la ${yr(b[0])} pentru bărbați și ${yr(b[1])} pentru femei, treptat, în ${Math.round(e.y)} ani.`};
export const yr=(x:number)=>{const a=Math.floor(x+.01),m=Math.round((x-a)*12);return a+' de ani'+(m>0?` și ${m===1?'o lună':m+' luni'}`:'')};
// ---------- cine poate veni ----------
export const imWhy=(s:GameState,k:number)=>{if(s.op)return'Asta decide guvernul.';const d=s.dm!;if(d.im===k)return'Regula de acum.';if((d.c.im||0)>s.m)return'Ai schimbat regula de curând. Mai așteaptă '+(d.c.im-s.m)+' luni.';return s.pc<4?'Ai nevoie de 4 capital politic.':''};
export const setIm=(s:GameState,k:number)=>{const w=imWhy(s,k);if(w)return w;const d=ensure(s),u=IMG[k].x-IMG[d.im].x;s.pc-=4;d.im=k;d.c.im=s.m+9;G.mood(s,{nat:-5*u,ant:3.5*u,mun:-1.8*u,tin:1*u});return`${IMG[k].n}. Efectul se vede în câteva luni.`};
export const view=(s:GameState)=>{const d=ensure(s),a=d.p[s.me],c=G.me(s),r=rat(s);return{a,pop:c.pop,med:med(s),tfr:tfr(s),life:life(s),mig:mig(s),old:old(s),wk:wk(s),kids:kids(a),r,per:1/r,z:d.z||0,ra:d.ra,rt:d.rt,pn:Math.max(0,d.pn!+(d.px||0)),px:d.px||0,im:d.im,h:d.h}};
