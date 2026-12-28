// Lumea: blocuri, relații, nume, formatare
import D from './world.json';
import type {GameState,Id,Pair,Bloc,Nums} from './types';
export {D};
/** Orice are generator de numere: starea întreagă sau doar rs */
type Rng={rs:number};
export const IDS:Id[]=Object.keys(D),K3:Record<string,Id>=Object.fromEntries(IDS.map(i=>[D[i].k,i]));
const t3=(s:string):Id[]=>s.split(' ').map(k=>K3[k]).filter(Boolean);
export const clamp=(x:number,a=0,b=100)=>Math.max(a,Math.min(b,x)),sum=<T=number>(a:T[],f:(x:T)=>number=x=>x as number)=>a.reduce((t,x)=>t+f(x),0);
export const hash=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0)/2**32};
export const rnd=(s:Rng)=>{s.rs=(s.rs+0x6D2B79F5)|0;let t=Math.imul(s.rs^s.rs>>>15,1|s.rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const pick=<T>(s:Rng,a:readonly T[])=>a[Math.floor(rnd(s)*a.length)],nz=(s:Rng)=>rnd(s)+rnd(s)-1;
export const LUNI=['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
export const dateOf=(m:number)=>LUNI[((m%12)+12)%12]+' '+(2027+Math.floor(m/12));
export const nf=(x:number,d=0)=>{const[a,b]=Math.abs(x).toFixed(d).split('.');const n=a.replace(/\B(?=(\d{3})+$)/g,'.')+(b?','+b:'');return(x<0&&+x.toFixed(d)!==0?'−':'')+n};
export const M=(x:number)=>{const a=Math.abs(x);return a>=100?nf(x)+' mld. $':a>=1?nf(x,1)+' mld. $':a>=.0995?nf(x*1000)+' mil. $':nf(x*1000,1)+' mil. $'};
export const pc=(x:number,d=1)=>nf(x,d)+'%',sg=(x:number,d=1)=>(x>0?'+':'')+nf(x,d);
export const devOf=(id:Id)=>clamp((Math.log10(D[id].gdp*1000/Math.max(.01,D[id].pop))-2.7)/2.3*78+13,8,94);
export const N=(id:Id)=>D[id].n,V=(id:Id,a:string,b:string)=>D[id].pl?b:a;
export const BL:Record<string,Bloc>={UE:{n:'Uniunea Europeană',m:t3('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'),b:42},
NATO:{n:'NATO',m:t3('US CA GB FR DE IT ES PT BE NL LU DK NO IS PL CZ HU SK SI HR RO BG GR TR AL ME MK EE LV LT FI SE'),b:36,ally:1},
BRICS:{n:'BRICS',m:t3('BR RU IN CN ZA EG ET IR AE ID'),b:16},
ASEAN:{n:'ASEAN',m:t3('ID MY PH SG TH VN BN KH LA MM TL'),b:28},
OTSC:{n:'OTSC',m:t3('RU BY KZ KG TJ'),b:42,ally:1},
GCC:{n:'Consiliul Golfului',m:t3('SA AE QA KW BH OM'),b:42,ally:1},
LA:{n:'Liga Arabă',m:t3('DZ BH KM DJ EG IQ JO KW LB LY MR MA OM PS QA SA SO SD SY TN AE YE'),b:24},
UA:{n:'Uniunea Africană',m:t3('DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'),b:12},
MERC:{n:'Mercosur',m:t3('AR BR PY UY BO'),b:28},
G7:{n:'G7',m:t3('US CA GB FR DE IT JP'),b:26}};
export const NUKE=new Set(t3('US RU CN FR GB IN PK IL KP'));
export const key=(a:Id,b:Id)=>a<b?a+b:b+a;
const P0:Nums={};for(const x of`RU UA -100,IL IR -98,US IR -88,IN PK -78,CN TW -82,KP KR -80,KP US -78,KP JP -72,AM AZ -35,GR TR -28,RS XK -80,AF PK -72,SD AE -60,ET ER -62,ET EG -42,DZ MA -68,SA IR -34,VE GY -60,US CU -66,US VE -20,US CN -38,US RU -46,CN IN -24,CN JP -36,CN PH -42,CN VN -8,CN AU -8,RW CD -78,BI RW -55,IL LB -66,IL SY -45,IL TR -48,IL PS -82,CY TR -62,TH KH -58,BY PL -58,BY UA -62,BY LT -55,BY LV -48,RU KP 72,RU BY 88,RU CN 58,RU IR 48,RU CU 45,RU NI 40,RU VE 40,RU ML 46,RU BF 46,RU NE 44,RU CF 46,RU RS 34,RU SY 0,RU IN 40,RU VN 38,RU SK 4,RU HU -8,RU GE -42,RU MD -58,RU PL -78,RU LT -76,RU LV -74,RU EE -76,RU FI -68,RU SE -60,RU NO -52,RU DK -58,RU GB -74,RU DE -58,RU FR -56,RU RO -60,RU CZ -60,RU NL -60,RU BE -48,RU IT -42,RU ES -42,RU PT -42,RU GR -34,RU BG -22,RU CA -58,RU AU -48,RU JP -48,RU KR -30,RU TR 12,RU KZ 38,RU AZ -6,RU AM 6,RU EG 24,RU DZ 48,RU ZA 26,RU SA 18,RU AE 22,RU BR 18,RU TW -45,CN PK 72,CN KP 58,CN IR 38,CN BY 45,CN CU 40,CN KH 58,CN LA 56,CN MM 40,CN RS 38,CN US -38,CN KR -4,CN LT -38,CN HU 14,US IL 78,US JP 74,US KR 70,US GB 72,US CA 26,US MX 14,US AU 72,US NZ 55,US TW 62,US PH 52,US SA 52,US AE 54,US QA 50,US JO 50,US KW 50,US BH 52,US EG 38,US UA 26,US PL 64,US RO 48,US IN 26,US AR 52,US CO 38,US SV 48,US BR -4,US ZA -38,US DK 14,US NG 12,US KE 34,US PK 26,US SY 14,US TR 28,UA GB 78,UA PL 60,UA LT 74,UA LV 70,UA EE 74,UA DE 66,UA FR 64,UA NL 66,UA DK 74,UA NO 66,UA SE 70,UA FI 68,UA CZ 48,UA RO 52,UA MD 62,UA IT 50,UA ES 48,UA CA 64,UA JP 46,UA HU -4,UA SK -8,UA IR -60,UA KP -76,UA CN -14,UA TR 28,RO MD 82,RO HU 24,RO US 48,RO UA 52,RO FR 60,RO PL 62,RO BG 58,RO RS 24,GR CY 84,TR AZ 84,TR PK 60,TR QA 62,TR LY 44,TR SY 48,SA PK 66,SA YE 30,SA EG 40,IN IL 48,IN BD -6,IN CN -24,IN FR 48,IN JP 48,JP KR 24,JP AU 58,KR AU 48,FR MA 38,FR DZ -28,FR ML -52,FR BF -54,FR NE -52,GB IE 60,GB AU 74,GB CA 74,GB NZ 72,GB AR -18,AU NZ 86,AR BR 14,BR CO 14,CO VE -24,CL BO -28,IR IQ 34,IR LB 14,IR SY -44,IR AE -36,IR BH -48,IR PK 8,IR AZ -28,IR KW -30,IR QA 2,IR CU 34,IR VE 34,ET SO -20,EG SD 40,EG LY 14,KE TZ 30,DZ TN 52,DZ ML -44,RS BA -4,RS HR -8,RS ME 20,RS AL -14,XK AL 88,XK US 62,MK BG -8,LB SY 4,LB SA 28,DE FR 74,DE PL 48,DE AT 72,CZ SK 74,NO SE 82,FI SE 86,FI EE 82,DK SE 82,ES PT 84,ES MA 24,IT FR 52,IT AL 58,BE NL 86`.split(',')){const[a,b,v]=x.split(' ');if(K3[a]&&K3[b])P0[key(K3[a],K3[b])]=+v}
const free={dem:2,hyb:1,mon:0,aut:0},B:Nums={};
const RUBAD=new Set([...BL.UE.m,...BL.NATO.m]);
for(let i=0;i<IDS.length;i++)for(let j=i+1;j<IDS.length;j++){const a=IDS[i],b=IDS[j],k=key(a,b);if(k in P0){B[k]=P0[k];continue}
 let v=4+(hash(k)-.5)*16;for(const x of Object.values(BL))if(x.m.includes(a)&&x.m.includes(b))v+=x.b*(v>50?.35:1);
 if(D[a].r===D[b].r)v+=7;if(D[a].b.includes(b))v+=5;const d=Math.abs(free[D[a].gov]-free[D[b].gov]);v+=d===2?-9:free[D[a].gov]===2&&d===0?9:0;
 if((a==='RUS'&&RUBAD.has(b))||(b==='RUS'&&RUBAD.has(a)))v=-52;if((a==='ISR'&&BL.LA.m.includes(b))||(b==='ISR'&&BL.LA.m.includes(a)))v=['ARE','BHR','MAR','EGY','JOR'].includes(a==='ISR'?b:a)?8:-38;
 if((a==='CHN'&&free[D[b].gov]<2&&['afr','cas','mena','sas','sea'].includes(D[b].r))||(b==='CHN'&&free[D[a].gov]<2&&['afr','cas','mena','sas','sea'].includes(D[a].r)))v+=16;
 if(v>55)v=55+(v-55)*.4;B[k]=Math.round(clamp(v,-90,90))}
// perechile, pregătite o singură dată: relația se citește de zeci de mii de ori pe lună
const KT:Record<Id,Record<Id,[Pair,number]>>={};for(const a of IDS){const o=KT[a]={} as Record<Id,[Pair,number]>;for(const b of IDS)if(a!==b){const k=key(a,b);o[b]=[k,B[k]||0]}}
export const rel=(s:GameState,a:Id,b:Id)=>{if(a===b)return 100;const q=KT[a][b],d=s.dr[q[0]];return Math.round(d?clamp(q[1]+d,-100,100):q[1])};
export const rel0=(a:Id,b:Id)=>B[key(a,b)]||0;
// de ce se schimbă o relație cu tine: motivul curent, scris în s.mm[țară]
let WY='';export const why=(t?:string)=>{const o=WY;WY=t||'';return o};
const mem=(s:GameState,i:Id,d:number)=>{const L=(s.mm??={} as NonNullable<GameState['mm']>)[i]??=[],e=L.find(e=>e.t===WY&&(s.m-e.m<4||WY.startsWith('Voturile')));if(e){e.x=+(e.x+d).toFixed(1);e.m=s.m;return}L.unshift({m:s.m,t:WY,x:+d.toFixed(1)});if(L.length>7)L.length=7};
export const addRel=(s:GameState,a:Id,b:Id,d:number)=>{if(a===b)return;const k=key(a,b),c=clamp((B[k]||0)+(s.dr[k]||0),-100,100),n=clamp(c+d,-100,100);s.dr[k]=+(n-(B[k]||0)).toFixed(1);if(WY&&(a===s.me||b===s.me)&&Math.abs(n-c)>=1)mem(s,a===s.me?b:a,n-c)};
const R=Math.PI/180;
export const dist=(a:Id,b:Id)=>{const[p,l]=D[a].ll,[q,m]=D[b].ll;return 6371*Math.acos(clamp(Math.sin(p*R)*Math.sin(q*R)+Math.cos(p*R)*Math.cos(q*R)*Math.cos((l-m)*R),-1,1))};
export const near=(a:Id,b:Id)=>D[a].b.includes(b)||dist(a,b)<900;
// nume de personaje inventate, pe arii culturale
const NP:Record<string,string[]>={ro:['Andrei Mihai Radu Vlad Horia Tudor Victor Matei','Ioana Elena Ruxandra Mara Irina Corina Alina Daria','Munteanu Dobre Stanciu Voicu Lungu Olaru Neagu Preda Manea Ciobanu Tănase Rusu'],
sl:['Marek Pavel Ivan Milan Viktor Tomasz Dmitri Stefan','Anna Milena Katarina Olga Zuzana Irina Vera Jana','Novak Kovalenko Petrov Horvat Dvorak Zieliński Markovic Sokolov Kral Bielik Vasiliev Danko'],
en:['James Oliver Henry Daniel Grant Marcus Peter Owen','Claire Emma Rachel Helen Grace Naomi Alice Julia','Whitfield Carter Brennan Ashworth Doyle Hale Mercer Lindgate Harlow Sutton Pryce Wexley'],
fr:['Luc Antoine Julien Olivier Mathieu Étienne','Camille Hélène Sophie Mathilde Claire Inès','Moreau Lefort Garnier Delmas Roussel Chevalier Perrin Vasseur Aubry Lacombe'],
de:['Jonas Karl Matthias Stefan Lukas Andreas','Katrin Anja Lena Ingrid Sabine Petra','Brandt Keller Vogel Lindner Hartmann Reuter Winkler Seidel Albers Falk'],
no:['Erik Lars Mikael Anders Johan Nils','Astrid Ingrid Sigrid Maja Karin Liv','Lindqvist Halvorsen Nyberg Sørensen Virtanen Berg Holm Dahl Eklund Strand'],
es:['Diego Javier Rafael Martín Andrés Tomás','Lucía Valeria Camila Elena Isabel Marta','Herrera Salgado Rivas Montoya Cabrera Ortega Vidal Quiroga Paredes Luna'],
pt:['João Tiago Rafael Paulo Bruno Miguel','Ana Beatriz Marina Helena Teresa Carla','Almeida Barros Teixeira Nogueira Moraes Cardoso Pacheco Duarte Rocha Lemos'],
it:['Marco Paolo Luca Stefano Carlo Matteo','Chiara Giulia Elena Paola Marta Silvia','Ferri Galli Moretti Riva Colombo Serra Bassi Donati Greco Valli'],
ar:['Omar Karim Yusuf Tariq Samir Hassan','Leila Amina Noura Rania Salma Huda','Mansour Haddad Rashidi Nasser Khalil Farouk Aziz Sabri Hamdan Qasim'],
tr:['Emre Kemal Murat Timur Aslan Selim','Ayla Elif Zeynep Aigerim Leyla Dinara','Yildiz Demir Aksoy Nurlan Karimov Aydin Sultanov Kaya Osmanov Tekin'],
sa:['Arjun Rahul Imran Vikram Farhan Anil','Priya Anjali Nadia Meera Sana Kavita','Mehta Rahman Sharma Iqbal Perera Chaudhry Nair Kapoor Malik Thapa'],
zh:['Wei Jun Ming Hao Lei Feng','Mei Lan Xiu Ying Hua Jing','Zhao Lin Chen Huang Guo Tang Liang Fang Shen Luo'],
jp:['Kenji Takeshi Hiroshi Daichi Ryo Makoto','Yumi Keiko Haruka Aya Naomi Emi','Mori Tanabe Fujita Okada Sakai Nomura Hayashi Ueda Kuroda Endo'],
kr:['Jun-ho Min-jae Sang-woo Tae-yang Dong-hyun','Ji-woo Soo-min Hye-jin Eun-ji Na-young','Park Choi Jung Kang Yoon Lim Han Seo'],
se:['Budi Anh Somchai Rizal Minh Adi','Siti Linh Maya Dewi Malee Thuy','Santoso Nguyen Wijaya Tran Reyes Suharto Pham Lim Cruz Saetang'],
af:['Kwame Tendai Amadou Joseph Sipho Emeka','Amara Grace Fatou Zanele Ngozi Esther','Mensah Okoro Diallo Mwangi Ndlovu Traoré Banda Osei Kamau Sesay'],
gr:['Nikos Andreas Kostas Petros Giorgos','Eleni Maria Sofia Katerina Ioanna','Pappas Kostakis Vlachos Economou Raptis Galanis Markou'],
hu:['Gábor László Tamás Bence Zoltán','Eszter Réka Ágnes Kinga Judit','Kovács Szabó Tóth Farkas Balogh Fekete Bíró']};
const CU:Record<string,string>={ro:'RO MD',en:'US CA GB IE AU NZ JM BB BS TT AG DM GD KN LC VC GY BZ MT ZA',fr:'FR BE LU MC HT CH',de:'DE AT LI',no:'SE NO DK FI IS EE',pt:'PT BR AO MZ CV GW ST TL',it:'IT SM',gr:'GR CY',hu:'HU',jp:'JP',kr:'KR KP',zh:'CN TW SG',tr:'TR AZ KZ KG UZ TM TJ',sa:'IN PK BD LK NP MV BT AF MU IR',es:'ES AD'};
export const cult=(id:Id)=>{const d=D[id];for(const[k,v]of Object.entries(CU))if(v.split(' ').includes(d.k))return k;return{eur:'sl',lat:'es',mena:'ar',afr:'af',sea:'se',oce:'en',eas:'zh',cau:'tr',cas:'tr',sas:'sa',nam:'en'}[d.r]!};
export const person=(s:Rng,id:Id)=>{const p=NP[cult(id)].map(x=>x.split(' ')),f=rnd(s)<.45?1:0,l=pick(s,p[2]),z=['zh','kr'].includes(cult(id));return{n:z?l+' '+pick(s,p[f]):pick(s,p[f])+' '+l,f}};
