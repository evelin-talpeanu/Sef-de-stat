// Șantierele țării: autostrăzi, căi ferate, porturi, centrale, spitale. Și curentul din priză
import {addPl} from './fam';
import {D,IDS,clamp,sum,hash,rnd,pick,nf,M,N,V,rel,addRel,near,devOf} from './base';
import {me,gd,news,mood,pay,earn,owe,min,atWar,U} from './engine';
import {raw,EN} from './res';
import {bon} from './stiin';
import AJ from './arm.json';
import type {GameState,Id,Nums,Ev,ConState,ConSite} from './types';
/** O lucrare: c mld. $ pe unitate, l loturi, t luni, f [domeniu, puncte], g grupuri, e TWh pe unitate, src sursa, eu fonduri europene */
interface Work{gr:string;n:string;u:string;un?:string;c:(s:GameState)=>number;l:number[];t:(n:number)=>number;eu?:number;ok?:(s:GameState)=>boolean;no?:string;g:Nums;d:string;m?:number;f?:string;w?:number;e?:number;src?:number;gz?:number}
const I=(AJ as unknown as {I:Record<Id,number[]>}).I,GDC=(s:GameState)=>me(s).gdp*1000/me(s).pop;
export {EN};
// [total drumuri, asfaltate, autostrăzi, estimat, cale ferată, mare viteză, mare viteză în lucru, reactoare, reactoare în lucru, MW nuclear, porturi]
export const net=(id:Id)=>I[id]||[0,0,0,1,0,0,0,0,0,0,0];
const q=(s:GameState)=>devOf(s.me)/100;
// c mld. $ pe unitate, l loturi, t luni, f [domeniu, puncte], g grupuri, e TWh pe unitate, src sursa
export const WK:Record<string,Work>={
aut:{gr:'dr',n:'Autostradă',u:'km',c:s=>.0045+.0112*q(s),l:[50,100,250],t:n=>24+n/9,eu:1,ok:s=>need(s.me)>40&&km(s,s.me).aut<need(s.me)*3,no:'Țara are deja destule sau e prea mică pentru autostrăzi.',g:{mun:2,ant:3,cla:2,fer:1},d:'Scurtează drumurile și aduce fabrici'},
dru:{gr:'dr',n:'Drumuri naționale refăcute',u:'km',c:s=>.0007+.0011*q(s),l:[200,500,1500],t:n=>12+n/110,eu:1,g:{fer:3,mun:2},d:'Ieftin, se simte repede la sate'},
cf:{gr:'dr',n:'Cale ferată modernizată',u:'km',c:s=>.002+.0065*q(s),l:[100,250,600],t:n=>26+n/18,eu:1,ok:s=>net(s.me)[4]>50,no:'Nu există o rețea de refăcut.',g:{mun:2,tin:2,cla:1},m:.25,d:'Marfa pleacă de pe șosele'},
hsr:{gr:'dr',n:'Linie de mare viteză',u:'km',c:s=>.014+.024*q(s),l:[150,300,600],t:n=>52+n/14,eu:1,ok:s=>D[s.me].ar>2e4&&me(s).pop>4,no:'Țara e prea mică pentru o astfel de linie.',g:{tin:4,cla:4},m:.4,d:'Trenuri cu peste 250 km/h'},
met:{gr:'dr',n:'Metrou',u:'km',c:s=>.05+.16*q(s),l:[5,10,25],t:n=>44+n*1.3,eu:1,ok:s=>me(s).pop>1.2,no:'Niciun oraș nu e destul de mare.',g:{tin:3,cla:4,mun:2},m:.3,d:'Orașul mare respiră'},
por:{gr:'dr',n:'Port extins',u:'terminal',un:'terminale',c:s=>.35+.5*q(s),l:[1,2,4],t:n=>30+n*3,ok:s=>net(s.me)[10]>0,no:'Țara nu are ieșire la un port mare.',g:{ant:4,mun:2},m:-.3,d:'Mai multe exporturi trec pe la tine'},
aer:{gr:'dr',n:'Aeroport internațional',u:'aeroport',un:'aeroporturi',c:s=>.35+1.1*q(s),l:[1,2],t:n=>36+n*4,g:{cla:3,ant:3},m:-.4,d:'Turiști, zboruri directe, investitori'},
tram:{gr:'tr',n:'Tramvai',u:'km',c:s=>.008+.022*q(s),l:[10,25,60],t:n=>22+n/3,eu:1,ok:s=>me(s).pop>.25,no:'Orașele sunt prea mici pentru tramvai.',g:{tin:2,mun:2,pen:1},m:.2,d:'Pe șine prin oraș, mai ieftin decât metroul'},
pie:{gr:'tr',n:'Străzi pietonale și piste',u:'km',c:s=>.0006+.0016*q(s),l:[50,150,400],t:n=>8+n/50,eu:1,g:{tin:3,pen:1,ant:-1},m:.25,d:'Drumul până la școală sau magazin se face pe jos'},
hal:{gr:'tr',n:'Halte rurale refăcute',u:'haltă',un:'halte',c:s=>.0012+.003*q(s),l:[20,60,150],t:n=>10+n/20,eu:1,ok:s=>net(s.me)[4]>50,no:'Nu există o rețea de cale ferată.',g:{fer:3,pen:1},d:'Trenul oprește din nou la sat'},
gan:{gr:'tr',n:'Gară de navetă',u:'gară',un:'gări de navetă',c:s=>.03+.09*q(s),l:[2,6,15],t:n=>20+n,eu:1,ok:s=>net(s.me)[4]>50,no:'Nu există o rețea de cale ferată.',g:{mun:2,tin:2,cla:1},m:.15,d:'Parcare, autobuze și tren la fiecare sfert de oră'},
gac:{gr:'tr',n:'Gară centrală nouă',u:'gară',un:'gări centrale',c:s=>.5+1.6*q(s),l:[1,2],t:n=>44+n*6,eu:1,ok:s=>net(s.me)[4]>300&&me(s).pop>2,no:'Rețeaua e prea mică pentru un nod central.',g:{cla:3,tin:2,mun:1},m:.15,d:'Toate liniile se leagă într-un singur loc'},
gaf:{gr:'tr',n:'Terminal de marfă tren-camion',u:'terminal',un:'terminale',c:s=>.08+.22*q(s),l:[1,3,6],t:n=>22+n*2,eu:1,ok:s=>net(s.me)[4]>50,no:'Nu există o rețea de cale ferată.',g:{ant:3,mun:1},m:.15,d:'Containerele trec de pe camion pe tren'},
aeg:{gr:'tr',n:'Aeroport regional',u:'aeroport',un:'aeroporturi',c:s=>.05+.16*q(s),l:[1,3],t:n=>26+n*3,g:{ant:1,fer:1,cla:1},m:-.2,d:'Un oraș mai mic primește zboruri'},
aek:{gr:'tr',n:'Aeroport de marfă',u:'terminal',un:'terminale',c:s=>.2+.45*q(s),l:[1,2],t:n=>28+n*4,ok:s=>gd(s)>8,no:'Economia e prea mică pentru un nod de marfă aeriană.',g:{ant:3},m:-.3,d:'Medicamente, piese și colete, zi și noapte'},
sol:{gr:'en',n:'Parc solar, 500 MW',u:'parc',un:'parcuri',c:()=>.4,l:[1,3,8],t:n=>11+n,e:.75,src:7,eu:1,g:{tin:2},m:.35,d:'Se ridică repede, produce ziua'},
win:{gr:'en',n:'Parc eolian, 500 MW',u:'parc',un:'parcuri',c:()=>.75,l:[1,3,8],t:n=>20+n,e:1.45,src:6,eu:1,g:{tin:2,fer:-1},m:.4,d:'Curent curat când bate vântul'},
gaz:{gr:'en',n:'Centrală pe gaze, 850 MW',u:'centrală',un:'centrale',c:()=>.95,l:[1,2,4],t:n=>28+n*2,e:5,src:2,g:{ant:2,mun:1},m:-.6,gz:.95,d:'Curent la orice oră, dar arde gaze'},
crb:{gr:'en',n:'Centrală pe cărbune, 600 MW',u:'centrală',un:'centrale',c:()=>1.35,l:[1,2,4],t:n=>42+n*2,e:3.6,src:1,g:{mun:3,tin:-4},m:-1.7,d:'Locuri de muncă și fum'},
hid:{gr:'en',n:'Hidrocentrală, 400 MW',u:'centrală',un:'centrale',c:()=>1.15,l:[1,2],t:n=>62+n*4,e:1.4,src:5,ok:s=>(raw(s.me).e?.[5]||0)>.3,no:'Nu există râuri potrivite.',g:{fer:-1,mun:2},m:.1,d:'Durează mult, ține un secol'},
nuc:{gr:'en',n:'Reactor nuclear, 1.100 MW',u:'reactor',un:'reactoare',c:()=>9.2,l:[1,2],t:n=>98+n*6,e:8.6,src:4,ok:s=>net(s.me)[7]>0||devOf(s.me)>42&&gd(s)>90,no:'Cere o economie și o autoritate nucleară mai puternice.',g:{ant:2,tin:-1,cla:1},m:.5,d:'Scump și lent, apoi 60 de ani de curent'},
spi:{gr:'oa',n:'Spital regional',u:'spital',un:'spitale',c:s=>.12+.65*q(s),l:[1,3,8],t:n=>34+n,eu:1,f:'san',w:1.7,g:{pen:4,mun:2,bug:1},d:'Paturi noi și aparate care merg'},
sco:{gr:'oa',n:'Campus școlar',u:'campus',un:'campusuri',c:s=>.012+.05*q(s),l:[10,30,80],t:n=>20+n/8,eu:1,f:'edu',w:.13,g:{tin:3,cla:2,bug:1},d:'Școală, ateliere și cămin în același loc'},
cre:{gr:'oa',n:'Creșă și grădiniță',u:'mie de locuri',un:'mii de locuri',c:s=>.006+.03*q(s),l:[2,10,40],t:n=>15+n/6,eu:1,f:'soc',w:.12,g:{cla:3,tin:2,mun:2},d:'Copiii mici au unde să stea cât lucrează părinții'},
loc:{gr:'oa',n:'Locuințe publice',u:'mii de locuințe',un:'mii de locuințe',c:s=>.03+.12*q(s),l:[5,20,60],t:n=>22+n/5,f:'soc',w:.22,g:{tin:5,mun:4,ant:-1},d:'Chirii mici pentru cine nu-și permite altfel'},
iri:{gr:'oa',n:'Irigații',u:'mii de hectare',un:'mii de hectare',c:s=>.003+.004*q(s),l:[50,150,400],t:n=>18+n/30,eu:1,ok:s=>D[s.me].ar>3000,no:'Nu e destul teren agricol.',g:{fer:7},d:'Recolta nu mai depinde doar de ploaie'}};
export const GRP:Record<string,string>={dr:'Drumuri și transport',tr:'Orașe, gări și marfă',en:'Energie',oa:'Pentru oameni'};
// lucrări începute înaintea ta
const INH:Record<Id,[string,number,number,string][]>={ROU:[['aut',220,17,'A7, tronsoanele Focșani, Bacău și Pașcani'],['aut',92,32,'A1, Sibiu și Pitești']],POL:[['aut',320,26,'S19, S7 și S11'],['nuc',1,108,'Prima centrală nucleară']],BGR:[['aut',95,34,'Hemus']],HUN:[['nuc',2,84,'Paks 2']],UKR:[],SRB:[['aut',110,22,'Coridorul Moravei']],EGY:[],GRC:[['aut',75,20,'BOAK, Creta']],CZE:[['aut',120,28,'D3, D11 și D35']],HRV:[['aut',35,20,'A5 și A7']],ITA:[],GBR:[],MAR:[['hsr',430,40,'Al Boraq, spre Marrakech']],IND:[],KEN:[],MDA:[['dru',200,14,'Drumul spre Ungheni']]};
export const zc=(s:GameState):ConState=>{if(!s.con){s.con={L:[],d:{},w:{},e:{},id:0,up:0,m0:s.m};if(s.m<2){const n=net(s.me);for(const[k,v,t,nm]of INH[s.me]||[])s.con.L.push({id:++s.con.id,k,q:v,t,T:t+18,d:0,c:0,n:nm,inh:1});if(n[8]&&!(INH[s.me]||[]).some(x=>x[0]==='nuc'))s.con.L.push({id:++s.con.id,k:'nuc',q:Math.min(8,n[8]),t:44,T:90,d:0,c:0,inh:1,n:'Reactoarele în lucru'});if(n[6]&&!(INH[s.me]||[]).some(x=>x[0]==='hsr'))s.con.L.push({id:++s.con.id,k:'hsr',q:Math.round(n[6]*.6),t:52,T:80,d:0,c:0,inh:1,n:'Liniile în lucru'})}}return s.con};
export const done=(s:GameState,k:string)=>zc(s).d[k]||0;
const grow=(s:GameState,id:Id)=>id===s.me?0:s.m/12*clamp(D[id].gr,0,6)*.0045;
export const km=(s:GameState,id:Id)=>{const n=net(id),mine=id===s.me;return{aut:Math.round(n[2]*(1+grow(s,id)))+(mine?done(s,'aut'):zc(s).w[id]||0),rd:n[0],pv:n[1],cf:n[4],cfm:mine?done(s,'cf'):0,hsr:Math.round(n[5]+(mine?done(s,'hsr'):Math.min(n[6],n[6]*s.m/84))),nk:n[7]+(mine?done(s,'nuc'):Math.floor(Math.min(n[8],n[8]*s.m/96))),por:n[10]+(mine?done(s,'por'):0),est:n[3]}};
// câte autostrăzi au țările bogate și dense, la aceeași suprafață și populație
export const need=(id:Id)=>1.7*Math.sqrt(D[id].ar*D[id].pop);
export const pkm=(s:GameState)=>{const x=need(s.me)*.05;return x<15||gd(s)<15?0:Math.min(600,Math.max(20,Math.round(x/10)*10))};
export const lots=(s:GameState,k:string)=>{const g=gd(s),L=WK[k].l,f=g>8e3?10:g>2500?4:g<25&&L[0]>4?.4:1;return L.map(x=>Math.max(1,Math.round(x*f)))};
export const euS=(s:GameState,k:string)=>!!(WK[k].eu&&U.inEU(s)&&GDC(s)<36000);
export const cost=(s:GameState,k:string,n:number)=>WK[k].c(s)*n*(1+(me(s).corr-30)*.002);
export const own=(s:GameState,k:string,n:number)=>cost(s,k,n)*(euS(s,k)?.55:1);
export const time=(s:GameState,k:string,n:number)=>Math.round(WK[k].t(n/(lots(s,k)[0]/WK[k].l[0]))*(1.3-me(s).ix.adm*.006));
export const MAXC=6;
export const can=(s:GameState,k:string)=>WK[k].ok&&!WK[k].ok(s)?WK[k].no!:'';
export const start=(s:GameState,k:string,n:number)=>{const z=zc(s),w=can(s,k);n=+n;if(w)return w;if(!lots(s,k).includes(n))return'Alege una dintre mărimi.';if(z.L.filter(x=>!x.inh).length>=MAXC)return'Ai deja șase șantiere mari deschise.';const c=own(s,k,n),t=time(s,k,n);if(c>gd(s)*.05)return'E mai mult decât poate duce bugetul țării.';if(s.fund<c*.1)return`Avansul e ${M(c*.1)}. Fondul are ${M(s.fund)}.`;pay(s,c*.1,DM[WK[k].gr==='en'?'en':k]||'inf',WK[k].n);const nr=(z.nr??={});nr[k]=(nr[k]||0)+1;z.L.push({id:++z.id,k,q:n,t,T:t,d:0,c:c*.9/t,eu:euS(s,k)?1:0});me(s).imp+=Math.min(.35,c/gd(s)*9);mood(s,{ant:2,mun:1});if(k==='crb')for(const i of IDS)if(U.inEU(s,i)&&i!==s.me&&U.inEU(s))addRel(s,s.me,i,-2);news(s,`Șantier nou: ${nm(k,n)}`,`${M(c)} de la buget${euS(s,k)?', restul din fonduri europene':''}. Gata peste ${t} luni.`,{me:1});return`Lucrările încep: ${nm(k,n)}.`};
export const nm=(k:string,n:number)=>{const w=WK[k],a=w.n[0].toLowerCase()+w.n.slice(1);return w.u==='km'||w.u===w.un?`${nf(n,0)} ${w.u}${w.u==='km'?' de ':', '}${k==='dru'?'drumuri naționale':a}`:`${n===1?'':n+' × '}${a}`};
export const stopC=(s:GameState,id:number|string)=>{const z=zc(s),i=z.L.findIndex(x=>x.id==id);if(i<0)return'';const x=z.L[i];z.L.splice(i,1);mood(s,{ant:-3,mun:-3});news(s,`Șantier abandonat: ${nm(x.k,x.q-x.d)}`,'Gardul rămâne, muncitorii pleacă.',{me:1});return'Șantierul s-a închis.'};
export const upk=(s:GameState)=>s.con?s.con.up/gd(s)*100:0;
const addIx=(s:GameState,k:string,v:number)=>{const c=me(s);c.ixb??={};c.ixb[k]=clamp((c.ixb[k]||0)+v,-40,40)};
const open=(s:GameState,x:ConSite,n:number,last:number)=>{const z=zc(s),c=me(s),w=WK[x.k],g=gd(s),v=w.c(s)*n;z.d[x.k]=(z.d[x.k]||0)+n;if(x.k==='cre')addPl(s,n*1000);z.up+=v*.011;c.gdp+=Math.min(g*.004,v*.05);
 const f=need(s.me);switch(x.k){case'aut':addIx(s,'inf',n/f*24);break;case'dru':addIx(s,'inf',n/(net(s.me)[0]*.02+900)*2.6);break;case'cf':addIx(s,'inf',n/(net(s.me)[4]+600)*9);break;case'hsr':addIx(s,'inf',n/f*20);break;case'met':addIx(s,'inf',n/(8+c.pop*1.6)*3);break;case'tram':addIx(s,'inf',n/(15+c.pop*4)*2.4);break;case'gan':case'gac':case'gaf':case'aeg':case'aek':case'hal':addIx(s,'inf',Math.min(1.2,v/g*70));break;case'por':case'aer':c.pot=Math.min(9,c.pot+Math.min(.09,v/g*7));addIx(s,'inf',Math.min(1.5,v/g*120));break;case'iri':c.pot=Math.min(9,c.pot+Math.min(.06,v/g*6));break}
 if(w.f)addIx(s,w.f,Math.min(5,w.w!*n/Math.pow(Math.max(.3,c.pop/8),.9)));if(w.m)addIx(s,'med',w.m*Math.min(3,.4+n/w.l[0]*.6));if(w.e)z.e[w.src!]=(z.e[w.src!]||0)+w.e*n;if(w.gz)c.x0+=n*w.gz*.22/g*100;
 if(last)mood(s,Object.fromEntries(Object.entries(w.g).map(([k,q])=>[k,q*(.6+Math.min(1,v/g*60))])))};
// ---------- curentul electric, TWh pe an ----------
export const elec=(s:GameState)=>{const e=raw(s.me).e,z=zc(s),c=me(s),y=(s.m-z.m0)/12;const g=[0,1,2,3,4,5,6,7,8].map(i=>i?(e?.[i]||0)+(z.e[i]||0):0);if(!e)return null;const g0=sum(e.slice(1,9)),d0=Math.max(.05,g0+(e[9]||0)),gg=Math.max(0,Math.pow(c.gdp/c.gd0,.5)-1),d=d0*(1+Math.min(.5,gg*.38))*(1-bon(s,'en')*.006);const pr=(d-d0)*.62;g[6]+=pr*.45;g[7]+=pr*.55;const G=sum(g);return{g,G,d,n:d-G,n0:(e[9]||0)/d0*100,p:(d-G)/d*100,y:e[0],pr}};
const DM:Record<string,string>={en:'cer',spi:'san',sco:'edu',uni:'edu',lab:'cer',ind:'cer',loc:'soc',iri:'cer'};
export const stepC=(s:GameState)=>{const z=zc(s),c=me(s);
 for(const x of z.L.slice()){const w=WK[x.k];x.t--;owe(s,x.c,DM[w.gr==='en'?'en':x.k]||'inf',w.n);const p=1-Math.max(0,x.t)/x.T;
  if(x.t>4&&!x.inh&&rnd(s)<.006+c.corr*.00022+(60-c.ix.adm)*.0001){const e=2+Math.floor(rnd(s)*4);x.t+=e;x.T+=e;x.dl=(x.dl||0)+e;if(x.dl>=6&&!x.ev&&!s.op&&!s.q.length&&(s.cd.sant||0)<=s.m){x.ev=1;s.cd.sant=s.m+10;s.q.push({k:'sant',id:x.id})}else news(s,`${w.n}: întârziere de ${e} luni`,pick(s,['Un concurent a contestat licitația.','Arheologii au găsit ceva și nu se grăbesc.','Lipsesc muncitori.','Exproprierile s-au blocat la tribunal.']),{me:1})}
  if(w.u==='km'&&x.t>0&&p>.45){const d=Math.round(x.q*Math.min(.75,Math.floor((p-.45)/.55*4)/4))-x.d;if(d>0){open(s,x,d,0);x.d+=d;if(x.k==='aut')news(s,`S-au deschis ${d} km de autostradă`,`Țara are acum ${nf(km(s,s.me).aut,0)} km.`,{me:1})}}
  if(x.t<=0){const d=x.q-x.d;open(s,x,d,1);z.L.splice(z.L.indexOf(x),1);s.cnt.con=(s.cnt.con||0)+1;const k=km(s,s.me);news(s,`Gata: ${x.n||nm(x.k,x.q)}`,x.k==='aut'?`Țara are acum ${nf(k.aut,0)} km de autostradă.`:x.k==='hsr'?`Rețeaua rapidă ajunge la ${nf(k.hsr,0)} km.`:w.e?`Încă ${nf(w.e*x.q,1)} TWh pe an în rețea.`:s.op?'Premierul a tăiat panglica pe ploaie.':'Ai tăiat panglica pe ploaie, dar ai tăiat-o.',{me:1,big:1})}}
 const E=elec(s);if(E){const o=Math.max(0,E.p-Math.max(6,E.n0+4));if(o>0)c.inf+=Math.min(.05,o*.0022);if(o>5&&(s.cd.pana||0)<=s.m&&rnd(s)<.08){s.cd.pana=s.m+22;mood(s,{all:-1.5,ant:-3});news(s,'Pene de curent în trei regiuni',`${nf(E.p,0)}% din curent vine din import, iar vecinii nu mai au de dat.`,{me:1})}if(E.n<0)owe(s,E.n*.018/12,'cer','Export de curent')}
 // și alții construiesc
 if(rnd(s)<.05){const L=IDS.filter(i=>i!==s.me&&!s.C[i].dead&&D[i].gdp>40&&D[i].gr>1.5&&(near(i,s.me)||D[i].gdp>500)&&net(i)[2]>0);if(L.length){const i=pick(s,L),n=Math.max(12,Math.round(net(i)[2]*(.004+rnd(s)*.02)));z.w[i]=(z.w[i]||0)+n;news(s,`${N(i)} ${V(i,'deschide','deschid')} încă ${n} km de autostradă`,`Rețeaua ajunge la ${nf(km(s,i).aut,0)} km.`,{c:i})}}
};
export const EVC:Record<string,Ev>={sant:(s,q)=>{const x=zc(s).L.find(x=>x.id===q.id);if(!x)return null;const e=x.c*x.T*.12;return{t:`Constructorul cere bani în plus`,b:`${WK[x.k].n}: lucrarea are deja ${x.dl} luni întârziere. Firma spune că la prețul vechi nu mai poate continua.`,r:'eco',a:{pop:0,dur:1},o:[['Plătești diferența',`${M(e)}, dar ține termenul`,()=>{pay(s,e);x.t=Math.max(2,x.t-3);mood(s,{ant:2,cla:-1});return'Utilajele au pornit a doua zi.'}],['Le aplici penalizări','Pot munci mai încet',()=>{if(rnd(s)<.5+(me(s).ix.adm-50)*.006){earn(s,e*.35);return'Au plătit și au adus încă o echipă.'}x.t+=5;x.T+=5;return'S-au mutat la tribunal. Încă cinci luni.'}],['Reziliezi și refaci licitația','Mai târziu cu un an, mai curat',()=>{x.t+=11;x.T+=11;x.dl=0;me(s).corr=clamp(me(s).corr-1);mood(s,{mun:-2,cla:1});return'Dosarul pleacă iar la licitație.'}]]}}};
