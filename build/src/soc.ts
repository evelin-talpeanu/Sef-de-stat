// MODUL soc.js
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,key,rel,addRel,why,near,dist,dateOf,devOf} from './base';
import * as G from './engine';
import * as A from './ai';
import RG from './regiuni.json';
import * as PV from './prov';
import type {GameState,Id,Month,Nums,Ev,World,SocUn,SocReg,SocState} from './types';
type RgRaw=(string|number)[];
interface UnDef{n:string;s:string;ix:string;g:string;sh:number;gs:number;inf:number;unW:number;spW:number;infW:number}

const r1=(x:number)=>Math.round((Number.isFinite(x)?x:0)*10)/10;
const r2=(x:number)=>Math.round((Number.isFinite(x)?x:0)*100)/100;
const r3=(x:number)=>Math.round((Number.isFinite(x)?x:0)*1000)/1000;
const luni=(n:number)=>{n=Math.max(0,Math.round(n));return n===1?'o lună':n+(n%100>19||n>99&&n%100===0?' de':'')+' luni'};
const yrOf=(m:Month)=>2027+Math.floor(m/12);
const gOf=(s:GameState):SocState|null=>s&&s.gv&&typeof s.gv==='object'?s.gv:null;
const gvOf=(s:GameState)=>s.gov||D[s.me]?.gov||'dem';
const mSk=(s:GameState,r:string)=>G.min(s,r)?.sk??50;
const appOf=(s:GameState)=>{const a=G.app(s);return Number.isFinite(a)?a:50};
const addH=(g:SocState,m:Month,t:string,k:string)=>{g.h.unshift({m,t,k});if(g.h.length>8)g.h.length=8};
const GROUPS=['tin','pen','bug','mun','cla','ant','fer','nat'];

export const UN:Record<string,UnDef>={
  prof:{n:'Sindicatele din școli',s:'Profesorii',ix:'edu',g:'bug',sh:.60,gs:.08,inf:0,unW:.25,spW:1.0,infW:.85},
  med:{n:'Sindicatele din spitale',s:'Medicii',ix:'san',g:'bug',sh:.50,gs:.06,inf:0,unW:.15,spW:1.0,infW:.85},
  trans:{n:'Sindicatele din transporturi',s:'Transportatorii',ix:'inf',g:'mun',sh:.40,gs:.22,inf:.07,unW:.55,spW:.70,infW:1.05},
  min:{n:'Minerii și energia',s:'Energeticienii',ix:'inf',g:'mun',sh:.35,gs:.18,inf:.09,unW:.50,spW:.75,infW:1.00},
  fab:{n:'Sindicatele din industrie',s:'Muncitorii',ix:'cer',g:'mun',sh:.45,gs:.17,inf:.05,unW:.90,spW:.65,infW:.95},
  func:{n:'Funcționarii publici',s:'Funcționarii',ix:'adm',g:'bug',sh:.65,gs:.09,inf:.02,unW:.20,spW:1.0,infW:.85},
  pol:{n:'Sindicatele polițiștilor',s:'Polițiștii',ix:'ord',g:'bug',sh:.60,gs:.05,inf:0,unW:.15,spW:1.0,infW:.75},
  pens:{n:'Asociațiile pensionarilor',s:'Pensionarii',ix:'soc',g:'pen',sh:.45,gs:.03,inf:.02,unW:.05,spW:1.15,infW:1.15}
};
const UB=Object.keys(UN);

export const AU=['Administrație obișnuită','Buget propriu','Parlament regional','Autonomie largă'];
const RR:Record<string,string>={lim:'limbă și cultură',rel:'tradiție religioasă',ist:'istorie regională',eco:'economie și buget local',geo:'distanță față de capitală'};

const rawReg=(id:Id):SocReg[]=>{
  const a=RG&&typeof RG==='object'&&Array.isArray((RG as unknown as Record<Id,RgRaw[]>)[id])?(RG as unknown as Record<Id,RgRaw[]>)[id]:[];
  return a.filter(x=>Array.isArray(x)&&x.length>=6).map(x=>({
    n:String(x[0]),
    lon:Number.isFinite(x[1])?r3(x[1] as number):0,
    lat:Number.isFinite(x[2])?r3(x[2] as number):0,
    p:r2(clamp(Number.isFinite(x[3])?x[3] as number:1,.1,80)),
    g:r2(clamp(Number.isFinite(x[4])?x[4] as number:1,.1,80)),
    sup:r1(clamp(Number.isFinite(x[5])?x[5] as number:15,0,100)),
    r:typeof x[6]==='string'&&RR[x[6]]?x[6]:'ist',
    i:x[7]?1:0,
    au:0,
    ref:null
  }));
};

const mkUn=(s:GameState,b:string):SocUn=>({
  an:r1(24+Math.round(hash(s.me+b+(s.seed||0))*14)),
  pm:-1,
  ps:0,
  pa:0,
  last:null,
  lm:null,
  br:0,
  cd:0
});

export const ensure=(s:GameState):SocState=>{
  const g=s.gv&&typeof s.gv==='object'?s.gv:(s.gv={} as SocState);
  if(!Number.isFinite(g.id)||g.id<1)g.id=1;
  if(!Number.isFinite(g.m0))g.m0=s.m||0;
  if(!g.un||typeof g.un!=='object')g.un={};
  for(const b of UB){
    if(!g.un[b]||typeof g.un[b]!=='object')g.un[b]=mkUn(s,b);
    else{
      const u=g.un[b];
      if(!Number.isFinite(u.an))u.an=28;
      if(!Number.isFinite(u.pm))u.pm=-1;
      if(!Number.isFinite(u.ps))u.ps=0;
      if(!Number.isFinite(u.pa))u.pa=0;
      if(!Number.isFinite(u.br))u.br=0;
      if(!Number.isFinite(u.cd))u.cd=0;
    }
  }
  if(!Array.isArray(g.d))g.d=[];
  if(!Array.isArray(g.rg))g.rg=rawReg(s.me);
  if(!Array.isArray(g.rd))g.rd=[];
  if(!Array.isArray(g.out))g.out=[];
  if(!Array.isArray(g.h))g.h=[];
  if(!g.ai||typeof g.ai!=='object')g.ai={cd:{},ef:{}};
  if(!g.ai.cd||typeof g.ai.cd!=='object')g.ai.cd={};
  if(!g.ai.ef||typeof g.ai.ef!=='object')g.ai.ef={};
  if(!g.c||typeof g.c!=='object')g.c={grv:0,reg:0,sgrev:0,sreg:0};
  return g;
};

const uStr=(s:GameState,id:Id=s.me)=>{
  const d:Partial<World>=D[id]||{};
  const gv=id===s.me?gvOf(s):(d.gov||'dem');
  const regB=({eur:.24,lat:.10,nam:.04,oce:.14,eas:-.02,sea:-.06,sas:.02,mena:-.08,afr:-.04,cau:-.06,cas:-.14} as Nums)[d.r!]??0;
  const govB=({dem:.28,hyb:.04,mon:-.22,aut:-.32} as Nums)[gv]??0;
  const devB=(devOf(id)-50)*.0025;
  const libB=id===s.me?((G.me(s)?.lib??50)-50)*.002:0;
  return clamp(.45+regB+govB+devB+libB,.12,1);
};

export const costR=(s:GameState,b:string,p:number)=>{
  const u=UN[b];
  if(!u||!Number.isFinite(p)||p<=0)return 0;
  const c=G.me(s);
  const sp=Math.max(.1,Number.isFinite(c?.sp?.[u.ix])?c.sp[u.ix]:(c?.sp0?.[u.ix]||1));
  return r3(clamp(sp*u.sh*(clamp(p,0,50)/100),0,3));
};

const addPerm=(s:GameState,k:string,pctGdp:number,label:string,m?:Month)=>{
  if(!(pctGdp>0))return;
  const c=G.me(s);
  if(!c?.sp)return;
  if(typeof G.perm==='function'&&c.sp[k]>0){
    const frac=clamp(pctGdp/Math.max(.05,c.sp[k]),0,1.5);
    G.perm(s,k,frac,label,m);
  }else{
    c.sp[k]=r3((c.sp[k]||0)+pctGdp);
  }
};

export const offP=(s:GameState,id:number|string,p:number)=>{
  const d=gOf(s)?.d?.find(x=>x.id===id);
  if(!d||!Number.isFinite(p)||p<0)return 0;
  if(p>=d.ask)return 1;
  const gap=p-d.min;
  const sk=mSk(s,'mun')-50;
  const fat=d.st>=1&&s.m-d.m0>=3?.06:0;
  const sp=(50-(d.sup??50))*.002;
  const x=gap>=0?.58+gap*.12+sk*.002+fat+sp:.58+gap*.19+sk*.002+fat+sp;
  return r3(clamp(x,.01,.99));
};

export const hint=(s:GameState,id:number|string)=>{
  const g=gOf(s);
  const d=g?.d?.find(x=>x.id===id);
  if(!d)return'Nu există o dispută activă.';
  const st=g?.un?.[d.b];
  const parts=[`Au cerut ${pc(d.ask,0)}.`];
  if(d.off>0)parts.push(`Ultima ofertă a fost ${pc(d.off,0)}.`);
  else if(st&&st.last!=null)parts.push(`În ${yrOf(st.lm??s.m)} au acceptat ${pc(st.last,0)}.`);
  else parts.push('Nu există un acord recent în acest sector.');
  if(d.med){
    const bk=Math.max(2,Math.ceil(Math.max(1,d.ask-d.min)/3)*3);
    parts.push(`Mediatorul estimează o diferență de sub ${pc(bk,0)}.`);
  }
  if(d.st===0)parts.push(`Termen până la grevă: ${luni(Math.max(0,d.dl-s.m))}.`);
  else if(d.st===1)parts.push(`Greva e activă. Susținere în sondaje: ${pc(d.sup,0)}.`);
  else parts.push(`Grevă generală. Susținere în sondaje: ${pc(d.sup,0)}.`);
  return parts.join(' ');
};

export const offerWhy=(s:GameState,id:number|string,p:number)=>{
  if(s.op)return'Asta decide guvernul.';
  if(!gOf(s)?.d?.find(x=>x.id===id))return'Disputa nu mai există.';
  if(!Number.isFinite(p)||p<0||p>40)return'Oferta trebuie să fie între 0% și 40%.';
  return'';
};

const doOffer=(s:GameState,id:number|string,p:number)=>{
  const g=ensure(s),d=g.d.find(x=>x.id===id);
  if(!d)return'Disputa nu mai există.';
  const u=UN[d.b],st=g.un[d.b];
  const pp=Math.round(clamp(p,0,40));
  d.off=pp;
  if(rnd(s)<offP(s,id,pp)){
    const cost=costR(s,d.b,pp);
    const val=cost/100*G.gd(s);
    addPerm(s,u.ix,cost,`${u.n}: +${pc(pp,0)}`);
    st.an=r1(clamp(st.an-(14+pp*1.4),0,100));
    st.last=pp;st.lm=s.m;
    st.br=Math.max(0,(st.br||0)-1);
    st.cd=s.m+10;
    G.mood(s,{[u.g]:clamp(2+pp*.28,1,9),ant:-clamp(cost*3,0,3)});
    g.d=g.d.filter(x=>x!==d);
    addH(g,s.m,`${u.n}: acord la ${pc(pp,0)} (${pc(cost,2)} din PIB/an).`,'grv');
    G.news(s,`${u.n}: acord și reluarea lucrului`,`Creștere de ${pc(pp,0)}, cu un cost anual de ${M(val)} (${pc(cost,2)} din PIB).`,{me:1});
    return`${u.n}: au acceptat ${pc(pp,0)}. Cost anual permanent: ${M(val)} (${pc(cost,2)} din PIB).`;
  }
  if(pp<d.min*.4){
    st.an=r1(clamp(st.an+4,0,100));
    d.sup=r1(clamp(d.sup+3,10,92));
  }else if(pp>=d.min-1&&d.st===0){
    d.dl=Math.max(d.dl,s.m+1);
  }
  return`${u.n}: au respins oferta de ${pc(pp,0)}. Rămân la ${pc(d.ask,0)}.`;
};

export const offer=(s:GameState,id:number|string,p:number)=>{
  const w=offerWhy(s,id,p);
  return w||doOffer(s,id,p);
};

export const medWhy=(s:GameState,id:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  const d=gOf(s)?.d?.find(x=>x.id===id);
  if(!d)return'Disputa nu mai există.';
  if(d.med)return'Ați apelat deja la un mediator pentru această dispută.';
  if((s.pc||0)<3)return'Ai nevoie de 3 capital politic.';
  return'';
};

export const med=(s:GameState,id:number|string)=>{
  const w=medWhy(s,id);
  if(w)return w;
  const g=ensure(s),d=g.d.find(x=>x.id===id)!,u=UN[d.b];
  s.pc=clamp((s.pc||0)-3);
  d.med=1;
  const sk=mSk(s,'mun');
  const cut=Math.max(1,Math.round((d.ask-d.min)*(.28+sk*.002)));
  d.ask=Math.max(d.min+1,d.ask-cut);
  d.min=Math.max(2,d.min-(sk>=60?2:1));
  if(d.st===0)d.dl=Math.max(d.dl,s.m+1);
  return`Mediatorul a apropiat pozițiile: ${u.n} cer acum ${pc(d.ask,0)}.`;
};

export const promWhy=(s:GameState,id:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  const g=gOf(s),d=g?.d?.find(x=>x.id===id);
  if(!d)return'Disputa nu mai există.';
  if((g!.un?.[d.b]?.pm??-1)>=s.m)return'Există deja o promisiune în curs în acest sector.';
  if((s.pc||0)<2)return'Ai nevoie de 2 capital politic.';
  return'';
};

export const prom=(s:GameState,id:number|string)=>{
  const w=promWhy(s,id);
  if(w)return w;
  const g=ensure(s),d=g.d.find(x=>x.id===id)!,u=UN[d.b],st=g.un[d.b],c=G.me(s);
  s.pc=clamp((s.pc||0)-2);
  const pAcc=clamp(.68-(st.br||0)*.22+(appOf(s)-45)*.005-(d.st>=1?.12:0),.15,.90);
  if(rnd(s)<pAcc){
    st.pm=s.m+12;
    st.ps=r3(c?.sp?.[u.ix]||0);
    st.pa=d.min;
    st.an=r1(clamp(st.an-16,0,100));
    st.cd=s.m+6;
    g.d=g.d.filter(x=>x!==d);
    addH(g,s.m,`${u.n}: promisiune pe un an (scadență ${dateOf(st.pm)}).`,'grv');
    G.news(s,`${u.n}: armistițiu pe un an`,`Cheltuielile din sector trebuie să crească până în ${dateOf(st.pm)}.`,{me:1});
    return`Au acceptat amânarea până în ${dateOf(st.pm)}. Dacă bugetul sectorului nu crește până atunci, nemulțumirea lor se dublează.`;
  }
  st.an=r1(clamp(st.an+3,0,100));
  return`${u.n}: au refuzat amânarea${st.br?', invocând promisiunea anterioară nerespectată':''}. Cer măsuri acum.`;
};

export const frcWhy=(s:GameState,id:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  const d=gOf(s)?.d?.find(x=>x.id===id);
  if(!d)return'Disputa nu mai există.';
  if(d.st===0)return'Încă nu au intrat în grevă.';
  if((s.pc||0)<4)return'Ai nevoie de 4 capital politic.';
  return'';
};

const doFrc=(s:GameState,id:number|string,freePc=0)=>{
  const g=ensure(s),d=g.d.find(x=>x.id===id);
  if(!d)return'Disputa nu mai există.';
  const u=UN[d.b],st=g.un[d.b],c=G.me(s);
  const gv=gvOf(s),auth=gv==='aut'||gv==='mon',hyb=gv==='hyb';
  s.pc=clamp((s.pc||0)-(freePc?Math.min(s.pc||0,4):4));
  const dl=auth?2:hyb?4:6;
  s.flags=s.flags||{};
  s.flags.lib=r2((s.flags.lib||0)-dl);
  c.lib=clamp((c.lib??50)-dl);
  G.mood(s,{mun:auth?-3:-6,fer:auth?-2:-4,[u.g]:-4,nat:auth?2:1});
  const pOk=auth?.88:hyb?.68:.48;
  if(rnd(s)<pOk){
    c.st=clamp((c.st??50)-(auth?2.5:5.5));
    st.an=r1(clamp(st.an+8,0,100));
    st.cd=s.m+(auth?10:6);
    g.d=g.d.filter(x=>x!==d);
    addH(g,s.m,`${u.n}: greva a fost oprită prin ordin (libertăți −${dl}).`,'grv');
    G.news(s,`${u.n}: reluarea forțată a lucrului`,auth?'Ordinul a intrat în vigoare imediat.':`Libertățile scad cu ${dl} puncte, iar tensiunea rămâne.`,{me:1,big:!auth});
    return`Ai impus reluarea lucrului. Libertățile scad cu ${dl} puncte, iar stabilitatea pierde ${nf(auth?2.5:5.5,1)} puncte.`;
  }
  c.st=clamp((c.st??50)-8);
  d.sup=r1(clamp(d.sup+12,10,95));
  st.an=r1(clamp(st.an+12,0,100));
  d.ask=Math.min(30,d.ask+2);
  addH(g,s.m,`${u.n}: încercarea de oprire forțată a eșuat.`,'grv');
  return`Ordinul nu a fost respectat. Sprijinul pentru greviști a urcat la ${pc(d.sup,0)}, iar stabilitatea a scăzut cu 8 puncte.`;
};

export const frc=(s:GameState,id:number|string)=>{
  const w=frcWhy(s,id);
  return w||doFrc(s,id,0);
};

export const waitWhy=(s:GameState,id:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  if(!gOf(s)?.d?.find(x=>x.id===id))return'Disputa nu mai există.';
  return'';
};

export const wait=(s:GameState,id:number|string)=>{
  const w=waitWhy(s,id);
  if(w)return w;
  const g=ensure(s),d=g.d.find(x=>x.id===id)!,u=UN[d.b];
  d.sup=r1(clamp(d.sup+(G.me(s).inf>5?1:-1.2)+(rnd(s)-.5)*2,10,92));
  return d.st===0
    ?`${u.n}: discuțiile rămân blocate. Greva poate începe peste ${luni(Math.max(0,d.dl-s.m))}.`
    :`${u.n}: greva continuă. Susținere în sondaje: ${pc(d.sup,0)}.`;
};

export const reg=(s:GameState)=>{
  const g=gOf(s);
  const L=g&&Array.isArray(g.rg)?g.rg:rawReg(s.me);
  return L.map(x=>({
    n:x.n,lon:x.lon,lat:x.lat,p:x.p,g:x.g,sup:x.sup,r:x.r,i:x.i||0,au:x.au||0,
    ref:x.ref?{...x.ref}:null,
    ...(x.out?{out:1}:{})
  }));
};

const regRawAt=(s:GameState,i:number)=>{
  if(!Number.isInteger(i)||i<0)return null;
  const g=gOf(s);
  const L=g&&Array.isArray(g.rg)?g.rg:rawReg(s.me);
  return L[i]||null;
};

export const grantWhy=(s:GameState,i:number,l:number)=>{
  if(s.op)return'Asta decide guvernul.';
  const rg=regRawAt(s,i);
  if(!rg)return'Regiunea nu există.';
  if(rg.out)return'Regiunea nu mai face parte din stat.';
  if(!Number.isInteger(l)||l<1||l>3)return'Nivel de autonomie invalid.';
  if(l<=(rg.au||0))return'Regiunea are deja cel puțin acest nivel.';
  if((s.pc||0)<4)return'Ai nevoie de 4 capital politic.';
  return'';
};

const doGrant=(s:GameState,i:number,l:number,freePc=0)=>{
  const g=ensure(s),rg=g.rg[i];
  if(!rg||rg.out)return'Regiunea nu mai face parte din stat.';
  const stp=l-rg.au;
  s.pc=clamp((s.pc||0)-(freePc?Math.min(s.pc||0,4):4));
  rg.au=l;rg.auM=s.m;rg.cd=s.m+18;
  const drop=stp*8+(l===3?4:0);
  rg.sup=r1(clamp(rg.sup-drop,2,95));
  G.me(s).st=clamp((G.me(s).st??50)+2+stp);
  G.mood(s,{nat:-(3+stp*2),cla:1});
  g.rd=g.rd.filter(d=>!(d.r===i&&(d.want==='ref'?l>=3:l>=d.want)));
  addH(g,s.m,`${rg.n}: ${AU[l].toLowerCase()}.`,'reg');
  G.news(s,`${rg.n}: ${AU[l].toLowerCase()}`,`Sprijinul pentru autonomie coboară la ${pc(rg.sup,0)}.`,{me:1});
  return`${rg.n}: ai acordat nivelul „${AU[l]}”. Sprijinul pentru autonomie scade la ${pc(rg.sup,0)}.`;
};

export const grant=(s:GameState,i:number,l:number)=>{
  const w=grantWhy(s,i,l);
  return w||doGrant(s,i,l,0);
};

export const investWhy=(s:GameState,i:number)=>{
  if(s.op)return'Asta decide guvernul.';
  const rg=regRawAt(s,i);
  if(!rg)return'Regiunea nu există.';
  if(rg.out)return'Regiunea nu mai face parte din stat.';
  if((rg.icd||0)>s.m)return'Poți investi din nou din '+dateOf(rg.icd!)+'.';
  return'';
};

export const invest=(s:GameState,i:number)=>{
  const w=investWhy(s,i);
  if(w)return w;
  const g=ensure(s),rg=g.rg[i],x=G.gd(s)*.0015;
  G.pay(s,x,'inf','Investiții: '+rg.n);
  rg.sup=r1(clamp(rg.sup-4,2,95));
  rg.icd=s.m+6;
  const c=G.me(s);
  c.imp=r3(clamp((c.imp||0)+.08,-7,5));
  addH(g,s.m,`${rg.n}: investiții de ${M(x)}.`,'reg');
  return`Investiții de ${M(x)} (0,15% din PIB) în ${rg.n}. Sprijinul pentru autonomie scade la ${pc(rg.sup,0)}.`;
};

export const refuseWhy=(s:GameState,i:number)=>{
  if(s.op)return'Asta decide guvernul.';
  const rg=regRawAt(s,i);
  if(!rg)return'Regiunea nu există.';
  if(rg.out)return'Regiunea nu mai face parte din stat.';
  if(!gOf(s)?.rd?.some(d=>d.r===i))return'Nu există o cerere deschisă pentru această regiune.';
  return'';
};

export const refuse=(s:GameState,i:number)=>{
  const w=refuseWhy(s,i);
  if(w)return w;
  const g=ensure(s),rg=g.rg[i];
  g.rd=g.rd.filter(d=>d.r!==i);
  rg.sup=r1(clamp(rg.sup+5,2,95));
  rg.cd=s.m+8;
  G.me(s).st=clamp((G.me(s).st??50)-2.5);
  G.mood(s,{nat:3.5,tin:-1.5});
  addH(g,s.m,`${rg.n}: cerere refuzată.`,'reg');
  return`Ai refuzat cererea din ${rg.n}. Sprijinul pentru autonomie urcă la ${pc(rg.sup,0)}.`;
};

export const referWhy=(s:GameState,i:number,mode:string)=>{
  if(s.op)return'Asta decide guvernul.';
  const rg=regRawAt(s,i);
  if(!rg)return'Regiunea nu există.';
  if(rg.out)return'Regiunea nu mai face parte din stat.';
  if(rg.ref)return'Există deja un referendum în curs.';
  if(!rg.i)return'Acolo se cere mai multă autonomie, nu un stat separat.';
  if(mode!=='leg'&&mode!=='no')return'Mod invalid.';
  if(mode==='leg'&&(s.pc||0)<5)return'Ai nevoie de 5 capital politic.';
  if(mode==='no'&&(s.pc||0)<2)return'Ai nevoie de 2 capital politic.';
  return'';
};

const doRefer=(s:GameState,i:number,mode:string,freePc=0)=>{
  const g=ensure(s),rg=g.rg[i];
  if(!rg||rg.out)return'Regiunea nu mai face parte din stat.';
  g.rd=g.rd.filter(d=>d.r!==i);
  if(mode==='leg'){
    s.pc=clamp((s.pc||0)-(freePc?Math.min(s.pc||0,5):5));
    const pe=r1((rnd(s)-.5)*8);
    rg.ref={m0:s.m,m1:s.m+8,mode:'leg',camp:0,poll:r1(clamp(rg.sup+pe,2,98)),pErr:pe,done:0,res:0};
    G.mood(s,{nat:-4,cla:2});
    addH(g,s.m,`${rg.n}: referendum agreat pentru ${dateOf(s.m+8)}.`,'ref');
    G.news(s,`${rg.n}: referendum agreat`,`Votul are loc în ${dateOf(s.m+8)}.`,{me:1,big:1});
    return`${rg.n}: ai agreat un referendum pentru ${dateOf(s.m+8)}. Primul sondaj arată ${pc(rg.ref.poll,0)}.`;
  }
  s.pc=clamp((s.pc||0)-(freePc?Math.min(s.pc||0,2):2));
  const pe=r1((rnd(s)-.5)*10);
  rg.sup=r1(clamp(rg.sup+5,2,95));
  rg.ref={m0:s.m,m1:s.m+6,mode:'no',camp:0,poll:r1(clamp(rg.sup+pe,2,98)),pErr:pe,done:0,res:0};
  G.me(s).st=clamp((G.me(s).st??50)-3);
  G.mood(s,{nat:3,tin:-3,cla:-2});
  const o=why('Referendum declarat ilegal: '+rg.n);
  for(const j of IDS)if(j!==s.me&&!s.C[j].dead&&D[j].gov==='dem'&&near(s.me,j))addRel(s,s.me,j,-2);
  why(o);
  addH(g,s.m,`${rg.n}: referendum declarat ilegal.`,'ref');
  G.news(s,`${rg.n}: referendum declarat ilegal`,`Sprijinul pentru autonomie urcă la ${pc(rg.sup,0)}.`,{me:1,big:1});
  return`${rg.n}: ai declarat referendumul ilegal. Sprijinul urcă la ${pc(rg.sup,0)}, iar stabilitatea scade.`;
};

export const refer=(s:GameState,i:number,mode:string)=>{
  const w=referWhy(s,i,mode);
  return w||doRefer(s,i,mode,0);
};

export const campWhy=(s:GameState,i:number)=>{
  if(s.op)return'Asta decide guvernul.';
  const rg=regRawAt(s,i);
  if(!rg)return'Regiunea nu există.';
  if(rg.out)return'Regiunea nu mai face parte din stat.';
  if(!rg.ref||rg.ref.done)return'Nu există o campanie de referendum activă.';
  if(G.free(s)<=0)return'Nu mai ai nicio săptămână liberă luna asta.';
  return'';
};

export const camp=(s:GameState,i:number)=>{
  const w=campWhy(s,i);
  if(w)return w;
  const g=ensure(s),rg=g.rg[i];
  s.ag=Math.min(4,(s.ag||0)+1);
  rg.ref!.camp=(rg.ref!.camp||0)+1;
  rg.sup=r1(clamp(rg.sup-1.2,2,95));
  rg.ref!.poll=r1(clamp(rg.sup-rg.ref!.camp*2.5+(rg.ref!.pErr||0),2,98));
  return`Campanie pentru unitate în ${rg.n}. Sondajul arată ${pc(rg.ref!.poll,0)} pentru desprindere.`;
};

const applyIndep=(s:GameState,i:number,accept:number|boolean)=>{
  const g=ensure(s),rg=g.rg[i],c=G.me(s);
  if(!rg||rg.out)return'Regiunea nu mai face parte din stat.';
  if(accept){
    const dp=clamp(rg.p/100,0,.45),dg=clamp(rg.g/100,0,.45);
    const pk=PV.all(s,s.me).find(x=>x.home&&x.n===rg.n)?.k,sc=pk&&PV.secede(s,pk,'Referendum câștigat de susținătorii desprinderii.');
    if(!sc){c.pop=r3(Math.max(.01,c.pop*(1-dp)));
    c.gdp=r3(Math.max(.05,c.gdp*(1-dg)));}
    rg.out=1;rg.sup=0;rg.ref=null;
    g.out.push({n:rg.n,m:s.m,p:r2(rg.p),g:r2(rg.g)});
    c.st=clamp((c.st??50)-3);
    G.mood(s,{nat:-12,cla:-2});
    const o=why('Ai acceptat rezultatul referendumului: '+rg.n);
    for(const j of IDS)if(j!==s.me&&!s.C[j].dead&&D[j].gov==='dem')addRel(s,s.me,j,2);
    why(o);
    addH(g,s.m,`${rg.n}: separare acceptată (−${pc(rg.p,1)} populație, −${pc(rg.g,1)} PIB).`,'ref');
    if(!sc)G.news(s,`${rg.n}: rezultatul votului e acceptat`,`Populația scade cu ${pc(rg.p,1)}, iar PIB cu ${pc(rg.g,1)}.`,{me:1,big:1});
    return`${rg.n}: ai acceptat rezultatul. Populația scade cu ${pc(rg.p,1)}, iar PIB cu ${pc(rg.g,1)}.`;
  }
  rg.ref=null;rg.cd=s.m+18;
  rg.sup=r1(clamp(rg.sup+8,2,95));
  c.st=clamp((c.st??50)-9);
  s.flags=s.flags||{};
  s.flags.lib=r2((s.flags.lib||0)-5);
  c.lib=clamp((c.lib??50)-5);
  G.mood(s,{nat:5,tin:-6,cla:-5});
  const o=why('Ai respins rezultatul referendumului: '+rg.n);
  for(const j of IDS)if(j!==s.me&&!s.C[j].dead&&D[j].gov==='dem')addRel(s,s.me,j,-5);
  why(o);
  addH(g,s.m,`${rg.n}: rezultat respins (stabilitate −9, democrații −5).`,'ref');
  G.news(s,`${rg.n}: rezultatul votului e respins`,'Stabilitatea scade puternic, iar democrațiile reacționează rece.',{me:1,big:1});
  return`${rg.n}: ai respins rezultatul. Stabilitatea scade cu 9 puncte, iar relațiile cu democrațiile coboară.`;
};

export const eff=(s:GameState)=>{
  const g=gOf(s),m:Nums={};
  const addM=(k:string,v:number)=>{m[k]=r2((m[k]||0)+v)};
  let gr=0,st=0,inf=0;
  if(g){
    if(Array.isArray(g.d)){
      for(const d of g.d){
        const u=UN[d.b];
        if(!u)continue;
        if(d.st===0){
          st-=.5;addM(u.g,-.6);
        }else if(d.st===1){
          gr-=u.gs;st-=2.2;inf+=u.inf;
          addM(u.g,-2.0);
          addM('cla',d.b==='prof'||d.b==='med'||d.b==='trans'?-.8:-.3);
        }else{
          gr-=u.gs*1.45;st-=3.2;inf+=u.inf*1.3+.08;
          for(const k of GROUPS)addM(k,-1.2);
          addM(u.g,-1.4);
        }
      }
    }
    if(Array.isArray(g.rd)){
      for(let i=0;i<g.rd.length;i++)st-=1.2;
    }
    if(Array.isArray(g.rg)){
      for(const rg of g.rg){
        if(rg.out)continue;
        if(rg.ref&&!rg.ref.done){
          if(rg.ref.mode==='no'){st-=2.8;addM('nat',-1.5)}
          else{st-=.7;addM('nat',-.6)}
        }
        if(rg.sup>72)st-=(rg.sup-72)*.08;
      }
    }
  }
  return{g:r3(clamp(gr,-1.5,0)),st:r2(clamp(st,-12,0)),inf:r3(clamp(inf,0,.8)),m};
};

export const aiEff=(s:GameState,id:Id)=>{
  if(!id||!s?.C?.[id]||s.C[id].dead)return{g:0,st:0};
  const e=gOf(s)?.ai?.ef?.[id];
  if(!e||s.m>=e.m)return{g:0,st:0};
  return{g:r3(e.g||0),st:r2(e.st||0)};
};

const stepStrikes=(s:GameState,g:SocState)=>{
  const c=G.me(s),ap=appOf(s),str=uStr(s),isEl=G.isEl(s);
  const un0=D[s.me]?.un??5;
  for(const b of UB){
    const u=UN[b],st=g.un[b];
    if(st.pm>=0&&s.m>=st.pm){
      const spNow=c?.sp?.[u.ix]||0;
      const need=st.ps+Math.max(.02,costR(s,b,st.pa)*.45);
      if(spNow>=need||spNow>=st.ps*1.02){
        st.an=r1(clamp(st.an-14,0,100));
        G.mood(s,{[u.g]:3});
        addH(g,s.m,`${u.n}: promisiunea de buget a fost îndeplinită.`,'grv');
      }else{
        st.an=r1(clamp(Math.max(st.an*2,st.an+24),0,100));
        st.br=(st.br||0)+1;
        G.mood(s,{[u.g]:-5});
        addH(g,s.m,`${u.n}: promisiunea nu a fost ținută, nemulțumirea se dublează.`,'grv');
        G.news(s,`${u.n}: promisiune nerespectată`,`Cheltuielile au rămas la ${pc(spNow,2)} din PIB față de ${pc(st.ps,2)} la momentul acordului.`,{me:1});
      }
      st.pm=-1;st.ps=0;st.pa=0;
    }
    const infD=Math.min(18,Math.max(-.5,(c?.inf??4)-4))*.48*u.infW;
    const sp0=Math.max(.05,c?.sp0?.[u.ix]||1);
    const spR=clamp((c?.sp?.[u.ix]??sp0)/sp0,.3,2);
    const spD=(1-spR)*8.5*u.spW;
    const unD=clamp(((c?.un??un0)-un0)*.55+Math.max(0,(c?.un??un0)-9)*.18,-1.5,4)*u.unW;
    const apD=(48-ap)*.045;
    const brD=Math.min(2.5,(st.br||0)*.8);
    const raw=infD+spD+unD+apD+brD;
    const pull=(36+str*22-st.an)*.055;
    const delta=(raw>0?raw*(.45+str*.7):raw*.8)+pull;
    st.an=r1(clamp(st.an+delta+(rnd(s)-.5)*7,0,100));
  }

  for(const d of g.d.slice()){
    const u=UN[d.b],st=g.un[d.b];
    if(s.op&&s.m-d.m0>=6){
      g.d=g.d.filter(x=>x!==d);
      st.an=r1(clamp(st.an-10,0,100));
      continue;
    }
    if(d.st===0){
      st.an=r1(clamp(st.an+.8,0,100));
      if(s.m>=d.dl){
        d.st=1;d.dl=s.m+4;
        d.sup=r1(clamp(d.sup+(ap<42?2:-2),10,92));
        G.mood(s,{[u.g]:-2.5});
        G.news(s,`${u.s}: începe greva`,`Termenul de discuții a trecut fără acord. Cer ${pc(d.ask,0)}.`,{me:1,big:1});
      }
    }else{
      st.an=r1(clamp(st.an+.6,0,100));
      const sd=((c?.inf??4)>5?1.2:-1.5)+(ap<40?1.3:-.8)+(d.st===2?-1.2:0)+(rnd(s)-.5)*2.5;
      d.sup=r1(clamp(d.sup+sd,10,92));
      if(s.m-d.m0>=5&&d.min>3&&rnd(s)<.25)d.min--;
      if(!s.op&&s.m-d.m0>=7&&rnd(s)<.3){
        g.d=g.d.filter(x=>x!==d);
        st.an=r1(clamp(st.an-10,0,100));st.cd=s.m+14;
        addH(g,s.m,`${u.n}: greva s-a stins fără acord.`,'grv');
        G.news(s,`${u.s}: greva s-a stins fără acord`,`Oamenii s-au întors la lucru după ${luni(s.m-d.m0)}. Nemulțumirea rămâne la ${nf(st.an)} din 100.`,{me:1});
        continue;
      }
      if(!s.op&&s.m>=d.dl){
        d.dl=s.m+4;
        if((s.q||[]).length<1&&s.m>=(g.c.sgrev||0)){
          (s.q??=[]).push({k:'sgrev',id:d.id});
          g.c.sgrev=s.m+6;
        }
      }
    }
  }

  const active=g.d.filter(x=>x.st>=1);
  if(active.length>=2&&ap<35&&!active.some(x=>x.st===2)){
    for(const x of active)x.st=2;
    G.news(s,'Grevă generală',`Două sectoare sunt oprite simultan, iar încrederea a coborât la ${pc(ap,0)}.`,{me:1,big:1});
    if(!s.op&&(s.q||[]).length<1&&s.m>=(g.c.sgrev||0)){
      (s.q??=[]).push({k:'sgrev',id:active[0].id});
      g.c.sgrev=s.m+6;
    }
  }

  if(!s.op&&g.d.length<2&&s.m>=(g.c.grv||0)){
    const cand=UB.filter(b=>!g.d.some(d=>d.b===b)&&g.un[b].an>57&&s.m>=(g.un[b].cd||0));
    if(cand.length){
      const b=pick(s,cand),st=g.un[b],u=UN[b];
      const wild=isEl?1:.35;
      const pOpen=clamp((st.an-52)*.014*(.4+str*.8)*wild,.02,.38);
      if(rnd(s)<pOpen){
        const ask=Math.round(clamp(7+Math.max(0,st.an-57)*.32+Math.max(0,(c?.inf??4)-4)*1.15+rnd(s)*6,5,30));
        const min=Math.round(clamp(ask*(.42+rnd(s)*.24)+(st.br?2:0),3,Math.max(3,ask-1)));
        const sup=Math.round(clamp(44+(st.an-57)*.6+(50-ap)*.35+(b==='med'||b==='prof'?8:b==='pol'?-8:0)+(rnd(s)-.5)*10,20,82));
        const id=g.id++;
        g.d.push({id,b,ask,off:0,min,dl:s.m+2,st:0,m0:s.m,sup,med:0});
        g.c.grv=s.m+2;
        const whyT=(c?.inf??4)>5?`Inflația e la ${pc(c.inf)} pe an.`:`Nemulțumirea a urcat la ${nf(st.an)} din 100.`;
        G.news(s,`${u.n}: cer creștere de ${pc(ask,0)}`,`${whyT} Negocierile durează două luni.`,{me:1});
      }
    }
  }
};

const stepRegions=(s:GameState,g:SocState)=>{
  const c=G.me(s);
  const spK=Object.keys(c?.sp0||{});
  const spAvg=spK.length?sum(spK,k=>clamp((c.sp?.[k]??c.sp0[k])/Math.max(.05,c.sp0[k]),.4,1.8))/spK.length:1;
  const spD=(1-spAvg)*1.4;
  const natD=-(((s.g?.nat?.a??50)-50)*.008);

  for(let i=0;i<g.rg.length;i++){
    const rg=g.rg[i];
    if(rg.out)continue;
    const rich=rg.g>rg.p*1.12;
    const stD=Math.max(0,(58-(c?.st??50))*.045);
    const coD=Math.max(0,((c?.corr??50)-42)*.025);
    const grD=(c?.gr??1)<0?Math.min(1.6,-c.gr*.25):(c?.gr??1)>3?-.18:0;
    let auD=0;
    if(rg.au>0){
      if(s.m<(rg.auM??-99)+24)auD=-.25*rg.au;
      else auD=rich&&rg.au>=2?.12*(rg.au-1):-.1*rg.au;
    }
    const pull=(rg.r==='eco'&&rich?.06:0)-rg.sup*.005;
    rg.sup=r1(clamp(rg.sup+stD+coD+grD+spD+auD+natD+pull+(rnd(s)-.5)*.5,2,95));

    if(rg.ref){
      if(rg.ref.done){
        if(!s.op&&(s.q||[]).length<1&&!(s.q||[]).some(q=>q.k==='sref'&&q.r===i)){
          (s.q??=[]).push({k:'sref',r:i,res:rg.ref.res,mode:rg.ref.mode});
        }
        continue;
      }
      rg.ref.pErr=r1(clamp((rg.ref.pErr||0)*.7+(rnd(s)-.5)*4,-7,7));
      rg.ref.poll=r1(clamp(rg.sup-(rg.ref.camp||0)*2.5+rg.ref.pErr,2,98));
      if(s.m>=rg.ref.m1){
        const res=r1(clamp(rg.sup-(rg.ref.camp||0)*2.6+(rnd(s)-.5)*7,3,97));
        if(res>=50){
          rg.ref.done=1;rg.ref.res=res;
          G.news(s,`${rg.n}: majoritate pentru desprindere`,`Rezultat: ${pc(res,1)}${rg.ref.mode==='no'?' (vot neautorizat)':''}.`,{me:1,big:1});
          if(!s.op&&(s.q||[]).length<1){
            (s.q??=[]).push({k:'sref',r:i,res,mode:rg.ref.mode});
          }
        }else{
          rg.sup=r1(clamp(rg.sup-10,2,95));
          rg.cd=s.m+36;
          rg.ref=null;
          c.st=clamp((c.st??50)+3);
          G.mood(s,{nat:3,cla:2});
          addH(g,s.m,`${rg.n}: referendum respins (${pc(res,1)} pentru desprindere).`,'ref');
          G.news(s,`${rg.n}: vot pentru rămânere`,`Doar ${pc(res,1)} au votat pentru desprindere.`,{me:1,big:1});
        }
      }
    }
  }

  for(const d of g.rd.slice()){
    const rg=g.rg[d.r];
    if(!rg||rg.out||rg.ref){g.rd=g.rd.filter(x=>x!==d);continue}
    if(s.m>=d.dl){
      g.rd=g.rd.filter(x=>x!==d);
      rg.sup=r1(clamp(rg.sup+3,2,95));
      rg.cd=s.m+6;
      c.st=clamp((c.st??50)-1.5);
      addH(g,s.m,`${rg.n}: cererea a rămas fără răspuns.`,'reg');
    }
  }

  if(!s.op&&g.rd.length<1&&s.m>=(g.c.reg||0)){
    const L=g.rg.map((rg,i)=>({rg,i})).filter(({rg})=>!rg.out&&!rg.ref&&s.m>=(rg.cd||0)&&rg.sup>=34);
    if(L.length){
      const {rg,i}=pick(s,L);
      const p=clamp((rg.sup-32)*.0045,.01,.14);
      if(rnd(s)<p){
        const want=rg.i&&rg.sup>=54&&(rg.au>=1||rg.sup>=64)?'ref':rg.au<3?rg.au+1:rg.i?'ref':0;
        if(!want)return;
        const id=g.id++;
        g.rd.push({id,r:i,want,dl:s.m+4,m0:s.m});
        g.c.reg=s.m+10;
        const wT=want==='ref'?'referendum':AU[want].toLowerCase();
        G.news(s,`${rg.n}: cerere de ${wT}`,`Sprijinul pentru autonomie e la ${pc(rg.sup,0)}.`,{me:1});
        if((s.q||[]).length<1&&s.m>=(g.c.sreg||0)){
          (s.q??=[]).push({k:'sreg',id});
          g.c.sreg=s.m+12;
        }
      }
    }
  }
};

const stepAI=(s:GameState,g:SocState)=>{
  const ef=g.ai.ef,cd=g.ai.cd;
  for(const id in ef)if(!s.C[id]||s.C[id].dead||s.m>=ef[id].m)delete ef[id];
  if(s.m%24===0)for(const id in cd)if(s.m>=cd[id]||!s.C[id]||s.C[id].dead)delete cd[id];
  if(rnd(s)>=1/96)return;
  const pool=Object.keys(RG||{}).filter(id=>id!==s.me&&s.C[id]&&!s.C[id].dead&&Array.isArray((RG as unknown as Record<Id,RgRaw[]>)[id])&&(RG as unknown as Record<Id,RgRaw[]>)[id].length&&(cd[id]||0)<=s.m);
  if(!pool.length)return;
  const id=pick(s,pool),row=pick(s,(RG as unknown as Record<Id,RgRaw[]>)[id]);
  if(!Array.isArray(row)||row.length<6)return;
  const rn=String(row[0]),sup0=clamp(Number.isFinite(row[5])?row[5] as number:25,5,90);
  cd[id]=s.m+120;
  if(!row[7]||rnd(s)<.55){
    ef[id]={g:0,st:2.5,m:s.m+24};
    s.C[id].st=clamp((s.C[id].st??50)+2);
    G.news(s,`${N(id)}: autonomie sporită pentru ${rn}`,'Măsura vizează reducerea tensiunilor regionale. Granițele rămân neschimbate.',{c:id});
  }else{
    ef[id]={g:-.15,st:-3.5,m:s.m+18};
    s.C[id].st=clamp((s.C[id].st??50)-4);
    G.news(s,`${N(id)}: referendum regional în ${rn}`,`Sprijinul pentru autonomie a fost estimat la ${pc(sup0,0)}. Granițele rămân neschimbate.`,{c:id});
  }
};

export const step=(s:GameState)=>{
  const g=ensure(s);
  if(s.C[s.me]&&!s.C[s.me].dead){
    stepStrikes(s,g);
    stepRegions(s,g);
  }
  stepAI(s,g);
};

export const EVS:Record<string,Ev>={
  sgrev:(s,q)=>{
    const g=gOf(s);
    const d=g?.d?.find(x=>x.id===q.id)||g?.d?.find(x=>x.st>=1);
    if(!d)return null;
    const u=UN[d.b],mid=Math.max(1,Math.round((d.ask+Math.max(d.off||0,2))/2));
    const askC=costR(s,d.b,d.ask);
    return{
      t:d.st===2?'Grevă generală':`${u.n}: termen depășit`,
      b:`Cer ${pc(d.ask,0)} (cost anual estimat: ${pc(askC,2)} din PIB). Susținerea în sondaje e de ${pc(d.sup,0)}.`,
      r:'mun',
      a:{pop:0,teh:1,dur:2},
      o:[
        [`Accepți ${pc(d.ask,0)}`,`+${pc(askC,2)} din PIB pe an`,()=>doOffer(s,d.id,d.ask)],
        [`Oferi ${pc(mid,0)}`,`+${pc(costR(s,d.b,mid),2)} din PIB dacă acceptă`,()=>doOffer(s,d.id,mid)],
        ['Impui reluarea lucrului','Scad libertățile și stabilitatea',()=>doFrc(s,d.id,1)]
      ]
    };
  },
  sreg:(s,q)=>{
    const g=gOf(s),disp=g?.rd?.find(x=>x.id===q.id);
    if(!disp)return null;
    const rg=g?.rg?.[disp.r];
    if(!rg||rg.out)return null;
    const invX=M(G.gd(s)*.0015);
    if(disp.want==='ref'){
      return{
        t:`${rg.n}: cerere de referendum`,
        b:`Sprijinul pentru autonomie e la ${pc(rg.sup,0)}, motivat prin ${RR[rg.r]||'istorie regională'}.`,
        r:'dez',
        a:{pop:0,teh:1,dur:2},
        o:[
          ['Agreezi referendum peste 8 luni','Sprijinul nu escaladează acum',()=>doRefer(s,disp.r,'leg',1)],
          ['Investești și amâni',`${invX}, sprijin −4`,()=>{
            const gs=ensure(s),r=gs.rg[disp.r],x=G.gd(s)*.0015;
            G.pay(s,x,'inf','Investiții: '+r.n);
            r.sup=r1(clamp(r.sup-4,2,95));r.icd=s.m+6;r.cd=s.m+8;
            gs.rd=gs.rd.filter(y=>y.id!==disp.id);
            addH(gs,s.m,`${r.n}: investiții de ${M(x)} în locul referendumului.`,'reg');
            return`Investiții de ${M(x)} în ${r.n}. Sprijinul scade la ${pc(r.sup,0)}.`;
          }],
          ['Declari referendumul ilegal','Stabilitate −3, reacții externe',()=>doRefer(s,disp.r,'no',1)]
        ]
      };
    }
    const lv=disp.want;
    return{
      t:`${rg.n}: cerere de autonomie`,
      b:`Cer „${AU[lv]}”. Sprijinul pentru autonomie e la ${pc(rg.sup,0)} (${RR[rg.r]||'istorie regională'}).`,
      r:'dez',
      a:{pop:0,teh:1,dur:2},
      o:[
        [`Acorzi: ${AU[lv].toLowerCase()}`,'Sprijinul pentru autonomie scade',()=>doGrant(s,disp.r,lv,1)],
        ['Investești și amâni',`${invX}, sprijin −4`,()=>{
          const gs=ensure(s),r=gs.rg[disp.r],x=G.gd(s)*.0015;
          G.pay(s,x,'inf','Investiții: '+r.n);
          r.sup=r1(clamp(r.sup-4,2,95));r.icd=s.m+6;r.cd=s.m+8;
          gs.rd=gs.rd.filter(y=>y.id!==disp.id);
          addH(gs,s.m,`${r.n}: investiții de ${M(x)} în locul autonomiei.`,'reg');
          return`Investiții de ${M(x)} în ${r.n}. Sprijinul scade la ${pc(r.sup,0)}.`;
        }],
        ['Refuzi cererea','Sprijinul urcă cu 5 puncte',()=>refuse(s,disp.r)]
      ]
    };
  },
  sref:(s,q)=>{
    const g=gOf(s),rg=g?.rg?.[q.r];
    if(!rg||rg.out)return null;
    const tip=q.mode==='no'?'neautorizat':'agreat';
    return{
      t:`${rg.n}: rezultat de referendum`,
      b:`Votul ${tip} s-a încheiat cu ${pc(q.res,1)} pentru desprindere. Regiunea are ${pc(rg.p,1)} din populație și ${pc(rg.g,1)} din PIB.`,
      r:'dez',
      a:{teh:0,dur:1},
      o:[
        ['Accepți rezultatul',`−${pc(rg.p,1)} populație, −${pc(rg.g,1)} PIB`,()=>applyIndep(s,q.r,1)],
        ['Respingi rezultatul','Stabilitate −9, relații cu democrațiile −5',()=>applyIndep(s,q.r,0)]
      ]
    };
  }
};

export const view=(s:GameState)=>{
  const g=gOf(s);
  const un=UB.map(b=>{
    const u=UN[b],st=g?.un?.[b];
    return{
      b,n:u.n,an:st?st.an:r1(24+Math.round(hash(s.me+b+(s.seed||0))*14)),
      pm:st&&st.pm>=s.m?st.pm:-1,
      last:st?.last??null,
      lm:st?.lm??null,
      br:st?.br||0
    };
  });
  const ST=['Negocieri','Grevă','Grevă generală'];
  const d=(g?.d||[]).map(x=>{
    const c=costR(s,x.b,x.ask);
    return{
      id:x.id,b:x.b,n:UN[x.b]?.n||x.b,ask:x.ask,off:x.off||0,
      st:x.st,stT:ST[x.st]||ST[0],dl:x.dl,m0:x.m0,sup:x.sup,med:x.med||0,
      cost:c,costM:M(c/100*G.gd(s)),
      h:hint(s,x.id),
      tx:`${UN[x.b]?.n||x.b}: ${ST[x.st]||ST[0].toLowerCase()}, cer ${pc(x.ask,0)}.`
    };
  });
  const rdMap=new Map((g?.rd||[]).map(x=>[x.r,x] as const));
  const rg=reg(s).map((x,i)=>{
    const dp=rdMap.get(i);
    return{
      ...x,i,rn:RR[x.r]||'istorie regională',auT:AU[x.au||0]||AU[0],
      disp:dp?{id:dp.id,want:dp.want,dl:dp.dl,tx:dp.want==='ref'?`Cere referendum până în ${dateOf(dp.dl)}.`:`Cere „${AU[dp.want]}” până în ${dateOf(dp.dl)}.`}:null
    };
  });
  return{un,d,reg:rg,out:(g?.out||[]).slice(),h:(g?.h||[]).slice(0,8)};
};
