// Diplomație și sancțiuni: cedarea de provincii, votul automat la ONU, contrabanda, embargoul pe arme, ofertele de ridicare, păpușile
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const {PV,UN,SN,Y,A}=G;
const step=s=>{s.q=[];G.step(s);s.q=[]};
// 1. cedarea
{const s=G.newGame('ROU',{seed:1,len:0});s.pc=50;const L=PV.land(s,'ROU').filter(p=>p&&p.own==='ROU'&&p.k!==PV.capKey('ROU'));const k=L.sort((a,b)=>a.gdp-b.gdp)[0].k;
 const to=PV.giveTo(s,k);console.log('cedare: vecini',to.join(','));const e=PV.giveEst(s,k,to[0]);console.log(' estimare',JSON.stringify({rel:e.rel,debt:+e.debt.toFixed(2),firms:e.firms,sh:+e.sh.toFixed(3)}));
 const p0=s.C.ROU.pop,d0=G.me(s).db,f0=G.FI.list(s).length,r0=Math.round(G.rel(s,'ROU',to[0]));console.log(' ',PV.give(s,k,to[0]));
 console.log('  pop',p0.toFixed(2),'→',s.C.ROU.pop.toFixed(2),'datorie',d0.toFixed(1),'→',G.me(s).db.toFixed(1),'firme',f0,'→',G.FI.list(s).length,'relație',r0,'→',Math.round(G.rel(s,'ROU',to[0])));
 console.log('  capitala:',PV.giveWhy(s,PV.capKey('ROU'),to[0]),'| departe:',PV.giveWhy(s,L[1].k,'JPN'));step(s);console.log('  luna următoare merge')}
// 2. ONU
{const s=G.newGame('USA',{seed:1,len:0});const u=UN.ensure(s);const r={id:999,k:'san',T:'USA',by:'CHN',m:s.m+1,lb:{},v:null};console.log('ONU: e membru',UN.isM(s),'autoNo',UN.autoNo(s,r),'votul meu',UN.myV(s,r));
 r.v=1;console.log(' după ce votez pentru:',UN.myV(s,r));const q={...r,T:'IRN',v:null};console.log(' rezoluție contra altcuiva:',UN.autoNo(s,q),UN.myV(s,q))}
// 3. contrabanda
{const s=G.newGame('USA',{seed:1,len:0});const b='IRN';console.log('contrabandă IRN fără vecini:',SN.leak(s,b));for(const j of G.D[b].b)s.san[j+'>'+b]=.2;console.log(' cu toți vecinii:',SN.leak(s,b));
 SN.impose(s,b,['ban','pia'],SN.opt(s,b).r[0]?.[0]||'rel','nic');const k='USA>'+b;s.sk[k].m=-36;s.sk[k].w0=-36;console.log(' efect după 3 ani, vecinii alături',SN.ad(s,k).toFixed(2));for(const j of G.D[b].b)delete s.san[j+'>'+b];console.log(' efect după 3 ani, vecinii deschiși',SN.ad(s,k).toFixed(2));
 console.log(' insulă JPN:',SN.leak(s,'JPN'))}
// 4. embargo pe arme
{const s=G.newGame('ROU',{seed:1,len:0});const K=Object.keys(G.ARM||{});const AJ=createRequire(import.meta.url)('../src/arm.json');const KK=AJ.K||AJ;const m=Object.keys(KK).map(k=>[k,Y.mod(s,k)]).filter(([k,v])=>v).find(([k,v])=>v[2]&&!v[2].includes('ROU')&&!Y.whyNot(s,k));const F=m?m[1][2][0]:'FRA';
 if(m){console.log('arme: cumpăr',m[0],'de la',F,':',Y.whyNot(s,m[0])||'se poate');s.san['ROU>'+F]=.1;s.sk['ROU>'+F]={k:['arm'],m:s.m,r:'rel',c:'nic'};console.log(' cu embargo pus de mine:',Y.whyNot(s,m[0]));s.sk['ROU>'+F].k=['lux'];console.log(' doar lux:',Y.whyNot(s,m[0])||'se poate')}else console.log('arme: niciun model francez')
 console.log(' armE',SN.armE(s,'ROU','FRA'),SN.armE(s,'FRA','ROU'))}
// 5. oferta de ridicare
{const s=G.newGame('GBR',{seed:1,len:0});const b='RUS';SN.impose(s,b,['ban','pia','ene'],SN.opt(s,b).r[0]?.[0]||'rel','nic');const R=A.RQ.rid,w=R.w(s,b,s.ai.W[b],s.C[b]),x=R.x(s,b);console.log('ridicare: dorința',w.toFixed(2),'bani',x);
 const q={n:1,i:b,k:'rid',m:s.m,dl:s.m+3,x};console.log(' ',R.y(s,q));console.log(' variante:',R.o(s,q).map(o=>o[0]).join(' | '))}
// 6. păpuși
{const s=G.newGame('USA',{seed:1,len:0});s.san['FRA>SYR']=.2;s.sk['FRA>SYR']={k:['ban'],m:0,r:'rel',c:'nic'};s.C.SYR.pup='FRA';SN.step(s);console.log('păpușă: sancțiunea FRA>SYR',s.san['FRA>SYR']?'rămâne':'ridicată')}
console.log('salvare veche:');{const s=G.newGame('ROU',{seed:2,len:0});for(let i=0;i<3;i++)step(s);console.log(' 3 luni merg')}
