# Șef de stat

Joc de geopolitică pe ture lunare, în română, într-un singur fișier HTML offline (`Sef-de-stat.html`). Conduci oricare din 196 de țări (sau pornești din opoziție) de la 1 ianuarie 2027. TypeScript strict, fără framework, împachetat cu esbuild. Răspunde în română.

## Reguli de joc
- Celelalte țări au interesele lor; deciziile costă; jucătorul nu e protejat de înfrângere.
- Date reale separate de estimări (semnul ≈). Nu inventa corupție sau viață privată despre oameni ori firme reale.
- Știrile simulate sunt marcate ca ficțiune. Jocul nu spune care variantă e „corectă”.
- Texte: română neutră, fără liniuțe lungi, săgeți, etichete deasupra titlurilor sau explicații care repetă titlul.
- Culoarea nu e singurul semn; ținte de minimum 40px. Verifică și panoul de telefon (375px).
- Nu introduce React, Tailwind, Zustand, Vite sau Web Worker: sunt excluse deliberat.

## Comenzi (din `build/`)
- `npm ci` o singură dată (cere internet), apoi `npm run build` = verificare de tipuri + `../Sef-de-stat.html`.
- `sh t/test.sh rapid` (~15 s) după orice schimbare de motor; `sh t/test.sh tot` (în fundal) înainte de livrare. Afișează doar ce a picat; detaliile sunt în `t/o/`.
- Un singur test: întâi `sh t/eb.sh` (face `t/engine.cjs`), apoi `node t/nume.mjs`.
- Pe ecran: serverul `ref` din `.claude/launch.json`, `/Sef-de-stat.html`. În consolă: `SDS.S` starea, `SDS.A.actiune()`, `SDS.render()`. Salvare de probă: pune `data/sf/sv.json` în localStorage, cheia `sds-auto`, reîncarcă, „Continuă partida”.

## Cum citești puțin
- Fișierele au rânduri foarte lungi. Nu citi niciodată întreg `ui.ts` (350 KB), `engine.ts`, `types.ts` sau fișierele `.json` și `fonts.css`. Caută cu grep și taie: `grep -n "text" src/ui.ts | cut -c1-300`.
- Modulul potrivit: `docs/MODULE.md`. Regulile vizuale: doar secțiunea necesară din `docs/DESIGN.md`. `docs/ISTORIC.md` se deschide doar pentru decizii vechi.
- Pentru schimbări mici folosește înlocuiri exacte, nu rescrie fișierul. Capturi de ecran puține și micșorate; preferă textul paginii.

## Capcane
- `s` e starea partidei și se salvează ca JSON. Un câmp nou e opțional în `types.ts` și e creat de `ensure(s)` din modulul lui, ca salvările vechi să meargă.
- Orice număr la întâmplare vine din `rnd(s)`. Un apel nou schimbă mersul partidelor, deci compară echilibrul, nu rezultate identice.
- `clamp(x)` fără limite înseamnă 0 până la 100. Pentru fracții scrie `clamp(x,0,1)`.
- Formule schimbate în `econ`, `revP`, `expP` sau `press`: actualizează listele din `cauz.ts` (raportul lunar), apoi rulează `node t/cauz.mjs ROU,USA 36`.
- Un modul nou se leagă în `luna()` din `engine.ts` (`X.step(s)`, apoi `CA.mark(s,'Nume')`). Efectele lui asupra economiei merg în `E5L` (jucătorul) și `a5` (celelalte țări).
- `t/cmpb.mjs cale/veche` arată dacă o refacere păstrează aceeași logică.
