// Zăcăminte, mine, sonde, energie electrică și banii care vin din ele
import {D,IDS,clamp,sum,hash,rnd,pick,nz,nf,M,N,V,rel,addRel} from './base';
import {me,gd,news,mood,pay,earn,owe,min,resOf,atWar,bal} from './engine';
import RJ from './res.json';
import type {GameState,Id,Nums,Ev,ResDef,ResRaw,ResState,ResMine} from './types';
export const R=RJ.R as unknown as Record<Id,ResRaw>,CT=RJ.cat as unknown as Record<string,[string,string,number]>;
// n nume, u unitate, p mld. $ pe unitate, x cât costă deschiderea față de producția pe un an, t luni, z zecimale, m mediul
export const RS:Record<string,ResDef>={oil:{n:'Petrol',u:'mii de barili pe zi',ur:'mld. barili',p:.0332,x:1.5,t:26,m:1.2,d:0},gas:{n:'Gaze naturale',u:'mld. m³ pe an',ur:'mld. m³',p:.22,x:2,t:32,m:.9,d:1},coal:{n:'Cărbune',u:'mil. t pe an',ur:'mil. t',p:.075,x:1.6,t:20,m:2.2,d:1}};
const XT:Record<string,number[]>={cu:[2.8,46],au:[2.2,38],ag:[2.4,36],fe:[2.6,40],al:[2.2,30],li:[2.6,36],ni:[3,42],co:[2.6,40],re:[3.4,48],u:[2.6,40],zn:[2.4,34],pb:[2.4,34],sn:[2.2,30],mn:[2.2,30],cr:[2.2,30],pt:[2.8,44],ph:[2.2,30],k:[2.8,40],gr:[2.4,30],ti:[2.4,32],w:[2.4,32],sb:[2.4,30],sa:[1.6,16]};
for(const k in CT){const[n,u,p]=CT[k];RS[k]={n,u:u+' pe an',ur:u,p,x:XT[k][0],t:XT[k][1],m:k==='sa'?.4:1.7,d:1}}
export const RK=Object.keys(RS),CRIT=new Set<string>(['li','co','re','ni','gr','w','sb','u','pt','cu','ti']);
export const raw=(id:Id)=>R[id]||{};
// rezerva și producția de la început: [producție, rezervă, estimat]
// proiecte mari deja începute în realitate
const RIN:Record<Id,[string,number,number,string,string][]>={ROU:[['gas',8,7,'conc','Neptun Deep']],QAT:[['gas',43,9,'stat','North Field East']],TUR:[['gas',6,20,'stat','Sakarya']],MOZ:[['gas',18,30,'conc','Mozambique LNG']],UGA:[['oil',190,6,'conc','Tilenga și Kingfisher']],GIN:[['fe',60,14,'conc','Simandou']],GUY:[['oil',250,8,'conc','Uaru']],NAM:[['oil',120,40,'conc','Venus']],SAU:[['gas',15,16,'stat','Jafurah']],ARG:[['oil',250,10,'conc','Vaca Muerta']],SUR:[['oil',200,20,'conc','GranMorgu']],SEN:[['gas',3,18,'conc','GTA, faza a doua']],SRB:[],ZMB:[['cu',120,14,'conc','Lumwana']],PAK:[['cu',200,26,'conc','Reko Diq']],AUS:[['li',12,12,'conc','Pilgangoora']],NOR:[['oil',40,8,'stat','Johan Castberg, sonde noi']]};
const day=(x:number)=>x*.365/1000;// mii barili pe zi -> mld. barili pe an
export const base=(s:GameState,id:Id,k:string):number[]=>{const e=s.rx?.[id]?.[k];if(e){const b=base0(s,id,k);return[e[0]??b[0],e[1]??b[1],e[0]!=null&&e[1]!=null?0:b[2]]}return base0(s,id,k)};
const base0=(s:GameState,id:Id,k:string):number[]=>{const r=raw(id),q=resOf(s,id);if(k==='oil')return[q[0][0],r.o||0,0];if(k==='gas')return[q[1][0],r.g||0,0];if(k==='coal')return r.c?[r.c[0],r.c[1],0]:[0,0,0];const m=r.m?.[k];return m?[m[0],m[1],m[2]||0]:[0,0,0]};
export const zOf=(s:GameState):ResState=>{if(!s.rz){const c=me(s);s.rz={a:{},u:{},f:{},px:{},L:[],m0:s.m,g0:c.gdp,x:0,k:0,id:0};let v=0;for(const k of['oil','gas'])v+=base(s,s.me,k)[0]*RS[k].p;s.rz.v0=v;if(s.m<2)for(const[k,q,t,m,n]of RIN[s.me]||[])s.rz!.L.push({id:++s.rz.id,w:'mina',k,m,q,r:yr(k,q)*12,c:0,t,T:t,n})}return s.rz};
export const price=(s:GameState,k:string)=>RS[k].p*(k==='oil'?s.oil/91:s.rz?.px[k]||1);
export const prod=(s:GameState,k:string,id=s.me)=>Math.max(0,base(s,id,k)[0]*(id===s.me?1-(zOf(s).f[k]||0):1)+(id===s.me?sum((s.rz!.a[k]||[]),x=>x.q):0));
export const res=(s:GameState,k:string,id=s.me)=>Math.max(0,base(s,id,k)[1]+(id===s.me?(zOf(s).u[k]||0):0));
const yr=(k:string,q:number)=>k==='oil'?day(q):q;
export const life=(s:GameState,k:string)=>{const p=yr(k,prod(s,k)),r=res(s,k);return p>0&&r>0?r/p:null};
export const val=(s:GameState,k:string,id=s.me)=>prod(s,k,id)*price(s,k);
export const list=(s:GameState,id=s.me)=>RK.filter(k=>{const b=base(s,id,k);return b[0]>0||b[1]>0||(id===s.me&&(prod(s,k)>0||res(s,k)>0))}).sort((a,b)=>val(s,b,id)-val(s,a,id)||RK.indexOf(a)-RK.indexOf(b));
// cât mai aduc sondele vechi: producția scade, iar restul economiei crește peste ele
export const oldF=(s:GameState)=>{const z=zOf(s);if(!z.v0)return 1;const v=sum(['oil','gas'],k=>base(s,s.me,k)[0]*(1-(z.f[k]||0))*RS[k].p);return clamp(v/z.v0,0,3)*Math.pow(clamp(z.g0/gd(s),.05,4),.36)};
// banii din minele și sondele noi, % din PIB
export const revN=(s:GameState)=>{const z=s.rz;if(!z)return 0;let t=0;for(const k in z.a)for(const x of z.a[k])t+=x.q*price(s,k)*x.s;return t/gd(s)*100};
// cererile după banii puși deoparte: cresc singure când statul strânge mult
export const creep=(s:GameState)=>s.rz?.x||0;
// ---------- proiecte ----------
export const MODE:Record<string,{n:string;d:string;c:number;s:number;t:number}>={stat:{n:'Companie de stat',d:'Plătești tot, câștigi mai mult',c:1,s:.5,t:1.15},conc:{n:'Concesiune',d:'Investitorul plătește, tu iei redevența',c:.08,s:.17,t:.85}};
// mărimea unei mine noi
const WT:Nums={};export const world=(k:string)=>WT[k]??=sum(Object.keys(D),i=>k==='oil'?D[i].oil[0]:k==='gas'?D[i].gas[0]:k==='coal'?R[i]?.c?.[0]||0:R[i]?.m?.[k]?.[0]||0);
export const wsh=(s:GameState,k:string,id:Id)=>{const p=prod(s,k,id),r=raw(id),b=k==='oil'?D[id].oil[0]:k==='gas'?D[id].gas[0]:k==='coal'?r.c?.[0]||0:r.m?.[k]?.[0]||0,w=world(k)-b+p;return w>0?p/w*100:0};
export const size=(s:GameState,k:string)=>{const p=prod(s,k),r=res(s,k)-sum(zOf(s).L.filter(x=>x.k===k&&x.w==='mina'),x=>x.r||0);if(r<=0)return 0;const yrs=k==='oil'||k==='gas'?16:24,cap=gd(s)*.022/RS[k].p,cp=k==='oil'?r/yrs/.000365:r/yrs;let q=Math.min(cp-p*.6,Math.max(p*.3,cap*.35),cap,k==='sa'?Math.max(p*.5,.4):world(k)*.07);if(q*RS[k].p<gd(s)*.0004&&q*RS[k].p<.02)return 0;const e=10**(Math.floor(Math.log10(q))-1);return Math.max(0,Math.round(q/e)*e)};
export const cost=(s:GameState,k:string,m:string)=>size(s,k)*RS[k].p*RS[k].x*MODE[m].c*(1+(50-me(s).ix.adm)*.003);
export const time=(s:GameState,k:string,m:string)=>Math.round(RS[k].t*MODE[m].t*(1.25-me(s).ix.adm*.004));
export const busy=(s:GameState)=>zOf(s).L.length>=3;
export const open=(s:GameState,k:string,m:string)=>{const z=zOf(s),q=size(s,k);if(busy(s))return'Ai deja trei șantiere miniere.';if(!q)return'Zăcământul e prea mic pentru încă o exploatare.';if(z.L.some(x=>x.k===k&&x.w==='mina'))return'Se lucrează deja la acest zăcământ.';const c=cost(s,k,m),t=time(s,k,m);if(s.fund<c*.2)return`Avansul e ${M(c*.2)}. Fondul are ${M(s.fund)}.`;pay(s,c*.2,'cer','Mină sau sondă: '+RS[k].n.toLowerCase());z.L.push({id:++z.id,w:'mina',k,m,q,r:yr(k,q)*12,c:c*.8/t,t,T:t});z.ev=(z.ev||s.m)+0;
 mood(s,m==='stat'?{mun:2,nat:2,tin:RS[k].m>1.5?-3:-1}:{ant:2,mun:1,nat:-3,tin:RS[k].m>1.5?-3:-1});news(s,`${k==='oil'||k==='gas'?'Sonde noi':'Exploatare nouă'}: ${RS[k].n.toLowerCase()}`,`${MODE[m].n}. Prima producție, peste ${t} luni.`,{me:1});return'Lucrările încep. Prima producție, peste '+t+' luni.'};
export const surC=(s:GameState)=>Math.max(.004,Math.min(gd(s)*.0006,.35)*(.5+Math.min(1,D[s.me].ar/6e5)));
export const survey=(s:GameState)=>{const z=zOf(s);if(busy(s))return'Ai deja trei șantiere miniere.';if(z.L.some(x=>x.w==='prosp'))return'Geologii sunt deja pe teren.';const c=surC(s);if(s.fund<c)return`Costă ${M(c)}. Fondul are ${M(s.fund)}.`;pay(s,c,'cer','Prospecțiuni geologice');z.L.push({id:++z.id,w:'prosp',t:9,T:9,c:0});return'Geologii pleacă pe teren. Rezultatul, peste 9 luni.'};
export const stop=(s:GameState,id:number|string)=>{const z=zOf(s),i=z.L.findIndex(x=>x.id==id);if(i<0)return'';const x=z.L[i];z.L.splice(i,1);mood(s,{ant:-2,tin:x.w==='mina'?2:0});return x.w==='mina'?'Lucrările s-au oprit. Banii cheltuiți nu se mai întorc.':'Geologii se întorc acasă.'};
const found=(s:GameState)=>{const id=s.me,d=D[id],z=zOf(s),L=list(s),sz=Math.min(1.6,.5+Math.sqrt(d.ar/3e5)*.5);z.s=(z.s||0)+1;if(rnd(s)>.62*sz/(1+z.s*.12)){news(s,'Geologii se întorc fără vești mari','Câteva straturi subțiri, prea scumpe de scos.',{me:1});return}
 // vecinii și ce există deja spun ce e probabil
 const w:Nums={};for(const k of L)w[k]=(w[k]||0)+3;for(const n of d.b||[])for(const k of n in D?list(s,n):[])if(base(s,n,k)[1]>0)w[k]=(w[k]||0)+1;for(const k of['cu','li','re','zn','au','ti','ph'])w[k]=(w[k]||0)+.5;delete w.sa;
 let t=rnd(s)*sum(Object.values(w)),k='cu';for(const q in w)if((t-=w[q])<=0){k=q;break}
 const v=gd(s)*(.02+rnd(s)*.10)*Math.min(1.5,sz),r0=res(s,k),q=Math.max(r0*(.04+rnd(s)*.16),v/RS[k].p*(k==='oil'?.000365:1)*8),e=10**(Math.floor(Math.log10(q))-1),a=Math.round(q/e)*e;z.u[k]=(z.u[k]||0)+a;mood(s,{nat:2,ant:2});s.cnt.find=(s.cnt.find||0)+1;
 news(s,`Zăcământ nou: ${RS[k].n.toLowerCase()}`,`Geologii estimează ${qt(a)} ${RS[k].ur}.`,{me:1,big:1})};
export const qt=(x:number)=>x>=100?nf(x,0):x>=10?nf(x,1).replace(/,0$/,''):x>=.1?nf(x,2).replace(/,?0+$/,''):nf(x,3).replace(/,?0+$/,'');
const PXN:Record<string,string>={cu:'cuprului',au:'aurului',ag:'argintului',fe:'minereului de fier',al:'bauxitei',li:'litiului',ni:'nichelului',co:'cobaltului',re:'pământurilor rare',u:'uraniului',gas:'gazelor',coal:'cărbunelui',ph:'fosfaților',k:'potasiului',w:'wolframului',sb:'stibiului',pt:'platinei',zn:'zincului',sn:'staniului'};
// ---------- luna ----------
export const stepR=(s:GameState)=>{const z=zOf(s),c=me(s),g=gd(s);
 for(const k of RK){if(k==='oil')continue;const o=z.px[k]||1;z.px[k]=clamp(o+(1-o)*.03+nz(s)*(k==='gas'?.045:.032)*(CRIT.has(k)?1.25:1),.45,2.6)}
 if(s.m%12===7){const k=pick(s,Object.keys(PXN)),x=z.px[k];if(Math.abs(x-1)>.22)news(s,x>1?`Prețul ${PXN[k]} urcă cu ${nf((x-1)*100,0)}% peste medie`:`Prețul ${PXN[k]} scade cu ${nf((1-x)*100,0)}% sub medie`,x>1?'Minele vechi redevin interesante.':'Câteva mine din lume își trimit oamenii acasă.')}
 // epuizarea
 for(const k of RK){const q=prod(s,k);if(!q)continue;const r=res(s,k),l=r>0?r/yr(k,q):null;if(r>0)z.u[k]=(z.u[k]||0)-Math.min(r*.02,yr(k,q)/12);if(l&&l<60){const f=Math.min(.13,.7/l)/12;if(base(s,s.me,k)[0])z.f[k]=1-(1-(z.f[k]||0))*(1-f);for(const x of z.a[k]||[])x.q*=1-f}}
 // șantierele
 for(const x of z.L.slice()){x.t--;if(x.c)owe(s,x.c,'cer','Mină sau sondă: '+RS[x.k!].n.toLowerCase());if(x.w==='mina'&&x.t>3&&rnd(s)<.004+c.corr*.00012){x.t+=3;news(s,`${RS[x.k].n}: lucrările întârzie trei luni`,pick(s,['Autorizațiile stau pe un birou.','Apa a intrat în galerii.','Un utilaj așteaptă în vamă.']),{me:1})}
  if(x.t>0)continue;z.L.splice(z.L.indexOf(x),1);if(x.w==='prosp'){found(s);continue}
  const v=x.q*RS[x.k].p;(z.a[x.k]??=[]).push({q:x.q,s:MODE[x.m].s,m:x.m});c.gdp+=v*.65;c.ixb??={};c.ixb.med=(c.ixb.med||0)-RS[x.k].m*Math.min(2,.6+v/g*30);c.ub=(c.ub||0)-Math.min(.35,v/g*8);if(x.k==='oil'||x.k==='gas')c.x0-=v/g*100;s.cnt.mine=(s.cnt.mine||0)+1;mood(s,{mun:4,ant:2});
  news(s,`${RS[x.k].n}: începe producția`,`Încă ${qt(x.q)} ${RS[x.k].u}.`,{me:1,big:1})}
 // banii puși deoparte cer cheltuieli
 const b=bal(s),net=-c.db/g*100;if(net>8&&b>1.5)z.x+=Math.min(.16,(b-1.5)*.012);else if(z.x>0)z.x=Math.max(0,z.x-(b<0?.09:.02));
 if(!s.op&&!atWar(s,s.me)&&!s.q.length&&(s.cd.mina||0)<=s.m){const L=z.L.filter(x=>x.w==='mina'&&RS[x.k].m>=1.5&&x.t>6);if(L.length&&rnd(s)<.07){s.q.push({k:'mina',id:pick(s,L).id});s.cd.mina=s.m+16}}
 if(!s.op&&!s.q.length&&(s.cd.crit||0)<=s.m&&rnd(s)<.02){const L=list(s).filter(k=>CRIT.has(k)&&res(s,k)*RS[k].p>gd(s)*.03&&size(s,k)>0&&!z.L.some(x=>x.k===k));if(L.length&&!busy(s)){s.q.push({k:'crit',r:pick(s,L)});s.cd.crit=s.m+40}}
};
// ---------- decizii ----------
export const EVR:Record<string,Ev>={
mina:(s,q)=>{const x=zOf(s).L.find(x=>x.id===q.id);if(!x)return null;const n=RS[x.k!].n.toLowerCase();return{t:`Satul de lângă mină spune nu`,b:`Lucrările pentru ${n} au ajuns la marginea caselor. Localnicii au blocat drumul cu tractoarele.`,r:'eco',a:{dur:1,pop:2,teh:0},o:[['Muți traseul și plătești despăgubiri','Costă, durează cu cinci luni mai mult',()=>{const c=x.c*x.T*.12+gd(s)*.0002;pay(s,c);x.t+=5;mood(s,{fer:3,tin:3,ant:-1});return'Tractoarele au plecat. Constructorul reface planurile.'}],['Trimiți poliția','Lucrările merg mai departe',()=>{mood(s,{fer:-6,tin:-6,nat:1,ant:2});me(s).st=clamp(me(s).st-2);return'Drumul e liber. Imaginile sunt pe toate ecranele.'}],['Oprești mina','Banii cheltuiți rămân în pământ',()=>{stop(s,x.id);mood(s,{fer:4,tin:5,mun:-3,ant:-4});return'Utilajele pleacă. Satul face o petrecere.'}]]}},
crit:(s,q)=>{if(!RS[q.r])return null;const k=q.r,n=RS[k].n.toLowerCase(),L=['USA','CHN','JPN','KOR','DEU','FRA','IND','ARE'].filter(i=>i!==s.me&&!s.C[i].dead&&!atWar(s,i)&&rel(s,s.me,i)>-35).sort((a,b)=>rel(s,s.me,b)-rel(s,s.me,a)),A=L[0],B=L.find(i=>i!==A&&(i==='CHN')!==(A==='CHN'))||L[1];if(!A||!B||!size(s,k))return null;const go=(i:Id,o:Id)=>{const z=zOf(s),x=size(s,k),t=time(s,k,'conc');z.L.push({id:++z.id,w:'mina',k,m:'conc',q:x,r:yr(k,x)*12,c:0,t,T:t,i});earn(s,x*RS[k].p*.25);addRel(s,s.me,i,14);if(o)addRel(s,s.me,o,-9);s.cnt.deals++;mood(s,{ant:3,nat:-3});return`${N(i)} ${V(i,'plătește','plătesc')} avansul. ${N(o)} ${V(o,'pune','pun')} mâna pe telefon.`};
 return{t:`Doi cumpărători pentru același zăcământ`,b:`${N(A)} și ${N(B)} vor dreptul de a scoate ${n} din țara ta. Fiecare cere să fie singurul.`,r:'ext',a:{dip:0,teh:2},o:[[`Semnezi cu ${N(A)}`,`Avans ${M(size(s,k)*RS[k].p*.25)}, relații mai bune`,()=>go(A,B)],[`Semnezi cu ${N(B)}`,`Avans ${M(size(s,k)*RS[k].p*.25)}, relații mai bune`,()=>go(B,A)],['Îl păstrezi pentru tine','Fără avans, fără obligații',()=>{addRel(s,s.me,A,-4);addRel(s,s.me,B,-4);mood(s,{nat:4,ant:-2});return'Zăcământul rămâne al tău. Și rămâne în pământ.'}]]}}};
// ---------- energie electrică ----------
export const EN=[['coal','Cărbune'],['gas','Gaze'],['oil','Petrol'],['nuc','Nuclear'],['hyd','Apă'],['win','Vânt'],['sol','Soare'],['oth','Biomasă și altele']];
