# Redizajn administratorskog panela – evidencija rada

Ažurirano: 2026-12-26 (svih 9 faza završeno, ostaje korisnikov završni test). Opšti kontekst projekta: `PROJECT_CONTEXT.md`.
Ne upisivati lozinke, tokene, secrets ni lične podatke takmičara.

## 1. Cilj
Kompletan vizuelni redizajn panela (`/dashboard`) prema 6 referentnih slika (Pregled prijava, Trka, Sadržaj, Korisnici, Galerija, Poruke; svaka ima mobilni i tablet/desktop prikaz): svetla krem tema, tamnozelena/zelena/zlatna/narandžasta, moderan sportski SaaS izgled. **Novi raspored, komponente, grafikoni i UX – ne samo boje.** Javni sajt se ne dira. Slike su same po sebi samo demonstracija (podaci na njima su izmišljeni).
Referentne slike su bile priložene u razgovoru i **nisu u repozitorijumu**; ako novoj sesiji zatrebaju, korisnik ih mora ponovo poslati.

## 2. Obavezna pravila (iz korisnikovog prompta)
**Opšta**
- Sačuvati sve postojeće funkcionalnosti, polja, API rute, poslovnu logiku; ne menjati strukturu baze, Cloudflare konfiguraciju, secrets, autentifikaciju (bez odobrenja), javni sajt.
- Ne koristiti hardkodovane statistike; sve iz stvarnih podataka; ako podatka nema – ne izmišljati. Pravilo o odnosu „Spreman" i uplate: odeljak 8b.
- Srpski, latinica, postojeća terminologija. Ne dodavati dugmad/opcije bez stvarne funkcionalnosti; ne uklanjati postojeće funkcije čak i ako nisu na slikama.
- Funkcije koje traže bazu/backend: prvo predlog, implementacija tek posle odobrenja. Ne uvoditi nepotrebne biblioteke; ne menjati framework; stil ograničen na panel (`admin.css`); ne prepisivati cele fajlove bez potrebe; bez nepovezanih refaktorisanja.
- Ne prikazivati funkcionalna dugmad za slanje mejlova (backend ne postoji). Ne uvoditi uloge bez odobrenja; autorizacija na backendu; ne dozvoliti brisanje poslednjeg admina.

**Git/Cloudflare**
- Sve izmene na `main`. **Grana `backup-before-redesign` se nikada ne menja.** Bez novih grana (bez odobrenja), bez force push-a, bez destruktivnih Git operacija.
- Posle svake **završene i proverene** faze: poseban commit sa jasnim opisom → push na `main` (Cloudflare automatski objavljuje) → izveštaj (šta je izmenjeno, koji fajlovi, šta testirati) → **sačekati korisnikovo odobrenje** pre sledeće faze. Push/deploy već odobrene i završene faze ne traži poseban pristanak.
- Ne objavljivati nepotpune i nefunkcionalne međukorake; ako build padne – prijaviti, ne menjati Cloudflare konfiguraciju samoinicijativno.
- Ne tvrditi da je nešto testirano ako nije; navesti šta korisnik mora ručno da proveri. Testovi sa upisom/brisanjem samo u bezbednom okruženju.
- Odgovori kratki i konkretni; ne prikazivati velike količine koda u razgovoru ako je već izmenjen u projektu.

## 3. Vizuelni identitet
**Paleta (CSS promenljive, samo u panelu):** primarna tamnozelena `#194D2B` · sekundarna zelena `#347A40` · svetlozelena `#8DBB55` · zlatnožuta `#FFC107` · narandžasta `#F59E0B` · krem pozadina `#FAF4E8` · kartice `#FFFCF7` · ivice `#E8DECC` · tekst `#20251F` · sekundarni tekst `#6B7280` · uspeh `#2E7D32` · greška `#DC2626`. Bez dominantne crne i bez tamnog panela.
**Tipografija:** Manrope (ili Inter); veliki čitljivi brojevi, umereno podebljani naslovi kartica.
**Komponente:** kartice zaobljenje 16–20 px, dugmad 8–12 px, diskretne senke, tanke ivice, ikonice Tabler (već učitane umesto Lucide), tranzicije 150–250 ms, jasna hover/focus/active/disabled stanja, bez preteranih gradijenata. Zadržati originalni logo trke (u repou su samo `public/logo-white.png` i `logo-black.png`; na referencama je zlatni logo – original treba da pošalje korisnik, privremeno crni logo na zlatnom krugu).
**Boje po distancama** moraju biti iste u svim grafikonima: `src/lib/palette.ts` (`RACE_COLORS`, `raceColor(i)`).

## 4. Pravila dizajna
**Desktop:** jedinstven layout za sve stranice; levi sidebar sa svetlom krem pozadinom i diskretnim sportskim motivom (siluete trkača, crtati sopstveni SVG) dole; stavke: Pregled/Prijave, Trka, Sadržaj (sa postojećim podmenijem), Galerija, Poruke, Korisnici, link ka sajtu, Odjava; aktivna stavka zelena pozadina + ikonica; samo postojeće rute (bez Uplate/Statistika/Mejlovi/Postavke sa slika).
**Mobilni:** kompaktan header (logo + hamburger), **donja navigacija** za najčešće stranice (predlog: Prijave, Trka, Sadržaj, Poruke; ostalo u hamburgeru), aktivna stranica označena, donja navigacija ne prekriva sadržaj, safe-area, bez horizontalnog skrola, tabele → kartice, dodirne mete dovoljno velike. Podržati 360/390/430/768/1024/1440/1920 px.

## 5. Zahtevi po stranicama
1. **Pregled prijava (`/dashboard`)** – statistike: ukupno (istaknuta tamnozelena kartica sa progress barom spremnosti), spremni, prijavljeni, muškarci, žene, % spremnih. Grafikoni iz stvarnih podataka: donut raspodela po trkama; dinamika prijavljivanja (7 dana / 30 dana / sve) iz `created_at`; progress barovi spremnosti po distancama; polna struktura; veličine majica (samo ako se uvede polje). Dodatno ako postoje podaci: odbrojavanje do starta (`event.race_date`), poslednje aktivnosti, finansijski pregled. Lista takmičara: zadržati sve akcije (filteri uživo, masovne akcije, izmena u prozoru, CSV izvoz), moderna tabela, statusi bojom + ikonom + tekstom, na mobilnom kartice. Grafikoni – sopstveni SVG (bez Chart.js), responzivni, sa praznim stanjima.
2. **Trka** – celine: osnovni podaci (naziv, datum/vreme, otvaranje prijava sa jasnim statusom), distance (desktop tabela: naziv, opis, distanca, limit, kotizacija, početni startni broj, redosled, akcije; mobilni kartice/accordion), opisi pojedinačnih trka (accordion), GPX staze (status, dužina, uspon/spust, otpremi/zameni/obriši, pregled), starosne kategorije (tabela/kartice). Zadržati logiku startnih brojeva i automatskih kategorija.
3. **Sadržaj** – univerzalni vizuelni sistem za sve stranice iz `fields.ts` (ne hardkodovati isti skup polja): izbor stranice, accordion sekcije, komponente za tekst/duži tekst/dugme/link/sliku (otpremi/zameni/ukloni)/dinamičke liste/sponzore i partnere, drag-and-drop redosled gde je moguće, **upozorenje o nesačuvanim izmenama** (`data-guard`), lako dostupno „Sačuvaj izmene", opciono pregled; live preview samo predložiti.
4. **Galerija** – kartice albuma (naslovna fotografija ili placeholder, naziv, godina, broj fotografija, izmeni/obriši), grid; pretraga/filter po godini; forma „Novi album" (godina + naziv); grid minijatura fotografija, lazy loading; predlozi: drag-and-drop upload, više fajlova, indikator napretka, lightbox, grupno označavanje/brisanje, naslovna fotografija (traži kolonu), grid/lista prikaz. Ne menjati skladište fotografija.
5. **Poruke** – inbox: desktop dve kolone (lista + izabrana poruka), mobilni lista → puna poruka sa povratkom; inicijali, ime, email, datum, sadržaj, brisanje; pretraga; filteri Sve/Nove/Pročitane (podatak `is_read` postoji); broj novih u navigaciji; Odgovori/Prosledi/Arhiviraj **ne** (nema backend-a; korisnik je odbio `mailto:` odgovor).
6. **Korisnici** – avatar sa inicijalima, korisničko ime, datum kreiranja, oznaka „Ti", dozvoljene akcije; bez emaila i uloga (ne postoje); dodavanje (korisničko ime, lozinka sa prikazom/sakrivanjem, postojeća validacija); promena lozinke u modalu/kartici sa proverom trenutne; nikad ne prikazivati hash.

**Zajedničko:** toast, potvrda brisanja, loading/skeleton, prazna stanja, greške, validacija, upozorenje o nesačuvanim izmenama, sprečavanje višestrukog slanja, kontrast/pristupačnost/tastatura/focus, status nikad samo bojom.

## 6. Odluke korisnika o predlozima koji traže bazu (2026-12-25)
**Status uplate i veličina majice: odobreno i urađeno 2026-12-26 (faza 3).**
- **Status uplate** (`paid` kolona + dugme „Označi kao uplaćeno" u izmeni prijave + finansijski pregled): **DA**.
- **Veličina majice** (polje u prijavi + statistika): **DA**.
- **Odgovor na poruku preko `mailto:`**: **NE**.
- **Uloge korisnika: odobreno i urađeno 2026-12-26 (faza 8).** Email korisnika i takmičara: NE.
- Ostalo (email takmičara, arhiviranje, audit log, naslovna fotografija albuma): nije odobreno – ne implementirati bez pitanja. Promene baze ići samo u svojoj fazi, uz izričito „da".
Podaci koji već postoje: `created_at`, `status`, `gender`, `distance`, `fee`, `race_date`, `messages.is_read`, albumi/fotografije. Od faze 3 postoje i `shirt`, `paid_at`, `paid_amount`. Ne postoje: email, audit log.

## 7. Faze
| # | Faza | Stanje |
|---|---|---|
| 1 | Globalni theme, CSS promenljive, zajedničke komponente | **završeno** |
| 2 | Desktop sidebar, mobilna navigacija, globalni layout | **završeno** (odeljak 8a) |
| 3 | Pregled prijava, statistike, grafikoni, uplata i majice | **završeno** (odeljak 8b) |
| 4 | Trka | **završeno** (odeljak 8c) |
| 5 | Univerzalni editor sadržaja + sve stranice Sadržaja | **završeno** (odeljak 8d) |
| 6 | Galerija | **završeno** (odeljak 8e) |
| 7 | Poruke | **završeno** (odeljak 8f) |
| 8 | Korisnici i uloge | **završeno** (odeljak 8g) |
| 9 | Završno testiranje, ispravke, optimizacija | **završeno**, čeka završni test korisnika (odeljak 8h) |
Posle svake faze: provera koda, build/test ako dostupni, provera očuvanja funkcija, commit, push na `main`, izveštaj (izmene, fajlovi, šta testirati), čekanje odobrenja, ažuriranje ovog dokumenta.

## 8. Faza 1 – šta je urađeno
**Ranije (`0d26703`):** komponente u `src/components/admin/` (StatCard, ProgressBar, StatusBadge, Accordion, EmptyState, PageHeader, ChartCard; još se ne koriste na stranicama, ulaze od faze 2/3), `src/lib/palette.ts`, `adminui.js` (potvrda i `data-guard`), `data-confirm` umesto `confirm()`.

**Završni deo:**
- **Tema:** svi tokeni su na jednom mestu, na vrhu `src/styles/admin.css`. Stari nazivi (`--ink`, `--gold`, `--line`, `--muted`…) pokazuju na novu paletu. Sidebar i mobilni meni: `--side` (svetla krem), aktivna stavka tamnozelena sa zlatnom ikonicom, aktivna podstavka svetlozlatna. Raspored navigacije nije menjan (faza 2).
- **Sekundarni tekst** je `#5F6672` umesto `#6B7280`, zbog kontrasta na krem pozadini (5,3:1).
- **Dugmad:** `.gold` = glavna radnja (puna zelena), `.dark` = sporedna (svetlozelena), `.red` = brisanje, bez klase = neutralno.
- **Font:** Manrope na celom panelu. **Logo:** privremeno `logo-black.png` na zlatnom krugu, dok ne stigne original.
- **Padajuće liste:** tema je u `admin.css` (`body .cs-*`); `public/css/cselect.css` se ne menja jer ga koristi i javni sajt.
- **Telefon:** mete za dodir 40–44 px, polja 16 px (iPhone ne zumira pri unosu).

**Ispravljene greške:**
1. `data-guard`: forma se čisti tek na događaj `admin:saved`, koji ajax sloj šalje samo posle uspešnog čuvanja. Prekid veze, greška servera i `err=` je ostavljaju nesačuvanom, kao i izmene unete tokom čuvanja. Uključuje se na formama u fazi 5; dodavanje, brisanje i pomeranje stavki liste tada mora samo da pozove `input` događaj.
2. „Obriši označene" bez izbora više ne otvara potvrdu (`data-confirm-if="selektor"`), već prikazuje toast.
3. Posle brisanja prijave ili poruke piše „Obrisano."
4. Manrope se zaista primenjuje.
Usput: kad server odbije podatke, sadržaj strane se ne zamenjuje, pa uneti podaci ostaju u formi.

**Izmenjeni fajlovi:** `src/styles/admin.css`, `src/layouts/Admin.astro`, `public/js/adminui.js`, `src/pages/dashboard/{index,trka,galerija}.astro`, `src/pages/dashboard/sadrzaj/[page].astro`.

## 8a. Faza 2 – šta je urađeno
- **Desktop (od 821 px):** sidebar uz levu ivicu, pune visine: logo, naziv, sve postojeće stavke, Sajt, Odjava i trkači na dnu (`public/img/panel-trkaci.svg`, sopstveni crtež). Trkači se prikazuju samo kad ima mesta (kriju se uz otvoren podmeni ili na niskom ekranu). Sadržaj koristi punu širinu, najviše 1720 px.
- **Telefon i tablet (do 820 px):** zaglavlje sa logom i hamburgerom, ceo meni u panelu zdesna, donja traka Prijave / Trka / Sadržaj / Poruke sa brojem nepročitanih. Safe-area, zaključan skrol i vraćanje fokusa kad se meni zatvori.
- **Zaglavlja strana:** `PageHeader` (ikonica, naslov, podnaslov) na svih 6 vrsta strana; u Sadržaju dugme „Pregled sajta".
- Podmeni „Sadržaj" se više ne zatvara klikom bilo gde na strani. Pri promeni strane bledi samo sadržaj, meni ostaje miran.
- Logo i naziv i na strani za prijavu. Navigacioni CSS je sada u jednom bloku u `admin.css` (tri stara sloja uklonjena).
- **Fajlovi:** `Admin.astro`, `admin.css`, `adminfx.js`, `panel-trkaci.svg`, zaglavlja u `index`, `trka`, `galerija`, `poruke`, `korisnici`, `sadrzaj/[page]`.
- **Testirano lokalno (Chromium):** navigacija, meni i donja traka; ponovo 22/22 funkcionalne provere; 16 strana × 7 širina bez preliva; javni sajt nepromenjen (26 poređenja). Nije testirano: pravi telefon, Safari, Firefox.
- **Zlatni logo:** korisnik ga šalje kasnije, kad se budu detaljno uređivale stranice prema slikama. Do tada crni logo na zlatnom krugu.

## 8b. Faza 3 – šta je urađeno
- **Baza (samo dodavanje, bez izmene postojećih podataka):** `registrations.shirt`, `paid_at` (prazno = nije plaćeno), `paid_amount` (kotizacija u trenutku evidentiranja, pa kasnija promena cene ne menja već uplaćeno). Kolone se dodaju same pri prvom otvaranju.
- **Majice:** lista `signup_shirts` u Sadržaj → Prijava i uplata; obavezan padajući meni na `/prijava`, provera i na serveru. Prazna lista = polje se ne prikazuje. Zatečena veličina ostaje uz prijavu i kad se skloni sa liste.
- **Uplata i status (odluka korisnika 2026-12-26):** evidentiranje uplate prebacuje u „Spreman", poništavanje vraća u „Prijavljen". „Spreman" može i bez uplate (gosti, pokloni): oznaka je tada zelena samo sa tankim okvirom (puna zelena = plaćeno), uplata piše „Bez uplate", a kotizacija se ne računa ni u uplaćeno ni u očekivano (posebna napomena u finansijama i filter „Spreman bez uplate"). Razvrstavanje je na jednom mestu: `payState()` u `lib/admin.ts`. Menja se klikom na oznaku, grupno i u prozoru za izmenu; poništavanje traži potvrdu i ne dira goste. Kotizacija 0 = besplatna trka.
- **Pregled:** `Overview.astro`, `Donut.astro`, `getOverview()` u `lib/admin.ts`, `public/js/adminpregled.js` (linijski grafikon i odbrojavanje, sopstveni SVG). Aktivnosti se izvode iz `created_at` i `paid_at`; promene statusa se ne beleže, pa se ne prikazuju.
- **Boje trka** u `palette.ts` su blago pomerene u odnosu na slike: svetlozelena i narandžasta sa slika su daltonistima izgledale isto.
- **Lista:** tabela od 1411 px, ispod toga kartice (isti HTML). Novi filter „Uplata"; CSV ima 4 nove kolone na kraju.
- **Rešeno iz odeljka 11:** obaveštenje se vidi iznad prozora za izmenu; upozorenje o zauzetom broju se odmah vidi i na zasebnoj strani.
- **Javni sajt:** izmenjene samo `/prijava` (majica) i `/privatnost` (podrazumevani tekst pominje majicu i uplatu). Ako je odeljak „Koje podatke prikupljamo" ranije menjan u panelu, korisnik ga dopunjava ručno.
- **Testirano lokalno:** nadogradnja stare baze čuva sve prijave; 11/11 novih i 22/22 ranijih provera; širine 360–1920 px. Nije testirano: pravi telefon, Safari, Firefox.

## 8c. Faza 4 – šta je urađeno
- **Strana Trka:** osnovni podaci sa jasnom oznakom otvorenih/zatvorenih prijava; trke i kategorije kao tabele (do 1200 px kartice), izmena i dodavanje trke u prozoru; opisi u `Accordion`; GPX po trci. Bez izmene baze i API ruta. Boje trka su iste kao na Pregledu (`raceColor`).
- **GPX:** izbor fajla ga odmah šalje, zamena postojeće staze traži potvrdu. Predlog (nije urađeno): mapa i profil visine u samom panelu; za sada „Pregled" vodi na stranicu trke.
- **Nove zajedničke komponente:** `Section.astro` (kartica; na telefonu se otvara i zatvara, pamti se u `sessionStorage`, `#id` u adresi je otvara), `Modal.astro` (`data-open`, `data-close`), `RaceForm.astro`, klasa `.dt` za tabelu koja postaje kartice (`data-l` = natpis).
- **Ajax sloj:** `data-swap` na formi osvežava sadržaj i posle običnog čuvanja; otvoreni `details[id]` ostaju otvoreni; forme sa `data-guard` i `id` sa nesačuvanim izmenama preživljavaju čuvanje druge forme. `data-guard` je uključen na osnovnim podacima i opisima trka.
- **Testirano lokalno:** 7/7 novih, 12/12 i 22/22 ranijih provera; 10 širina 360–1920 px. Nije testirano: pravi telefon, Safari, Firefox.

## 8d. Faza 5 – šta je urađeno
- **Jedan editor za svih 11 strana** (`dashboard/sadrzaj/[page].astro`), bez hardkodovanih polja: polja i dalje dolaze iz `fields.ts`, a `src/data/groups.ts` ih samo raspoređuje u celine po početku ključa. Novo polje bez celine ide u „Ostalo".
- **Komponente:** `ContentField.astro` (tekst, duži tekst, slika, lista), `ListRow.astro` (kratke stavke u redu, ostale se otvaraju olovkom), `public/js/adminsadrzaj.js`.
- **Liste:** prevlačenje mišem i prstom, strelice na tastaturi. Stavka bez prvog polja se više ne gubi tiho, nego se prijavi; potpuno prazna se preskače.
- **Nesačuvane izmene:** `data-guard`, traka „Sačuvaj izmene" uvek vidljiva. Slike se čuvaju odmah, ostalo tek na dugme. Vraćanje početnog teksta ili liste važi tek posle čuvanja i ne dira ostala polja.
- **Pregled (odluka korisnika: sačuvano stanje, ne uživo):** prava javna strana u `iframe`-u, Telefon/Računar, osvežava se posle čuvanja. `sandbox` bez `allow-forms`, da se iz pregleda ne pošalje prava prijava. Ispod 1240 px je iza dugmeta Uredi/Pregled, a na desktopu iza dugmeta „Prikaži pregled" (na početku sakriven, izbor se pamti u `sessionStorage`).
- **Izmene u `api/admin/sadrzaj.ts`:** polja sa `blank: true` (tri napomene) mogu stvarno da budu prazna, kao što im piše u nazivu; vraćena početna lista se prepoznaje kao početna.
- **Testirano lokalno:** 8/8 novih i sve ranije provere (7, 12, 22, 17); 11 strana × 8 širina; čuvanje bez izmena ne menja nijednu javnu stranu. Nije testirano: pravi telefon (posebno prevlačenje prstom), Safari, Firefox.

## 8e. Faza 6 – šta je urađeno
- **Albumi:** kartice sa naslovnom fotografijom, godinom i brojem slika; pretraga i filter po godini; dodavanje i izmena u prozoru.
- **Fotografije:** mreža ili lista (`localStorage`), više fajlova odjednom ili prevlačenje na stranu, napredak i prekid, spisak neuspelih; uvećan pregled (strelice, prst, tastatura) sa oznakama trka; grupno označavanje trka i brisanje. Kod: `public/js/admingalerija.js`.
- **Naslovna fotografija (odobreno 2026-12-26):** nova kolona `albums.cover_id`. Bez izbora važi prva fotografija u albumu, kao i ranije na sajtu. Izbor važi u panelu i na javnoj strani `/galerija` (jedina izmena javnog dela).
- **API `foto`:** nove radnje `cover` i `bulk` (`delete`, `tag`, `untag`). Skladištenje fotografija nije menjano.
- **Ispravljena stara greška:** D1 prima najviše 100 vrednosti po upitu, pa bi grupne radnje na više od 100 prijava pukle. ID-jevi sada idu kao JSON (`json_each`); provereno sa 150+ prijava i 150 fotografija.
- **Ajax sloj:** posle zamene sadržaja adresa prati prikazano stanje (npr. novootvoren album).
- **Testirano lokalno:** 7/7 novih i sve ranije provere; 7 širina 360–1920 px; nadogradnja stare baze. Nije testirano: pravi telefon, Safari, Firefox.

## 8f. Faza 7 – šta je urađeno
- **Poruke kao inbox:** dve kolone na desktopu; do 1000 px lista, pa cela poruka. Izbor ide preko `#p<id>` u adresi, pa „nazad" na telefonu vraća na listu. Kod: `public/js/adminporuke.js`.
- **Pročitano (odluka korisnika):** otvaranje poruku označava kao pročitanu; „Vrati u nove" je nova radnja `unread` u `api/admin/message.ts`. Bez izmene baze. Ako čuvanje ne uspe, poruka ostaje nova.
- **Broj novih** u meniju i donjoj traci (`.js-unread`) menja se odmah (rešeno iz odeljka 11).
- Pretraga po imenu, adresi i tekstu; filteri Sve/Nove/Pročitane; kopiranje adrese. Bez odgovaranja, prosleđivanja i arhiviranja (nema backend-a).
- Prikazuje se poslednjih 1000 poruka (ranije 200).
- **Testirano lokalno:** 6/6 novih, uz ranije funkcionalne provere, navigaciju i Pregled prijava; HTML iz poruke se ne izvršava; 8 širina 360–1920 px. Nije testirano: pravi telefon, Safari, Firefox.

## 8g. Faza 8 – šta je urađeno
- **Uloge (odobreno 2026-12-26):** nova kolona `admin_users.role` (`admin` podrazumevano, pa postojeći nalozi ostaju administratori; `foto`). Fotograf vidi i koristi samo Galeriju.
- **Prava su na jednom mestu:** `src/lib/roles.ts` (`canOpen`) i proveravaju se u `middleware.ts` na svakom zahtevu, po stvarno pogođenoj ruti. Za fotografa je zatvoreno sve što nije izričito navedeno, pa i buduće rute. Promena uloge važi odmah.
- **Zaštite:** sopstveni nalog ne može da se obriše niti da mu se promeni uloga; brisanje i promena uloge u samom upitu proveravaju da ostaje bar jedan administrator.
- **Lozinke:** nove najmanje 8 znakova (`MIN_PASSWORD`); postojeće kraće rade dok se ne promene. Prikaz lozinke i predlog jake lozinke (`PwField.astro`). Fotograf ne može sam da promeni lozinku, to radi administrator.
- **Testirano lokalno:** 5/5 novih (uklj. pristup fotografa svim stranama i API rutama), sve ranije provere, nadogradnja stare baze, 8 širina. Nije testirano: pravi telefon, Safari, Firefox.

## 8h. Faza 9 – šta je urađeno
- **Ograničenje pogađanja lozinke (odobreno 2026-12-26):** tabela `login_attempts`; 6 pokušaja po korisničkom imenu i 20 ukupno sa iste adrese u 15 minuta. IP i ime su heširani, redovi se brišu posle 15 minuta. Nalog se ne zaključava globalno. Trajanje odgovora ne otkriva da li korisnik postoji.
- **Zaglavlja panela:** `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: same-origin`.
- **Brzina:** lista takmičara ide po 100 („Prikaži još", parametar `n`); sa 1000 prijava strana je sa 2 MB pala na oko 230 KB. Izvoz i statistike i dalje obuhvataju sve. „Označi prikazane" važi za prikazane redove.
- **Pristupačnost:** automatska provera (axe, WCAG 2.1 A/AA) svih 17 strana panela i prijave; jedina nađena stavka ispravljena.
- **Čišćenje:** uklonjeni nekorišćeni stilovi.
- **Završna provera (lokalno, Chromium):** 17 strana × 7 širina bez preliva, bez grešaka u konzoli, sve funkcionalne provere iz svih faza, nadogradnja stare baze. Javni sajt u odnosu na stanje pre faze 1: razlikuju se samo `/prijava` (majica) i `/privatnost` (tekst); `/galerija` samo ako je izabrana naslovna fotografija.
- **Nije moglo ovde:** Safari i Firefox, pravi telefon.

## 8i. Dopuna posle faze 9 – zvonce i meni korisnika (2026-12-26)
- Na korisnikov zahtev **Odjava je premeštena iz levog menija** u meni korisnika gore desno (inicijali, ime, uloga, strelica). Važi za sve strane i za telefon (u zaglavlju). Starije napomene o Odjavi u levom meniju više ne važe.
- **Zvonce** otvara poslednjih 8 aktivnosti (prijave, uplate, poruke; `getActivity` u `lib/admin.ts`), svaka vodi na svoju stranu. Tačkica = novije od poslednjeg otvaranja, pamti se u pregledaču (`localStorage`), bez izmene baze. Fotograf nema zvonce i podaci mu se ne šalju.
- Spisak se osvežava pri učitavanju strane i posle čuvanja, ne uživo.
- Testirano lokalno (Chromium): 13 provera, 7 strana × 10 širina bez preklapanja, funkcionalni testovi 22/22, uloge 5/5.
- Grana `backup-after-redesign` je korisnikova rezervna kopija: ne dirati.

## 9. Rezultati testiranja faze 1
Lokalna kopija (Wrangler + lokalna D1, izmišljeni podaci), Chromium. Produkcija nije korišćena za testove.
- Lokalni `npm run build`: prolazi.
- 22/22 funkcionalne provere: brisanje prijave (pojedinačno, grupno), statusi, filteri, CSV, izmena u prozoru i zamena startnog broja, poruke, **fotografije i GPX (otpremanje, otkaži, Escape, obriši)**, trke, kategorije, korisnici, sadržaj, `data-guard` (6 scenarija), promena lozinke i odjava.
- Responzivnost: 16 strana panela × 7 širina (360–1920 px), bez horizontalnog skrola strane i bez dugmadi van kartica. Tabela prijava se na telefonu i dalje skroluje unutar svog okvira (kartice dolaze u fazi 3).
- Javni sajt: 13 strana × 2 širine pre/posle, isti HTML i CSS i isti izgled (osim šuma iscrtavanja od 3 piksela na `/kontakt`, koji postoji i u staroj verziji). `admin.css` se ne učitava na javnim stranama.
- **Nije testirano:** pravi telefon, Safari/iPhone, Firefox, otpremanje slika u Sadržaju, izgled `ui-*` komponenti na stranicama.

## 10. Bezbednost: početna lozinka (odobreno i urađeno 2026-12-26)
- Nalog sa `must_change = 1` može samo da promeni lozinku (`/dashboard/nova-lozinka`) ili da se odjavi; sve ostale strane i API rute panela su mu zatvorene (`middleware.ts` + `korisnik.ts`). Bez izmene baze.
- U kodu više nema početne lozinke. Za novu, praznu bazu čita se secret `ADMIN_INITIAL_PASSWORD` (vidi `README.md`). Postojeća baza i nalozi se ne menjaju i secret im ne treba.
- **Ostaje na korisniku:** promeniti lozinku na sajtu ako je još početna (stara vrednost je i dalje vidljiva u Git istoriji). Opciono: repo prebaciti u privatni.
- **Hitna ispravka 2026-12-26 (`e003ca6`):** provera pristupa panelu mogla je da se zaobiđe neuobičajenim zapisom adrese (greška od pre redizajna). Sada se proverava pogođena ruta (`context.routePattern`). **Pažnja:** `backup-before-redesign` i objave pre ovog commit-a imaju tu rupu; ako se ikad vraća stara verzija, ispravku u `middleware.ts` treba odmah preneti.
- Ograničenje neuspešnih prijava: urađeno u fazi 9 (odeljak 8h).

## 11. Poznati problemi (postojali i pre redizajna)
- `adminfx.js` menja `HTMLDialogElement.prototype.close` za sve prozore (animacija, do 320 ms).
- Grane `backup-before-redesign` i `new-branch` se ne diraju.

## 12. Sledeći konkretan zadatak
Redizajn je završen; sačekati korisnikov završni test (telefon, Safari). Otvoreno: originalni zlatni logo (korisnik šalje); pravne provere tekstova; planirano ranije: domen, automatski mejl, Turnstile, startna lista, rezultati. Stavke sa slika bez postojeće rute (Trkači, Statistika, Uplate, Mejlovi, Postavke) se ne dodaju.

Lokalno testiranje: `npm install`, `ADMIN_INITIAL_PASSWORD=…` u `.dev.vars`, `npm run build`, `npx wrangler dev --local` (pravi praznu lokalnu bazu).
Poslednji commit sa kodom redizajna: „Redesign phase 9…" (vidi `git log`).
