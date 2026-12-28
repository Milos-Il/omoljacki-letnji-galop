# Unapređenje panela: aktivnosti, obaveštenja, pretraga

Zahtev od 2026-12-28. Rezervna grana stanja pre rada: `backup-before-activity` (`0d03285`). Stare rezervne grane se ne diraju.
Tok: faza se završi i testira lokalno, korisnik dobije izveštaj, a na `main` ide tek posle njegovog odobrenja.

| Faza | Status |
|---|---|
| 1. Analiza | Završena, odobrena |
| 2. Sistem aktivnosti | Završena lokalno, čeka odobrenje za objavu |
| 3. Obaveštenja (zvonce) | Nije odobrena |
| 4a. Strana Aktivnosti: lista, filteri, detalji | Nije odobrena |
| 4b. Grafikon i kartice | Nije odobrena |
| 5. Globalna pretraga | Nije odobrena |
| 6. Završno testiranje | Nije odobrena |

## Odluke korisnika
1. Sponzori su zasebna stavka glavnog menija ispod Sadržaja (adresa `/dashboard/sadrzaj/sponzori` ostaje).
2. U istoriji se čuva ime takmičara. Za telefon i godine piše samo da su promenjeni.
3. Raniji podaci se ne unose, istorija počinje od objave.
4. Zvonce: nove prijave, poruke, uplate i bezbednosni događaji; sopstvene radnje ne.
5. Otvaranje poruke nije aktivnost. Vraćanje u nove i brisanje jesu.
6. Bez automatskog brisanja. O arhiviranju se razgovara posle 24 meseca.
7. Objavljivanje tek posle odobrenja.

## Faza 2: kako radi
- Tabela `activity` (`src/lib/activity.ts`, pravi se sama kao i ostale; postojeće tabele nisu menjane). `TYPES` je spisak svih vrsta: kategorija, naslov, ikonica, da li ide u zvonce.
- `log()` vraća naredbu koja ide **u isti `db.batch()`** sa promenom, pa prođu obe ili nijedna. Uslov: `CHANGED` (prethodna naredba je promenila red) ili `still()` (red još ima pročitane stare vrednosti; tada zapis stoji ispred izmene).
- `uniq` sprečava dupliranje; fotografije otpremljene zajedno (`grupa` iz `admingalerija.js`) su jedan događaj sa brojem `n`.
- `day` je kalendarski dan po beogradskom vremenu, `at` je UTC sa milisekundama. `search` je tekst za pretragu kroz `norm()`.
- `src/lib/contentlog.ts`: poredi staro i novo stanje polja, jedan događaj po celini u Sadržaju; sponzori pojedinačno (dodat, izmenjen, uklonjen, redosled).
- Imena su samo u `person`, `search`, `data.people` i u izmenama sa `p: 1`, pa mogu naknadno da se uklone bez brisanja istorije. Ne beleže se telefon, godine, e-adresa, tekst poruke, lozinke, sadržaj slika i GPX fajla.
- Nova radnja koja menja podatke mora da pozove `log()`.

## Usput ispravljeno
- Status prijave se šalje kao željena vrednost (`to`), pa ponovljen zahtev ne vraća staro stanje.
- Prijava sa sajta, broj i zapis upisuju se zajedno; ista prijava poslata dvaput u istom trenutku upisuje se jednom.
- Čuvanje sadržaja upisuje samo polja koja su se promenila.

## Povratak
Vratiti kod na `backup-before-activity`. Tabela `activity` može da ostane, stari kod je ne koristi.
