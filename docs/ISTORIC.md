# Șef de stat: plan după Geoplanetical

Surse: videoul „Geoplanetical First Look” (transcrierea completă și circa 25 de cadre), pagina de Steam a jocului și codul nostru, așa cum era pe 28 decembrie 2026, ora 01:33.

## Pe scurt

Geoplanetical ne depășește în două locuri mari:

1. **Globul.** Totul se întâmplă pe un Pământ 3D, iar panourile stau peste el. La noi harta e o bandă plată deasupra unei pagini.
2. **Lumea vie.** Acolo, celelalte țări au buget, legi, crize și cereri către tine. La noi, o țară străină are doar creștere, stabilitate, populație, forță militară și alegeri trase la sorți.

Cu acestea două aș începe. Restul (epidemii, ONU, sectoare, război nuclear, Luna) se așază peste ele.

Noi stăm deja mai bine la: cote reale de taxe, UE cu Consiliu, Parlament și Schengen, modele reale de arme și arme inventate, partid propriu, editor, limba română, un singur fișier care merge fără internet.

## Ce are el și ce avem noi

| Domeniu | Geoplanetical | Șef de stat acum | Ce facem |
|---|---|---|---|
| Hartă | Glob 3D, satelit sau politic, zi și noapte | Hartă plată, 5 straturi | Etapa 1 |
| Ecran | Meniu în stânga, panou, glob, agendă în dreapta | File sus, pagină care se derulează | Etapa 1 |
| Alte țări | Buget, legi, alegeri, sancțiuni, alianțe, războaie proprii | Câțiva indicatori, alegeri și conflicte la întâmplare | Etapa 2 |
| Crize între state | Cerere, linie roșie, presiune, mobilizare, retragere | Relații și război direct | Etapa 3 |
| ONU | Consiliu de Securitate, veto, candidatură | Un singur eveniment cu vot | Etapa 3 |
| Discuții cu lideri | Compliment, insultă, cerere, memorie | Vizită oficială | Etapa 3 |
| Sancțiuni | 8 feluri, cu motiv și condiție de ridicare | Un singur fel | Etapa 3 |
| Economie | Sectoare cu venituri, costuri, profit, cotă de stat | Creștere generală și taxe detaliate | Etapa 4 |
| Trezorerie | Împrumut, rambursare, tipărire de bani, oprirea plăților | Fond, datorie, FMI | Etapa 4 |
| Energie și transport | Centrale, conducte, rute puse pe hartă | Avem construcțiile și curentul, dar nu pe hartă | Etapa 4 |
| Epidemii | Boli separate, valuri, restricții, granițe | Un singur eveniment | Etapa 5 |
| Societate | Piramida vârstelor, migrație, comunități, regiuni | Grupuri sociale | Etapa 5 |
| Climă și dezastre | Uragane pe hartă, gheață care se topește, temperatură | Evenimente cu inundații și cutremur | Etapa 5 |
| Război | Fronturi, obiective, muniție, provincii ocupate | Un singur indicator de front | Etapa 6 |
| Nuclear | Cameră de comandă, ținte, iarnă nucleară | Descurajare, fără lovituri | Etapa 6 |
| Cercetare | Arbore de tehnologii | Doar arme noi | Etapa 7 |
| Spațiu | Baze pe Lună, heliu-3, Marte | Un eveniment | Etapa 7 |
| Multiplayer | Până la 8 jucători | Nu | Nu acum |

## Grafica

### Ce luăm ca idee

- Globul umple ecranul și rămâne vizibil tot timpul.
- Un panou se deschide peste el, fără să schimbi pagina.
- Agenda din dreapta spune ce se înrăutățește, ce termene vin și ce trebuie urmărit.
- Indicatorii de sus se pot apăsa și duc la ecranul unde îi schimbi.
- Fiecare subiect își schimbă harta: energia arată centralele, transportul arată rutele, camera nucleară face totul roșu.
- Știrile mari apar ca o bandă de televiziune.

### Ce nu copiem

- Aspectul lui: gri închis cu auriu, sigla, textele, imaginile. Rămânem la literele noastre înalte și la galbenul nostru, pe bleumarin de noapte.
- Textul foarte mic. În video, multe panouri abia se citesc. Păstrăm minimum 14px și butoane de cel puțin 40px.
- Meniul stufos. El are nouă domenii cu multe subpagini. Noi grupăm cele 12 file în șapte.

### Ecranul nou

```
┌ România · feb 2027 ── Încredere · Capital · Fond · Deficit · Inflație ── [Luna următoare] ┐
│ Țara      ┌ Panou ──────────────┐                                    ┌ Agenda ──────────┐ │
│ Oameni    │ Buget               │                                    │ Cer un răspuns   │ │
│ Bani      │ ...                 │            GLOBUL                  │ Se înrăutățește  │ │
│ Lucrări   │                     │                                    │ Termene          │ │
│ Lume      │                     │                                    │ De urmărit       │ │
│ Armată    └─────────────────────┘                                    └──────────────────┘ │
│ Istoric                          Straturi: Relații · Alianțe · Energie · Războaie         │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

| Grup nou | Filele de azi |
|---|---|
| Țara | Birou, Legi, Guvern |
| Oameni | Oameni și putere, partide |
| Bani | Buget, trezorerie, sectoare |
| Lucrări | Construcții, Resurse, energie |
| Lume | Diplomație, UE, ONU |
| Armată | Armată, războaie |
| Istoric | Clasamente, Bilanț |

Pe telefon, globul stă sus, panoul urcă de jos ca o foaie, iar agenda devine un buton cu număr.

### Cum construim globul

- **Sfera:** WebGL scris de noi, fără o bibliotecă 3D mare. Imagini NASA pentru zi și pentru luminile nopții, plus nori, margine de atmosferă și o linie zi/noapte care se mișcă odată cu luna.
- **Granițele:** desenate deasupra cu `d3-geo`, pe care îl avem deja, în proiecție ortografică. Rămân clare și când te apropii de România.
- **Culorile pe straturi:** cele cinci moduri de azi se păstrează și se colorează la fel pe glob.
- **Două vederi:** Satelit și Politic, dintr-un comutator.
- **Rezervă:** harta plată de azi rămâne pentru telefoane slabe și calculatoare fără WebGL.
- **Mărimea:** fișierul are acum circa 1 MB. Limita propusă e 6 MB, tot un singur fișier, tot fără internet.

De verificat înainte: condițiile de folosire pentru imaginea exactă de zi. Pentru luminile nopții din 2016 am găsit mențiunea că sunt domeniu public în SUA; pentru cea de zi încă nu am confirmat.

## Etapele

Fiecare etapă lasă un joc care merge. Mărimea e relativă, de la mic la foarte mare.

### Etapa 0: terminăm ce e în lucru
Sesiunea „Joc de simulare geopolitic” scrie acum banii din decizii, președintele, toate ministerele, negocierile și alianțele electorale. Nu începem peste ea, fiindcă ating aceleași fișiere (`engine.js`, `events.js`, `ui.js`).

**Gata când:** versiunea ei e livrată și testele trec.

### Etapa 1: globul și ecranul nou (mare)
- Globul, cu cele două vederi, straturile de azi și căutare de țară cu zbor până la ea.
- Meniul în stânga, panoul, agenda în dreapta, banda de știri.
- Raportul de preluare: la început vezi starea țării, calendarul și ce recomandă guvernul.
- Animația lunii: soarele se mișcă, știrile curg, apoi jocul se oprește la decizie.
- Fișiere: `globe.js` nou; `map.js` rămâne ca rezervă; `ui.js` și `style.css` se rearanjează.

**Gata când:** tot ce se putea face înainte se poate face și acum, pe calculator și pe telefon, iar globul se rotește fluid pe un laptop obișnuit.

### Etapa 2: lumea vie (mare)
- Fiecare țară primește buget, datorie, inflație, orientarea guvernului, două sau trei obiective și o listă de rivali.
- În fiecare lună alege ce face: taxe, legi, înarmare, acorduri, sancțiuni, alianțe.
- Țările îți trimit cereri cu termen. Dacă nu răspunzi, tăcerea se ține minte.
- În fișa unei țări vezi ce vrea și de ce s-a purtat așa cu tine.
- Fișier nou: `ai.js`, chemat din `world()`.

**Gata când:** într-o partidă de zece ani fără nicio acțiune a ta, lumea produce crize, acorduri și schimbări de guvern cu motive care se pot citi, fără economii scăpate de sub control.

### Etapa 3: diplomație și crize (medie)
- Criza în trepte: cerere, linie roșie, presiune economică, mobilizare, apoi retragere sau război. Cu cronologie și cu cine susține pe cine.
- Consiliul de Securitate: membri permanenți cu veto, candidatură pentru un loc ales, rezoluții.
- Sancțiuni pe feluri (energie, arme, bănci, tehnologie, metale, lux), cu motiv și condiție de ridicare.
- Convorbiri cu lideri: ton, cerere, ofertă. Țara ține minte.
- Organizații fondate de tine, cu reguli proprii.

### Etapa 4: economie pe sectoare (mare)
- 12 sectoare: venituri, costuri, salarii, profit, cotă de stat. Naționalizare, vânzare sau cooperativă.
- Trezoreria: împrumuți, rambursezi, tipărești bani, oprești plățile. Fiecare cu urmările lui.
- Lanțuri scurte: petrol, gaze, curent, metale, hrană, cipuri. Fără gaze scade curentul, apoi fabricile, apoi taxele.
- Centrale, conducte, porturi și rute puse pe glob.
- Începem cu circa 12 mărfuri. El are peste 100, dar atâtea ar îngropa jucătorul în tabele.
- (cerut) Limitarea exportului de materii prime: cotă sau interdicție pe fiecare, cu prelucrarea acasă, în trepte deschise prin cercetare.
- (cerut) Conductele duc și carburanți, nu doar țiței și gaze. Țările își umplu întâi rafinăriile, apoi exportă țiței.
- (cerut) Când mărești un sector, vezi ce lipsește pe tot lanțul și poți investi în lanțul întreg dintr-un buton. Lanțurile rămân scurte, ca să se înțeleagă dintr-o privire.

### Etapa 5: oameni, boli, climă (medie)
- Epidemii cu valuri, spitale pline, vaccinare, restricții și controale la graniță.
- Piramida vârstelor, migrația, presiunea pe pensii.
- Greve cu sindicate reale ca parteneri de negociere: cerere, ofertă, termen.
- Regiuni cu cereri de autonomie și referendum.
- Uragane, secete și incendii care se văd pe glob. Temperatura crește după cât se poluează.

### Etapa 6: război (mare)
- Scopul războiului, prioritatea fronturilor, muniție și rezerve.
- Teritoriul ocupat se vede pe glob, iar pacea se negociază pe el.
- Camera nucleară: ecran roșu, ținte, estimarea pierderilor, confirmare în doi pași, răspunsul celuilalt.
- După lovituri: cenușă care acoperă globul, frig, recolte pierdute și în țările neatinse.
- (cerut) La înarmare: echipamentul care nu mai poate fi modernizat poate fi scos din uz. Alegi exact ce generație sau ce model retragi. Dacă nu alegi, pleacă întâi cele mai vechi.

Stadiu la 28 decembrie 2026: toate cele 13 etape sunt gata și testate.
- `front.js` (Gemini): scopul războiului, trei sectoare de front cu priorități, muniție (stoc, fabrici, cumpărare), rezerve și mobilizare, pierderi, pacea pe clauze. Se leagă de `stepWars`, `peaceTerms`, `settle` și `victory` din `engine.js`; `w.f` rămâne indicatorul de bază.
- `atom.js` (Gemini): ținte, estimarea pierderilor, confirmare în doi pași, răspunsul celuilalt, cenușă, frig, recolte. Înlocuiește varianta „Continui” din cartonașul `nuclear` (`events.js`).
- `ocup.js` (Gemini): strat pe glob cu teritoriul ocupat și cenușa, după modelul `dez.js`.
- `retr.js` (Gemini): scoaterea din uz pe model și generație, implicit cele mai vechi întâi. Se leagă de `cnt` și `tick` din `mil.js`.
- Ecranele, legarea în motor și testele: Claude.

### Etapa 7: știință și spațiu (medie)
- Arbore de cercetare: energie, medicină, agricultură, digital, spațiu, armată. Armele noi de azi intră în el.
- Baze pe Lună: gheață, metale, heliu-3 pentru fuziune, spre finalul unei partide lungi.
- Marte doar dacă Luna se dovedește distractivă.

### Etapa 8: populația pe grupe de vârstă (cerută după Etapa 7)
- Fiecare țară are populația pe 17 grupe de vârstă. Piramida din Etapa 5 se face direct așa.
- Bătrânii dau costul pensiilor, adulții dau forța de muncă. Creșterea depinde de oamenii care au de lucru.
- Soldații vin din grupele de adulți. Cei care mor în război lipsesc apoi din economie.
- Refugiații pleacă din zonele lovite și intră în piramida țărilor mai sigure.
- Iarna grea, poluarea și praful nuclear scad recoltele și pot aduce foamete.
- Nașterile cresc puțin și încet, cu bani și legi pentru familii. Reper din jocul văzut: cam 30% la efort maxim.

- (cerut) Legi pentru familii: concediu parental împărțit între părinți, întoarcerea la muncă și program flexibil, protecție împotriva discriminării, acces garantat la creșă și grădiniță.
- (cerut) Creșele și grădinițele sunt tip de clădire, cu finanțare de la privată la publică. Sprijin pentru prima locuință și pentru familiile cu copii.
- (cerut) Urmări: nașteri, vârsta la primul copil, munca femeilor și a părinților, venitul familiilor, cererea de creșe și școli, îmbătrânirea, cheltuielile și taxele. Fiecare politică are un preț.
- Vârsta minimă la căsătorie, 18 ani, ca reformă pentru țările unde e mai mică. Vârsta consimțământului nu intră în joc.

### Etapa 9: provincii, cultură și religii (cerută)
- Țările sunt făcute din provincii, nu invers. Așa anexarea, independența și ocuparea se fac bucată cu bucată.
- Fiecare provincie are populație, economie, cultură și religie. Pornirea trebuie să fie corectă și stabilă pentru toate țările.
- Culturile și religiile contează la stabilitate, migrație, autonomie și separatism, în stilul Victoria 3. Fără caste la început.
- Se leagă de harta teritoriului ocupat din Etapa 6 și de refugiații din Etapa 8.

### Etapa 10: statul din parametri (cerută)
- În loc de un regim fix, fiecare stat e descris prin parametri: cine numește guvernul, mandatele, tipul de alegeri, puterea președintelui, a justiției, a armatei, a regiunilor.
- Fiecare țară pornește cu valorile ei, iar jucătorul le poate schimba. Regimul afișat rezultă din ele.
- Sisteme cu reguli diferite: monarhie absolută, constituțională sau parlamentară, democrație prezidențială sau parlamentară, regim autoritar. Se trece de la unul la altul prin reforme constituționale, cu urmări.
- Parlamentul (cu Senat, unde există) propune singur legi și votează bugetul, după puterile din constituție.
- Miniștrii au experiență și ideologie, care contează la rezultate și la stabilitate.
- Întâi câteva zeci de parametri care schimbă jocul, apoi mai mulți. Valorile estimate sunt marcate cu ≈.

### Etapa 11: transport detaliat și firme private (cerută)
- Transport public pe trepte: tramvai, metrou, tren de călători, tren de marfă, mare viteză. Gări și aeroporturi pe niveluri. Indice de mers pe jos.
- Cererea de mașini scade unde transportul public e bun. Pârghii: taxă pe aglomerație, taxă pe carburant, obligația de mașini electrice.
- Cifre urmărite: costul logisticii, durata navetei, aglomerația, întreținerea (ca să nu se construiască mare viteză peste tot).
- Firme private care apar singure unde e câștig, cresc, fuzionează sau dau faliment și fac lobby împotriva regulilor care le lovesc.
- Pe fiecare sector alegi: monopol de stat, concesiune, piață liberă sau închis capitalului străin.
- Impozitul pe profit are cote separate pentru firme mici, mijlocii și mari, plus o cotă pentru firmele străine. În UE, o cotă mai mare pentru firme din alt stat membru e blocată sau aduce o procedură de la Bruxelles.
- Firmele de stat din același sector se pot uni (inclusiv după o anexare), cu o perioadă de integrare în care merg mai slab și costă. Se pot despărți, ca să vinzi doar o ramură. Se pot redenumi.
- Fiecare firmă de stat are un scop: profit pentru buget, export sau aprovizionarea țării întâi. Fiecare scop are un preț.
- Se leagă de autostrăzile de acum și de sectoarele din Etapa 4.

### Etapa 12: firme care produc în alte țări (cerută)
- Firmele de stat și cele private deschid capacități de producție în alte țări, unde condițiile sunt bune. Nu doar cumpără acțiuni.
- Gazda câștigă producție, locuri de muncă și taxe. Firma își duce acasă o parte din profit, iar asta apare în balanța de plăți.
- Trimiți propuneri de investiții, faci filiale comune, permiți, limitezi sau interzici capitalul străin în sectoarele strategice.
- Dacă statul are o parte din firmă, primește dividende. Bunurile din străinătate pot fi lovite de sancțiuni sau de o criză.
- Se leagă de sectoarele din Etapa 4 și de firmele private din Etapa 11.

### Etapa 13: interese ascunse (cerută)
- Politicieni cu ambiții, loialitate, integritate, avere și legături în afară. Relațiile dintre lideri merg separat de relațiile dintre țări.
- Corupție, numiri de rude, oligarhi, scandaluri, lupte interne.
- Spionaj și amestec străin: alegeri influențate, agenți dubli, șantaj, scurgeri de informații.
- Concesiuni pe zăcăminte și pe infrastructură în alte țări, pe termen lung.
- Înțelegeri secrete care pot ieși la iveală peste ani. Exemplul cerut: sprijin electoral din afară în schimbul unei mine pe 30 de ani, apoi dezvăluirea, protestele, ancheta și criza.
- Limită: mita, șantajul și averile ascunse apar doar la personaje inventate. Conducătorii reali rămân cu numele și funcția.

Ordinea cerută: 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, pe rând, cu o parte din cod scrisă de Gemini la fiecare.

## Lista din 28 decembrie 2026

Vine din comparația nouă cu Geoplanetical, făcută în sesiunea de planificare. Luăm ideile, nu textele, imaginile sau aspectul lui. Punctele merg pe rând, fiecare testat și livrat înainte de următorul.

1. **Echilibrul războaielor. Livrat pe 28 decembrie 2026.** Într-o partidă (România, ianuarie 2027 - august 2028), teritoriul ocupat a urcat de la 19% la 42% în Ucraina și de la 4% la 59% în Iran. Se măsoară pe mai multe partide, apoi se reglează doar dacă se confirmă.
2. **Rebeli și războaie civile. Livrat pe 28 decembrie 2026.** Pornesc din tensiunea provinciilor și din crize politice sau sociale. Ocupă provincii, au trupe, acceptă armistiții și negocieri. Pot duce la autonomie, independență sau reunificare. Se leagă de prov.js, soc.js, ocup.js, front.js.
3. **Banca centrală și bursa. Livrat pe 28 decembrie 2026.** Dobânda, ținta de inflație, independența băncii, rezervele valutare și de aur, cursul. Bursa cu firmele existente: listare, pachete cumpărate și vândute de stat, crahuri. Se leagă de trez.js, firme.js, ext.js. Companiile reale rămân după regulile de acum.
4. **Glob mai realist. Livrat pe 28 decembrie 2026.** Nori, luminile orașelor noaptea, gheață care crește și scade cu anotimpul, relief mai fin. Un singur fișier, fără internet. Imaginile din afară se descarcă doar cu acordul tău.

Detaliu mic: la „Preiei conducerea”, deficitul e scris la fel în ambele coloane.

Lăsate deoparte: Antarctica, criptomonedele. Lipsuri găsite, fără să fie pe listă: Marte, arme chimice și biologice, cabluri submarine, federații de state, mai multe legi, muzică.

## Ce las deoparte

- **Multiplayer.** Cere server și alt fel de salvare. Îl discutăm când jocul e stabil.
- **Portrete făcute cu AI și voci.** Ar umfla fișierul. Păstrăm chipurile desenate de noi.
- **Trăsături și familii pentru lideri reali.** El folosește lideri inventați; noi avem nume reale. Nu inventăm caracter sau viață privată pentru oameni adevărați. Trăsăturile rămân la personajele fictive, iar purtarea unei țări vine din interesele ei.

## Riscuri

| Risc | Ce facem |
|---|---|
| Salvările vechi nu mai merg | Versiune nouă de salvare, care completează ce lipsește |
| Globul merge greu | Calitate redusă automat, apoi harta plată |
| Țările străine strică echilibrul | Testele care joacă singure toate țările rulează după fiecare etapă |
| Prea multă informație | Agenda arată doar ce cere atenție, detaliile stau la o apăsare distanță |
| Două sesiuni scriu în aceleași fișiere | O singură sesiune lucrează la joc odată |

## Ordinea recomandată

0 → 1 → 2 → 3, apoi alegi între economie (4), oameni și climă (5) și război (6). Știința și spațiul (7) vin la urmă.

Pun globul primul fiindcă centralele, crizele, epidemiile și războiul au toate nevoie de el ca să se vadă.

## Taxe neplătite și comerț (28 decembrie 2026)

Livrat. Colectarea taxelor se schimbă lent după corupție, administrație și șomaj; punctul de pornire e TVA neîncasată în 2023 (Comisia Europeană) pentru 29 de țări și o estimare la celelalte. Comerțul ține cont de granițe, blocuri, acorduri, relații, războaie și energie. Efectul sancțiunilor asupra celui care le pune folosea deja ponderea comerțului.

## Prețuri, armament, petrol (28 decembrie 2026)

Livrat. Supărarea din prețuri crește fără salt la 14%. Armamentul trimis are plafon după armata care îl primește și se consumă cu 12% pe lună de luptă. Prețul petrolului ține cont de toate țările producătoare aflate în război și de strâmtoarea Ormuz (90 $ la început, 73 $ pe timp de pace). Condiția ultimatumurilor din engine.js e corectă: se aplică doar în opoziție, la putere amenințările vin din criza.js.

## Trecerea la TypeScript

Regula: codul se mută 1:1, fără nicio regulă de joc schimbată. După fiecare grup, rezultatele trebuie să fie identice cu reperul.

- Gata: `base.ts`, `tax.ts`, `san.ts`, `engine.ts`, plus `types.ts` (forma stării), `laws.d.ts`, `world.d.json.ts`, `tax.d.json.ts`, `prop.d.json.ts`. Verificare strictă, zero erori.
- Gata, grupul 2: `eu.ts`, `par.ts`, `gov.ts`, `op.ts`, plus `pol.d.json.ts`. Uniunea, partidele, președintele, coaliția, alianțele și opoziția au acum tipuri proprii în `types.ts`.
- Gata, grupul 3 (împărțit cu Gemini): `eup.ts`, `criza.ts`, `onu.ts`, `talk.ts`, `pact.ts` (Claude), `umbra.ts`, `spion.ts`, `org.ts`, `parl.ts` (tipuri propuse de Gemini, verificate și aplicate cu `t/aplica.mjs`). Crizele, ONU, discuțiile, acordurile, culisele, serviciile, organizațiile și drumul legilor au tipuri proprii.
- Gata, grupul 4 (împărțit cu Gemini): `ai.ts`, `res.ts` (Claude), `ener.ts`, `bnc.ts`, `trez.ts`, `burs.ts` (tipuri propuse de Gemini, verificate și aplicate cu `t/aplica.mjs`). Guvernele celorlalte țări, cererile lor, zăcămintele, banca centrală, trezoreria și bursa au tipuri proprii.
- Gata, grupul 5 (împărțit cu Gemini): `tran.ts`, `lant.ts`, `ext.ts` (Claude), `firme.ts`, `compst.ts`, `phar.ts` (tipurile de la Gemini, verificate). `phar.ts` e desenul hărții provinciilor. Rămân 39 de fișiere `.js`.
- Reparate după migrare: impozitul pe firme (`brd(c,'corp')` din `tax.ts`) contează la șansa ca firmele să vină cu partea lor, în `sec.ts` și `lant.ts`; `take` din `dem.ts` împarte pierderile pe vârste cu împărțitorul corect, deci dispar exact câți oameni se cer; ancheta din Culise are titlu (`n` în `view` din `umbra.ts`); textul „o o reducere”. De aici, comparațiile cu `engine_ts0.cjs` diferă în partidele cu război, foamete, refugiați sau cote schimbate la impozitul pe firme.
- Gata, grupul 6 (împărțit cu Gemini): `sec.ts`, `con.ts` (Claude), `clima.ts`, `boli.ts`, `soc.ts`, `stiin.ts` (tipurile de la Gemini, verificate). Rămân 33 de fișiere `.js`.
- Gata, grupul 7 (împărțit cu Gemini): `mil.ts`, `reb.ts` (Claude), `front.ts`, `ocup.ts`, `dez.ts`, `atom.ts` (tipurile de la Gemini, verificate). `ocup.ts` și `dez.ts` sunt desenele de pe glob: zone ocupate și dezastre. Rămân 27 de fișiere `.js`.
- Gata, grupul 8 (împărțit cu Gemini): `retr.ts`, `dem.ts` (Claude), `prov.ts`, `oam.ts`, `ist.ts`, `spatiu.ts`, `fam.ts` (tipurile de la Gemini, verificate). `ist.ts` înseamnă instituțiile și forma de stat, iar `retr.ts` scoaterea din uz și modernizarea echipamentului. Rămân 20 de fișiere `.js`.
- Gata, grupul 9 (împărțit cu Gemini): `luna.ts`, `globe.ts`, `events.ts`, `editor.ts` (tipurile de la Gemini, verificate), `laws.ts`, `isp.ts`, `map.ts`, `face.ts`, `earth.ts` și cele zece fișiere cu date brute (Claude). Tipul provizoriu `Modul` a dispărut din `types.ts`. Scripturile `mkist`, `mktrd`, `mkprov` citesc acum fișierele `.ts` și dau aceleași date. Rămâne un singur fișier `.js`: `ui.js`.
- Grupa 10, ultima: `ui.ts` (interfața). Tot codul din `src/` este acum TypeScript strict, fără niciun fișier .js.
- În `t/`, scripturile `mk*.mjs`, `geo3.mjs` și `tip.mjs` scriu în `src/`: nu sunt teste.
- Migrarea la TypeScript este încheiată.
- `npm run check` verifică tipurile, `npm run build` verifică și construiește jocul.
- `node t/reper.mjs ROU,USA` compară lună de lună cu motorul de referință `t/engine_ts0.cjs`. `node t/salv.mjs salvare.json` face același lucru pe o salvare.
- `node t/reperop.mjs ROU,CHN` face aceeași comparație pentru opoziție, partid nou, alianțe, negocieri și dosare europene. `node t/cmpb.mjs cale/veche` arată dacă pachetul construit are aceeași logică.
- Raportul lunar: `src/cauz.ts` ține registrul în `s.cz19` (12 luni). Motorul îl anunță prin `CA.mark` după fiecare modul, iar `econ` prin `crestere`, `preturi`, `pib`; `bnc.ts` prin `curs`. Când se schimbă o formulă din `econ`, `revP`, `expP` sau `press`, se schimbă și lista ei din `cauz.ts` (`gT`, `iT`, `bT`, `qT`); `node t/cauz.mjs ROU,USA 36` arată dacă suma e exactă și dacă „Variații întâmplătoare” rămâne mic.
- Făcut: stocuri de muniție pe feluri (`src/muni.ts`), strâmtori închise, porturi blocate și escortă (`src/mare.ts`, `src/marh.ts`). Teste: `t/mare.mjs`, `t/marac.mjs`.

## Legi cu valori (28 decembrie 2026)

Livrat. Nouă legi au trepte: salariul minim (+5% până la +40%), vârsta de pensionare (+1 până la +5 ani), serviciul militar (6 până la 24 de luni), taxa pe carbon (25 până la 150 € pe tonă), subvențiile agricole, locuințele publice, tranziția verde, industria de apărare, vizele de muncă. Treapta se alege la vot; costul, voturile și reacțiile cresc cu ea, iar unele efecte cresc mai repede decât treapta (șomajul la +40%). O lege în vigoare își schimbă treapta printr-un vot nou, iar efectele trec treptat în 12 luni. Treapta de bază are m=1, deci partidele vechi și legile de la pornire dau aceleași efecte. Test: `node t/lv.mjs`.

## Diaspora și banii trimiși acasă (28 decembrie 2026)

Livrat în `src/dias.ts`. Fiecare țară are un stoc de plecați și banii pe care îi trimit acasă: ≈ 58 de țări pornesc din valori rotunjite după ONU și Banca Mondială, celelalte dintr-o estimare după migrație și venituri. Stocul crește cu emigrarea netă din `dem.ts` și scade cu întoarcerile și cu trecerea anilor. Banii cresc cu salariile din țările gazdă (3,5% pe an) și scad când `s.wg` arată o lume în criză. Efectele asupra economiei contează față de pornire: mai mulți bani înseamnă consum, taxe și puțină inflație; plecări peste nivelul de la început scad creșterea (meserii pierdute). Pârghii: programul de întoarcere (aduce oameni, scade banii), votul din străinătate (cântărește încrederea diasporei în sondaj, prin `poll`), taxa pe transferuri. Test: `node t/dias.mjs ROU,MDA`.

Legat după: fiecare țară are țările gazdă unde lucrează plecații (≈ 30 de țări din tabel, restul după atracție și vecinătate). Banii scad când gazda merge prost, e în război cu țara de origine sau îi blochează băncile. Gazdele plătesc banii care pleacă. Valuta netă, față de pornire, intră în `press` din `bnc.ts` (moneda se întărește) și 30% din ea în rezerve; termenul apare în raportul lunar la curs.

## Cabluri submarine (28 decembrie 2026)

Livrat în `src/cabl.ts` și `src/cabh.ts`. 13 coridoare reale între mări, cu câteva cabluri reale ca exemple. Fiecare țară își trimite internetul o parte pe uscat, prin vecini, iar restul pe coridoarele mărilor ei (din `MR.seasOf`). Ruperi pe lună: accidente (0,6%) și tensiune (războaie între țări de pe același coridor, strâmtori închise). Un coridor rupt pierde 15-70% din capacitate pentru 1-5 luni; 40% din trafic ocolește. Efect asupra creșterii și stabilității, pentru toate țările. Pârghii: paza (scade sabotajul pe coridoarele tale), internet prin satelit de rezervă, cabluri noi (24 de luni, +12% ocolire fiecare). La sabotaj bănuit pe un coridor al tău: decizie cu acuzare, anchetă sau tăcere; bănuitul e vinovat în 70% din cazuri. Pe glob se văd toate în ecranele Cabluri submarine și Rute maritime, iar cele rupte mereu. Test: `node t/cabl.mjs`.

## Uniri între state (28 decembrie 2026)

Livrat în `src/fed.ts`, ecranul Lume, Uniri. Trei forme: confederație (două state, piață comună: +0,1 până la +0,4 puncte de creștere după mărimea partenerului), federație (partenerul intră în țară, provinciile lui primesc autonomie) și unire (fără autonomie, mai puțin sprijin la ei). Candidați: vecini, țări cu ≥ 20% oameni de aceeași cultură, prieteni din regiune. Sprijinul de pornire vine din cultura comună, relație, diferența de dezvoltare, mărime, regim și din puterile mari care se opun. Partenerul poate refuza din prima (pauză un an). Campanie cu patru pârghii, apoi referendum în ambele țări (unde nu sunt alegeri, decide conducerea). Pierdut: pauză doi ani și 5 capital politic. La unire: PIB, oameni și datorie preiau partenerul (`PV.annex`), transferuri spre regiunile mai sărace zece ani, tot mai mici. Calibrare: România și Moldova, federație cu campanie, trece în 7 din 10 partide, unirea în niciuna fără investiții promise; Germania și Austria pică. Celelalte țări nu fac încă uniri între ele. Test: `node t/fed.mjs`.

## Arme chimice și biologice (28 decembrie 2026)

Livrat în `src/chim.ts`, subfila Armată, Chimice și biologice. Totul e abstract: niveluri, luni, urmări politice, fără detalii tehnice. Tratatele (≈ din memorie, cine nu le-a ratificat) se pot părăsi sau semna. Protecția are trei trepte (0, 0,02, 0,06% din PIB) și scade victimele și pagubele. Program secret pe fiecare tip: arme gata în 18 luni (chimice) sau 30 (biologice); se află cu ≈ 1-2% pe lună, mai des dacă ești în tratat, iar atunci inspectorii cer acces (decizie: primești, tragi de timp, ieși). Folosirea cere două clicuri în aceeași lună și 6 capital politic. Chimice: +30% forță pe front trei luni, victime, relații mult mai proaste, sancțiuni de la ≈ 30 de democrații, anchetă cu raport în trei luni. Biologice: epidemie de șase luni la țintă, poate trece la vecini și cu 30% înapoi la tine. Celelalte țări: doar Coreea de Nord pornește cu arsenal (≈ estimări publice); alte programe apar doar în joc, la regimuri nedemocratice care pierd un război, și se folosesc rar (0 în 3 partide de 10 ani). Puterea pe front intră prin `CW.forta` lângă `MU.forta`. Test: `node t/chim.mjs`.

## Marte (28 decembrie 2026)

Livrat în `src/marte.ts`, ecranul Lucrări, Marte. Cinci pași, fiecare îl cere pe cel dinainte: sondă pe orbită, robot, roci aduse acasă, echipaj (≈ 80 mld. $), așezare permanentă (≈ 50 mld. $ și aprovizionare anuală în trei trepte). Plecări doar în ferestrele de ≈ 26 de luni (prima în ianuarie 2029), drum de șapte luni; o misiune se poate comanda cât timp cea dinainte e în lucru, iar dacă aceea eșuează, cele de după se opresc. Plata e lunară, prin `exp`. Cerințe: zboruri cu oameni în programul spațial; pentru echipaj și așezare, programul lunar. Partenerul lunar (SUA sau China) scade costul la 40%. Primul echipaj și prima așezare aduc încredere, stabilitate și relații; un echipaj pierdut le scade. Decizii: avarie înainte de aterizare, furtună care pune așezarea în pericol. SUA și China au ținte simulate (echipaj între 2035 și 2042), doar la sosiri din ferestre; în 8 rulări de 20 de ani, SUA a fost prima de 6 ori. Ce s-a făcut până în 2026 e din date publice. Test: `node t/marte.mjs`.

## Apără legea, cercetare cu parteneri, bursa (28 decembrie 2026)

Apără legea, în `src/apl.ts`, în fereastra unei legi în vigoare. În primele 6 luni după vot, guvernul promite un rezultat pe 12 luni: șomajul, creșterea, inflația sau corupția, doar dacă legea le împinge în sensul bun, sau stabilitatea, oricând. Ținta e jumătate din efectul legii, cu un minim. Costă 4 capital politic; supărarea grupurilor lovite scade pe loc la jumătate. La termen: ținută, grupurile mai câștigă 1; încălcată, supărarea revine de 1,6 ori și pierzi 3 capital politic. Contractele flexibile în România, cu promisiunea pe șomaj: 3 ținute din 6 partide. Celelalte țări nu fac încă promisiuni. Test: `node t/apl.mjs`.

Cercetarea cu parteneri (`stiin.ts`): partenerul nu mai înjumătățește costul. Grăbește cercetarea cu 25% la relația 26 și până la 50% de la 85 în sus, socotit lună de lună. Se alege la pornire sau oricând după, se schimbă sau se renunță la el fără acord (2 capital politic, era 5). La final, o știre spune că și partenerul are tehnologia în aceeași lună. Test: `node t/stp.mjs`.

Bursa (`burs.ts`): o bursă nouă cere cel puțin două firme locale destul de mari (companii de stat întregi sau firme private cu capital de acasă, peste 0,01% din PIB); la pornire toate cele 55 de țări fără bursă îndeplinesc condiția. În pauza de trei luni dintre listări, o companie primește prioritate și intră singură la bursă la final, dacă ai 5 capital politic. Vânzarea unui pachet se face luna următoare, la prețul de atunci, și se poate anula până atunci. Cumpărarea arată costul cu comision și partea de după. Participațiile din străinătate (`ext.ts`) nu se pot vinde cât există sancțiuni pe bănci între tine și țara gazdă (`EX.frozen`). Test: `node t/bur.mjs`.

## Diplomație și sancțiuni (28 decembrie 2026)

Cedarea de provincii (`prov.ts`, `PV.give`): orice provincie a ta, în afară de capitală și de ultima, se poate ceda unui vecin sau țării de unde a venit (8 capital politic, fără întoarcere). Pleacă oamenii, economia, firmele de acolo și partea din datorie egală cu partea provinciei din PIB. Firmele nu au adresă: o firmă ține de o provincie după un hash, cu șansa egală cu partea ei din PIB (`FI.of`); pachetele statului în ele se vând pe loc. Relația cu cel care primește urcă cu 8 până la 30 de puncte, după mărime (25 la retrocedare); vecinii care nu se înțeleg cu el scad cu 3. Naționaliștii se supără, iar la o provincie de la început se supără toată țara. Bazele și trupele nu au încă provincie, deci nu pleacă cu ea. Dobrogea dată Bulgariei: −0,95 mil. oameni, −15 mld. $ datorie, relația +14.

ONU (`onu.ts`): dacă nu votezi o rezoluție îndreptată împotriva ta, ambasadorul votează singur împotrivă (`UN.autoNo`), iar ecranul spune asta dinainte.

Ofertele celorlalte țări către tine aveau deja o pauză de 20 de luni pe țară, deci nu se repetă mai des de un an; n-am schimbat nimic aici.

Sancțiuni (`san.ts`): contrabanda (`SN.leak`) ține de vecinii țintei care nu o sancționează și de mare: cu granițele deschise, efectul scade la jumătate în trei ani, ca înainte; cu toți vecinii alături, după trei ani rămâne ≈ 88%. Sancțiunile ONU strâng și ele granițele. Embargoul pe arme (`SN.armE`) merge în ambele sensuri: nu cumperi de la cei pe care i-ai pus sub embargo, nu le vinzi echipament celor care te-au pus sub embargo, iar contractele dintre celelalte țări îl respectă. Participațiile din străinătate rămân înghețate cât există sancțiuni pe bănci. Sancțiunile se ridică singure când ținta devine condusă din țara care o sancționează sau dintr-un prieten al ei, ori când cel care sancționează devine condus de o țară care nu sancționează.

Cererea de ridicare a sancțiunilor (`ai.ts`, `rid`) ține de interesul lor: o cer mai des cu cât îi doare mai mult, aproape deloc când relația e sub −55; dacă îi doare și au bani, pun pe masă o sumă, iar dacă vând energie și tu cumperi, oferă energie mai ieftină un an. Test: `node t/dip.mjs`.

## Război și tehnică lipsă (28 decembrie 2026)

Contracte blocate (`mil.ts`, `Y.stuck`): fiecare comandă de armament ține minte furnizorul. Dacă intră în război cu tine, îți pune sancțiuni sau există embargo pe arme într-un sens, statul major mută restul la alt producător (întârziere 20%, preț +10%); dacă nu există, contractul stă (fără plăți) și se anulează după 12 luni, cu banii plătiți pierduți. Producția proprie nu se blochează.

Reparații în războaie lungi (`engine.ts`): după 6 luni de război, fiecare parte recuperează lunar 0,8% din ce lipsește din forță (`mw`). În Rusia și Ucraina, după 24 de luni: ≈ 0,87 și 0,91.

Tehnică lipsă (`Y.gaps`, `Y.refill`): sub 93% tehnică funcțională, ecranele Arsenal și Războaie arată modelele lipsă și un buton care comandă tranșele necesare, cât permit cele șase comenzi și avansul. Ce e deja comandat ca înlocuire nu se cere a doua oară (`ar.rep`, se șterge la refacerea completă).

Jocul nu are divizii, escadrile sau baze militare, deci punctele despre unități, baze, capete de pod și infanterie din lista de referință nu au fost făcute. Test: `node t/razb.mjs`.

## Legi noi (28 decembrie 2026)

Livrat: 54 de legi în plus, 88 în total, în `src/lawsx.ts` (același format ca în `laws.ts`), cu două categorii noi, Sănătate și Tehnologie. Fiecare are un dezavantaj: cost la buget, creștere mai mică, un grup supărat, o condiție de regim sau atingerea statului de drept. `mand` (fără limită de mandate) și `ong` (registrul „agenți străini”) intră în grija Comisiei Europene, ca presa și judecătorii. Efectele sunt estimări de joc, iar listele de țări unde o lege e deja în vigoare sunt ≈, din memorie, nu verificate una câte una. Fără legi care dublează Culisele (declarații de avere, lobby, avertizori, procurori). Test: `node t/legi.mjs`.
