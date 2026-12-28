// Uniunea Europeană: bani, reguli, Consiliu, extindere, euro, ieșire
import type {War,GameState,Id,Nums,Dossier,EuState,Tally,Ev,Queued} from './types';
import {D,IDS,K3,BL,clamp,sum,hash,rnd,pick,nz,nf,M,pc,N,V,rel,addRel,near,key} from './base';
import {me,gd,app,news,mood,pay,earn,min,power,bal,atWar,unit,crit,dateOf,free,declare,LAWS} from './engine';
import {epNeed,epT,stepEUP,sgPot,sg} from './eup';
export * from './eup';
const S3=(x:string)=>new Set(x.split(' ').map(k=>K3[k]));
export const EUR0=S3('AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG'),EST=S3('BG CZ EE HR HU LT LV PL RO SI SK'),SUD=S3('IT GR ES MT CY'),AGR=S3('FR IE PL RO GR ES BG LT HU'),AGX=S3('BR AR AU NZ IN US UA TH PY UY');
const PRZ='LT GR IT LV LU NL SK MT EE BG AT RO FI HR DE PT SI FR CZ SE ES BE HU PL DK CY IE'.split(' ').map(k=>K3[k]);
export const CAND:Nums={MNE:78,ALB:62,MDA:48,UKR:46,SRB:48,MKD:42,BIH:22},CR:Nums={MNE:1.3,ALB:1.1,MDA:1,UKR:1,SRB:.35,MKD:.5,BIH:.35};
export const TC0=S3('GB CH NO IS LI JP KR CA VN SG NZ CL MX PE CO EC ZA TR UA GE MD RS AL ME MK BA XK MA TN EG JO IL KE');
const PW=['ctrlj','presa','supra','mand','ong'];
export const inEU=(s:GameState,i=s.me)=>s.bl.UE.includes(i);
export const mem=(s:GameState,f:(i:Id)=>any=()=>1)=>s.bl.UE.filter(i=>!s.C[i].dead&&f(i));
const avg=(s:GameState)=>{const L=mem(s);return sum(L,i=>s.C[i].gdp)/Math.max(.001,sum(L,i=>s.C[i].pop))};
const rich=(s:GameState,i:Id)=>clamp(Math.log(s.C[i].gdp/s.C[i].pop/avg(s))/.7,-1,1);
const eo=(s:GameState,i:Id)=>s.C[i].eo??(hash(i+'eo'+s.seed)-.5)*.5;
// ---------- starea ----------
export const eu=(s:GameState):EuState=>{if(s.eu)return s.eu;const e:EuState=s.eu={l:{},d:[],n:1,h:[],cd:{...CAND},sn:{RUS:{m:s.m+3,b:1}},tc:[],fz:{},bg:1,b0:0,r0:0,nx:s.m+1,eur:EUR0.has(s.me)?1:0};
 if(s.join?.b==='UE'){s.ju={p:s.join.p};s.join=null}delete e.cd[s.me];
 if(inEU(s)){const f=flow(s);e.b0=f.n;e.r0=f.r;const x=defE(s);if(x>3.05)e.edp={t:Math.max(3,+(x-.6).toFixed(1)),m:s.m+12}}else if(CAND[s.me]&&!s.ju&&!s.m)s.ju={p:CAND[s.me]*.5};return e};
// ---------- banii, în procente din PIB ----------
export const absr=(s:GameState)=>{const c=me(s);return clamp(.5+(s.eu?.kom==='ban'?.05:0)+c.ix.adm/200+(min(s,'fon').sk-55)*.004-Math.max(0,c.corr-35)*.004,.35,.97)};
export const susp=(s:GameState)=>inEU(s)&&mem(s).some(i=>i!==s.me&&atWar(s,s.me,i));
export const frz=(s:GameState)=>susp(s)?1:Math.min(.8,sum(Object.values(eu(s).fz)));
export function flow(s:GameState){const e=s.eu!,x=me(s).gdp/me(s).pop/avg(s),al=clamp(.4+6*Math.max(0,1-x),.4,4.2)*e.bg*(e.j!=null?clamp((s.m-e.j)/36,.15,1):1),ab=absr(s),fz=e.d?frz(s):0,r=al*ab*(1-fz),c=.85*e.bg;return{al,ab,fz,r,c,n:r-c}}
// cât s-a schimbat bugetul țării față de prima zi din cauza Uniunii
export const euRev=(s:GameState)=>{const e=eu(s);return(inEU(s)?flow(s).n:0)-e.b0};
export const euPot=(s:GameState)=>{const e=eu(s);return((inEU(s)?flow(s).r:0)-e.r0)*.12+sgPot(s)};
export const euY=(s:GameState)=>{const e=eu(s);return(e.ea!=null?-.9:0)+(e.eur&&!inEU(s)?1.2:0)};
export const eul=(s:GameState,k:string)=>{const e=s.eu;if(!e||!inEU(s))return 0;let t=0;for(const x in e.l)if(EL[x].e[k])t+=EL[x].e[k]*clamp((s.m-Math.max(e.l[x],e.j??-99)+1)/12,0,1);return t};
// ---------- dosarele ----------
const ruh=(s:GameState,i:Id)=>clamp(-rel(s,i,'RUS')/80,-.3,1),av=(s:GameState,T:Id)=>sum(mem(s),i=>rel(s,i,T))/mem(s).length;
/** Un dosar european: cum îl vede fiecare țară (f) și ce schimbă (e) */
interface EuLaw{n:string;d:string;f:(s:GameState,i:Id)=>number;e:Nums;g:Nums;rp?:number;u?:number;r?:Nums;mine?:number}
export const EL:Record<string,EuLaw>={
buget:{n:'Buget european mai mare',d:'Fiecare țară plătește cu 12% mai mult. Fondurile cresc la fel, iar cele mai sărace primesc grosul.',f:(s,i)=>.12-.85*rich(s,i),e:{},g:{fer:2,nat:-1},rp:24},
agri:{n:'Mai mulți bani pentru fermieri',d:'Plăți la hectar mai mari, luate din alte programe.',f:(s,i)=>(AGR.has(i)?.5:-.08)-.15*rich(s,i),e:{gr_fer:3,pr:-.05,cer:-1},g:{fer:6,ant:-1}},
co2:{n:'Limite mai stricte pentru emisii',d:'Uzinele și mașinile vechi plătesc mai mult.',f:(s,i)=>.32+.4*rich(s,i)-(EST.has(i)?.2:0),e:{med:5,pr:.12,g:-.04,gr_fer:-2,gr_tin:2},g:{tin:3,fer:-4,mun:-2}},
migr:{n:'Solicitanții de azil, împărțiți între țări',d:'Fiecare țară primește oameni sau plătește în locul lor.',f:(s,i)=>SUD.has(i)?.7:EST.has(i)?-.55:.18,e:{exp:.04,gr_nat:-3,gr_tin:1},g:{nat:-6,tin:2}},
apar:{n:'Fond comun pentru apărare',d:'Se cumpără împreună muniție, drone și radare.',f:(s,i)=>.08+.4*ruh(s,i)-(['IRL','AUT','MLT'].includes(i)?.55:0),e:{rd:6,exp:.06,cer:1},g:{nat:3,tin:-1}},
ener:{n:'Rețele electrice legate între ele',d:'Curentul ieftin trece granița. Producătorii locali au concurență.',f:(s,i)=>.22-(i==='FRA'?.5:0),e:{pr:-.15,g:.05,exp:.04},g:{mun:2,ant:2}},
digi:{n:'Reguli mai dure pentru platformele online',d:'Amenzi mari pentru companiile care ascund cum aleg ce vezi.',f:(s,i)=>['IRL','LUX','EST','SWE'].includes(i)?-.5:.24,e:{lib:1.5,g:-.02,gr_cla:1},g:{cla:2,ant:-2},r:{USA:-6}},
indu:{n:'Prioritate pentru produsele europene',d:'Banii publici cumpără întâi ce se face în Uniune.',f:(s,i)=>['FRA','ITA','ESP','BEL','GRC'].includes(i)?.55:['NLD','SWE','DNK','IRL','FIN','CZE','EST','LVA'].includes(i)?-.45:.1,e:{g:.06,pr:.08,cer:1},g:{ant:2,mun:2},r:{USA:-7,CHN:-9}},
locu:{n:'Fond european pentru locuințe',d:'Credite ieftine pentru blocuri cu chirii mici.',f:(s,i)=>.18-.45*rich(s,i),e:{soc:2,exp:.03,gr_tin:2},g:{tin:4,ant:-1}},
taxa:{n:'Impozit minim de 18% pe profit',d:'Nicio țară nu mai atrage firme cu taxe foarte mici.',u:1,f:(s,i)=>['IRL','HUN','BGR','CYP','MLT','EST','LTU','LUX'].includes(i)?-.4:.3+.15*rich(s,i),e:{rev:.25,g:-.05},g:{mun:3,ant:-4}},
veto:{n:'Fără veto în politica externă',d:'Sancțiunile și aderările s-ar vota de acum cu majoritate.',u:1,f:(s,i)=>.22+.2*rich(s,i)-(EST.has(i)?.25:0),e:{},g:{cla:2,nat:-6}}};
interface EuCase{n:(T:Id)=>string;d:(T:Id)=>string;f:(s:GameState,i:Id,T:Id)=>number;u?:number;mine?:number}
const DY:Record<string,EuCase>={
san:{n:T=>'Sancțiuni comune: '+N(T),d:()=>'Toate țările membre opresc o parte din comerț și îngheață conturi.',u:1,f:(s,i,T)=>-rel(s,i,T)/70-.12},
prel:{n:T=>'Prelungirea sancțiunilor: '+N(T),d:()=>'Se votează în fiecare an. Un singur vot împotrivă le oprește.',u:1,f:(s,i,T)=>-rel(s,i,T)/60+.2},
com:{n:T=>'Acord comercial cu '+N(T),d:()=>'Vămi mai mici pentru toată Uniunea.',f:(s,i,T)=>rel(s,i,T)/80+.2-(AGR.has(i)&&AGX.has(T)?.45:0)},
enl:{n:T=>'Aderare: '+N(T),d:T=>`${N(T)} ${V(T,'a terminat','au terminat')} negocierile. Mai trebuie semnătura tuturor.`,u:1,f:(s,i,T)=>.2+rel(s,i,T)/140-(T==='UKR'&&AGR.has(i)?.2:0)},
sge:{n:T=>'Schengen: intrarea pentru '+N(T),d:()=>'Granițe fără controale. Decizia cere acordul tuturor.',u:1,f:(s,i,T)=>.42+rel(s,i,T)/160},
sgm:{n:()=>'Intrarea ta în Schengen',d:()=>'Granițe fără controale. Fiecare țară membră te poate opri.',u:1,mine:1,f:(s,i)=>.42+rel(s,i,s.me)/160-Math.max(0,me(s).corr-45)*.02},
acc:{n:()=>'Aderarea ta',d:()=>'Ai terminat negocierile. Fiecare țară membră te poate opri.',u:1,mine:1,f:(s,i)=>.35+rel(s,i,s.me)/140},
def:{n:()=>'Măsuri pentru deficitul tău',d:()=>'Dacă trece, un sfert din fondurile tale se blochează. Tu nu votezi.',mine:-1,f:(s,i)=>.6+.35*rich(s,i)-rel(s,i,s.me)/170},
rol:{n:()=>'Fonduri blocate pentru statul de drept',d:()=>'Dacă trece, jumătate din fondurile tale se blochează. Tu nu votezi.',mine:-1,f:(s,i)=>.42+(58-me(s).lib)/70-rel(s,i,s.me)/150-(EST.has(i)?.12:0)}};
export const def=(d:Dossier):Pick<EuCase,'f'|'u'|'mine'>=>EL[d.k]||DY[d.k];
export const dn=(d:Dossier)=>EL[d.k]?EL[d.k].n:DY[d.k].n(d.T!);
export const dd=(d:Dossier)=>EL[d.k]?EL[d.k].d:DY[d.k].d(d.T!);
export const una=(s:GameState,d:Dossier)=>!!def(d).u&&!(eu(s).l.veto!=null&&['san','prel','enl','acc'].includes(d.k));
export const sc=(s:GameState,d:Dossier,i:Id)=>clamp(def(d).f(s,i,d.T!)+.5*eo(s,i)*(d.k==='def'||d.k==='rol'?-.4:1)+(hash(i+d.k+d.id+s.seed)-.5)*.3+(d.lb[i]||0)+(d.by===s.me&&prz(s)===s.me?.1:0),-1,1);
export const votes=(s:GameState,d:Dossier)=>!s.op&&inEU(s)&&!def(d).mine&&!susp(s);
// numărătoarea: 55% din țări și 65% din populație, sau nimeni împotrivă
export const tally=(s:GameState,d:Dossier,z?:any):Tally=>{const mine=votes(s,d),L=mem(s,i=>i!==s.me||mine||s.op&&!def(d).mine&&!susp(s)).map(i=>{if(i===s.me&&mine)return{i,x:0,v:d.v||0};const x=sc(s,d,i)+(z?nz(s)*.15:0);return{i,x,v:x>.08?1:x<-.08?-1:z&&x>0?1:0}});
 const P=sum(L,q=>s.C[q.i].pop),f=L.filter(q=>q.v>0),n=f.length,p=sum(f,q=>s.C[q.i].pop)/P,no=L.filter(q=>q.v<0).length,need=Math.ceil(L.length*.55),u=una(s,d);
 return{L,n,p,no,need,tot:L.length,u,ok:u?!no&&n>=L.length/2:n>=need&&(p>=.65||L.length-n<4)}};
export const prz=(s:GameState,m=s.m):Id|undefined=>{const h=Math.floor(m/6);for(let j=0;j<27;j++){const i=PRZ[(h+j)%27];if(inEU(s,i)&&!s.C[i].dead)return i}};
export const open=(s:GameState,k:string,T?:Id,by?:Id)=>{const e=eu(s),d:Dossier={id:e.n++,k,T,by:by||'',m:s.m+2,lb:{},tr:{},v:null};e.d.push(d);if(inEU(s)||DY[k]?.mine)news(s,'Pe masa Consiliului: '+dn(d),by===s.me?'Propunerea ta se votează peste două luni.':'Votul e peste două luni.',{me:1,ue:1});return d};
const dropSan=(s:GameState,T:Id)=>{for(const k of Object.keys(s.san))if(k.endsWith('>'+T)&&inEU(s,k.slice(0,3)))delete s.san[k]};
const apply=(s:GameState,d:Dossier)=>{const e=eu(s),T=d.T!,I=inEU(s);
 if(EL[d.k]){const l=EL[d.k];e.l[d.k]=s.m;if(d.k==='buget')e.bg=+(e.bg*1.12).toFixed(3);if(I)mood(s,l.g);for(const j in l.r||{})mem(s).forEach(i=>i!==j&&addRel(s,i,j,l.r![j]*(i===s.me?1:.5)))}
 if(d.k==='san'){e.sn[T]={m:s.m+12};const B=mem(s,i=>i!==s.me).sort((a,b)=>s.C[b].gdp-s.C[a].gdp).slice(0,4);if(I)B.push(s.me);B.forEach(i=>s.san[i+'>'+T]=1);mem(s).forEach(i=>addRel(s,i,T,-10))}
 if(d.k==='prel'&&e.sn[T])e.sn[T].m=s.m+12;
 if(d.k==='com'){e.tc.push(T);mem(s).forEach(i=>addRel(s,i,T,4));if(I){(s.tr[key(s.me,T)]??={}).com=s.m+1;s.cnt.deals++;mood(s,{ant:2,fer:AGX.has(T)?-4:-1})}}
 if(d.k==='enl'){s.bl.UE.push(T);delete e.cd[T];mem(s).forEach(i=>addRel(s,i,T,10))}
 if(d.k==='acc')enter(s);
 if(d.k==='sge'||d.k==='sgm'){const x=sg(s);if(!x.sg.includes(T))x.sg.push(T);if(T===s.me){mood(s,{tin:5,ant:5,cla:4});s.pc=clamp(s.pc+8);s.cnt.join=(s.cnt.join||0)+.5}}
 if(d.k==='def'){e.fz.def=.25;if(e.edp)e.edp.m=s.m+12}if(d.k==='rol')e.fz.rl=.5};
const refuse=(s:GameState,d:Dossier)=>{const e=eu(s),T=d.T!;if(d.k==='prel'){if(e.sn[T]?.b){if(T===s.me)me(s).pot+=.3;else s.C[T].gb=(s.C[T].gb||0)+.5}delete e.sn[T];dropSan(s,T);mem(s).forEach(i=>addRel(s,i,T,6))}
 if(d.k==='enl'&&e.cd[T]!=null)e.cd[T]=88;if(d.k==='acc'&&s.ju)s.ju.p=85;if(d.k==='def'&&e.edp)e.edp.m=s.m+12;if(d.k==='rol')s.cd.uerol=s.m+18};
export const resolve=(s:GameState,d:Dossier)=>{const e=eu(s),r=tally(s,d,1),mine=votes(s,d),P=r.ok&&epNeed(d)?epT(s,d,1):null,ok=r.ok&&(!P||P.ok);e.d=e.d.filter(x=>x!==d);let ex='';
 if(mine&&d.v){let solo=d.v<0&&r.u&&r.no===1;for(const q of r.L)if(q.i!==s.me&&Math.abs(q.x)>.3)addRel(s,s.me,q.i,Math.sign(q.x)===d.v?1.2:-1.2);if(solo)r.L.forEach(q=>q.v>0&&addRel(s,s.me,q.i,-3));if(solo)ex=' Doar tu ai fost împotrivă.'}
 if(mine&&d.ask){if(d.v===1){const x=gd(s)*.0008;earn(s,x,'adm','Vot negociat la Bruxelles');ex+=` Primești ${M(x)} pentru votul tău.`}else mem(s).forEach(i=>addRel(s,s.me,i,-3))}
 if(d.by===s.me&&ok){s.pc=clamp(s.pc+6);s.cnt.eup=(s.cnt.eup||0)+1}
 ok?apply(s,d):refuse(s,d);e.h.unshift({k:d.k,T:d.T,m:s.m,ok:ok?1:0,p:P?P.y:null,pt:P?P.t:null,n:r.n,t:r.tot,v:d.v});e.h.length=Math.min(e.h.length,12);
 const vis=mine||def(d).mine||d.T===s.me,big=d.k==='acc'||d.k==='enl'||d.k==='san'||def(d).mine||d.by===s.me,ph=P?` Parlamentul European: ${P.y} din ${P.t} pentru.`:'',how=r.u?(r.no?`${r.no===1?'Un vot':r.no+' voturi'} împotrivă, iar aici se cere acordul tuturor.`:'Nimeni nu s-a opus.'):`${r.n} din ${r.tot} țări, ${nf(r.p*100)}% din populație.`;
 if(vis||big||d.k==='prel'&&!ok)news(s,(ok?'Uniunea a aprobat: ':r.ok?'Parlamentul European a respins: ':'Consiliul a respins: ')+dn(d),how+ph+ex,{big:big?1:0,...(vis?{me:1}:{}),ue:1});return(ok?'A trecut. ':r.ok?'A picat în Parlamentul European. ':'A picat. ')+how+ph+ex};
// ---------- ce poate face jucătorul ----------
/** Numărul dosarului, uneori citit din pagină ca text */
type Ref=number|string;
export const PCOST=8;
export const propWhy=(s:GameState,k:string,T?:Id)=>{const e=eu(s);if(s.op)return'Doar guvernul poate propune.';if(!inEU(s))return'Doar țările membre pot propune.';if(susp(s))return'Dreptul tău de vot e suspendat.';if(e.out)return'Ai cerut deja ieșirea.';if(e.d.some(d=>d.k===k&&d.T==T))return'E deja pe masă.';if(e.d.some(d=>d.by===s.me))return'Ai deja o propunere pe masă.';
 if(EL[k]&&e.l[k]!=null&&!(EL[k].rp&&s.m-e.l[k]>=EL[k].rp))return EL[k].rp?'Aprobat recent.':'E deja în vigoare.';if(k==='com'){if(TC0.has(T!)||e.tc.includes(T!))return'Uniunea are deja un acord.';if(e.sn[T!])return'Uniunea îi aplică sancțiuni.'}if(k==='san'&&e.sn[T!])return'Sancțiunile comune sunt deja active.';
 if((s.cd['ue'+k+(T||'')]||0)>s.m)return'Mai încearcă din '+dateOf(s.cd['ue'+k+(T||'')])+'.';if(prz(s)!==s.me&&s.pc<PCOST)return`Ai nevoie de ${PCOST} capital politic.`;if(free(s)<1)return'Agenda e plină luna asta.';return''};
export const propose=(s:GameState,k:string,T?:Id)=>{const w=propWhy(s,k,T);if(w)return w;if(prz(s)!==s.me)s.pc-=PCOST;s.ag++;s.cd['ue'+k+(T||'')]=s.m+14;const d=open(s,k,T,s.me);d.v=1;return'Propunerea e pe masa Consiliului.'};
export const setV=(s:GameState,id:Ref,v:number|string)=>{const d=eu(s).d.find(x=>x.id==id);if(d&&votes(s,d))d.v=+v};
export const lobDir=(s:GameState,d:Dossier)=>def(d).mine||d.v||0;
export const lobP=(s:GameState,d:Dossier,i:Id)=>clamp(.42+(s.eu?.kom==='ext'?.08:0)+rel(s,s.me,i)/170+(min(s,'ext').sk-55)*.006+(prz(s)===s.me?.12:0)-(s.C[i].pop>40?.08:0),.08,.92);
export const lobby=(s:GameState,id:Ref,i:Id)=>{const d=eu(s).d.find(x=>x.id==id);if(!d)return'Votul s-a încheiat.';const z=lobDir(s,d);if(!z)return'Alege întâi cum votezi.';if(d.tr[i])return'Ai vorbit deja cu ei.';if(free(s)<1)return'Nu mai ai nicio săptămână liberă luna asta.';s.ag++;d.tr[i]=1;
 if(rnd(s)<lobP(s,d,i)){d.lb[i]=(d.lb[i]||0)+z*.42;addRel(s,s.me,i,1);return`${N(i)}: ${V(i,'te-a','te-au')} ascultat și ${V(i,'înclină','înclină')} spre tine.`}return`${N(i)}: discuție politicoasă, fără rezultat.`};
export const askP=(s:GameState,d:Dossier)=>{const v=d.v;d.v=1;const a=tally(s,d);d.v=-1;const b=tally(s,d);d.v=v;return clamp(.28+(a.ok&&!b.ok?.35:0)+(min(s,'ext').sk-55)*.006,.08,.85)};
export const ask=(s:GameState,id:Ref)=>{const d=eu(s).d.find(x=>x.id==id);if(!d||!votes(s,d)||d.asked)return'Nu se mai poate.';if(free(s)<1)return'Nu mai ai nicio săptămână liberă luna asta.';s.ag++;d.asked=1;if(rnd(s)<askP(s,d)){d.ask=1;d.v=1;return`S-au învoit: ${M(gd(s)*.0008)} dacă votezi pentru.`}mem(s).forEach(i=>addRel(s,s.me,i,-1));return'Au refuzat. Cererea ta a ajuns în presă.'};
export const ecr=(s:GameState):[string,boolean][]=>{const c=me(s),d=c.db/c.gdp*100,o=s.hist[Math.max(0,s.hist.length-13)]?.d??d;return[['Inflație sub 3%: '+pc(c.inf),c.inf<3],['Deficit de cel mult 3%: '+pc(Math.max(0,-bal(s))),-bal(s)<=3.05],['Datorie sub 60% sau în scădere: '+pc(d,0),d<60||s.hist.length>12&&d<o-.4]]};
export const goEuro=(s:GameState)=>{const e=eu(s);if(e.eur||e.em)return'Ești deja pe drum.';if(s.pc<10)return'Ai nevoie de 10 capital politic.';s.pc-=10;e.em={p:0};mood(s,{nat:-3,ant:2});news(s,`${N(s.me)} ${V(s.me,'începe','încep')} drumul spre euro`,'Doi ani cu toate condițiile îndeplinite.',{me:1,big:1});return'Drumul spre euro a început.'};
export const goOut=(s:GameState)=>{const e=eu(s);if(e.out)return'Ai cerut deja ieșirea.';if(s.pc<20)return'Ai nevoie de 20 capital politic.';s.pc-=20;e.out=s.m+24;e.em=null;mem(s).forEach(i=>addRel(s,s.me,i,-8));mood(s,{nat:9,tin:-9,ant:-9,cla:-6});me(s).imp-=.8;news(s,`${N(s.me)} ${V(s.me,'cere','cer')} ieșirea din Uniunea Europeană`,'Negocierile durează doi ani.',{me:1,big:1});return'Ai activat articolul 50. Ieșirea e peste 24 de luni.'};
export const back=(s:GameState)=>{const e=eu(s);if(!e.out)return'';if(s.pc<10)return'Ai nevoie de 10 capital politic.';s.pc-=10;e.out=null;mood(s,{nat:-9,tin:6,ant:5,cla:4});mem(s).forEach(i=>addRel(s,s.me,i,4));news(s,`${N(s.me)} ${V(s.me,'rămâne','rămân')} în Uniunea Europeană`,'Cererea de ieșire a fost retrasă.',{me:1,big:1});return'Cererea a fost retrasă.'};
export const exit=(s:GameState,deal:number)=>{const e=eu(s),c=me(s);s.bl.UE=s.bl.UE.filter(i=>i!==s.me);const M0=mem(s);M0.forEach(i=>addRel(s,s.me,i,deal?-8:-18));for(const T of e.tc)if(s.tr[key(s.me,T)])delete s.tr[key(s.me,T)].com;e.sg=sg(s).sg.filter(i=>i!==s.me);e.kom=null;Object.assign(e,{out:null,edp:null,em:null,fz:{},j:null});e.d=e.d.filter(d=>!def(d).mine&&d.by!==s.me);c.imp-=deal?1.5:3.2;c.pot-=.4;if('_shm' in s)s._shm=null;
 if(deal){pay(s,c.gdp*.006);M0.forEach(i=>(s.tr[key(s.me,i)]??={}).com=s.m+1)}mood(s,{nat:6,tin:-7,ant:deal?-5:-11,cla:-5});news(s,`${N(s.me)} ${V(s.me,'părăsește','părăsesc')} Uniunea Europeană`,deal?'Cu un acord comercial semnat în ultima noapte.':'Fără niciun acord. Camioanele așteaptă la graniță.',{me:1,big:1})};
export const enter=(s:GameState)=>{const e=eu(s);s.bl.UE.push(s.me);s.bl.UE.forEach((i:Id)=>addRel(s,s.me,i,22));mood(s,{all:8,nat:-4});me(s).pot+=.7;e.j=s.m;s.ju=null;for(const k in s.tr)if(s.tr[k].com&&k.includes(s.me))delete s.tr[k].com;for(const T of e.tc)(s.tr[key(s.me,T)]??={}).com=s.m+1;s.cnt.join=(s.cnt.join||0)+1;if('_shm' in s)s._shm=null;news(s,`${N(s.me)} ${V(s.me,'intră','intră')} în Uniunea Europeană`,'Steagul se ridică la ora prânzului.',{me:1,big:1})};
// ---------- reguli ----------
// apărarea în plus nu se pune la socoteală, până la 1,5% din PIB
export function defE(s:GameState){const c=me(s);return-bal(s)-clamp(c.sp.apa-c.sp0.apa,0,1.5)}
export const viol=(s:GameState)=>PW.some(k=>s.laws[k]!=null&&!s.law0[k])||me(s).lib<52;
const Q=(s:GameState,k:string,o:Partial<Queued>={})=>{if(!s.q.some(q=>q.k===k))s.q.push({k,...o})};
const rules=(s:GameState)=>{const e=eu(s),x=defE(s),c=me(s);
 if(!e.edp){if(s.m%6===0){e.dn=x>3.05?(e.dn||0)+1:0;if(e.dn>=2){e.dn=0;e.edp={t:Math.max(3,+(x-.6).toFixed(1)),m:s.m+12};news(s,'Comisia Europeană deschide procedura de deficit',`Ținta pentru anul viitor: ${pc(e.edp.t)} din PIB.`,{me:1,big:1,ue:1})}}}
 else if(s.m>=e.edp.m&&!e.d.some(d=>d.k==='def')){if(x<=3.05){e.edp=null;delete e.fz.def;s.pc=clamp(s.pc+6);mood(s,{ant:2,cla:1});news(s,'Procedura de deficit s-a închis','Ești din nou sub 3%.',{me:1,big:1,ue:1})}else if(x<=e.edp.t+.05){e.edp={t:Math.max(3,+(Math.min(x,e.edp.t)-.6).toFixed(1)),m:s.m+12};delete e.fz.def;news(s,'Comisia: ținta de deficit a fost atinsă',`Următoarea: ${pc(e.edp.t)} din PIB.`,{me:1,ue:1})}else Q(s,'uedef')}
 if(viol(s)){if(!e.fz.rl&&(s.cd.uerol||0)<=s.m&&!e.d.some(d=>d.k==='rol')&&rnd(s)<.25){s.cd.uerol=s.m+14;Q(s,'uerol')}}else if(e.fz.rl&&c.lib>=55){delete e.fz.rl;news(s,'Bruxelles-ul deblochează fondurile','Regulile statului de drept sunt din nou respectate.',{me:1,big:1,ue:1})}
 if(e.em){const L=ecr(s);e.em.p=clamp(e.em.p+(L.every(q=>q[1])?100/24:L.filter(q=>q[1]).length===2?-.5:-3));if(e.em.p>=99.9){e.em=null;e.eur=1;e.ea=s.m;c.pot+=.15;mood(s,{ant:5,cla:3,nat:-6,pen:-2});news(s,`${N(s.me)} ${V(s.me,'trece','trec')} la euro`,'La miezul nopții, primul bon arată mai mic. Primele plângeri, dimineața.',{me:1,big:1,ue:1})}}
 if(e.out&&s.m>=e.out)Q(s,'uedeal');if(s.m%6===0&&prz(s)===s.me){s.pc=clamp(s.pc+4);news(s,'Preiei președinția Consiliului','Șase luni în care propui dosare fără cost politic.',{me:1,big:1,ue:1})}};
// ---------- luna ----------
export const stepEU=(s:GameState)=>{const e=eu(s),I=inEU(s);sg(s);
 for(const T in CR){if(e.cd[T]==null)continue;if(inEU(s,T)||s.C[T].dead){delete e.cd[T];continue}if(T==='UKR'&&atWar(s,T)||s.C[T].pup)continue;e.cd[T]=clamp(e.cd[T]+CR[T]*(.5+rnd(s)));if(e.cd[T]>=100&&!e.d.some(d=>d.k==='enl'))open(s,'enl',T)}
 if(!I&&s.ju){const L=crit(s,'UE'),ok=L.filter(x=>x[1]).length/L.length;if(!e.d.some(d=>d.k==='acc'))s.ju.p=clamp(s.ju.p+(ok===1?2.9:ok>=.6?.8:-1.5));if(s.ju.p>=100&&!e.d.some(d=>d.k==='acc'))open(s,'acc',s.me)}
 for(const T in e.sn)if(s.m>=e.sn[T].m-2&&!e.d.some(d=>d.k==='prel'&&d.T===T)&&T!==''&&!s.C[T].dead)if(e.sn[T].b||!e.d.some(d=>d.k==='san'&&d.T===T))open(s,'prel',T);
 for(const d of e.d.slice())if(s.m>=d.m){if(def(d).mine==null&&I&&!s.op&&!susp(s)&&d.v==null)s.q.some((q:any)=>q.k==='uevot'&&q.d===d.id)||s.q.push({k:'uevot',d:d.id});else resolve(s,d)}
 for(const i of mem(s))if(i!==s.me&&s.C[i].el!=null&&s.C[i].el-s.m>46)s.C[i].eo=(rnd(s)-.5)*.6;
 const W=s.wars.filter((w:War)=>!w.lim&&w.a[0]!==s.me&&!inEU(s,w.a[0])&&!e.sn[w.a[0]]&&w.id>3&&av(s,w.a[0])<av(s,w.d[0])-12).map((w:War)=>w.a[0]);
 if(W.length&&rnd(s)<.12&&!e.d.some(d=>d.k==='san'))open(s,'san',W[0]);
 stepEUP(s);if(!I)return;rules(s);
 if(s.m>=e.nx&&e.d.filter(d=>def(d).mine==null).length<2){e.nx=s.m+4+Math.floor(rnd(s)*4);const P=Object.keys(EL).filter(k=>(e.l[k]==null||EL[k].rp&&s.m-e.l[k]>36)&&(s.cd['ue'+k]||0)<=s.m),C=['BRA','IND','AUS','IDN','THA','ARE','MYS','PHL','USA'].filter(T=>T!==s.me&&!e.tc.includes(T)&&!e.sn[T]&&!s.C[T].dead&&(s.cd['uecom'+T]||0)<=s.m&&av(s,T)>-5);
  const k=C.length&&rnd(s)<.25?'com':P.length?pick(s,P):C.length?'com':null;if(k){const T=k==='com'?pick(s,C):undefined;s.cd['ue'+k+(T||'')]=s.m+20;open(s,k,T,prz(s))}}};
// un stat membru e atacat: ceilalți îl pot ajuta
export const mutual=(s:GameState,w:War)=>{const A=w.a[0],T=w.d[0];if(!inEU(s,T)||inEU(s,A))return;for(const i of mem(s)){if(i===T||w.d.includes(i)||atWar(s,i)&&i!==s.me)continue;if(i===s.me){if(!s.q.some((q:any)=>q.k==='aliat'&&q.w===w.id))s.q.push({k:'ue427',w:w.id,id:T});continue}if((near(i,T)||power(s,i)>3)&&rnd(s)<clamp(.12+rel(s,i,T)/260-Math.max(0,rel(s,i,A))/110,.02,.5))w.d.push(i)}
 const e=eu(s);if(!e.sn[A]&&!e.d.some(d=>d.k==='san'&&d.T===A)){const d=open(s,'san',A);mem(s).forEach(i=>d.lb[i]=.5)}};
// ---------- decizii ----------
const cap=(n:number)=>'−'+n+' capital politic';
export const EVU:Record<string,Ev>={
uevot:(s,q)=>{const e=eu(s),d=e.d.find(x=>x.id===q.d);if(!d||!votes(s,d))return null;const u=una(s,d),go=(v:number)=>()=>{d.v=v;return resolve(s,d)};return{t:'Se votează: '+dn(d),b:dd(d),x:d.id,ai:((v:number)=>v>.08?0:v<-.08?1:2)(sc(s,d,s.me)),r:'ext',o:[['Votezi pentru','',go(1)],['Votezi împotrivă',u?'Votul tău singur oprește dosarul':'',go(-1)],['Te abții',u?'Nu blochezi nimic':'Se numără ca lipsă de sprijin',go(0)]]}},
uedef:s=>{const e=eu(s);if(!e.edp||!inEU(s))return null;const x=defE(s);return{t:'Ai ratat ținta de deficit',b:`Bruxelles-ul cerea ${pc(e.edp.t)} din PIB. Ai ${pc(x)}. Scrisoarea are patru pagini și niciun salut.`,r:'fin',a:{teh:0,dip:1},o:[['Tai cheltuielile acum','Toate domeniile scad cu 2%',()=>{const c=me(s);for(const k in c.sp)c.sp[k]*=.98;mood(s,{all:-1.5,bug:-3,ant:1});e.edp!.m=s.m+9;return'Primești încă nouă luni.'}],['Ceri votul Consiliului',cap(5),()=>{s.pc=clamp(s.pc-5);open(s,'def',s.me);return'Ai două luni ca să-ți găsești aliați.'}],['Nu răspunzi','Un sfert din fonduri se blochează',()=>{e.fz.def=.25;e.edp!.m=s.m+12;mood(s,{nat:4,ant:-3,fer:-3});return'Plățile s-au oprit în aceeași săptămână.'}]]}},
uerol:s=>{const e=eu(s);if(!viol(s)||!inEU(s))return null;const L=PW.filter(k=>s.laws[k]!=null&&!s.law0[k]);return{t:'Comisia se teme pentru statul de drept',b:L.length?`E vorba de: ${L.map(k=>LAWS.find(l=>l.id===k)!.n.toLowerCase()).join(', ')}. Urmează fondurile.`:'Raportul despre libertăți are, pentru prima dată, coperta roșie.',r:'ext',a:{dur:2},o:[[L.length?'Retragi legile':'Promiți reforme',cap(6),()=>{s.pc=clamp(s.pc-6);for(const k of L){delete s.laws[k];s.rep[k]=s.m}s.flags.lib=(s.flags.lib||0)+(L.length?1:6);mood(s,{tin:3,cla:3,nat:-4});return'Dosarul se închide fără vot.'}],['Te aperi în Consiliu','Votul e peste două luni',()=>{open(s,'rol',s.me);return'Ai două luni ca să-ți găsești aliați.'}],['„Nu e treaba lor”','O treime din fonduri se blochează',()=>{e.fz.rl=.35;mood(s,{nat:5,tin:-4,cla:-4,ant:-3});mem(s).forEach(i=>addRel(s,s.me,i,-3));return'Aplauze acasă. Conturile de la Bruxelles, înghețate.'}]]}},
uedeal:s=>{const e=eu(s);if(!e.out||!inEU(s))return null;return{t:'Ultima noapte de negocieri',b:'Mâine expiră cei doi ani. Pe masă sunt 1.200 de pagini și o cafea rece.',r:'ext',o:[['Ieși cu acord',M(gd(s)*.006)+', comerțul continuă',()=>{exit(s,1);return'Ai ieșit din Uniune, cu acord.'}],['Ieși fără acord','Nu plătești nimic, comerțul se rupe',()=>{exit(s,0);return'Ai ieșit din Uniune, fără acord.'}],['Rămâi',cap(10),()=>{s.pc=Math.max(10,s.pc);return back(s)}]]}},
ue427:(s,q,H)=>{const w=s.wars.find(x=>x.id===q.w);if(!w||w.a.includes(s.me)||w.d.includes(s.me))return null;const A=w.a[0],T=q.id,x=unit(s)*4;return{t:`Un stat din Uniune e atacat: ${N(T)}`,b:`Agresorul: ${N(A)}. Tratatul îți cere ajutor, dar nu spune de care.`,r:'apa',o:[['Trimiți trupe','Intri în război',()=>{w.d.push(s.me);addRel(s,s.me,A,-70);mem(s).forEach(i=>addRel(s,s.me,i,8));mood(s,{nat:3,tin:-6});return'Primele avioane au decolat.'}],['Trimiți arme și bani',M(x),()=>{pay(s,x);w.hd=(w.hd||0)+power(s,s.me)*.12;addRel(s,s.me,T,14);addRel(s,s.me,A,-14);return'Primul convoi a trecut granița.'}],['Trimiți un comunicat','',()=>{addRel(s,s.me,T,-18);mem(s).forEach(i=>addRel(s,s.me,i,-6));return'Comunicatul are două paragrafe.'}]]}}};
