// Apără legea: cine poate, cât scade supărarea, ce se întâmplă la termen, salvări vechi
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const AP=G.AP;
const play=(s,n)=>{for(let m=0;m<n&&!s.over;m++){let g=0;while(!s.over&&G.current(s)&&g++<9)G.choose(s,0);if(!s.over)G.step(s)}};
const L=id=>G.LAWS.find(x=>x.id===id);
const gx=s=>Object.fromEntries(Object.entries(s.g).map(([k,g])=>[k,+g.x.toFixed(2)]));
let ok=0,bad=0;
for(const seed of [1,2,3,4,5,6]){const s=G.newGame('ROU',{seed,len:0});s.pc=60;
 const id='flex';console.log(seed,'înainte de vot:',AP.why(s,id)||'ok');
 G.enact(s,L(id),0,{y:200,tot:330});const a=gx(s);console.log(' opțiuni',AP.opts(L(id)).join(','),'supărați',JSON.stringify(AP.hurt(s,L(id))));
 const k=AP.opts(L(id))[0],r=AP.defend(s,id,k),b=gx(s);console.log(' ',r);console.log('  muncitori',a.mun,'→',b.mun,' a doua oară:',AP.why(s,id,k));
 play(s,13);const h=s.ap27.h[0];h?.ok?ok++:bad++;console.log('  la termen:',h?(h.ok?'ținută':'încălcată'):'nimic','muncitori',gx(s).mun,'pc',Math.round(s.pc));}
console.log('ținute',ok,'încălcate',bad);
const s=G.newGame('ROU',{seed:1,len:0});G.enact(s,L('flex'),0,{y:200,tot:330});s.m+=7;console.log('după 7 luni:',AP.why(s,'flex'));
const o=G.newGame('ROU',{seed:1,len:0});delete o.ap27;play(o,2);console.log('salvare veche merge, ap27:',!!o.ap27);
const p=G.newGame('ROU',{seed:1,len:0});p.op=1;console.log('opoziție:',AP.why(p,'flex'));
