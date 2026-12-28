// jucător la întâmplare pentru sectoare, trezorerie, lanțuri: node t/ec1.mjs parte părți ani
import{createRequire}from'module';const O=createRequire(import.meta.url)('./engine.cjs'),{SC,TZ,Z}=O,[a,b,yr=8]=process.argv.slice(2).map(Number);let bad=0,ACT={},T={};const er=(...x)=>{bad++;if(bad<14)console.log(...x)};
const R=s=>{let x=s*7919+13;return()=>(x=(x*48271)%2147483647)/2147483647};
const num=(o,p,s)=>{for(const k in o){const v=o[k];if(typeof v==='number'&&!Number.isFinite(v))er('număr stricat',s.me,s.m,p+'.'+k,v);else if(v===undefined);else if(v&&typeof v==='object')num(v,p+'.'+k,s)}};
const txt=(t,w,s)=>{if(typeof t!=='string'||/undefined|NaN|\[object|null|Infinity/.test(t)||/[–—]/.test(t))er('text',w,s.me,s.m,t)};
O.IDS.forEach((id,n)=>{if(n%b!==a)return;const s=O.newGame(id,{seed:n+5,len:240}),r=R(n+1),P=L=>L[Math.floor(r()*L.length)];
 for(let m=0;m<yr*12&&!s.over;m++){for(let k=0;k<12;k++){const d=O.current(s);if(!d)break;txt(d.t,'titlu',s);txt(d.b,'corp',s);if(d.q.k==='gaze'||d.q.k==='fabr')ACT['card '+d.q.k]=(ACT['card '+d.q.k]||0)+1;txt(O.choose(s,Math.floor(r()*d.o.length))||'','răspuns',s)}if(s.over)break;
  if(r()<.55){const k=P(SC.KP),A=P(['inv','inv','ow','lim','re','lant','fill','ra','pipe','int','ext','tar','fmi','rep','print','stop','nego']);let t='';
   if(A==='inv')t=SC.invest(s,k,P(SC.INS),P(Object.keys(SC.IM)));if(A==='ow'&&r()<.5)t=SC.owDo(s,k,P(Object.keys(SC.OW)));if(A==='lim'){const L=SC.exL(s);if(L.length)t=SC.limit(s,P(L),P([0,1,2]))}if(A==='re')t=SC.research(s,P(Object.keys(SC.FAM)));if(A==='lant')t=SC.chainGo(s,P(Object.keys(SC.CH)));if(A==='fill')t=SC.fill(s,P(['gas','oil']));if(A==='ra')t=SC.setRa(s,P(Object.keys(SC.RA)));if(A==='pipe'){const L=SC.ppL(s);if(L.length){const o=P(L);t=SC.pipe(s,o.i,o.t)}}
   if(A==='int'||A==='ext')t=TZ.borrow(s,A,P(TZ.SIZE));if(A==='tar'){const L=TZ.lenders(s);if(L.length)t=TZ.borrow(s,'tar',P(TZ.SIZE),P(L).i)}if(A==='fmi')t=TZ.borrow(s,'fmi',2);if(A==='rep')t=TZ.repay(s,P([.25,.5,1,2]));if(A==='print'&&r()<.5)t=TZ.print(s,P([.5,1]));if(A==='stop'&&r()<.15)t=TZ.stopPay(s,P(Object.keys(TZ.DEFK)));if(A==='nego'&&s.tz.df)t=TZ.nego(s,P([.15,.3,.5]));
   txt(t,A,s);ACT[A]=(ACT[A]||0)+1}
  O.step(s);num(s.sx,'sx',s);num(s.tz,'tz',s);num(O.me(s),'me',s);
  if(m%12===5){for(const k of SC.KS)num(SC.sheet(s,k),'sheet.'+k,s);for(const c in SC.CH){const p=SC.plan(s,c);num(p,'plan.'+c,s);p.P.forEach(e=>txt(e.f.n+e.f.w,'plan',s))}SC.exL(s).forEach(k=>num(SC.exEf(s,k,1),'ex',s));num(SC.cust(s),'cust',s);const h=SC.KS.reduce((t,k)=>t+SC.share(s,k),0);if(Math.abs(h-100)>.01)er('sumă',h)}
  s.news.slice(0,8).forEach(q=>txt(q.t+q.b,'știre',s))}
 const c=O.me(s);T[s.over?.k||'gata']=(T[s.over?.k||'gata']||0)+1;if(c.gdp/c.gd0>4||c.gdp/c.gd0<.25)er('economie',id,(c.gdp/c.gd0).toFixed(2),'infl',c.inf.toFixed(1),s.m)});
console.log('probleme',bad,JSON.stringify(ACT),JSON.stringify(T));
