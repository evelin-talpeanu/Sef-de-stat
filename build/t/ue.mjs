import {G} from './bot.mjs';const s=G.newGame('ROU',{seed:2}),U=s.bl.UE.filter(i=>i!=='ROU');console.log('membri',s.bl.UE.length,'comerț RO cu UE',(U.reduce((a,i)=>a+G.share(s,i),0)*100).toFixed(0)+'%','relație medie',(U.reduce((a,i)=>a+G.rel(s,'ROU',i),0)/U.length).toFixed(0));
console.log('acord cu DEU:',G.dipWhy(s,'DEU','com'),'| acord cu USA:',G.dipWhy(s,'USA','com')||'permis','| sancțiuni pe DEU:',G.dipWhy(s,'DEU','san')||'permis');
console.log('aliați prin UE (Irlanda, Austria):',[...G.allies(s,'IRL')].length,[...G.allies(s,'AUT')].length);
for(const c of['MDA','UKR','SRB','TUR','CHE','GBR','GEO'])console.log(c,G.canJoin.UE(G.newGame(c)),G.crit(G.newGame(c),'UE').map(x=>x[0]+(x[1]?' ✓':' ✗')).join('; '));
const c0=[s.C.ROU.pot,s.C.ROU.imp,G.app(s)];s.pc=50;G.leaveB(s,'UE');console.log('ieșire: potențial',c0[0].toFixed(2),'→',s.C.ROU.pot.toFixed(2),'impuls',s.C.ROU.imp,'încredere bază',c0[2].toFixed(1));
