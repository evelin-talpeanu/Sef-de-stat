// Etapa 9: provincii. node t/w10.mjs felie din luni [IDS]
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const {PV,D}=G,IDS=Object.keys(D),[a,b,mo,L]=process.argv.slice(2);
const T=L?L.split(','):IDS.filter((_,i)=>i%+b===+a),bad=[],cnt={},C=k=>cnt[k]=(cnt[k]||0)+1;const B=(id,m,x)=>bad.length<25&&bad.push([id,m,x]);
const chk=(s,id,m)=>{for(const i of new Set([id,...Object.values(s.p9.ow)])){if(!s.C[i]||s.C[i].dead)continue;const P=PV.all(s,i);if(!P.length)B(id,m,'fără provincii '+i);const p=P.reduce((x,y)=>x+y.pop,0),g=P.reduce((x,y)=>x+y.gdp,0);if(Math.abs(p-s.C[i].pop)>.02*s.C[i].pop+.01)B(id,m,`pop ${i} ${p} ${s.C[i].pop}`);if(Math.abs(g-s.C[i].gdp)>.02*s.C[i].gdp+.01)B(id,m,`gdp ${i} ${g} ${s.C[i].gdp}`);for(const x of P)if(!(x.un>=0&&x.un<=100)||!(x.acc>=0&&x.acc<=100.5)||!x.n)B(id,m,'prov '+JSON.stringify(x).slice(0,200))}
 for(const x of PV.land(s,id))if(!x.own)B(id,m,'land '+x.k);const e=PV.eff(s);for(const k of['g','st','exp','mig'])if(!Number.isFinite(e[k]))B(id,m,'eff '+k);const t=JSON.stringify(s);if(/NaN|undefined/.test(t))B(id,m,'NaN')};
for(const id of T){const s=G.newGame(id,{seed:7,len:0});let R=11;const r=()=>(R=(R*16807)%2147483647)/2147483647;const act=(k,x,why)=>{if(why)return;if(typeof x!=='string'||!x||/undefined|NaN|—|–|null/.test(x))B(id,s.m,k+': '+x);C(k)};
 {const e=PV.eff(s);if(Object.values(e).some(v=>typeof v==='number'&&Math.abs(v)>1e-6)||Object.keys(e.m).length)B(id,0,'pornire '+JSON.stringify(e))}
 for(let m=0;m<+mo&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<40){const c=G.current(s),k=s.q[0]?.k;if(c&&/undefined|NaN|—|–/.test(c.t+c.b+JSON.stringify(c.o)))B(id,m,'card '+k+' '+c.t);if(PV.EVS[k])C('c '+k);G.choose(s,Math.floor(r()*(c.o?.length||1)))}if(s.over)break;
  if(!s.op){s.pc=Math.max(s.pc,40);const P=PV.all(s,s.me);const x=P[Math.floor(r()*P.length)];
   if(m%5===1){const w=PV.invWhy(s,x.k);act('inv',w||PV.inv(s,x.k),w)}if(m%9===2){const k=r()<.5?'cu':'re',l=Math.floor(r()*4);PV.est(s,k,l);const w=PV.polWhy(s,k,l);act('pol'+k+l,w||PV.setPol(s,k,l),w)}
   if(m%11===3){const q=PV.kin(s,s.me)[0];if(q){const w=PV.clmWhy(s,q.k);act('clm',w||PV.clm(s,q.k),w)}}
   if(m===12){const j=(D[id].b||[]).find(j=>!s.C[j].dead);if(j){const u=PV.cede(s,j,s.me,.2);u?C('cede'):C('cede0')}}
   if(m===14){const j=(D[id].b||[]).filter(j=>!s.C[j].dead)[1];if(j){s.wars=s.wars.filter(w=>!w.a.includes(j)&&!w.d.includes(j));G.victory(s,j,'an');C('an')}}
   if(m===20||m===30||m===33){const f=P.filter(p=>!p.home)[0];if(f){const w=PV.freeWhy(s,f.k);act('free',w||PV.free(s,f.k),w)}}
   if(m===24&&P.length>2){const h=P.filter(p=>p.home).pop();const w=PV.freeWhy(s,h.k);act('indep',w||PV.free(s,h.k),w)}
   const f=P.find(p=>!p.home);if(f&&m%4===0){const w=PV.autWhy(s,f.k);act('aut',w||PV.aut(s,f.k),w)}}
  G.step(s);if(m%3===0)chk(s,id,m)}
 if(L)console.log(id,'m'+s.m,s.over?.k||'','prov',PV.all(s,s.me).map(p=>`${p.n}${p.home?'':'*'} ${p.pop.toFixed(1)}/${p.un}`).join(', ').slice(0,420),JSON.stringify(PV.eff(s)),'kb',JSON.stringify(s).length>>10,'p9',JSON.stringify(s.p9).length)}
console.log(T.length,JSON.stringify(cnt));console.log('probleme',bad.length,JSON.stringify(bad.slice(0,12)).slice(0,2500));
