// taxele la extreme, în toate țările
import {G,play} from './bot.mjs';const [,,a,b]=process.argv,T=G.T;let bad=[],n=0,R=[],inf0=[];
for(let i=+a;i<196;i+=+b){const id=G.IDS[i];for(const m of['zero','max','rnd','una'])try{const s=G.newGame(id,{seed:i+3,len:0,ori:'lib'}),c=s.C[id],eu=G.U.inEU(s);const r0=G.revP(s);
 T.TL.forEach((k,j)=>{if(m==='una'&&j!==i%10)return;G.setTax(s,k,m==='zero'?0:m==='rnd'?((i*7+j*13)%17)/17*T.TT[k].m:99)});
 for(const k of T.TL){const v=c.rt[k];if(v!=null&&!(v>=0&&v<=Math.max(T.TT[k].m,c.rt0[k])))bad.push(id+' '+k+v)}if(eu&&(c.rt.vat<15||c.rt.dut!==c.rt0.dut))bad.push(id+' UE');if(c.rt.vr>c.rt.vat)bad.push(id+' vr');
 const r1=G.revP(s);if(!(m==='zero'?r1<=r0+1e-9:true))bad.push(id+' venit la zero '+r1);if(m==='max')R.push(r1/r0);
 for(let x=0;x<36&&!s.over;x++){let d,g=0;while(!s.over&&(d=G.current(s))&&g++<30)G.choose(s,0);if(!s.over)G.step(s)}
 if(![c.gdp,c.inf,c.un,G.app(s),s.pc,c.y,...Object.values(c.tx),...Object.values(c.tb)].every(Number.isFinite))bad.push(id+m+' NaN');
 if(m==='max')inf0.push([id,+G.app(s).toFixed(0),+c.gr.toFixed(1),+c.inf.toFixed(1)].join('/'));
 T.TL.forEach(k=>G.setTax(s,k,c.rt0[k]??1e3));if(G.U.inEU(s)===eu)for(const k of T.TL)if(c.rt[k]!==c.rt0[k])bad.push(id+' revenire '+k+c.rt[k]+' '+c.rt0[k]);n++}catch(e){bad.push(id+m+' '+e.stack.split('\n').slice(0,2).join(' '))}}
console.log(n,'probleme',bad.slice(0,8).join('; ')||'0','| max: venit x',Math.min(...R).toFixed(2),Math.max(...R).toFixed(2),inf0.slice(0,4).join(' '));
