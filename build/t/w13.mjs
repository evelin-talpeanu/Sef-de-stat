// node t/w13.mjs a b luni [IDS]: lanțuri, oameni din umbră, servicii, înțelegeri
import {createRequire} from 'module';const r=createRequire(import.meta.url);const G=r('./engine.cjs');const {LN,UB,IT,PA}=G;const [a,b,mo,ids]=process.argv.slice(2);
const L=ids?ids.split(','):G.IDS.filter((_,i)=>i%+b===+a);let bad=0;const seen={};const err=(i,t)=>{const k=i+t.slice(0,40);if(seen[k])return;seen[k]=1;if(bad++<30)console.log(i,t)};const C={};const cnt=k=>C[k]=(C[k]||0)+1;
const MS={LN,UB,IT,PA},BT=/undefined|NaN|\[object|Infinity|—|–|  |→/;const txt=(i,x,w)=>{if(typeof x!=='string'||BT.test(x))err(i,w+' TEXT '+x)};
const deep=(i,o,w)=>{if(typeof o==='number'){if(!Number.isFinite(o))err(i,w+' număr')}else if(o&&typeof o==='object')for(const k in o)deep(i,o[k],w+'.'+(isNaN(k)?k:'#'));else if(o===undefined)err(i,w+' lipsă')};
const EK=['lteh','lsub','lgap','umita','uruda','ulobi','uolig','ulupta','uscand','udnav','uavere','iamest','iom','irasp','idublu','isant','istab','koferta','kleak','kanul','kcanal','kconc','kproxy'],KK={};
const card=s=>{let d,g=0;while(!s.over&&(d=G.current(s))&&g++<30){const k=s.q[0]?.k||'';if(EK.includes(k)){KK[k]=(KK[k]||0)+1;txt(s.me,d.t,k);txt(s.me,d.b,k);d.o.forEach(o=>{txt(s.me,o[0],k);txt(s.me,o[1]||'',k)})}const x=G.choose(s,Math.floor(G.rnd(s)*d.o.length));if(EK.includes(k)&&typeof x==='string')txt(s.me,x,k)}};
const P=(s,x)=>x[Math.floor(G.rnd(s)*x.length)],KP=G.SC.KP;const do_=(s,k,t)=>{cnt(k);txt(s.me,t,k)};const mx={};
const HOW=['asculta','promite','limita','verifica'];
L.forEach((id,n)=>{try{const s=G.newGame(id,{seed:n+1,hard:0});G.fix3(s);for(const m in MS){const e=JSON.stringify(MS[m].eff(s));if(/[1-9]/.test(e))err(id,m+' pornire '+e)}
 for(let m=0;m<+mo&&!s.over;m++){s.pc=90;s.ag=0;s.fund=Math.max(s.fund,G.gd(s)*.1);const R=()=>G.rnd(s);
  if(!s.op){if(R()<.05){const l=Math.floor(R()*3),t=P(s,[50,75,100]);deep(id,LN.rfEst(s,l,t),'rfEst');if(!LN.rfWhy(s,l,t))do_(s,'rafinare',LN.setRf(s,l,t))}
   if(R()<.3){const b=P(s,LN.BRS);if(!LN.ndWhy(s,b))do_(s,'cercetare',LN.ndGo(s,b))}
   if(R()<.15){const o={k:P(s,KP),x:P(s,LN.amounts(s)),mode:P(s,['sec','gap','all']),m:P(s,['stat','ajut','stra'])};deep(id,LN.pk(s,o),'pk');deep(id,LN.chainNeed(s,o.k,o.x),'need');if(!LN.pkWhy(s,o))do_(s,'pachet '+o.mode,LN.pkGo(s,o))}
   if(R()<.01&&s.l12.P[0])do_(s,'pachet oprit',LN.pkStop(s,s.l12.P[0].id));
   const W=UB.list(s).filter(p=>p.st==='act');if(W.length&&R()<.3){const p=P(s,W),h=P(s,HOW);if(!UB.talkWhy(s,p.id,h))do_(s,h,UB.meet(s,p.id,h))}
   if(R()<.08){const k=P(s,Object.keys(UB.LAWS)),l=Math.floor(R()*3);deep(id,UB.lawEst(s,k,l),'lawEst');if(!UB.lawWhy(s,k,l))do_(s,'lege',UB.setLaw(s,k,l))}
   if(s.u13.inv&&R()<.2){const h=P(s,['coop','block','resign']);if(!UB.invWhy(s,h))do_(s,'anchetă '+h,UB.invDo(s,h))}
   if(R()<.05){const k=P(s,['int','ext','cyb']),l=Math.floor(R()*4);deep(id,IT.buEst(s,k,l),'buEst');if(!IT.buWhy(s,k,l))do_(s,'buget servicii',IT.setBu(s,k,l))}
   if(R()<.03){const l=Math.floor(R()*3);if(!IT.ovWhy(s,l))do_(s,'control',IT.setOv(s,l))}
   if(R()<.15){const o={c:P(s,G.IDS.filter(i=>i!==id)),k:P(s,['afla','influ','proxy','contra'])};if(!s.C[o.c].dead)deep(id,IT.opEst(s,o),'opEst');if(!IT.opWhy(s,o))do_(s,'op '+o.k,IT.opGo(s,o))}
   for(const a of s.i13.ag)if(R()<.2&&!IT.feedWhy(s,a.id)){do_(s,'date false',IT.feedAgent(s,a.id));break}
   const c=P(s,G.IDS.filter(i=>i!==id));if(R()<.1&&!PA.callWhy(s,c))do_(s,'telefon',PA.call(s,c));s.ag=0;if(R()<.05&&!PA.openWhy(s,c))do_(s,'canal',PA.open(s,c));s.ag=0;
   if(R()<.1){const o={c,k:P(s,Object.keys(PA.KP)),g:P(s,Object.keys(PA.KP)),sec:R()<.6?1:0};if(!PA.propWhy(s,o)){deep(id,PA.propEst(s,o),'propEst');do_(s,'acord',PA.prop(s,o))}}
   s.ag=0;if(R()<.1){const D1=PA.deals(s);deep(id,D1,'deals');if(D1.length){const d=P(s,D1);if(!PA.bidWhy(s,d))do_(s,'licitație',PA.bid(s,d))}}
   s.ag=0;if(R()<.05){const o={c,k:P(s,G.Z.list(s).concat('port','cale')),ty:P(s,['conc','psa','jv']),T:P(s,[120,240,360])};if(!PA.grantWhy(s,o))do_(s,'concesiune dată',PA.grant(s,o))}
   const x=PA.conc(s)[0];if(x&&R()<.02&&!PA.endConcWhy(s,x.id))do_(s,'concesiune oprită',PA.endConc(s,x.id));const y=PA.pacts(s)[0];if(y&&R()<.02&&!PA.endPactWhy(s,y.id))do_(s,'acord oprit',PA.endPact(s,y.id))}
  const v0=JSON.stringify(s);for(const m in MS){const e=MS[m].eff(s);for(const k of['g','st','inf','exp','rev','lib','corr']){if(!Number.isFinite(e[k]))err(id,m+' eff '+k);mx[m+k]=Math.max(mx[m+k]||0,Math.abs(e[k]))}deep(id,MS[m].view(s),m+' view')}for(const M of[LN,UB,IT,PA])txt(id,M.hint(s),'hint');if(JSON.stringify(s)!==v0)err(id,'view/hint schimbă starea');
  G.step(s);card(s);for(const k of['st','lib','corr','gdp','inf','un'])if(!Number.isFinite(G.me(s)[k]))err(id,k)}
 const v=JSON.stringify(s);if(/undefined|NaN/.test(v))err(id,'stare '+v.match(/.{60}(undefined|NaN).{20}/)?.[0]);for(const x of s.news)txt(id,x.t+' '+x.b,'știre')}catch(e){err(id,e.stack.split('\n').slice(0,3).join(' | '))}});
console.log(`felia ${a}/${b}: ${L.length} țări, probleme: ${bad}`,JSON.stringify(C),JSON.stringify(KK));if(+a===0||ids)console.log('maxime',JSON.stringify(mx,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
