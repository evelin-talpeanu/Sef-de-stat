// Taxele: cotele sunt reale (tax.json), încasările pe fiecare taxă sunt estimate și calibrate pe veniturile reale ale țării
import R from './tax.json';import PR from './prop.json';import {D,IDS,nf,dist,clamp,sum,devOf} from './base';
import type {Id,Mine,TaxK,TaxG,Rates,TaxNums,BldTax} from './types';
export const TL:TaxK[]=['vat','vr','exc','pit','se','sr','cit','div','wl','dut','bld'];const TC=TL.slice(0,-1);
// g = grupa din tabelul mare, m = maximul din joc, st = pasul, p = cota de la care banii încep să scadă
export const TT:Record<TaxK,{n:string;g:TaxG;m:number;st:number;p:number}>={vat:{n:'TVA standard',g:'vat',m:35,st:.5,p:42},vr:{n:'TVA redusă',g:'vat',m:35,st:.5,p:42},exc:{n:'Accize',g:'vat',m:85,st:1,p:80},pit:{n:'Impozit pe venit',g:'inc',m:75,st:.5,p:75},se:{n:'Contribuții plătite de angajat',g:'inc',m:45,st:.5,p:55},sr:{n:'Contribuții plătite de firmă',g:'inc',m:50,st:.5,p:60},cit:{n:'Impozit pe profit',g:'corp',m:50,st:.5,p:45},div:{n:'Impozit pe dividende',g:'corp',m:60,st:.5,p:55},wl:{n:'Impozit pe averile mari',g:'corp',m:5,st:.1,p:5},dut:{n:'Taxe vamale',g:'dut',m:40,st:.5,p:45},bld:{n:'Impozit pe clădiri',g:'bld',m:5,st:.05,p:2.5}};
const BS:Record<string,(q:number,e:unknown)=>number>={vat:(q)=>(.24+.17*q)*.72,vr:q=>(.24+.17*q)*.28,exc:q=>.015+.04*q,pit:q=>.06+.24*q,se:q=>.1+.24*q,sr:q=>.1+.24*q,cit:q=>.09+.04*q,div:q=>.012+.02*q,wl:()=>.5,dut:(q,e)=>e?.08:.32};
// efectul unui procent din PIB în plus: creștere, șomaj
export const GE:TaxNums={vat:.04,vr:.04,exc:.02,pit:.07,se:.06,sr:.13,cit:.14,div:.06,wl:.3,dut:.06,bld:.03},UE:Partial<TaxNums>={pit:.1,se:.1,sr:.3};
const RP:Record<TaxG,TaxK>={vat:'vat',inc:'pit',corp:'cit',dut:'dut',bld:'bld'};
export const rates=(id:Id):Rates=>{const r=R[id],o={} as Rates;TC.forEach((k,i)=>o[k]=r[i]);o.bld=PR[id][0];return o};
// regula din lege, în cuvinte; 2 = cota nu e publicată
export const rule=(id:Id)=>PR[id][3],nof=(id:Id)=>PR[id][1]===2;
export const est=(id:Id,k:TaxK)=>k==='bld'?PR[id][1]>0:!!(R[id][10]>>({vat:0,vr:1,exc:2,pit:3,se:4,sr:5,cit:6,div:7,wl:8,dut:9} as TaxNums)[k]&1);
const eff=(r:Rates,k:TaxK)=>k==='vr'?r.vr??r.vat:r[k];
const Y=(k:TaxK,r:number,P?:TaxNums)=>r*Math.exp(-((r/(P?.[k]||TT[k].p))**2)/2);
const base=(id:Id,e:unknown)=>{const q=devOf(id)/100,o={} as TaxNums;for(const k of TC)o[k]=BS[k](q,e);return o};
const raw=(b:TaxNums,r:Rates,k:TaxK,P?:TaxNums)=>b[k]*Y(k,eff(r,k),P);
// unde statul încasează greu, cotele mari se evită mai repede
const peak=(r:Rates,k:number)=>Object.fromEntries(TC.map(j=>[j,Math.max(TT[j].p*(.5+.5*Math.min(1,k)),1.25*(eff(r,j)||0))])) as TaxNums;
// Clădirile: banii de la început sunt cei raportați la OCDE (% din PIB); unde lipsesc, estimați după cotă și cât de bine încasează statul.
// B = câți bani aduce în plus un punct de cotă
const bB=(id:Id)=>(.5+1.5*(devOf(id)/100)**2),bY=(r:number,p:number)=>r*Math.exp(-((r/p)**2)/2);
const bS=(id:Id,rest:number)=>{const[r,,v]=PR[id];return r?Math.min(v<0?r*bB(id)*.6:v,rest*.3):0};
const bR=(q:BldTax,r:number,r0:number)=>{const y=bY(r,q.p),y0=bY(r0,q.p);return r<=r0?(y0?q.v*y/y0:0):q.v+q.B*(y-y0)};
const bI=(id:Id,rest:number):BldTax=>({v:bS(id,rest),B:bB(id),p:Math.max(TT.bld.p,1.25*PR[id][0])});
// componența reală a veniturilor (Banca Mondială), unde există: bunuri și servicii, venit și profit, contribuții
const WB:Partial<TaxNums>={vat:0,vr:0,exc:0,pit:1,cit:1,div:1,wl:1,se:2,sr:2};
export const start=(id:Id,re_:number,eu:unknown,rev:number)=>{const bl=bI(id,re_),rest=re_-bl.v,r=rates(id),b=base(id,eu),P=peak(r,rest*.95/sum(TC.map(k=>raw(b,r,k)))),q=Object.fromEntries(TC.map(k=>[k,raw(b,r,k,P)])) as TaxNums,t=sum(Object.values(q)),k0=clamp(rest*.95/t,.03,1.45),w:number[]|undefined=R[id][11],k={} as TaxNums;for(const k_ of TC)k[k_]=k0;
 if(w)w.forEach((p,i)=>{const L=TC.filter(j=>WB[j]===i),t=sum(L.map(j=>q[j]))*k0;if(t>.05&&p>0)for(const j of L)k[j]=k0*clamp(p/100*rev/t,.4,2)});
 let T=sum(TC.map(j=>q[j]*k[j]));if(T>rest*.97){const f=rest*.97/T;for(const j of TC)k[j]*=f;T*=f}
 return{rt:r,eu:eu?1:0,k,P,bl,ta:{vat:0,inc:0,corp:0,dut:0,bld:0},oth:rest-T}};
// Banii care nu ajung la stat. La început: TVA neîncasată în 2023, după Comisia Europeană; unde lipsește, estimare din corupție, administrație și șomaj
const GAP:Record<Id,number>={BEL:12.3,BGR:8.6,CZE:8,DNK:8.9,DEU:9.7,EST:10.3,IRL:8.3,GRC:11.4,ESP:7.6,FRA:5.6,HRV:7.7,ITA:15,CYP:3.3,LVA:5.4,LTU:15.1,HUN:7.4,MLT:24.2,NLD:7,AUT:1,POL:16,PRT:3.6,ROU:30,SVN:4.9,SVK:10.5,FIN:3,SWE:5.3,ALB:24.6,GEO:5.4,XKX:8.1};
const evF=(co:number,ad:number,un:number)=>.06+.0036*co-.0022*(ad-50)+.002*Math.max(0,un-6);
export const gapR=(id:Id)=>GAP[id]!=null;
export const ev0=(c:Mine,id:Id)=>GAP[id]!=null?GAP[id]/100:clamp(evF(c.corr0,c.ix0.adm,D[id].un),.04,.5);
export const evT=(c:Mine,id:Id)=>{const e=ev0(c,id);return clamp(e+evF(c.corr,c.ix.adm,c.un)-evF(c.corr0,c.ix0.adm,D[id].un),e*.3,.65)};
// cât de ușor scapă fiecare taxă
const EV:TaxNums={vat:1,vr:.9,cit:.9,pit:.6,se:.6,sr:.6,wl:.7,exc:.65,div:.55,dut:.35,bld:.15};
const mu=(c:Mine,k:TaxK)=>c.ev==null?1:(1-EV[k]*c.ev)/(1-EV[k]*c.e0!);
const pkS=(c:Mine)=>c.ev==null?1:clamp(1+.6*(c.e0!-c.ev),.75,1.3);
// în fiecare lună colectarea se mișcă încet spre nivelul dat de instituții
export const colStep=(c:Mine,id:Id)=>{if(c.ev==null||c.e0==null){c.e0=ev0(c,id);c.ev=c.e0}const o=c.ev;c.ev+=(evT(c,id)-c.ev)*.06;if(Math.abs(c.ev-o)>1e-7)wr(c,id)};
export const lost=(c:Mine)=>c.ev==null?0:sum(TL.map(k=>(c.tk[k]||0)*EV[k]*c.ev!/(1-EV[k]*c.ev!)));
const wr=(c:Mine,id:Id)=>{const sc=pkS(c),P0=c.tq.P,Pn=sc===1?P0:Object.fromEntries(TC.map(k=>[k,(P0?.[k]||TT[k].p)*sc])) as TaxNums;const r=c.rt,b=base(id,c.tq.eu),K=c.tq.k,A=c.tq.ta,r0=c.rt0;c.tk={} as TaxNums;c.tb={} as TaxNums;const S:Record<TaxG,number>={vat:0,inc:0,corp:0,dut:0,bld:c.tk.bld=bR(c.tq.bl,r.bld,r0.bld)*mu(c,'bld')};c.tb.bld=Math.max(.6,c.tq.bl.B)*(r.bld-r0.bld);
 for(const k of TC){const g=TT[k].g;S[g]+=c.tk[k]=K[k]*raw(b,r,k,Pn)*mu(c,k);c.tb[k]=Math.max(.75,K[k])*b[k]*(eff(r,k)-eff(r0,k))}
 for(const g in S){const n=Math.max(0,S[g as TaxG]+(A[g as TaxG]||0)),f=S[g as TaxG]>0?n/S[g as TaxG]:0;for(const k of TL)if(TT[k].g===g)c.tk[k]*=f;c.tx[g]=n;c.tb[RP[g as TaxG]]+=(A[g as TaxG]||0)-(c.tq.b0?.[g as TaxG]||0)}};
export const init=(c:Mine,id:Id,rest:number,eu:unknown,rev:number)=>{const o=start(id,rest,eu,rev);c.rt=o.rt;c.rt0={...o.rt};c.rl={...o.rt};c.tq={k:o.k,P:o.P,bl:o.bl,ta:o.ta,eu:o.eu};c.tx={oth:o.oth};wr(c,id)};
// salvări vechi: aveau doar cinci sume mari
export const ensure=(c:Mine,id:Id,eu:unknown)=>{
 // salvări dinainte de impozitul pe clădiri: banii erau în „Alte venituri", iar în cele foarte vechi împărțiți în taxele mari
 const old=!c.tq?.bl;if(c.rt&&!old)return;const v0=c.rt?c.rt0:null;const bl=bI(id,sum(Object.values(c.tx)));const F=c.tx.oth==null?['vat','inc','corp']:['oth'],A=sum(F.map(g=>Math.max(0,c.tx[g])));bl.v=Math.min(bl.v,A*(F[1]?.1:.9));if(A>0)for(const g of F){const x=bl.v*Math.max(0,c.tx[g])/A;c.tx[g]-=x;if(c.tx0)c.tx0[g]-=x}if(c.tx0)c.tx0.bld=bl.v;
 if(v0){const r=rates(id).bld;for(const q of[c.rt,c.rt0,c.rl])q.bld=r;c.tq.bl=bl;c.tq.ta.bld=0;wr(c,id);return}
 const r=rates(id),b=base(id,eu),k={} as TaxNums,ta={} as Record<TaxG,number>;for(const g of ['vat','inc','corp','dut'] as TaxG[]){const t=sum(TC.filter(j=>TT[j].g===g).map(j=>raw(b,r,j)));const x=t>.05?clamp(c.tx0[g]/t,.05,4):1;for(const j of TC)if(TT[j].g===g)k[j]=x;ta[g]=c.tx[g]-t*x}
 c.rt=r;c.rt0={...r};c.rl={...r};c.tq={k,ta,bl,eu:eu?1:0};for(const g in ta){const b=c.tx0[g]-(c.tx[g]-ta[g as TaxG]);if(Math.abs(b)>1e-6)(c.tq.b0??={})[g as TaxG]=b}wr(c,id)};
export const lim=(k:TaxK,c:Mine,eu:unknown)=>[eu?(k==='vat'?Math.min(15,c.rt0.vat):k==='vr'?Math.min(5,c.rt0.vr??5):0):0,k==='vr'?c.rt.vat:TT[k].m];
export const set=(c:Mine,id:Id,k:TaxK,v:number,eu:unknown)=>{if(!TT[k]||!Number.isFinite(v)||k==='dut'&&eu)return;const[a,b]=lim(k,c,eu);v=Math.round(clamp(v,a,Math.max(b,c.rt0[k]||0))*100)/100;if(k==='vr'&&v>=c.rt.vat)c.rt.vr=c.rt0.vr==null?null:c.rt.vat;else c.rt[k]=v;if(k==='vat'&&c.rt.vr!>v)c.rt.vr=v;wr(c,id)};
export const adj=(c:Mine,id:Id,g:TaxG,v:number)=>{c.tq.ta[g]+=v;wr(c,id)};
// povara suplimentară față de prima zi, în procente din PIB
export const brd=(c:Mine,g:TaxG)=>sum(TL.filter(k=>TT[k].g===g).map(k=>c.tb[k]));
// cotă unică pe venit: restul țărilor au tranșe, iar cifra e tranșa cea mai mare
export const FLAT='ROU BGR HUN EST BIH GEO MDA UKR ARM BOL KGZ UZB TKM TLS GTM'.split(' ');
export const NT:Record<Id,string>={USA:'Cotele sunt cele federale. Statele au și taxele lor pe vânzări, venit și profit.',CAN:'Cotele sunt cele federale. Provinciile au și taxele lor.',CHE:'Cotele pe venit și profit includ cantonul și comuna, în medie.',DEU:'Impozitul pe profit include taxa locală pe afaceri, în medie.',BRA:'În loc de TVA e cota obișnuită a taxei statelor pe mărfuri, ICMS.',IND:'Cotele pe venit și profit includ suprataxele.',SWE:'Impozitul pe venit include partea comunei.',DNK:'Impozitul pe venit include partea comunei și contribuția pentru piața muncii.',FIN:'Impozitul pe venit include partea comunei.',ISL:'Impozitul pe venit include partea comunei.',JPN:'Cotele pe venit și profit includ partea locală.',UKR:'Impozitul pe venit include contribuția militară de 5%.',SAU:'Impozitul pe profit îl plătesc firmele străine. Cele saudite plătesc zakat.',NLD:'Contribuția angajatului e inclusă în prima tranșă a impozitului pe venit.',MCO:'Impozitul pe profit îl plătesc doar firmele cu peste un sfert din afaceri în străinătate.',DOM:'Impozitul pe venit are cota anunțată pentru 2027.'};
export const rf=(x:number)=>nf(x,2).replace(/,?0+$/,'')+'%';
const NBC:Record<Id,Id[]>={};export const nbr=(id:Id,k:TaxK)=>{const q=NBC[id]??=D[id].b.length?D[id].b:IDS.filter(i=>i!==id).sort((a,b)=>dist(id,a)-dist(id,b)).slice(0,4),L=q.filter(i=>k!=='bld'||!nof(i)).map(i=>rates(i)[k]).filter((x):x is number=>x!=null);return L.length?sum(L)/L.length:null};
