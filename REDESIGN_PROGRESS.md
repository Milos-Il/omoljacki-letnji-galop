# Redizajn administratorskog panela – evidencija rada

Ažurirano: 2026-12-25 (prelazak na drugi Claude nalog). Opšti kontekst projekta: `PROJECT_CONTEXT.md`.
Ne upisivati lozinke, tokene, secrets ni lične podatke takmičara.

## 1. Cilj
Kompletan vizuelni redizajn panela (`/dashboard`) prema 5 referentnih slika (Pregled prijava, Sadržaj, Korisnici, Galerija, Poruke; svaka ima mobilni i tablet/desktop prikaz): svetla krem tema, tamnozelena/zelena/zlatna/narandžasta, moderan sportski SaaS izgled. **Novi raspored, komponente, grafikoni i UX – ne samo boje.** Javni sajt se ne dira. Slike su same po sebi samo demonstracija (podaci na njima su izmišljeni).
Referentne slike su bile priložene u razgovoru i **nisu u repozitorijumu**; ako novoj sesiji zatrebaju, korisnik ih mora ponovo poslati.

## 2. Obavezna pravila (iz korisnikovog prompta)
**Opšta**
- Sačuvati sve postojeće funkcionalnosti, polja, API rute, poslovnu logiku; ne menjati strukturu baze, Cloudflare konfiguraciju, secrets, autentifikaciju (bez odobrenja), javni sajt.
- Ne koristiti hardkodovane statistike; sve iz stvarnih podataka; ako podatka nema – ne izmišljati. Ne izjednačavati status „Spreman" sa statusom uplate.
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
- **Status uplate** (`paid` kolona + dugme „Označi kao uplaćeno" u izmeni prijave + finansijski pregled): **DA**.
- **Veličina majice** (polje u prijavi + statistika): **DA**.
- **Odgovor na poruku preko `mailto:`**: **NE**.
- Ostalo (uloge korisnika, email takmičara, arhiviranje, audit log, naslovna fotografija albuma): nije odobreno – ne implementirati bez pitanja. Promene baze ići samo u svojoj fazi, uz izričito „da".
Podaci koji već postoje: `created_at`, `status`, `gender`, `distance`, `fee`, `race_date`, `messages.is_read`, albumi/fotografije. Ne postoje: email, majica, uplata (do odobrene izmene), audit log.

## 7. Faze
| # | Faza | Stanje |
|---|---|---|
| 1 | Globalni theme, CSS promenljive, zajedničke komponente | **delimično** (vidi odeljak 8) |
| 2 | Desktop sidebar, mobilna navigacija, globalni layout | nije početo |
| 3 | Pregled prijava, statistike, grafikoni | nije početo |
| 4 | Trka | nije početo |
| 5 | Univerzalni editor sadržaja + sve stranice Sadržaja | nije početo |
| 6 | Galerija | nije početo |
| 7 | Poruke | nije početo |
| 8 | Korisnici | nije početo |
| 9 | Završno testiranje, ispravke, optimizacija | nije početo |
Posle svake faze: provera koda, build/test ako dostupni, provera očuvanja funkcija, commit, push na `main`, izveštaj (izmene, fajlovi, šta testirati), čekanje odobrenja, ažuriranje ovog dokumenta.

## 8. Trenutno stanje faze 1 (provereno u repozitorijumu)
**Objavljeno na GitHub-u (`main`, commit `0d26703`, kasnije samo dokumentacija):**
- Nove Astro komponente u `src/components/admin/`: **StatCard** (kartica, `featured` varijanta sa progress barom i značkom), **ProgressBar**, **StatusBadge** (status = ikonica + tekst + boja: spreman, prijavljen, placeno, neplaceno, nova, procitana, admin, ja), **Accordion** (`<details class="ui-acc">`, animira ga `adminfx.js`), **EmptyState**, **PageHeader**, **ChartCard** (slot `actions`). **Još se nigde ne koriste** (nema ih u stranicama) – nisu ni testirane u build-u.
- `src/lib/palette.ts` – boje po distancama.
- `public/js/adminui.js` (v1) – `window.adminConfirm(msg, opts)` (modal za potvrdu, promise), globalni hvatač klikova/slanja za `data-confirm`; mehanizam **`data-guard`**: forma sa `data-guard` postaje „prljava" pri `input`, `beforeunload` upozorava, čisti se pri `submit`; `window.__adminDirty()`.
- **Zamena `confirm(...)` → `data-confirm="..."`** u: `dashboard/index.astro` (obriši označene, obriši prijavu), `trka.astro` (trka, vrati tekstove, staza, kategorija), `galerija.astro` (album, fotografija), `poruke.astro`, `korisnici.astro`. Tekst koji počinje sa „Obri…" prikazuje se kao opasna akcija (crveno „Obriši").
- `Admin.astro`: Manrope font (Google Fonts), uključena `adminui.js`, `adminfx.js?v=3`.
- `adminfx.js`: accordion (`details.ui-acc`) uz postojeći `details.dd`; `mobile()` uvek vraća true (podmeni je u toku sadržaja); animirano zatvaranje dijaloga (override `close`).
- `admin.css`: na kraju su dodati tokeni (`--g-dark`, `--g`, `--g-light`, `--amber`, `--orange`, `--bg`, `--card`, `--line-2`, `--text`, `--muted-2`, `--shadow`) i stilovi `ui-*` komponenti, skeleton, `dialog.confirm`, `.btn.red.solid`.

**Nije urađeno (preostali deo faze 1):** **nova krem/zelena tema nije primenjena na postojeći izgled panela.** Panel i dalje izgleda kao pre (tamni sidebar, stare boje, zaobljenja pill dugmadi). Preostalo: preboj globalnih stilova (pozadina, kartice 16–20 px, dugmad 8–12 px sa zelenom primarnom, polja, tabele, značke, toast, dijalozi, cselect), primena `data-guard` (ide u fazi 5), bez menjanja strukture stranica.

## 9. Šta je objavljeno / potvrđeno / netestirano
- Objavljeno: sve gore + dokumentacija (`PROJECT_CONTEXT.md`, ovaj fajl).
- **Potvrđeno na produkciji od korisnika:** ništa vezano za redizajn. (Ranije funkcije su potvrđivane usput, npr. prijava i mapa staze.)
- **Nije testirano:** build svih commit-a od `0d26703` (Cloudflare build nije potvrđen), `data-confirm` modal (otvaranje, potvrda, otkazivanje, brisanje iz prozora za izmenu prijave, forme sa `submitter` poljima name/value), `data-guard`, accordion animacija, nove komponente (nijedna se ne renderuje). Lokalni build nije moguć u okruženju bez mreže.

## 10. Poznate potencijalne greške / rizici
- **Redosled događaja:** moj hvatač u `adminui.js` je na `document` u **capture** fazi i poziva `preventDefault`/`stopImmediatePropagation`; ajax sloj u `Admin.astro` i filteri u `index.astro` slušaju `submit` u **bubble** fazi, pa bi potvrda trebalo da se desi pre slanja. To je **zaključak iz čitanja koda, nije testirano**. Prvobitno sam posumnjao na obrnut redosled (da bi ajax sloj poslao formu pre potvrde) – to je odbačeno posle provere načina registracije slušalaca (`document.addEventListener('submit', …)` bez `true`). Ako brisanje ipak ne traži potvrdu ili se ne izvrši posle potvrde, prvo proveriti ovo.
- Potvrda se ponovo pokreće sa `btn.click()` / `form.requestSubmit(submitter)`; ako neka forma u ajax sloju čita `e.submitter` (name/value), mora da radi i posle ponovnog okidanja.
- Dijalog potvrde se otvara nad drugim modalom (`showModal` unutar prozora za izmenu) – očekivano da radi, netestirano.
- `adminfx.js` prepisuje `HTMLDialogElement.prototype.close` za **sve** dijaloge (animacija sa `.closing`; CSS postoji za `#edit-dialog` i `dialog.confirm`, drugi dijalozi se zatvaraju sa kratkim zakašnjenjem ≤320 ms).
- Gornja traka na mobilnom je providna (bez crne); u redizajnu se menja u svetli header + donja navigacija.
- Na GitHub-u postoji grana `new-branch` nepoznatog porekla – ne dirati.

## 11. Sledeći konkretan zadatak
**Završiti fazu 1 – primeniti krem/zelenu temu** na postojeći panel kroz CSS promenljive u `src/styles/admin.css` (bez menjanja strukture), zadržavajući funkcije; pritom privremeno ne ostavljati dominantno crni sidebar (privremeno tamnozelen ili već svetao ako je moguće bez rizika). Zatim: commit, push, izveštaj korisniku sa listom šta da testira (naročito prozor za potvrdu brisanja), čekati odobrenje za fazu 2. Pre faze 3 tražiti od korisnika da pošalje referentne slike (nisu u repou) i, ako ima, originalni zlatni logo.

Poslednji commit sa kodom redizajna: `0d26703`.
