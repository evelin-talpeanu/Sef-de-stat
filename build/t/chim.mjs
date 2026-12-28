// arme chimice și biologice: tratate, program secret, dezvăluire, folosire, urmări, celelalte țări
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const CW=G.CW;
const play=(s,n,f)=>{for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s);f&&f(s)}};
for(const id of ['ROU','PRK','EGY','ISR']){const s=G.newGame(id,{seed:1,len:0});const v=CW.view(s);console.log(id,'tratate',JSON.stringify(v.t),'program',JSON.stringify(v.p),'gata',JSON.stringify(v.r),'cunoscute',v.known.map(k=>k.i).join(','))}
// program secret: când se află
const ex=[];for(const seed of [1,2,3,4,5,6,7,8]){const s=G.newGame('ROU',{seed,len:0});s.pc=60;CW.set(s,'c',1);let m0=null;play(s,48,s=>{if(m0==null&&s.cb24.x.c)m0=s.m});ex.push(m0==null?'nu':m0+'');}
console.log('ROU program chimic, luna în care se află (din 48):',ex.join(' '));
// folosire în război
const s=G.newGame('RUS',{seed:3,len:0});s.pc=80;CW.set(s,'c',1);s.cb24.r.c=1;G.declare(s,'RUS','GEO');const w=s.wars.find(w=>G.side(w,'GEO'));const r0={};for(const i of ['USA','DEU','CHN','GEO','BLR'])r0[i]=G.rel(s,'RUS',i);const san0=Object.keys(s.san).filter(k=>k.endsWith('>RUS')).length;
console.log(CW.arm(s,'c','GEO'));console.log(CW.fire(s));console.log('forța atac',CW.forta(s,w,'a').toFixed(2),'apărare',CW.forta(s,w,'d').toFixed(2));
console.log('relații',Object.entries(r0).map(([i,v])=>i+' '+v+'>'+G.rel(s,'RUS',i)).join(' '),'sancțiuni',san0,'>',Object.keys(s.san).filter(k=>k.endsWith('>RUS')).length);
play(s,4);console.log('după 4 luni, știri:',s.cb24.lg.slice(0,3).map(x=>x.t).join(' | '));
const b=G.newGame('RUS',{seed:4,len:0});b.pc=80;b.cb24=undefined;CW.ensure(b);b.cb24.p.b=1;b.cb24.r.b=1;G.declare(b,'RUS','GEO');console.log(CW.fire((CW.arm(b,'b','GEO'),b)));console.log('efect la tine',JSON.stringify(CW.eff(b)),'la ei',JSON.stringify(CW.aiEff(b,'GEO')));
// lumea: cât de des folosesc celelalte țări, pe 10 ani
let uses=0,progs=0;for(const seed of [1,2,3]){const s=G.newGame('ROU',{seed,len:0});play(s,120);uses+=s.cb24.u.length+s.cb24.lg.filter(x=>/folosește/.test(x.t)).length*0;progs+=Object.values(s.cb24.ai).filter(a=>a.c>0).length;console.log('partida',seed,'folosiri',s.cb24.lg.filter(x=>/folosește/.test(x.t)).length,'programe',Object.keys(s.cb24.ai).join(','),'NaN',Number.isNaN(G.me(s).gdp))}
const o=G.newGame('ROU',{seed:1,len:0});delete o.cb24;play(o,2);console.log('salvare veche',!!o.cb24);
