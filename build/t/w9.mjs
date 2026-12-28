// t/w9.mjs a b luni [IDS] : familii, refugiați, hrană
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const {FA,OM,PO,D}=G,IDS=Object.keys(D),[,,a,b,mo,only]=process.argv;
const bad=[],K={},R=[],add=k=>K[k]=(K[k]||0)+1;let n=0;
const txt=(t,w)=>{if(typeof t!=='string'||/undefined|NaN|\[object|Infinity|null|—|–|  /.test(t))bad.push(w+' TEXT '+t)};
const L=only?only.split(',').map(i=>IDS.indexOf(i)):IDS.map((_,i)=>i).filter(i=>i%b==a);
for(const x of L){const id=IDS[x];try{const s=G.newGame(id,{seed:x+11,ori:'lib',len:0,hard:0});n++;const LK=Object.keys(FA.LEV),v0=FA.view(s),p0=PO.view(s);let mx=0,fam0=0;
 for(let m=0;m<+mo&&!s.over;m++){let d,g=0;while(!s.over&&(d=G.current(s))&&g++<30){const k=s.q[0]?.k||'';if(/^f(co|di|pa|de)|^o(re|ca|fo|in)/.test(k)){add('c '+k);txt(d.t,'t');txt(d.b,'b');d.o.forEach(o=>{txt(o[0],'o');txt(o[1]||'','o')})}G.choose(s,(m+g+x)%d.o.length)}if(s.over)break;
  if(!s.op){s.pc=Math.max(s.pc,60);Object.values(s.g).forEach(q=>q.x=Math.max(q.x,5));
   const up=x%2===0;for(const k of LK){const l=s.f8.lv[k]+(up?1:-1);if(l<0||l>3)continue;const e=FA.est(s,k,l);txt(e.note,'note');if(![e.cost,e.tm,e.fw,e.a1,e.gap].every(Number.isFinite))bad.push(id+' est');txt(FA.setWhy(s,k,l),'fw');if(m%5===LK.indexOf(k)%5&&!FA.setWhy(s,k,l)){txt(FA.set(s,k,l),'set');add('set')}}
   if(!FA.marWhy(s)){txt(FA.setMar(s),'mar');add('mar')}
   if(m%9===2){const k=(s.o8.pol+1)%4;txt(OM.polWhy(s,k),'pw');if(!OM.polWhy(s,k)){txt(OM.setPol(s,k),'pol');add('pol')}}
   if(m%11===4)for(const[w,f]of[['askWhy','ask'],['backWhy','back']]){txt(OM[w](s),w);if(!OM[w](s)){txt(OM[f](s),f);add(f)}}
   if(m%13===5){const k=(s.o8.stT+1)%4;if(!OM.stWhy(s,k)){txt(OM.setSt(s,k),'st');add('st'+k)}}
   if(m%17===6){txt(OM.banWhy(s),'bw');if(!OM.banWhy(s)){txt(OM.setBan(s),'ban');add('ban')}}
   txt(OM.rationWhy(s),'rw');if(!OM.rationWhy(s)&&m%7===1){txt(OM.setRation(s),'ra');add('ration')}
   for(const r of OM.view(s).risk.slice(0,2)){txt(OM.aidWhy(s,r.id,2),'aw');if(!OM.aidWhy(s,r.id,1)&&m%8===3){txt(OM.aidF(s,r.id,1+m%3),'aid');add('aid')}}}
  FA.hint(s).forEach(t=>txt(t,'hint'));for(const v of[FA.view(s),OM.view(s)])txt(JSON.stringify(v).replace(/null/g,''),'view');
  G.step(s);const w9=OM.eff(s),f9=FA.eff(s);for(const e of[w9,f9])if(!Object.values(e).every(v=>typeof v==='object'||Number.isFinite(v)))bad.push(id+' eff');
  mx=Math.max(mx,Object.keys(s.o8.f).length);if(m===0&&mx)fam0=1;
  for(const i of IDS){const c=s.C[i];if(c.dead)continue;if(![c.gdp,c.pop,c.gr,c.st,c.ma].every(Number.isFinite)||c.pop<=0||Math.abs(s.dm.p[i].reduce((p,q)=>p+q,0)-1)>.002||s.dm.p[i].some(q=>!(q>=0))){bad.push('NaN '+i+' m'+m+' '+c.pop);break}}if(![s.pc,G.app(s),s.fund,G.bal(s)].every(Number.isFinite)){bad.push(id+' NaN eu m'+m);break}}
 if(s.over)add('over '+s.over.k);for(const h of s.news)txt((h.t||'')+' '+(h.b||''),'news');
 if(only||x%12===0){const v=FA.view(s),o=OM.view(s),p=PO.view(s);R.push([id,'m'+s.m,'fw',v0.fw,'>',v.fw,'creșe',v0.cov,'>',v.cov,'cer',v.dem,'q',v.q,'naș%',(v.tm*100).toFixed(1),'tfr',p0.tfr.toFixed(2),p.tfr.toFixed(2),'a1',v.a1,'gap',v.gap,'cost',v.cost0,v.cost,JSON.stringify(FA.eff(s)),'\n   gazdă',o.hostN,o.share,'fs',o.fs,'foamete max',mx,o.fam.map(f=>f.id+f.l+':'+f.d).join(),'risc',o.risk.slice(0,4).map(r=>r.id+r.fs).join(),'lume',o.world,JSON.stringify(OM.eff(s)),'kb',Math.round(JSON.stringify(s).length/1024)].join(' '))}
 }catch(e){bad.push(id+' '+e.stack.split('\n').slice(0,4).join(' '))}}
console.log(R.join('\n'));console.log(n,JSON.stringify(K));console.log('probleme',bad.length,[...new Set(bad)].slice(0,12));
