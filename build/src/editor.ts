// Editorul: ce se poate schimba, între ce limite și cu ce urmări
import * as G from './engine';
import type {GameState,Id,Mine,Country,World,Nums,Party,TradeMemo} from './types';
type EdState=Omit<GameState,'_tw'>&{ed?:number;_tw?:TradeMemo|null};
interface EdNumField{gr:string;k:string;n:string;u:string;v:number;set:(s:GameState,id:Id,v:number)=>void;min:number;max:number;d:number;st?:number;tx?:undefined}
interface EdTxField{gr:string;k:string;n:string;u:string;v:string;set:(s:GameState,id:Id,v:string)=>void;min:number;max:number;d:number;st?:undefined;tx:1}
type EdField=EdNumField|EdTxField;
const {D,IDS,BL,GR,SP,clamp,sum,app,rel,addRel}=G;
const cap=(t:string)=>t[0].toUpperCase()+t.slice(1);
export const EDG={bani:'Bani',res:'Resurse',arm:'Armată',mod:'Arsenal',con:'Construcții',stat:'Stat și oameni',pol:'Politică',dip:'Diplomație'};
const {Z,X,Y,B}=G;
const low=(t:string)=>t[0].toLowerCase()+t.slice(1),rxO=(s:GameState,id:Id,k:string)=>((s.rx??={})[id]??={})[k]??=[null,null];
// producția unui zăcământ: intră în PIB, iar cam a șaptea parte ajunge la buget
const rProd=(k:string)=>(s:GameState,id:Id,v:number)=>{const mine=id===s.me,p=Z.RS[k].p,c=s.C[id],a=Z.prod(s,k,id),g=c.gdp;let b=v;if(mine){const z=Z.zOf(s),m=sum(z.a[k]||[],x=>x.q);if(v<m){for(const x of z.a[k])x.q*=v/m;b=0}else b=(v-m)/(1-(z.f[k]||0))}rxO(s,id,k)[0]=b;const r0=Z.base(s,id,k);if(r0[1]<=0&&v>0&&!(mine&&s.rz!.u[k]>0))rxO(s,id,k)[1]=v*30;eco(s,id,c=>{c.gdp=Math.max(c.gdp*.1,c.gdp+(v-a)*p)});if(mine)(c as Mine).tx.res=Math.max(0,(c as Mine).tx.res+15*p*(v/c.gdp-a/g))};
const rRes=(k:string)=>(s:GameState,id:Id,v:number)=>{if(id===s.me)Z.zOf(s).u[k]=0;rxO(s,id,k)[1]=v};
export const canAdd=(s:GameState,id:Id)=>Z.RK.filter(k=>!Z.list(s,id).includes(k)).map(k=>[k,Z.RS[k].n]).sort((a,b)=>a[1].localeCompare(b[1],'ro'));
const rnd1=(x:number)=>{const e=10**Math.floor(Math.log10(x));return Math.max(.1,Math.round(x/e)*e)};
export const addRes=(s:GameState,id:Id,k:string)=>{const q=rnd1(s.C[id].gdp*.004/Z.RS[k].p);if(k==='oil'||k==='gas'){rxO(s,id,k)[1]=k==='oil'?+(q*.365*30/1000).toFixed(3):q*30;setF(s,id,k==='oil'?'o0':'g0',q)}else{rxO(s,id,k)[1]=q*30;rProd(k)(s,id,q)}(s as EdState).ed=1;return`${Z.RS[k].n}: adăugat.`};
// modelele: schimbă și totalul pe categorie, deci și forța
const MI:Nums={av:7,ta:3,ar:4,ml:5,he:8,bo:6,us:6,tr:6,aw:6,el:6,sm:10,fg:9,cv:9};
const mSet=(k:string)=>(s:GameState,id:Id,v:number)=>{const c=s.C[id],l=c.mw>0&&c.mw<1?c.mw:1,v0=Y.mod(s,k),d=Math.round((v-Y.cnt(s,id,k))/l);if(!d)return;const o=id===s.me?Y.arS(s).n:((Y.arS(s).w[id])??={});o[k]=(o[k]||0)+d;const i=MI[v0[0]];if(i){const m=G.milOf(s,id).slice();m[i]=Math.max(0,m[i]+d);if(i===7||i===8)m[6]=Math.max(m[7]+m[8],m[6]+d);if(i===10)m[9]=Math.max(m[10]+m[11],m[9]+d);c.mil=m;c.pb=G.pwOf(id,m)}else c.ma=(c.ma||0)+Math.sign(d)*Y.gainM2x(v0,Math.abs(d))};
const CO=['av','bo','dr','he','aa','tr','aw','el','us','ta','bl','ar','ml','sm','fg','cv'];
const mN=(s:GameState,id:Id)=>[...new Set([...Y.has(s,id),...Object.keys((id===s.me?s.ar?.n:s.ar?.w[id])||{}).filter(k=>Y.mod(s,k))])].sort((a,b)=>CO.indexOf(Y.mod(s,a)[0])-CO.indexOf(Y.mod(s,b)[0])||Y.mod(s,a)[1].localeCompare(Y.mod(s,b)[1]));
export const canMod=(s:GameState,id:Id)=>{const h=new Set(mN(s,id));return Y.KEYS.filter(k=>!h.has(k)).map(k=>[k,Y.mod(s,k)[1],Y.CA[Y.mod(s,k)[0]]]).sort((a,b)=>a[2].localeCompare(b[2],'ro')||a[1].localeCompare(b[1]))};
export const addMod=(s:GameState,id:Id,k:string)=>{const v=Y.mod(s,k);mSet(k)(s,id,Math.max(1,v[6]?.[0]||10));(s as EdState).ed=1;return`${v[1]}: adăugat.`};
export const setT=(s:GameState,id:Id,k:string,t:string)=>{const f=fields(s,id).find(x=>x.k===k);t=t.replace(/[<>&"]/g,'').trim().slice(0,40);if(!f?.tx)return'';if(t.length<2)return'Numele e prea scurt.';if(t!==f.v){f.set(s,id,t);(s as EdState).ed=1}return''};
const resF=(d:World,o:number[],g:number[],gdp:number)=>Math.min(d.rev*.6,(o[0]*.0332+g[0]*.22)/gdp*45);
// schimbă PIB-ul sau producția și ține bugetul în acord cu ele
const eco=(s:GameState,id:Id,fn:(c:Country)=>void)=>{const c=s.C[id],d=D[id],mine=id===s.me,f=()=>resF(d,...(G.resOf(s,id) as [number[],number[]]),c.gdp),a=mine?f():0,g=c.gdp;fn(c);
 if(mine){(c as Mine).tx.res=Math.max(0,(c as Mine).tx.res+f()-a);const[o,q]=G.resOf(s,id);(c as Mine).x0=((o[1]-o[0])*.0332+(q[1]-q[0])*.22)/c.gdp*100;(c as Mine).ie*=g/c.gdp;const z=G.Z.zOf(s);z.g0*=c.gdp/g;z.v0=o[0]*.0332+q[0]*.22}if('_tw' in s)(s as EdState)._tw=null};
const prod=(j:number,i:number,p:number)=>(s:GameState,id:Id,v:number)=>{const R=G.resOf(s,id).map(x=>x.slice()),dv=(v-R[j][i])*p;eco(s,id,c=>{R[j][i]=v;[c.oil,c.gas]=R;if(!i)c.gdp=Math.max(c.gdp*.1,c.gdp+dv)})};
const arm=(i:number)=>(s:GameState,id:Id,v:number)=>{const m=G.milOf(s,id).slice();m[i]=v;if(i===7||i===8)m[6]=Math.max(m[6],m[7]+m[8]);if(i===6&&m[7]+m[8]>v){const q=v/(m[7]+m[8]);m[7]=Math.floor(m[7]*q);m[8]=Math.floor(m[8]*q)}if(i===10||i===11)m[9]=Math.max(m[9],m[10]+m[11]);if(i===9&&m[10]+m[11]>v){const q=v/(m[10]+m[11]);m[10]=Math.floor(m[10]*q);m[11]=Math.floor(m[11]*q)}s.C[id].mil=m;s.C[id].pb=G.pwOf(id,m)};
const off=(k:'un'|'rd'|'st',o:'ub'|'rb'|'sb')=>(s:GameState,id:Id,v:number)=>{const c=s.C[id] as Mine;c[o]=(c[o]||0)+v-c[k];c[k]=v};
const MN=[,'Militari activi','Rezerviști','Tancuri','Artilerie autopropulsată','Lansatoare de rachete','Aeronave, total','Avioane de vânătoare','Elicoptere de atac','Nave, total','Submarine','Portavioane'],MM=[,0,0,60000,60000,60000,40000,20000,20000,3000,500,60];
export const fields=(s:GameState,id:Id)=>{const c=s.C[id] as Mine,d=D[id],mine=id===s.me,gu=d.gdp<10?1000:1,fu=d.gdp<2500?1000:1,u=(x:number)=>x>1?'mil. $':'mld. $',[o,g]=G.resOf(s,id),m=G.milOf(s,id),pu=d.pop<1?1000:1,L:EdField[]=[];
 const F=(gr:string,k:string,n:string,un:string,get:number,set:(s:GameState,id:Id,v:number)=>void,min:number,max:number,dg:number,st?:number)=>L.push({gr,k,n,u:un,v:get,set,min,max,d:dg,st});
 F('bani','gdp','PIB',u(gu),c.gdp*gu,(s,i,v)=>eco(s,i,c=>{c.gdp=v/gu}),d.gdp*gu*.05,2e5*gu,gu>1?0:1);
 F('bani','gr','Creștere economică','% pe an',c.gr,(s,i,v)=>{const c=s.C[i] as Mine;if(mine)c.pot+=v-c.gr;else c.gb=(c.gb||0)+v-c.gr;c.gr=v},-10,11,1,.5);
 if(mine){if(s.op){const w=G.O.mu(s),z=w<.0005?1e6:w<.5?1000:1;F('bani','opm','Banii partidului',z>1e3?'mii $':u(z),s.op.mon*w*z,(s,i,v)=>{s.op!.mon=v/w/z},0,200*w*z,1)}
  F('bani','fund',s.op?'Fondul guvernului':'Fondul tău',u(fu),s.fund*fu,(s,i,v)=>{s.fund=v/fu},0,Math.max(100,c.gdp*fu),fu>1?0:1);
  F('bani','db','Datorie publică','% din PIB',c.db/c.gdp*100,(s,i,v)=>{const o=c.db/c.gdp*100;c.db=v/100*c.gdp;c.ie=v<=0?0:o>1?c.ie*v/o:v/100*Math.max(.6,G.yieldOf(s)-c.rk)},-300,400,1,5);
  F('bani','inf','Inflație','% pe an',c.inf,(s,i,v)=>{c.inf=v},-1,180,1,.5);F('bani','un','Șomaj','%',c.un,off('un','ub'),.1,Math.max(45,c.un),1,.5)}
 if(!mine){const w=G.A.W(s,id);F('bani','ad','Datorie publică','% din PIB',w.d,(s,i,v)=>{G.A.W(s,i).d=v;G.A.W(s,i).d0=v},0,400,1,5);F('bani','ab','Sold bugetar','% din PIB',w.b,(s,i,v)=>{const w=G.A.W(s,i);w.bs+=v-w.b;w.b=v},-18,16,1,.5);F('bani','ai','Inflație','% pe an',w.i,(s,i,v)=>{G.A.W(s,i).i=v},-1,160,1,.5)}
 F('res','o0','Petrol extras','mii de barili pe zi',o[0],prod(0,0,.0332),0,5e4,0);F('res','o1','Petrol consumat','mii de barili pe zi',o[1],prod(0,1,0),0,5e4,0);
 F('res','g0','Gaze extrase','mld. m³ pe an',g[0],prod(1,0,.22),0,3000,1);F('res','g1','Gaze consumate','mld. m³ pe an',g[1],prod(1,1,0),0,3000,1);
 for(const k of ['oil','gas',...Z.list(s,id).filter(k=>k!=='oil'&&k!=='gas')]){const r=Z.RS[k],og=k==='oil'||k==='gas',p=Z.prod(s,k,id),q=Z.res(s,k,id);if(!og)F('res','rp_'+k,r.n+', producție',r.u,p,rProd(k),0,Math.max(100,p*20,Z.world(k)*3),p<10?2:1);F('res','rr_'+k,r.n+(og?' în pământ':', rezervă'),r.ur,q,rRes(k),0,Math.max(1000,q*20,Z.world(k)*(k==='oil'?.05:300)),q<10?2:1)}
 F('res','oil','Prețul mondial al petrolului','$ barilul',s.oil,(s,i,v)=>{s.oil=v},32,190,0,5);
 for(const k of mN(s,id)){const v=Y.mod(s,k),q=Y.cnt(s,id,k);F('mod','k_'+k,v[1],low(Y.CA[v[0]]),q,mSet(k),0,Math.max(['sm','fg','cv'].includes(v[0])?200:5000,q*5),0,Math.max(1,v[6]?.[0]||1))}
 {const w=X.km(s,id),z=X.zc(s),kd=(k:string,n:string,un:string,v:number,mx:number,st:number)=>F('con','c_'+k,n,un,v,(s,i,x)=>{X.zc(s).d[k]=(X.zc(s).d[k]||0)+Math.round(x-v)},0,mx,0,st);
  F('con','c_aut','Autostrăzi','km',w.aut,(s,i,x)=>{const q=X.zc(s),d=Math.round(x-w.aut);if(mine)q.d.aut=(q.d.aut||0)+d;else q.w[i]=(q.w[i]||0)+d},0,Math.max(5000,w.aut*5),0,50);
  if(mine){kd('hsr','Linii de mare viteză','km',w.hsr,Math.max(5000,w.hsr*3),50);kd('cf','Cale ferată modernizată','km',w.cfm,Math.max(5000,w.cf),50);kd('nuc','Reactoare nucleare','',w.nk,Math.max(200,w.nk*2),1);kd('por','Porturi mari','',w.por,Math.max(200,w.por*2),1);for(const[k,n,u]of[['met','Metrou nou','km'],['aer','Aeroporturi noi',''],['spi','Spitale regionale noi',''],['sco','Campusuri școlare noi',''],['loc','Locuințe publice noi','mii'],['iri','Irigații noi','mii de hectare']])kd(k,n,u,Math.max(0,z.d[k]||0),k==='loc'||k==='iri'?20000:2000,k==='loc'||k==='iri'?10:1);
   const e=X.elec(s);if(e)X.EN.forEach(([k,n],j)=>F('con','e_'+k,'Curent: '+low(n),'TWh pe an',e.g[j+1],(s,i,x)=>{const q=X.zc(s);q.e[j+1]=(q.e[j+1]||0)+x-e.g[j+1]},0,Math.max(300,e.G*4),1))}}
 for(let i=1;i<12;i++)F('arm','m'+i,MN[i]!,'',m[i],arm(i),0,i<3?Math.max(1000,Math.round(c.pop*1e6*.6)):MM[i]!,0);
 F('arm','rd','Pregătirea trupelor','din 100',c.rd,off('rd','rb'),15,100,0,5);F('arm','mw','Starea după pierderi','%',Math.min(100,c.mw*100),(s,i,v)=>{s.C[i].mw=v/100},25,100,0,5);
 F('stat','pop','Populație',pu>1?'mii':'milioane',c.pop*pu,(s,i,v)=>{s.C[i].pop=v/pu;},d.pop*pu*.1,Math.max(3000,d.pop*pu*5),1);
 F('stat','st','Stabilitate','din 100',c.st,off('st','sb'),0,100,0,5);
 if(mine){F('stat','ap','Încredere','%',app(s),(s,i,v)=>{for(let j=0;j<12;j++){const x=v-app(s);if(Math.abs(x)<.05)break;for(const k in s.g){const q=s.g[k],a=clamp(q.a+x,2,98);q.e=(q.e||0)+a-q.a;q.a=a}}},5,95,0,5);
  if(s.op)for(const[k,n]of[['pop','Popularitatea ta'],['org','Organizația partidului'],['un','Unitatea partidului']] as const)F('stat','op_'+k,n,'din 100',s.op[k],(s,i,v)=>{s.op![k]=v},0,100,0,5);
  F('stat','pc','Capital politic','din 100',s.pc,(s,i,v)=>{s.pc=v},0,100,0,5);
  for(const[k,n]of[['lib','Libertăți'],['corr','Corupție']] as const)F('stat',k,n,'din 100',c[k],(s,i,v)=>{s.flags[k]=(s.flags[k]||0)+v-c[k];c[k]=v},0,100,0,5);
  for(const k of['san','edu','soc','inf','ord','cer','adm','med'])F('stat','ix_'+k,k==='med'?'Mediu':SP[k],'nota din 100',c.ix[k],(s,i,v)=>{c.ixb??={};c.ixb[k]=(c.ixb[k]||0)+v-c.ix[k];c.ix[k]=v},0,100,0,5)}
 const T=(k:string,n:string,v:string,set:(s:GameState,id:Id,v:string)=>void)=>L.push({gr:'pol',k,n,u:'nume',v,set,tx:1,min:0,max:0,d:0});
 T('nm',mine?'Numele tău':cap(G.title(id)),mine?s.name:c.l||'',(s,i,v)=>{if(mine)s.name=v;else s.C[i].l=v});
 if(mine&&s.par){B.ensure(s);if(s.pr){T('prn',cap(s.pr.t),s.pr.n,(s,i,v)=>{s.pr!.n=v;s.pr!.real=0});F('pol','prr','Relația cu '+(s.pr.mon?'palatul':'președintele'),'din 100',s.pr.rel,(s,i,v)=>{s.pr!.rel=v},0,100,0,5);if(s.pr.pe!=null)F('pol','pre','Luni până la alegerile prezidențiale','',Math.max(1,s.pr.pe-s.m),(s,i,v)=>{s.pr!.pe=s.m+Math.round(v)},1,120,0,1)}
  if(c.el!=null)F('pol','pel',G.pres(s)?'Luni până la alegerile generale':'Luni până la alegerile parlamentare','',Math.max(1,c.el-s.m),(s,i,v)=>{s.C[i].el=s.m+Math.round(v)},1,120,0,1);F('pol','plo','Luni până la alegerile locale','',Math.max(1,s.lo!.nx-s.m),(s,i,v)=>{s.lo!.nx=s.m+Math.round(v)},1,120,0,1);
  s.par.map((p,j)=>[p,j] as [Party,number]).sort((a,b)=>(a[0].me||0)-(b[0].me||0)).forEach(([p,j])=>{F('pol','ps_'+j,p.n,'locuri în parlament',p.s,(s,i,v)=>{s.par![j].s=Math.round(v)},p.me?1:0,2000,0,1);if(!p.me)F('pol','pr_'+j,p.n+', relația cu tine','din 100',p.rel,(s,i,v)=>{s.par![j].rel=v},0,100,0,5)})}
 if(!mine)F('dip','rel','Relația cu tine','de la −100 la 100',rel(s,s.me,id),(s,i,v)=>addRel(s,s.me,i,v-rel(s,s.me,i)),-100,100,0,10);
 return L};
// întoarce '' sau o explicație când valoarea a fost adusă în limite
export const setF=(s:GameState,id:Id,k:string,v:number)=>{const f=fields(s,id).find(x=>x.k===k);if(f?.tx)return'';if(!f||!Number.isFinite(v))return'Scrie un număr.';let x=clamp(v,f.min,f.max);if(!f.d&&f.gr==='arm')x=Math.round(x);if(Math.abs(x-f.v)>1e-9){G.CA.hot(s);f.set(s,id,x);G.CA.mark(s,'Schimbat din editor');(s as EdState).ed=1}return Math.abs(x-v)<1e-6?'':`${f.n}: ${v>x?'maximul':'minimul'} e ${G.nf(x,f.d).replace(/,0+$/,'')}.`};
export const stepV=(f:EdField,z:number)=>{if(f.tx)return f.v;const p=10**-f.d;if(f.st)return clamp(f.v+z*f.st,f.min,f.max);const q=f.v*(z>0?1.1:1/1.1),e=Math.max(p,f.gr==='arm'?(f.k==='m1'||f.k==='m2'?1000:1):f.gr==='res'?10*p:p);return clamp(z>0?Math.max(f.v+e,q):Math.min(f.v-e,q),f.min,f.max)};
export const setBl=(s:GameState,id:Id,b:string)=>{const L=s.bl[b],i=L.indexOf(id);if(i>=0)L.splice(i,1);else{L.push(id);if(id===s.me&&s.join?.b===b)s.join=null;if(id===s.me&&b==='UE')s.ju=null}(s as EdState).ed=1;if('_tw' in s)(s as EdState)._tw=null};
export const setNk=(s:GameState,id:Id)=>{s.C[id].nk=G.nuke(s,id)?0:1;(s as EdState).ed=1};
// „1.234,5” și „1234.5” sunt amândouă numere bune
export const num=(t:string)=>{t=t.replace(/[\s%$]/g,'').replace('−','-');if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');else if(/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');return/^-?(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN};
