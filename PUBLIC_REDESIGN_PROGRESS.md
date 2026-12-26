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
| 1 | Zajednički dizajn sistem, zaglavlje, meni, futer, prekidač za trke | Završena, čeka korisnikov test |
| 2 | Početna | Čeka odobrenje |
| 3 | Trke i stranica trke | – |
| 4 | Prijava, uplata, kontakt | – |
| 5 | O nama, nagrade, galerija, rezultati | – |
| 6 | Partneri, pravila, privatnost, 404 | – |
| 7 | SEO, performanse, pristupačnost, završna provera | – |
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

## 4. Poznato, rešava se u svojoj fazi
- Unutrašnjost strana je stari raspored u novim bojama. Početna je na telefonu dugačka (faza 2).
- Odbrojavanje pokazuje 00 bez datuma i zavisi od vremenske zone posetioca (faza 2).
- „Datum, start i kotizacija biće objavljeni uskoro“ je fiksno na stranici trke; iste ilustracije za sve trke; GPX za 5 km u produkciji je iz Mančestera (faza 3).
- Obrazac se posle greške vraća prazan (faza 4).
- Opisi za Google i dalje pominju fiksne distance (faza 7).
- Grane van `main` padaju u Cloudflare build-u i ostave crvenu oznaku na commit-u; na sajt to ne utiče.

## 5. Sledeće
Faza 2 (početna, maketa `00_Pocetna.png`): predlog je da u nju uđe i vizuelni birač ikonica za liste u panelu. Čeka se odobrenje.
