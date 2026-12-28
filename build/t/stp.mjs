// Cercetarea cu parteneri: viteza după relație, schimbarea partenerului, tehnologia la amândouă deodată
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const ST=G.ST;
const s=G.newGame('ROU',{seed:1,len:0});ST.ensure(s);s.pc=80;
const k=ST.view(s).next[0];console.log('tehnologia',k,ST.TE[k].n,'cost singur',ST.effCost(s,k).toFixed(1));
console.log('pornire:',ST.start(s,k));const P=ST.shWith(s,k);console.log('parteneri',P.map(i=>i+' rel '+Math.round(G.rel(s,s.me,i))+' +'+Math.round(ST.boost(s,i)*100)+'%').join(', '));
console.log(ST.share(s,k,P[0]),'cost',ST.effCost(s,k).toFixed(1));
console.log('același partener:',ST.shareWhy(s,k,P[0]));
if(P[1]){console.log(ST.share(s,k,P[1]),'cost',ST.effCost(s,k).toFixed(1),'parteneri pe proiect',s.st7.sh.filter(x=>x.k===k).length)}
console.log(ST.unshare(s,k),'cost',ST.effCost(s,k).toFixed(1));console.log(ST.share(s,k,P[0]));
const b=[];for(let r of [26,40,55,70,85,100])b.push(r+':'+Math.round((0.25+0.25*Math.min(1,Math.max(0,(r-25)/60)))*100)+'%');console.log('viteza după relație',b.join(' '));
let m=0;while(s.st7.t[k]==null&&m++<120){s.q=[];G.step(s)}const n=s.news.find(x=>x.t.includes('are și ea'));console.log('gata în',m,'luni; știre:',n?n.t:'lipsă');
const o=G.newGame('ROU',{seed:1,len:0});o.st7.sh=[{i:'HUN',k,m:0}];o.st7.q=[{k,p:0}];console.log('salvare veche, partener vechi:',ST.partner(o,k),'cost',ST.effCost(o,k).toFixed(1));
