# Unapređenje panela: aktivnosti, obaveštenja, pretraga

Zahtev od 2026-12-28. Rezervna grana stanja pre rada: `backup-before-activity` (`0d03285`). Stare rezervne grane se ne diraju.
Tok: faza se završi i testira lokalno, korisnik dobije izveštaj, a na `main` ide tek posle njegovog odobrenja.

| Faza | Status |
|---|---|
| 1. Analiza | Završena, odobrena |
| 2. Sistem aktivnosti | Objavljena 2026-12-28 (`a3d3eb0`) |
| 3. Obaveštenja (zvonce) | Objavljena (1a61fe1) |
| 4a. Strana Aktivnosti: lista, filteri, detalji | Objavljena 2026-12-29 (`69a3de5`) |
| 4b. Grafikon i kartice | Objavljena 2026-12-29 (`62f0563`) |
| 5. Globalna pretraga | Objavljena 2026-12-29 (`3032f64`) |
| 6. Završno testiranje | Završena 2026-12-29, bez izmena koda |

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

## Faza 3: kako radi
- Uzrok starog problema: „viđeno“ je bilo u `localStorage` jednog pregledača, bez veze sa nalogom i bez provere u pozadini.
- Tabela `notif_read`: poslednji pročitan broj obaveštenja po korisniku. `src/lib/notify.ts` čita događaje sa `notify = 1` koje je izazvao neko drugi.
- `/api/admin/obavestenja`: `GET ?v=` vraća 204 dok nema promene, `POST { upto }` označava do prikazanog broja. Nalog je uvek iz sesije; broj ne ide unazad ni preko postojećih.
- `public/js/adminobavestenja.js`: na otvaranje prvo dovuče najnovije, pa označi tačno prikazano. Tačkica nestaje tek kad server potvrdi; neuspelo označavanje se ponavlja. Provera na 60 s dok je strana vidljiva, uz sve ređe pokušaje posle greške.
- Veza na dnu vodi na stranu Aktivnosti (od faze 4a).

## Faza 4a: kako radi
- `/dashboard/aktivnosti` (samo administrator). Filteri, strana (25 po strani) i otvorena aktivnost (`a`) su u adresi, a pretraga, filteri i strane rade na serveru: `src/lib/activityview.ts`.
- `public/js/adminaktivnosti.js` menja listu i detalje bez osvežavanja. Od 1240 px detalji su desno pored tabele, ispod toga preko celog ekrana. `/dashboard/aktivnosti/ID` vraća samo detalje (zaglavlje `X-Deo`), inače preusmerava na stranu.
- Prijave takmičara prikazuju podatke iz trenutka prijave; „Sada:“ i „Prijava sada“ dolaze iz tabele prijava.
- `/api/admin/aktivnosti-izvoz`: CSV sa istim filterima, najviše 10000 redova; izvoz se beleži.
- Veza „Otvori sadržaj“ nosi `?polje=KLJUČ` (vidi fazu 5).

## Faza 4b: kako radi
- `ActivityOverview.astro` je iznad liste: četiri kartice za danas (`todayStats`) i grafikon (`dayStats`). Zamena liste (`X-Deo: lista`) ih ne računa ponovo.
- `/api/admin/aktivnosti-pregled?p=7|30|raz&od=&do=` vraća zbir po beogradskom danu, najviše 3 godine; zbirovi, oblačić i crtež koriste isti odgovor. Dani pre `start` (prvi zapis) nisu nula, nego „Nema evidencije“.
- `public/js/adminaktgraf.js`: do 7 dana stubići, duže linije. Klik na dan (na telefonu dugme „Prikaži aktivnosti“) poziva `akDay()`, koji poništava ostale filtere da se broj slaže. Period se pamti u `sessionStorage`.
- Uplate na kartici se broje po takmičaru, ostalo po događaju. „Izmene sajta“ su Sadržaj, Sponzori, Trka, Galerija i Rezultati.

## Faza 5: kako radi
- `src/lib/searchindex.ts` pravi spisak iz stvarnog stanja (`fields.ts`, `groups.ts` i baza), prema ulozi. Novo polje u `fields.ts` ulazi samo. Nova strana ili odeljak van Sadržaja dodaje se u `ADMIN`.
- Ne ulaze: prijave, poruke, korisnička imena, imena iz rezultata, iznosi i podaci o računu (naziv tog polja se nalazi, vrednost ne).
- `/api/admin/pretraga` ne prima pojam; upoređivanje radi `public/js/adminpretraga.js` u pregledaču, pa se pretrage nigde ne beleže. Spisak se dovlači pri svakom otvaranju prozora.
- Fotograf ima dozvolu za tu rutu, ali dobija samo Galeriju i albume.
- Direktne veze: `?polje=KLJUČ` (Sadržaj), uz `&celina=1` za ceo odeljak ili `&stavka=N` za stavku liste; na ostalim stranama `?polje=ID_ELEMENTA`. `reveal()` otvara celine i prozore, skroluje i ističe. Polje na istoj strani otvara se bez učitavanja, da nesačuvane izmene ostanu.

## Faza 6: rezultat
- Prošli: svi spiskovi iz zahteva (obaveštenja, aktivnosti, grafikoni, pretraga), svi raniji testovi, stara baza i WebKit. Čist build iz `main` je uspešan.
- Javni sajt: HTML 20 adresa je isti pre (`0d03285`) i posle nadogradnje, na istoj bazi. Od javnog koda promenjeni su samo `api/prijava.ts` i `api/kontakt.ts` (upis u istoriju).
- Sa 20.000 zapisa u istoriji sve strane i izvoz odgovaraju lokalno za najviše oko 0,1 s.
- Nije primenljivo: ručno dodavanje prijave ne postoji u panelu.
- Nije testirano: Firefox, pravi telefoni, pravi štampač, živi panel sa stvarnim podacima.

## Zaključane verzije
- `package-lock.json` čuva tačne verzije biblioteka, pa build uvek koristi testirane. Namerna nadogradnja: `npm update`, svi testovi, pa commit novog fajla.
- `npm audit` (2026-12-29) prijavljuje propuste u Astro 5 i alatima za build; ispravke postoje samo u novijim glavnim verzijama. Pregledane su putanje u ovom projektu: `/_image` odbija tuđe adrese i ne obrađuje slike, a pogođene mogućnosti Astra se ne koriste sa podacima posetilaca. Prelazak na noviju glavnu verziju je zaseban posao.

## Dekorativne grafike (2026-12-30)
- Korisnikove grafike, isečene do sadržaja i prebačene u WebP, u `public/img/admin/`. Sve su ukras: bez klikova, nevidljive čitačima ekrana i bez štampe.
- Trkači (`.side-art`) i talasi (`.page-art`) zauzimaju samo slobodan prostor (container queries), pa ne menjaju visinu strane i sklanjaju se kad mesta nema. Na telefonu (do 820 px) se ne prikazuju.
- `EmptyState`: zajednička ilustracija; `compact` ostavlja samo ikonicu (male kartice na Pregledu, „Izaberi poruku“).
- Stari `panel-trkaci.svg` je uklonjen jer se više ne koristi.

## Usput ispravljeno
- Status prijave se šalje kao željena vrednost (`to`), pa ponovljen zahtev ne vraća staro stanje.
- Prijava sa sajta, broj i zapis upisuju se zajedno; ista prijava poslata dvaput u istom trenutku upisuje se jednom.
- Čuvanje sadržaja upisuje samo polja koja su se promenila.

## Povratak
Vratiti kod na `backup-before-activity`. Tabela `activity` može da ostane, stari kod je ne koristi.
