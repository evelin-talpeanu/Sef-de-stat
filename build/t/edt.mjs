import {G} from './bot.mjs';import {createRequire} from 'module';import {buildSync} from 'esbuild';
buildSync({entryPoints:['src/editor.js'],bundle:true,format:'cjs',platform:'node',outfile:'t/editor'+(process.argv[2]??'')+'.cjs',logLevel:'error'});const E=createRequire(import.meta.url)('./editor'+(process.argv[2]??'')+'.cjs');
const run=(s,n)=>{for(let i=0;i<n&&!s.over;i++){let g=0;while(!s.over&&E.G===0||(!s.over&&G.current(s)&&g++<9))G.choose(s,0);if(!s.over)G.step(s)}return s};
const val=(s,id,k)=>E.fields(s,id).find(f=>f.k===k)?.v;let bad=[],n=0;
// 1. fiecare câmp, fiecare țară: minim, maxim, pas în sus și în jos, înapoi la valoarea veche
const ARGP=+(process.argv[2]??0),ARGN=+(process.argv[3]??1);for(const id of G.IDS.filter((_,i)=>i%ARGN===ARGP))for(const mine of[1,0]){const s=G.newGame(mine?id:(id==='ROU'?'USA':'ROU'),{seed:3});for(const f of E.fields(s,id).filter(f=>!f.tx)){for(const v of[f.min,f.max]){const z=structuredClone(s);const m=E.setF(z,id,f.k,v);const w=val(z,id,f.k);n++;if(m||Math.abs(w-v)>Math.max(.6,Math.abs(v)*.01))bad.push([id,mine,f.k,v,w,m].join(' '));const c=z.C[z.me];for(const q of['gdp','ie','x0','db'])if(!Number.isFinite(c[q]))bad.push(id+' NaN '+q+' '+f.k);if(!Number.isFinite(G.power(z,id)))bad.push(id+' forță '+f.k)}
 for(const d of[1,-1]){const x=E.stepV(f,d);if(d>0?x<f.v-1e-9:x>f.v+1e-9)bad.push(id+' pas '+f.k);if(x===f.v&&(d>0?f.v<f.max:f.v>f.min))bad.push(id+' pas blocat '+f.k+' '+f.v)}}}
console.log('câmpuri',n,'probleme',bad.length,bad.slice(0,12));
if(ARGP)process.exit();
// 2. extreme jucate 5 ani
const err=[];for(const id of['ROU','USA','TUV','SAU','CHN','NGA','UKR','CHE'])for(const e of['min','max']){try{const s=G.newGame(id,{seed:5,len:60});for(const j of[id,id==='DEU'?'FRA':'DEU'])for(const f of E.fields(s,j))E.setF(s,j,f.k,f[e]);run(s,60);const c=s.C[id];for(const q of['gdp','gr','inf','un','db','st','y','ie','lib','corr','mw','rd'])if(!Number.isFinite(c[q]))err.push(id+e+q);console.log(id,e,s.m,s.over?.k,'gdp',c.gdp.toFixed(1),'gr',c.gr.toFixed(1),'inf',c.inf.toFixed(1),'datorie',(c.db/c.gdp*100).toFixed(0),'înc',G.app(s).toFixed(0),'scor',G.score(s).tot)}catch(x){err.push(id+e+x.stack.split('\n').slice(0,2))}}
console.log('erori',err);
// 3. valorile țin: după 24 de luni
const A=G.newGame('ROU',{seed:9,len:0}),B=structuredClone(A);for(const[k,v]of[['corr',10],['lib',90],['st',90],['un',2],['gr',6],['ap',80],['ix_san',90],['rd',90]])E.setF(B,'ROU',k,v);run(A,24);run(B,24);for(const k of['corr','lib','st','un','gr','ap','ix_san','rd'])console.log(k,'fără',val(A,'ROU',k).toFixed(1),'cu editor',val(B,'ROU',k).toFixed(1));
// 4. trupe și petrol
const s=G.newGame('ROU',{seed:9}),rk=()=>G.rankOf(s,i=>G.power(s,i),'ROU');console.log('loc',rk(),'șanse cu HUN',G.odds(s,'HUN').r.toFixed(2));E.setF(s,'ROU','m3',5000);E.setF(s,'ROU','m7',800);console.log('5000 tancuri, 800 avioane: loc',rk(),'aeronave',val(s,'ROU','m6'),'șanse',G.odds(s,'HUN').r.toFixed(2));E.setF(s,'ROU','m3',0);E.setF(s,'ROU','m6',0);E.setF(s,'ROU','m1',0);console.log('fără: loc',rk(),'vânătoare',val(s,'ROU','m7'));
const o=G.newGame('ROU',{seed:9}),c=o.C.ROU,p=()=>[c.gdp.toFixed(1),c.tx.res.toFixed(2),G.bal(o).toFixed(2),c.x0.toFixed(2)].join(' ');console.log('pib res sold x0:',p());E.setF(o,'ROU','o0',3000);console.log('3 mil. barili:',p());E.setF(o,'ROU','o0',67);console.log('înapoi:',p());
console.log(['1.234,5','1234.5','1.500','0.500','12','-3,5','abc','','2.5','1.234.567'].map(x=>x+' → '+E.num(x)).join(' | '));
