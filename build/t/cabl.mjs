// cablurile submarine: dependențe, ruperi pe 10 ani, efecte, pârghii
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const KB=G.KB;
const play=(s,n,f)=>{for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s);f&&f(s)}};
for(const id of (process.argv[2]||'ROU,GBR,JPN,TWN,EGY,FIN,CHE,ZAF').split(',')){const d=KB.dep(id);console.log(id,'pe uscat',(1-Object.values(d).reduce((a,b)=>a+b,0)).toFixed(2),Object.entries(d).map(([k,v])=>k+' '+v.toFixed(2)).join(' '))}
let cuts=0,sab=0,me=0,gmin=0,ev=0;const T={};for(const seed of [1,2,3]){const s=G.newGame('ROU',{seed,len:0});let last={};play(s,120,s=>{const z=s.kb22;for(const[k,q]of Object.entries(z.c)){if(q.x&&q.m===s.m){cuts++;T[k]=(T[k]||0)+1;if(q.sab)sab++}}const e=KB.eff(s);gmin=Math.min(gmin,e.g);if(s.q.some(q=>q.k==='kbsab'))ev++})}
console.log('3 partide x 10 ani: ruperi',cuts,'sabotaje',sab,'cea mai mare scădere a creșterii',gmin.toFixed(2),'luni cu decizie',ev,JSON.stringify(T));
const s=G.newGame('JPN',{seed:5,len:0});s.pc=100;KB.ensure(s);console.log(KB.set(s,'z',2),KB.set(s,'s',1),KB.build(s,'pac'),KB.build(s,'scs'),KB.buildWhy(s,'atl'));s.kb22.c.pac.x=.6;s.kb22.c.pac.r=s.m+3;const l0=KB.loss(s);s.kb22.nb.forEach(b=>b.m=0);console.log('pierdere cu sat',l0.toFixed(3),'cu cabluri gata',KB.loss(s).toFixed(3),'efect',JSON.stringify(KB.eff(s)));
const o=G.newGame('ROU',{seed:1,len:0});delete o.kb22;play(o,2);console.log('salvare veche',!!o.kb22);
const v=KB.view(G.newGame('ROU',{seed:1,len:0}));console.log(v.L.slice(0,4).map(x=>x.k+' dep '+x.dp.toFixed(2)+' risc/an '+(x.risk*100).toFixed(0)+'%').join(' | '));
