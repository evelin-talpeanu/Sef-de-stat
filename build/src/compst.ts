// MODUL compst.js
// Companii de stat: fuziuni, divizări, redenumiri, mandate, investiții și participații
import SD from './sfd.json';
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,pc,N,V,rel,addRel,why,dateOf} from './base';
import * as G from './engine';
import * as SC from './sec';
import * as A from './ai';
import type {GameState,Id,Nums,Ev,Mine,Queued,CompFirm,CompState} from './types';
type SfdRow=[string,string|string[],number,number,number?];
type FirmLike=CompState['b0'][number]&Partial<Pick<CompFirm,'n'|'n0'|'pen'|'pt'|'mon'|'sh0'|'id'|'ls'>>;
type MdDef={n:string;d:string;pm:number;dv:number;g:number;inf:number;st:number;exp:number;bug:number;mun:number;ant:number;nat:number};

const lcS=(x:string)=>x.replace(/^./,(c:string)=>c.toLowerCase());
const fin=(x:any,f=0):number=>Number.isFinite(x)?x:f;
const r3=(x:number)=>Math.round(fin(x,0)*1000)/1000;
const z0=(x:number)=>Math.abs(x)<1e-9?0:x;
const gdOf=(s:GameState)=>Math.max(1e-4,fin(G.gd(s),D[s.me]?.gdp||0.05));

const BK_RE=/bank|banc|banq|banca|banco|banka|bonk|caixa|cassa|cr[eé]dit|financ|insur|segur|zavarov|fannie|freddie|icbc|sber|vtb|kfw|bndes|\bbdc\b|\bbgl\b|\bbna\b|\bbng\b|\bbnp\b|\bbdm\b|\bbcel\b|\bcdg\b|\bdbs\b|\bdnb\b|\bmfb\b|\bpko\b|\bpzu\b|\bsbm\b|\bstb\b|\bidc\b|housing trust|savings|post holdings|poste italiane|spuerkeess|maybank|cimb|nouvobanq|zanaco|\bcbz\b|cofide|bandesal|banobras|banreservas|nacional financiera|vnesheconom|amonatbonk|bapco|belfius|export development|caja de|\bbrou\b|\bbidv\b|industrial development corp|\bdbsa\b|banadesa/i;
const NAME_RE=/^[\p{L}\p{N} .&'\-]+$/u;
const VERT=new Set(['min-raf','raf-min','raf-tra','tra-raf','cur-min','min-cur','met-mas','mas-met','agr-hra','hra-agr','con-met','met-con','tra-con','con-tra','srv-srv','elc-mas','mas-elc']);
const SEC_MIN:Record<string,string>={agr:'agr',hra:'agr',min:'ene',raf:'ene',cur:'ene',met:'eco',mas:'eco',elc:'eco',con:'tra',tra:'tra',srv:'fin'};

const FN_INV=['Andrei','Mihai','Radu','Vlad','Horia','Tudor','Victor','Matei','Ioana','Elena','Ruxandra','Mara','Irina','Corina','Alina','Daria','Dan','Cristian','Bogdan','Sorin','Oana','Anca','Cătălin','Teodora'];
const LN_INV=['Munteanu','Dobre','Stanciu','Voicu','Lungu','Olaru','Neagu','Preda','Manea','Ciobanu','Tănase','Rusu','Ionescu','Dumitru','Popa','Marin','Vasilescu','Barbu','Sava','Nistor','Petrescu','Păun','Mocanu','Bălan'];
const invName=(s:GameState)=>pick(s,FN_INV)+' '+pick(s,LN_INV);

const cleanRaw=(x:any)=>String(x??'').replace(/[<>"`]/g,'').trim().replace(/\s+/g,' ');
const fitName=(base:string,suf:string,L:{n?:string}[])=>{
  const maxB=Math.max(2,32-suf.length);
  let nm=cleanRaw(cleanRaw(base).slice(0,maxB)+suf);
  if(nm.length<2)nm='Companie'+suf;
  let u=nm,n=2;
  const taken=new Set((L||[]).map(f=>String(f.n||'').toLowerCase()));
  while(taken.has(u.toLowerCase())){const tag=' '+n++;u=cleanRaw(nm.slice(0,32-tag.length)+tag)}
  return u;
};

const isBank=(f:FirmLike|null|undefined)=>{
  if(f?.bk===1)return true;
  if(f?.bk===0)return false;
  const ks:(string|undefined)[]=Array.isArray(f?.k)?f.k:[f?.k];
  return ks.includes('srv')&&BK_RE.test(f?.n0||f?.n||'');
};

const secNm=(s:GameState,k:string)=>SC.SK?.[k]?.n||k;
// citire sigură și pură a datelor de sector (fără a muta s.sx dacă lipsește)
const secInfo=(s:GameState,k:string)=>{
  if(s.sx){
    const sh=SC.sheet?.(s,k);
    if(sh)return{v:Math.max(1e-5,fin(sh.v,gdOf(s)*0.05)),prof:fin(sh.prof,0),u:clamp(fin(sh.u,1),0.2,1.1),st:clamp(fin(sh.st,0.2),0,1)};
  }
  const mg=fin(SC.SK?.[k]?.mg,0.25);
  const st0=typeof SC.st0==='function'?clamp(fin(SC.st0(s.me,k),0.2),0,1):0.2;
  const va=Math.max(1e-5,gdOf(s)*0.05);
  return{v:va,prof:va*mg,u:1,st:st0};
};
const secRet=(s:GameState,k:string)=>{
  const q=secInfo(s,k);
  return clamp(q.prof/Math.max(1e-5,q.v),-0.25,0.65);
};

export const MD:Record<string,MdDef>={
  pro:{n:'Profit',d:'Dividende mai mari, prețuri ușor mai sus și presiune pe locurile de muncă.',pm:1,dv:0.55,g:0,inf:0.06,st:-0.12,exp:0,bug:0.15,mun:-0.25,ant:0.15,nat:0},
  exp:{n:'Export',d:'Vinde peste graniță: creștere și export mai mari, fricțiuni cu un concurent, dividende −35%.',pm:0.9,dv:0.55*0.65/0.9,g:0.12,inf:0.01,st:0.04,exp:0.22,bug:0,mun:0.12,ant:0.25,nat:0.08},
  dom:{n:'Întâi acasă',d:'Prețuri mai mici și aprovizionare sigură acasă, dar dividende −60%.',pm:0.65,dv:0.55*0.4/0.65,g:-0.03,inf:-0.16,st:0.35,exp:-0.04,bug:-0.05,mun:0.28,ant:-0.22,nat:0.2}
};

const effOf=(f:FirmLike)=>clamp(fin(f.e,50)-(fin(f.pt,0)>0?fin(f.pen,0)*50:0),5,100);

const normFirm=(raw:any,i:number):CompFirm=>{
  const f=raw||{};
  const ks:string[]=(Array.isArray(f.k)?f.k:[f.k]).filter((k:any)=>k&&k!=='sta'&&SC.SK?.[k]).slice(0,3);
  if(!ks.length)ks.push('srv');
  const n0=cleanRaw(f.n0||f.n||'Companie')||'Companie';
  const n=cleanRaw(f.n||n0)||n0;
  const a=r3(Math.max(0.001,fin(f.a,0.01)));
  const sh=r3(clamp(fin(f.sh,100),0,100));
  const sh0=r3(clamp(fin(f.sh0,sh),0,100));
  const md=MD[f.md]?f.md:'pro';
  const md0=MD[f.md0]?f.md0:'pro';
  const e=r3(clamp(fin(f.e,50),5,100));
  const pen=r3(clamp(fin(f.pen,0),0,1));
  const pt=Math.max(0,Math.round(fin(f.pt,0)));
  const bk=f.bk===1?1:f.bk===0?0:(ks.includes('srv')&&BK_RE.test(n0)?1:0);
  const o:CompFirm={id:Math.max(1,Math.round(fin(f.id,i+1))),n,n0,k:ks,a,sh,sh0,md,md0,e,pen,pt,x0:r3(fin(f.x0,0)),inv:r3(Math.max(0,fin(f.inv,0))),bk};
  if(f.mgb!=null&&Number.isFinite(f.mgb))o.mgb=r3(f.mgb);
  if(f.spb!=null&&Number.isFinite(f.spb))o.spb=r3(f.spb);
  if(f.spt>0)o.spt=Math.round(f.spt);
  if(f.mon)o.mon=1;
  if(f.ec)o.ec=r3(f.ec);
  if(f.nw)o.nw=1;
  if(f.ab)o.ab=f.ab;
  if(f.ls)o.ls=1;
  if(f.a0>0){o.a0=r3(fin(f.a0,0));o.y=fin(f.y,0)}
  return o;
};

const mkInitial=(s:GameState):CompState=>{
  const id=s.me,rows=Array.isArray((SD as unknown as Record<Id,SfdRow[]>)[id])?(SD as unknown as Record<Id,SfdRow[]>)[id]:[];
  const c=(G.me(s)||{}) as Mine;
  const adm0=fin(c.ix0?.adm??c.ix?.adm,50);
  const L:CompFirm[]=[];
  let nid=0;
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(!Array.isArray(row)||row.length<4)continue;
    const nm=cleanRaw(row[0]);
    const k=SC.SK?.[row[1] as string]&&row[1]!=='sta'?row[1] as string:'srv';
    const a=r3(Math.max(0.001,fin(row[2],0.01)));
    const sh=r3(clamp(fin(row[3],100),0,100));
    const e=r3(clamp(50+(hash(id+':'+nm+':'+i)-0.5)*24+(adm0-50)*0.22,18,86));
    const bk=k==='srv'&&BK_RE.test(nm)?1:0;
    L.push({id:++nid,n:nm,n0:nm,k:[k],a,sh,sh0:sh,md:'pro',md0:'pro',e,pen:0,pt:0,x0:0,inv:0,bk,y:fin(row[4],0),a0:a});
  }
  const b0=L.map(f=>({k:f.k.slice(),a:f.a,sh:f.sh,md:'pro',e:f.e,bk:f.bk}));
  return{v:1,L,id:nid,cd:{},lg:[],dv:0,ab:[],b0};
};

// calcul pur pentru listă, fără mutații
const rawVal=(s:GameState,f:FirmLike)=>{
  const mult=isBank(f)?0.11:0.5;
  const effF=clamp(0.62+(effOf(f)/100)*0.76,0.3,1.5);
  return Math.max(0,fin(f.a,0))*mult*effF;
};
const scaleVals=(s:GameState,L:FirmLike[])=>{
  const cap=gdOf(s)*0.6;
  const raws=L.map(f=>rawVal(s,f));
  const tot=sum(raws);
  const fac=tot>cap&&tot>0?cap/tot:1;
  return raws.map(x=>x*fac);
};
const profFromVal=(s:GameState,f:FirmLike,v:number)=>{
  const ks=Array.isArray(f.k)&&f.k.length?f.k:['srv'];
  const sr=sum(ks,k=>secRet(s,k))/ks.length;
  const ef=effOf(f);
  const effM=clamp(0.32+(ef/100)*1.2,0.08,1.72);
  const pm=MD[f.md||'pro']?.pm??1;
  const penD=fin(f.pt,0)>0?fin(f.pen,0)*0.025*v:0;
  const lowLoss=ef<32?(32-ef)*0.0022*v:0;
  return v*sr*0.36*effM*pm-penD-lowLoss;
};
const divFromProf=(f:FirmLike,p:number)=>{
  if(!(p>0))return 0;
  const sh=clamp(fin(f.sh,0),0,100)/100;
  const ctrl=sh>=0.5?1:0.72;
  const dv=MD[f.md||'pro']?.dv??0.55;
  return p*sh*dv*ctrl;
};

const read=(s:GameState):CompState=>{
  const h:CompState|undefined=s.h11;
  if(!h||!Array.isArray(h.L))return mkInitial(s);
  const L=h.L.map((f,i)=>normFirm(f,i));
  const maxId=L.reduce((m,f)=>Math.max(m,f.id),0);
  const b0=Array.isArray(h.b0)?h.b0:L.map(f=>({k:f.k.slice(),a:f.a,sh:f.sh0,md:f.md0||'pro',e:f.e,bk:f.bk}));
  return{
    v:1,
    L,
    id:Math.max(maxId,Math.round(fin(h.id,maxId))),
    cd:h.cd&&typeof h.cd==='object'?h.cd:{},
    lg:Array.isArray(h.lg)?h.lg.slice(0,10):[],
    dv:fin(h.dv,0),
    ab:Array.isArray(h.ab)?h.ab:[],
    b0
  };
};

export const ensure=(s:GameState):CompState=>{
  const h:CompState|undefined=s.h11;
  if(!h||!Array.isArray(h.L)){
    const init=mkInitial(s);
    const vs=scaleVals(s,init.L);
    const gd=gdOf(s);
    let dv=0;
    for(let i=0;i<init.L.length;i++){
      const p=profFromVal(s,init.L[i],vs[i]);
      const d=divFromProf(init.L[i],p);
      init.L[i].x0=r3(d);
      dv+=d;
    }
    init.dv=r3(dv/gd*100);
    s.h11=init;
    return init;
  }
  h.v=1;
  h.L=h.L.map((f,i)=>normFirm(f,i));
  const maxId=h.L.reduce((m,f)=>Math.max(m,f.id),0);
  h.id=Math.max(maxId,Math.round(fin(h.id,maxId)));
  if(!h.cd||typeof h.cd!=='object')h.cd={};
  if(!Array.isArray(h.lg))h.lg=[];
  if(h.lg.length>10)h.lg.length=10;
  if(!Array.isArray(h.ab))h.ab=[];
  if(!Array.isArray(h.b0)){
    h.b0=h.L.map(f=>({k:f.k.slice(),a:f.a,sh:f.sh0,md:f.md0||'pro',e:f.e,bk:f.bk}));
  }
  if(!Number.isFinite(h.dv)){
    const vs=scaleVals(s,h.L);
    let dv=0;
    for(let i=0;i<h.L.length;i++)dv+=divFromProf(h.L[i],profFromVal(s,h.L[i],vs[i]));
    h.dv=r3(dv/gdOf(s)*100);
  }
  return h;
};

const addLg=(st:CompState,m:number,t:string)=>{
  st.lg.unshift({m,t});
  if(st.lg.length>10)st.lg.length=10;
};

const findFirm=(L:CompFirm[],id:number|string)=>L.find(f=>String(f.id)===String(id))||null;

export const val=(s:GameState,f:FirmLike|null|undefined)=>{
  if(!f)return 0;
  const st=read(s),vs=scaleVals(s,st.L);
  const idx=st.L.findIndex(x=>String(x.id)===String(f.id));
  if(idx>=0)return vs[idx];
  return Math.min(gdOf(s)*0.6,rawVal(s,f));
};

export const prof=(s:GameState,f:FirmLike|null|undefined)=>f?profFromVal(s,f,val(s,f)):0;
export const div=(s:GameState,f:FirmLike|null|undefined)=>f?divFromProf(f,prof(s,f)):0;

const firmMktShare=(s:GameState,f:FirmLike,L:FirmLike[],vs:number[])=>{
  const ks=Array.isArray(f.k)&&f.k.length?f.k:['srv'];
  let best=0;
  for(const k of ks){
    let tot=0,mine=0;
    for(let i=0;i<L.length;i++){
      const x=L[i];
      if(!x.k.includes(k))continue;
      const w=vs[i]/x.k.length;
      tot+=w;
      if(String(x.id)===String(f.id))mine+=w;
    }
    const secSt=secInfo(s,k).st;
    const sh=tot>0?clamp(mine/tot*secSt*100,1,98):0;
    if(sh>best)best=sh;
  }
  return Math.round(best*10)/10;
};

const compat=(ka:string[],kb:string[])=>{
  for(const x of ka)if(kb.includes(x))return'same';
  for(const x of ka)for(const y of kb)if(VERT.has(x+'-'+y))return'vert';
  return null;
};

const rivalForExp=(s:GameState)=>{
  const rvs=(A.W?.(s,s.me)?.v||[]).filter(i=>i&&i!==s.me&&s.C[i]&&!s.C[i].dead);
  if(rvs.length)return rvs[0];
  let best:Id|null=null,bv=-1;
  for(const i of IDS){
    if(i===s.me||!s.C[i]||s.C[i].dead)continue;
    const sc=(G.share(s,i)||0)*1000+Math.log10(1+Math.max(0,fin(s.C[i].gdp,0)))*5-(rel(s,s.me,i)>60?20:0);
    if(sc>bv){bv=sc;best=i}
  }
  return best;
};

const validName=(L:{id?:number|string;n:string}[],id:number|string,name:string)=>{
  const nm=cleanRaw(name);
  if(nm.length<2||nm.length>32)return'Numele trebuie să aibă între 2 și 32 de caractere.';
  if(!NAME_RE.test(nm))return"Numele poate conține doar litere, cifre, spații și . & - '.";
  if(L.some(x=>String(x.id)!==String(id)&&x.n.toLowerCase()===nm.toLowerCase()))return'Există deja o companie de stat cu acest nume.';
  return'';
};

// ---------- contract extern ----------
export const list=(s:GameState)=>{
  const st=read(s),vs=scaleVals(s,st.L);
  return st.L.map((f,i)=>({id:f.id,n:f.n,k:f.k.slice(),v:vs[i],sh:f.sh,md:f.md,...(f.ls?{ls:1}:{})}));
};

export const get=(s:GameState,id:number|string)=>{
  const st=read(s),vs=scaleVals(s,st.L);
  const idx=st.L.findIndex(x=>String(x.id)===String(id));
  if(idx<0)return null;
  const f=st.L[idx],p=profFromVal(s,f,vs[idx]),d=divFromProf(f,p);
  return{...f,k:f.k.slice(),v:vs[idx],val:vs[idx],prof:p,div:d,eff:effOf(f)};
};

export const ofC=(id:Id)=>{
  const rows=Array.isArray((SD as unknown as Record<Id,SfdRow[]>)[id])?(SD as unknown as Record<Id,SfdRow[]>)[id]:[];
  if(!rows.length)return[];
  const gd=Math.max(1e-4,fin(D[id]?.gdp,0.05));
  const raws=rows.map(r=>{
    const nm=cleanRaw(r[0]),k=r[1],a=Math.max(0.001,fin(r[2],0.01));
    const bk=k==='srv'&&BK_RE.test(nm);
    return a*(bk?0.11:0.5);
  });
  const tot=sum(raws),cap=gd*0.6,fac=tot>cap&&tot>0?cap/tot:1;
  return rows.map((r,i)=>({n:cleanRaw(r[0]),k:r[1],v:r3(raws[i]*fac),sh:r3(clamp(fin(r[3],100),0,100))}));
};

// ---------- mandate ----------
export const mdWhy=(s:GameState,id:number|string,md:string)=>{
  if(s.op)return'Asta decide guvernul.';
  if(!MD[md])return'Mandat necunoscut.';
  const st=read(s),f=findFirm(st.L,id);
  if(!f)return'Compania nu există.';
  if(f.md===md)return'Compania are deja acest mandat.';
  if(f.sh<20)return'Statul deține sub 20% și nu poate schimba singur mandatul.';
  if((st.cd['md'+f.id]||0)>s.m)return`Mandatul abia a fost schimbat. Îl poți modifica din ${dateOf(st.cd['md'+f.id])}.`;
  if(s.pc<3)return'Ai nevoie de 3 capital politic.';
  return'';
};

export const mdEst=(s:GameState,id:number|string,md:string)=>{
  const whyTxt=mdWhy(s,id,md);
  const st=read(s),vs=scaleVals(s,st.L);
  const idx=st.L.findIndex(x=>String(x.id)===String(id));
  if(idx<0||!MD[md])return{ok:0,why:whyTxt||'Compania nu există.',dDiv:0,dDivPct:0,g:0,inf:0,st:0,exp:0,rival:null};
  const f=st.L[idx],cur=MD[f.md||'pro'],nxt=MD[md],v=vs[idx],gd=gdOf(s);
  const d0=divFromProf(f,profFromVal(s,f,v));
  const f2={...f,md};
  const d1=divFromProf(f2,profFromVal(s,f2,v));
  const w=clamp(v/Math.max(1e-4,gd*0.25),0.08,1.5);
  return{
    ok:!whyTxt?1:0,
    why:whyTxt,
    dDiv:d1-d0,
    dDivPct:(d1-d0)/gd*100,
    g:(nxt.g-cur.g)*w*0.5,
    inf:(nxt.inf-cur.inf)*w*0.5,
    st:(nxt.st-cur.st)*w*0.5,
    exp:(nxt.exp-cur.exp)*w*0.5,
    rival:md==='exp'?rivalForExp(s):null
  };
};

export const setMd=(s:GameState,id:number|string,md:string)=>{
  const w=mdWhy(s,id,md);
  if(w)return w;
  const st=ensure(s),f=findFirm(st.L,id)!;
  const est=mdEst(s,id,md);
  const oldMd=f.md;
  s.pc-=3;
  f.md=md;
  st.cd['md'+f.id]=s.m+12;
  let rvNote='';
  if(md==='exp'){
    const rv=rivalForExp(s);
    if(rv){
      const o=why('Concurență la export: '+f.n);
      addRel(s,s.me,rv,-4);
      why(o);
      rvNote=` Relația cu ${N(rv)} scade ușor.`;
    }
  }
  const mO:Nums=md==='pro'?{bug:0.3,mun:-0.5,ant:0.3}:md==='exp'?{ant:0.7,mun:0.2,nat:0.2}:{mun:0.7,pen:0.5,ant:-0.4,nat:0.3};
  G.mood(s,mO);
  addLg(st,s.m,`${f.n}: mandat schimbat din ${MD[oldMd].n} în ${MD[md].n}.`);
  const dStr=est.dDiv>=0?`+${M(est.dDiv)}`:`−${M(Math.abs(est.dDiv))}`;
  return`${f.n} trece la mandatul „${MD[md].n}”. Dividendele estimate pe an: ${dStr}.${rvNote}`;
};

// ---------- fuziune ----------
export const mrgInfo=(s:GameState,a:number|string,b:number|string)=>{
  const st=read(s),vs=scaleVals(s,st.L);
  const ia=st.L.findIndex(x=>String(x.id)===String(a));
  const ib=st.L.findIndex(x=>String(x.id)===String(b));
  if(ia<0||ib<0||ia===ib)return null;
  const fa=st.L[ia],fb=st.L[ib];
  const uK=[...new Set([...fa.k,...fb.k])];
  const kind=compat(fa.k,fb.k);
  const sameSector=kind==='same';
  const minA=Math.min(fa.a,fb.a),sumA=Math.max(0.001,fa.a+fb.a),maxA=Math.max(0.001,Math.max(fa.a,fb.a));
  const cost=r3(Math.max(1e-4,minA*0.03));
  const penPts=clamp(Math.round(9+(minA/sumA)*18),8,18);
  const pen=r3(penPts/50);
  const pt=clamp(Math.round(12+(sameSector?3:6)+(uK.length>2?3:0)+(minA/maxA)*4),12,24);
  const adm=fin(G.me(s)?.ix?.adm,50);
  const save=adm>=50?Math.round(4+clamp((adm-50)/40,0,1)*5):-Math.round(1+clamp((50-adm)/40,0,1)*5);
  // simulare cotă de piață după fuziune
  const rest=st.L.filter((_,i)=>i!==ia&&i!==ib);
  const tmp:FirmLike={id:-1,n:fa.n,n0:fa.n0,k:uK,a:fa.a+fb.a,sh:(fa.sh*fa.a+fb.sh*fb.a)/sumA,md:fa.md,e:(fa.e*fa.a+fb.e*fb.a)/sumA,pen:0,pt:0,bk:(isBank(fa)||isBank(fb))?1:0};
  const simL:FirmLike[]=[...rest,tmp],simV=scaleVals(s,simL);
  const share=firmMktShare(s,tmp,simL,simV);
  const p1=fa.n.split(' ')[0].slice(0,14),p2=fb.n.split(' ')[0].slice(0,14);
  const name=fitName(p1===p2?p1+' Grup':p1+' '+p2,'',rest);
  return{cost,pt,pen,penPts,save,share,sameSector,kind,k:uK,name};
};

export const mrgWhy=(s:GameState,a:number|string,b:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  if(String(a)===String(b))return'Alege două companii diferite.';
  const st=read(s),fa=findFirm(st.L,a),fb=findFirm(st.L,b);
  if(!fa||!fb)return'Una dintre companii nu există.';
  if(fa.sh<50||fb.sh<50)return'Doar companiile cu cel puțin 50% participație de stat pot fuziona.';
  const uK=[...new Set([...fa.k,...fb.k])];
  if(uK.length>3)return'O companie rezultată poate avea cel mult 3 sectoare.';
  if(!compat(fa.k,fb.k))return'Sectoarele nu sunt identice și nici legate pe lanțul de producție.';
  const info=mrgInfo(s,a,b)!;
  if(s.pc<8)return'Ai nevoie de 8 capital politic.';
  if(s.fund<info.cost)return`Costul fuziunii este ${M(info.cost)}. Fondul are ${M(s.fund)}.`;
  return'';
};

export const merge=(s:GameState,a:number|string,b:number|string,name?:string)=>{
  const w=mrgWhy(s,a,b);
  if(w)return w;
  const st=ensure(s),fa=findFirm(st.L,a)!,fb=findFirm(st.L,b)!;
  const info=mrgInfo(s,a,b)!;
  const rest=st.L.filter(x=>x!==fa&&x!==fb);
  const nm=name?cleanRaw(name):info.name;
  const nw=validName(rest,-1,nm);
  if(nw)return nw;
  s.pc-=8;
  G.pay(s,info.cost,'adm','Fuziune: '+nm);
  const sumA=Math.max(0.001,fa.a+fb.a);
  const nfObj:CompFirm={
    id:++st.id,
    n:nm,
    n0:fa.n0,
    k:info.k,
    a:r3(fa.a+fb.a),
    sh:r3(clamp((fa.sh*fa.a+fb.sh*fb.a)/sumA,0,100)),
    sh0:r3(clamp((fa.sh0*fa.a+fb.sh0*fb.a)/sumA,0,100)),
    md:fa.a>=fb.a?fa.md:fb.md,
    md0:'pro',
    e:r3(clamp((fa.e*fa.a+fb.e*fb.a)/sumA,5,100)),
    pen:info.pen,
    pt:info.pt,
    mgb:info.save,
    x0:r3(fa.x0+fb.x0),
    inv:r3(fa.inv+fb.inv),
    bk:(isBank(fa)||isBank(fb))?1:0
  };
  if(info.share>50)nfObj.mon=1;
  st.L=[...rest,nfObj];
  addLg(st,s.m,`Fuziune: ${fa.n} și ${fb.n} au format ${nm}.`);
  G.mood(s,{bug:-0.4,ant:0.5});
  let extra='';
  if(info.share>50){
    extra=` Cota estimată în sector trece de ${pc(info.share,0)}.`;
    if(G.U.inEU(s)&&!s.op&&s.q.length<1&&(st.cd.ev||0)<=s.m){
      s.q.push({k:'smon',fid:nfObj.id,sh:info.share});
      st.cd.ev=s.m+5;
      extra+=' Autoritatea europeană de concurență cere explicații.';
    }
  }
  const efTxt=info.save>=0?`+${info.save}`:`−${Math.abs(info.save)}`;
  if(info.share>50||info.cost>gdOf(s)*0.001){
    G.news(s,`Fuziune de stat: ${nm}`,`${fa.n} și ${fb.n} se unesc. Integrarea durează ${info.pt} luni.`,{me:1});
  }
  return`${nm} s-a format. Cost: ${M(info.cost)}. Eficiența scade cu ${info.penPts} puncte timp de ${info.pt} luni, apoi se ajustează cu ${efTxt} puncte.${extra}`;
};

// ---------- divizare ----------
const splCost=(f:FirmLike)=>r3(Math.max(1e-4,fin(f.a,0.01)*0.015));

export const splWhy=(s:GameState,id:number|string)=>{
  if(s.op)return'Asta decide guvernul.';
  const st=read(s),f=findFirm(st.L,id);
  if(!f)return'Compania nu există.';
  if(f.sh<50)return'Statul deține sub 50% și nu poate diviza compania.';
  if(st.L.length>=16)return'Ai deja 16 companii de stat în portofoliu.';
  if(f.a<0.015)return'Compania este prea mică pentru a fi divizată.';
  if(s.pc<5)return'Ai nevoie de 5 capital politic.';
  const cost=splCost(f);
  if(s.fund<cost)return`Costul divizării este ${M(cost)}. Fondul are ${M(s.fund)}.`;
  return'';
};

export const split=(s:GameState,id:number|string,part?:string|{k?:string;n1?:string;n2?:string}|string[])=>{
  const w=splWhy(s,id);
  if(w)return w;
  const st=ensure(s),idx=st.L.findIndex(x=>String(x.id)===String(id));
  const f=st.L[idx],rest=st.L.filter((_,i)=>i!==idx);
  let k1:string[],k2:string[],w1=0.5;
  if(f.k.length>1){
    const pickK=typeof part==='string'?part:(part as {k?:string})?.k;
    const first=pickK&&f.k.includes(pickK)?pickK:f.k[0];
    k1=[first];
    k2=f.k.filter(x=>x!==first);
    w1=k1.length/f.k.length;
  }else{
    k1=f.k.slice();
    k2=f.k.slice();
  }
  const nArr=Array.isArray(part)?part:[(part as {n1?:string;n2?:string})?.n1,(part as {n1?:string;n2?:string})?.n2];
  const def1=fitName(f.n,' Producție',rest);
  const nm1=nArr[0]?cleanRaw(nArr[0]):def1;
  const nw1=validName(rest,-1,nm1);
  if(nw1)return nw1;
  const def2=fitName(f.n,' Rețele',[...rest,{n:nm1}]);
  const nm2=nArr[1]?cleanRaw(nArr[1]):def2;
  const nw2=validName([...rest,{n:nm1}],-1,nm2);
  if(nw2)return nw2;
  const cost=splCost(f);
  s.pc-=5;
  G.pay(s,cost,'adm','Divizare: '+f.n);
  const a1=r3(f.a*w1),a2=r3(Math.max(0.001,f.a-a1));
  const eStart=r3(clamp(f.e-1.5,5,100));
  const f1:CompFirm={...f,id:f.id,n:nm1,k:k1,a:a1,e:eStart,pen:0,pt:0,spb:4.5,spt:12,x0:r3(f.x0*w1),inv:r3(f.inv*w1),mon:0,bk:k1.includes('srv')&&f.bk?1:0};
  const f2:CompFirm={...f,id:++st.id,n:nm2,k:k2,a:a2,e:eStart,pen:0,pt:0,spb:4.5,spt:12,x0:r3(f.x0*(1-w1)),inv:r3(f.inv*(1-w1)),mon:0,bk:k2.includes('srv')&&f.bk?1:0};
  delete f1.mgb;delete f2.mgb;
  st.L=[...rest,f1,f2];
  addLg(st,s.m,`Divizare: ${f.n} în ${nm1} și ${nm2}.`);
  G.mood(s,{mun:-0.3,ant:0.7});
  return`${f.n} a fost divizată în „${nm1}” și „${nm2}”. Cost: ${M(cost)}. Eficiența urcă ușor peste 12 luni.`;
};

// ---------- redenumire ----------
export const renWhy=(s:GameState,id:number|string,name:string)=>{
  if(s.op)return'Asta decide guvernul.';
  const st=read(s),f=findFirm(st.L,id);
  if(!f)return'Compania nu există.';
  if((st.cd['ren'+f.id]||0)>s.m)return`Poți redenumi din nou compania din ${dateOf(st.cd['ren'+f.id])}.`;
  return validName(st.L,f.id,name);
};

export const rename=(s:GameState,id:number|string,name:string)=>{
  const w=renWhy(s,id,name);
  if(w)return w;
  const st=ensure(s),f=findFirm(st.L,id)!;
  const old=f.n;
  f.n=cleanRaw(name);
  st.cd['ren'+f.id]=s.m+1;
  addLg(st,s.m,`Redenumire: ${old} devine ${f.n}.`);
  return`Compania „${old}” se numește acum „${f.n}”.`;
};

// ---------- investiții ----------
const invCost=(s:GameState,f:FirmLike,z:number)=>{
  const q=clamp(Math.round(fin(z,1)),1,3);
  const gd=gdOf(s),v=val(s,f);
  const base=Math.max(gd*0.0006,Math.min(gd*0.007,v*0.075));
  return r3(base*[0,1,2.2,4][q]);
};

export const invW=(s:GameState,id:number|string,z=1)=>{
  if(s.op)return'Asta decide guvernul.';
  const st=read(s),f=findFirm(st.L,id);
  if(!f)return'Compania nu există.';
  const q=Math.round(fin(z,1));
  if(q<1||q>3)return'Nivelul investiției trebuie să fie 1, 2 sau 3.';
  const cost=invCost(s,f,q);
  if(s.fund<cost)return`Investiția costă ${M(cost)}. Fondul are ${M(s.fund)}.`;
  return'';
};

export const inv=(s:GameState,id:number|string,z=1)=>{
  const w=invW(s,id,z);
  if(w)return w;
  const st=ensure(s),f=findFirm(st.L,id)!;
  const q=clamp(Math.round(fin(z,1)),1,3);
  const cost=invCost(s,f,q);
  G.pay(s,cost,'cer','Investiție: '+f.n);
  const addA=cost/(isBank(f)?0.16:0.68);
  f.a=r3(f.a+addA);
  f.e=r3(clamp(f.e+q*0.8,5,100));
  f.inv=r3(fin(f.inv,0)+cost);
  const sx=SC.ensure(s);
  for(const k of f.k){
    if(sx.q?.[k]!=null){
      const vaK=Math.max(1e-4,fin(SC.sheet?.(s,k)?.v,gdOf(s)*0.04));
      const bump=clamp((cost/vaK)*0.055/f.k.length,0.002,0.032);
      sx.q[k]=r3(clamp(sx.q[k]*(1+bump),0.2,6));
    }
  }
  addLg(st,s.m,`Investiție de ${M(cost)} în ${f.n}.`);
  G.mood(s,{mun:0.35*q,ant:0.25*q});
  return`Ai investit ${M(cost)} în ${f.n}. Activele au ajuns la ${M(f.a)}.`;
};

// ---------- vânzare / răscumpărare ----------
const mkF=(s:GameState,f:FirmLike)=>f.ls&&s.b17?.has?clamp(1+fin(s.b17.dv,0)/100,.2,3):1;
const sellPrice=(s:GameState,f:FirmLike,pct:number)=>{
  const c=(G.me(s)||{}) as Mine;
  if(f.ls)return r3(val(s,f)*(pct/100)*mkF(s,f)*.98);
  const disc=clamp(0.74+(fin(c.st,50)-50)*0.005-(fin(c.corr,40)-35)*0.004,0.38,1.05);
  return r3(val(s,f)*(pct/100)*disc);
};
const buyPrice=(s:GameState,f:FirmLike,pct:number)=>{
  const c=(G.me(s)||{}) as Mine;
  if(f.ls)return r3(val(s,f)*(pct/100)*mkF(s,f)*(f.sh<50&&f.sh+pct>=50?1.1:1.03));
  const prem=clamp(1.06+(fin(c.corr,40)-35)*0.002+(f.sh<50&&f.sh+pct>=50?0.07:0),1,1.3);
  return r3(val(s,f)*(pct/100)*prem);
};

export const sellWhy=(s:GameState,id:number|string,pct=10)=>{
  if(s.op)return'Asta decide guvernul.';
  if(pct!==10&&pct!==25)return'Poți vinde doar 10% sau 25%.';
  const st=read(s),f=findFirm(st.L,id);
  if(!f)return'Compania nu există.';
  if(f.sh<pct)return`Statul deține doar ${pc(f.sh,0)} din companie.`;
  return'';
};

export const sell=(s:GameState,id:number|string,pct=10)=>{
  const w=sellWhy(s,id,pct);
  if(w)return w;
  const st=ensure(s),f=findFirm(st.L,id)!;
  const price=sellPrice(s,f,pct);
  const wasCtrl=f.sh>=50;
  f.sh=r3(clamp(f.sh-pct,0,100));
  G.earn(s,price,'adm','Vânzare acțiuni: '+f.n);
  const sx=SC.ensure(s);
  const wt=clamp(val(s,f)/Math.max(1e-4,gdOf(s)*0.08),0.1,1);
  for(const k of f.k){
    if(sx.st?.[k]!=null)sx.st[k]=r3(clamp(sx.st[k]-(pct/100)*0.18*wt/f.k.length,0,1));
  }
  addLg(st,s.m,`Vânzare ${pct}% din ${f.n} pentru ${M(price)}.`);
  G.mood(s,pct===25?{ant:1.4,mun:-1.3,nat:-0.8}:{ant:0.6,mun:-0.5,nat:-0.3});
  if(pct===25||price>gdOf(s)*0.004){
    G.news(s,`Statul vinde ${pct}% din ${f.n}`,`Încasare: ${M(price)}. Participația rămâne la ${pc(f.sh,0)}.`,{me:1});
  }
  const drop=wasCtrl&&f.sh<50?' Sub 50% nu mai poate fuziona și plătește dividende reduse.':'';
  return`Ai vândut ${pct}% din ${f.n} pentru ${M(price)}. Statul mai are ${pc(f.sh,0)}.${drop}`;
};

// listare la bursă: orice procent, prețul vine din burs.js
export const float=(s:GameState,id:number|string,pct:number,price:number)=>{
  const st=ensure(s),f=findFirm(st.L,id);
  if(!f)return;
  f.sh=r3(clamp(f.sh-pct,0,100));f.ls=1;
  G.earn(s,price,'adm','Listare la bursă: '+f.n);
  const sx=SC.ensure(s),wt=clamp(val(s,f)/Math.max(1e-4,gdOf(s)*0.08),0.1,1);
  for(const k of f.k)if(sx.st?.[k]!=null)sx.st[k]=r3(clamp(sx.st[k]-(pct/100)*0.18*wt/f.k.length,0,1));
  addLg(st,s.m,`Listare la bursă: ${pct}% din ${f.n}, ${M(price)}.`);
  G.mood(s,{ant:.4+pct*.03,mun:-.3-pct*.03,nat:-.2-pct*.02});
};

export const buyWhy=(s:GameState,id:number|string,pct=10)=>{
  if(s.op)return'Asta decide guvernul.';
  if(pct!==10&&pct!==25)return'Poți cumpăra doar 10% sau 25%.';
  const st=read(s),f=findFirm(st.L,id);
  if(!f)return'Compania nu există.';
  if(100-f.sh<pct)return`Mai sunt doar ${pc(100-f.sh,0)} în afara statului.`;
  const cost=buyPrice(s,f,pct);
  if(s.fund<cost)return`Răscumpărarea costă ${M(cost)}. Fondul are ${M(s.fund)}.`;
  return'';
};

export const buy=(s:GameState,id:number|string,pct=10)=>{
  const w=buyWhy(s,id,pct);
  if(w)return w;
  const st=ensure(s),f=findFirm(st.L,id)!;
  const cost=buyPrice(s,f,pct);
  f.sh=r3(clamp(f.sh+pct,0,100));
  G.pay(s,cost,'adm','Răscumpărare acțiuni: '+f.n);
  const sx=SC.ensure(s);
  const wt=clamp(val(s,f)/Math.max(1e-4,gdOf(s)*0.08),0.1,1);
  for(const k of f.k){
    if(sx.st?.[k]!=null)sx.st[k]=r3(clamp(sx.st[k]+(pct/100)*0.18*wt/f.k.length,0,1));
  }
  addLg(st,s.m,`Răscumpărare ${pct}% din ${f.n} pentru ${M(cost)}.`);
  G.mood(s,pct===25?{mun:0.8,nat:0.8,ant:-0.9}:{mun:0.35,nat:0.35,ant:-0.4});
  return`Ai răscumpărat ${pct}% din ${f.n} pentru ${M(cost)}. Statul are acum ${pc(f.sh,0)}.`;
};

// ---------- companie nouă ----------
const newCost=(s:GameState)=>r3(Math.max(1e-5,gdOf(s)*0.0015));

export const newWhy=(s:GameState,k:string)=>{
  if(s.op)return'Asta decide guvernul.';
  if(!k||k==='sta'||!SC.SK?.[k])return'Sector invalid.';
  if(read(s).L.length>=16)return'Ai deja 16 companii de stat în portofoliu.';
  const cost=newCost(s);
  if(s.fund<cost)return`Înființarea costă ${M(cost)}. Fondul are ${M(s.fund)}.`;
  return'';
};

export const found=(s:GameState,k:string,name?:string)=>{
  const w=newWhy(s,k);
  if(w)return w;
  const st=ensure(s);
  const defNm=fitName('Compania '+secNm(s,k).split(',')[0],'',st.L);
  const nm=name?cleanRaw(name):defNm;
  const nw=validName(st.L,-1,nm);
  if(nw)return nw;
  const cost=newCost(s);
  G.pay(s,cost,'cer','Companie nouă: '+nm);
  const f={id:++st.id,n:nm,n0:nm,k:[k],a:r3(Math.max(0.001,cost*2)),sh:100,sh0:100,md:'pro',md0:'pro',e:35,pen:0,pt:0,x0:0,inv:cost,bk:0,nw:1};
  st.L.push(f);
  const sx=SC.ensure(s);
  if(sx.st?.[k]!=null)sx.st[k]=r3(clamp(sx.st[k]+0.015,0,1));
  addLg(st,s.m,`Înființare: ${nm} (${lcS(secNm(s,k))}).`);
  G.mood(s,{mun:0.8,nat:0.5,ant:-0.4});
  G.news(s,`Companie de stat nouă: ${nm}`,`Sector: ${lcS(secNm(s,k))}. Capital inițial: ${M(cost)}.`,{me:1});
  return`„${nm}” a fost înființată cu ${M(cost)}. Eficiența de pornire este 35 din 100.`;
};

// ---------- anexări ----------
export const absorb=(s:GameState,fromId:Id)=>{
  const st=ensure(s);
  if(!fromId||fromId===s.me||st.ab.includes(fromId))return'';
  const rows=(Array.isArray((SD as unknown as Record<Id,SfdRow[]>)[fromId])?(SD as unknown as Record<Id,SfdRow[]>)[fromId]:[]).slice().sort((a,b)=>fin(b[2],0)-fin(a[2],0)).slice(0,2);
  st.ab.push(fromId);
  if(!rows.length)return'';
  const added:string[]=[];
  for(const row of rows){
    const rawNm=cleanRaw(row[0]);
    const nm=fitName(rawNm,'',st.L);
    const k=SC.SK?.[row[1] as string]&&row[1]!=='sta'?row[1] as string:'srv';
    const a=r3(Math.max(0.001,fin(row[2],0.01)));
    const sh=r3(clamp(fin(row[3],100),0,100));
    const e=r3(clamp(42+(hash(fromId+':'+rawNm)-0.5)*16,28,60));
    const bk=k==='srv'&&BK_RE.test(rawNm)?1:0;
    st.L.push({id:++st.id,n:nm,n0:rawNm,k:[k],a,sh,sh0:sh,md:'pro',md0:'pro',e,pen:0.24,pt:12,x0:0,inv:0,bk,ab:fromId});
    added.push(nm);
  }
  addLg(st,s.m,`Preluate după anexare (${N(fromId)}): ${added.join(', ')}.`);
  G.news(s,`Statul preia companii din ${N(fromId)}`,added.join(', ')+'. Integrarea durează 12 luni.',{me:1});
  return`Au fost preluate: ${added.join(', ')}.`;
};

// ---------- efecte ----------
const calcMetrics=(s:GameState,L:FirmLike[])=>{
  if(!L.length)return{g:0,st:0,inf:0,exp:0,rev:0,bug:0,mun:0,ant:0,nat:0};
  const gd=gdOf(s),vs=scaleVals(s,L);
  let g=0,st=0,inf=0,exp=0,dv=0,bug=0,mun=0,ant=0,nat=0;
  for(let i=0;i<L.length;i++){
    const f=L[i],v=vs[i],w=v/gd;
    const m=MD[f.md||'pro']||MD.pro;
    const ef=effOf(f);
    const p=profFromVal(s,f,v);
    dv+=divFromProf(f,p);
    g+=((ef-50)*0.0016+m.g*0.42-(fin(f.pt,0)>0?fin(f.pen,0)*0.08:0))*w*4.2;
    st+=(m.st+(ef-50)*0.004)*w*5.5;
    inf+=(m.inf+(f.mon?0.12:0))*w*4.8;
    exp+=m.exp*w*4.2;
    const shD=(fin(f.sh,0)-fin(f.sh0??f.sh,0))/100;
    bug+=(m.bug*w*4+shD*0.35);
    mun+=(m.mun*w*4+shD*0.45);
    ant+=(m.ant*w*4-shD*0.45);
    nat+=(m.nat*w*4+shD*0.35);
  }
  return{g,st,inf,exp,rev:dv/gd*100,bug,mun,ant,nat};
};

export const eff=(s:GameState)=>{
  const st=read(s);
  const cur=calcMetrics(s,st.L);
  const base=calcMetrics(s,st.b0);
  const ec=sum(st.L,f=>fin(f.ec,0));
  return{
    g:z0(clamp(cur.g-base.g,-0.25,0.25)),
    st:z0(clamp(cur.st-base.st,-1.5,1.5)),
    inf:z0(clamp(cur.inf-base.inf,-0.4,0.4)),
    exp:z0(clamp(cur.exp-base.exp,-0.3,0.5)),
    rev:z0(clamp(cur.rev-base.rev,-1,1)),
    corr:z0(clamp(ec,-3,3)),
    lib:0,
    m:{
      bug:z0(clamp(cur.bug-base.bug,-1.5,1.5)),
      mun:z0(clamp(cur.mun-base.mun,-1.5,1.5)),
      ant:z0(clamp(cur.ant-base.ant,-1.5,1.5)),
      nat:z0(clamp(cur.nat-base.nat,-1.5,1.5))
    }
  };
};

export const aiEff=()=>({g:0,st:0});

// ---------- pasul lunar ----------
export const step=(s:GameState)=>{
  const st=ensure(s);
  for(const f of st.L){
    if(f.pt>0){
      f.pt--;
      if(f.pt<=0){
        f.pt=0;
        f.pen=0;
        if(f.mgb!=null){
          f.e=r3(clamp(f.e+f.mgb,5,100));
          addLg(st,s.m,`${f.n}: integrarea s-a încheiat (eficiență ${f.mgb>=0?'+':'−'}${nf(Math.abs(f.mgb),0)}).`);
          delete f.mgb;
        }
      }
    }
    if(f.spt!>0){
      f.spt!--;
      if(f.spt!<=0){
        f.e=r3(clamp(f.e+(f.spb||0),5,100));
        addLg(st,s.m,`${f.n}: eficiența a crescut după divizare.`);
        delete f.spb;
        delete f.spt;
      }
    }
  }
  // anexări
  for(const id of IDS){
    if(id!==s.me&&s.C[id]?.dead&&s.C[id]?.own===s.me&&!st.ab.includes(id))absorb(s,id);
  }
  // actualizare dividend anualizat
  const vs=scaleVals(s,st.L);
  let dvSum=0;
  for(let i=0;i<st.L.length;i++)dvSum+=divFromProf(st.L[i],profFromVal(s,st.L[i],vs[i]));
  const dvPct=dvSum/gdOf(s)*100;
  st.dv=r3((fin(st.dv,dvPct)*11+dvPct)/12);

  // evenimente politice: cel mult unul la 5 luni
  if(!s.op&&st.L.length>0&&s.q.length<1&&(st.cd.ev||0)<=s.m&&rnd(s)<0.09){
    const pool:Queued[]=[];
    for(let i=0;i<st.L.length;i++){
      const f=st.L[i],v=vs[i],p=profFromVal(s,f,v);
      if(G.U.inEU(s)&&f.mon&&f.sh>=50){
        const sh=firmMktShare(s,f,st.L,vs);
        if(sh>50)pool.push({k:'smon',fid:f.id,sh});
      }
      if(p<=0.002*v||effOf(f)<42){
        pool.push({k:'spier',fid:f.id,loss:r3(Math.max(gdOf(s)*0.0005,Math.abs(Math.min(0,p))+v*0.025))});
      }
      if(f.md==='dom'&&f.sh>=50){
        pool.push({k:'spret',fid:f.id});
      }
      if(p>0.045*v&&f.sh>=50){
        pool.push({k:'sgrv',fid:f.id,bonus:r3(Math.max(gdOf(s)*0.0004,p*0.18))});
      }
      if(f.sh>=50){
        const p1=invName(s);
        let p2=invName(s);
        if(p2===p1)p2=invName(s);
        pool.push({k:'sdir',fid:f.id,p1,s1:Math.round(68+rnd(s)*20),pc1:Math.round(4+rnd(s)*2),p2,s2:Math.round(32+rnd(s)*18),c2:r3(1.2+rnd(s)*1.6)});
      }
    }
    if(pool.length){
      const q=pick(s,pool);
      s.q.push(q);
      st.cd.ev=s.m+5;
    }
  }
};

// ---------- decizii ----------
const evMin=(f:FirmLike)=>SEC_MIN[f.k?.[0]]||'eco';

export const EVS:Record<string,Ev>={
  sdir:(s,q)=>{
    const st=read(s),f=findFirm(st.L,q.fid);
    if(!f)return null;
    const p1=q.p1||'Andrei Munteanu',p2=q.p2||'Mihai Dobre';
    const s1=fin(q.s1,76),pc1=fin(q.pc1,5),s2=fin(q.s2,40),c2=fin(q.c2,1.8);
    return{
      t:`Conducere nouă la ${f.n}`,
      b:`Consiliul de administrație propune doi candidați pentru postul de director: ${p1} (competență ${nf(s1,0)}) sau ${p2} (competență ${nf(s2,0)}, sprijinit de partid).`,
      r:evMin(f),
      a:{pop:1,teh:0,dur:0},
      o:[
        [`Numire: ${p1}`,`−${pc1} capital politic, eficiență mai mare`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          s.pc=Math.max(0,s.pc-pc1);
          const dE=Math.max(2,Math.round((s1-50)*0.14));
          x.e=r3(clamp(x.e+dE,5,100));
          x.ec=r3(fin(x.ec,0)-0.5);
          addLg(h,s.m,`${x.n}: director profesionist (${p1}).`);
          G.mood(s,{ant:0.7,cla:0.5});
          return`${p1} preia ${x.n}. Eficiența crește cu ${dE} puncte.`;
        }],
        [`Numire: ${p2}`,`+4 capital politic, risc de corupție +${nf(c2,1)}`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          s.pc=clamp(s.pc+4);
          const dE=Math.max(1,Math.round((55-s2)*0.12));
          x.e=r3(clamp(x.e-dE,5,100));
          x.ec=r3(fin(x.ec,0)+c2*0.6);
          addLg(h,s.m,`${x.n}: numire politică (${p2}).`);
          G.mood(s,{bug:0.6,cla:-0.7});
          return`${p2} preia ${x.n}. Eficiența scade cu ${dE} puncte, iar partidul câștigă un om de încredere.`;
        }],
        ['Interimat prelungit','Fără cost politic, eficiența scade puțin',()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          x.e=r3(clamp(x.e-1,5,100));
          return`Consiliul prelungește interimatul la ${x.n}. Deciziile mari se amână.`;
        }]
      ]
    };
  },

  spier:(s,q)=>{
    const st=read(s),f=findFirm(st.L,q.fid);
    if(!f)return null;
    const loss=fin(q.loss,Math.max(1e-4,val(s,f)*0.03));
    const sellP=f.sh>=25?25:10;
    const earn=sellPrice(s,f,sellP);
    return{
      t:`Pierderi la ${f.n}`,
      b:`Compania are rezultate slabe și cere un sprijin estimat la ${M(loss)} pentru a acoperi gaura din buget.`,
      r:evMin(f),
      a:{pop:0,teh:1,dur:1},
      o:[
        ['Acoperi din fond',`${M(loss)} din fond, fără concedieri`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          G.pay(s,loss,'cer','Acoperire pierderi: '+x.n);
          x.e=r3(clamp(x.e-0.5,5,100));
          addLg(h,s.m,`${x.n}: pierderi acoperite cu ${M(loss)}.`);
          G.mood(s,{mun:1.1,bug:0.4,ant:-0.6});
          return`Ai virat ${M(loss)} către ${x.n}. Angajații își păstrează locurile de muncă.`;
        }],
        ['Restructurare cu concedieri','Eficiență +6, nemulțumire sindicală',()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          x.e=r3(clamp(x.e+6,5,100));
          addLg(h,s.m,`${x.n}: restructurare cu reduceri de personal.`);
          G.mood(s,{mun:-2.2,ant:1.1});
          return`Conducerea aplică planul de restructurare la ${x.n}. Eficiența crește cu 6 puncte.`;
        }],
        [`Vinzi ${sellP}% din acțiuni`,`Încasezi ${M(earn)}, statul pierde control`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          if(x.sh<sellP)return'Statul nu mai are destule acțiuni de vândut.';
          x.sh=r3(clamp(x.sh-sellP,0,100));
          G.earn(s,earn,'adm','Vânzare acțiuni: '+x.n);
          addLg(h,s.m,`${x.n}: vândut ${sellP}% pentru ${M(earn)}.`);
          G.mood(s,{ant:0.9,mun:-1.2,nat:-0.7});
          return`Statul vinde ${sellP}% din ${x.n} pentru ${M(earn)} și mai deține ${pc(x.sh,0)}.`;
        }]
      ]
    };
  },

  sgrv:(s,q)=>{
    const st=read(s),f=findFirm(st.L,q.fid);
    if(!f)return null;
    const bonus=fin(q.bonus,Math.max(1e-4,gdOf(s)*0.0005));
    return{
      t:`Grevă de avertisment la ${f.n}`,
      b:`Angajații cer ${M(bonus)} din profitul ultimului an sub formă de prime și salarii mai mari.`,
      r:'mun',
      a:{pop:0,teh:1,dur:2},
      o:[
        ['Aprobi primele',`${M(bonus)} din fond, liniște în companie`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          G.pay(s,bonus,'soc','Prime angajați: '+x.n);
          x.e=r3(clamp(x.e+1,5,100));
          G.mood(s,{mun:2.2,bug:0.5});
          addLg(h,s.m,`${x.n}: prime acordate angajaților.`);
          return`Angajații din ${x.n} primesc ${M(bonus)} și reiau lucrul imediat.`;
        }],
        ['Oferi jumătate',`${M(bonus*0.5)} din fond, acord moderat`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          G.pay(s,bonus*0.5,'soc','Prime parțiale: '+x.n);
          x.e=r3(clamp(x.e+0.5,5,100));
          G.mood(s,{mun:0.5});
          addLg(h,s.m,`${x.n}: acord parțial cu sindicatele.`);
          return`Sindicatele acceptă ${M(bonus*0.5)} la ${x.n} și suspendă protestele.`;
        }],
        ['Refuzi cererea','Eficiență −2, nemulțumire mare',()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          x.e=r3(clamp(x.e-2,5,100));
          G.mood(s,{mun:-2.3,ant:0.5});
          addLg(h,s.m,`${x.n}: grevă după refuzul primelor.`);
          return`Activitatea încetinește la ${x.n}. Eficiența coboară cu 2 puncte.`;
        }]
      ]
    };
  },

  smon:(s,q)=>{
    const st=read(s),f=findFirm(st.L,q.fid);
    if(!f)return null;
    const sh=fin(q.sh,firmMktShare(s,f,st.L,scaleVals(s,st.L)));
    const pSell=f.sh>=25?25:10;
    const earn=sellPrice(s,f,pSell);
    const fine=r3(Math.max(1e-4,G.unit(s)*2));
    return{
      t:`Semnal de concurență: ${f.n}`,
      b:`Autoritatea de concurență estimează că ${f.n} controlează ${pc(sh,0)} din piață și cere măsuri pentru a evita un monopol.`,
      r:'eco',
      a:{pop:2,teh:1,dur:2},
      o:[
        [`Vinzi ${pSell}% din companie`,`Încasezi ${M(earn)}, presiunea pe preț scade`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          if(x.sh>=pSell)x.sh=r3(clamp(x.sh-pSell,0,100));
          delete x.mon;
          G.earn(s,earn,'adm','Vânzare concurență: '+x.n);
          G.mood(s,{ant:1,nat:-0.8});
          addLg(h,s.m,`${x.n}: vândut ${pSell}% la cererea de concurență.`);
          return`Ai vândut ${pSell}% din ${x.n} pentru ${M(earn)}. Investigația se închide.`;
        }],
        ['Divizezi compania','Două entități mai mici, dispare monopolul',()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          delete x.mon;
          const cost=splCost(x);
          G.pay(s,cost,'adm','Divizare concurență: '+x.n);
          const rest=h.L.filter(z=>z!==x);
          const n1=fitName(x.n,' Producție',rest),n2=fitName(x.n,' Rețele',[...rest,{n:n1}]);
          const a1=r3(x.a*0.5),a2=r3(Math.max(0.001,x.a-a1));
          h.L=[...rest,{...x,n:n1,a:a1,x0:r3(x.x0*0.5),spb:4,spt:12},{...x,id:++h.id,n:n2,a:a2,x0:r3(x.x0*0.5),spb:4,spt:12}];
          G.mood(s,{ant:1.2});
          addLg(h,s.m,`Divizare impusă de concurență: ${x.n}.`);
          return`${x.n} a fost împărțită în „${n1}” și „${n2}”. Cost: ${M(cost)}.`;
        }],
        ['Contestezi decizia',`Amendă estimată ${M(fine)}, prețurile rămân sus`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          G.pay(s,fine,'adm','Amendă concurență: '+x.n);
          x.mon=1;
          G.mood(s,{nat:1.4,ant:-0.7});
          addLg(h,s.m,`${x.n}: dispută cu autoritatea de concurență.`);
          return`Dosarul ajunge în instanță. Plătești ${M(fine)} provizoriu.`;
        }]
      ]
    };
  },

  spret:(s,q)=>{
    const st=read(s),f=findFirm(st.L,q.fid);
    if(!f)return null;
    const sub=r3(Math.max(1e-4,val(s,f)*0.025));
    return{
      t:`Tarifele la ${f.n}`,
      b:`Sub mandatul „Întâi acasă”, ${f.n} vinde sub costul pieței și cere fie creșterea tarifului, fie o subvenție de ${M(sub)}.`,
      r:evMin(f),
      a:{pop:1,teh:0,dur:0},
      o:[
        ['Permiți tarife de piață','Trece pe mandatul „Profit”, dividende mai mari',()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          x.md='pro';
          G.mood(s,{mun:-1.5,pen:-1.1,bug:0.6});
          addLg(h,s.m,`${x.n}: tarife de piață (mandat Profit).`);
          return`${x.n} revine la mandatul „Profit”. Facturile cresc, dar și dividendele.`;
        }],
        ['Subvenționezi diferența',`${M(sub)} din fond, tarifele rămân jos`,()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          G.pay(s,sub,'cer','Subvenție tarife: '+x.n);
          G.mood(s,{mun:1.1,pen:0.9});
          addLg(h,s.m,`${x.n}: subvenție de ${M(sub)} pentru tarife.`);
          return`Fondul acoperă ${M(sub)} pentru ${x.n}. Oamenii plătesc același tarif.`;
        }],
        ['Menții plafonul fără bani','Eficiență −2, investițiile se opresc',()=>{
          const h=ensure(s),x=findFirm(h.L,q.fid);if(!x)return'Compania nu mai există.';
          x.e=r3(clamp(x.e-2,5,100));
          G.mood(s,{mun:0.4,ant:-0.9});
          addLg(h,s.m,`${x.n}: tarif plafonat fără subvenție.`);
          return`${x.n} păstrează tariful actual, dar eficiența scade cu 2 puncte.`;
        }]
      ]
    };
  }
};

// ---------- interfață ----------
export const view=(s:GameState)=>{
  const st=read(s),vs=scaleVals(s,st.L),gd=gdOf(s);
  let dvBn=0;
  const L=st.L.map((f,i)=>{
    const v=vs[i],p=profFromVal(s,f,v),d=divFromProf(f,p);
    dvBn+=d;
    const sec=f.k.map(k=>secNm(s,k));
    return{...f,k:f.k.slice(),val:v,v,prof:p,div:d,sec,secN:sec.join(', '),eff:effOf(f),mktShare:firmMktShare(s,f,st.L,vs)};
  });
  return{
    L,
    sum:sum(vs),
    div:dvBn/gd*100,
    divBn:dvBn,
    lg:st.lg.slice(),
    ab:st.ab.slice(),
    newCost:newCost(s),
    canNew:!newWhy(s,'srv')
  };
};

export const hint=(s:GameState)=>{
  const st=read(s);
  if(!st.L.length)return'Nu există companii de stat în evidență. Poți înființa una nouă din buget.';
  const pen=st.L.find(f=>f.pt>0);
  if(pen)return`${pen.n} este în integrare încă ${pen.pt} ${pen.pt===1?'lună':'luni'}.`;
  const mon=st.L.find(f=>f.mon);
  if(mon)return`${mon.n} are o cotă mare de piață. Urmărește semnalele de concurență.`;
  const vs=scaleVals(s,st.L);
  const weak=st.L.find((f,i)=>effOf(f)<42||profFromVal(s,f,vs[i])<0);
  if(weak)return`${weak.n} are randament slab (eficiență ${nf(effOf(weak),0)}). Poți investi sau vinde o parte.`;
  for(let i=0;i<st.L.length;i++){
    for(let j=i+1;j<st.L.length;j++){
      const a=st.L[i],b=st.L[j];
      if(a.sh>=50&&b.sh>=50&&compat(a.k,b.k)&&[...new Set([...a.k,...b.k])].length<=3){
        return`${a.n} și ${b.n} pot fuziona pentru scară mai mare.`;
      }
    }
  }
  const dom=st.L.find(f=>f.md==='dom');
  if(dom)return`${dom.n} funcționează pe „Întâi acasă”: prețuri mai mici, dividende reduse cu 60%.`;
  return`Portofoliul reunește ${st.L.length} ${st.L.length===1?'companie':'companii'} de stat.`;
};

// câte companii au activele dintr-o sursă publică cu an, din câte sunt
export const REP=Object.values(SD as unknown as Record<Id,SfdRow[]>).flat().reduce((r,f)=>[r[0]+(f[4]?1:0),r[1]+1],[0,0]);
