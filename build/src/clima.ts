// MODUL clima.js
// Clima, emisiile, politicile de mediu și dezastrele naturale
import {winter} from './atom';
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as TN from './tran';
import * as A from './ai';
import * as X from './cons';
import {bon} from './stiin';
import type {GameState,Id,Nums,Choice,Ev,ClimaPolK,ClimaEv,ClimaState} from './types';
interface KdDef{n:string;pl:string;cyc:number;geo:number;dur:number|number[];cl:number;dm:number;dd:number}
interface Basin{k:string;mo:number[];x0:number[];y0:number[];x1:number[];y1:number[];curve:number;c:string}
interface PromDef{n:string;cut:number;eu:number;isl:number;m:Nums;mo:number}
interface PolView{n:string;d:string;lv:number;to:number|null;t:number;cost:number;rev:number;ef:string;next:string}

const r1=(x:number)=>Math.round((+x||0)*10)/10,r3=(x:number)=>Math.round((+x||0)*1000)/1000;
const alive=(s:GameState,id:Id)=>!!(D[id]&&s.C[id]&&!s.C[id].dead);
const llLonLat=(id:Id):[number,number]=>{const q=D[id]?.ll;return q?[r3(q[1]),r3(q[0])]:[0,0]};

// ---------- politici de climă ----------
export const POL={
  co2:{n:'Preț pe carbon',lv:4,bt:3,cost:[0,0,0,0],rev:[0,.18,.38,.60],inf:[0,.08,.22,.42],cut:[0,.07,.16,.26],
    d:'Taxează emisiile industriale; aduce bani la buget, dar scumpește ușor viața.',
    ef:['Fără taxă pe carbon','Emisii −7%, venit +0,18% din PIB','Emisii −16%, venit +0,38% din PIB','Emisii −26%, venit +0,60% din PIB']},
  pad:{n:'Împăduriri',lv:4,bt:6,cost:[0,.06,.14,.25],sink:[0,.03,.07,.12],
    d:'Pădurile noi absorb CO₂ și reduc daunele la inundații și incendii.',
    ef:['Fără program nou','Emisii −3%, daune inundații −8%','Emisii −7%, daune inundații −16%','Emisii −12%, daune inundații −25%']},
  dig:{n:'Diguri și canale',lv:4,bt:8,cost:[0,.08,.19,.34],prot:[0,.20,.38,.54],
    d:'Apără orașele și câmpiile de inundații, uragane și taifunuri.',
    ef:['Apărare de bază','Daune apă și furtuni −20%','Daune apă și furtuni −38%','Daune apă și furtuni −54%']},
  iri:{n:'Irigații',lv:4,bt:6,cost:[0,.07,.16,.29],prot:[0,.22,.42,.60],
    d:'Apără recolta în anii secetoși și pe caniculă.',
    ef:['Rețea existentă','Pierderi recoltă −22%','Pierderi recoltă −42%','Pierderi recoltă −60%']},
  alr:{n:'Avertizare și pompieri',lv:4,bt:5,cost:[0,.06,.15,.28],prot:[0,.22,.42,.60],fire:[0,.18,.34,.48],
    d:'Radare meteo, evacuări rapide și echipaje pentru incendii, caniculă și viscol.',
    ef:['Capacitate obișnuită','Victime −22%, incendii −18%','Victime −42%, incendii −34%','Victime −60%, incendii −48%']},
};
const POL_K=Object.keys(POL) as ClimaPolK[];

// ---------- tipuri de dezastre ----------
export const KD:Record<string,KdDef>={
  uragan:{n:'Uragan',pl:'Uragane',cyc:1,geo:1,dur:1,cl:1,dm:.90,dd:180},
  taifun:{n:'Taifun',pl:'Taifunuri',cyc:1,geo:1,dur:1,cl:1,dm:.90,dd:200},
  seceta:{n:'Secetă',pl:'Secete',cyc:0,geo:0,dur:[3,9],cl:1,dm:.38,dd:12},
  incendii:{n:'Incendii',pl:'Incendii',cyc:0,geo:0,dur:1,cl:1,dm:.34,dd:45},
  inund:{n:'Inundații',pl:'Inundații',cyc:0,geo:0,dur:1,cl:1,dm:.55,dd:110},
  canicula:{n:'Caniculă',pl:'Valuri de căldură',cyc:0,geo:0,dur:1,cl:1,dm:.22,dd:140},
  viscol:{n:'Viscol',pl:'Viscol',cyc:0,geo:0,dur:1,cl:1,dm:.24,dd:35},
  cutremur:{n:'Cutremur',pl:'Cutremure',cyc:0,geo:1,dur:1,cl:0,dm:1.15,dd:420},
  eruptie:{n:'Erupție',pl:'Erupții vulcanice',cyc:0,geo:1,dur:1,cl:0,dm:.62,dd:95},
};

// nume neutre, scurte și inventate pentru cicloane
const CYC_N=['Alen','Bora','Ciro','Dina','Enor','Fala','Gori','Hena','Ivor','Juna','Kelo','Luma','Miro','Nera','Odin','Pala','Reno','Sila','Taro','Ula','Vero','Zina','Aroa','Beni','Cora','Daro','Elin','Firo','Gala','Haro','Ines','Jaro','Kira','Leno','Mala','Niko','Orma','Piro','Rila','Sora'];

// bazine reale pentru cicloane tropicale (luni 0..11)
const BASINS:Basin[]=[
  {k:'uragan',mo:[5,6,7,8,9,10],x0:[-50,-28],y0:[11,18],x1:[-94,-64],y1:[23,36],curve:2.4,
    c:'USA MEX CUB HTI DOM JAM BHS BRB TTO ATG DMA GRD KNA LCA VCT BLZ HND NIC GTM COL VEN CAN'},
  {k:'taifun',mo:[4,5,6,7,8,9,10],x0:[130,148],y0:[8,17],x1:[108,139],y1:[19,36],curve:2.0,
    c:'PHL TWN JPN CHN VNM KOR KHM LAO THA'},
  {k:'uragan',mo:[3,4,5,8,9,10,11],x0:[60,91],y0:[8,14],x1:[66,93],y1:[18,24],curve:1.2,
    c:'IND BGD MMR LKA PAK OMN YEM IRN'},
  {k:'uragan',mo:[10,11,0,1,2,3],x0:[56,78],y0:[-17,-11],x1:[33,54],y1:[-26,-19],curve:-1.8,
    c:'MDG MOZ MUS COM TZA MWI ZAF SYC'},
  {k:'uragan',mo:[10,11,0,1,2,3],x0:[120,162],y0:[-16,-10],x1:[114,168],y1:[-28,-19],curve:-1.6,
    c:'AUS FJI VUT SLB PNG NZL IDN TLS WSM TON'},
];

const FAULT=new Set('JPN IDN PHL CHL PER MEX TUR GRC ITA ROU IRN PAK AFG NPL IND CHN TWN USA ECU COL GTM SLV CRI NIC HTI DOM MAR DZA NZL MMR UZB KGZ TJK ARM GEO AZE SYR LBN ISR PNG FJI VUT'.split(' '));
const VOLC=new Set('IDN PHL JPN ISL ITA USA MEX GTM NIC CRI ECU COL CHL PER PNG VUT SLB NZL ETH COD TZA RUS KHM TON'.split(' '));
const ISLANDS=new Set('MDV FJI VUT SLB WSM TON KIR TUV NRU PLW FSM MHL BRB BHS JAM HTI DOM ATG DMA GRD KNA LCA VCT TTO CPV STP SYC MUS COM TLS SGP MLT CYP ISL MDG LKA PHL IDN'.split(' '));
const FOOD_EXP:Nums={USA:1.5,BRA:1.4,ARG:.8,UKR:.9,RUS:1.0,FRA:.7,CAN:.7,AUS:.6,IND:.9,THA:.6,VNM:.5,KAZ:.4};
const FOOD_W=sum(Object.values(FOOD_EXP));
const DROUGHT_CORE='ESP PRT ITA GRC ROU BGR HUN SRB UKR TUR MAR DZA TUN EGY ETH KEN SOM SDN TZA MLI NER BFA TCD ZAF ZWE ZMB BWA NAM AGO MOZ IND PAK AFG IRN IRQ SYR KAZ UZB USA MEX BRA ARG URY CHL PER AUS'.split(' ');
const FLOOD_CORE='IND BGD PAK NPL CHN VNM THA IDN PHL MMR KHM DEU FRA ITA ROU HUN POL UKR ESP GBR AUT CZE SRB BGR BIH USA BRA COL PER ARG MEX NGA SDN SSD ETH KEN MOZ COD GHA CMR'.split(' ');
const FIRE_N='USA CAN MEX ESP PRT FRA ITA GRC TUR HRV MNE ALB BGR ROU CYP DZA MAR TUN LBY ISR LBN SYR RUS KAZ UKR CHN KOR JPN'.split(' ');
const FIRE_S='AUS BRA ARG CHL BOL PRY ZAF NAM BWA AGO ZMB MOZ MDG IDN'.split(' ');
const PROM_K:Record<string,PromDef>={
  none:{n:'Fără țintă nouă',cut:0,eu:-3,isl:-5,m:{tin:-3,ant:1.5},mo:12},
  modest:{n:'Reducere moderată (−15%)',cut:.15,eu:4,isl:5,m:{tin:2.5,ant:-.5},mo:60},
  mare:{n:'Reducere ambițioasă (−30%)',cut:.30,eu:8,isl:11,m:{tin:5,ant:-2,mun:-1},mo:60},
};

// emisii aproximative de pornire (2025, Mt CO₂ pe an)
const EM0:Nums={
  CHN:12000,USA:4900,IND:3100,RUS:1800,JPN:960,IRN:820,IDN:730,SAU:680,DEU:580,KOR:570,
  CAN:540,BRA:490,MEX:470,TUR:450,ZAF:430,AUS:390,VNM:370,GBR:300,ITA:290,POL:280,
  FRA:270,MYS:270,TWN:260,THA:260,EGY:250,KAZ:240,ARE:230,ESP:220,PAK:210,ARG:190,
  IRQ:185,DZA:175,PHL:165,UKR:140,NGA:130,NLD:125,UZB:125,BGD:120,QAT:110,KWT:105,
  COL:100,CZE:90,OMN:88,BEL:85,CHL:85,MAR:72,ROU:70,ISR:62,AUT:60,PER:60,
  SGP:55,GRC:52,SRB:45,HUN:44,NOR:40,BGR:39,PRT:38,SWE:35,CHE:34,IRL:34,
  FIN:32,NZL:32,SVK:30,DNK:26,HRV:18,SVN:13,LTU:13,EST:10,MDA:9,LVA:7,
};

// ---------- acces sigur, fără efecte secundare ----------
const polLv=(s:GameState,k:ClimaPolK)=>{
  const v=s.cl?.p?.[k];
  if(v!=null)return clamp(Math.round(v),0,3);
  return k==='co2'&&G.U.inEU(s)?1:0;
};
const baseCo2=(s:GameState)=>s.cl?.c0!=null?s.cl.c0:(G.U.inEU(s)?1:0);

// mix electric citit pur (folosește X.elec când s.con există deja)
const elecG=(s:GameState)=>{
  if(s.con){const e=X.elec(s);return e?.g||null}
  const r=G.Z.raw(s.me)?.e;
  return r?[0,r[1]||0,r[2]||0,r[3]||0,r[4]||0,r[5]||0,r[6]||0,r[7]||0,r[8]||0]:null;
};
const elecCo2=(g:number[]|null)=>g?(g[1]||0)*.92+(g[2]||0)*.41+(g[3]||0)*.72+(g[8]||0)*.08:0;

// producție cărbune/petrol citită pur, fără să modifice s.rz
const rawProd=(s:GameState,k:string)=>{
  const id=s.me,r=G.Z.raw(id);
  let b=0;
  if(k==='oil')b=s.C[id]?.oil?.[0]??D[id].oil[0];
  else if(k==='coal')b=r?.c?.[0]||0;
  const ex=s.rx?.[id]?.[k];
  if(ex&&ex[0]!=null)b=ex[0];
  const z=s.rz;
  if(!z)return Math.max(0,b);
  return Math.max(0,b*(1-(z.f?.[k]||0))+sum(z.a?.[k]||[],x=>x.q));
};
const baseProd=(k_id_s:[GameState,string])=>{
  const[s,k]=k_id_s,id=s.me,r=G.Z.raw(id);
  if(k==='oil')return D[id].oil[0]||0;
  if(k==='coal')return r?.c?.[0]||0;
  return 0;
};

// emisii Mt CO₂ pe an (PURE)
export const em=(s:GameState,id:Id=s.me)=>{
  if(!alive(s,id))return 0;
  const c=s.C[id],d=D[id],dev=devOf(id);
  const gdp=Math.max(.01,c.gdp),gd0=Math.max(.01,c.gd0||d.gdp||gdp);
  const b0=EM0[id]!=null?EM0[id]:gdp*clamp(.45-dev*.0032,.12,.42);
  const ratio=Math.pow(clamp(gdp/gd0,.1,20),.72);
  const yrs=Math.max(0,s.m/12);
  const rate=clamp(.006+Math.max(0,dev-30)*.00038+(s.bl?.UE?.includes(id)?.005:0),.003,.045);
  let e=b0*ratio*Math.pow(1-rate,yrs);
  if(id===s.me){
    // diferența din mixul electric
    const r0=G.Z.raw(id)?.e;
    if(r0){
      const e0=elecCo2([0,r0[1]||0,r0[2]||0,r0[3]||0,r0[4]||0,r0[5]||0,r0[6]||0,r0[7]||0,r0[8]||0]);
      const e1=elecCo2(elecG(s));
      e+=clamp(e1-e0,-b0*.65,b0*1.4);
    }
    // diferența din producția de cărbune și petrol
    const dc=(rawProd(s,'coal')-baseProd([s,'coal']))*.18;
    const doil=(rawProd(s,'oil')-baseProd([s,'oil']))*.012;
    e+=clamp(dc+doil,-b0*.25,b0*.4);
    // politicile climatice ale jucătorului
    const co2=polLv(s,'co2'),c0=baseCo2(s),pad=polLv(s,'pad');
    const cFac=(1-POL.co2.cut[co2])/(1-POL.co2.cut[c0]);
    e*=cFac*(1-POL.pad.sink[pad])*(1-bon(s,'co2')*.01);
    if(s.t11)e*=TN.emM(s);
    e=Math.max(b0*.12,e);
  }
  return r3(Math.max(.001,e));
};

const worldEm=(s:GameState)=>r1(sum(IDS,id=>em(s,id)));

// ---------- stare ----------
export const ensure=(s:GameState):ClimaState=>{
  const eu=G.U.inEU(s);
  if(!s.cl){
    const per=36+hash((s.seed||1)+s.me+'en')*48;
    const t0=1.45;
    s.cl={
      t:t0,tb:t0,en:0,
      enP:r3(hash((s.seed||1)+'ep')*Math.PI*2),
      enW:r3(2*Math.PI/per),
      th:[t0],ly:Math.floor(s.m/12),
      id:0,a:[],h:[],
      p:{co2:eu?1:0,pad:0,dig:0,iri:0,alr:0},
      c0:eu?1:0,pt:{},
      pr:null,pm:-1,
      f:1,w0:0,sn:{},sc:{},ln:-3,m0:s.m,
    };
  }
  const cl=s.cl;
  if(cl.t==null)cl.t=1.45;
  if(cl.tb==null)cl.tb=cl.t;
  if(cl.en==null)cl.en=0;
  if(cl.enP==null)cl.enP=0;
  if(!cl.enW)cl.enW=.131;
  if(!Array.isArray(cl.th)||!cl.th.length)cl.th=[r3(cl.t)];
  if(cl.ly==null)cl.ly=Math.floor(s.m/12);
  if(cl.id==null)cl.id=0;
  if(!Array.isArray(cl.a))cl.a=[];
  if(!Array.isArray(cl.h))cl.h=[];
  if(!cl.p)cl.p={co2:eu?1:0,pad:0,dig:0,iri:0,alr:0};
  for(const k of POL_K)if(cl.p[k]==null)cl.p[k]=k==='co2'&&eu?1:0;
  if(cl.c0==null)cl.c0=eu?1:0;
  if(!cl.pt)cl.pt={};
  if(cl.pr===undefined)cl.pr=null;
  if(cl.pm==null)cl.pm=-1;
  if(!cl.sn)cl.sn={};
  if(!cl.sc)cl.sc={};
  if(cl.ln==null)cl.ln=-3;
  if(!cl.w0)cl.w0=Math.max(10000,worldEm(s));
  if(cl.f==null)cl.f=foodP(s);
  return cl;
};

// ---------- recoltă și prețul mondial la mâncare (PURE) ----------
export const yieldF=(s:GameState,id:Id=s.me)=>{
  if(!alive(s,id))return 1;
  const lat=Math.abs(D[id].ll?.[0]||30);
  const t=s.cl?.t??1.45;
  const warm=t-1.45;
  // la latitudini înalte încălzirea ușoară ajută puțin; în zonele calde taie din recoltă
  let y=1;
  if(lat>48)y+=clamp(warm*.045,-.02,.05)-(warm>.8?(warm-.8)*.04:0);
  else if(lat<32)y-=Math.max(0,warm)*.065;
  else y-=Math.max(0,warm)*.035;
  const act=s.cl?.a||[];
  for(const ev of act){
    if(ev.k!=='seceta'||!ev.c?.includes(id))continue;
    let pen=.10+(ev.s||1)*.085;
    if(id===s.me){
      const iri=polLv(s,'iri');
      const extra=clamp((s.con?.d?.iri||0)/2500,.0,.08);
      pen*=(1-POL.iri.prot[iri]-extra);
    }
    y-=pen;
  }
  if(id===s.me)y+=bon(s,'food')*.01;
  if(s.nu?.ash)y*=1-winter(s).h/100;
  return r3(clamp(y,.2,1.17));
};

export const foodP=(s:GameState)=>{
  let tot=0;
  for(const id in FOOD_EXP){
    const w=FOOD_EXP[id];
    tot+=w*(alive(s,id)?yieldF(s,id):1);
  }
  const avg=tot/FOOD_W;
  return r3(clamp(1+(1-avg)*2.2+(s.o8?.wp||0),.8,2.4));
};

// ---------- politici ----------
const polPc=(k:string,cur:number,l:number)=>l>cur?(k==='co2'?6:4):2;

export const setWhy=(s:GameState,k:string,l:number)=>{
  if(s.op)return'Asta decide guvernul.';
  if(!POL[k as ClimaPolK])return'Politică necunoscută.';
  if(!Number.isInteger(l)||l<0||l>3)return'Nivel invalid.';
  if(k==='co2'&&l===0&&G.U.inEU(s))return'În Uniunea Europeană, prețul pe carbon nu poate scădea sub nivelul 1.';
  const cur=polLv(s,k as ClimaPolK),pend=s.cl?.pt?.[k as ClimaPolK];
  if(pend&&pend.to===l)return'Schimbarea e deja în lucru.';
  if(!pend&&cur===l)return'Politica e deja la acest nivel.';
  const cs=polPc(k,cur,l);
  if(s.pc<cs)return`Ai nevoie de ${cs} capital politic.`;
  return'';
};

export const set=(s:GameState,k:string,l:number)=>{
  const whyNo=setWhy(s,k,l);
  if(whyNo)return whyNo;
  const cl=ensure(s),P=POL[k as ClimaPolK],cur=polLv(s,k as ClimaPolK),cs=polPc(k,cur,l);
  s.pc-=cs;
  if(l>cur){
    const t=clamp(P.bt*(l-cur),2,14);
    cl.pt[k as ClimaPolK]={to:l,t};
    if(k==='co2')G.mood(s,{ant:-1.2*(l-cur),mun:-.9*(l-cur),tin:1.2*(l-cur)});
    else G.mood(s,{tin:.8*(l-cur),cla:.6*(l-cur),fer:k==='iri'?1.8*(l-cur):k==='pad'?.5*(l-cur):0});
    if(l>=2||k==='co2')G.news(s,`${P.n}: plan de trecere la nivelul ${l}`,`Intră în vigoare în ${t} luni. ${P.ef[l]}.`,{me:1});
    return`Ai aprobat ${P.n.toLowerCase()} la nivelul ${l}. Se aplică în ${t} luni (${cs} capital politic).`;
  }
  delete cl.pt[k as ClimaPolK];
  cl.p[k as ClimaPolK]=l;
  if(k==='co2')G.mood(s,{ant:1*(cur-l),mun:.7*(cur-l),tin:-1.4*(cur-l)});
  else G.mood(s,{tin:-.7*(cur-l),fer:k==='iri'?-1.5*(cur-l):0});
  return`Ai coborât ${P.n.toLowerCase()} la nivelul ${l}. ${P.ef[l]}.`;
};

// ---------- summit și promisiuni ----------
export const promiseWhy=(s:GameState,k:string)=>{
  if(s.op)return'Asta decide guvernul.';
  if(!PROM_K[k])return'Opțiune necunoscută.';
  const pr=s.cl?.pr;
  if(pr&&s.m<pr.m)return'Ai deja o țintă activă până în '+dateOf(pr.m)+'.';
  return'';
};

const relGroups=(s:GameState,euD:number,islD:number,reason:string)=>{
  const o=why(reason);
  for(const id of s.bl?.UE||[])if(id!==s.me&&alive(s,id))addRel(s,s.me,id,euD);
  for(const id of ISLANDS)if(id!==s.me&&alive(s,id)&&!(s.bl?.UE||[]).includes(id))addRel(s,s.me,id,islD);
  why(o);
};

export const promise=(s:GameState,k:string)=>{
  const whyNo=promiseWhy(s,k);
  if(whyNo)return whyNo;
  const cl=ensure(s),P=PROM_K[k],base=em(s,s.me),goal=r3(base*(1-P.cut));
  cl.pr={k,b:base,goal,s0:s.m,m:s.m+P.mo};
  relGroups(s,P.eu,P.isl,'Summit climatic: '+P.n.toLowerCase());
  G.mood(s,P.m);
  if(k==='none'){
    G.news(s,`${N(s.me)}: fără țintă climatică nouă la summit`,`Emisiile sunt acum de ${nf(base,1)} Mt CO₂ pe an.`,{me:1});
    return`Nu ai asumat o țintă de reducere. Emisiile actuale: ${nf(base,1)} Mt CO₂ pe an.`;
  }
  G.news(s,`${N(s.me)}: țintă climatică de ${nf(goal,1)} Mt CO₂`,`Reducere de ${pc(P.cut*100,0)} față de ${nf(base,1)} Mt până în ${dateOf(cl.pr.m)}.`,{me:1,big:1});
  return`Ai promis să aduci emisiile la ${nf(goal,1)} Mt CO₂ pe an până în ${dateOf(cl.pr.m)} (acum: ${nf(base,1)} Mt).`;
};

// ---------- ajutor acasă și în lume ----------
export const aidCost=(s:GameState,ev:ClimaEv|number|string,l:number)=>{
  const u=G.unit(s),e=typeof ev==='object'?ev:s.cl?.a?.find(x=>x.id==ev);
  const mult=[0,2,5,10][l]||0;
  const cur=e?.aid||0;
  const prev=[0,2,5,10][cur]||0;
  return r3(Math.max(0,(mult-prev)*u));
};

export const aidWhy=(s:GameState,ev:ClimaEv|number|string,l:number)=>{
  if(s.op)return'Asta decide guvernul.';
  const e=typeof ev==='object'?ev:s.cl?.a?.find(x=>x.id==ev);
  if(!e)return'Dezastrul nu mai e activ.';
  if(!e.c?.includes(s.me))return'Țara ta nu e lovită de acest dezastru.';
  if(![1,2,3].includes(l))return'Nivel de ajutor invalid.';
  if((e.aid||0)>=l)return'Ai acordat deja un ajutor cel puțin la acest nivel.';
  const pcNeed=[0,0,2,4][l];
  if(s.pc<pcNeed)return`Ai nevoie de ${pcNeed} capital politic.`;
  return'';
};

export const aid=(s:GameState,ev:ClimaEv|number|string,l:number)=>{
  const whyNo=aidWhy(s,ev,l);
  if(whyNo)return whyNo;
  const cl=ensure(s),e=(typeof ev==='object'?ev:cl.a.find(x=>x.id==ev))!;
  const cost=aidCost(s,e,l),pcNeed=[0,0,2,4][l];
  s.pc-=pcNeed;
  G.pay(s,cost,'soc','Ajutor: '+KD[e.k].n.toLowerCase());
  e.aid=l;
  const c=G.me(s);
  c.st=clamp(c.st+[0,1.5,3.2,5.5][l]);
  if(cl.sc[s.me]){
    const keep=[1,.65,.35,.15][l];
    cl.sc[s.me].g=r3(cl.sc[s.me].g*keep);
    cl.sc[s.me].st=r3(cl.sc[s.me].st*keep);
  }
  G.mood(s,{all:[0,1.2,2.8,4.5][l],fer:e.k==='seceta'?l*1.5:0});
  return`Ai alocat ${M(cost)} pentru intervenție și refacere după ${KD[e.k].n.toLowerCase()}.`;
};

export const sendWhy=(s:GameState,evId:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  const e=s.cl?.a?.find(x=>x.id==evId);
  if(!e)return'Dezastrul nu mai e activ.';
  const t=e.c?.find(id=>id!==s.me&&alive(s,id));
  if(!t)return'Nu e afectată nicio altă țară.';
  if(G.atWar(s,s.me,t))return'Sunteți în război.';
  if(s.cl?.sn?.[evId])return'Ai trimis deja ajutor pentru acest dezastru.';
  return'';
};

export const send=(s:GameState,evId:number|string)=>{
  const whyNo=sendWhy(s,evId);
  if(whyNo)return whyNo;
  const cl=ensure(s),e=cl.a.find(x=>x.id==evId)!;
  const t=e.c.find(id=>id!==s.me&&alive(s,id))!;
  const x=r3(G.unit(s));
  cl.sn[evId]=1;
  if(rel(s,s.me,t)<-40&&rnd(s)<.3){
    return`${N(t)} ${V(t,'refuză','refuză')} oferta de ajutor. Relația e la ${nf(rel(s,s.me,t))}.`;
  }
  G.pay(s,x,'adm','Ajutor umanitar: '+N(t));
  const o=why('Ajutor după dezastru');
  addRel(s,s.me,t,6);
  why(o);
  s.C[t].st=clamp(s.C[t].st+1.5);
  G.news(s,`${N(s.me)}: ajutor umanitar pentru ${N(t)}`,`Pachetul de ${M(x)} sprijină refacerea după ${KD[e.k].n.toLowerCase()}.`,{me:1,c:t});
  return`Ai trimis ${M(x)} ca ajutor pentru ${N(t)}. Relația a crescut cu 6 puncte.`;
};

// ---------- efecte ----------
export const eff=(s:GameState)=>{
  const co2=polLv(s,'co2'),c0=baseCo2(s);
  const rev=r3(POL.co2.rev[co2]);
  const exp=r3(POL.pad.cost[polLv(s,'pad')]+POL.dig.cost[polLv(s,'dig')]+POL.iri.cost[polLv(s,'iri')]+POL.alr.cost[polLv(s,'alr')]);
  const fd=foodP(s)-1;
  const isExp=FOOD_EXP[s.me]!=null;
  const foodInf=fd*(isExp?.35:.9+Math.max(0,65-devOf(s.me))*.015);
  const inf=r3((POL.co2.inf[co2]-POL.co2.inf[c0])+foodInf);
  const sc=s.cl?.sc?.[s.me];
  const g=r3(sc?.g||0);
  const st=r3(sc?.st||0);
  const m:Nums={};
  const dCo2=co2-c0;
  if(dCo2!==0){
    const sgn=dCo2>0?1:-1;
    const f=Math.abs(POL.co2.inf[co2]-POL.co2.inf[c0])*4;
    m.ant=r3(-sgn*f*1.4);
    m.mun=r3(-sgn*f*1.1);
    m.tin=r3(sgn*f*.9);
  }
  if(fd>.12)m.mun=r3((m.mun||0)-fd*2.2);
  return{g,st,inf,rev,exp,m};
};

export const aiEff=(s:GameState,id:Id)=>{
  if(!alive(s,id))return{g:0,st:0};
  const sc=s.cl?.sc?.[id];
  if(!sc)return{g:0,st:0};
  return{g:r3(sc.g||0),st:r3(sc.st||0)};
};

// ---------- generare dezastre ----------
const pickAlive=(s:GameState,L:Id[])=>{
  const q=L.filter(id=>alive(s,id));
  return q.length?pick(s,q):null;
};

const addScar=(cl:ClimaState,id:Id,gD:number,stD:number,mo:number)=>{
  const e=cl.sc[id]??={g:0,st:0,t:0};
  e.g=r3(clamp(e.g+gD,-3.5,0));
  e.st=r3(clamp(e.st+stD,-10,0));
  e.t=Math.max(e.t,mo);
};

const buildTrack=(s:GameState,b:Basin):[number,number][]=>{
  const x0=b.x0[0]+rnd(s)*(b.x0[1]-b.x0[0]);
  const y0=b.y0[0]+rnd(s)*(b.y0[1]-b.y0[0]);
  const x1=b.x1[0]+rnd(s)*(b.x1[1]-b.x1[0]);
  const y1=b.y1[0]+rnd(s)*(b.y1[1]-b.y1[0]);
  const pts:[number,number][]=[];
  for(let i=0;i<=5;i++){
    const f=i/5;
    const lon=x0+(x1-x0)*f;
    const lat=y0+(y1-y0)*f+Math.sin(f*Math.PI)*b.curve;
    pts.push([r3(clamp(lon,-180,180)),r3(clamp(lat,-75,75))]);
  }
  return pts;
};

const nearTrack=(id:Id,pts:[number,number][],maxDeg:number)=>{
  const ll=D[id]?.ll;if(!ll)return 0;
  const lon=ll[1],lat=ll[0];
  return pts.some(p=>Math.hypot(lon-p[0],lat-p[1])<=maxDeg);
};

const cycName=(s:GameState,cl:ClimaState)=>{
  const used=new Set(cl.a.map(x=>x.n).filter(Boolean));
  const free=CYC_N.filter(n=>!used.has(n));
  return pick(s,free.length?free:CYC_N);
};

const pickRegion=(s:GameState,seed:Id,maxN:number,maxKm:number)=>{
  const out=[seed];
  const nbrs=IDS.filter(id=>id!==seed&&alive(s,id)&&(D[seed].b?.includes(id)||dist(seed,id)<maxKm))
    .sort((a,b)=>dist(seed,a)-dist(seed,b));
  for(const id of nbrs){
    if(out.length>=maxN)break;
    if(rnd(s)<.72)out.push(id);
  }
  return out;
};

const applyImpact=(s:GameState,cl:ClimaState,ev:ClimaEv,frac:number)=>{
  let totDm=0,totDd=0;
  const k=ev.k,kd=KD[k],sMul=[0,.25,.55,1.0,1.65,2.5][ev.s]||1;
  for(const id of ev.c){
    if(!alive(s,id))continue;
    const c=s.C[id],gdp=Math.max(.05,c.gdp),pop=Math.max(.005,c.pop),dev=devOf(id);
    let pct=kd.dm*sMul*(.65+rnd(s)*.65)/Math.pow(ev.c.length,.45);
    // țările mici au expunere relativă mai mare pe întreg teritoriul
    pct*=clamp(1.25-Math.log10(Math.max(1,gdp))*.08,.55,1.3);
    let dMul=1;
    if(id===s.me){
      const dig=polLv(s,'dig'),pad=polLv(s,'pad'),iri=polLv(s,'iri'),alr=polLv(s,'alr');
      if(k==='inund'||k==='uragan'||k==='taifun')pct*=(1-POL.dig.prot[dig])*(1-POL.pad.sink[pad]*2);
      else if(k==='incendii')pct*=(1-POL.alr.fire[alr])*(1-POL.pad.sink[pad]*.8);
      else if(k==='seceta')pct*=(1-POL.iri.prot[iri]);
      else if(k==='canicula'||k==='viscol')pct*=(1-POL.alr.prot[alr]*.55);
      dMul=1-POL.alr.prot[alr];
    }
    const dm=r3(clamp(gdp*pct/100*frac,0,gdp*.045));
    const vuln=Math.pow(clamp(1.25-dev/95,.15,1.2),2.1);
    const dd=Math.round(Math.max(0,kd.dd*sMul*vuln*Math.pow(pop,.55)/Math.pow(ev.c.length,.35)*(.5+rnd(s)*.9)*dMul*frac));
    c.gdp=Math.max(.02,c.gdp-dm*.55);
    const stHit=clamp((pct*.9+ev.s*.7)*frac,.4,9.5);
    c.st=clamp(c.st-stHit);
    addScar(cl,id,-clamp(pct*.35*frac,.08,1.8),-stHit*.65,k==='seceta'?Math.max(4,ev.t+1):4+ev.s);
    totDm+=dm;totDd+=dd;
  }
  ev.dm=r3((ev.dm||0)+totDm);
  ev.dd=(ev.dd||0)+totDd;
};

const spawn=(s:GameState,cl:ClimaState,k:string)=>{
  const mo=s.m%12,warm=Math.max(0,cl.t-1.45);
  const str=clamp(1+Math.floor(rnd(s)*4.2+(KD[k].cl?warm*.45:0)+(rnd(s)<.18?1:0)),1,5);
  let cs:Id[]=[],pts:[number,number][]=[],r=6,name='',dur=1;
  if(k==='uragan'||k==='taifun'){
    const fit=BASINS.filter(b=>b.k===k&&b.mo.includes(mo));
    if(!fit.length)return null;
    const b=pick(s,fit);
    pts=buildTrack(s,b);
    const pool=b.c.split(' ').filter(id=>alive(s,id));
    cs=pool.filter(id=>nearTrack(id,pts,12)).slice(0,4);
    if(!cs.length){const q=pickAlive(s,pool);if(q)cs=[q]}
    if(!cs.length)return null;
    r=r1(5+str*1.2);
    name=cycName(s,cl);
  }else if(k==='cutremur'){
    const q=pickAlive(s,[...FAULT]);if(!q)return null;
    cs=pickRegion(s,q,str>=4?2:1,420);
    pts=[llLonLat(q)];r=r1(3+str*1.1);
  }else if(k==='eruptie'){
    const q=pickAlive(s,[...VOLC]);if(!q)return null;
    cs=[q];pts=[llLonLat(q)];r=r1(2.5+str*.8);
  }else if(k==='viscol'){
    const pool=IDS.filter(id=>alive(s,id)&&((mo===11||mo<=2)&&D[id].ll[0]>36||mo>=5&&mo<=7&&D[id].ll[0]<-30));
    const q=pickAlive(s,pool);if(!q)return null;
    cs=pickRegion(s,q,3,1100);pts=[llLonLat(q)];r=r1(7+str*1.5);
  }else if(k==='incendii'){
    const pool=mo>=5&&mo<=8?FIRE_N:mo===11||mo<=1?FIRE_S:null;
    if(!pool)return null;
    const q=pickAlive(s,pool);if(!q)return null;
    cs=pickRegion(s,q,2,700);pts=[llLonLat(q)];r=r1(4.5+str*1.1);
  }else if(k==='canicula'){
    const north=mo>=4&&mo<=8,south=mo>=10||mo<=2;
    const pool=IDS.filter(id=>alive(s,id)&&(north&&D[id].ll[0]>12||south&&D[id].ll[0]<-10));
    const q=pickAlive(s,pool);if(!q)return null;
    cs=pickRegion(s,q,4,1300);pts=[llLonLat(q)];r=r1(8+str*1.6);
  }else if(k==='inund'){
    const q=pickAlive(s,FLOOD_CORE);if(!q)return null;
    cs=pickRegion(s,q,3,850);pts=[llLonLat(q)];r=r1(5+str*1.1);
  }else if(k==='seceta'){
    const q=pickAlive(s,DROUGHT_CORE);if(!q)return null;
    cs=pickRegion(s,q,3,1300);pts=[llLonLat(q)];r=r1(8+str*1.6);
    dur=3+Math.floor(rnd(s)*7);
  }
  if(!cs.length)return null;
  const ev={id:++cl.id,k,n:name,c:cs,p:pts,r,s:str,t:dur,m0:s.m,dm:0,dd:0};
  cl.a.push(ev);
  applyImpact(s,cl,ev,k==='seceta'?1/dur:1);
  const hitMe=cs.includes(s.me);
  const names=cs.slice(0,3).map(N).join(', ')+(cs.length>3?' și altele':'');
  const title=name?`${KD[k].n} ${name}: ${names}`:`${KD[k].n}: ${names}`;
  const det=`Grad ${str} din 5. Pagube estimate: ${M(ev.dm)}${ev.dd>0?`, ${nf(ev.dd)} de victime`:''}.${k==='seceta'?` Durează aproximativ ${dur} luni.`:''}`;
  if(hitMe){
    G.news(s,title,det,{me:1,big:str>=3?1:0});
    if(!s.op&&s.q.length<1){
      if(k==='seceta'){
        const up=D[s.me].b?.find(id=>alive(s,id)&&!G.atWar(s,s.me,id))||null;
        s.q.push({k:'capa',ev:ev.id,str,up});
      }else if(str>=3||ev.dm>=G.gd(s)*.004){
        s.q.push({k:'cdez',ev:ev.id,dK:k,n:name,str,dm:ev.dm,dd:ev.dd});
      }
    }
  }else{
    const major=str===5||(str>=4&&s.m-cl.ln>=3)||(ev.dd>=400&&s.m-cl.ln>=2)||(cs.some(id=>near(id,s.me))&&str>=3&&s.m-cl.ln>=3);
    if(major){
      cl.ln=s.m;
      G.news(s,title,det,{c:cs[0],big:str===5?1:0});
    }
  }
  return ev;
};

// ---------- pasul lunar ----------
export const step=(s:GameState)=>{
  const cl=ensure(s);
  // 1. progres politici în curs
  for(const k of Object.keys(cl.pt) as ClimaPolK[]){
    const j=cl.pt[k]!;
    j.t--;
    if(j.t<=0){
      cl.p[k]=j.to;
      delete cl.pt[k];
      G.news(s,`${POL[k].n}: nivelul ${j.to} este activ`,POL[k].ef[j.to]+'.',{me:1});
    }
  }
  // 2. temperatură globală + ciclu El Niño (3..7 ani, +-0,12 °C)
  const wEm=worldEm(s);
  const rate=.022*clamp(wEm/Math.max(10000,cl.w0),.15,2.5);
  cl.tb=r3(cl.tb+rate/12);
  cl.enP=r3((cl.enP+cl.enW)%(Math.PI*2));
  cl.en=r3(clamp(Math.sin(cl.enP)*.10+(rnd(s)-.5)*.025,-.12,.12));
  cl.t=r3(Math.max(1.0,cl.tb+cl.en));
  const yr=Math.floor(s.m/12);
  if(yr>cl.ly){
    cl.ly=yr;
    cl.th.push(cl.t);
    if(cl.th.length>120)cl.th.shift();
  }
  // 3. răcire efecte vechi și evoluția dezastrelor active
  for(const id in cl.sc){
    const sc=cl.sc[id];
    sc.t--;
    sc.g=r3(sc.g*.78);
    sc.st=r3(sc.st*.82);
    if(sc.t<=0||(Math.abs(sc.g)<.02&&Math.abs(sc.st)<.05))delete cl.sc[id];
  }
  for(let i=cl.a.length-1;i>=0;i--){
    const ev=cl.a[i];
    if(ev.k==='seceta'&&ev.m0!==s.m)applyImpact(s,cl,ev,1/Math.max(3,ev.t+1));
    ev.t--;
    if(ev.t<=0){
      cl.h.unshift({id:ev.id,k:ev.k,n:ev.n,s:ev.s,dm:ev.dm,dd:ev.dd,m:ev.m0});
      if(cl.h.length>8)cl.h.length=8;
      delete cl.sn[ev.id];
      cl.a.splice(i,1);
    }
  }
  // 4. posibile dezastre noi (cel mult 6 active)
  if(cl.a.length<6){
    const warm=Math.max(0,cl.t-1.45),cMul=1+warm*.75;
    const tries:[string,number][]=[
      ['uragan',.14*cMul],
      ['taifun',.10*cMul],
      ['inund',.16*cMul],
      ['seceta',.075*cMul],
      ['incendii',.11*cMul],
      ['canicula',.10*cMul],
      ['viscol',.07*cMul],
      ['cutremur',.045],
      ['eruptie',.012],
    ];
    for(const[k,p]of tries){
      if(cl.a.length>=6)break;
      if(k==='seceta'&&cl.a.filter(x=>x.k==='seceta').length>=2)continue;
      if(rnd(s)<p)spawn(s,cl,k);
    }
  }
  cl.f=foodP(s);
  // 5. summitul climatic anual din noiembrie (s.m%12===10)
  if(s.m%12===10&&cl.pm!==s.m){
    cl.pm=s.m;
    if(cl.pr&&s.m>=cl.pr.m){
      const pr=cl.pr,now=em(s,s.me);
      cl.pr=null;
      if(pr.k!=='none'){
        const ok=now<=pr.goal*1.02;
        if(ok){
          relGroups(s,6,10,'Țintă climatică îndeplinită');
          G.mood(s,{tin:4,cla:1.5});
          G.news(s,`${N(s.me)}: țintă climatică îndeplinită`,`Emisiile sunt de ${nf(now,1)} Mt CO₂ (ținta era ${nf(pr.goal,1)} Mt).`,{me:1,big:1});
        }else{
          relGroups(s,-7,-12,'Țintă climatică încălcată');
          G.mood(s,{tin:-5,cla:-1});
          G.news(s,`${N(s.me)}: țintă climatică ratată`,`Emisiile sunt de ${nf(now,1)} Mt CO₂, peste ținta de ${nf(pr.goal,1)} Mt.`,{me:1,big:1});
        }
      }
    }
    if(!s.op&&s.q.length<1&&!cl.pr){
      s.q.push({k:'cviit'});
    }
  }
};

// ---------- vizualizare și glob (PURE) ----------
export const view=(s:GameState)=>{
  const cl=s.cl;
  const t=cl?.t??1.45;
  const th=cl?.th?.length?cl.th.slice():[1.45];
  const list=IDS.filter(id=>alive(s,id)).map(id=>({id,e:em(s,id)})).sort((a,b)=>b.e-a.e);
  const world=r1(sum(list,x=>x.e));
  const myE=em(s,s.me);
  const rank=Math.max(1,list.findIndex(x=>x.id===s.me)+1);
  const pop=Math.max(.001,G.me(s)?.pop||D[s.me].pop||1);
  const per=r3(myE/pop);
  const pol:Record<string,PolView>={};
  for(const k of POL_K){
    const P=POL[k],lv=polLv(s,k),pend=cl?.pt?.[k]||null;
    pol[k]={
      n:P.n,d:P.d,lv,to:pend?pend.to:null,t:pend?pend.t:0,
      cost:k==='co2'?0:P.cost[lv],
      rev:k==='co2'?(P as {rev:number[]}).rev[lv]:0,
      ef:P.ef[lv],
      next:lv<3?P.ef[lv+1]:'',
    };
  }
  const pr=cl?.pr?{k:cl.pr.k,goal:cl.pr.goal,now:myE,m:cl.pr.m}:null;
  return{
    t,th,
    em:{me:myE,rank,per,world},
    top:list.slice(0,8),
    a:(cl?.a||[]).map(e=>({id:e.id,k:e.k,n:e.n,c:e.c.slice(),s:e.s,t:e.t,dm:e.dm,dd:e.dd,aid:e.aid||0,sent:!!cl?.sn?.[e.id]})),
    pol,prom:pr,food:foodP(s),harvest:yieldF(s,s.me),
  };
};

export const draw=(s:GameState)=>(s.cl?.a||[]).map(e=>({
  k:e.k,
  p:e.p.map(q=>[q[0],q[1]]),
  r:e.r,
  s:e.s,
  n:e.n||'',
  c:e.c.slice(),
}));

// ---------- carduri de decizie ----------
export const EVS:Record<string,Ev>={
  cdez:(s,q)=>{
    const live=s.cl?.a?.find(x=>x.id===q.ev);
    const k=live?.k||q.dK;
    if(!k||!KD[k])return null;
    const n=live?.n||q.n||'',str=live?.s||q.str||3;
    const dm=live?.dm??q.dm??0,dd=live?.dd??q.dd??0;
    const u=G.unit(s),c1=r3(u*2),c2=r3(u*5),c3=r3(u*10);
    const nm=n?`${KD[k].n} ${n}`:KD[k].n;
    const doAid=(lv:number,msg:string)=>{
      const cl=ensure(s),ev=cl.a.find(x=>x.id===q.ev);
      if(ev)return aid(s,ev,lv)+' '+msg;
      const cost=[0,c1,c2,c3][lv];
      G.pay(s,cost,'soc','Refacere: '+KD[k].n.toLowerCase());
      G.me(s).st=clamp(G.me(s).st+[0,1.5,3.2,5.5][lv]);
      if(cl.sc[s.me]){const keep=[1,.65,.35,.15][lv];cl.sc[s.me].g=r3(cl.sc[s.me].g*keep);cl.sc[s.me].st=r3(cl.sc[s.me].st*keep)}
      G.mood(s,{all:[0,1.2,2.8,4.5][lv]});
      return`Ai alocat ${M(cost)}. ${msg}`;
    };
    return{
      t:`${nm}: intervenție de urgență`,
      b:`Grad ${str} din 5. Pagubele sunt estimate la ${M(dm)}${dd>0?`, cu ${nf(dd)} de victime`:''}. Cum împarți ajutorul de urgență?`,
      r:'med',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Sprijin maxim pentru familii',`Cost ${M(c3)}, stabilitate și refacere rapidă`,()=>{
          return doAid(3,'Echipele intră prioritar în zonele locuite.');
        }],
        ['Prioritate pentru drumuri și curent',`Cost ${M(c2)}, rețelele revin mai repede`,()=>{
          return doAid(2,'S-a trecut mai întâi la refacerea rețelelor și podurilor.');
        }],
        ['Intervenție din rezerva minimă',`Cost ${M(c1)}, bugetul rămâne protejat`,()=>{
          return doAid(1,'Bugetul de urgență acoperă doar nevoile imediate.');
        }],
      ],
    };
  },

  cviit:s=>{
    const now=em(s,s.me);
    const m1=r3(now*.85),m2=r3(now*.70);
    return{
      t:'Summitul climatic din noiembrie',
      b:`Țările lumii își anunță țintele pe cinci ani. Emisiile tale sunt acum de ${nf(now,1)} Mt CO₂ pe an (încălzirea globală: ${nf(s.cl?.t??1.45,2)} °C).`,
      r:'med',
      a:{teh:0,pop:1,dur:2},
      o:[
        [`Țintă ambițioasă: ${nf(m2,1)} Mt`,`Reducere de 30% în 5 ani. Ajută relațiile cu UE și statele insulare`,()=>promise(s,'mare')],
        [`Țintă moderată: ${nf(m1,1)} Mt`,`Reducere de 15% în 5 ani. Presiune mai mică pe industrie`,()=>promise(s,'modest')],
        ['Fără țintă obligatorie','Fără costuri imediate, dar relațiile externe scad ușor',()=>promise(s,'none')],
      ],
    };
  },

  capa:(s,q)=>{
    const ev=s.cl?.a?.find(x=>x.id===q.ev);
    const str=ev?.s||q.str||2;
    const har=yieldF(s,s.me);
    const opts:Choice[]=[
      ['Prioritate pentru agricultură','Fermierii primesc apă; orașele au restricții seara',()=>{
        G.mood(s,{fer:4.5,cla:-2,tin:-1});
        if(ensure(s).sc[s.me])s.cl!.sc[s.me].g=r3(s.cl!.sc[s.me].g*.8);
        return`Irigațiile rămân deschise. Recolta estimată e la ${pc(har*100,0)} din normal.`;
      }],
      ['Prioritate pentru orașe și centrale','Curent și apă la robinet; recolta suferă mai mult',()=>{
        G.mood(s,{cla:2.2,ant:2,fer:-4.5});
        G.me(s).st=clamp(G.me(s).st+1);
        return'Orașele și centralele electrice au rezervele asigurate.';
      }],
    ];
    if(q.up&&alive(s,q.up)&&!G.atWar(s,s.me,q.up)){
      const u=G.unit(s)*1.2;
      opts.push([`Cerere de debit la ${N(q.up)}`,`Compensație ${M(u)} pentru a elibera apă din baraje`,()=>{
        if(rel(s,s.me,q.up)<-30){
          const o=why('Dispută pe tema apei');addRel(s,s.me,q.up,-4);why(o);
          return`${N(q.up)} ${V(q.up,'respinge','resping')} cererea. Relația scade cu 4 puncte.`;
        }
        G.pay(s,u,'adm','Acord de apă: '+N(q.up));
        const o=why('Acord temporar pentru apă');addRel(s,s.me,q.up,4);why(o);
        G.mood(s,{fer:2.5,cla:1.5});
        if(ensure(s).sc[s.me])s.cl!.sc[s.me].g=r3(s.cl!.sc[s.me].g*.65);
        return`Debitul a fost mărit pentru două luni. Ai plătit ${M(u)}.`;
      }]);
    }
    return{
      t:'Seceta strânge rezervele de apă',
      b:`Nivelul râurilor a scăzut la un episod de grad ${str} din 5. Recolta e estimată la ${pc(har*100,0)} din normal.`,
      r:'agr',
      a:{pop:0,teh:opts.length>2?2:1,dur:1},
      o:opts,
    };
  },
};
