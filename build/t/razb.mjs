// Război: furnizor blocat (mutare, așteptare, anulare), reparații în războaie lungi, comanda automată a ce lipsește
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const Y=G.Y;
const step=s=>{s.q=[];G.step(s);s.q=[]};
const mk=(id,seed=1)=>{const s=G.newGame(id,{seed,len:0});s.fund=1e5;return s};
const order=(s,pred)=>{for(const k of Y.KEYS){if(Y.whyNot(s,k)||!pred(k))continue;const q=Y.lots(s,k)[0],n=s.ord.length;Y.buyM(s,k,q);if(s.ord.length>n)return s.ord.at(-1)}};
// 1. alt furnizor
{const s=mk('ROU');const o=order(s,k=>Y.mod(s,k)[2].filter(i=>i!=='ROU'&&!Y.cut(s,i)&&G.rel(s,'ROU',i)>0).length>1);
 if(o){const u=o.u,t=o.t;s.san[u+'>ROU']=.2;console.log('blocat',o.md,'de la',u,'stă?',Y.stuck(s,o),'→ furnizor',o.u,'luni',t,'→',o.t)}else console.log('nu am găsit model cu doi producători')}
// 2. niciun alt furnizor: așteaptă, apoi anulează
{const s=mk('ROU');const o=order(s,k=>Y.mod(s,k)[2].length===1&&Y.mod(s,k)[2][0]!=='ROU');
 if(o){s.san[o.u+'>ROU']=.2;const t=o.t,f=s.fund;console.log('unic furnizor',o.md,o.u,'stă?',Y.stuck(s,o),'luni neschimbate',o.t===t);let n=1;while(s.ord.includes(o)&&n++<20)Y.stuck(s,o);console.log(' anulat după',n,'luni:',!s.ord.includes(o))}}
// 3. embargo pus de mine
{const s=mk('ROU');const o=order(s,k=>Y.mod(s,k)[2].length===1&&Y.mod(s,k)[2][0]!=='ROU');if(o){s.san['ROU>'+o.u]=.1;s.sk['ROU>'+o.u]={k:['arm'],m:0,r:'rel',c:'nic'};console.log('embargoul meu blochează:',Y.stuck(s,o))}}
// 4. pierderi și comanda automată
{const s=mk('ROU');s.C.ROU.mw=.7;const g=Y.gaps(s);console.log('lipsă la mw .7:',g.length,'modele,',g.reduce((a,x)=>a+x.lost,0),'bucăți; plan',Y.refillPlan(s).map(x=>x.q+'×'+x.k).join(' '));
 console.log(' ',Y.refill(s),'comenzi',s.ord.length);const g2=Y.gaps(s).reduce((a,x)=>a+x.need,0);console.log(' necesar după comandă',g2,'(era',g.reduce((a,x)=>a+x.need,0)+')');console.log(' a doua oară:',Y.refill(s));
 s.C.ROU.mw=1;console.log(' fără pierderi:',Y.gaps(s).length)}
// 5. reparații: același război, forța celor doi după 24 de luni
for(const seed of [1,2,3]){const s=mk('RUS',seed);const w=s.wars.find(x=>x.a.includes('RUS')||x.d.includes('RUS'));if(!w)continue;const a=s.C.RUS.mw,b=s.C.UKR.mw;for(let m=0;m<24&&s.wars.includes(w);m++)step(s);console.log('seed',seed,'mw RUS',a.toFixed(2),'→',s.C.RUS.mw.toFixed(2),'UKR',b.toFixed(2),'→',s.C.UKR.mw.toFixed(2),'război activ',s.wars.includes(w))}
{const s=mk('ROU');delete s.ar?.rep;for(const o of s.ord)delete o.u;for(let i=0;i<6;i++)step(s);console.log('salvare veche merge')}
