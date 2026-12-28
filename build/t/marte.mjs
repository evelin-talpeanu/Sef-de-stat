// Marte: ferestre, misiuni pe rând, costuri, cursa cu SUA și China, așezarea
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const MT=G.MT;
const play=(s,n,f)=>{for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s);f&&f(s)}};
console.log('ferestre',[0,1,2,3,4,5].map(i=>{let m=i?MT.nextWin(0):0;for(let j=0;j<i;j++)m=MT.nextWin(m+2);return m}).slice(1).join(' '));
for(const id of ['USA','CHN','ROU','IND']){const s=G.newGame(id,{seed:1,len:0});const v=MT.view(s);console.log(id,'făcute',JSON.stringify(v.d),'nivel spațial',s.sp7?.lv,'motiv orb',MT.why(s,'orb')||'ok','om',MT.why(s,'om')||'ok')}
// cursa fără jucător: doar pașii modulului, 20 de ani
const F=[];for(const seed of [1,2,3,4,5,6,7,8]){const s=G.newGame('ROU',{seed,len:0});MT.ensure(s);s.q=[];for(let m=0;m<240;m++){s.m=m;MT.step(s)}const z=s.mt25;F.push(`${z.first.om||'-'} ${z.ai.USA.d.om??'-'}/${z.ai.CHN.d.om??'-'}`)}
console.log('primii oameni pe Marte (cine, luna SUA/China):',F.join(' | '));
// România joacă tot drumul, doar pașii modulului, cu program lunar și capital politic din belșug
const s=G.newGame('ROU',{seed:2,len:0});MT.ensure(s);s.sp7.lv=3;s.q=[];const L=[],ex=[];for(let m=0;m<260;m++){s.m=m;s.pc=200;for(const k of MT.KS)if(!MT.why(s,k))L.push(m+' '+MT.order(s,k).slice(0,90));for(const x of s.mt25.ms)x.q=1;MT.step(s);ex.push(MT.eff(s).exp)}
console.log(L.join('\n'));console.log('cheltuială maximă',Math.max(...ex).toFixed(2),'% din PIB','făcute',JSON.stringify(s.mt25.d),'așezare',JSON.stringify(s.mt25.col),'primii',JSON.stringify(s.mt25.first),'efect',JSON.stringify(MT.eff(s)));
console.log(s.mt25.lg.slice(0,10).map(x=>x.m+' '+x.t).join(' | '));
const o=G.newGame('ROU',{seed:1,len:0});delete o.mt25;play(o,2);console.log('salvare veche',!!o.mt25);
