// toate țările: pornire fără abateri, câteva luni, JSON sănătos, salvări vechi (fără r15)
import {createRequire} from 'module';const r=createRequire(import.meta.url),G=r('./engine.cjs'),RB=G.RB;const [,,a,b,mo]=process.argv;let bad=0;const err=(i,t)=>{if(bad++<12)console.log(i,t)};
const ids=Object.keys(G.newGame('ROU',{seed:1}).C).slice(+a,+b);
for(const id of ids)try{const s=G.newGame(id,{seed:5});RB.ensure(s);const e=RB.eff(s);for(const k of['g','st','exp','rev'])if(Math.abs(e[k])>.002)err(id,'pornire '+k+' '+e[k]);for(const v of RB.view(s)){const x=RB.aiEff(s,v.c);if(Math.abs(x.g)>.002||Math.abs(x.st)>.002)err(id,'ai '+v.c+JSON.stringify(x))}
 const run=n=>{for(let m=0;m<n&&!s.over;m++){let d,g=0;while(!s.over&&(d=G.current(s))&&g++<30)G.choose(s,0);if(!s.over)G.step(s)}};run(+mo);
 delete s.r15;run(2);if(RB.view(s).some(v=>v.real))err(id,'salvare veche primește conflicte reale');const j=JSON.stringify(s);if(/NaN|undefined|null,null/.test(j))err(id,'stare');JSON.parse(j)}catch(e){err(id,e.stack.split('\n').slice(0,3).join(' '))}
console.log(a,b,ids.length,'probleme',bad);
