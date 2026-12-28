# Șef de stat: regulile vizuale

O cameră de comandă noaptea, cu globul în mijloc. Aceeași familie cu Media Mogul: titluri înalte și condensate, un singur accent galben, suprafețe plate, pe bleumarin de noapte. Valorile stau în `build/src/style.css`, la `:root`; aici e rolul lor.

## Culori
| Rol | Token | Valoare |
|---|---|---|
| Text principal, secundar | `--ink`, `--ink2` | #edf4fa, #a9bdcf |
| Text pe galben sau pe selecția deschisă | `--on` | #0b1a2b |
| Fondul panourilor, fundalul paginii | `--bg` | #0e1d30, #060f1c |
| Bara de sus, meniul, știrile | `--dk`, `--dk2` | #0b1a2b, #1d3650 |
| Accent: țara ta, acțiunea principală, grupul deschis | `--sun`, `--sun2` | #efc55c, #f7d584 |
| Cărți și butoane | `--soft`, `--soft2` | #172b42, #22394f |
| Butonul ales dintr-un `.seg` | `--sel` | #e3edf5 |
| Câmpuri | `--inp` | #0a1828 |
| Umplerea barelor | `--fill` | #8fbbdd |
| Rândul tău | `--pale` | #3a3417 |
| Linii | `--line` | #2c445d |
| Bine, rău, război | `--up`, `--down`, `--war` | #5fd9a8, #ff9485, #c93a2e |
| Focus de tastatură | `--focus` | #8fc1ff |

Straturile hărții (în `ui.js`): relații #ff5a47, #a9544c, #4a6076, #3c9189, #45e0b4; armată spre #ff9f5c; PIB spre #a8e4ff; stabilitate de la roșu la verde. Țara ta e mereu galbenă.

Pe galben, textul e mereu `--on`. Culoarea nu e niciodată singurul semn: are alături cifră, semn sau cuvânt.

## Litere
Big Shoulders (`--d`) pentru titluri și cifre mari, Figtree (`--b`) pentru rest. Ambele sunt incluse în fișier.

## Forme și mișcare
Stratul „cabinet” de la finalul `style.css` dă regulile de mai jos; ecranele noi le moștenesc.
- Colțuri: `--r1` 6px (butoane în `.seg`), `--r2` 8px (butoane, câmpuri), `--r3` 10px (cărți, panouri). Ferestre 14px.
- Muchii de 1px (`--hair`, la trecere `--hair2`) și o lumină fină sus (`--sheen`). Cărțile au fondul `--card`. Fără contururi groase.
- Mărimi: text 14,5px; titluri 23 și 17px; titlul unei cărți e Figtree 700 de 14,5px, nu Big Shoulders. Big Shoulders rămâne pentru titlurile de ecran și de fereastră.
- Butoane: 40px înălțime; `.sm` și `.seg` arată de 32px pe calculator, cu zona de clic întinsă la 40px. Pe telefon au 40px.
- Un singur buton auriu (`.go`) pe ecran sau fereastră.

La apăsare butonul se strânge imediat și revine cu arc; ferestrele cresc din loc; cifrele se rostogolesc. Cu „mișcare redusă” rămân doar treceri scurte.

## Ecrane
Globul umple fereastra și nu se redesenează niciodată odată cu restul; tot ce e peste el stă în `.sh`.

- Sus `.top`: țara, data și cifrele importante (fiecare deschide ecranul ei), apoi „Până la o veste” și „Luna următoare”.
- Stânga `nav`: șapte grupe cu semn și cuvânt (Țara, Oameni, Bani, Lucrări, Lume, Armată, Istoric), jos Editor și Meniu. Al doilea clic pe grupul deschis închide panoul.
- Panoul `.pn`: 45% din lățime, între 480 și 760px; se poate lărgi sau închide. Conținutul se așază după lățimea panoului (`@container pan`), nu a ferestrei: o coloană sub 860px, varianta de telefon sub 560px.
- Dreapta `.ag`, agenda, 300px: Cer un răspuns, Se înrăutățește, Termene, De urmărit. E deschisă de la 1500px sau când nu e niciun panou; altfel e un buton cu număr. Fiecare rând duce la ecranul lui.
- Jos `.tk`, știrile: una pe rând, cu „1 din 4”. Se schimbă singure doar cât trece luna.
- Fișa unei țări se deschide în locul panoului (`.ov.side`), fără umbră peste glob, iar globul zboară la țară. Celelalte ferestre stau în mijloc.
- Telefon (sub 820px): panoul urcă de jos, grupele stau jos, straturile sunt într-un buton, știrile în Birou, Editorul în Meniu. Telefon pe lat (sub 500px înălțime): așezarea de calculator, strânsă.

### Globul (`src/globe.js`, `src/earth.js`)
- WebGL scris de noi, fără bibliotecă. Satelit arată relief, nori, zi și noapte, luminile orașelor și stratul ales, transparent; Politic arată stratul în culori pline.
- Satelit e desenat din datele noastre, nu e fotografie: contururile din `src/geo3.json` (făcut cu build/t/geo3.mjs), climă și munți aproximativi (`BIO`), 327 de orașe (`CITY`).
- Fără WebGL rămâne globul Politic desenat simplu. Din Meniu se poate trece la harta plată (`src/map.js`).
- Se mișcă doar când îl tragi, când zboară la o țară și când trece luna. Pe ecranul de start se rotește încet până alegi o țară. Calitatea scade singură dacă un cadru durează prea mult.

### Raportul de preluare și luna
- Raportul se deschide la începutul partidei: cum stă țara față de mediana regiunii, calendarul și cel mult patru cereri ale miniștrilor. Fiecare ministru cere pentru domeniul lui; nu e recomandarea jocului.
- „Luna următoare”: soarele dă un ocol, știrile lunii curg, apoi apare decizia. Orice clic încheie imediat. Cu „mișcare redusă” luna trece direct.

Editorul: un rând pe valoare, cu numele și unitatea la stânga, minus, câmp și plus la dreapta (44px). Două coloane peste 900px, una pe telefon. Unitatea stă în `--ink2`.

### Taxele (Buget, „De unde vin banii”)
- Patru grupe cu titlu h3: Consum, Salarii și venituri, Firme și averi, La graniță; apoi „Fără cotă” pentru resurse și alte venituri.
- Un rând: numele, la ce se aplică, media vecinilor; bara în procentul taxei; cota mare și banii sub ea. După o schimbare apare „era 21%”.
- Cotele sunt date reale (src/tax.json). „≈” arată o cotă aproximativă și dispare când jucătorul o schimbă. Banii pe fiecare taxă sunt estimați.
- Impozitul pe clădiri stă la „Firme și averi” și are datele lui (src/prop.json, făcut cu build/t/txp.py din data/prop_rates.txt): cota ca procent din valoare, regula din lege în cuvinte sub nume și banii reali de la OCDE unde există. Unde nu există o sursă, rândul spune „Nu am găsit cota oficială”.
- Cotele altor țări apar în fișa țării, sub acțiuni.

## Texte
Fără explicații care repetă titlul. Fără etichete cu majuscule spațiate. Nu se spune care variantă e „corectă”.
Fila UE: un dosar e un `.dos` (contur 2px `--line`, rază 10px) cu titlu, efecte, bare de vot și butoane. Barele `.qv` au pragul marcat cu o linie `--ink` de 3px și numărul scris alături, verde doar peste prag. Insigna `.bdg` din meniu (galben `--sun`) arată câte dosare așteaptă votul.

Startul: `De unde pornești` are două comutatoare `.seg` (la putere sau în opoziție, partid existent sau al tău). Partidele sunt cărți `.pick.prt`: nume cu punct de culoare, ideologie și teme, locuri și procente. Cartea aleasă e `--sun`.

Partidul tău: nume, opt culori `.sw` (44px), două glisoare (economie, valori), cel mult trei teme `.chips`. Ideologia se scrie singură din ele.

Harta ideilor `.cmp`: stat la stânga, piață la dreapta, libertăți sus, tradiție jos. Mărimea punctului e forța partidului; al tău are contur deschis și nume îngroșat.

Opoziția: filele sunt Birou, Partid, Oameni și putere, Legi, Buget, UE, Clasamente, Bilanț. Legile și bugetul se pot doar citi. Sub 1120px, bara de sus ascunde deficitul și inflația.

Hemiciclul: punct plin înseamnă pentru, punct gol înseamnă împotrivă, cu legendă în cuvinte. Peste 420 de locuri apare dintr-odată, fără animație pe fiecare punct.

## Resurse, Construcții, Armată
- Resurse: un rând `.zr` pe zăcământ (nume și producție, bară după valoare, valoare și câți ani ajunge). Se deschide fereastra cu rezerve, producători și cele două feluri de exploatare. Pe telefon bara dispare.
- Lucrările în curs arată la fel peste tot: `.goal` cu nume, termen, bară, apoi detalii și „Oprește”.
- Construcții: trei grupe într-un `.seg`, cărți `.co` cu prețul primei mărimi; mărimile se aleg în fereastră.
- Armată: `.seg` cu Arsenal, Cumpără, Arme noi, Războaie. Arsenalul stă pe două coloane (`.ivs`), una pe telefon. Modelele care nu se pot cumpăra spun de ce.
- „≈” marchează cifrele estimate și aici. Date: src/res.json (build/t/resgen.py) și src/arm.json (build/t/datgen.py, apoi mwfix.py).
- În opoziție toate trei se pot doar citi.

## Guvern, președinte, alianțe
- Guvern: miniștrii pe două coloane (`.two.gvt`, minimum 290px), cu portret de 56px, ministerul, partidul cu punct de culoare, pricepere și loialitate. În dreapta: președintele sau monarhul, coaliția cu programul, conducerea parlamentului. Sub 980px coloana din dreapta urcă prima (`.rv`).
- România are numele oficiale ale celor 16 ministere; celelalte țări au nume scurte.
- Masa de negocieri: un rând `.nr` pe post, cu listă de partide; alături, mulțumirea fiecărui partid și șansa în cuvinte, punctele din program (`.chips`), cine intră și cine iese. Punctele din program apar ca `.goal`, cu țintă și termen.
- Alianțe: un rând `.alr` pe tip de alegeri; fereastra arată procentele împreună și cât se pierde.
- Banii din decizii: panou în Buget, sub total. Întâi plățile făcute o dată, apoi cele permanente. Rezultatul unei decizii spune suma, domeniul și deficitul nou.
- Editor: opt grupe. Resurse și Arsenal au sus rândul „Adaugă” (`.eda`). Numele se scriu în câmpuri `.er.tx`.
- Date: src/pol.json (celălalt cap al statului, puterea lui, alegerile prezidențiale, camerele), făcut cu build/t/polgen3.py; Somalia corectată de mână.

## Lumea vie (`src/ai.js`)

- Fișa unei țări începe cu ce contează pentru tine: cererea în așteptare (`.rq`, fundal `--pale`, un singur buton galben), „Ce vrea” (2 sau 3 obiective, fiecare cu cifra care îl explică) și „De ce se poartă așa cu tine” (rânduri `.kv` cu motiv, lună și puncte, apoi totalul „Acum”). Cifrele țării, jurnalul și acțiunile vin după.
- Orice mișcare a unei țări are un titlu (ce a făcut) și o propoziție cu motivul, bazată pe un număr din joc. Fără motive vagi de tipul „au vrut altceva”.
- Cererile stau în Agendă la „Cer un răspuns”, cu termen. Fereastra arată prețul și cine se supără, niciodată care răspuns e cel bun.
- Cel mult trei știri pe lună despre alte țări. Restul rămâne în jurnalul din fișa lor (ultimele șase).
- Orientarea unui guvern real poartă ≈. După alegeri simulate, semnul dispare.
- Forța comparată se scrie „de 7,1 ori mai mare decât a lor”, „cam cât a lor” sau „mai mică decât a lor”.

## Etapa 3: crize, ONU, sancțiuni, convorbiri, organizații
- **Scara crizei** (`.lad`): patru trepte pe un rând, bară de 6px deasupra. Trecut `--fill`, acum `--sun` cu text gras, viitor `--soft2`. Numărul e mereu scris, deci culoarea nu e singurul semn. Sub 420px, numărul stă deasupra textului.
- **Vot pe țări** (`.vts`, `.vt`): grilă cu minim 230px, steag de 24px, nume, vot scris (pentru, împotrivă, veto, abținere). Dunga din stânga de 4px repetă votul: `--up`, `--down` sau `--soft2`.
- **Alegere cu mai multe variante lungi** (`.seg.col`): același control segmentat, pe coloană, cu text aliniat la stânga.
- **Fel de sancțiune, scop de organizație** (`.sks .co`, `.pick .opt`): apăsat are contur `--sun` de 2px și scrie „Pe listă”.
- **Ton, cerere, ofertă**: cipuri (`.chips`), cu explicația doar pentru cea aleasă. Șansa se scrie în cuvinte și are bară.
- Agenda primește doar ce cere o mutare: criză la rândul tău, vot în Consiliu, condiție de sancțiuni îndeplinită. Restul e la termene.
- Războiul pornit din criză cere mereu o a doua confirmare.

## Etapa 4: Economie, Trezorerie, harta energiei
- Economie are patru vederi într-un `.seg`: Sectoare (rânduri `.zr`), Lanțuri (`.dos` cu trei verigi `.lnt`, sub 420px una sub alta, cu săgeată), Energie, Export. O verigă slabă are cifra roșie și cuvintele „prea puțin”.
- Fereastra unui sector: un an de lucru, cui aparține (`.mix`, galben statul, verde angajații, albastru firmele), ce îi lipsește, investiții, schimbarea proprietarului. Un buton care nu merge spune de ce.
- Trezorerie: Împrumuți, Plătești înapoi, Tipărești, Oprești plățile. Oprirea plăților cere confirmare cu buton `.war`.
- Stratul „Energie” (`src/ener.js`, date în `src/rute.json`): gaze #6fd3ff, țiței #ffb45e, carburanți #c9a2ff; linie întreruptă înseamnă oprită, punctată înseamnă proiect, miez galben înseamnă conducta ta. Formele: cerc centrală, pătrat port, triunghi gaze lichefiate, romb rafinărie. Butoanele din legendă apar pe telefon doar cu panoul închis. Harta plată arată doar culorile țărilor.
- „≈” la furnizori, creditori și sectoare: sunt estimări.

## Etapa 5: populație, sănătate, sindicate, climă
- Populație: piramida are 17 bare orizontale (`.pyr`), bătrânii sus. Trei culori cu legendă și procente: albastru până la 20 de ani, `--fill` la muncă, galben la pensie. „Peste 20 de ani” schimbă lățimile cu o tranziție.
- Sănătate: sus patru cifre mari (bolnavi, morți, paturi ocupate, la câți dau boala 10 bolnavi). O măsură este un rând `.msr`: titlu, `.seg`, o propoziție cu ce costă și cât încetinește boala.
- Sindicate: o negociere este un `.dos`. Ofertele stau două pe rând (`.of2`), cu prețul din PIB și șansa în cuvinte. Regiunile sunt rânduri `.zr` și deschid o fereastră.
- Climă: dezastrele care te lovesc stau primele. Politicile au patru trepte: Nimic, Puțin, Mediu, Mult.
- Dezastrele de pe glob (`src/dez.js`) au forme diferite: spirală cu traseu punctat (uragan), hașură (secetă), flăcări, valuri, inele (caniculă), fulg, linie frântă (cutremur), con (vulcan). În stratul „Climă” apar toate; în celelalte, doar cele de grad 4 sau 5 și cele care te lovesc. Spirala se rotește lent și stă pe loc cu „mișcare redusă”.
- Straturile hărții sunt opt: sub 900px de loc liber intră într-un buton.

## Etapa 6: război, nuclear, scoatere din uz
- Fronturile sunt trei rânduri `.sct`: nume, bară de la mijloc (`.scb`, `--fill` spre dreapta când înaintezi, `--war` spre stânga când pierzi), starea în cuvinte și rezervele 0-3.
- Masa păcii e fereastră lată, cu două coloane: Ceri și Oferi. O clauză aleasă are ✓ și contur galben, iar șansa se schimbă pe loc, în cuvinte și cu bară.
- Camera nucleară (`.dl.nucr`) e singurul loc cu fond roșu închis #3d0b0b. Butonul de lansare e alb cu scris roșu și apare abia după armare.
- Glob (`src/ocup.js`): teritoriul ocupat e hașurat cu procent scris, linia frontului e albă cu triunghiuri, teritoriul cedat e gri punctat, lovitura nucleară e o pată închisă cu cruce, iar cenușa e un văl maro. Crimeea ține de Ucraina și apare hașurată.
- Scoatere din uz: rânduri `.zr` pe categorie și generație. Fereastra unui model are patru drumuri: casare, rezervă, vânzare, donație.

## Etapa 7: știința și spațiul
- Ecranele „Cercetare” și „Spațiu” stau în grupul „Lucrări”.
- Arborele (`.tre`, rând `.tn`): fiecare tehnologie stă sub cea din care pornește, cu 30px mai la dreapta (20px pe telefon) și un cot de 2px. Semnul din stânga are formă diferită pentru fiecare stare: ✓ plin (o ai), jumătate galbenă (în lucru), cerc galben (poți începe), cerc întrerupt (lipsește ceva). Starea e mereu scrisă în dreapta.
- Fereastra unei tehnologii: ce aduce, ce îi trebuie, cine o are, apoi trei drumuri: singur, împreună cu o țară, licență.
- Luna (`src/luna.js`, `.lunb`): canvas cu lumină din stânga. Loc cercetat: cerc plin. Loc necercetat: cerc întrerupt cu romb. Bază: hexagon cu module. Culori: tu galben, Statele Unite #7cc0ff, China #ff9485, alții #c9a2ff, mereu cu nume. Pe telefon, tragi lateral ca să o rotești, iar vertical derulezi pagina. Butoanele de sub ea duc la fiecare loc.
- „≈” la gheață, metale și heliu-3 până trimiți o sondă.

## Etapa 8: familii, refugiați, hrană

- Trei ecrane în grupul „Oameni": Familii, Refugiați, Hrană. Rând de lege `.fmr`: nume, regula de acum, patru trepte `.pas` și textul „treapta n din 4" (culoarea nu e singurul semn). Pe telefon rămân treptele.
- Fereastra unei legi arată toate cele patru trepte. Doar treptele vecine au urmări calculate `.fme` (cost, nașteri, munca femeilor, diferența de salariu); restul spun de ce nu se poate.
- Cifrele estimate poartă ≈. Refugiații sunt în `.zr` (nume, bară, număr), țările cu foamete în `.fmn` cu „gravitate n din 3" scris.
- Nicio lege nu e numită bună sau rea: se arată urmările, cu plus și minus.

## Etapa 9: provincii, popoare, religii
- Tab „Provincii" în grupul Țara (și din fereastra oricărei țări). Stânga: harta (`phar.js`, canvas, granițe calculate din puncte), legenda, lista. Dreapta: popoare, religii, cele două legi, ai noștri peste hotare.
- Culori pe categorii: `CATC` (8 culori) plus gri `CATX` pentru „Altele”; tensiunea merge din verde stins în coral și are mereu și cuvântul, și numărul.
- `.harp` 52vh, minimum 300 px, pe telefon 320 px. `.shb` bara de împărțire, `.shl` legenda ei. `.pvr` rândul unei provincii.
- „Tensiune” e cuvântul folosit peste tot pentru nemulțumirea unei provincii.

## Etapa 10: statul din parametri, parlamentul
- Tab „Statul" în grupul Țara: 24 de reguli în șase grupe. Rând `.isr` = nume, treapta scrisă în cuvinte, patru trepte `.ist` (plin = până aici, contur = mai sunt, inel = treapta de la început). Cuvintele spun tot, treptele doar ajută.
- Fereastra unei reguli arată toate cele patru variante cu urmări `.fme`; doar cele vecine se pot propune. Nicio variantă nu e numită bună.
- În „Legi", sus, secțiunea „În parlament": proiecte ale altora și bugetul anual, rând `.plr` cu voturile estimate din cele necesare. Voturile pe partide: `.vtm` (nume, bară, „x din y").
- Trecutul unui ministru: `.cvt`, o frază, mereu cu ≈ (oamenii sunt inventați).

## Etapa 11: transport, firme, investiții peste graniță
- Tab „Transport" în Lucrări: tabel `.ict.trt` (acum, la început, la vecini), regulile de drum ca rânduri `.isr` cu patru trepte, compania aeriană în panou.
- Tab „Firme" în Bani, patru părți în `.segw`: De stat, Private, Reguli, Peste graniță. Rânduri `.zr`; `.stt` = rând care nu se apasă.
- Cotele pe mărimea firmei apar și în Firme, și în Buget, cu aceeași fereastră.
- Companiile reale apar doar cu nume, mărime și partea statului. Presiunea vine dintr-un sector, niciodată dintr-o firmă reală numită.

## Etapa 12: lanțuri de resurse
- Fără tab nou. În Economie, „Export" începe cu regula pentru țiței, apoi limitele pe materii prime, apoi treptele de prelucrare pe șase ramuri (`.isr` cu patru trepte). Există o singură scară de prelucrare; treapta familiei urmează ramura.
- „Mărește un sector" (din „Lanțuri"): sumă, ce cere de la restul economiei, ce construiești, cine plătește, pachetul. Totul într-o fereastră, fără pași ascunși.

## Etapa 13: culise
- Tab „Culise" în Țara: Oameni, Servicii, Înțelegeri, Concesiuni. Rând cu portret `.fmr.fcr`; rând cu cifră la dreapta `.rgt`.
- Tot ce faci cu o țară în culise e într-o singură fereastră (`cul`), deschisă și din fereastra țării.
- Trăsăturile unei persoane se văd doar după verificare. Persoanele sunt mereu inventate și ecranul o spune.
- Riscul se scrie în cuvinte și în număr. Nicio alegere nu e numită corectă sau greșită.

## Raport lunar (Bani)
- Patru panouri `.czs`: PIB, Inflație, Curs, Soldul bugetului. Sus valoarea nouă, diferența și valoarea veche; dedesubt un rând `.cz` pe cauză: nume, bară `.czb` pornită din mijloc, cifra cu semn.
- Verde și roșu arată bine și rău pentru țară, deci la inflație o creștere e roșie. La curs bara e `--fill`, fiindcă o monedă slabă nu e doar rea. Semnul e mereu scris.
- Întâi șase cauze, restul la „Încă N cauze”. Cele prea mici ca să se vadă sunt adunate, ca suma să iasă.

## Rute maritime (Lume) și muniție (Armată, Războaie)

- Rândul unei strâmtori (`.fmr.mrr`): nume și stare în cuvinte, bară cu partea din comerțul tău, procent. Starea închisă e scrisă, culoarea doar o întărește.
- Rândul de muniție (`.mur`): nume, bară din 12 luni, luni rămase, apoi descrierea pe toată lățimea. Bara devine `--down` sub o lună, doar în război.
- Pe glob, un drum închis e un disc roșu cu bară albă (`marh.ts`). Numele trece la stânga sau dispare dacă se suprapune cu alt nume; detaliile sunt la trecerea cu mausul.
- Textele spun „drum închis" și „drum deschis", ca să meargă cu orice nume.
