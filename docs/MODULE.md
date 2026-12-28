# Harta codului (`build/src`)

În motor modulele au alias, folosit și în interfață prin `G` (ex. `G.MR`). În paranteză: câmpul din stare.

## Nucleu
- `engine.ts`: pornire, `luna()` (ordinea lunii), economia, războaiele, evenimentele. `base.ts`: nume, relații, formatare, `rnd`. `types.ts`: forma stării (`GameState`).
- `events.ts`: deciziile `{t,b,r,a,o:[[nume,detaliu,efect]]}`; se pun în coadă cu `s.q.push({k})`. `laws.ts` și `lawsx.ts`: legile; cele cu `lv` au trepte reglabile (`lvI`, `lvM`, `lawK`, `amendLaw` în `engine.ts`; starea în `s.llv`, `s.llp`).
- `cauz.ts` CA (cz19): raportul lunar. `editor.ts`: editorul din joc.

## Politică
- `par.ts` P partide, `gov.ts` B președinte, miniștri, coaliție, `op.ts` O opoziția (op), `parl.ts` PM drumul legilor (p10), `apl.ts` AP Apără legea, promisiuni pe 12 luni (ap27), `ist.ts` IN instituții (i10), `isp.ts`+`isda/isdb.ts` parametrii statului, `umbra.ts` UB culise (u13), `spion.ts` IT servicii (i13).

## Bani
- `tax.ts` T cote reale, `trez.ts` TZ trezoreria (tz), `bnc.ts` CB banca centrală (c16), `burs.ts` BU bursa (b17), `sec.ts` SC sectoare și import (sx), `lant.ts` LN lanțuri (l12), `firme.ts` FI (f11), `compst.ts` SF companii de stat (h11), `ext.ts` EX investiții afară (e12), `res.ts` Z zăcăminte (rz), `cons.ts` X șantiere (con), `tran.ts` TN transport (t11).

## Oameni
- `dem.ts` PO vârste (dm), `fam.ts` FA (f8), `oam.ts` OM refugiați, hrană (o8), `dias.ts` DI diaspora, banii trimiși acasă, votul din afară (di21), `boli.ts` BO (bo), `soc.ts` GV sindicate, regiuni (gv), `clima.ts` CL (cl), `prov.ts` PV provincii (p9), `reb.ts` RB rebeli (r15), `stiin.ts` ST (st7), `spatiu.ts` SPA (sp7).

## Lume și armată
- `ai.ts` A purtarea celorlalte țări (ai), `criza.ts` CZ (cr), `san.ts` SN sancțiuni, `onu.ts` UN, `talk.ts` TK convorbiri, `org.ts` OG organizații, `pact.ts` PA concesiuni (k13), `eu.ts`+`eup.ts` U Uniunea Europeană.
- `mil.ts` Y arsenal, `retr.ts` RT scoatere din uz, `front.ts` FR fronturi, obuze (fr), `muni.ts` MU rachete, antiaeriană, drone (mu20), `mare.ts` MR strâmtori, blocade, escortă (mr20), `cabl.ts` KB cabluri submarine (kb22), `fed.ts` FD uniri între state: confederație, federație, unire (fd23), `chim.ts` CW arme chimice și biologice (cb24; `CB` e banca), `marte.ts` MT Marte (mt25), `atom.ts` AT nuclear (nu).

## Desen
- `ui.ts`: toată interfața. Căutări utile: `const TABS`, `const GRP` (meniul), `VW.nume=` (un ecran), `nume({id})` (o fereastră, deschisă cu `open({t:'nume'})`), acțiunile se leagă prin `data-a="nume:arg"`. Ajutoare: `kv, seg, optB, hd, pl, nf, pc, M, N, act`.
- `globe.ts` globul, `earth.ts` textura, `phar.ts` harta provinciilor, `map.ts` harta plată. Semne pe glob: `cabh.ts` (cabluri), `ener.ts`, `ocup.ts`, `dez.ts`, `marh.ts`. `luna.ts`: scena lunară. `face.ts`: portrete. `style.css`.

## Date
- `world.json` țări, `arm.json` arme, `tax.json`/`prop.json` taxe, `sfd.json` + `sfda/sfdb.ts` companii de stat, `rute.json` rute, `bncd.json` bănci centrale, `res.json`, `dem.json`, `prov.json`, `pol.json`, `trd.json`, `geo*.json` contururi, `date*.ts` date pe provincii. Sursele companiilor de stat: `docs/Companii-de-stat-surse.csv`.
- Datele brute descărcate și scripturile care au făcut aceste fișiere au rămas în folderul vechi.
