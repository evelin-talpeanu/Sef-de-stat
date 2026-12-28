import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const B=G.B;
// boți care negociază, fac alianțe, resping și acceptă
const [,,a,n]=process.argv,S={};const C=(k,x=1)=>S[k]=(S[k]||0)+x;let bad=0,runs=0;
const L=G.IDS.filter((_,i)=>i%n==a);
for(const id of L)for(const op of [0,1]){let s;try{s=G.newGame(id,{seed:7+op,len:0,op:op?1:0,par:'lib'});runs++;
 for(let i=0;i<150&&!s.over;i++){for(let k=0;k<14;k++){const d=G.current(s);if(!d)break;C('ev:'+d.q.k);const r=G.choose(s,Math.floor(G.hash(i+d.t+k)*d.o.length));if(typeof r!=='string')throw Error('rezultat '+d.q.k)}
  if(s.over)break;
  if(s.par&&i%4===1){for(const k in B.AT)if(!B.alWhy(s,k)){const p=s.par.find(p=>B.alCan(s,k,p)&&B.alP(s,k,p,1)>.35);if(p){const r=B.ally(s,k,p.n,G.hash(i+k)*3|0,k==='prez'&&i%3===0);C(r.startsWith('Semnat')?'al+'+k:'al-'+k)}}}
  if(s.par&&!s.op&&i%6===2&&!B.negWhy(s)){const pl=B.share(s,1);const p=s.par.find(p=>p.gov&&!p.me);if(p){const t=p.th.find(t=>B.PR[t]);if(t)pl.g=[{n:p.n,t}]}const q=s.par.find(q=>B.canInv(s,q));if(q&&i%12===2){pl.in=[q.n];pl.r[B.MR(s)[4]]=q.n;pl.r[B.MR(s)[8]]=q.n}const r=B.negotiate(s,pl);C(r.includes('nu')?'neg-':'neg+')}
  G.step(s);for(const r of B.roles(s)){const m=s.cab.find(p=>p.r===r);if(!m)throw Error('fara '+r)}
  if(s.par){const t=s.par.reduce((t,p)=>t+p.s,0);if(!(t>0)||s.par.some(p=>!(p.rel>=0&&p.rel<=100)||!(p.s>=0)))throw Error('partide');if(s.pr&&!(s.pr.rel>=0))throw Error('pr rel');if(s.lo.nx<=s.m&&!s.q.some(q=>q.k==='oplocal'))throw Error('local')}
  const b=G.bal(s);if(!Number.isFinite(b)||!Number.isFinite(s.fund)||s.fund<-1e-6)throw Error('bani '+b+' '+s.fund)}
 C('sf:'+(s.over?.k||'viu'))}catch(e){bad++;console.log(id,op,s?.m,e.message,(e.stack||'').split('\n').slice(1,4).join(' | ').replace(/\S*engine\.cjs/g,'e'))}}
console.log('part',a,runs,'partide',bad,'erori');console.log(JSON.stringify(Object.fromEntries(Object.entries(S).filter(([k])=>!k.startsWith('ev:')||/^ev:(op(rcand|rrez|local|alian|func)|negoc|pr)/.test(k)))));
