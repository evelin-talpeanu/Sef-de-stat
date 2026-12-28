import {createRequire} from 'module';import {buildSync} from 'esbuild';
buildSync({entryPoints:['src/engine.ts'],bundle:true,format:'cjs',platform:'node',outfile:'t/engine.cjs',write:!process.env.NOB,logLevel:'error'});
const G=createRequire(import.meta.url)('./engine.cjs');
export {G};
// boți: pas = nu face nimic, dec = joc rezonabil, hazard = la întâmplare
globalThis.G_sc=null;export const play=(id,mode,seed,len=120,hard=1)=>{const s=G.newGame(id,{seed,len,hard,sc:globalThis.G_sc});let r=seed*7919+1;const R=()=>(r=(r*16807)%2147483647)/2147483647;let g=0;const seen={};
 while(!s.over&&g++<20000){let d;while((d=G.current(s))&&!s.over){seen[d.q.k]=(seen[d.q.k]||0)+1;const n=d.o.length;let i=0;if(mode==='pas')i=0;else if(mode==='hazard')i=Math.floor(R()*n);else{const a=G.advice(s,d);i=a?a.i:0;if(d.q.k==='victorie')i=0}G.choose(s,i)}
  if(s.over)break;
  if(mode==='dec'){for(const w of s.wars.slice()){const z=G.side(w,s.me);if(!z)continue;const f=z==='a'?w.f:-w.f;G.offerPeace(s,w.id,f<-55?'ced':'alb')}if(s.fund>G.gd(s)*.004&&s.m%6===0)G.buyArm(s,'drone');const L=G.AGN(s).map(x=>x[0]);const acts=G.elIn(s)<=8?['camp','camp','stat','teren']:['teren','stat','tv','inv'];for(const a of acts)if(L.includes(a))G.agDo(s,a);
   if(s.pc>30&&s.m%3===0){const l=G.LAWS.filter(l=>s.laws[l.id]==null&&!G.lawOk(s,l)&&!['presa','ctrlj','supra','natio','alegl'].includes(l.id)&&(!s.par||(v=>v.y>v.tot*.53)(G.voteOf(s,l)))&&G.lawCost(s,l)<s.pc);if(l.length)G.passLaw(s,l[Math.floor(R()*l.length)].id)}
   if(G.bal(s)<-5.5&&s.m%2===0){const r=s.C[s.me].rt,k=r.vat>0?'vat':r.pit>0?'pit':'exc';G.setTax(s,k,r[k]+(k==='exc'?2:.5))};if(!s.par){const f=s.fac.map((f,i)=>[f.lo,i]).sort((a,b)=>a[0]-b[0])[0];if(f[0]<45)G.agDo(s,'clan',f[1])}}
  if(mode==='hazard'){for(let k=0;k<4;k++){const a=G.AGN(s)[Math.floor(R()*8)];G.agDo(s,a[0],a[0]==='grup'?Object.keys(G.GR)[Math.floor(R()*8)]:a[0]==='partid'||a[0]==='clan'?0:a[0]==='min'?'fin':null)}
   if(R()<.25){const T=G.IDS[Math.floor(R()*G.IDS.length)];if(T!==s.me){const k=Object.keys(G.DIP);G.diplo(s,T,k[Math.floor(R()*(R()<.03?k.length:k.length-1))])}}
   if(R()<.15)G.passLaw(s,G.LAWS[Math.floor(R()*G.LAWS.length)].id);if(R()<.1)G.buyArm(s,Object.keys(G.ARM)[Math.floor(R()*5)]);if(R()<.1){const k=Object.keys(s.C[s.me].sp)[Math.floor(R()*8)];G.setSp(s,k,s.C[s.me].sp[k]*(1+(R()-.5)*.2))}
   for(const w of s.wars)if(G.inWar(s,w)&&R()<.2)G.offerPeace(s,w.id,'alb')}
  {let g9=0;while(!s.over&&G.current(s)&&g9++<9)G.choose(s,0);if(s.over)break}G.step(s);chk(s)}
 return{s,seen}};
const chk=s=>{const c=s.C[s.me];for(const k of['gdp','gr','inf','un','db','st','y','ie','lib','corr','mw','rd'])if(!Number.isFinite(c[k]))throw Error(s.me+' '+s.m+' NaN '+k);if(!Number.isFinite(G.app(s))||!Number.isFinite(s.pc)||!Number.isFinite(s.fund))throw Error(s.me+' app/pc '+s.pc+' '+s.fund);JSON.stringify(s)};
