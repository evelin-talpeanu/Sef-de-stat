// diaspora: pornire, mers fără acțiuni, pârghii, salvare veche
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const DI=G.DI;
const play=(s,n)=>{for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s)}};
const f=v=>`stoc ${v.st.toFixed(2)} mil. (${v.sh.toFixed(1)}%) bani ${v.rem.toFixed(1)} mld. = ${v.rp.toFixed(2)}% PIB (pornire ${v.rp0.toFixed(2)}) încredere ${v.a.toFixed(0)} legătura ${v.t.toFixed(2)} vot din afară ${v.dv.toFixed(1)}% mig ${v.mig.toFixed(2)}`;
for(const id of process.argv[2]?.split(',')||['ROU','MDA','PHL','MEX','DEU','USA','TJK']){const s=G.newGame(id,{seed:4,len:0});DI.ensure(s);const a=f(DI.view(s));play(s,36);const e=DI.eff(s);console.log(id,'\n  start',a,'\n  36 l ',f(DI.view(s)),'\n  efecte',JSON.stringify(Object.fromEntries(Object.entries(e).map(([k,v])=>[k,+v.toFixed(3)]))))}
// pârghii
const s=G.newGame('ROU',{seed:4,len:0});s.pc=100;console.log(DI.set(s,'r',3),DI.set(s,'x',2),DI.set(s,'v',3));const p0=G.poll(s);play(s,36);const v=DI.view(s);console.log('cu pârghii',f(v),'poll',p0.toFixed(1),'->',G.poll(s).toFixed(1),'efecte',JSON.stringify(DI.eff(s)));
// salvare veche
const o=G.newGame('ROU',{seed:1,len:0});delete o.di21;play(o,1);console.log('salvare veche',!!o.di21,DI.rem(o).toFixed(1));
// lumea: cele mai mari diaspore
console.log('top',DI.view(s).top.map(x=>x.i+' '+x.n.toFixed(1)).join(', '));console.log('top bani',DI.view(s).topR.map(x=>x.i+' '+x.r.toFixed(1)).join(', '));
