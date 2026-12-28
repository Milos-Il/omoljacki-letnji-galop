# Redizajn javnog sajta (petrol-zlatna varijanta) – napredak

Glavni plan je korisnikov prompt „Главни промпт — редизајн јавног сајта“ i 12 maketa (nisu u repozitorijumu). Redizajn panela je završen i opisan u `REDESIGN_PROGRESS.md`; taj dokument se ne menja zbog ovog posla.

## 1. Pravila
- Radi se samo faza koju je korisnik izričito odobrio („ОДОБРАВАМ ФАЗУ N“). Posle faze: test, commit, push na `main`, izveštaj, čekanje.
- Rezervne grane se ne diraju: `backup-before-public-redesign` (`5197039`), `backup-after-redesign`, `backup-before-redesign`, `new-branch`. Bez force push, reset, rebase i novih grana.
- Bez upisa u produkcionu bazu. Izmene šeme i poslovne logike traže posebno odobrenje.
- Rute, slug-ovi, ključevi u `fields.ts` i nazivi polja obrazaca se ne menjaju. **Početni tekstovi (`def`) se ne menjaju bez dogovora**, jer ih sajt prikazuje svuda gde polje nije izmenjeno u panelu.
- Sve trke su ravnopravne: nijedna se ne ističe. Bledozlatno je samo stvarno izabrano stanje. Bez kurziva. Kaže se „vremenski limit“, ne „očekivano vreme“.
- Odluke korisnika (2026-12-26): u svim fazama radi se **bez zlatnog logotipa i bez pravih fotografija**; on ih unosi sam kroz panel kad izgled bude gotov. Prekidač vidljivosti trke je odobren.
- Iz maketa se ne prenose: istaknuto 21 km, polje e-pošte u prijavi, primer tabele rezultata, izmenjeni tekstovi saglasnosti, pravila i privatnosti.

## 2. Faze
| Faza | Obim | Stanje |
|---|---|---|
| 0 | Analiza, rezervna grana | Završena |
| 1 | Zajednički dizajn sistem, zaglavlje, meni, futer, prekidač za trke | Završena, odobrena |
| 2 | Početna i birač ikonica | Završena, odobrena |
| 3 | Trke i stranica trke | Završena, odobrena |
| 4 | Prijava, uplata, kontakt | Završena, odobrena |
| 5 | O nama, nagrade, galerija, rezultati | Završena, odobrena |
| 6 | Partneri, pravila, privatnost, 404 | Završena, odobrena |
| 7 | SEO, performanse, pristupačnost, završna provera | Završena, odobrena |
| 8 | Posebna funkcionalna unapređenja | Nije automatski odobrena |

## 3. Faza 1 – urađeno
- `src/styles/global.css` je napisan iznova: tokeni na vrhu (boje, tipografija Manrope, razmaci, oblici, fokus), prelomi 640, 768 i 1100 px. Sitan zlatni tekst na belom koristi `--gold-ink #8A5A00` (kontrast 5,9:1), jer `#F4B538` ima 1,8:1.
- Komponente: `Header` (belo, meni u jednom redu od 1100 px; ako stavke ne staju, sam prelazi na dugme), mobilni meni (fokus, Escape, `inert`), `Footer` (sklopive kolone na telefonu, trke iz baze, bez lažnih Instagram sličica), `PageHero`, `Wave`, `Trail`, `CtaBand` (zlatna; sa fotografijom ako je postavljena u panelu), `RegisterButton` (`race` = odmah bira trku u obrascu).
- Privremene ilustracije: `public/img/pejzaz-zalazak.svg`, `pejzaz-dan.svg`, `petrol.svg` (sopstveni crteži). Stare četiri SVG slike su uklonjene.
- Padajuća lista: izgled za javni sajt je u `global.css`; `cselect.css` i `cselect.js` nisu menjani, pa je panel isti.
- Naslov kartice pregledača na početnoj je „Naziv trke“ iz panela (ranije je bio fiksan „… 2027“).

### Nova polja (Sadržaj → Opšte), tabela `content` / `site_images`
| Ključ | Značenje |
|---|---|
| `site_logo`, `site_logo_light` | Logo za svetlu i tamnu podlogu (PNG, providan, do 512 px) |
| `site_brand` | Naziv pored logotipa |
| `site_nav` | Stavke menija (zaglavlje, telefon, futer) |
| `btn_signup`, `btn_signup_closed` | Tekst dugmeta za prijavu i napomena dok su prijave zatvorene |
| `footer_nav_title`, `footer_races_title`, `footer_links_title`, `footer_contact_title`, `footer_links` | Futer |

- Telefon, e-pošta, lokacija, mreže i rečenica u futeru sada mogu da se isprazne i tada se ne prikazuju. Lažne početne vrednosti (`info@sajt.rs`, `+381 6x…`, opšte adrese mreža) su uklonjene iz koda.
- Novi tip kolone `link`: `safeHref` u `src/lib/util.ts` propušta samo `/…`, `#…`, `http(s)`, `mailto`, `tel`; proverava se i pri čuvanju i pri prikazu.

### Vidljivost trke
- Kolona `distances.visible` (podrazumevano 1), dodaje se sama kao i ranije kolone (`db.ts`). Prekidač „Prikaži na sajtu“ u prozoru za izmenu trke.
- Sakrivena trka: nema je na početnoj, `/trke`, u „ostalim trkama“, futeru i obrascu; server odbija novu prijavu. Stara adresa trke radi uz napomenu, oznake u galeriji i prijave ostaju. `state.races` = vidljive, `state.allRaces` = sve. Bez vidljivih trka prijave su zaključane.

### Testirano lokalno (Chromium, probna baza)
15 strana × 12 širina (320–1920 px), prijave otvorene i zatvorene: bez vodoravnog pomeranja, preklapanja i prelamanja zaglavlja; axe WCAG A/AA bez nalaza; meni, futer, polja u panelu, opasne adrese, logo, prekidač i odbijanje na serveru; raniji testovi panela (funkcionalni, uloge, zvonce); nadogradnja stare baze. **Nije testirano:** Safari, Firefox, pravi telefon.

## 3a. Faza 2 – urađeno
- `src/pages/index.astro` napisan po maketi: vrh (tekst levo ili desno), o trci, odbrojavanje, trke, sponzori, startni paket, nagrade, zlatna traka. Visina na telefonu je sa oko 9.500 spala na oko 4.200 px.
- `RaceList` prikazuje sve vidljive trke u istom obliku (testirano 0–7 trka), na telefonu kao redove. `Countdown` ima tri stanja: bez datuma, traje, posle starta; `raceInstant` u `util.ts` pretvara srpsko vreme u jedinstven trenutak. Kotizacija se piše `3.500 RSD`, 0 je „Besplatno“ (`db.ts`).
- Privremene ilustracije: `pejzaz-pocetna.svg`, `startni-paket.svg`, `medalja.svg`; neravne ivice fotografija su maske `maska.svg` i `maska-ivica.svg`, pa rade sa svakom fotografijom.
- **Birač ikonica** (`public/js/adminikone.js`, prozor `m-ikona`): srpske reči za oko 110 izabranih ikonica i pretraga svih Tabler naziva iz istog CSS-a koji ih crta. Važi za sve liste sa ikonicom. Server propušta samo `[a-z0-9-]`.
- **Novi tip polja `toggle`** (`1`/`0` u tabeli `content`).

### Nova polja (Sadržaj → Početna)
| Ključevi | Značenje |
|---|---|
| `home_hero_title`, `home_hero_right` | Glavni naslov; tekst na desnoj strani fotografije |
| `home_about_alt`, `home_about_btn`, `home_runners_show`, `home_runners_label` | Opis fotografije, tekst veze, broj prijavljenih |
| `home_count_show`, `_title`, `_wait`, `_done` | Odbrojavanje i poruke po stanjima |
| `home_races_eyebrow`, `_title`, `_empty` | Naslov iznad trka i prazno stanje |
| `home_sponsors_show`, `_eyebrow`, `_title`, `_btn` | Sponzori; stavka liste ima i `url` |
| `home_pack_show`, `_img`, `_alt`, `_eyebrow` | Startni paket |
| `home_awards_show`, `_eyebrow`, `_alt`, `_list`, `_btn` | Nagrade |

`home_awards_img` je ranije bila pozadina odeljka, sada je fotografija pored teksta. Stari ključevi i njihovi početni tekstovi nisu menjani.

### Testirano lokalno (Chromium, probna baza)
13 širina (320–1920 px) sa i bez datuma i sa 1, 2, 3, 5 i 7 trka; axe WCAG A/AA; odbrojavanje u tri vremenske zone, letnje vreme, prelaz u trenutku starta, bez JavaScript-a; prekidači, vraćanje na početno, birač ikonica (računar i telefon), veza sponzora, neispravan unos; raniji testovi panela i faze 1. **Nije testirano:** Safari, Firefox, pravi telefon.

Naknadne ispravke (2026-12-26): linija ispod glavne slike pri uvećanom prikazu (sekcija posle `.hero` je pokriva za 2 px), poravnanje broja prijavljenih, naslov sponzora ispod oznake.

## 3b. Faza 3 – urađeno
- `/trke`: `RaceList` sa vezom „Detalji trke“, `IconRow` (šta je uključeno), `Schedule` (vodoravna linija do 8 stavki od 1000 px, inače uspravna), poziv na kontakt sa fotografijom.
- `/trke/[slug]`: jedan šablon za svaku trku. Šest podataka, poziv na prijavu, staza, šta je uključeno, ostale trke, zlatna traka. Sva dugmad biraju tu trku u obrascu. Stara fiksna poruka je zamenjena: pominje samo datum i/ili kotizaciju koji zaista nisu uneti.
- Staza: ista Leaflet mapa i isti proračuni GPX-a, novi izgled, ose na profilu visine i upravljanje tastaturom. Bez GPX-a prikazuje se poruka da trasa stiže uskoro.
- Glavna fotografija (`PageHero` i početna) je sada `<img>` sa opisom, a ne CSS pozadina.
- **Fotografija po trci:** Trka → „Opisi i fotografije trka“, ključ `race_<slug>_img` u `site_images` (dozvoljen samo za postojeću trku), opis `race_<slug>_alt`. Bez nje se koristi `rp_hero_img`. Brisanje trke briše i njenu fotografiju. Skripta `public/js/admintrka.js`; smanjivanje slika je zajedničko (`adminImage`, `adminBlob` u `adminui.js`).
- U panelu se „Vreme završetka“ sada zove „Vremenski limit“. Uklonjeni su `RaceCard` i polje `pos`.

Nova polja (Sadržaj → Trke): `races_list_eyebrow`, `races_list_title`, `races_list_btn`, `races_cta_btn`, `races_cta_img`, `races_cta_alt` i grupa „Stranica svake trke“ (`rp_*`; `{trka}` se zamenjuje nazivom trke). Baza nije menjana.

### Testirano lokalno (Chromium, probna baza)
5 strana × 13 širina, axe, naslovi i podaci, sve kombinacije poruke o podacima koji nedostaju, mapa, profil (miš i tastatura), preuzimanje GPX-a, satnica sa 0, 7 i 12 stavki, fotografija po trci (postavljanje, uklanjanje, brisanje trke, neispravan ključ, bez prijave), nova trka, sakrivena trka, jedina trka; svi raniji testovi. Pločice OpenStreetMap-a nisu mogle da se učitaju u test okruženju. **Nije testirano:** Safari, Firefox, pravi telefon.

## 3c. Faza 4 – urađeno
- `/prijava`: izbor trke karticama (isti naziv polja `distance_id`), pregled „Tvoja prijava“, veličine majica kao dugmad (po maketi, umesto padajuće liste), koraci posle prijave, fotografija pri dnu. Nazivi polja, provere na serveru, saglasnost i zamka za robote su isti.
- **Posle greške** uneti podaci ostaju: `api/prijava.ts` ih šalje kolačićem `reg_form` (HttpOnly, putanja `/prijava`, 5 minuta), a strana ga odmah briše. Podaci nikad ne idu u adresu; saglasnost mora ponovo. Pogrešno polje je obeleženo i dobija fokus. Radi i bez JavaScript-a.
- **Startni broj** (odobreno 2026-12-26): kolačić `reg_ok` nosi i dodeljeni broj (`b`), prikazuje se samo tom pregledaču 30 minuta. Trka bez početnog broja nema taj okvir. Strana ima `Cache-Control: private, no-store`.
- Dugme se zaključava pri slanju (`src/lib/form.ts`). Baza nije menjana.
- `/kontakt`: podaci iz „Opšte“, obrazac (nacrt u `sessionStorage` ako server odbije poruku), česta pitanja, poziv partnerima.
- Polje e-pošte i izmenjena saglasnost iz makete nisu preneti.

Nova polja: Sadržaj → Prijava i uplata (`signup_race_*`, `signup_data_eyebrow`, `signup_btn`, `signup_closed`, `signup_sum_*`, `signup_incl_title`, `signup_bib_*`, `signup_again`, `signup_pay_phone`, `signup_steps*`, `signup_photo_*`, nazivi polja `signup_l_*`/`signup_p_*`, poruke `signup_err_*`) i Sadržaj → Kontakt (`contact_hero_title`, `contact_info_*`, `contact_l_*`/`contact_p_*`, `contact_btn`, `contact_sent`, `contact_err`, `contact_partner_*`).

### Testirano lokalno (Chromium, probna baza)
Obe strane i potvrda × 12 širina, axe, svaka greška posebno, dvostruki klik, duplikat, zamka, broj jednak onom u bazi, drugi posetilac ne vidi broj ni ime, bez JavaScript-a, zatvorene prijave, jedna trka, bez veličina i sa 11 veličina, poruka sa kontakta, polja u panelu; svi raniji testovi. **Nije testirano:** Safari, Firefox, pravi telefon.

## 3d. Faza 5 – urađeno
- `/o-nama`: priča, brojke sa ikonicama, istorija (vodoravno do 6 stavki od 900 px, inače uspravno; „2024. Prvi galop“ se deli na godinu i naziv), vrednosti sa fotografijom, tim (inicijali ili fotografija), zlatna traka.
- `/nagrade`: lista sa zlatnim ikonicama, odeljak o medalji sa fotografijom (`.pack.flip`), napomena.
- `/galerija`: albumi, **filter po godini** (`?godina=2025`, običan link; prikazuje se od dve godine), tačna množina (`countPhotos`). `/galerija/[id]`: filter po trci, uvećan prikaz kao `<dialog>` (tastatura, prevlačenje prstom, fokus se vraća), **preuzimanje** velike verzije pod imenom albuma. Bez izmene baze i servera.
- `/rezultati`: arhiva izdanja, dugme samo uz izdanje sa vezom, inače „Uskoro“ i prazno stanje. Primer tabele iz makete nije prenet; pravi rezultati su faza 8.
- U editoru dugme uz sliku u listi sada piše „Izaberi sliku“.

Nova polja: O nama (`about_photo_alt`, `about_stats_show`, `about_history_show`, `about_history_eyebrow`, `about_values_show`, `about_values_img`, `about_values_alt`, `about_team_show`; brojke imaju `icon`, tim `photo`), Nagrade (`awards_empty`, `awards_medal_*`), Rezultati (`results_hero_title`, `results_empty_title`, `results_btn`, `results_soon`; veza izdanja se proverava kao adresa) i nova strana Sadržaj → „Galerija (naslovi)“ (`gallery_*`).

### Testirano lokalno (Chromium, probna baza)
6 strana × 13 širina, axe, množina, filteri po godini i trci, nepoznata godina, uvećan prikaz (miš, tastatura, prst), preuzimanje, prazan i nepostojeći album, rezultati sa vezom, opasnom vezom i bez izdanja, dugačak sadržaj, stare vrednosti lista bez novih kolona, prekidači, fotografija člana tima; svi raniji testovi. **Nije testirano:** Safari, Firefox, pravi telefon.

## 3e. Faza 6 – urađeno
- `LegalPage.astro` je zajednički izgled za `/pravila` i `/privatnost`: sadržaj sa strane koji prati čitanje (na telefonu se sklapa), adresa za svaki odeljak, dugme ka prijavi, izgled za štampu. **Tekst je prikazan u celini i proveren reč po reč sa stanjem pre faze.** Razlika je samo što je e-pošta sada veza.
- `/postani-partner`: uvod sa fotografijom, pogodnosti, poziv sa dugmetom i e-poštom.
- 404: svoj tekst i veze, status 404 i `noindex` (`Base` ima `noindex`).
- Uklonjeni stilovi koje više nijedna strana ne koristi.

Nova polja: Postani partner (`partners_hero_title`, `partners_photo_*`, `partners_cta_btn`, `partners_cta_img`, `partners_cta_alt`), Pravila (`rules_hero_img`, `rules_hero_title`, `rules_index_title`, `rules_back_btn`, `rules_photo_img`), Privatnost (`privacy_hero_img`, `privacy_hero_title`, `privacy_photo_img`) i nova strana Sadržaj → „Stranica 404“ (`nf_*`). Pravila i privatnost su ranije koristili pozadinu Početne, sada imaju svoje.

### Mapa sadržaja – stanje posle faze 6
Svih 268 polja iz `fields.ts` se prikazuje na sajtu. Fiksno u kodu ostaju samo kratki natpisi interfejsa: putanja („Početna“), Dana/Sati/Minuta/Sekundi, nazivi podataka o trci (Dužina trke, Vremenski limit, Podloga…), nazivi stavki u uputstvu za uplatu, „Preuzmi GPX“ i oznake za čitače ekrana. SEO naslovi i opisi idu u fazu 7.

### Testirano lokalno (Chromium, probna baza)
4 strane × 13 širina, axe, svaka veza iz sadržaja, isti naslovi odeljaka, HTML u tekstu, prazna e-pošta, statusi 404, **sve veze i slike na celom sajtu (99 adresa)**, polja u panelu; svi raniji testovi. **Nije testirano:** Safari, Firefox, pravi telefon.

## 3f. Faza 7 – urađeno
- **SEO po strani:** grupa „Google i deljenje“ na svakoj strani u Sadržaju (`seo_<strana>_title`, `_desc`, `_img`), zajednička slika `seo_img` i prekidač `seo_index` u Opšte. `{trke}` i `{datum}` se zamenjuju stvarnim podacima (`src/lib/seo.ts`). Redosled slike: strana (trka i album imaju svoju) → zajednička → `public/img/deljenje.jpg`.
- `sitemap.xml` (javne strane, vidljive trke, albumi sa fotografijama), `robots.txt` (ne pominje panel, nije zaštita). Kad je `seo_index` isključen: `noindex` svuda, prazan sitemap. Potvrda i greška obrasca, sakrivena trka i 404 su uvek `noindex`.
- **Podaci o događaju** (`SportsEvent`) na Početnoj i strani trke, samo iz unetih podataka: nema ih bez datuma i mesta ni posle trke; cena samo ako je uneta.
- **Font i ikonice su na sajtu:** Manrope u `public/fonts` (OFL), ikonice u `src/lib/icons.ts` (Tabler, MIT) preko `<Icon name>`. Ikonica izabrana u panelu koje nema u spisku učitava se pojedinačno sa jsDelivr-a. Javne strane nemaju spoljnih zahteva osim mape staze. Panel je ostao na Tabler fontu.
- **Manje slike:** pregledač uz veliku pravi i verziju širine 1000 px (`<ključ>__m` u `site_images`), nudi se kroz `srcset`. Slike postavljene pre ove faze rade, ali nemaju manju verziju dok se ne postave ponovo.
- **Baza (bez izmene šeme):** verzije slika su u jednom redu `_slike` tabele `content`, pa javne strane ne čitaju tabelu sa slikama; stanje događaja ide u jednom paketu. Red se sam napravi ako ne postoji. Ko ručno menja `site_images`, mora da obriše i red `_slike`. Javni HTML se ne kešira.
- `public/_headers`: keš za `/_astro`, `/fonts`, `/img`. Zaštitna zaglavlja za javne strane u `middleware.ts`.

### Testirano lokalno (Chromium, probna baza)
14 strana × 7 širina, axe na 2 širine, naslovi/opisi/slike, događaj (bez datuma, posle trke, zatvorene prijave, bez cene, zimsko vreme, sakrivena trka, HTML u nazivu), sve adrese iz sitemap-a, spoljni zahtevi, mala i velika verzija slike, vraćanje na početno, pregled u panelu, stara baza, pravni tekst nepromenjen; svi testovi faza 1–6 i panela. **Nije testirano:** Safari, Firefox, pravi telefon, stvarni prikaz u Google pretrazi i pri deljenju na mrežama.

## 3g. Strana posle prijave i IPS QR (odobreno 2026-12-27, varijanta B)
- `src/components/Potvrda.astro`: potvrda, startni broj, podaci za uplatu sa kopiranjem i IPS QR kod. Kad nema koda, kartica za uplatu se širi. Prijavljivanje, startni brojevi, evidencija uplata i šema baze nisu menjani (kolačić `reg_ok` dodatno nosi ID trke `i`).
- **QR kod pravi sajt** za svakog trkača (`src/lib/ips.ts`, biblioteka `uqr`, MIT) po preporukama NBS: račun od 18 cifara sa kontrolnim brojem, naziv i svrha latinicom, svrha do 35 znakova. Iznos je uvek trenutna kotizacija trke. Prikazuje se samo kad su primalac, račun i šifra plaćanja ispravni i kad je iznos veći od nule. Skeniranje nije potvrda uplate.
- `{broj}` u pozivu na broj daje startni broj trkača; uz model 97 kontrolni broj se računa sam.
- **Pregled u panelu:** Sadržaj → Prijava i uplata → „Posle prijave“ prikazuje primer podataka i nesačuvane izmene (`/prijava?pregled=1`, samo za prijavljenog administratora, ništa se ne upisuje). Celina „IPS QR kod“ piše šta nedostaje da bi se kod prikazao.
- Novi tip polja `icon` (jedna ikonica, isti birač kao u listama).

Nova polja: `signup_ok_icon`, `signup_bib_icon`, `signup_pay_icon`, `_text`, `_code`, `_model`, `_ref`, `_free`, `signup_copy_btn`, `_icon`, `_done`, `signup_qr_show`, `_title`, `_icon`, `_text`, `_btn`, `_btn_icon`. Početni tekstovi `signup_ok_text`, `signup_bib_text` i `signup_pay_note` usklađeni su sa maketom; vrednosti koje je korisnik sačuvao ostaju.

### Testirano lokalno (Chromium, probna baza)
Kod pročitan čitačem sa ekrana na 13 širina i iz preuzete slike; kopiranje; promena kotizacije, besplatna trka, bez iznosa, neispravan račun; ćirilica i dugačka imena; drugi posetilac; bez JavaScript-a; pregled i čuvanje u panelu; axe; stara baza; svi raniji testovi. **Nije testirano:** skeniranje pravom bankom, zvanični NBS validator, Safari, Firefox, pravi telefon.

## 3h. Rezultati (odobreno 2026-12-27), četiri podfaze
| Podfaza | Status |
|---|---|
| 1. Struktura baze i izdanja | Završena, odobrena |
| 2. Panel i uvoz (XLSX i CSV u tri koraka, ručni unos, izvoz, objavljivanje) | Završena, odobrena |
| 3. Javna strana rezultata | Završena, odobrena |
| 4. Završno testiranje | Završena, odobrena |

- **Tri nove tabele** (`src/lib/results.ts`): `result_editions`, `result_races`, `results`. Nemaju vezu sa `distances`, `categories` i `registrations`, pa izmena tekuće trke ne dira arhivu. Postojeće tabele nisu menjane.
- **Nacrt i objavljeno su odvojeni redovi:** `results.live` = 0 je radna verzija, 1 je objavljena. Objavljivanje (podfaza 2) kopira 0 u 1; javna strana sme da čita samo `live = 1`. `result_races.dirty` = 1 znači da se nacrt razlikuje od objavljenog.
- `result_races.names` = 0: javno bez imena (dečija trka; panel to sam predlaže za naziv sa „deč“ ili „dec“). U podfazi 3 ime ne sme ni u HTML ni u pretragu.
- **Podfaza 2, panel jedne trke** (`/dashboard/rezultati/[id]`): ručni unos i izmena, brisanje pojedinačno i grupno, pretraga i filteri u pregledaču (`src/scripts/rezultati.ts`), objavi / objavi izmene / odbaci izmene / povuci. Zamena objavljenog traži potvrdu i na serveru (`replace=1`).
- **Uvoz u tri koraka** (`/dashboard/rezultati/uvoz`, `src/scripts/uvoz.ts`): fajl se čita u pregledaču (`src/lib/sheet.ts`, bez biblioteke), kolone prepoznaje i redove proverava `src/lib/resultrows.ts`, a ista provera se ponavlja na serveru (`/api/admin/rezultati-uvoz`; `dry: true` samo broji). Podrazumevano ažurira po startnom broju, bez broja po imenu i vremenu. Uvoz menja samo nacrt. Najviše 5000 redova.
- **Izvoz i šablon:** `/api/admin/rezultati-izvoz?trka=ID&f=csv|xlsx`, `?sablon=1`. Izvozi se nacrt; izvezen fajl može ponovo da se uveze.
- `src/lib/text.ts`: `norm()` izjednačava ćirilicu, latinicu i dijakritike za pretragu; istu funkciju treba da koristi javna strana.
- **Podfaza 3, javna strana** (`/rezultati`, podaci iz `publicResults()` u `src/lib/results.ts`): čita samo `live = 1` trka sa `published_at`. Parametri: `godina`, `trka` (naziv kao adresa, npr. `5-km`), `pol`, `kat`, `q`, `strana` (50 redova). Radi bez JavaScript-a; uz njega se menjaju samo delovi sa `data-p`. Filteri ne menjaju plasman, medalja prati ukupni plasman.
- Kad je `names = 0`, ime se ne čita iz baze, ne ulazi u HTML i ne može da se pretraži (samo startni broj). Prekidač važi odmah, bez ponovnog objavljivanja.
- **Pregled nacrta:** `/rezultati?nacrt=ID` radi samo za prijavljenog administratora (`locals.preview` u middleware-u), bez keša i indeksiranja; ostali vide običnu stranu.
- Polja u Sadržaju: postojeća `results_*` su zadržana, dodati su natpisi, poruke, strane, napomena, izvor i ikonica. Lista `results_editions` prikazuje samo godine koje nemaju objavljene rezultate u sistemu.
- **Podfaza 4, završno testiranje:** ceo tok u Chromium-u i WebKit-u 2.52 (Safari motor, na Linux-u), uvoz i izvoz kroz LibreOffice, nezavisnost arhive od tekuće trke, istekla prijava, dvoklik, zahtev sa drugog sajta, 5000 redova lokalno. Ispravljeno: tabela na `/rezultati` nije se videla do skrolovanja (animacija pojavljivanja je sada isključena za `.rez`); „Dečaci“ i „Devojčice“ daju pol pri uvozu. Nije testirano: Firefox, pravi telefon, velik uvoz na produkciji.
- Testove animacije pojavljivanja raditi bez `prefers-reduced-motion`, inače se sakriven sadržaj ne primeti.
- Fajlovi sa rezultatima sadrže imena takmičara i ne smeju u repozitorijum.
- Panel: `/dashboard/rezultati`, API `/api/admin/izdanja` (samo administrator).
- **Odluke korisnika:** pol se prepoznaje iz kategorije uz proveru u pregledu; DNF, DNS i DSQ se čuvaju bez plasmana, na dnu; „Muška - apsolutna“ svuda umesto „Muški Apsolutna“.
- Početni tekst politike privatnosti dopunjen je uz odobrenje (šta se objavljuje u rezultatima i trajna arhiva); treba pravnik da potvrdi.
- Podaci takmičara se ne čuvaju u repozitorijumu (javan je).

## 3i. Faza 8, ostatak (odobreno 2026-12-27)
| Stavka | Status |
|---|---|
| 8.1 Zaštita obrazaca od spama | Završena, čeka korisnikov test |
| 8.2 Rezervna kopija baze | Završena, čeka korisnikov test |
| 8.3 Startna lista za štampu | Završena, čeka korisnikov test |
| 8.4 Dodaj u kalendar | Završena, čeka korisnikov test |
| 8.5 Mejlovi | Nije počela: treba domen, nalog za slanje i odobren tekst politike privatnosti |

- **8.1** (`src/lib/limit.ts`, nova tabela `form_hits`): po mreži najviše 15 prijava u 10 minuta i 80 na dan, 4 poruke u 10 minuta i 15 na dan. Adresa se čuva samo kao HMAC i briše posle 24 sata. Broje se samo ispravna slanja. Kvar brojača ne zaustavlja prijave. Ista poruka u roku od sat vremena upisuje se jednom. Turnstile se dodaje samo ako spam prođe. Rečenica o tome je uz odobrenje dodata u početni tekst politike privatnosti.
- **8.2** (`/api/admin/rezerva`, `src/lib/rezerva.ts`, dugmad u „Korisnici“): SQL fajl u delovima, spaja ga pregledač. Bez `settings`, `admin_users`, `login_attempts` i `form_hits`. Dug tekst je podeljen jer D1 prima najviše 100 KB po naredbi. **Vraćanje** (briše trenutne podatke u tim tabelama, samo uz dogovor): `npx wrangler d1 execute galop-db --remote --file=<fajl>.sql`. Lokalno je provereno da je vraćena baza ista kao izvorna. Kopije sadrže lične podatke i ne smeju u repozitorijum.
- **8.3** (`/dashboard/startna-lista`): isti filteri kao Pregled prijava, svaka trka na novoj strani, redosled po broju ili prezimenu (azbučno, ćirilica i latinica zajedno). Telefon se ne štampa.
- **8.4** (`src/lib/kalendar.ts`, `/kalendar.ics`, `Kalendar.astro`): na odbrojavanju i na strani posle prijave, samo dok je datum unet i nije prošao. Natpis je polje `home_count_cal`.

- **Sponzori u panelu (2026-12-28):** polja `home_sponsors*` su izdvojena iz strane Početna u zasebnu stavku `Sadržaj → Sponzori` (`page: 'sponzori'`). Ključevi i sačuvane vrednosti su isti, a na sajtu odeljak i dalje stoji na početnoj strani.

## 4. Poznato, rešava se u svojoj fazi
- Odbrojavanje u panelu (Pregled prijava) i dalje računa po satu računara na kom je otvoren; javno je ispravljeno.
- GPX za 5 km u produkciji je probni (Mančester). Korisnik ga namerno ostavlja dok traje testiranje; ne uklanjati.
- Početni odgovor u čestim pitanjima „Kada admin otvori prijave…“ je tekst iz koda; korisnik ga menja u panelu.
- `cselect.js` i `cselect.css` sada koristi samo panel.
- Fotografije se čuvaju u D1. Za veliku galeriju kasnije razmotriti R2 (traži izmenu Cloudflare podešavanja i odobrenje).
- Grane van `main` padaju u Cloudflare build-u i ostave crvenu oznaku na commit-u; na sajt to ne utiče.

## 5. Sledeće
Redizajn (faze 1–7), sistem rezultata i stavke 8.1–8.4 su završeni. Mejlovi (8.5) i Turnstile traže poseban dogovor.
