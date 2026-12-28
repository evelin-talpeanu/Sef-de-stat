// Tipurile jocului: ce conține starea unei partide și ce primesc modulele
/** Codul țării, din trei litere: ROU, USA */
export type Id=string;
/** Două coduri lipite, în ordine alfabetică: DEUROU */
export type Pair=string;
/** Cine a pus sancțiuni și cui: USA>RUS */
export type SanKey=string;
/** Luna de la 1 ianuarie 2027 */
export type Month=number;
export type Side='a'|'d';
export type Gov='dem'|'hyb'|'mon'|'aut';
export type Nums=Record<string,number>;

// ---------- date fixe ----------
export interface World{k:string;n:string;pl:number;cap:string;r:string;ll:number[];b:Id[];ar:number;gdp:number;pop:number;gr:number;inf:number;un:number;debt:number;rev:number;bal:number;ie:number;gov:Gov;ex:string;l:string;el:number|null;ek:number;df:number;mil:number[]|null;tr:number;oil:number[];gas:number[];fx:number;xy:number[];sm:number;e?:number[]}
export interface Bloc{n:string;m:Id[];b:number;ally?:number}

// ---------- taxe ----------
export type TaxK='vat'|'vr'|'exc'|'pit'|'se'|'sr'|'cit'|'div'|'wl'|'dut'|'bld';
export type TaxG='vat'|'inc'|'corp'|'dut'|'bld';
/** Cotele, în procente. TVA redusă poate lipsi */
export type Rates=Record<Exclude<TaxK,'vr'>,number>&{vr:number|null};
export type TaxNums=Record<TaxK,number>;
export interface BldTax{v:number;B:number;p:number}
export interface TaxCal{k:TaxNums;P?:TaxNums;bl:BldTax;ta:Record<TaxG,number>;eu:number;b0?:Partial<Record<TaxG,number>>}

// ---------- țări ----------
export interface Country{lib?:number;gdp:number;pop:number;gr:number;st:number;mw:number;ma:number;rd:number;l:string;el:number|null;gd0:number;
 dead?:number;own?:Id;pup?:Id;gb?:number;sb?:number;rb?:number;eo?:number;pb?:number;nk?:number;
 /** din editor */
 oil?:number[];gas?:number[];mil?:number[]}
/** Țara condusă de jucător are și buget, taxe și indicatori */
export interface Mine extends Country{db:number;inf:number;un:number;ie:number;imp:number;pot:number;
 sp:Nums;sp0:Nums;ix:Nums;ix0:Nums;ixb?:Nums;tx:Nums;tx0:Nums;
 rt:Rates;rt0:Rates;rl:Rates;tq:TaxCal;tk:TaxNums;tb:TaxNums;
 /** partea din TVA care nu ajunge la stat: la început și acum */
 e0:number|null;ev:number|null;
 lib:number;lib0:number;corr:number;corr0:number;x0:number;y0:number;rk:number;y:number;tbl?:number;lb?:number;gp?:number;vl?:number;ub?:number}

// ---------- lumea ----------
export interface War{id:number;a:Id[];d:Id[];f:number;xa:number;xd:number;m0:Month;st:string;tru:number;lim?:number;t?:string;b?:string;ha?:number;hd?:number;x?:WarX;lf?:number;[k:string]:any}
export interface Treaty{all?:number;com?:number;nag?:number}
export interface SanPack{k:string[];m:Month;w0?:Month;r:string;c:string;co?:Id[];fo?:Month;oc?:number;p?:Month}
export interface News{m:Month;t:string;b:string;me?:number;ue?:number;c?:Id;war?:number;big?:number|boolean;x?:number}
export interface NewsOpt{me?:number;ue?:number;c?:Id;war?:number;big?:number|boolean;x?:number}
export interface Queued{k:string;[k:string]:any}
/** O decizie: titlu, text și variantele [nume, detaliu, urmare] */
export type Choice=[string,string,()=>any,...any[]];
/** Cartonașul unei decizii, așa cum îl întoarce evenimentul */
export interface Card{t:string;b:string;o:Choice[];r?:string;a?:Record<string,number>;ai?:number;v?:string;[k:string]:any}
export interface Decision extends Card{q:Queued}

// ---------- politica ----------
export interface Person{n:string;f:number}
export interface Minister extends Person{r:string;t:string;sk:number;lo:number;m:Month;age:number;pt?:string|null;x0?:number;prof?:string;real?:number}
export interface Party{k:string;n:string;s:number;e:number;l:number;c:string;v:number;th:string[];id:string;g?:string|null;rel:number;me:number;gov:number;deal:number;
 /** parlamentari fără partid, locuri fixe, partid nou */
 na?:number;fx?:number;nw?:number;
 /** baza din sondaj, abaterea ei, locurile dinaintea alegerilor, răbdarea față de guvern */
 k0?:number;x?:number;sv?:number;gl?:number}
export interface Faction{k:string;n:string;w:number;v:number[];lo:number}
export interface Group{w:number;a:number;b:number;x:number;e?:number}
/** O treaptă a unei legi cu valori: n eticheta, m cât din efectele de bază, x alte înmulțiri pe efecte anume */
export interface LawOpt{n:string;m:number;x?:Nums}
/** u ce se reglează, o treptele, d treapta de bază (cea din descriere, m=1) */
export interface LawLv{u:string;o:LawOpt[];d:number}
/** Diaspora (dias.ts): d stoc pe țară (mil.), k mii $ pe an de om, a încrederea, t legătura, p pârghiile r întoarcere, v vot, x taxă */
export interface DiaState{d:Nums;d0:Nums;k:Nums;e0:Nums;a:number;t:number;p:{r:number;v:number;x:number};cd:Nums;h:number[][];r12:number;a0?:number;v0?:number;n0?:number;o0?:number}
/** Cablurile submarine (cabl.ts): x capacitate pierdută, r luna reparației, sab sabotaj, by bănuitul */
export type MarsK='orb'|'rov'|'smp'|'om'|'col'
export interface MarsMis{k:MarsK;o:Month;l:Month;a:Month;r:Month;c:number;p:number;st:number;q?:number}
export type AplK='un'|'gr'|'inf'|'corr'|'st';
/** Apără legea: promisiuni pe 12 luni (p, după legea apărată) și ultimele urmări (h) */
export interface AplState{p:Record<string,{k:AplK;m:Month;v0:number;t:number;x:Nums}>;h:{id:string;k:AplK;m:Month;ok:number}[]}
export interface MarsState{ms:MarsMis[];d:Partial<Record<MarsK,Month>>;ai:Record<Id,{d:Partial<Record<MarsK,Month>>;t:Partial<Record<MarsK,Month>>}>;first:Partial<Record<MarsK,Id>>;col:{n:number;h:number;m0:Month}|null;sup:number;lg:{m:Month;t:string}[];cd:Month}
export interface CbState{p:{c:number;b:number;d:number};r:{c:number;b:number};x:{c:number;b:number};t:{c:number;b:number};q:{k:'c'|'b';to:Id;m:Month}|null;u:{k:'c'|'b';by:Id;to:Id;m:Month}[];ai:Record<Id,{c:number;b:number;x:number}>;inv:{m:Month;by:Id;to:Id;k:'c'|'b'}[];h:{m:Month;n:number;g:number;st:number;to?:Id}[];cd:Nums;lg:{m:Month;t:string}[]}
export interface FedProj{to:Id;f:'cf'|'fd'|'un';m0:Month;ref:Month;me:number;them:number;fo:Id[];a:string[];cnd:string;iv?:number;bo?:number;bm?:number}
export interface FedState{pr:FedProj|null;cf:{to:Id;m:Month}[];dn:{to:Id;f:string;m:Month;tr:number;pop:number;gdp:number}[];cd:Nums;lg:{m:Month;t:string}[]}
export interface KablCut{x:number;r:number;sab:number;m:number;by?:Id}
export interface KablState{c:Record<string,KablCut>;p:{z:number;s:number};nb:{k:string;m:number}[];an:{m:number;by:Id;tr:number}[];cd:Nums;lg:{m:number;k:string;x:number;sab:number}[]}
export interface Law{id:string;k:string;n:string;d:string;c:number;v:number[];e:Nums;g?:Nums;w?:Nums;no?:string[];pw?:number;gov?:Gov[];why?:string;lv?:LawLv;i?:(d:World,dev:number,id:Id)=>any;ok?:(...a:any[])=>any;[k:string]:any}
export interface BookLine{m:Month;k:string;x:number;t:string}
export interface Snap{m:Month;g:number;r:number;i:number;u:number;d:number;b:number;a:number;st:number;p:number}
export interface Promise_{k:string;v:number;t:string;m:Month;s0:number;[k:string]:any}
export interface StartOpt{seed?:number;name?:string;ori?:string;op?:any;par?:any;np?:any;len?:number;hard?:number;sc?:any}

// ---------- partide, guvern, camere ----------
/** Bucățica de stare de care are nevoie generatorul de numere */
export interface Rng{rs:number}
/** Partidul nou făcut de jucător */
export interface NewParty{n:string;e:number;l:number;c:string;th:string[]}
export interface Chamber{p:string;n:string;m:Month;real?:number}
/** Un punct din programul coaliției: cine îl cere, de la cât, până la cât, până când */
export interface Pledge{n:string;t:string;a:number;x:number;b:Month;m:Month}
export interface Coalition{m:Month;g:Pledge[]}
/** Propunerea de împărțire a funcțiilor */
export interface Plan{r:Record<string,string|null>;g:Pick<Pledge,'n'|'t'>[];in?:string[];out?:string[];cam?:string|null;sen?:string|null}
export interface President{n:string;real:number;w:number;t:string;mon:number;cw:number;ia:number;e:number;l:number;rel:number;pe:Month|null;pt:number;ph?:string;p:string|null;m?:Month;sk?:string|null;cq?:number}
export interface Alliance{L:{n:string;t:number;m:Month}[];ld?:string|null}
export interface LocalRow{n:string;c:string;me:number;al:number;x:number}
export interface Locals{nx:Month;sh?:number;L?:LocalRow[];y?:Month}
/** Date fixe despre conducerea unei țări, din pol.json */
export interface Polity{sy:string;ch:[string,number][];o?:string;ot?:string;w?:number;pe?:number;pt?:number;ph?:string;cw?:number;ia?:number}
export interface Cand{p:string|null;c:string;e:number;l:number;me?:number;x:number;ours?:boolean|number;s:number;n?:string;inc?:number;y?:number}
export interface PresVote{t1:{n?:string;p:string|null;c:string;ours?:boolean|number;x:number}[];t2:Cand[];w:Cand;T?:number}

// ---------- opoziția ----------
export interface Movement{n:string;e:number;l:number;c:string;th:string[];id:string;g?:string|null}
export interface OpState{m0:Month;x:Nums;xx:number;mon:number;un:number;org:number;pop:number;nw?:number;
 /** mișcare, în regimurile fără alegeri: susținere, risc de arest, partidul */
 mv?:number;v:number;rk:number;p:Movement;
 gl:string;ld:string;v0:number;ve?:number;jr?:number;dt?:number;po?:string[]}
/** Cine ar forma guvernul și cu câte locuri */
export interface Gov2{ld:Party;L:Party[];n?:number;T?:number;ok:boolean|number}
export interface OpElection{v:number;s:number;old:number;T:number;thr:number;t1?:VoteBar[];t2?:VoteBar[];k?:'lead'|'inv'|'opp';f?:{ld:string;L:string[]};par?:Partial<Party>[];al?:string[]}
export interface VoteBar{n:string;c:string;me:number;x:number}

// ---------- Uniunea Europeană ----------
/** Un dosar pe masa Consiliului */
export interface Dossier{id:number;k:string;T?:Id;by:Id|'';m:Month;lb:Nums;tr:Nums;v:number|null;ask?:number;asked?:number;el?:Nums;et?:Nums;oz?:number}
export interface EuState{l:Record<string,Month>;d:Dossier[];n:number;h:EuPast[];cd:Nums;sn:Record<Id,{m:Month;b?:number}>;tc:Id[];
 fz:{def?:number;rl?:number};bg:number;b0:number;r0:number;nx:Month;eur:number;
 edp?:{t:number;m:Month}|null;em?:{p:number}|null;out?:Month|null;j?:Month|null;ea?:Month;dn?:number;kom?:string|null;
 sg?:Id[];sg0?:number;ct?:Month;oc?:Month}
export interface TallyRow{i:Id;x:number;v:number}
export interface Tally{L:TallyRow[];n:number;p:number;no:number;need:number;tot:number;u:boolean;ok:boolean}

// ---------- decizii ----------
/** Primește starea, elementul din coadă și uneltele motorului */
export type Ev=(s:GameState,q:any,H:any)=>Card|null;

export interface Score{tot:number;p:[string,number][];t:string}
export interface TradeMemo{m:Month;E:Nums;W:War[];r:Record<Id,Nums>}
/** Tabere într-un război, reale sau doar calculate */
export type Sides=Partial<War>&Pick<War,'a'|'d'>;
export interface Pact{E:Id;p:(k:string)=>number}
export interface VoteRow{p:Party;x:number;n:number}
export interface Vote{ok:number|boolean;l:Law;rep:any;L?:{n:string;c:string;s:number;y:number}[];y?:number;tot?:number;veto?:number;err?:undefined}
export interface Election{y:number;p:number;ok?:boolean;sh?:number;al?:string[];par?:Partial<Party>[]}
export interface GameState{
 v:number;seed:number;
 /** starea generatorului de numere: aceeași pornire dă aceeași partidă */
 rs:number;
 m:Month;me:Id;name:string;ori:string;hard:number;len:number;sc:string|null;so:StartMemo|null;
 /** datele opoziției; null când conduci */
 op:OpState|null;
 gov?:Gov;ex?:string;
 C:Record<Id,Country>;
 dr:Record<Pair,number>;bl:Record<string,Id[]>;tr:Record<Pair,Treaty>;san:Record<SanKey,number>;sk?:Record<SanKey,SanPack>;
 wars:War[];wid:number;mm?:Record<Id,{m:Month;t:string;x:number}[]>;
 news:News[];q:Queued[];cnt:Nums;laws:Nums;law0:Nums;rep:Nums;lcd:Nums;llv?:Nums;llp?:Record<string,{i:number;t:Month}>;flags:Nums;cd:Nums;bought:Nums;ord:ArmOrder[];ag:number;done:Nums;
 /** capital politic */
 pc:number;
 oil:number;oa?:number;oq?:number;wg:number;fund:number;
 hist:Snap[];last?:Snap;prom:Promise_[];t0:number;
 g:Record<string,Group>;par?:Party[]|null;fac?:Faction[]|null;cab:Minister[];opp?:Person&{p:number};camp?:number;p0?:StartSnap|null;
 bk?:BookLine[];prm?:BookLine[];due?:{m:Month;k:string;x:number;t:string}[];dec?:number;rg?:number;ju?:{p:number}|null;join?:{b:string;p:number}|null;oldp?:{n:string;me:number}[];
 gm?:Month;gsc?:Score;
 /** comerțul lunii, păstrat doar în memorie */
 _tw?:TradeMemo;
 over?:{k:string;t:string;b:string;[k:string]:any}|null;
 // stările modulelor, câte una pentru fiecare fișier
 pr:President|null;ch:Record<string,Chamber>|null;co:Coalition|null;lo?:Locals;cand:Record<string,PoolSlot>;al?:Record<string,Alliance>;eu?:EuState;ep?:EpState;rz?:ResState;rx?:Record<Id,Record<string,[number|null,number|null]>>;ai:AiState;cr:Crisis[];crh:CrisisEnd[];crn:number;cg:number;un?:UnState;tk?:Record<Id,TalkRec>;og?:Org[];sx?:SecState;tz?:TreasState;dm?:DemState;bo?:BoliState;cl?:ClimaState;gv?:SocState;fr?:FrontState;nu?:AtomState;ar?:ArmState;rt?:number;st7?:StiinState;sp7?:SpatiuState;f8?:FamState;o8?:OamState;p9?:ProvState;i10?:IstState;p10?:ParlState;t11?:TranState;con?:ConState;h11?:CompState;f11?:FirmeState;e12?:ExtState;l12?:LantState;k13?:PactState;u13?:UmbraState;i13?:SpionState;r15?:RebState;c16?:BankState;b17?:BursState;cz19?:CauzState;mu20?:MuniState;mr20?:MareState;di21?:DiaState;mt25?:MarsState;ap27?:AplState;cb24?:CbState;fd23?:FedState;kb22?:KablState;bx?:BudMark|null;
 prd?:number;prk?:number;pw0:number;ngo?:number;
 opx?:{m:Month;v:number;v0:number;org:number;mv?:number;nw?:number;how?:string};fin?:number;tid?:number;ed?:number;_shm?:Month|null;_sh?:Nums;_sh0?:Id;
}

// ---------- culise (umbra) ----------
export type UmbraKind='min'|'biz'|'adv'|'off';
export type UmbraExpK='mita'|'rude'|'olig'|'pact'|'spion';
export type UmbraLawK='dec'|'lob'|'avz'|'prc';
export interface UmbraProm{k:string;t:string;dl:Month;b:number}
export interface UmbraPerson{id:number;n:string;f:number;r:string;rk:string|null;kind:UmbraKind;am:number;lo:number;it:number;w:number;fx:Nums;inf:number;st:'act'|'out';kn:number;m0:Month;sec:string|null;fn:string|null;med:number;pr:UmbraProm|null;br:number;lm:Month|null}
export interface UmbraExp{id:number;k:UmbraExpK;x:number;t:string;c:Id|null;m0:Month;who:number|null;n:number;pl:number;lk:number;lm:Month|null;ext:number|string|null}
export interface UmbraInv{k:string;t:number;p:number;who:number|null;whoN:string|null;m0:Month;blk:number;st:'open'|'coop'|'blk';eid:number|null}
export interface UmbraLog{m:Month;t:string}
export interface UmbraState{v:number;L:UmbraPerson[];id:number;X:UmbraExp[];xid:number;inv:UmbraInv|null;law:Record<UmbraLawK,number>;law0:Record<UmbraLawK,number>;cd:Nums;lg:UmbraLog[];hw:number;b0:number}

// ---------- servicii de informații (spion) ----------
export type SpionBuK='int'|'ext'|'cyb';
export interface SpionBu{int:number;ext:number;cyb:number}
export interface SpionF{id:number;c:Id;k:string;p:number;t:number;seen:number;m0:number;ev:number}
export interface SpionO{id:number;c:Id;k:string;t:number;T:number;p:number;rk:number;cost:number;m0:number;wid:number|null;sd:Side|null}
export interface SpionAg{id:number;c:Id;n:string;k:string;m0:number;dt:number;risk:number;fd:number;st:string}
export interface SpionLog{m:Month;t:string}
export interface SpionState{v:number;bu:SpionBu;bu0:SpionBu;ov:number;ov0:number;F:SpionF[];O:SpionO[];ag:SpionAg[];kn:Nums;cd:Nums;lg:SpionLog[];b0:number;id:number;stD:number;libD:number;aiE:Record<Id,[number,number]>}

// ---------- organizații fondate în joc (org) ----------
export type OrgKind='eco'|'apa'|'ene'|'dez';
export type OrgVot='una'|'maj'|'pon';
export interface OrgHist{m:Month;t:string;b:string}
export interface OrgProp{k:string;T:Id|null;m:Month}
export interface Org{id:number;n:string;k:OrgKind;vot:OrgVot;cot:number;dem:number;m:Id[];f:number;q:OrgProp|null;h:OrgHist[];m0:Month;cd:Nums;x:Nums}

// ---------- drumul legilor (parl) ----------
export interface ParlBill{id:number;law:string;rep:number;by:string;m0:number;m1:number;st:'com'|'cam'|'sen';pos:'da'|'nu'|'am'|null;ad:Nums;d2:number;sw:number}
export interface ParlAsk{n:string;k:string;x:number}
export interface ParlBudget{y:number;ask:ParlAsk[];m1:number;pos:Record<string,'da'|'nu'>;pv:number;rd:number}
export interface ParlHist{m:number;t:string;ok:number}
export interface ParlSpend{k:string;x:number;m1:number;n?:string}
export interface ParlState{v:number;b:ParlBill[];n:number;cd:Nums;bg:ParlBudget|null;hi:ParlHist[];cv:Nums;bs:ParlSpend[];qr:number}
// propuneri de miniștri pentru un domeniu, valabile o lună
export interface PoolSlot{m:Month;l:Minister[]}

// ---------- crize între state ----------
export type CrSide='a'|'b';
export interface CrisisLog{m:Month;i:Id|null;t:string}
export interface Crisis{id:number;a:Id;b:Id;k:string;T?:Id|null;x?:number;lv:number;m0:Month;tn:CrSide;dl:Month;hd:number;of?:CrSide;un?:Month;xs?:Id[];xm?:Month;ps?:CrSide;st:string;sz?:string[];h:CrisisLog[]}
export interface CrisisEnd{a:Id;b:Id;k:string;T?:Id|null;x?:number;lv:number;m0:Month;m:Month;e:string;h:CrisisLog[];me:number}
export interface Support{a:[Id,number,number][];b:[Id,number,number][]}

// ---------- Consiliul de Securitate ----------
export type UnGrp='EE'|'WE'|'AF'|'LA'|'AS';
export interface UnRes{id:number;k:string;T:Id|number;by:Id;m:Month;lb:Nums;lt?:Nums;v:number|null}
export interface UnPast{m:Month;t:string;ok:number;y:number;vt:Id[];v:number|null;L:string[]}
export interface UnCand{g:string;x:number;m0:Month;rv:Id|null;t:Month}
export interface UnState{e:Record<Id,Month>;c:UnCand|null;r:UnRes[];h:UnPast[];n:number;sn:Record<Id,{m:Month}>;cd:Nums}

// ---------- discuții directe ----------
export interface TalkCo{ask:string;offer:string;m:Month;T?:Id}
export interface TalkRec{last:Month|null;ins:number;insM?:Month;vot:Month|null;dat:Month|null;ced:Month|null;h:{m:Month;t:string}[];co?:TalkCo}

// ---------- acorduri, canale discrete și concesiuni ----------
export type PactSt='act'|'inq'|'end';
export interface SecretPact{id:number;c:Id;k:string;g:string;m0:Month;t:number;sec:number;per:number;lk:number;pub:number;st:PactSt}
export interface Concession{id:number;dir:'i'|'o';c:Id;k:string;n:string;ty:string;sh:number;t0:Month;T:number;v:number;sec:number;st:'act'|'bid'|'dsp';dm:Month;pid:number;co?:number}
export interface PactOffer{id:number;c:Id;k:string;g:string;t:number;sec:number;per:number;m0:Month;dl:Month}
export interface PactState{v:number;lr:Nums;ld:Record<Id,string>;P:SecretPact[];C:Concession[];of:PactOffer[];ch:Nums;cd:Nums;lg:{m:Month;t:string}[];id:number;b0:number;op0:number}

// ---------- Parlamentul European ----------
export interface EpMine{n:string;c:string;g:string;s:number;v?:number;me?:number;al?:number}
export interface EpState{g:Nums;n:EpMine[];y:number;lst?:number}
export interface EuVote{g:Nums;g0:Nums;L:EpMine[];o0:number;t:number;own:number}

// ---------- banca centrală (bnc) ----------
export type BankReg='flo'|'man'|'peg'|'uni';
export interface BankLog{m:Month;t:string}
export interface BankState{v:number;reg:BankReg;reg0:BankReg;anc:string;r:number;r0:number;est:number;inf0:number;gr0:number;st0:number;y0:number;wg0:number;oil0:number;tg:number|null;tg0:number|null;ind:number;ind0:number;z:number;q:number;ql:number;pr:number;iv:number;ord:number;ppp:number;dA:number;fx:number;fxE:number;fx0:number;au:number;auE:number;gp:number;h:[Month,number,number][];hi:BankLog[];cd:Nums;gv:Month;hold?:Month;nw?:Month;done?:Month;doneA?:Month}

// ---------- raportul lunar (cauz) ----------
/** g PIB, i inflația, q cursul, b soldul bugetului */
export type CauzK='g'|'i'|'q'|'b';
/** înainte, după, cauzele; suma cauzelor e exact diferența */
export type CauzRow=[number,number,Nums];
export interface CauzMonth{m:Month;g:CauzRow;i:CauzRow;q:CauzRow;b:CauzRow}
export interface CauzLine{a:number;b:number;L:[string,number][]}
export interface CauzState{v:{g:number;i:number;r:number;q:number;p:number};a:Record<CauzK,number>;n:Record<CauzK,Nums>;G:Nums;I:Nums;Q:Nums;B:Nums;p:[string,number,string][];h:CauzMonth[]}

// ---------- trezorerie (trez) ----------
export type TreasLoanK='int'|'ext'|'tar'|'fmi';
export type TreasDefK='dob'|'ext'|'tot';
export interface TreasLoan{id:number;k:TreasLoanK;x:number;r:number;m:Month;T:number;i?:Id}
export interface TreasPrint{m:Month;x:number;v:number}
export interface TreasDef{m:Month;k:'ext'|'tot';x:number;st:number;tr?:Month}
export interface TreasLog{m:Month;t:string}
export interface TreasBorrowLog{m:Month;k:TreasLoanK;x:number}
export interface TreasRepayLog{m:Month;x:number}
export interface TreasLastDef{m:Month;k:TreasDefK}
export interface TreasState{L:TreasLoan[];id:number;p:TreasPrint[];pi:number;out:Month;df:TreasDef|null;h:TreasLog[];bh:TreasBorrowLog[];rh:TreasRepayLog[];dob:Month;ld:TreasLastDef|null}

// ---------- bursa (burs) ----------
export interface BursPf{q:number;p:number;n:string}
export interface BursLog{m:Month;t:string}
export interface BursCr{m:Month;x:number}
export interface BursState{v:number;has:number;nm:string;cap0:number;est:number;cx:number;dv:number;tr:number;mo:number;wg:number;wg0:number;gr0:number;st0:number;h:number[];pf:Record<string,BursPf>;ix:number;cd:Nums;hi:BursLog[];cr:BursCr|null;op:Month;nl:number;
 /** prioritate la următoarea listare; vânzări programate (luna) */
 nx?:{id:number|string;p:number}|null;ps?:Record<string,Month>}

// ---------- resurse (res) ----------
/** n nume, u unitate pe an, ur unitatea rezervei, p mld. $ pe unitate, x costul deschiderii, t luni, m mediul, d zecimale */
export interface ResDef{n:string;u:string;ur:string;p:number;x:number;t:number;m:number;d:number}
/** Zăcămintele unei țări la 1 ianuarie 2027: petrol, gaze, cărbune, minerale */
export interface ResRaw{e?:number[];o?:number;g?:number;c?:number[];m?:Record<string,number[]>}
export interface ResSite{q:number;s:number;m:string}
export interface ResMine{id:number;w:'mina';k:string;m:string;q:number;r:number;c:number;t:number;T:number;n?:string;i?:Id}
export interface ResSurvey{id:number;w:'prosp';t:number;T:number;c:number;k?:undefined;q?:undefined;r?:undefined}
export interface ResState{a:Record<string,ResSite[]>;u:Nums;f:Nums;px:Nums;L:(ResMine|ResSurvey)[];m0:Month;g0:number;x:number;k:number;id:number;v0?:number;s?:number;ev?:Month}

// ---------- celelalte țări (ai) ----------
export interface Orient{n:string;e:number;l:number}
/** Un scop al guvernului; x e țara la care se referă */
export interface AiGoal{k:string;x?:Id}
export interface AiLog{m:Month;t:string;b:string}
/** d datorie, d0 la început, i inflație, b sold, bs sold de bază, p măsuri fiscale, ip dobânzi, r reforme, f frână, a înarmare, o orientare, e estimat, y de când guvernează, g scopuri, v rivali, l jurnal, c pauze, s tăceri */
export interface AiGov{d:number;d0:number;i:number;b:number;bs:number;p:number;ip:number;r:number;f:number;a:number;o:string;e:number;y:Month;g:AiGoal[];v:Id[];l:AiLog[];c:Nums;s:number}
/** O cerere către jucător: x bani, T țara terță, dl până când așteaptă */
export interface AiReq{n:number;i:Id;k:string;m:Month;dl:Month;x?:number;T?:Id|null}
export interface AiLoan{i:Id;x:number;m:Month;z?:number}
export interface AiState{W:Record<Id,AiGov>;rq:AiReq[];n:number;ln:AiLoan[];cz:{a:Id;b:Id}[];sn:Record<SanKey,Month>;m0:Month;s0:Record<SanKey,number>;nr?:Month}

// ---------- transport (tran) ----------
export type TranK='cong'|'ev'|'tic'|'mk'|'mar';
export type TranLv=Record<TranK,number>;
/** S a statului, M mixtă, P privată */
export type TranOwn='S'|'M'|'P';
/** fr fricțiunea logisticii, co minute de navetă, cg congestie, wk mers pe jos, mb întreținere % din PIB, cars mașini la mia de locuitori, pt transport public %, rs marfă pe șine %, air mil. pasageri */
export interface TranMet{fr:number;co:number;cg:number;wk:number;mb:number;cars:number;pt:number;rs:number;air:number}
/** Compania aeriană: v valoare, sl regula sloturilor, hb ajutorul rămas */
export interface TranAl{own:TranOwn|null;v:number;sl:number;hb:number}
export interface ModLog{m:Month;t:string}
/** lv politica aleasă, x cât s-a aplicat, b0 la început, cond starea rețelei, exr riverani scutiți, lc rute low cost, tpb blocaje */
export interface TranState{v:number;lv:TranLv;x:TranLv;b0:TranLv;al:TranAl;cond:number;exr:number;lc:number;tpb:number;tm:TranMet;cd:Nums;lg:ModLog[]}

// ---------- lanțuri de producție (lant) ----------
export type LantB='tit'|'gaz'|'fer'|'nef'|'lit'|'rar';
export interface LantRe{b:LantB;t:number;T:number;c:number}
export interface LantPart{k:string;up:number;t:number;T:number;done:number}
export interface LantPack{id:number;k:string;mode:string;m:string;x:number;c:number;t:number;T:number;parts:LantPart[]}
/** Contracte cu termen: lk furnizare către i, imC import de k */
export interface LantLk{i:Id;b:LantB;m:Month;r:number}
export interface LantIm{k:string;m:Month;r:number;i:number}
export interface LantPen{ms:number;x:number;up:number}
export interface LantState{v:number;rf:number;rf0:number;tg:number;ut0:number;ut:number;nd:Record<LantB,number>;nd0:Record<LantB,number>;re:LantRe|null;P:LantPack[];id:number;ai:Nums;cd:Nums;lg:ModLog[];
 b0:{rk0?:number;pen:Record<string,LantPen>;lk:LantLk[];imC:LantIm[];rfB?:number;reH?:number}}

// ---------- investiții în afară și din afară (ext) ----------
export type ExtSt='pend'|'bld'|'act'|'frz'|'arb';
/** dir o afară, i la noi; c țara, k sectorul, own st de stat sau pr privată, sid compania de stat, sh partea noastră %, v valoare, p profit pe an, rp partea repatriată, re partea reinvestită, dm luna răspunsului, at luni de arbitraj, ct plătit la început, loc furnizori locali %, rk motivul blocării, z mărimea */
export interface ExtItem{id:number;dir:'o'|'i';c:Id;k:string;own:'st'|'pr';fn:string;sid:number|string|null;sh:number;v:number;t:number;T:number;p:number;rp:number;m0:Month;re:number;st:ExtSt;dm:Month;at:number;ct:number;loc:number;cf:number;nat:number;rk:string;z:number}
/** ow regulile pentru capitalul străin pe sectoare, out0 și in0 stocul vechi, pi și po profitul lui, fp neîncrederea investitorilor */
export interface ExtState{v:number;L:ExtItem[];id:number;ow:Nums;ow0:Nums;off:unknown[];cd:Nums;lg:ModLog[];b0:number;in0:number;out0:number;fp:number;pi?:number;po?:number}

// ---------- firme private (firme) ----------
export type FirmSz='mic'|'med'|'mar';
export type FirmTxK='mic'|'med'|'mar'|'str';
export type FirmTx=Record<FirmTxK,number>;
export interface Firm{id:number;n:string;k:string;v:number;p:number;gr:number;b:number;m0:Month;fo:Id|null;sz:FirmSz;neg:number}
export interface FirmeAx{g:number;rev:number;un:number;corr:number;inf:number;ant:number;mun:number;cla:number;nat:number}
export interface FirmePx{sec:string;a:number;fids:number[];owners:Id[];val:number}
export interface FirmeTxCh{m:Month;cls:FirmTxK;d:number}
export interface FirmeAcCh{m:Month;k:string;from:number;to:number}
export interface FirmeLb{fr0:number|null;cit0:number;infEU:number;px:FirmePx|null;txCh:FirmeTxCh|null;acCh:FirmeAcCh|null;tnCh:unknown;lastCit?:number}
export interface FirmeState{v:number;L:Firm[];id:number;ac:Nums;ac0:Nums;ax:FirmeAx;tx:FirmTx;tx0:FirmTx;sm:Nums;lb:FirmeLb;cd:Nums;lg:ModLog[];eh:[Month,number][];ev:number}

// ---------- companii de stat (compst) ----------
export interface CompFirm{id:number;n:string;n0:string;k:string[];a:number;sh:number;sh0:number;md:string;md0:string;e:number;pen:number;pt:number;x0:number;inv:number;bk:number;mgb?:number;spb?:number;spt?:number;mon?:number;ec?:number;nw?:number;ab?:Id;ls?:number;a0?:number;y?:number}
export interface CompState{v:number;L:CompFirm[];id:number;cd:Nums;lg:ModLog[];dv:number;ab:Id[];b0:{k:string[];a:number;sh:number;md:string;e:number;bk:number}[]}

// ---------- economia pe sectoare (sec) ----------
/** Proiect într-un sector: up valoarea adăugată în plus, m cine plătește */
export interface SecProj{id:number;k:string;m:string;up:number;t:number;T:number;c:number}
export interface SecRe{f:string;t:number;T:number;c:number}
/** Conductă: t felul (g, o, p), w sensul (in, ex), q cantitatea, l luni rămase */
export interface SecPipe{i:Id;t:string;w:string;q:number;l:number;T:number;c:number}
/** O țară care ține acasă resursa k, cu w % din producția lumii */
export interface SecHold{i:Id;k:string;w:number;t:number}
/** q mărimea față de început, u cât merge, st partea statului, co a angajaților, ex limite la export, ab cât prelucrează fabricile, tr trepte, im furnizori de gaze și petrol, rz luni în depozite, sh lipsuri, ra raționalizare, lv efectul de acum, b0 furnizori blocați la început, t0 sancțiuni la cipuri la început, cf firme luate fără despăgubire */
export interface SecState{q:Nums;u:Nums;st:Nums;co:Nums;L:SecProj[];id:number;ex:Nums;ab:Nums;tr:Nums;re:SecRe|null;im:Record<string,[Id,number][]>;rz:Nums;sh:Nums;ra:string;pp:SecPipe[];wl:SecHold[];lv:number;b0:Id[];t0?:number;cf?:number}

// ---------- șantiere (con) ----------
/** q cât se construiește, d cât s-a deschis deja, c pe lună, inh început înaintea ta, dl luni de întârziere */
export interface ConSite{id:number;k:string;q:number;t:number;T:number;d:number;c:number;n?:string;inh?:number;eu?:number;dl?:number;ev?:number}
/** d făcut de tine, w autostrăzi noi în alte țări, e TWh în plus pe surse, up întreținere, nr șantiere pornite */
export interface ConState{L:ConSite[];d:Nums;w:Record<Id,number>;e:Record<number,number>;id:number;up:number;m0:Month;nr?:Nums}

// ---------- clima și dezastrele (clima) ----------
export type ClimaPolK='co2'|'pad'|'dig'|'iri'|'alr';
export interface ClimaEv{id:number;k:string;n:string;c:Id[];p:[number,number][];r:number;s:number;t:number;m0:Month;dm:number;dd:number;aid?:number}
export interface ClimaHist{id:number;k:string;n:string;s:number;dm:number;dd:number;m:Month}
export interface ClimaPend{to:number;t:number}
export interface ClimaProm{k:string;b:number;goal:number;s0:Month;m:Month}
export interface ClimaScar{g:number;st:number;t:number}
export interface ClimaState{t:number;tb:number;en:number;enP:number;enW:number;th:number[];ly:number;id:number;a:ClimaEv[];h:ClimaHist[];p:Record<ClimaPolK,number>;c0:number;pt:Partial<Record<ClimaPolK,ClimaPend>>;pr:ClimaProm|null;pm:Month;f:number;w0:number;sn:Nums;sc:Record<Id,ClimaScar>;ln:Month;m0:Month}

// ---------- bolile (boli) ----------
export interface BoliMas{masti:number;scoli:number;magazine:number;stat:number}
export interface BoliCell{i:number;im:number;d:number;w:number}
export interface BoliOut{id:number;k:string;n:string;m0:Month;w:number;vt:number;vf:number;c:Record<Id,BoliCell>}
export interface BoliMe{mas:BoliMas;gr:number;obl:number;dz:number;vx:number;vk:string;vid:number;prio:number;spit:number;spitM:number;fm:number;new:number;dead:number;hosp:number;R:number;i:number;d:number;gv:Nums}
export interface BoliState{act:BoliOut[];nid:number;me:BoliMe;h:number[];ev:Nums}

// ---------- sindicate și regiuni (soc) ----------
export interface SocUn{an:number;pm:number;ps:number;pa:number;last:number|null;lm:Month|null;br:number;cd:Month}
export interface SocDisp{id:number;b:string;ask:number;off:number;min:number;dl:Month;st:number;m0:Month;sup:number;med:number}
export interface SocRef{m0:Month;m1:Month;mode:'leg'|'no';camp:number;poll:number;pErr:number;done:number;res:number}
export interface SocReg{n:string;lon:number;lat:number;p:number;g:number;sup:number;r:string;i:number;au:number;ref:SocRef|null;auM?:Month;cd?:Month;icd?:Month;out?:number}
export interface SocReq{id:number;r:number;want:number|'ref';dl:Month;m0:Month}
export interface SocOut{n:string;m:Month;p:number;g:number}
export interface SocHist{m:Month;t:string;k:string}
export interface SocAiEff{g:number;st:number;m:Month}
export interface SocCd{grv:Month;reg:Month;sgrev:Month;sreg:Month}
export interface SocState{id:number;m0:Month;un:Record<string,SocUn>;d:SocDisp[];rg:SocReg[];rd:SocReq[];out:SocOut[];h:SocHist[];ai:{cd:Nums;ef:Record<Id,SocAiEff>};c:SocCd}

// ---------- știința (stiin) ----------
export interface StiinQ{k:string;p:number}
export interface StiinSh{i:Id;k:string;m:Month}
export interface StiinEt{ai?:number;gen?:number}
export interface StiinState{t:Nums;q:StiinQ[];sh:StiinSh[];w:Record<Id,Nums>;lic:Record<string,Month>;lv:number;et?:StiinEt}

// ---------- armata pe modele (mil) ----------
/** [categorie, nume, producători, preț mil. $, generație, luni, loturi, anul intrării în producție]; x bonus de eficiență */
export type ArmModel=[string,string,Id[],number,number,number,number[],number?]&{x?:number};
/** Comandă: md modelul, q bucăți, g putere câștigată, d livrate deja, r plata pe lună */
export interface ArmOrder{k:string;g:number;t:number;r:number;md?:string;q?:number;T?:number;d?:number;
 /** furnizorul; luni de când contractul e blocat */
 u?:Id;bk?:number}
export interface ArmOwn{k:string;v:ArmModel;j:string;m:Month;x:number}
/** Proiect de cercetare: l cât de îndrăzneț, p partenerul, ph etapa, w așteaptă o decizie */
export interface ArmProj{id:number;k:string;l:number;n:string;p:Id|null|undefined;t:number;T:number;ph:number;c:number;w?:number}
export interface ArmInh{k:string;q:number;t:number;T:number;d:number;a:number}
/** n cumpărate, own modele proprii, rs cercetare, inh contracte vechi, w ce au luat alții, up întreținere, nw intrate în producție, rt retrase */
export interface ArmState{n:Nums;/** bucăți comandate ca înlocuire a pierderilor */rep?:Nums;own:ArmOwn[];rs:ArmProj[];inh:ArmInh[];w:Record<Id,Nums>;up:number;id:number;nw:Nums;mw?:number;rt?:Nums;mz?:Nums;rz?:Nums;wk?:ArmWork[];ra?:number;sv?:number}

// ---------- rebeli și războaie civile (reb) ----------
export type RebK='sep'|'guv'|'gri';
export type RebSt='of'|'con'|'apa';
export interface RebLoad{g:number;st:number;rev:number;exp:number}
/** p partea ținută din fiecare provincie, f forța, hg ajutor pentru guvern, sup susținere, ex oboseală, tru luni de armistițiu, nx când mai vorbiți, lo luni fără teren, cx țin capitala de la început, wr ai fost avertizat */
export interface Rebel{id:number;c:Id;k:RebK;n:string;y:number;p:Nums;st:RebSt;f:number;hg:number;sup:number;ex:number;tru:number;m0:Month;nx:Month;lo:number;real?:number;b?:RebLoad;cx?:number;wr?:number}
export interface RebState{v:number;L:Rebel[];id:number;cd:Nums;hi:ModLog[];hot:Nums;pd:Record<Id,{g:number;st:number;m:Month}>;cr?:number}

// ---------- frontul (front) ----------
export interface FrontTr{t:Month;n:number;by:Id|null}
export interface FrontCed{l:Id;w:Id;q:number;m:Month}
export interface FrontState{am:number;pl:number;mb:number;mbn:number;tr:FrontTr[];h:ModLog[];ced:FrontCed[];lm:number;fc:Nums;dez:Nums;tac:Month}

// ---------- arme nucleare (atom) ----------
export type AtomKind='dem'|'mil'|'baz'|'ora'|'tot';
export interface AtomStrike{m:Month;by:Id;to:Id;n:number;k:AtomKind;d:number}
export interface AtomOrder{id:Id;k:AtomKind;m:Month}
export interface AtomState{u:Nums;al:number;th:Nums;str:AtomStrike[];ash:number;q?:AtomOrder|null}

/** Modernizare în lucru: q bucăți din modelul k */
export interface ArmWork{k:string;q:number;t:number;T:number}

// ---------- populația pe vârste (dem) ----------
/** p partea fiecărei grupe de cinci ani, im regula pentru străini, ra vârsta de pensionare [bărbați, femei], r0 cea de la început, rt schimbarea în curs, h [populație, vârsta medie, muncitori la un pensionar] pe ani, x oameni care fug sau vin, k0 pensionari la un muncitor la început, pn costul pensiilor, w0 partea celor care muncesc la început, z spor pe an, px cost adăugat, fb bonus de naștere */
export interface DemState{p:Record<Id,number[]>;im:number;ra:number[]|null;rt:{a:number[];b:number[];m:Month;t:number}|null;h:number[][];x:Record<Id,number>;c:Nums;r0?:number[];k0?:number;pn?:number;w0?:number;z?:number;kl?:number;px?:number;fb?:number}

// ---------- provinciile (prov) ----------
export interface ProvInd{m:Month;pop:number;gdp:number}
export interface ProvEff{g:number;st:number;inf:number;exp:number;rev:number;mig:number;m:Nums}
export interface ProvState{v:number;ow:Record<string,Id>;w:Record<string,[number,number]>;un:Nums;ind:Record<string,ProvInd>;cu:number;re:number;sh:Nums;cd:Nums;clm:Record<string,Month>;au:Nums;hi:Nums;b0:ProvEff|null;lg:ModLog[]}

// ---------- refugiați și foamete (oam) ----------
export interface OamFamine{m0:Month;l:number;d:number}
export interface OamEff{g:number;st:number;inf:number;exp:number;rev:number;m:Nums}
export interface OamState{c0:number;m0:Month;r:Nums;f:Record<Id,OamFamine>;fw:Nums;a:Nums;pol:number;int:number;st:number;stT:number;ra:number;bn:number;bm?:Month;wp:number;w:number;nw:Month;cd:Nums;h0?:Nums;sh?:Nums;b0?:OamEff}

// ---------- instituțiile și forma de stat (ist) ----------
export interface IstQ{k:string;l:number;from:number;m0:Month;m1:Month;ref:number;b:number;pm:Month;stg:'vote'|'ref'}
export interface IstTr{r:string;ph:number;m0:Month;nx:Month;sup:number;pm:Month;skip:number;auth:number}
export interface IstOther{p?:Nums;r?:string}
export interface IstState{v:number;r:string;r0:string;p:number[];p0:number[];x:number[];q?:IstQ|null;tr?:IstTr|null;cd:Nums;o:Record<Id,IstOther>;lg:ModLog[];el?:number}

// ---------- spațiul (spatiu) ----------
export type SpatiuSatK='com'|'obs'|'mil';
export type SpatiuMisK='son'|'om'|'baz';
export type SpatiuModK='loc'|'ene'|'ghe'|'met'|'hel'|'lab';
export type SpatiuCoop='USA'|'CHN'|'own'|null;
export type SpatiuLaw='un'|'bilat'|'free'|null;
export type SpatiuSat=Record<SpatiuSatK,number>;
export type SpatiuMod=Record<SpatiuModK,number>;
export interface SpatiuUp{k:SpatiuModK;t:number;T:number;ins:number}
export interface SpatiuBase{id:number;o:Id;p:Id[];site:string;n:string;mod:SpatiuMod;c:number;h:number;m0:Month;up?:SpatiuUp|null;hw?:number;safe?:Nums}
export interface SpatiuMis{k:SpatiuMisK;site:string;t:number;T:number;p:number;ins:number}
export interface SpatiuAi{lv:number;sat:Partial<SpatiuSat>;p:Id[];omT:number;bzT:number;nxt:number}
export interface SpatiuState{lv:number;sat:SpatiuSat;b:SpatiuBase[];ms:SpatiuMis[];w:Record<Id,SpatiuAi>;he:number;coop:SpatiuCoop;log:ModLog[];nid:number;sv:Record<string,Id[]>;om:Nums;bz:Nums;law:SpatiuLaw;pr:number;lastN:number;cdAv:number;cdVec:number;cdLeg:number}

// ---------- politica pentru familii (fam) ----------
export type FamK='con'|'imp'|'flx'|'dis'|'fin'|'alo'|'cas';
export type FamLv=Record<FamK,number>;
export interface FamState{lv:FamLv;lv0:FamLv;x:FamLv;cd:Partial<Record<FamK,Month>>;pl:number;pl0:number;rpl:number;fw0:number;a10:number;kg0:number;gap0:number;sh020:number;sh590:number;tfr0:number;own0:number;cost0:number;mar:number;mar0:number;marM:Month|null;marT:number;hab:number;evCd:Month;newsM:Month;dsk:number;cmp:number;cmpM:Month;sch:number;schG:number;ly:number;h:number[][]}

// ---------- regulile statului (isp) ----------
/** Efecte pe cele patru trepte */
export interface IspE{g?:number[];st?:number[];inf?:number[];lib?:number[];corr?:number[];law?:number[];put?:number[]}
/** g grupa, t 'cons' sau 'lege', c cost politic, l [nume, descriere] pe trepte */
export interface IspPar{g:string;t:'cons'|'lege';c:number;n:string;l:string[][];e:IspE}
export interface IspReg{n:string;gov:Gov;ex:string;d:string;p:Nums}

// ---------- urme păstrate în stare ----------
/** Dosar european încheiat: ok adoptat, p partea populației, pt pragul, n țări pentru, t total, v votul tău */
export interface EuPast{k:string;T?:string;m:Month;ok:number;p:number|null;pt:number|null;n:number;t:number;v:number|null}
/** Ce a schimbat ultima decizie în buget: x total, k domeniul cel mai atins, p sume permanente, b soldul */
export interface BudMark{x:number;k?:string;p:{k:string;x:number}[];b:number}
/** Cum a fost ales începutul, ca partida să poată fi reluată la fel */
export interface StartMemo{op?:StartOpt['op'];par?:StartOpt['par'];np?:StartOpt['np'];len:number}
/** Fotografia economiei la preluarea puterii */
export interface StartSnap{m:Month;gdp:number;un:number;inf:number;db:number;bal:number;corr:number;ix:Nums;pw:number}
/** Frontul unui război: ținta, presiunea pe trei sectoare, epuizarea, pierderile */
export interface WarX {g: string | null; gm: number; p: number[]; pr: number[]; ep: number[]; em: number; ka: number; kd: number; lf: number; br: number; lm: number; schP: number; regP: number; narP: number; s0?: number}

// ---------- muniția pe feluri (muni) ----------
export type MuniK='am'|'r'|'a'|'d';
/** r rachete, a antiaeriană, d drone (luni de luptă); fo ce fac fabricile întâi; lo ritmul loviturilor; W depozitele din războaie; dm pagube la tine, de la alții */
export interface MuniState{r:number;a:number;d:number;fo:string;lo:number;ti:string;tr:{k:'r'|'a'|'d';n:number;t:Month;by:Id|null}[];W:Record<number,{a:number;d:number}>;dm:number;de:Nums;cm:number;cd:Nums;h:ModLog[]}

// ---------- rutele maritime (mare) ----------
/** k strâmtoarea, by cine o ține, vs doar pentru cine (null pentru toți), p partea oprită din nave, ok cine are voie */
export interface MareStr{k:number;by:Id;vs:Id|null;m:Month;p:number;ok:Id[]}
export interface MareState{st:MareStr[];bl:{by:Id;to:Id;m:Month;p:number}[];es:number;ls:Nums;cd:Nums;h:ModLog[]}
