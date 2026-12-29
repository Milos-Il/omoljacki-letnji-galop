# PROJECT_CONTEXT – Omoljački letnji galop (sajt + administratorski panel)

Dokument za nastavak rada u novoj sesiji / na drugom Claude nalogu. Napisan 2026-12-25 na osnovu stvarnog koda u repozitorijumu i toka dosadašnjeg razvoja.

Oznake: **[P]** potvrđeno u kodu/repozitorijumu · **[K]** kazao korisnik u razgovoru (ne može se proveriti iz koda) · **[?]** pretpostavka ili nepoznato.
Dokument ne sadrži lozinke, tokene ni lične podatke. Početni nalog panela i način promene lozinke opisani su u `README.md`.

---

## 1. Opšte informacije

**Projekat:** sajt trke **„Omoljački letnji galop"** (Omoljica, Pančevo), 4. izdanje, trka je krajem leta 2027. [K] Instagram: `@omo_letnji_galop`. Domen još ne postoji; sajt radi na besplatnoj `*.workers.dev` adresi. [K]

**Namena:** javni sajt (informacije, trke, prijava, galerija, kontakt) + administratorski panel `/dashboard` kojim organizator sam upravlja prijavama, trkama, sadržajem, galerijom, porukama i korisnicima.

**Ciljevi:** moderan sajt koji organizator sam uređuje bez programera; prijava takmičara sa automatskim startnim brojem; pregled prijavljenih za organizatora; bez javne liste prijavljenih (lični podaci, uključujući maloletnike i telefone). [K]

**Korisnik/vlasnik:** govori srpski (piše ćirilicom u razgovoru, sajt je na latinici), obraća se sa „брате". Radi „jednu po jednu stvar": ja predlažem, on kaže „kreni", testira na telefonu i šalje screenshotove grešaka. Često radi kasno uveče (Europe/Belgrade).

### Važne preferencije i odluke [K]
- Sajt na **latinici**, svetla tema, font naslova Archivo, **bez kurziva**; boje: zlatna `#F2A413`, narandžasta `#E4640F`, krem `#FFF8E8`, crna `#111`. Zaglavlje prozirno na vrhu, crno posle skrolovanja. Inspiracija šablonom „Marigold Mile" (ne kopija).
- Javna lista prijavljenih **ne postoji**.
- Izmene se šalju **direktno na `main`**; Cloudflare automatski objavljuje.
- Zaštita od spama (Cloudflare Turnstile) – odloženo.
- Domen + automatski mejl pri prijavi – odloženo „dok ne završimo sve" (vidi odeljak 9).
- **Javni sajt: u toku je petrol-zlatni redizajn po fazama. Merodavan je `PUBLIC_REDESIGN_PROGRESS.md`**; opis boja i fonta javnog sajta iznad je stara verzija.
- Panel: krem/zeleni redizajn završen u 9 faza (vidi `REDESIGN_PROGRESS.md`).
- Redizajn panela (veliki prompt od 2026-12-25) vodi se fazno; pravila u `REDESIGN_PROGRESS.md`.

### Obaveze korisnika pre otvaranja prijava [K/P]
1. Promeniti početnu lozinku (Dashboard → Korisnici). Traka upozorenja se prikazuje dok bilo ko ima `must_change = 1`.
2. Upisati račun za uplatu (Sadržaj → Prijava i uplata) i naziv organizatora (Sadržaj → Politika privatnosti).
3. Pravni pregled tekstova **Politika privatnosti** i **Pravila trke** – to je moj nacrt, nije pravno proveren.
4. Zameniti privremene SVG ilustracije (`public/img/*.svg`) pravim fotografijama i tekstovima.

---

## 2. Tehnička dokumentacija

### Tehnologije [P]
- **Astro 5** (`output: 'server'`, SSR) + **@astrojs/cloudflare ^12**; **Wrangler ^4** (dev zavisnost). Nema drugih runtime biblioteka.
- **Cloudflare Workers** (sa statičkim „assets" bindingom) + **Cloudflare D1** (SQLite). **R2 se ne koristi.**
- Čist CSS (`src/styles/global.css` javni sajt, `src/styles/admin.css` panel); vanilla JS u `public/js/`.
- Spoljašnji resursi: na javnom sajtu samo mapa staze (font i ikonice su u projektu, retka ikonica se učitava sa jsDelivr-a); u panelu Tabler Icons (jsDelivr) i Google Fonts (Manrope); Leaflet 1.9.4 (cdnjs, mapa staze), OpenStreetMap pločice.

### Komande [P]
`npm install` · `npm run dev` · `npm run build` · `npm run preview` (`package.json`). Nema test skripte ni linta.
**Lokalni build i pokretanje rade** (provereno 2026-12-25): `npm run build`, zatim `npx wrangler dev --local` pravi praznu lokalnu D1 bazu za bezbedno testiranje. Bez baze lokalno sajt koristi podatke iz `src/data/site.ts`, a panel javlja da baza nije povezana (README).

### Arhitektura [P]
- `src/middleware.ts` pokreće se na svakom zahtevu: `ensure(db)` (pravi šemu), autentifikacija za `/dashboard*` i `/api/admin*`, za javne stranice puni `locals.state`, `locals.c/img/lst` (uređivani sadržaj). Preskače state/sadržaj za `/api/`, `/foto/`, `/slika/`, `/staza/`. Za panel dodaje `X-Robots-Tag: noindex, nofollow` i `Cache-Control: no-store`.
- Baza se dobija iz `Astro.locals.runtime.env.DB` (binding `DB`).
- Šema se pravi **lazy** u `src/lib/db.ts` (`CREATE TABLE IF NOT EXISTS`); kasnije kolone se dodaju `ALTER TABLE` u try/catch. **Nema posebnih migracionih fajlova.**
- Uređivani sadržaj: `src/data/fields.ts` (definicija stranica i polja), `src/lib/content.ts` (učitavanje), vrednosti u tabeli `content`; slike u `site_images`.

### Struktura direktorijuma [P]
```
src/
  layouts/        Base.astro (javni), Admin.astro (panel + ajax sloj + toast + navigacija)
  components/     Header, Footer, Countdown, PageHero, RaceList, RegisterButton, ListRow
  components/admin/  StatCard, ProgressBar, StatusBadge, Accordion, EmptyState, PageHeader, ChartCard (redizajn, faza 1)
  data/           site.ts (podrazumevane trke, nav), content.ts, fields.ts (PAGES + FIELDS editora sadržaja)
  lib/            db.ts, auth.ts, content.ts, bib.ts, admin.ts, util.ts, palette.ts
  pages/          javne stranice, dashboard/, api/ (kontakt, prijava, admin/*), foto/, slika/, staza/
  styles/         global.css, admin.css
public/
  js/             cselect.js (sopstveni dropdown), adminfx.js (animacije panela), adminui.js (potvrde, guard)
  css/            cselect.css
  img/            privremene SVG ilustracije; logo-white.png, logo-black.png, favicon.svg
wrangler.jsonc    Cloudflare konfiguracija (ime, D1 binding, assets)
REDESIGN_PROGRESS.md, PROJECT_CONTEXT.md, README.md
```

### Zajednički stilovi/skripte [P]
- `public/js/cselect.js` + `public/css/cselect.css`: zamena za `<select>` (prosta enhancement: native select ostaje u formi; tastatura, ARIA, ide naviše pri dnu ekrana, radi u `<dialog>`; `window.csSync(root)` posle programske promene vrednosti). Učitava se i u `Base.astro` i u `Admin.astro`.
- `public/js/adminfx.js`: animirani podmeni „Sadržaj" i accordion (`details.dd`, `details.ui-acc`), animirano zatvaranje svih `<dialog>` (override `HTMLDialogElement.prototype.close`), prelaz pri odlasku na drugu stranu panela.
- `public/js/adminui.js` (novo): potvrda brisanja preko `data-confirm` + `window.adminConfirm(msg, opts)` i upozorenje o nesačuvanim izmenama za `<form data-guard>`.

---

## 3. Javni deo sajta [P]

| Ruta | Sadržaj |
|---|---|
| `/` | početna: hero, o trci, odbrojavanje, trke, sponzori, startni paket, nagrade, poziv za partnere |
| `/o-nama`, `/nagrade`, `/rezultati`, `/kontakt` | uređivani tekstovi/liste; rezultati su arhiva izdanja sa linkovima („Uskoro" ako nema linka); kontakt + FAQ + forma |
| `/trke`, `/trke/[slug]` | pregled trka + vremenski raspored dana trke (tačkice); stranica trke: opis (može se prepisati po trci), startni paket, **mapa staze (Leaflet), profil elevacije, statistika, preuzimanje GPX** ako je GPX otpremljen |
| `/prijava` | forma za prijavu; posle uspeha panel sa uputstvom za uplatu |
| `/galerija`, `/galerija/[id]` | albumi po godinama, filter po trci, fotografije |
| `/postani-partner`, `/pravila`, `/privatnost` | uređivani tekstovi (pravila i privatnost su moj nacrt) |
| `/foto/[id]/[size]` | servira fotografije iz baze (thumb/full) |
| `/slika/[key]` | servira slike sajta iz `site_images` (uklj. logoe sponzora `sp_<16hex>`) |
| `/staza/[slug].gpx` | GPX staze (`?dl=1` = preuzimanje) |
| `/api/prijava`, `/api/kontakt` | obrada formi |

Ostalo: animacija pojavljivanja blokova pri skrolu (`.reveal`, IntersectionObserver u `Base.astro`), futer uvek pri dnu, mobilni meni sajta (zaobljeni panel zdesna sa ikonicama i pozadinskim zatamnjenjem).
Dugme „Prijavi se" je onemogućeno dok prijave nisu otvorene (`event.registration_open`). Datum prikazuje „Uskoro" dok nije podešen.

### Prijavljivanje (`src/pages/api/prijava.ts`) [P]
- Polja: ime, prezime (max 60), telefon (regex `^\+?[0-9][0-9 /().-]{5,23}$`), pol (`M` ili `Z`), godine (3–99), trka (`distance_id`), obavezna saglasnost.
- Skriveno polje `website` je zamka za botove (popunjeno → tiho „uspeh").
- Odbija ako prijave nisu otvorene; duplikat = isto ime+prezime (bez razlike velikih/malih slova) + telefon + trka.
- Veličina majice (`shirt`) je obavezna ako lista veličina u Sadržaju nije prazna. **Nema** polja za email; **nema** rate-limit-a ni Turnstile-a.
- Kategorija se određuje automatski: prva iz `categories` sa `age_from <= godine <= age_to` (redom po `age_from`). Podrazumevane: Do 12, 13–17, 18–29, 30–39, 40–49, 50+.
- Status na početku: `prijavljen`. Admin menja u `spreman` (ili to uradi evidentiranje uplate, `paid_at`/`paid_amount`; „Spreman" bez uplate je dozvoljen, za goste).
- Posle upisa dodeljuje se startni broj, a kolačić `reg_ok` (30 min, path `/prijava`, HttpOnly) nosi ime/trku/kotizaciju/startni broj za ekran sa uputstvom (`{ime}`, `{trka}` placeholderi iz Sadržaj → Prijava i uplata).
- Kotizacija: `distances.fee` (ceo broj, RSD, može biti `NULL`); prikaz `"<fee> RSD"`. Unos u panelu je tolerantan (`1.500`, `1 500`, `1500 RSD`).

### Startni brojevi (`src/lib/bib.ts`, `fmtBib` u `util.ts`) [P]
- Svaka trka ima `bib_start` (može biti 0) i `bib_pad` (dužina unetog početnog broja → vodeće nule, npr. `0001`).
- Novi prijavljeni dobija **prvi slobodan broj ≥ bib_start** (`nextBib`/`assignBib`, ponovni pokušaj na konflikt jedinstvenog indeksa `idx_reg_bib (distance_id, bib) WHERE bib IS NOT NULL`).
- Promena početnog broja trke pomera sve postojeće brojeve za istu razliku (kroz batch preko privremenih negativnih vrednosti).
- Izmena broja prijave u panelu: ako je zauzet, prikazuje se ko ga ima i nudi `bibswap` (zamena) ili `bibmove` (drugom se dodeljuje prvi slobodan).
- CSV izvoz ima kolonu „Startni broj".

---

## 4. Administratorski panel [P]

Prijava: `/dashboard/login`. Navigacija: Pregled prijava, Trka, Sadržaj (podmeni), Sponzori, Galerija, Rezultati, Poruke, Aktivnosti (samo administrator), Korisnici, Sajt ↗; iznad navigacije globalna pretraga (Ctrl/Cmd+K, na telefonu lupa); gore desno (`UserBar.astro`) zvonce sa poslednjim aktivnostima (samo administrator) i meni korisnika sa Odjavom (desktop: krem sidebar pune visine; telefon: zaglavlje, panel zdesna i donja traka sa 4 stavke).

- **Prijave** (`/dashboard`): statistike (ukupno, prijavljeni, spremni, M/Ž i broj po trkama sa brojem spremnih), filteri uživo (pretraga ime/prezime/telefon, trka, pol, kategorija, status segmentirano) bez osvežavanja (`#results`), tabela sa kolonom checkbox-ova, masovne akcije („Označi kao Spreman", „Vrati u Prijavljen", „Obriši označene"), izmena prijave u **prozoru** (`<dialog id="edit-dialog">`, sadržaj učitava `/dashboard/prijava/[id]`), CSV izvoz („Excel", separator `;`, zaštita od formula), promena statusa klikom na značku.
- **Trka** (`/dashboard/trka`): osnovni podaci (naziv, datum/vreme starta, otvaranje prijava), distance (naziv, oznaka, dužina, limit, kotizacija, početni startni broj, redosled; dodavanje/izmena/brisanje – brisanje nije moguće dok postoje prijave), opisi po trci (`race_<slug>_<intro|who|start|terrain|age>`), staza GPX (otprema, klijentsko parsiranje i pojednostavljenje ≤3000 tačaka, statistika, brisanje), starosne kategorije (CRUD).
- **Sadržaj** (`/dashboard/sadrzaj/[page]`): stranice iz `PAGES` u `fields.ts` – Početna, O nama, Trke, Nagrade, Rezultati, Kontakt, Prijava i uplata, Postani partner, Pravila trke, Politika privatnosti, Opšte. Tipovi polja: text, textarea, image, list (kolone text/textarea/icon/image). Logoi sponzora su dinamičke slike.
- **Galerija**: albumi (godina, naziv), otprema fotografija (JPEG, sažimanje u pregledaču: puna ≤ ~1,1 MB, minijatura ≤ 120 KB), oznake trka po fotografiji (`photo_races`), brisanje.
- **Poruke**: lista sa porukama sa kontakt forme, „Označi kao pročitano", brisanje.
- **Korisnici**: dodavanje (3–30 znakova: mala slova, brojevi, `. _ -`), uloge Administrator i Fotograf (samo Galerija), promena lozinke (min. 8 znakova, provera trenutne), brisanje (ne sebe, ne poslednjeg).
- **Ajax sloj** u `Admin.astro`: globalni `submit` šalje formu na `/api/admin/*` preko fetch-a, prikazuje spinner (`.busy`) i toast (`window.__adminFlash`), a za akcije iz liste `SWAP = ['add','delete','toggle','bulk','password','reset','bibswap','bibmove']` zamenjuje `.wrap` (skripte bez `data-keep` se ponovo izvršavaju). Prelaz na drugu putanju → `location.href`.

### API rute `/api/admin/*` (sve zahtevaju prijavu, inače 401) [P]
`login`, `logout`, `event` (podaci o trci), `distance` (add/save/delete), `category` (add/save/delete), `registration` (save/toggle/delete/bulk/bibswap/bibmove), `export` (CSV), `sadrzaj`, `slika` (slike sajta), `opis-trke`, `staza` (GPX; dozvoljene oznake: gpx, metadata, name, trk, trkseg, trkpt, ele), `album`, `foto` (upload/save/delete), `message` (read/delete), `korisnik` (add/password/delete). Javne: `/api/prijava`, `/api/kontakt`.

---

## 5. Baza podataka (D1, binding `DB`, baza `galop-db`) [P]

Tabele: `event` (jedan red, id=1: name, race_date, registration_open) · `distances` (slug, name, label, distance, cutoff, fee, sort, bib_start, bib_pad, visible) · `categories` (name, age_from, age_to) · `registrations` (first_name, last_name, distance_id, distance_name, age, gender `M|Z`, phone, category, consent, status `prijavljen|spreman`, created_at, bib, shirt, paid_at, paid_amount) · `settings` (key/value; `session_secret`) · `admin_users` (username NOCASE unique, password_hash, ver, must_change, role, created_at) · `content` (key/value; liste kao JSON) · `site_images` (key, base64 data) · `routes` (distance_id, gpx, points, km, gain, loss, lo, hi) · `albums` (year, title, cover_id) · `photos` (album_id, thumb, full – base64, w, h) · `photo_races` · `messages` (name, email, body, is_read, created_at) · `result_editions` (year, name) · `result_races` (edition_id, name, sort, source_url, names, published_at, dirty) · `results` (race_id, live, place, bib, name, category, cat_place, time, secs, gender, status, search) · `form_hits` (form, ip – heš, at; ograničenje slanja obrazaca) · `activity` (istorija promena, vidi `ADMIN_UPGRADE_PROGRESS.md`).
`login_attempts` (ip, who, at) · Indeksi: `idx_reg_bib` (jedinstven, parcijalni), `idx_photos_album`.
**Ne postoje:** polje za email takmičara, istorija promena (audit log), arhiviranje poruka.
Početno punjenje (samo pri prvom pokretanju): podrazumevane trke iz `site.ts`, kategorije, događaj, korisnik `admin` ako postoji secret `ADMIN_INITIAL_PASSWORD`.
Napomena: slike i fotografije su u D1 kao base64 (limit reda 2 MB); za veći broj fotografija planirano je prelaženje na R2 (nije urađeno).

### Autentifikacija i bezbednost [P]
- Lozinke: PBKDF2-SHA256, 100000 iteracija (maksimum na Workers), so 16 B; format `pbkdf2$iter$salt$hash`.
- Sesija: kolačić `adm` (HttpOnly, SameSite=Strict, Secure na https, 7 dana) = `uid.ver.exp.HMAC`; tajna u `settings.session_secret` (generiše se jednom). Promena lozinke ili brisanje korisnika povećava `ver`/briše nalog i odmah poništava sesije.
- Neuspešan login ima kašnjenje 500 ms. Ograničenje: 6 pokušaja po imenu i 20 po adresi u 15 minuta (`login_attempts`).
- Panel i `/api/admin` odgovaraju `noindex` i `no-store`. Uloge: `admin` (sve) i `foto` (samo Galerija), pravila u `src/lib/roles.ts`. Autorizacija se proverava u middleware-u (ne samo skrivanjem dugmadi).
- Lični podaci (imena, telefoni) se nikada ne prikazuju javno.
- Nalog sa početnom lozinkom (`must_change = 1`) je zaključan na `/dashboard/nova-lozinka` dok je ne promeni.
- Opcioni secret `ADMIN_INITIAL_PASSWORD` (samo za prvi nalog u praznoj bazi). Jedini binding je `DB`.

---

## 6. GitHub i Cloudflare [P ako nije drugačije označeno]

- Repo: `https://github.com/Milos-Il/omoljacki-letnji-galop`, grane: `main` (produkcija), `backup-before-public-redesign` (`5197039`, stanje pre redizajna javnog sajta, **ne dirati**), `backup-after-redesign` (**ne dirati**), `backup-before-redesign` (rezervna kopija, **ne dirati**; nalazi se na `1f4a69c`, poslednjem funkcionalnom stanju pre redizajna), `new-branch` (nisam je ja pravio, poreklo nepoznato [?]).
- Cloudflare **Workers** (ne Pages) sa Git integracijom („Workers Builds"): build `npm run build`, deploy `npx wrangler deploy`, konfiguracija u `wrangler.jsonc` (ime `omoljacki-letnji-galop`, `nodejs_compat`, assets `./dist`, D1 binding `DB` → `galop-db`; ID baze je u fajlu). [K za podešavanje u Cloudflare panelu]
- Svaki push na `main` pokreće build i objavu na `*.workers.dev`. Jednom je veza pukla; popravljeno ponovnim povezivanjem GitHub aplikacije u GitHub podešavanjima. [K]
- Ako build padne, korisnik šalje poslednjih 20–30 linija loga (Cloudflare → Workers → Settings → Builds → Build history) ili Workers Logs.
- **Proces rada:** Claude Code radi u repozitorijumu i `git push origin HEAD:main` (direktno na `main`, po želji korisnika); nema PR-ova ni feature grana. Poruke commit-a se završavaju sa:
  ```
  Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
  Claude-Session: <URL sesije>
  ```
  (trailer se uzima iz sistemskog podsetnika svake sesije).
- **Hook:** u sesiji postoji Stop hook koji, kada ima nekomitovanih izmena, traži da se komituju i pošalju. Pravilo za redizajn je jače: **nepotpune međukorake ne objavljivati** (vidi `REDESIGN_PROGRESS.md`). Hook se tumači kao stalna instrukcija korisnika osim ako korisnik kaže drugačije.
- **Vraćanje prethodne verzije:** najsigurnije je novi commit koji vraća stanje (`git revert <hash>` ili vraćanje fajlova iz `backup-before-redesign` u novi commit na `main`), ili „Rollback" prethodnog deploy-a u Cloudflare panelu [?, nije isprobano]. Nikada force push; granu `backup-before-redesign` ne menjati.
- **Šta treba novom nalogu:** pristup GitHub repou `Milos-Il/omoljacki-letnji-galop` sa pravom upisa (push na `main`) – kroz GitHub konektor/Claude Code integraciju i instalaciju Claude GitHub aplikacije na repozitorijum; mogućnost da se repo doda sesiji (`add_repo`). Cloudflare nalog Claude-u ne treba (veza je Git → Cloudflare). Opciono: memorijske datoteke korisnika su vezane za stari nalog i **neće** biti dostupne na novom (zato postoje ova dva dokumenta).

---

## 7. Istorija razvoja i važne odluke

Hronologija (commit-ovi, 2026-12-18 → 25): skelet Astro sajta → Wrangler/Workers → detalji trka, nagrade, rezultati, kontakt/FAQ → prijava + kontakt + panel + D1 → korisnici u bazi, galerija, animacije → uređivanje sadržaja svih stranica (liste, logoi sponzora) → uputstvo za uplatu + privatnost → izmena/masovne akcije prijava → startni brojevi → ajax čuvanje, filteri uživo, modalni prozor → GPX staze, pravila, raspored dana, partneri → moderna dugmad/polja/dropdown/animacije/navigacija → početak redizajna.

### Rešeni problemi (ne ponavljati) [P/K]
- `/prijava` 500: promenljiva `ok` korišćena pre deklaracije (TDZ) → blok pomeren posle deklaracija (`d5bf6a1`).
- Staza se nije prikazivala: upit koristio `race.slug` pre definicije, greška progutana u try/catch → upit posle `if (!race) return Astro.rewrite('/404')`, uz logovanje (`ed02def`).
- Startni broj 200 → 2000 nije menjao postojeće: sada se postojeći pomeraju za razliku; dodate vodeće nule i nulti početak.
- Upozorenje o konfliktu broja u prozoru bilo uklonjeno CSS-om `.msg` → klasa `.conflict`.
- Linije u mreži sponzora i futer koji nije na dnu → flex raspored, `body` kolona.
- Cloudflare Git veza pukla → ponovno povezivanje.
- Kod složenih `<script>` unutar Astro izraza (`{cond && (...)}`) postoji rizik parsera → skripte držati van izraza.
- Kotizacija „nije ostala" nakon unosa druge vrednosti: uzrok **nije utvrđen** (verovatno poruka o formatu); parsiranje je omekšano.

### Delovi koji traže oprez
`Admin.astro` (ajax `SWAP` mehanizam; skripte bez `data-keep` se re-izvršavaju), `dashboard/index.astro` (filteri, prozor, `__editBound`), `bib.ts` (privremene negativne vrednosti pri pomeranju), `db.ts` (lazy šema; ne menjati postojeće kolone), parser GPX-a, `adminfx.js` (override `dialog.close`).

### Poznate greške / ograničenja
Nema Turnstile-a ni ograničenja na javnim formama; sve fotografije u D1; nema emaila (ni polja ni slanja); lozinka mora da se promeni ručno; pravni tekstovi nisu pravno proveravani; rezultati testiranja redizajna: (vidi `REDESIGN_PROGRESS.md`).

### Planirano (po dogovoru, tek posle redizajna/završetka) [K]
Domen (`.rs` se kupuje kod RNIDS registrara i usmerava na Cloudflare DNS; Cloudflare Registrar ne prodaje `.rs`) + automatski mejl pri prijavi (preporuka: Resend; obavezno polje email, politika privatnosti se menja), Turnstile, štampana startna lista po trci, otpremanje rezultata (CSV) + javna pretraga, rezervna kopija baze, eventualno R2 za fotografije, prave fotografije/tekstovi, opciono zaobljenije kartice.

---

## 8. Kako nastaviti
1. Pročitaj `REDESIGN_PROGRESS.md` (tačno stanje redizajna i sledeći korak) i ovaj dokument.
2. Proveri `git status`, `git log`, `git ls-remote --heads origin`.
3. Ne počinji redizajn ispočetka i ne pravi ponovo komponente iz `src/components/admin/`.
