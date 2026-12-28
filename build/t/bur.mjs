// Bursa: condiția de două firme, prioritate la listare, vânzări programate care se pot anula, active înghețate
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const BU=G.BU,EX=G.EX;
const step=s=>{s.q=[];G.step(s);s.q=[]};
// câte țări fără bursă ar putea face una
let n=0,y=0;for(const id of G.IDS.slice(0,196)){const s=G.newGame(id,{seed:1,len:0});const b=BU.ensure(s);if(b.has)continue;n++;s.pc=50;if(!BU.newWhy(s))y++;else if(n<6)console.log(id,BU.newWhy(s),BU.qual(s).length)}
console.log('fără bursă',n,'pot înființa',y);
const s=G.newGame('ROU',{seed:1,len:0});s.pc=80;BU.ensure(s);console.log('ROU are bursă',!!s.b17.has,'firme care se pot lista',BU.qual(s).length);
const C=BU.cand(s);console.log('candidați',C.length);
if(C.length>1){console.log(BU.ipo(s,C[0].id,10));console.log('a doua acum:',BU.ipoWhy(s,C[1].id,10));console.log(BU.prio(s,C[1].id,25));
 for(let i=0;i<3;i++)step(s);console.log('după 3 luni, prioritatea:',s.b17.nx?'încă':'folosită',SFlist(s,C[1].id))}
function SFlist(s,id){const f=G.SF.get(s,id);return f?f.n+' statul are '+Math.round(f.sh)+'%':'-'}
const m=BU.market(s);if(m.length){s.fund=1e4;console.log(BU.buy(s,m[0].id));console.log(BU.sell(s,m[0].id));console.log('iar:',BU.sellWhy(s,m[0].id));console.log(BU.unsell(s,m[0].id));console.log(BU.sell(s,m[0].id));step(s);console.log('după o lună, pachetul:',s.b17.pf[m[0].id]?'încă':'vândut','știre:',s.news.find(x=>x.t.startsWith('Statul a vândut'))?.t)}
// înghețat de sancțiuni
const r=G.newGame('RUS',{seed:1,len:0});r.pc=20;const L=EX.ensure(r).L.filter(q=>q.dir==='o'&&q.own==='st');console.log('filiale de stat RUS',L.length);
const it=L.find(q=>r.san[q.c+'>'+r.me])||L[0];if(it){r.san[it.c+'>'+r.me]=.3;r.sk[it.c+'>'+r.me]={k:['ban'],m:0,r:'rel',c:'nic'};console.log('vânzare:',EX.selW(r,it.id))}
const o=G.newGame('ROU',{seed:1,len:0});delete o.b17.ps;delete o.b17.nx;step(o);console.log('salvare veche merge');
