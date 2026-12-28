// Trezoreria națională: împrumuturi, rambursări, tipărire de bani și încetare de plăți
import {IDS,clamp,sum,rnd,nf,M,pc,N,V,rel,addRel,why,near,dateOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as CB from './bnc';
import type {GameState,Id,Month,TreasState,TreasLoanK,TreasDefK} from './types';

const RAT=['AAA','AA','A','BBB','BB','B','CCC','D'];
const SPR=[0,.2,.5,1,2,3.5,6.5,10];
const BIG=['USA','JPN','CHN','DEU','FRA','GBR','ARE','SAU','KOR'];
const BIGS=new Set(BIG);

const EURO=new Set('AUT BEL BGR HRV CYP EST FIN FRA DEU GRC IRL ITA LVA LTU LUX MLT NLD PRT SVK SVN ESP AND MCO SMR VAT MNE XKX'.split(' '));
const USD_USE=new Set('ECU SLV PAN TLS FSM MHL PLW'.split(' '));
const CFA=new Set('BEN BFA CIV GNB MLI NER SEN TGO CMR CAF TCD COG GNQ GAB'.split(' '));
const NGH_CUR:Record<string,string>={LIE:'franc elvețian',NRU:'dolar australian',KIR:'dolar australian',TUV:'dolar australian'};
const RES:Record<string,number>={USA:1,GBR:.4,JPN:.5,CHN:.3,CHE:.4};
const CUR_N:Record<string,string>={
 USA:'dolar',CAN:'dolar canadian',AUS:'dolar australian',NZL:'dolar neozeelandez',SGP:'dolar singaporez',TWN:'dolar taiwanez',
 JPN:'yen',GBR:'liră',EGY:'liră',LBN:'liră',SYR:'liră',SDN:'liră',
 CHN:'yuan',ROU:'leu',MDA:'leu',POL:'zlot',HUN:'forint',
 CZE:'coroană',DNK:'coroană',SWE:'coroană',NOR:'coroană',ISL:'coroană',
 RUS:'rublă',BLR:'rublă',TUR:'liră turcească',BRA:'real',
 IND:'rupie',PAK:'rupie',IDN:'rupie',LKA:'rupie',NPL:'rupie',MUS:'rupie',SYC:'rupie',
 CHE:'franc elvețian',KOR:'won',PRK:'won',
 MEX:'peso',ARG:'peso',COL:'peso',CHL:'peso',PHL:'peso',URY:'peso',DOM:'peso',CUB:'peso',
 UKR:'grivnă',ZAF:'rand',ISR:'shekel',SAU:'riyal',ARE:'dirham',THA:'baht',VNM:'dong',MYS:'ringgit'
};

export const LK:Record<string,{n:string;d:string}>={
 int:{n:'Obligațiuni interne',d:'Vândute băncilor și fondurilor din țară. Dobânda e puțin mai mică, dar iau bani din economia privată.'},
 ext:{n:'Obligațiuni externe',d:'Vândute pe piețele lumii. Costul depinde de rating, iar în criză piețele se închid.'},
 tar:{n:'Împrumut de la o țară',d:'Un stat mai bogat cu relații bune îți poate împrumuta bani sub prețul pieței.'},
 fmi:{n:'Program FMI',d:'Dobândă fixă de 4% și încredere pe piețe, dar cere tăieri din buget.'}
};

export const SIZE=[.5,1,2,4];

export const DEFK:Record<string,{n:string;d:string}>={
 dob:{n:'Amâni dobânzile',d:'Amânare de șase luni. Economisești bani acum, dar dobânda pieței urcă.'},
 ext:{n:'Oprești plățile externe',d:'Creditorii externi nu mai primesc banii. Se îngheață o treime din datorie și începe negocierea.'},
 tot:{n:'Oprești toate plățile',d:'Inclusiv băncile din țară. Lovitură puternică pentru creștere și încredere.'}
};

const fin=(x:any,f=0):number=>Number.isFinite(x)?x:f;
const gdOf=(s:GameState)=>Math.max(.01,fin(G.gd(s),.05));
const yNow=(s:GameState)=>clamp(fin(G.yieldOf(s),fin(G.me(s)?.y,4)),.4,38);
const yCur=(s:GameState)=>clamp(fin(G.me(s)?.y,yNow(s)),.4,38);
const ratOf=(s:GameState)=>RAT.includes(G.rating(s))?G.rating(s):'BBB';
const ratIdx=(s:GameState)=>RAT.indexOf(ratOf(s));
const dbPct=(s:GameState)=>Math.max(0,fin(G.me(s)?.db,0))/gdOf(s)*100;
const live=(s:GameState,id?:Id):id is Id=>!!id&&id!==s.me&&!!s.C[id]&&!s.C[id].dead;
const gdpPc=(s:GameState,id:Id)=>s.C[id]&&!s.C[id].dead?Math.max(0,fin(s.C[id].gdp,0))/Math.max(.01,fin(s.C[id].pop,.01)):0;
const inWarMe=(s:GameState)=>Array.isArray(s.wars)&&s.wars.some(w=>G.inWar(s,w)&&!w.tru);
const extSk=(s:GameState)=>fin(G.min(s,'ext')?.sk,50);
const balOf=(s:GameState)=>fin(G.bal(s),0);

const tzView=(s:GameState):TreasState=>{
 const z:Partial<TreasState>=s.tz||{};
 return{
  L:Array.isArray(z.L)?z.L:[],
  id:fin(z.id,0),
  p:Array.isArray(z.p)?z.p:[],
  pi:Math.max(0,fin(z.pi,0)),
  out:fin(z.out,0),
  df:z.df||null,
  h:Array.isArray(z.h)?z.h:[],
  bh:Array.isArray(z.bh)?z.bh:[],
  rh:Array.isArray(z.rh)?z.rh:[],
  dob:fin(z.dob,0),
  ld:z.ld||null
 };
};

export const ensure=(s:GameState):TreasState=>{
 s.flags??={};
 const z:Partial<TreasState>=s.tz??={} as TreasState;
 if(!Array.isArray(z.L))z.L=[];
 if(!Number.isFinite(z.id))z.id=0;
 if(!Array.isArray(z.p))z.p=[];
 if(!Number.isFinite(z.pi))z.pi=0;
 if(!Number.isFinite(z.out))z.out=0;
 if(z.df===undefined)z.df=null;
 if(!Array.isArray(z.h))z.h=[];
 if(!Array.isArray(z.bh))z.bh=[];
 if(!Array.isArray(z.rh))z.rh=[];
 if(!Number.isFinite(z.dob))z.dob=0;
 if(z.ld===undefined)z.ld=null;
 return z as TreasState;
};

const logH=(z:TreasState,m:Month,t:string)=>{z.h.unshift({m,t});if(z.h.length>10)z.h.length=10};

export const CUR=(s:GameState)=>{
 const id=s.me;
 if(EURO.has(id))return{n:'euro',own:0,res:0};
 if(USD_USE.has(id))return{n:'dolar',own:0,res:0};
 if(CFA.has(id))return{n:'franc CFA',own:0,res:0};
 if(id in NGH_CUR)return{n:NGH_CUR[id],own:0,res:0};
 return{n:CUR_N[id]||'moneda națională',own:1,res:RES[id]||0};
};

export const sum12=(s:GameState)=>{
 const z=tzView(s),m0=s.m-12,gd=gdOf(s);
 const b=z.bh.length?sum(z.bh.filter(e=>e.m>m0),e=>Math.max(0,fin(e.x,0))):sum(z.L.filter(l=>l.m>m0),l=>Math.max(0,fin(l.x,0)));
 const r=sum(z.rh.filter(e=>e.m>m0),e=>Math.max(0,fin(e.x,0)));
 const p=sum(z.p.filter(e=>e.m>m0),e=>Math.max(0,fin(e.v,fin(e.x,0)/100*gd)));
 return{b,r,p};
};

const bond12=(s:GameState)=>{
 const z=tzView(s),m0=s.m-12;
 if(z.bh.length)return sum(z.bh.filter(e=>e.m>m0&&(e.k==='int'||e.k==='ext')),e=>Math.max(0,fin(e.x,0)));
 return sum(z.L.filter(l=>l.m>m0&&(l.k==='int'||l.k==='ext')),l=>Math.max(0,fin(l.x,0)));
};

const tarRate=(s:GameState,id:Id)=>{
 const y=yCur(s),rl=rel(s,s.me,id),wb=fin(A.W(s,id)?.b,0);
 const disc=clamp(.8+(rl-25)*.025+Math.max(0,wb)*.25+(extSk(s)-50)*.015,.5,4.5);
 return clamp(y-disc,Math.min(1.5,y*.85),Math.max(.5,y-.5));
};

export const offer=(s:GameState,k:string,p:number,id?:Id)=>{
 if(!LK[k])return{x:0,r:0,T:0,why:'Fel de împrumut necunoscut.'};
 if(s.op)return{x:0,r:0,T:0,why:'Asta decide guvernul.'};
 if(!(p>0)||!Number.isFinite(p))return{x:0,r:0,T:0,why:'Alege o sumă mai mare decât zero.'};
 const z=tzView(s),gd=gdOf(s),y=yCur(s),yn=yNow(s),rat=ratOf(s),ri=ratIdx(s),d=dbPct(s);
 const raw=gd*p/100;

 if(k==='int'||k==='ext'){
  const usedPct=bond12(s)/gd*100;
  if(usedPct+p>6+1e-6)return{x:raw,r:0,T:0,why:`Ai împrumutat deja ${pc(usedPct)} din PIB în ultimele 12 luni. Plafonul pentru obligațiuni e 6%.`};
 }

 if(k==='int'){
  const cap=gd<10?(ri>=5?1:2):ri>=6?1:ri===5?2:4;
  const r=clamp(y-.3+(p>=4?.25:p>=2?.1:0),.5,38);
  if(p>cap+1e-6)return{x:raw,r,T:60,why:`Piața internă înghite cel mult ${pc(cap,1)} din PIB odată (rating ${rat}, PIB ${M(gd)}).`};
  return{x:raw,r,T:60,why:''};
 }

 if(k==='ext'){
  const r=clamp(y+SPR[ri]+(inWarMe(s)?1.8:0),.8,38);
  if(z.df)return{x:raw,r,T:84,why:`Ai o oprire a plăților deschisă din ${dateOf(z.df.m)}.`};
  if(s.m<z.out)return{x:raw,r,T:84,why:`Piețele externe sunt închise până în ${dateOf(z.out)}.`};
  if(ri>=6)return{x:raw,r,T:84,why:`Ratingul ${rat} îți închide piețele externe.`};
  return{x:raw,r,T:84,why:''};
 }

 if(k==='tar'){
  if(!live(s,id))return{x:0,r:0,T:60,why:'Alege o țară care poate împrumuta.'};
  if(G.atWar(s,s.me,id))return{x:0,r:0,T:60,why:`${N(id)}: sunteți în război.`};
  if(s.san?.[id+'>'+s.me])return{x:0,r:0,T:60,why:`${N(id)} ${V(id,'are','au')} sancțiuni împotriva ta.`};
  const o=s.C[id],rl=rel(s,s.me,id),wb=fin(A.W(s,id)?.b,0);
  const rich=fin(o.gdp,0)>gd*1.2||gdpPc(s,id)>gdpPc(s,s.me)*1.15;
  if(!rich)return{x:0,r:0,T:60,why:`${N(id)}: economia (${M(fin(o.gdp,0))}) nu e destul de mare și nici mai bogată pe om decât a ta.`};
  if(rl<25)return{x:0,r:0,T:60,why:`Relația cu ${N(id)} e la ${nf(rl)}. Îți trebuie cel puțin 25.`};
  if(wb<-6&&rl<55)return{x:0,r:0,T:60,why:`${N(id)}: deficitul bugetar e de ${pc(-wb)} din PIB, nu poate împrumuta acum.`};
  const cap=Math.max(0,fin(o.gdp,0)*.0015),x=Math.min(raw,cap),r=tarRate(s,id);
  if(x<=1e-6)return{x:0,r,T:60,why:`${N(id)} nu are o sumă disponibilă acum.`};
  return{x,r,T:60,why:''};
 }

 if(k==='fmi'){
  const r=4;
  if((s.flags?.imf||0)>s.m)return{x:raw,r,T:36,why:`Ai deja un program FMI până în ${dateOf(s.flags.imf)}.`};
  const ok=yn>8||y>8||d>80||ri>=5;
  if(!ok)return{x:raw,r,T:36,why:`Dobânda e ${pc(yn)} (sub 8%), datoria ${pc(d,0)} (sub 80%) și ratingul ${rat}.`};
  return{x:raw,r,T:36,why:''};
 }

 return{x:0,r:0,T:0,why:'Fel de împrumut necunoscut.'};
};

export const lenders=(s:GameState)=>{
 const gd=gdOf(s),myPc=gdpPc(s,s.me),L:{i:Id;r:number;x:number;w:string}[]=[];
 for(const i of IDS){
  if(!live(s,i)||G.atWar(s,s.me,i)||s.san?.[i+'>'+s.me])continue;
  const o=s.C[i],og=fin(o.gdp,0),rl=rel(s,s.me,i);
  if(rl<25)continue;
  if(!(og>gd*1.2||gdpPc(s,i)>myPc*1.15))continue;
  const wb=fin(A.W(s,i)?.b,0);
  if(wb<-6&&rl<55)continue;
  const x=Math.min(gd*.04,og*.0015);
  if(x<gd*.001)continue;
  const r=tarRate(s,i);
  const w=wb>=1?`Excedent ${pc(wb)}, relația ${nf(rl)}`:near(s.me,i)?`Vecin, relația ${nf(rl)}`:`Relația ${nf(rl)}, PIB ${M(og)}`;
  L.push({i,r,x,w});
 }
 return L.sort((a,b)=>a.r-b.r||b.x-a.x).slice(0,10);
};

export const borrow=(s:GameState,k:string,p:number,id?:Id)=>{
 const z=ensure(s),o=offer(s,k,p,id);
 if(o.why)return o.why;
 const c=G.me(s),gd=gdOf(s);
 s.fund=fin(s.fund,0)+o.x;
 c.db=fin(c.db,0)+o.x;
 z.L.push({id:++z.id,k:k as TreasLoanK,x:o.x,r:o.r,m:s.m,T:o.T,...(k==='tar'?{i:id}:{})});
 z.bh.push({m:s.m,k:k as TreasLoanK,x:o.x});

 if(k==='int'){
  c.imp=clamp(fin(c.imp,0)-p*.08,-7,5);
  const t=`Obligațiuni interne: ${M(o.x)} la ${pc(o.r)}`;
  logH(z,s.m,t);
  G.news(s,t,'Băncile locale cumpără titlurile și au mai puțini bani pentru firme.',{me:1});
  return`Ai împrumutat ${M(o.x)} pe piața internă, cu ${pc(o.r)} pe ${o.T} de luni. Băncile locale au mai puțini bani pentru economia privată.`;
 }

 if(k==='ext'){
  const t=`Obligațiuni externe: ${M(o.x)} la ${pc(o.r)}`;
  logH(z,s.m,t);
  G.news(s,t,`Scadență în ${dateOf(s.m+o.T)}.`,{me:1,big:p>=2?1:0});
  return`Ai împrumutat ${M(o.x)} de pe piețele externe, cu ${pc(o.r)} pe ${o.T} de luni.`;
 }

 if(k==='tar'){
  const wo=why('Ai luat împrumut de la ei');
  addRel(s,s.me,id!,2);
  why(wo);
  const t=`Împrumut: ${N(id!)}, ${M(o.x)} la ${pc(o.r)}`;
  logH(z,s.m,t);
  G.news(s,t,`Scadență în ${dateOf(s.m+o.T)}.`,{me:1,c:id});
  return`${N(id!)}: ai primit ${M(o.x)} cu ${pc(o.r)} pe ${o.T} de luni.`;
 }

 if(k==='fmi'){
  s.flags.imf=s.m+o.T;
  const cutTarget=clamp(Math.max(.5,-balOf(s)*.25),.5,2);
  let cutDone=0;
  const sp=c.sp||{};
  const keys=['adm','soc','inf','cer'].filter(j=>fin(sp[j],0)>.15);
  const pool=sum(keys,j=>Math.max(0,sp[j]-.1));
  if(pool>0){
   const f=Math.min(.25,cutTarget/pool);
   for(const j of keys){
    const d=(sp[j]-.1)*f;
    sp[j]-=d;
    cutDone+=d;
   }
  }
  G.mood(s,{bug:-2.5,pen:-2.5,mun:-1.5,ant:1});
  const t=`Program FMI: ${M(o.x)} la ${pc(o.r)}`;
  logH(z,s.m,t);
  G.news(s,t,`Cere tăieri de ${pc(cutDone)} din PIB și interzice tipărirea de bani până în ${dateOf(s.flags.imf)}.`,{me:1,big:1});
  return`Ai primit ${M(o.x)} prin program FMI, cu ${pc(o.r)} pe ${o.T} de luni. Bugetul a fost tăiat cu ${pc(cutDone)} din PIB.`;
 }

 return'Împrumut înregistrat.';
};

export const repayWhy=(s:GameState,x:number)=>{
 if(s.op)return'Asta decide guvernul.';
 if(!(x>0)||!Number.isFinite(x))return'Alege o sumă mai mare decât zero.';
 const f=Math.max(0,fin(s.fund,0));
 if(x>f+1e-9)return`Fondul are doar ${M(f)}.`;
 const db=Math.max(0,fin(G.me(s)?.db,0));
 if(db<=1e-9)return'Nu mai ai datorie publică de plătit.';
 return'';
};

export const repay=(s:GameState,p:number)=>{
 const z=ensure(s),gd=gdOf(s);
 if(!(p>0)||!Number.isFinite(p))return'Alege o sumă mai mare decât zero.';
 const req=gd*p/100,w=repayWhy(s,req);
 if(w)return w;
 const c=G.me(s),x=Math.min(req,Math.max(0,fin(c.db,0)));
 s.fund=Math.max(0,fin(s.fund,0)-x);
 c.db=Math.max(0,fin(c.db,0)-x);
 z.rh.push({m:s.m,x});

 let rem=x,paidSpec=0;
 const order=z.L.slice().sort((a,b)=>fin(b.r,0)-fin(a.r,0));
 for(const l of order){
  if(rem<=1e-9)break;
  const take=Math.min(rem,Math.max(0,fin(l.x,0)));
  l.x=Math.max(0,fin(l.x,0)-take);
  rem-=take;
  paidSpec+=take;
  if(l.x<=1e-7){
   const idx=z.L.indexOf(l);
   if(idx>=0)z.L.splice(idx,1);
   if(l.k==='tar'&&live(s,l.i)){
    const wo=why('Ai rambursat împrumutul');
    addRel(s,s.me,l.i,3);
    why(wo);
    G.news(s,`Împrumut achitat anticipat: ${N(l.i)}`,'Relația crește cu 3 puncte.',{me:1,c:l.i});
   }
  }
 }

 if(p>=.5)G.mood(s,{bug:-.4*p,pen:-.4*p,ant:.5*p});
 const t=`Rambursare anticipată: ${M(x)}`;
 logH(z,s.m,t);
 if(p>=1)G.news(s,t,`Datoria a coborât la ${pc(dbPct(s),0)} din PIB.`,{me:1});
 return`Ai plătit ${M(x)}${paidSpec>1e-7?` (${M(paidSpec)} din împrumuturile cu dobânda cea mai mare)`:''}. Datoria e acum ${pc(dbPct(s),0)} din PIB.`;
};

export const printWhy=(s:GameState)=>{
 if(s.op)return'Asta decide guvernul.';
 const cur=CUR(s);
 if(!cur.own)return`Nu poți tipări ${cur.n}: nu e moneda emisă de banca ta centrală.`;
 if((s.flags?.imf||0)>s.m)return`Programul FMI interzice tipărirea de bani până în ${dateOf(s.flags.imf)}.`;
 return CB.prWhy(s);
};

export const printEff=(s:GameState,p:number)=>{
 const cur=CUR(s),z=tzView(s),c=G.me(s),gd=gdOf(s);
 if(!cur.own||!(p>0)||!Number.isFinite(p))return{x:0,inf:0};
 const x=gd*p/100;
 const recent=sum(z.p.filter(e=>e.m>s.m-24),e=>Math.max(0,fin(e.x,0)));
 const ci=Math.max(0,fin(c?.inf,0));
 const base=1.2-cur.res*.65;
 const infMul=clamp(ci<=4?1:ci<=10?1+(ci-4)*.15:1.9+(ci-10)*.12,1,6);
 const repMul=1+Math.pow(recent/2,1.35)*.5;
 return{x,inf:clamp(p*base*infMul*repMul,0,40)};
};

export const print=(s:GameState,p:number)=>{
 const z=ensure(s),w=printWhy(s);
 if(w)return w;
 if(!(p>0)||!Number.isFinite(p))return'Alege o sumă mai mare decât zero.';
 const e=printEff(s,p),c=G.me(s),cur=CUR(s);
 s.fund=fin(s.fund,0)+e.x;
 z.pi=clamp(fin(z.pi,0)+e.inf,0,60);
 z.p.push({m:s.m,x:p,v:e.x});
 G.CA.hot(s);
 c.inf=clamp(fin(c.inf,0)+e.inf*.15,-1.5,180);
 G.CA.mark(s,'Bani tipăriți');
 c.imp=clamp(fin(c.imp,0)+p*.06,-7,5);
 G.mood(s,{pen:-clamp(e.inf*.7,.5,5),bug:-clamp(e.inf*.6,.4,4.5)});
 const t=`Bani tipăriți: ${M(e.x)} (${cur.n})`;
 logH(z,s.m,t);
 G.news(s,t,`Moneda slăbește. Inflația țintă urcă cu ${nf(e.inf,1)} puncte.`,{me:1,big:p>=2||e.inf>=3?1:0});
 return`Ai tipărit ${M(e.x)} (${cur.n}). Inflația țintă urcă cu ${nf(e.inf,1)} puncte, iar pensionarii și bugetarii sunt nemulțumiți.`;
};

export const crd=(s:GameState)=>{
 const z=tzView(s),gd=gdOf(s),db=Math.max(0,fin(G.me(s)?.db,0));
 const bil=new Set(z.L.filter(l=>l.k==='tar'&&live(s,l.i)).map(l=>l.i!));
 const pool=new Set([...BIG,...bil]);
 for(const i of IDS){
  if(!live(s,i))continue;
  if(fin(G.share(s,i),0)>.03)pool.add(i);
 }
 const scored:{i:Id;w:number}[]=[];
 for(const i of pool){
  if(!live(s,i))continue;
  const sh=Math.max(0,fin(G.share(s,i),0));
  const w=(BIGS.has(i)?Math.sqrt(Math.max(10,fin(s.C[i].gdp,0)))*.025:0)+sh*8+(near(s.me,i)?.35:0)+(BIGS.has(i)&&sh>.02?.6:0)+(bil.has(i)?2:0);
  if(w>0)scored.push({i,w});
 }
 const top=scored.sort((a,b)=>b.w-a.w).slice(0,6);
 const tw=sum(top,e=>e.w),tot=z.df?Math.max(0,fin(z.df.x,0)):db*.35;
 return top.map(e=>({i:e.i,x:tw>0?tot*e.w/tw:0}));
};

export const defWhy=(s:GameState,k:string)=>{
 if(s.op)return'Asta decide guvernul.';
 if(!DEFK[k])return'Alege un fel de oprire a plăților.';
 const z=tzView(s);
 if(z.df)return`Ai deja o oprire a plăților deschisă din ${dateOf(z.df.m)} (${DEFK[z.df.k]?.n.toLowerCase()||z.df.k}).`;
 if(Math.max(0,fin(G.me(s)?.db,0))<=1e-4)return'Nu ai datorie publică de oprit.';
 if(k==='dob'&&z.dob>s.m)return`Ai amânat deja dobânzile până în ${dateOf(z.dob)}.`;
 return'';
};

export const stopPay=(s:GameState,k:string)=>{
 const z=ensure(s),w=defWhy(s,k);
 if(w)return w;
 const c=G.me(s),gd=gdOf(s),db=Math.max(0,fin(c.db,0)),cr=crd(s);
 const hitRel=(base:number,span:number,reason:string)=>{
  const wo=why(reason),mx=Math.max(...cr.map(e=>e.x),1e-6);
  for(const e of cr)addRel(s,s.me,e.i,-(base+span*(e.x/mx)));
  why(wo);
 };
 z.ld={m:s.m,k:k as TreasDefK};

 if(k==='dob'){
  const saved=Math.max(0,fin(c.ie,0)/100*gd*.5);
  s.fund=fin(s.fund,0)+saved;
  z.dob=s.m+6;
  z.out=Math.max(z.out,s.m+6);
  s.flags.def=fin(s.flags.def,0)+2.5;
  G.mood(s,{all:-1.5,ant:-3});
  hitRel(5,7,'Ai amânat plata dobânzilor');
  const t=`Dobânzi amânate șase luni: economisești ${M(saved)}`;
  logH(z,s.m,t);
  G.news(s,t,`Piețele externe se închid până în ${dateOf(z.out)}.`,{me:1,big:1});
  return`Ai amânat dobânzile șase luni și ai păstrat ${M(saved)} în fond. Dobânda pieței urcă.`;
 }

 if(k==='ext'){
  const frac=.3+rnd(s)*.1,frozen=db*frac;
  z.df={m:s.m,k:'ext',x:frozen,st:0};
  z.out=Math.max(z.out,s.m+24);
  s.flags.def=fin(s.flags.def,0)+5.5;
  c.st=clamp(fin(c.st,50)-5);
  G.mood(s,{all:-3.5,ant:-5,cla:-3});
  hitRel(10,12,'Ai oprit plățile externe');
  const t=`Plăți externe oprite: ${M(frozen)} înghețați`;
  logH(z,s.m,t);
  G.news(s,t,`${pc(frac*100,0)} din datorie intră în negociere. Piețele se închid până în ${dateOf(z.out)}.`,{me:1,big:1});
  return`Ai oprit plățile externe. ${M(frozen)} (${pc(frac*100,0)} din datorie) sunt înghețați și poți negocia o tăiere cu creditorii.`;
 }

 const frac=.55+rnd(s)*.15,frozen=db*frac;
 z.df={m:s.m,k:'tot',x:frozen,st:0};
 z.out=Math.max(z.out,s.m+36);
 s.flags.def=fin(s.flags.def,0)+8.5;
 c.st=clamp(fin(c.st,50)-11);
 G.mood(s,{all:-8,pen:-10,cla:-9,ant:-12,bug:-6});
 hitRel(16,14,'Ai oprit toate plățile la datorie');
 const t=`Toate plățile la datorie oprite: ${M(frozen)} înghețați`;
 logH(z,s.m,t);
 G.news(s,t,`Inclusiv băncile din țară. Piețele se închid până în ${dateOf(z.out)}.`,{me:1,big:1});
 return`Ai oprit toate plățile. ${M(frozen)} (${pc(frac*100,0)} din datorie) sunt înghețați; băncile interne și creșterea primesc o lovitură grea.`;
};

export const negoP=(s:GameState,h:number)=>{
 const z=tzView(s);
 if(!z.df||!(h>0)||!Number.isFinite(h))return 0;
 const c=G.me(s),cr=crd(s);
 const base=clamp(.75-h*1.18,.05,.85);
 const weak=clamp((3-fin(c?.gr,0))*.04+Math.max(0,dbPct(s)-70)*.0025,-.08,.18);
 const wait=Math.min(.28,Math.max(0,s.m-fin(z.df.m,s.m))*.015);
 const imf=(s.flags?.imf||0)>s.m?.16:0;
 const avgCr=cr.length?sum(cr,e=>rel(s,s.me,e.i))/cr.length:0;
 const maj=(live(s,'USA')?rel(s,s.me,'USA'):0)*.5+(live(s,'CHN')?rel(s,s.me,'CHN'):0)*.5;
 const relB=clamp((avgCr*.6+maj*.4)*.002,-.12,.16);
 const totPen=z.df.k==='tot'?-.06:0;
 const sk=(extSk(s)-50)*.0015;
 return clamp(base+weak+wait+imf+relB+totPen+sk,.04,.94);
};

export const nego=(s:GameState,h:number)=>{
 const z=ensure(s);
 if(s.op)return'Asta decide guvernul.';
 if(!z.df)return'Nu ai nicio negociere deschisă cu creditorii.';
 if(![.15,.3,.5].includes(h))return'Propunerea de tăiere trebuie să fie 15%, 30% sau 50%.';
 if(fin(z.df.tr,-99)>s.m)return`Poți trimite o nouă propunere din ${dateOf(z.df.tr!)}.`;
 const p=negoP(s,h);
 z.df.tr=s.m+4;
 z.df.st=fin(z.df.st,0)+1;
 if(rnd(s)<p){
  const c=G.me(s),cut=Math.min(Math.max(0,fin(c.db,0)),Math.max(0,fin(z.df.x,0))*h);
  c.db=Math.max(0,fin(c.db,0)-cut);
  const lock=Math.round(12+h*60);
  z.out=Math.max(z.out,s.m+lock);
  const cr=crd(s);
  const wo=why(h>=.5?'Tăiere mare a datoriei acceptată':'Înțelegere la restructurarea datoriei');
  for(const e of cr)addRel(s,s.me,e.i,h>=.5?-5:h<=.15?4:0);
  why(wo);
  z.df=null;
  const t=`Creditorii acceptă o tăiere de ${pc(h*100,0)}: −${M(cut)}`;
  logH(z,s.m,t);
  G.news(s,t,`Piețele externe rămân închise până în ${dateOf(z.out)}.`,{me:1,big:1});
  return`Creditorii au acceptat tăierea de ${pc(h*100,0)}. Datoria scade cu ${M(cut)}, iar piețele rămân închise până în ${dateOf(z.out)}.`;
 }
 const t=`Propunerea de ${pc(h*100,0)} a fost respinsă (șansă ${pc(p*100,0)})`;
 logH(z,s.m,t);
 return`Creditorii au respins tăierea de ${pc(h*100,0)} (șansă ${pc(p*100,0)}). Următoarea încercare e din ${dateOf(z.df.tr!)}.`;
};

export const eff=(s:GameState)=>{
 const z=tzView(s),gd=gdOf(s),cy=clamp(fin(G.me(s)?.y,4),.4,38);
 let g=0;
 if(z.ld){
  const peak=z.ld.k==='tot'?-3:z.ld.k==='ext'?-1.8:-.8;
  const fade=clamp(1-Math.max(0,s.m-fin(z.ld.m,s.m))/24,0,1);
  g=peak*fade;
 }
 if(z.df){
  const fl=z.df.k==='tot'?-1:-.5;
  if(g>fl)g=fl;
 }
 const inf=z.pi;
 const ie=sum(z.L,l=>(Math.max(0,fin(l.x,0))/gd)*(fin(l.r,cy)-cy));
 const y=clamp((z.df?(z.df.k==='tot'?2.5:1.5):0)+(z.dob>s.m?1.5:0)+clamp(z.pi*.15,0,3),0,8);
 return{g,inf,ie,y};
};

export const step=(s:GameState)=>{
 const z=ensure(s);
 for(const l of z.L.slice()){
  const rem=fin(l.m,s.m)+fin(l.T,1)-s.m+1;
  if(rem<=1||fin(l.x,0)<=1e-9){
   const idx=z.L.indexOf(l);
   if(idx>=0)z.L.splice(idx,1);
   if(l.k==='tar'&&live(s,l.i)){
    const wo=why('Ai terminat de plătit împrumutul');
    addRel(s,s.me,l.i,3);
    why(wo);
    const t=`Împrumut achitat: ${N(l.i)}`;
    logH(z,s.m,t);
    G.news(s,t,'Ultima rată a plecat. Relația crește cu 3 puncte.',{me:1,c:l.i});
   }
  }else{
   l.x=Math.max(0,fin(l.x,0)-fin(l.x,0)/rem);
  }
 }
 z.pi=Math.max(0,fin(z.pi,0)*.96);
 if(z.pi<.01)z.pi=0;
 z.p=z.p.filter(e=>e.m>s.m-24);
 z.bh=z.bh.filter(e=>e.m>s.m-12);
 z.rh=z.rh.filter(e=>e.m>s.m-12);
 if(z.out>0&&s.m>=z.out){
  z.out=0;
  logH(z,s.m,'Piețele externe s-au redeschis.');
  G.news(s,'Piețele externe se redeschid','Poți emite din nou obligațiuni în afară.',{me:1,big:1});
 }
 if((s.flags?.imf||0)>0&&s.m>=s.flags.imf){
  delete s.flags.imf;
  logH(z,s.m,'Programul FMI s-a încheiat.');
  G.news(s,'Programul FMI s-a încheiat','Restricțiile legate de program au dispărut.',{me:1,big:1});
 }
};
