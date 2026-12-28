// t/w8.mjs a b luni : știința și spațiul, toate țările, toate acțiunile
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const {ST,SPA,D}=G,IDS=Object.keys(D),[,,a,b,mo,only]=process.argv;
const bad=[],K={},R=[],add=k=>K[k]=(K[k]||0)+1;let n=0;
const txt=(t,w)=>{if(typeof t!=='string'||/undefined|NaN|\[object|Infinity|null|—|–/.test(t))bad.push(w+' TEXT '+t)};
const L=only?only.split(',').map(i=>IDS.indexOf(i)):IDS.map((_,i)=>i).filter(i=>i%b==a);
for(const x of L){const id=IDS[x];try{const s=G.newGame(id,{seed:x+11,ori:'lib',len:0,hard:0});n++;let fi={};
 for(let m=0;m<+mo&&!s.over;m++){let d,g=0;while(!s.over&&(d=G.current(s))&&g++<30){const k=s.q[0]?.k||'';if(/^st|^sp/.test(k)){add('c '+k);txt(d.t,'t');txt(d.b,'b');d.o.forEach(o=>{txt(o[0],'o');txt(o[1]||'','o')})}G.choose(s,(m+g+x)%d.o.length)}if(s.over)break;
  if(s.op){if(ST.start(s,'ebat')!=='Asta decide guvernul.')bad.push(id+' op');}else{s.pc=Math.max(s.pc,60);s.g&&Object.values(s.g).forEach(q=>q.x=Math.max(q.x,5));
  const v=ST.view(s);if(![v.pts,v.rank,v.done].every(Number.isFinite))bad.push(id+' view');
  if(v.run.length<3&&v.next.length){const c=v.next.slice().sort((p,q)=>ST.TE[p].c-ST.TE[q].c);const k=c[(m)%Math.min(2,c.length)];const sh=ST.shWith(s,k);if(sh.length&&m%3==0){txt(ST.share(s,k,sh[0]),'share');add('comun')}else{txt(ST.start(s,k),'start')}}
  if(m%7===3)for(const k of Object.keys(ST.TE)){txt(ST.startWhy(s,k),'why');txt(ST.needs(s,k),'needs');const o=ST.licOf(s,k);if(o.length&&m%14===3){txt(ST.buyLic(s,k,o[0].i),'lic');add('lic');break}}
  if(m===5)txt(ST.setLv(s,3),'lv');if(m===40&&v.run[0])txt(ST.stop(s,v.run[0].k),'stop');
  if(m===2)for(const p of ['USA','CHN'])if(!SPA.joinWhy(s,p)){txt(SPA.join(s,p),'join');add('join '+p);break}
  for(const l of[3,2,1])if(s.sp7.lv<l&&!SPA.lvWhy(s,l)){txt(SPA.setLv(s,l),'slv');break}
  for(const k in SPA.SA)if(m%4===1){const w=SPA.launchWhy(s,k);txt(w,'lw');if(!w&&s.sp7.sat[k]<4)txt(SPA.launch(s,k),'la')}
  if(m>3)s.fund=Math.max(s.fund,G.gd(s)*.004);
  for(const k of['baz','om','son'])for(const q of SPA.SITES){const w=SPA.misWhy(s,k,q.k);txt(w,'mw');if(!w&&!(k==='son'&&s.sp7.sv[q.k]?.includes(s.me))&&!(k==='om'&&s.sp7.om[id]!=null)&&!(k==='baz'&&s.sp7.b.filter(b=>b.o===id).length>1)){txt(SPA.mission(s,k,q.k),'mis');add('mis '+k);break}}
  for(const B of s.sp7.b.filter(b=>b.o===id))for(const k of['ene','loc','met','ghe','lab','hel']){const w=SPA.buildWhy(s,B.id,k);txt(w,'bw');if(!w){txt(SPA.build(s,B.id,k),'build');add('mod '+k);break}}
  if(s.sp7.he>30)txt(SPA.sellHe(s,20),'he'),add('he')}
  txt(JSON.stringify(SPA.view(s)).replace(/null/g,''),'sview');
  G.step(s);for(const k of['efuz','saselen','sheliu'])if(ST.known(s,k)&&!fi[k])fi[k]=(2027+s.m/12).toFixed(1);if(s.sp7.om[id]!=null&&!fi.om)fi.om=(2027+s.m/12).toFixed(1);if(s.sp7.bz[id]!=null&&!fi.bz)fi.bz=(2027+s.m/12).toFixed(1);
  for(const e of[ST.eff(s),SPA.eff(s)])if(!Object.values(e).every(v=>typeof v==='object'||Number.isFinite(v)))bad.push(id+' eff');
  for(const i of IDS){const c=s.C[i];if(![c.gdp,c.pop,c.gr,c.st,c.ma].every(Number.isFinite)){bad.push('NaN '+i);break}}if(![s.pc,G.app(s),s.fund,G.bal(s)].every(Number.isFinite)){bad.push(id+' NaN eu m'+m);break}}
 if(s.over)add('over '+s.over.k);for(const h of s.news)txt((h.t||'')+' '+(h.b||''),'news');for(const h of s.sp7.log)txt(h.t,'log');
 if(only||x%12===0){const e=ST.eff(s),q=SPA.eff(s);R.push([id,'m'+s.m,'teh',Object.values(s.st7.t).filter(Boolean).length+'+'+Object.values(s.st7.t).filter(v=>!v).length,'pts',ST.pts(s).toFixed(1),'g',e.g,'rev',e.rev,'sp g',q.g,'exp',q.exp,JSON.stringify(fi),'USA',Object.keys(s.st7.w.USA).length,s.sp7.om.USA,s.sp7.bz.USA,'CHN',Object.keys(s.st7.w.CHN).length,s.sp7.om.CHN,s.sp7.bz.CHN].join(' '))}
 }catch(e){bad.push(id+' '+e.stack.split('\n').slice(0,4).join(' '))}}
console.log(R.join('\n'));console.log(n,JSON.stringify(K));console.log('probleme',bad.length,[...new Set(bad)].slice(0,10));
