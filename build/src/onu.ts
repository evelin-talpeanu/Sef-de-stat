// Consiliul de Securitate: cinci membri permanenți cu veto, zece aleși pe doi ani, rezoluții
import type {GameState,Id,Month,Nums,TalkRec,UnState,UnRes,UnGrp} from './types';
// s.un={e:{țară: luna până la care are loc},c candidatura ta {g,rv,x,m0},r rezoluții {id,k,T,by,m,v,lb},h ultimele hotărâri,n,sn:{țară:{m}},cd:{}}
// Componența din 2027 e cea reală: aleșii din iunie 2025 și din iunie 2026
import {IDS,K3,D,BL,clamp,sum,rnd,nz,nf,N,V,rel,addRel,why,near,dateOf} from './base';
import * as G from './engine';
import * as A from './ai';
import * as C from './criza';
export const P5=['CN','FR','RU','GB','US'].map(k=>K3[k]);
const E0:Record<Id,number>={BHR:12,COL:12,COD:12,LVA:12,LBR:12,AUT:24,KGZ:24,PRT:24,TTO:24,ZWE:24};
const set=(t:string)=>new Set(t.split(' ').map(k=>K3[k]).filter(Boolean));
const EE=set('AL AM AZ BY BA BG HR CZ EE GE HU LV LT MD ME MK PL RO RU RS SK SI UA'),WE=set('AD AU AT BE CA DK FI FR DE GR IS IE IL IT LI LU MT MC NL NZ NO PT SM ES SE CH TR GB US'),AF=new Set(BL.UA.m),NOT=set('TW XK PS');
export const GN:Record<string,string>={EE:'Europa de Est',WE:'Europa de Vest și alții',AF:'Africa',LA:'America Latină și Caraibe',AS:'Asia și Pacific'};
export const grp=(i:Id):UnGrp|null=>NOT.has(i)?null:EE.has(i)?'EE':WE.has(i)?'WE':AF.has(i)?'AF':D[i].r==='lat'?'LA':'AS';
// locurile care se dau la fiecare alegere: anii cu soț și anii fără soț au împărțiri diferite
const seats=(m:Month):Record<string,number>=>(2027+Math.round(m/12))%2?{WE:2,AF:1,AS:1,LA:1}:{AF:2,AS:1,LA:1,EE:1};
export const nextT=(s:{m:Month})=>{const y=Math.floor(s.m/12);return(s.m%12<5?y+1:y+2)*12};
export const ensure=(s:GameState):UnState=>s.un??={e:Object.fromEntries(Object.entries(E0).map(([i,m])=>[i,Math.max(m,s.m-s.m%12+m)])),c:null,r:[],h:[],n:1,sn:{},cd:{}};
export const mem=(s:GameState)=>[...P5.filter(i=>!s.C[i].dead),...Object.keys(ensure(s).e).filter(i=>s.un!.e[i]>s.m&&s.un!.e[i]-24<=s.m&&!s.C[i].dead)];
export const isM=(s:GameState,i=s.me)=>mem(s).includes(i),isP=(i:Id)=>P5.includes(i);
const tk=(s:GameState,i:Id)=>s.tk?.[i]||{} as Partial<TalkRec>;
// ---------- candidatura ----------
export const candWhy=(s:GameState)=>{const u=ensure(s),g=grp(s.me);if(s.op)return'Asta decide guvernul.';if(!g)return'Țara ta nu e membră ONU cu drepturi depline.';if(isP(s.me))return'Ai loc permanent și drept de veto.';if(isM(s))return`Ai loc până în ${dateOf(u.e[s.me]-1)}. Regula nu permite realegerea imediată.`;if(u.e[s.me]>s.m)return`Ai câștigat locul. Mandatul începe în ${dateOf(u.e[s.me]-24)}.`;if(u.c)return'Candidatura e depusă.';const t=nextT(s);if(!seats(t)[g])return`La alegerile din ${dateOf(t-7)} nu se dă un loc pentru grupul tău: ${GN[g]}.`;if(s.pc<8)return'Ai nevoie de 8 capital politic.';return''};
export const cand=(s:GameState)=>{const w=candWhy(s);if(w)return w;const u=ensure(s),g=grp(s.me),t=nextT(s),n=seats(t)[g!];s.pc-=8;const L=IDS.filter(i=>i!==s.me&&grp(i)===g&&!isP(i)&&!u.e[i]&&!s.C[i].dead&&s.C[i].st>35).sort((a,b)=>s.C[b].gdp*(.4+rnd(s))-s.C[a].gdp*(.4+rnd(s)));u.c={g:g!,x:0,m0:s.m,rv:rnd(s)<.72&&L.length?L[0]:null,t};G.news(s,`${N(s.me)} ${V(s.me,'candidează','candidează')} pentru Consiliul de Securitate`,`${u.c!.rv?`Contracandidat: ${N(u.c!.rv)}.`:n>1?'Grupul are două locuri și încă nu s-a anunțat nimeni altcineva.':'Deocamdată, niciun contracandidat.'} Votul e în ${dateOf(t-7)}.`,{me:1,big:1});return'Candidatura a fost depusă.'};
const pro=(s:GameState,i:Id)=>{const u=s.un!,t=tk(s,i);if(t.vot!>s.m)return 1;const a=rel(s,s.me,i)+(G.min(s,'ext').sk-50)*.25+u.c!.x*6+(G.same(s,s.me,i,['UE','ASEAN','GCC','MERC','UA'])?14:0);return u.c!.rv?(a-rel(s,u.c!.rv,i)-(G.same(s,u.c!.rv,i,['UE','ASEAN','GCC','MERC','UA'])?14:0))/45:(a+38)/45};
export const poll=(s:GameState)=>{const L=IDS.filter(i=>i!==s.me&&grp(i)&&!s.C[i].dead);let y=1;for(const i of L)if(pro(s,i)>0)y++;return{y,n:L.length+1,p:y/(L.length+1)}};
export const campW=(s:GameState)=>{if(!s.un?.c)return'Nu ai o candidatură.';if(s.done.unc===s.m)return'Ai făcut campanie luna aceasta.';if(G.free(s)<1)return'Agenda e plină luna asta.';return''};
export const camp=(s:GameState)=>{const w=campW(s);if(w)return w;s.done.unc=s.m;s.ag++;s.un!.c!.x+=1/(1+s.un!.c!.x*.25);const p=poll(s);return`Diplomații tăi au numărat din nou: ${p.y} din ${p.n} ar vota cu tine.`};
const elect=(s:GameState)=>{const u=s.un!,t=nextT({m:s.m-1}),S=seats(t),won:Id[]=[];for(const g in S){let n=S[g];if(u.c&&u.c.g===g){const L=IDS.filter(i=>i!==s.me&&grp(i)&&!s.C[i].dead);let y=1;for(const i of L)if(pro(s,i)+nz(s)*.35>0)y++;const T=L.length+1,ok=y/T>(u.c.rv?.5:.6),need=Math.ceil(T*2/3),x=u.c.rv;u.c=null;if(ok){u.e[s.me]=t+24;won.push(s.me);n--;G.mood(s,{nat:3,cla:3});s.pc=clamp(s.pc+8);s.cnt.un=(s.cnt.un||0)+1}else if(x&&n>0&&!u.e[x]){u.e[x]=t+24;won.push(x);n--}G.news(s,ok?`Ai câștigat un loc în Consiliul de Securitate`:`Ai pierdut votul pentru Consiliul de Securitate`,`${y} de voturi din ${T}. ${ok?y>=need?`Pragul era ${need}.`:`Pragul de ${need} a fost atins abia după mai multe tururi.`:x?`${N(x)} ${V(x,'primește','primesc')} locul.`:`Pragul era ${need}.`} ${ok?`Mandatul începe în ${dateOf(t)}.`:''}`.trim(),{me:1,big:1})}
  for(;n>0;n--){const L=IDS.filter(i=>i!==s.me&&grp(i)===g&&!isP(i)&&!u.e[i]&&!s.C[i].dead&&s.C[i].st>30),W=L.map(i=>Math.pow(s.C[i].gdp,.3)*(.3+s.C[i].st/100));if(!L.length)break;let r=rnd(s)*sum(W),k=0;while(k<L.length-1&&(r-=W[k])>=0)k++;u.e[L[k]]=t+24;won.push(L[k])}}
 if(!won.includes(s.me))G.news(s,'Cinci locuri noi în Consiliul de Securitate',`Din ${dateOf(t)}: ${won.map(N).join(', ')}.`,{big:0})};
// ---------- rezoluții ----------
type ResRef=Pick<UnRes,'k'|'T'>;
const war=(s:GameState,r:ResRef)=>s.wars.find(w=>w.id===r.T);
interface ResKind{n:(s:GameState,r:ResRef)=>string;d:string;ok:(s:GameState,T:Id|number)=>unknown;f:(s:GameState,i:Id,r:ResRef)=>number;y:(s:GameState,r:UnRes)=>string;vs:(s:GameState,r:ResRef)=>(Id|null|undefined)[]}
export const RZ:Record<string,ResKind>={
 foc:{n:(s,r)=>{const w=war(s,r);return w?`Încetarea focului: ${N(w.a[0])} și ${N(w.d[0])}`:'Încetarea focului'},d:'Poate opri luptele pentru patru luni',ok:(s,T)=>s.wars.some(w=>w.id===T&&!w.tru),
  f:(s,i,r)=>{const w=war(s,r);if(!w)return 0;const a=w.a[0],b=w.d[0];if(w.a.includes(i))return-2;if(w.d.includes(i))return w.f<-30?-.6:1;return .3+(rel(s,i,b)-rel(s,i,a))*.009-(G.allies(s,i).has(a)?.7:0)},
  y:(s,r)=>{const w=war(s,r);if(!w)return'';for(const z of['xa','xd']as const)w[z]=clamp(w[z]+4);if(rnd(s)<.55){w.tru=4;return'Armele tac pentru patru luni.'}return'Luptele continuă, deși hotărârea e obligatorie.'},vs:(s,r)=>[war(s,r)?.a[0],war(s,r)?.d[0]]},
 san:{n:(s,r)=>`Sancțiuni ONU: ${N(r.T as Id)}`,d:'Un an, obligatorii pentru toate statele',ok:(s,T)=>!s.un!.sn[T]&&!s.C[T].dead,
  f:(s,i,r)=>i===r.T?-2:-.12-rel(s,i,r.T as Id)*.013-(G.allies(s,i).has(r.T as Id)?1:0)+(s.wars.some(w=>w.a[0]===r.T&&rel(s,i,w.d[0])>20)?.35:0),
  y:(s,r)=>{s.un!.sn[r.T]={m:s.m+12};if(r.T!==s.me)A.log(s,r.T as Id,'Sancțiuni ONU','Consiliul de Securitate le-a votat pentru un an.');return'Sunt obligatorii pentru toate statele, timp de un an.'},vs:(s,r)=>[r.T as Id,null]},
 cal:{n:(s,r)=>{const c=C.get(s,r.T);return c?`Chemare la calm: ${N(c.a)} și ${N(c.b)}`:'Chemare la calm'},d:'Coboară criza cu o treaptă și o ține pe loc trei luni',ok:(s,T)=>!!C.get(s,T),
  f:(s,i,r)=>{const c=C.get(s,r.T);if(!c)return 0;const z=C.sideOf(c,i);if(z)return C.ratio(s,c,z)>1.5?-.7:.9;return .45-Math.abs(rel(s,i,c.a)-rel(s,i,c.b))*.002-(G.allies(s,i).has(c.a)&&C.ratio(s,c,'a')>1.5?.75:0)},
  y:(s,r)=>{const c=C.get(s,r.T);if(!c)return'';c.un=s.m+3;c.lv=Math.max(0,c.lv-1);c.h.push({m:s.m,i:null,t:'Consiliul de Securitate cere calm'});return'Criza coboară o treaptă. Trei luni nimeni nu mai poate urca.'},vs:(s,r)=>{const c=C.get(s,r.T);return[c?.a,c?.b]}},
 mis:{n:(s,r)=>`Misiune de pace: ${N(r.T as Id)}`,d:'Stabilitatea de acolo crește',ok:(s,T)=>!s.C[T].dead&&s.C[T].st<45,
  f:(s,i,r)=>i===r.T?.7:.4+rel(s,i,r.T as Id)*.004-(isP(i)?.1:0)-(rel(s,i,r.T as Id)<-45?.5:0),
  y:(s,r)=>{s.C[r.T].st=clamp(s.C[r.T].st+9);if(r.T!==s.me)A.log(s,r.T as Id,'Misiune de pace ONU','Stabilitatea a crescut după sosirea trupelor.');return'Primele trupe ajung în câteva săptămâni.'},vs:(s,r)=>[null,r.T as Id]}};
export const nm=(s:GameState,r:ResRef)=>RZ[r.k].n(s,r);
const sc=(s:GameState,i:Id,r:UnRes)=>{let x=RZ[r.k].f(s,i,r)+(r.lb?.[i]||0);const[a,b]=RZ[r.k].vs(s,r),t=tk(s,i);if(t.vot!>s.m){if(r.by===s.me||b===s.me)x+=.55;if(a===s.me)x-=.8}if(r.by===i)x+=.6;return x};
export const stance=(s:GameState,i:Id,r:UnRes)=>{const x=sc(s,i,r);return x>.12?1:x<(isP(i)?-.5:-.25)?-1:0};
// dacă nu votezi, țara ta se opune singură unei rezoluții îndreptate împotriva ei
export const autoNo=(s:GameState,r:UnRes)=>r.v==null&&RZ[r.k].vs(s,r)[0]===s.me;
export const myV=(s:GameState,r:UnRes)=>r.v??(autoNo(s,r)?-1:0);
export const tally=(s:GameState,r:UnRes,z?:number)=>{const L=mem(s).map(i=>i===s.me&&!s.op?{i,v:myV(s,r),me:1}:{i,v:z?((x:number)=>x>.12?1:x<(isP(i)?-.5:-.25)?-1:0)(sc(s,i,r)+nz(s)*.16):stance(s,i,r)}),y=L.filter(q=>q.v>0).length,vt=L.filter(q=>q.v<0&&isP(q.i)).map(q=>q.i);return{L,y,vt,ok:y>=9&&!vt.length}};
export const live=(s:GameState,r:UnRes)=>RZ[r.k].ok(s,r.T);
const open=(s:GameState,k:string,T:Id|number,by:Id)=>{const u=ensure(s),r:UnRes={id:u.n++,k,T,by,m:s.m+1,lb:{},v:null};u.r.push(r);u.cd[k+T]=s.m+(k==='mis'?30:9);return r};
// ce poți aduce tu în Consiliu: membrii orice, ceilalți doar cazurile în care sunt parte
export const props=(s:GameState)=>{if(s.op||!grp(s.me))return[];const u=ensure(s),I=isM(s),L:{k:string;T:Id|number;n:string;d:string}[]=[],p=(k:string,T:Id|number,mine?:boolean)=>{if((I||mine)&&(u.cd[k+T]||0)<=s.m&&RZ[k].ok(s,T)&&!u.r.some(r=>r.k===k&&r.T===T))L.push({k,T,n:nm(s,{k,T}),d:RZ[k].d})};
 for(const c of C.list(s))p('cal',c.id,c.a===s.me||c.b===s.me);for(const w of s.wars){p('foc',w.id,w.d.includes(s.me));if(w.a[0]!==s.me&&!w.tru)p('san',w.a[0],w.d.includes(s.me))}if(I)for(const i of IDS.filter(i=>i!==s.me&&!s.C[i].dead&&s.C[i].st<28).sort((a,b)=>s.C[a].st-s.C[b].st).slice(0,3))p('mis',i);return L};
export const file=(s:GameState,k:string,T:Id|number)=>{if(s.op)return'Asta decide guvernul.';if(!props(s).some(p=>p.k===k&&String(p.T)===String(T)))return'Cazul nu mai poate fi adus acum.';if(G.free(s)<1)return'Agenda e plină luna asta.';if(['foc','cal'].includes(k))T=+T;s.ag++;const r=open(s,k,T,s.me);if(isM(s))r.v=1;return`Votul e în ${dateOf(r.m)}.`};
export const vote=(s:GameState,id:number|string,v:number|string)=>{const r=s.un!.r.find(r=>r.id==id);if(r&&isM(s))r.v=+v};
export const lobW=(s:GameState,r:UnRes,i:Id)=>{if(s.op)return'Asta decide guvernul.';if(r.lt?.[i])return'Ai vorbit deja cu ei.';if(G.free(s)<1)return'Agenda e plină luna asta.';return''};
export const lobby=(s:GameState,id:number|string,i:Id,z:number)=>{const r=s.un!.r.find(r=>r.id==id);if(!r)return'Votul a trecut.';const w=lobW(s,r,i);if(w)return w;s.ag++;(r.lt??={})[i]=1;const p=clamp(.38+rel(s,s.me,i)*.007+(G.min(s,'ext').sk-50)*.006,.05,.9);if(rnd(s)<p){r.lb[i]=(r.lb[i]||0)+.45*z;return`${N(i)}: au promis că mai analizează. Poziția lor s-a mișcat.`}return`${N(i)}: poziția rămâne aceeași.`};
const resolve=(s:GameState,r:UnRes)=>{const u=s.un!,n=nm(s,r),[a,b]=RZ[r.k].vs(s,r),me=isM(s)&&!s.op;if(me&&autoNo(s,r)){r.v=-1;G.news(s,'Ambasadorul tău votează împotrivă','Nu ai dat o instrucțiune, iar rezoluția era îndreptată împotriva țării tale.',{me:1})}const t=tally(s,r,1);u.r=u.r.filter(x=>x!==r);let e='';if(t.ok)e=RZ[r.k].y(s,r);
 if(me&&r.v!=null){const w=why('Votul tău la ONU');if(r.v){if(a&&a!==s.me&&!s.C[a].dead)addRel(s,s.me,a,-5*r.v);if(b&&b!==s.me&&!s.C[b].dead)addRel(s,s.me,b,5*r.v)}if(r.v<0&&isP(s.me)&&t.y>=9)for(const q of t.L)if(q.v>0&&q.i!==s.me)addRel(s,s.me,q.i,-2);
  for(const[x,z]of[[a,-1],[b,1],[r.by,1]]as[Id|null|undefined,number][]){const T=x&&x!==s.me&&s.tk?.[x];if((T as TalkRec|undefined)?.dat!>s.m&&r.v===-z){why('Ai promis un vot la ONU și ai votat altfel');addRel(s,s.me,x!,-13);(T as TalkRec).dat=0;G.news(s,`Promisiune încălcată la ONU: ${N(x!)}`,'Le promiseseși sprijin la vot.',{me:1,c:x!});break}}why(w)}
 u.h.unshift({m:s.m,t:n,ok:t.ok?1:0,y:t.y,vt:t.vt,v:me?r.v??0:null,L:t.L.map(q=>q.i+(q.v>0?'+':q.v<0?'-':'0'))});if(u.h.length>12)u.h.length=12;
 const mn=me||r.by===s.me||a===s.me||b===s.me;const o={big:mn||r.k==='san'&&t.ok||t.vt.length&&s.C[(a||b)!]?.gdp>300?1:0,me:mn?1:0,c:a&&a!==s.me?a:b&&b!==s.me?b:undefined};
 if(mn||t.ok||t.vt.length)G.news(s,`ONU, ${t.ok?'rezoluție adoptată':t.vt.length?`veto: ${t.vt.map(N).join(', ')}`:'rezoluție respinsă'}`,`${n}. ${nf(t.y)} voturi pentru din ${t.L.length}${t.ok?'. '+e:t.vt.length?'.':', era nevoie de 9.'}`,o)};
// ---------- luna ----------
export const step=(s:GameState)=>{const u=ensure(s);for(const i in u.e)if(u.e[i]<=s.m||s.C[i].dead){if(i===s.me)G.news(s,'Mandatul în Consiliul de Securitate s-a încheiat','Locul merge la altă țară din grup.',{me:1});delete u.e[i]}
 for(const i in u.sn)if(u.sn[i].m<=s.m){delete u.sn[i];if(i===s.me||near(i,s.me))G.news(s,`Sancțiunile ONU au expirat: ${N(i)}`,'',{c:i===s.me?undefined:i,me:i===s.me?1:0})}
 if(s.m%12===5)elect(s);
 for(const r of u.r.slice()){if(!live(s,r)){u.r=u.r.filter(x=>x!==r);continue}if(s.m>=r.m)resolve(s,r)}
 for(const k in u.cd)if(u.cd[k]<=s.m)delete u.cd[k];
 if(u.r.length>=2)return;
 const M=mem(s).filter(i=>i!==s.me),by=(k:string,T:Id|number)=>{const L=M.map((i):[Id,number]=>[i,RZ[k].f(s,i,{k,T})]).sort((a,b)=>b[1]-a[1]);return L[0]?.[1]>.25?L[0][0]:null},go=(k:string,T:Id|number,p:number)=>{if((u.cd[k+T]||0)>s.m||!RZ[k].ok(s,T)||u.r.some(r=>r.k===k&&r.T===T)||rnd(s)>p*(isM(s)&&!s.op?2.2:1.3))return 0;const b=by(k,T);if(!b)return 0;const r=open(s,k,T,b),v=RZ[k].vs(s,r);if(isM(s)&&!s.op||v.includes(s.me))G.news(s,`Pe masa Consiliului de Securitate: ${nm(s,r)}`,`Propusă de ${N(b)}. Votul e în ${dateOf(r.m)}.`,{me:1,c:b});return 1};
 for(const w of s.wars)if(!w.tru&&(go('foc',w.id,.07)||s.m-w.m0>3&&go('san',w.a[0],.025)))return;
 for(const c of C.list(s))if(c.lv>=2&&go('cal',c.id,.14))return;
 if(rnd(s)<.05){const L=IDS.filter(i=>!s.C[i].dead&&s.C[i].st<24);if(L.length)go('mis',L[Math.floor(rnd(s)*L.length)],1)}};
export const need=(s:GameState)=>s.op||!isM(s)?[]:ensure(s).r.filter(r=>r.v==null&&live(s,r));
