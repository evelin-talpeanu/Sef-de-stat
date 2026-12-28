// Raportul lunar: de ce s-au mișcat PIB-ul, inflația, cursul și soldul bugetului.
// Modulul doar citește starea și notează. Nu schimbă nicio regulă și nu trage numere la sorți.
import {D,clamp,sum} from './base';
import * as G from './engine';
import type {GameState,BankState,CauzState,CauzMonth,CauzK,CauzLine,Nums} from './types';

type Term=[string,number];
const BAZA_G='Ritmul de fond al economiei',BAZA_I='Prețurile de fond și așteptările',ALT='Variații întâmplătoare',VECHI='Ce s-a adunat mai demult',HOT='Alte hotărâri din lună';
const TXN:Record<string,string>={vat:'TVA și accize',inc:'Impozite pe salarii și venituri',corp:'Impozite pe firme și averi',dut:'Taxe vamale',bld:'Impozit pe clădiri',res:'Petrol și gaze',oth:'Alte venituri'};
const LUNI=12,K4:CauzK[]=['g','i','q','b'];
const lnp=(a:number,b:number)=>a>0&&b>0?Math.log(b/a)*100:0;
const put=(o:Nums,k:string,x:number)=>{if(x&&Number.isFinite(x))o[k]=(o[k]||0)+x};
const tot=(o:Nums)=>sum(Object.values(o));
// un efect plafonat se împarte pe cauze după partea fiecăreia
const cap=(L:Term[],m:number):Term[]=>{const t=sum(L,x=>x[1]),f=Math.abs(t)>1e-9?m*Math.tanh(t/m)/t:1;return L.map(([k,v])=>[k,v*f])};

// ---------- creșterea: spre ce trage fiecare cauză ----------
export const gT=(s:GameState):Term[]=>{const c=G.me(s),w=c.ix,w0=c.ix0,L:Term[]=[[BAZA_G,c.pot]];
 L.push(...cap([['Educația',(w.edu-w0.edu)*.018],['Infrastructura',(w.inf-w0.inf)*.024],['Cercetarea',(w.cer-w0.cer)*.024],['Administrația',(w.adm-w0.adm)*.012],['Corupția',(c.corr0-c.corr)*.02]],.9));
 for(const k of G.T.TL)L.push([G.T.TT[k].n,-c.tb[k]*G.T.GE[k]]);
 L.push(...cap(G.lmL(s,'g'),.9),...cap([['Acordurile comerciale',G.comS(s)]],.6),['Ministrul economiei',(G.min(s,'eco').sk-55)*.008],['Sancțiunile',-G.sanS(s)],['Războiul',-G.warS(s)],['Uniunea Europeană',G.U.euPot(s)]);
 if(s.og?.length)L.push(['Organizațiile internaționale',G.OG.eff(s).g]);if(s.tz)L.push(['Plățile oprite către creditori',G.TZ.eff(s).g]);
 for(const[n,e]of G.E5L(s))L.push([n,e.g||0]);
 L.push(['Instabilitatea',c.st<40?(c.st-40)*.05:0],['Dobânda la care se împrumută statul',-Math.max(0,c.y-c.y0-1.5||0)*.09],['Inflația mare',-Math.max(0,c.inf-9)*.022],['Banii puși sau tăiați din buget',c.imp],['Economia lumii',s.wg],['Prețul petrolului',G.oilS(s)]);
 return L};

// ---------- inflația ----------
export const iT=(s:GameState):Term[]=>{const c=G.me(s),d=D[s.me],pot=c.gp??c.pot,b=c.lb??G.balS(s);
 const L:Term[]=[[BAZA_I,c.inf>9?c.inf*.8+.7:clamp(d.r==='eur'||G.devOf(s.me)>65?2.3:3.8)],['Cererea din economie',(c.gr-pot)*.3],['Prețul petrolului',(s.oil-(s.oa??s.oil))*.03*Math.max(0,.6+Math.min(2,c.x0*.4))],['Deficitul mare',Math.max(0,-b-6)*.35],...G.lmL(s,'pr'),['Sancțiunile',G.sanS(s)*1.2],['Războiul',G.warS(s)*.6],['TVA și accize',Math.max(0,G.T.brd(c,'vat')-(c.vl||0))*1.6]];
 if(s.og?.length)L.push(['Organizațiile internaționale',G.OG.eff(s).inf]);if(s.tz)L.push(['Bani tipăriți',G.TZ.eff(s).inf]);
 for(const[n,e]of G.E5L(s)){const v=e.inf||0,x=s.c16;if(n===G.CBN&&x&&v){const q=[-.3*x.z,(x.q-x.ql)*.13,(x.ind0-x.ind)*.02],t=sum(q),f=Math.abs(t)>1e-9?v/t:0;L.push(['Dobânda băncii centrale',q[0]*f],['Cursul monedei',q[1]*f],['Independența băncii centrale',q[2]*f])}else L.push([n,v])}
 return L};

// ---------- soldul bugetului, în procente din PIB: plus înseamnă bani în plus ----------
export const bT=(s:GameState):Nums=>{const c=G.me(s),o:Nums={},z=1+(s.oil/91-1)*.5;let R=0;
 for(const[k,v]of Object.entries(c.tx)){const b=v*(k==='res'?z*G.Z.oldF(s):1),q=k==='res'||k==='oth'?b*(c.corr0-c.corr)*.0025:0;put(o,'Încasări: '+(TXN[k]||k),b);put(o,'Încasări: corupția',q);R+=b+q}
 put(o,'Încasări: mersul economiei',R*(c.gr-c.pot)*.006);put(o,'Încasări: zăcăminte noi',G.Z.revN(s));put(o,'Încasări: partea statului în economie',G.SC.rev(s));put(o,'Uniunea Europeană',s.eu?G.U.euRev(s):0);
 for(const[n,x]of G.lmL(s,'rev'))put(o,n,x);for(const[n,x]of G.lmL(s,'exp'))put(o,n,-x);
 for(const[n,e]of G.E5L(s))put(o,n,(e.rev||0)-(e.exp||0));
 for(const k in c.sp)put(o,'Cheltuieli: '+(G.SP[k]||k),-c.sp[k]);
 put(o,'Dobânzi la datorie',-c.ie-(s.tz?G.TZ.eff(s).ie:0));put(o,'Ajutoare de șomaj',-Math.max(-1,(c.un-D[s.me].un)*.14));put(o,'Războiul',-G.warP(s));put(o,'Urmările exploatărilor',-G.Z.creep(s));put(o,'Întreținerea armatei',-G.Y.upk(s));put(o,'Întreținerea construcțiilor',-G.X.upk(s));
 const gd=G.gd(s);for(const e of G.book12(s))put(o,e.t,-e.x/gd*100);
 return o};

// ---------- cursul: cât ar vrea piața să slăbească moneda ----------
const qT=(s:GameState,x:BankState):Term[]=>{const c=G.me(s);return[['Dobânda băncii centrale',-1.8*x.z],['Stabilitatea țării',(x.st0-c.st)*.14],['Dobânda la care se împrumută statul',((c.y??x.y0)-x.y0)*.5],['Bani tipăriți',(s.tz?.pi||0)*1.6],['Independența băncii centrale',(x.ind0-x.ind)*.07],['Plățile oprite către creditori',s.tz?.df?14:0],['Intervențiile băncii centrale',x.iv],['Banii trimiși de cei plecați',G.DI?.qx(s)||0]]};

// ---------- registrul ----------
const val=(s:GameState):CauzState['v']=>{const c=G.me(s),x=s.c16;return{g:c.gdp,i:c.inf,r:c.gr,q:x?.q??0,p:x?.ppp??1}};
const gol=():Record<CauzK,Nums>=>({g:{},i:{},q:{},b:{}});
const rt=(s:GameState)=>s.c16?G.CB.rate(s)||100/G.CB.idx(s):1;
export const ensure=(s:GameState):CauzState=>{if(s.cz19)return s.cz19;const c=G.me(s),lv=(T:Term[],b:string,x:number)=>{const o:Nums={};for(const[k,v]of T)if(k!==b)put(o,k,v);o[b]=x-tot(o);return o};
 return s.cz19={v:val(s),a:{g:c.gdp,i:c.inf,q:rt(s),b:G.bal(s)},n:gol(),G:lv(gT(s),BAZA_G,c.gr),I:lv(iT(s),BAZA_I,c.inf),Q:s.c16?.q?{[VECHI]:s.c16.q}:{},B:bT(s),p:[],h:[]}};
// tot ce s-a mișcat de la ultima notare primește numele dat (gn pentru PIB, in pentru prețuri)
export const mark=(s:GameState,gn:string,inn=gn,qn=gn)=>{const z=s.cz19;if(!z)return;const a=z.v,b=val(s);
 put(z.n.g,gn,b.g-a.g);if(b.r!==a.r)put(z.G,gn,b.r-a.r);if(b.i!==a.i){put(z.n.i,inn,b.i-a.i);put(z.I,inn,b.i-a.i)}
 if(b.q!==a.q){put(z.n.q,qn,lnp(1+a.q/100,1+b.q/100));put(z.Q,qn,b.q-a.q)}if(b.p!==a.p)put(z.n.q,'Prețurile față de alte țări',lnp(a.p,b.p));z.v=b};
export const hot=(s:GameState)=>mark(s,HOT);
// mută nivelurile spre ținte, cu pasul k, și întoarce cât a adus fiecare cauză; ce rămâne e zgomot
const pas=(o:Nums,T:Term[],k:number,d:number)=>{const t:Nums={},r:Nums={};for(const[n,v]of T)put(t,n,v);for(const n of new Set([...Object.keys(o),...Object.keys(t)])){const x=((t[n]||0)-(o[n]||0))*k;r[n]=x;o[n]=(o[n]||0)+x}const e=d-tot(r);r[ALT]=(r[ALT]||0)+e;o[ALT]=(o[ALT]||0)+e;for(const n in o)if(Math.abs(o[n])<1e-7&&n!==ALT){o[ALT]+=o[n];delete o[n]}return r};
export const crestere=(s:GameState)=>{const z=s.cz19;if(!z)return;const c=G.me(s);pas(z.G,gT(s),.13,c.gr-z.v.r);z.v.r=c.gr};
export const preturi=(s:GameState)=>{const z=s.cz19;if(!z)return;const c=G.me(s),r=pas(z.I,iT(s),.085,c.inf-z.v.i);for(const k in r)put(z.n.i,k,r[k]);z.v.i=c.inf};
// PIB-ul lunii: creșterea, împărțită pe cauze, plus prețurile
export const pib=(s:GameState,g0:number)=>{const z=s.cz19;if(!z)return;const c=G.me(s);for(const k in z.G)put(z.n.g,k,g0*z.G[k]/1200);put(z.n.g,'Creșterea prețurilor',g0*(clamp(c.inf,0,3)*.8+.2)/1200);put(z.n.g,ALT,c.gdp-g0-g0*(tot(z.G)+clamp(c.inf,0,3)*.8+.2)/1200);z.v.g=c.gdp};
export const curs=(s:GameState,k:number)=>{const z=s.cz19,x=s.c16;if(!z||!x)return;const q0=z.v.q,d=x.q-q0;if(!k){for(const n in z.Q)z.Q[n]*=.97;const e=x.q-tot(z.Q);put(z.Q,ALT,e);put(z.n.q,'Cursul fix',lnp(1+q0/100,1+x.q/100));z.v.q=x.q;return}
 const l=lnp(1+q0/100,1+x.q/100),f=Math.abs(d)>1e-9?l/d:1/(1+q0/100),r=pas(z.Q,qT(s,x),k,d);for(const n in r)put(z.n.q,n,r[n]*f);z.v.q=x.q};
// o mărire permanentă de buget, cu numele hotărârii
export const perm=(s:GameState,k:string,d:number,t:string)=>{s.cz19?.p.push([k,d,t])};

const scurt=(o:Nums,t:number)=>{const r:Nums={};let u=0;for(const k in o){if(k===ALT)continue;const v=Number(o[k].toPrecision(4));if(Math.abs(v)<Math.abs(t)*1e-4&&Math.abs(v)<1e-5||Math.abs(v)<1e-9)continue;r[k]=v;u+=v}const e=t-u;if(Math.abs(e)>1e-9)r[ALT]=e;return r};
// încheie luna
export const close=(s:GameState)=>{const z=s.cz19;if(!z)return;mark(s,'Întâmplări din lume');const c=G.me(s),B=bT(s),b=G.bal(s),n=z.n.b,a=z.a,q=rt(s);
 for(const k of new Set([...Object.keys(B),...Object.keys(z.B)]))put(n,k,(B[k]||0)-(z.B[k]||0));
 for(const[k,d,t]of z.p){put(n,'Cheltuieli: '+(G.SP[k]||k),d);put(n,t,-d)}
 const e:CauzMonth={m:s.m,g:[a.g,c.gdp,scurt(z.n.g,c.gdp-a.g)],i:[a.i,c.inf,scurt(z.n.i,c.inf-a.i)],q:[a.q,q,scurt(z.n.q,lnp(a.q,q))],b:[a.b,b,scurt(n,b-a.b)]};
 z.h.push(e);if(z.h.length>LUNI)z.h.shift();z.a={g:c.gdp,i:c.inf,q,b};z.B=B;z.p=[];z.n=gol()};

// ---------- ce vede ecranul ----------
export const view=(s:GameState,luni=1):{n:number;m:number;L:Record<CauzK,CauzLine>}|null=>{const h=s.cz19?.h.slice(-luni);if(!h?.length)return null;const L={} as Record<CauzK,CauzLine>;
 for(const k of K4){const o:Nums={};for(const e of h)for(const n in e[k][2])put(o,n,e[k][2][n]);const a=h[0][k][0],b=h[h.length-1][k][1];
  if(k==='q'){const t=tot(o),p=(b/a-1)*100,f=Math.abs(t)>1e-9?p/t:0;for(const n in o)o[n]*=f}
  L[k]={a,b,L:Object.entries(o).filter(([,v])=>Math.abs(v)>1e-9).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]))}}
 return{n:h.length,m:h[h.length-1].m,L}};
export {ALT};
