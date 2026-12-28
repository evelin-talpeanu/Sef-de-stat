// legi cu valori: efect pe trepte, schimbarea treptei, salvare veche
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');
const run=(lv,n=14)=>{const s=G.newGame('ROU',{seed:3,len:0});s.pc=200;let r;for(let k=0;k<6&&!(r&&r.ok);k++){r=G.passLaw(s,'salmin',0,lv);if(!r.ok){s.lcd.salmin=0;s.pc=200}}
 for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s)}return{s,un:G.lm(s,'un'),pr:G.lm(s,'pr'),lv:G.lvI(s,G.LAWS.find(l=>l.id==='salmin'))}};
for(const i of [0,2,4]){const{un,pr,lv}=run(i);console.log('salmin treapta',i,'=',lv,'un',un.toFixed(2),'pr',pr.toFixed(2))}
// cost crește cu treapta
const s=G.newGame('ROU',{seed:3,len:0}),L=G.LAWS.find(l=>l.id==='salmin');console.log('cost',[0,1,2,3,4].map(i=>G.lawCost(s,L,i)).join(' '));
// lege deja în vigoare la pornire (agri în UE): schimbarea treptei
const A=G.LAWS.find(l=>l.id==='agri');console.log('agri în vigoare',s.laws.agri,'law0',s.law0.agri,'exp înainte',G.lm(s,'exp').toFixed(3));s.pc=200;
let r;for(let k=0;k<6&&!(r&&r.ok);k++){r=G.amendLaw(s,'agri',2);if(!r.ok){s.lcd.agri=0;s.pc=200}}console.log('schimbare',r.ok,r.y,r.tot,G.lvI(s,A));
for(let m=0;m<13&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s)}console.log('exp agri după 13 luni',(G.lmL(s,'exp').find(x=>/fermieri/.test(x[0]))||[])[1]);
// abrogarea curăță treapta
G.enact(s,A,1,{y:1,tot:1});console.log('după abrogare llv',s.llv?.agri,'llp',s.llp?.agri);
// salvare veche fără llv
const o=G.newGame('ROU',{seed:1,len:0});delete o.llv;delete o.llp;console.log('salvare veche lm',G.lm(o,'exp').toFixed(3));
// treapta 4 pusă direct, efect după 13 luni față de treapta 2
const f=(i)=>{const s=G.newGame('ROU',{seed:3,len:0});G.enact(s,L,0,{y:1,tot:1},i);for(let m=0;m<13&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s)}return 'un '+G.lm(s,'un').toFixed(2)+' pr '+G.lm(s,'pr').toFixed(2)+' g '+G.lm(s,'g').toFixed(3)};
console.log('treapta 2',f(2),'| treapta 4',f(4));
