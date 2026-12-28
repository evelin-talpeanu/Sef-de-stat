// node t/w12.mjs a b luni [IDS]: transport, firme private, companii de stat, investiții în alte țări
import {createRequire} from 'module';const r=createRequire(import.meta.url);const G=r('./engine.cjs');const {TN,FI,SF,EX}=G;const [a,b,mo,ids]=process.argv.slice(2);
const L=ids?ids.split(','):G.IDS.filter((_,i)=>i%+b===+a);let bad=0;const seen={};const err=(i,t)=>{const k=i+t.slice(0,40);if(seen[k])return;seen[k]=1;if(bad++<30)console.log(i,t)};const C={};const cnt=k=>C[k]=(C[k]||0)+1;
const MS={TN,FI,SF,EX},BT=/undefined|NaN|\[object|Infinity|—|–|  |→/;const txt=(i,x,w)=>{if(typeof x!=='string'||BT.test(x))err(i,w+' TEXT '+x)};
const deep=(i,o,w)=>{if(typeof o==='number'){if(!Number.isFinite(o))err(i,w+' număr')}else if(o&&typeof o==='object')for(const k in o)deep(i,o[k],w+'.'+(isNaN(k)?k:'#'));else if(o===undefined)err(i,w+' lipsă')};
const EK=['tbil','ttax','tpod','tlow','tcam','tzap','flob','ffal','fuz','fexp','fmare','sdir','spier','sgrv','smon','spret','xin','xbuy','xnat','xoff'],KK={};
const card=s=>{let d,g=0;while(!s.over&&(d=G.current(s))&&g++<30){const k=s.q[0]?.k||'';if(EK.includes(k)){KK[k]=(KK[k]||0)+1;txt(s.me,d.t,k);txt(s.me,d.b,k);d.o.forEach(o=>{txt(s.me,o[0],k);txt(s.me,o[1]||'',k)})}const x=G.choose(s,Math.floor(G.rnd(s)*d.o.length));if(EK.includes(k)&&typeof x==='string')txt(s.me,x,k)}};
const P=(s,x)=>x[Math.floor(G.rnd(s)*x.length)],KP=G.SC.KP;const do_=(s,k,t)=>{cnt(k);txt(s.me,t,k)};const mx={};
L.forEach((id,n)=>{try{const s=G.newGame(id,{seed:n+1,hard:0});G.fix3(s);for(const m in MS){const e=JSON.stringify(MS[m].eff(s));if(/[1-9]/.test(e))err(id,m+' pornire '+e)}
 for(let m=0;m<+mo&&!s.over;m++){s.pc=90;s.ag=0;s.fund=Math.max(s.fund,G.gd(s)*.1);
  if(!s.op){const k=P(s,Object.keys(TN.POL)),l=s.t11.lv[k]+(G.rnd(s)<.4?-1:1);if(G.rnd(s)<.3&&!TN.polWhy(s,k,l)){deep(id,TN.estPol(s,k,l),'estPol');do_(s,'politici',TN.setPol(s,k,l))}
   if(G.rnd(s)<.05){const f=P(s,['alSell','alBuy','alHelp']);if(!TN[f+'Why'](s))do_(s,f,TN[f](s))}if(G.rnd(s)<.05){const q=Math.floor(G.rnd(s)*3);if(!TN.alSlotWhy(s,q))do_(s,'sloturi',TN.alSlot(s,q))}
   if(G.rnd(s)<.15){const k=P(s,KP),x=Math.floor(G.rnd(s)*4);deep(id,FI.accEst(s,k,x),'accEst');if(!FI.accWhy(s,k,x))do_(s,'acces',FI.setAcc(s,k,x))}
   if(G.rnd(s)<.12){const k=P(s,Object.keys(FI.TXK)),x=Math.round(G.rnd(s)*70)/2;deep(id,FI.estTx(s,k,x),'estTx');if(!FI.txWhy(s,k,x))do_(s,'cote',FI.setTx(s,k,x))}
   const S=SF.list(s);if(S.length){const f=P(s,S);if(G.rnd(s)<.1){const d=P(s,['pro','exp','dom']);deep(id,{...SF.mdEst(s,f.id,d),rival:0},'mdEst');if(!SF.mdWhy(s,f.id,d))do_(s,'mandat',SF.setMd(s,f.id,d))}
    if(G.rnd(s)<.12&&S.length>1){const g=P(s,S);if(g!==f&&!SF.mrgWhy(s,f.id,g.id)){deep(id,SF.mrgInfo(s,f.id,g.id),'mrg');do_(s,'fuziune',SF.merge(s,f.id,g.id))}}
    if(G.rnd(s)<.05&&!SF.splWhy(s,f.id))do_(s,'divizare',SF.split(s,f.id));if(G.rnd(s)<.05){const nm='Compania '+m;if(!SF.renWhy(s,f.id,nm))do_(s,'nume',SF.rename(s,f.id,nm))}
    if(G.rnd(s)<.05&&!SF.invW(s,f.id,2))do_(s,'investiție',SF.inv(s,f.id,2));if(G.rnd(s)<.05&&!SF.sellWhy(s,f.id,25))do_(s,'vânzare',SF.sell(s,f.id,25));if(G.rnd(s)<.05&&!SF.buyWhy(s,f.id,10))do_(s,'cumpărare',SF.buy(s,f.id,10))}
   if(G.rnd(s)<.03){const k=P(s,KP);if(!SF.newWhy(s,k))do_(s,'companie nouă',SF.found(s,k))}
   if(G.rnd(s)<.12){const k=P(s,KP),t=EX.top(s,k,6);if(t.length){const sf=SF.list(s).find(f=>f.k.includes(k)),o={k,id:P(s,t).id,own:sf?'st':'pr',sid:sf?.id,sh:P(s,[50,75,100]),z:1+Math.floor(G.rnd(s)*3)};deep(id,EX.opt(s,o),'opt');if(!EX.proWhy(s,o))do_(s,'afară',EX.pro(s,o))}}
   if(G.rnd(s)<.06){const k=P(s,KP),l=Math.floor(G.rnd(s)*3);if(!EX.owWhy(s,k,l))do_(s,'reguli străini',EX.setOw(s,k,l))}
   const X=s.e12.L.filter(x=>x.dir==='o');if(X.length&&G.rnd(s)<.05){const x=P(s,X);if(!EX.selW(s,x.id))do_(s,'vânzare filială',EX.sel(s,x.id));else if(!EX.setRpWhy(s,x.id,1))do_(s,'profit acasă',EX.setRp(s,x.id,1))}
   if(G.rnd(s)<.2){const k=P(s,['tram','pie','hal','gan','gac','gaf','aeg','aek','met','cf']);if(!G.X.can(s,k)){cnt('șantier');G.X.start(s,k,G.X.lots(s,k)[0])}}}
  const v0=JSON.stringify(s);for(const m in MS){const e=MS[m].eff(s);for(const k of['g','st','inf','exp','rev','lib','corr']){if(!Number.isFinite(e[k]))err(id,m+' eff '+k);mx[m+k]=Math.max(mx[m+k]||0,Math.abs(e[k]))}deep(id,MS[m].view(s),m+' view')}[].concat(TN.hint(s)).forEach(h=>txt(id,h.t+h.s,'hint'));for(const M of[FI,SF,EX])txt(id,M.hint(s),'hint');FI.pressure(s).forEach(p=>txt(id,p.n+p.t,'lobby'));if(JSON.stringify(s)!==v0)err(id,'view/hint schimbă starea');
  G.step(s);card(s);for(const k of['st','lib','corr','gdp','inf','un'])if(!Number.isFinite(G.me(s)[k]))err(id,k)}
 const v=JSON.stringify(s);if(/undefined|NaN/.test(v))err(id,'stare '+v.match(/.{60}(undefined|NaN).{20}/)?.[0]);if(s.f11.L.length<1)err(id,'fără firme');for(const x of s.news)txt(id,x.t+' '+x.b,'știre')}catch(e){err(id,e.stack.split('\n').slice(0,3).join(' | '))}});
console.log(`felia ${a}/${b}: ${L.length} țări, probleme: ${bad}`,JSON.stringify(C),JSON.stringify(KK));if(+a===0||ids)console.log('maxime',JSON.stringify(mx,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
