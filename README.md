# Omoljački letnji galop

Sajt trke Omoljački letnji galop (Omoljica, Pančevo).

Tehnologije: Astro (renderovanje na serveru), Cloudflare Workers, Cloudflare D1 (baza).

## Šta sajt radi

- Javne stranice: početna, O nama, Trke (i svaka trka posebno), Nagrade, Rezultati, Kontakt.
- Prijava za trku (`/prijava`), uključuje se iz dashboarda.
- Kontakt forma (poruke se čuvaju u bazi).
- Dashboard na `/dashboard` (korisničko ime i lozinka): prijave, trka (datum, distance, starosne kategorije), poruke.

## Pokretanje lokalno

```
npm install
npm run dev
```

Bez baze (lokalno) sajt koristi podatke iz `src/data/site.ts`, a dashboard prikazuje poruku da baza nije povezana.

## Cloudflare

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Konfiguracija: `wrangler.jsonc`

### Baza (D1)

1. Cloudflare panel: Storage & Databases → D1 SQL Database → Create (npr. `galop-db`).
2. U `wrangler.jsonc` dodati `d1_databases` sa `binding: "DB"` i ID-jem baze.
3. Tabele se prave same pri prvom otvaranju sajta (`src/lib/db.ts`).

### Lozinka za dashboard

U Cloudflare: Settings → Variables and Secrets: `ADMIN_USER`, `ADMIN_PASSWORD` (Secret), opciono `SESSION_SECRET` (Secret).
Dok nisu postavljeni, radi `admin` / `admin` i dashboard prikazuje upozorenje. Obavezno promeniti pre otvaranja prijava.

## Gde se šta menja

- `src/data/site.ts` i `src/data/content.ts`: tekstovi, sponzori, startni paket, česta pitanja.
- Dashboard: datum trke, otvaranje prijava, distance, kategorije.
- `public/img/`: privremene ilustracije. Zameniti pravim fotografijama.
- `src/styles/global.css`: boje, fontovi i stilovi sajta. `src/styles/admin.css`: dashboard.
