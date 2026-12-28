// legi adăugate, cu același format ca în laws.ts. Efectele sunt estimări de joc (≈); listele „i” spun unde legea e ≈ deja în vigoare.
import type {Law} from './types';
const UE=['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];
const la=(...L:string[])=>(d:{k:string})=>L.includes(d.k);
export const LX:Law[]=[
// economie și muncă
{id:'sapt4',k:'eco',n:'Săptămâna de patru zile',d:'Aceeași plată pentru 32 de ore.',c:20,v:[-.6,.3],e:{g:-.15,un:-.3,san:4,gr_tin:4,gr_cla:2,gr_ant:-4},g:{tin:7,cla:4,mun:4,ant:-9}},
{id:'dumin',k:'eco',n:'Magazine închise duminica',d:'O zi liberă pentru angajații din comerț.',c:8,v:[-.5,-.3],e:{g:-.07,rev:-.1,gr_mun:2,gr_ant:-2},g:{mun:4,nat:3,pen:1,ant:-4,tin:-4},i:la('DE','AT','PL','CH')},
{id:'venit',k:'eco',n:'Venit de bază',d:'O sumă lunară pentru fiecare adult, fără condiții.',c:28,lv:{u:'Cât de mare',d:1,o:[{n:'Mic',m:.45},{n:'Mediu',m:1},{n:'Mare',m:1.9,x:{exp:2.2,un:2.6,pr:2.5}}]},v:[-.7,.4],e:{exp:1.4,un:.35,soc:9,pr:.3,gr_tin:4,gr_mun:2},g:{mun:6,tin:8,ant:-7,pen:-3}},
{id:'sind',k:'eco',n:'Drept larg la grevă',d:'Contracte colective pe ramură și greve mai ușor de pornit.',c:16,v:[-.8,.4],e:{un:.2,g:-.1,pr:.2,gr_mun:4,gr_bug:3},g:{mun:8,bug:6,ant:-8},i:la('FR','IT','SE','DK','BE','AT'),no:['antig']},
{id:'antig',k:'eco',n:'Limitarea grevelor',d:'Preaviz lung și servicii minime obligatorii.',c:18,v:[.7,-.6],e:{g:.12,lib:-4,gr_mun:-3},g:{ant:6,mun:-9,bug:-7},no:['sind']},
{id:'antim',k:'eco',n:'Autoritate antimonopol puternică',d:'Amenzi mari pentru înțelegeri pe preț și abuzuri de poziție.',c:12,v:[.2,.1],e:{pr:-.25,g:.08,corr:-2,exp:.05,gr_ant:-1},g:{mun:3,cla:3,ant:-3},i:(d,v)=>v>62},
{id:'avere',k:'eco',n:'Impozit pe marile averi',d:'O cotă anuală pe averile foarte mari.',c:20,v:[-1,0],e:{rev:.35,g:-.15,gr_mun:2,gr_ant:-4},g:{mun:6,tin:3,ant:-10},i:la('ES','NO','CH','AR')},
{id:'mmic',k:'eco',n:'Scutiri pentru firme mici',d:'Mai puține taxe și hârtii pentru firmele cu puțini angajați.',c:10,v:[.7,.2],e:{rev:-.25,g:.14,un:-.2,corr:.5,gr_ant:4},g:{ant:8,bug:-2}},
{id:'tarif',k:'eco',n:'Taxe vamale de protecție',d:'Mărfurile din afară plătesc mai mult la graniță.',c:16,lv:{u:'Cât de mari',d:1,o:[{n:'Mici',m:.45},{n:'Medii',m:1},{n:'Mari',m:2,x:{pr:2.6,g:2.8}}]},v:[-.7,-.3],e:{rev:.25,pr:.45,g:-.15,un:-.15,gr_mun:2},g:{nat:6,mun:4,fer:3,ant:-4,tin:-3},w:{nbr:-4},i:la('US','IN','BR','AR')},
{id:'cripto',k:'eco',n:'Cadru legal pentru criptomonede',d:'Burse autorizate și taxă pe câștiguri.',c:10,v:[.7,.4],e:{g:.08,rev:.08,corr:1.5},g:{tin:4,ant:3,pen:-4},i:la('SV','CH','AE','SG')},
// social
{id:'chirii',k:'soc',n:'Plafon pentru chirii',d:'Chiria crește doar cât permite legea.',c:14,v:[-.9,-.1],e:{soc:3,g:-.08,inf:-4,pr:-.15,gr_tin:4},g:{tin:6,mun:4,ant:-7},i:la('DE','SE','AT')},
{id:'ajsom',k:'soc',n:'Ajutor de șomaj mai mare',d:'Mai mulți bani, mai mult timp.',c:12,v:[-.6,.1],e:{exp:.35,soc:5,un:.25,gr_mun:2},g:{mun:6,tin:2,ant:-4},i:(d,v)=>UE.includes(d.k)&&v>74},
{id:'pmin',k:'soc',n:'Pensie minimă garantată',d:'Nimeni în vârstă sub pragul de sărăcie.',c:14,v:[-.6,0],e:{exp:.55,soc:5,gr_pen:6},g:{pen:10,mun:2,ant:-2},i:(d,v)=>v>80},
{id:'pil2',k:'soc',n:'Pensii private obligatorii',d:'O parte din contribuție merge în contul tău.',c:18,v:[.8,.2],e:{g:.12,exp:-.2,soc:-2,gr_pen:-2},g:{ant:5,pen:-3,mun:-4},i:la('RO','CL','AU','NL','SE','DK','CH')},
{id:'dual',k:'soc',n:'Școli profesionale cu firmele',d:'Elevii învață meseria în fabrică, plătiți.',c:11,v:[.2,.1],e:{edu:3,un:-.35,exp:.18,g:.07,gr_ant:2},g:{tin:3,mun:4,ant:5,cla:-1},i:la('DE','AT','CH')},
{id:'prof',k:'soc',n:'Salarii mai mari pentru profesori',d:'Meseria de dascăl devine căutată.',c:11,v:[-.4,.1],e:{exp:.4,edu:6,gr_bug:4},g:{bug:9,cla:4,ant:-3}},
{id:'telsc',k:'soc',n:'Fără telefoane în școli',d:'Telefoanele rămân închise în timpul orelor.',c:6,v:[0,-.2],e:{edu:2,gr_tin:-2},g:{pen:4,cla:2,tin:-6},i:la('FR','NL','IT','HU','GR','CN')},
// sănătate
{id:'zahar',k:'san',n:'Taxă pe zahăr',d:'Băuturile îndulcite se scumpesc.',c:8,v:[-.4,-.2],e:{rev:.1,san:2,pr:.08},g:{cla:2,mun:-4,tin:-2,fer:-2},i:la('GB','MX','FR','NO','ZA','PT','SA','AE')},
{id:'fumat',k:'san',n:'Interzicerea fumatului în spații publice',d:'Nu se mai fumează în baruri, birouri și stații.',c:8,v:[-.2,-.3],e:{san:3,rev:-.07},g:{cla:3,pen:1,mun:-4},i:(d,v)=>v>76},
{id:'alcool',k:'san',n:'Restricții la alcool',d:'Ore de vânzare reduse și reclame interzise.',c:12,v:[-.3,-.6],e:{san:3,ord:3,rev:-.12,g:-.04},g:{pen:3,nat:1,mun:-6,tin:-5,fer:-3},i:la('SE','NO','FI','LT','IS')},
{id:'medici',k:'san',n:'Salarii și rezidențiat pentru medici',d:'Doctorii au un motiv să rămână.',c:14,v:[-.5,.1],e:{exp:.45,san:7,gr_bug:3},g:{bug:6,pen:6,cla:3,ant:-3}},
{id:'clinic',k:'san',n:'Clinici private pe asigurarea de stat',d:'Pacientul alege, casa plătește.',c:14,v:[.7,.2],e:{san:3,exp:.12,corr:1.5,gr_ant:2},g:{ant:5,cla:2,bug:-5,pen:-3}},
{id:'eutan',k:'san',n:'Moarte asistată',d:'Pentru adulți cu boli incurabile, cu avize medicale.',c:18,v:[0,1],e:{lib:3,gr_nat:-2},g:{tin:4,cla:3,pen:-5,nat:-7,fer:-3},i:la('NL','BE','CA','ES','CH','LU','NZ','AU','CO','FR')},
{id:'avort',k:'san',n:'Drept garantat la avort',d:'Acces la cerere, în spitalele de stat.',c:18,v:[0,1],e:{lib:5,san:2,exp:.05},g:{tin:6,cla:4,nat:-7,pen:-3,fer:-3},i:(d,v)=>v>70&&!['PL','MT','BR','CL','SA','AE','QA','KW','OM','BH','LK','PH','ID','EG','IR','SV','DO','HN','NI'].includes(d.k),no:['avrest']},
{id:'avrest',k:'san',n:'Restricții la avort',d:'Doar în cazuri prevăzute strict de lege.',c:24,v:[0,-1],e:{lib:-7,san:-3},g:{nat:6,pen:2,fer:2,tin:-9,cla:-8},i:la('PL','MT','SV','PH','HN','NI','DO','EG','IR'),no:['avort'],w:{dem:-2}},
// tehnologie
{id:'reglai',k:'teh',n:'Reguli pentru inteligența artificială',d:'Sistemele riscante se verifică înainte de folosire.',c:12,v:[-.5,.2],e:{cer:-2,g:-.07,lib:2,corr:-1},g:{cla:3,pen:2,tin:1,ant:-5},i:d=>UE.includes(d.k)},
{id:'retele',k:'teh',n:'Fără rețele sociale sub 16 ani',d:'Platformele verifică vârsta.',c:12,v:[0,-.5],e:{edu:2,san:2,lib:-3,gr_tin:-2},g:{pen:5,cla:2,tin:-8},i:la('AU','ID','MY')},
{id:'date',k:'teh',n:'Protecția datelor personale',d:'Firmele și statul au nevoie de acordul tău.',c:9,v:[-.2,.8],e:{lib:4,g:-.05,adm:-1},g:{tin:3,cla:3,ant:-3},i:d=>UE.includes(d.k)||['GB','CH','BR','NO','IS'].includes(d.k)},
{id:'banda',k:'teh',n:'Internet rapid în fiecare sat',d:'Fibră plătită din bani publici acolo unde firmele nu ajung.',c:10,v:[-.3,.2],e:{inf:7,exp:.28,g:.11,gr_fer:4},g:{fer:6,tin:3,ant:2}},
{id:'cercet',k:'teh',n:'Bani mai mulți pentru cercetare',d:'Granturi și laboratoare, plătite ani la rând.',c:11,lv:{u:'Cât în plus',d:1,o:[{n:'Puțin',m:.5},{n:'Mult',m:1},{n:'Dublu',m:1.9,x:{exp:2.2}}]},v:[-.2,.2],e:{cer:7,exp:.35,g:.09},g:{tin:4,cla:3,pen:-2}},
{id:'cipuri',k:'teh',n:'Subvenții pentru fabrici de cipuri',d:'Statul plătește o parte din prima fabrică.',c:16,v:[-.4,-.1],e:{exp:.5,cer:4,g:.18,corr:1},g:{ant:4,nat:3,mun:3,pen:-2},i:la('US','KR','JP','TW','CN'),ok:(s,d,c)=>c.gdp>100,why:'Economia e prea mică pentru o asemenea fabrică.'},
// stat și justiție
{id:'mand',pw:1,k:'stat',n:'Fără limită de mandate',d:'Conducătorul poate candida de oricâte ori.',c:26,v:[0,-1],e:{lib:-9,stab:2,corr:4},g:{nat:3,pen:1,cla:-9,tin:-8},i:la('RU','BY','CN','AZ','KZ','VE','NI','RW','CM','UG','GQ','ER'),w:{dem:-8}},
{id:'refer',k:'stat',n:'Referendum cerut de cetățeni',d:'Destule semnături obligă statul să organizeze un vot.',c:14,v:[0,.7],e:{lib:4,stab:-2,corr:-2,g:-.03},g:{nat:3,cla:2,tin:3,bug:-2},i:la('CH','IT','SI','LT','UY')},
{id:'obvot',k:'stat',n:'Vot obligatoriu',d:'Cine lipsește de la urne plătește amendă.',c:13,v:[-.1,-.4],gov:['dem','hyb'],e:{stab:1.5,lib:-2},g:{pen:2,cla:1,tin:-5,mun:-2},i:la('BE','AU','BR','AR','BO','PE','EC','LU','SG','CL')},
{id:'vot16',k:'stat',n:'Vot de la 16 ani',d:'Liceenii intră pe listele electorale.',c:15,v:[0,.5],gov:['dem','hyb'],e:{lib:2,gr_tin:3},g:{tin:8,pen:-5,nat:-3},i:la('AT','BR','AR','EC','MT')},
{id:'aparat',k:'stat',n:'Reducerea aparatului de stat',d:'Instituții comasate și posturi desființate.',c:22,v:[.9,0],e:{exp:-.45,adm:-6,un:.3,g:.06,gr_bug:-6},g:{ant:7,bug:-13,mun:-2,pen:-2}},
{id:'merit',k:'stat',n:'Concurs pentru funcțiile publice',d:'Posturile se ocupă prin examen, nu prin partid.',c:18,v:[.2,.3],e:{corr:-5,adm:5,exp:.08},g:{cla:5,tin:3,bug:-4,nat:-1}},
{id:'ong',pw:1,k:'stat',n:'Registru pentru „agenți străini”',d:'Organizațiile cu bani din afară sunt etichetate și controlate.',c:18,v:[0,-1],e:{lib:-10,stab:2,corr:3},g:{nat:5,cla:-8,tin:-7},i:la('RU','BY','CN','NI','KG','GE'),w:{dem:-7}},
{id:'capit',k:'stat',n:'Pedeapsa capitală',d:'Pentru cele mai grave crime.',c:20,v:[0,-.8],e:{ord:3,lib:-4},g:{nat:7,pen:3,tin:-5,cla:-6},i:la('US','CN','IN','JP','IR','SA','SG','EG','ID','BD','PK','VN','KP','BY','IQ'),w:{dem:-4}},
// libertăți
{id:'arme',k:'lib',n:'Permis de armă mai ușor',d:'Mai puține condiții pentru arme de autoapărare.',c:14,v:[.3,.4],e:{ord:-4,lib:2,san:-1},g:{nat:5,fer:5,cla:-5,pen:-3,tin:-2},i:la('US','CH','CZ','YE')},
{id:'drog',k:'lib',n:'Consumul de droguri nu mai e delict',d:'Consumatorii ajung la tratament, nu la închisoare.',c:16,v:[0,.8],e:{san:2,ord:-2,exp:.05,lib:3},g:{tin:5,cla:1,pen:-6,nat:-6},i:la('PT','CZ')},
{id:'jocuri',k:'lib',n:'Jocuri de noroc online legale',d:'Operatori autorizați și taxați.',c:9,v:[.6,.4],e:{rev:.2,corr:1,ord:-1,san:-1},g:{ant:3,pen:-4,fer:-2,nat:-2},i:la('GB','MT','SE','DK','RO','IT','ES')},
{id:'info',k:'lib',n:'Acces la informații publice',d:'Orice contract al statului poate fi cerut și citit.',c:12,v:[0,.6],e:{corr:-4,lib:3,exp:.05,adm:-1},g:{cla:5,tin:2,bug:-5},i:(d,v)=>d.gov==='dem'&&v>72},
// energie și mediu
{id:'plastic',k:'med',n:'Fără plastic de unică folosință',d:'Paiele, tacâmurile și pungile subțiri dispar.',c:7,v:[-.4,.1],e:{med:4,pr:.07},g:{tin:4,mun:-3,ant:-3},i:d=>UE.includes(d.k)},
{id:'padure',k:'med',n:'Protejarea pădurilor',d:'Tăieri limitate și urmărite din satelit.',c:12,v:[-.4,.2],e:{med:7,g:-.07,corr:-1,rev:-.05},g:{tin:5,cla:3,fer:-3,mun:-3}},
{id:'taxoras',k:'med',n:'Taxă pentru mașini în centrul orașelor',d:'Cine intră cu mașina plătește.',c:10,v:[-.3,-.1],e:{med:3,rev:.1,pr:.05},g:{tin:2,cla:1,mun:-5,ant:-3},i:la('GB','SG','SE','NO')},
{id:'tren',k:'med',n:'Cale ferată modernă',d:'Linii rapide și gări refăcute.',c:13,lv:{u:'Cât de amplu',d:1,o:[{n:'Reparații',m:.45},{n:'Modernizare',m:1},{n:'Mare viteză',m:2,x:{exp:2.3}}]},v:[-.5,.1],e:{inf:8,exp:.45,g:.1,med:2},g:{mun:4,tin:3,fer:1,ant:1,pen:-1},ok:(s,d,c)=>c.gdp>15,why:'Economia e prea mică pentru asemenea lucrări.'},
{id:'plafen',k:'med',n:'Plafon la prețul energiei',d:'Statul plătește diferența către furnizori.',c:12,lv:{u:'Cât de jos',d:1,o:[{n:'Doar familii sărace',m:.4},{n:'Toate familiile',m:1},{n:'Familii și firme',m:1.8,x:{exp:2.2}}]},v:[-.9,0],e:{pr:-.55,exp:.7,med:-3,gr_pen:4},g:{pen:7,mun:6,ant:-1,tin:-1}},
{id:'carbune',k:'med',n:'Închiderea centralelor pe cărbune',d:'Un calendar de câțiva ani, fără cale de întoarcere.',c:18,v:[-.3,.4],e:{med:11,pr:.25,un:.15,g:-.09,gr_tin:3},g:{tin:6,cla:2,mun:-7,nat:-2},i:la('GB','BE','AT','SE','PT')},
// apărare și granițe
{id:'rezerv',k:'ap',n:'Rezervă voluntară plătită',d:'Civili antrenați câteva săptămâni pe an.',c:11,v:[.1,-.1],e:{rd:6,exp:.18},g:{nat:4,tin:1,pen:1,ant:-2}},
{id:'adapost',k:'ap',n:'Adăposturi și protecție civilă',d:'Subsoluri amenajate, stocuri și exerciții.',c:10,v:[-.2,-.1],e:{exp:.22,ord:2,rd:3,inf:2},g:{pen:4,cla:2,nat:2,tin:-2},i:la('CH','FI','IL','SG')},
{id:'cyber',k:'ap',n:'Apărare cibernetică',d:'Echipe care păzesc rețelele statului.',c:9,v:[0,-.2],e:{exp:.14,rd:4,ord:2,cer:1},g:{nat:2,cla:1,tin:-1},i:la('US','EE','IL','GB','CN')},
{id:'pasaport',k:'ap',n:'Cetățenie prin investiții',d:'Pașaport în schimbul unei sume mari.',c:14,v:[.8,.1],e:{rev:.2,corr:3,g:.04},g:{ant:4,nat:-8,cla:-4},i:la('AG','GD','KN','DM','LC','VU','TR')},
{id:'integr',k:'ap',n:'Integrarea refugiaților',d:'Cursuri de limbă și drept de muncă din prima lună.',c:13,v:[0,.6],e:{exp:.22,un:.1,g:.08,gr_nat:-3},g:{cla:4,tin:3,ant:2,nat:-9,mun:-2},i:la('DE','SE','CA'),no:['zid']}
];
