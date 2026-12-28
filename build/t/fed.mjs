// uniri între state: candidați, propunere, campanie, referendum, unire și urmările
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const FD=G.FD;
const play=(s,n)=>{for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s)}};
for(const me of (process.argv[2]||'ROU,DEU,RUS,KOR,ARE').split(',')){const s=G.newGame(me,{seed:1,len:0});console.log(me,FD.cands(s).map(c=>`${c.i} ${c.f} cult ${c.k.toFixed(0)} rel ${c.r} da ${c.b.me}/${c.b.them}${c.fo.length?' opun '+c.fo.join('+'):''}`).join(' | '))}
const res={};for(const [me,to,f] of [['ROU','MDA','un'],['ROU','MDA','fd'],['ROU','BGR','cf'],['DEU','AUT','fd'],['KOR','PRK','un'],['RUS','BLR','un']])for(const seed of [1,2,3,4,5,6,7,8,9,10]){const s=G.newGame(me,{seed,len:0});s.pc=60;const r=FD.ask(s,to,f);let out=r;if(s.fd23.pr){FD.act(s,'cmp');FD.act(s,'min');play(s,8);out=s.fd23.dn.length?'unit':s.fd23.cf.length?'conf':'pică'}const k=me+'>'+to+' '+f;(res[k]??=[]).push(out.slice(0,10))}
for(const k in res)console.log(k,res[k].join(', '));
const s=G.newGame('ROU',{seed:2,len:0});s.pc=60;const g0=G.me(s).gdp,p0=G.me(s).pop,d0=G.me(s).db;FD.ask(s,'MDA','un');s.fd23.pr.me=80;s.fd23.pr.them=80;s.fd23.pr.ref=s.m;play(s,1);
console.log('după unire: PIB',g0.toFixed(0),'>',G.me(s).gdp.toFixed(0),'pop',p0.toFixed(1),'>',G.me(s).pop.toFixed(1),'datorie',d0.toFixed(0),'>',G.me(s).db.toFixed(0),'MDA moartă',!!s.C.MDA.dead,'provincii',G.PV.all(s,'ROU').length,JSON.stringify(FD.eff(s)));
play(s,24);console.log('după 2 ani: stab',G.me(s).st.toFixed(1),'NaN?',Number.isNaN(G.me(s).gdp),JSON.stringify(FD.eff(s)));
const o=G.newGame('ROU',{seed:1,len:0});delete o.fd23;play(o,2);console.log('salvare veche',!!o.fd23);
