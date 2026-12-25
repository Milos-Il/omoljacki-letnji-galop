# Redizajn administratorskog panela – evidencija rada

Ažurirati posle svake faze. Ne upisivati lozinke, tokene, secrets ni lične podatke takmičara.

## Cilj
Kompletan vizuelni redizajn panela (`/dashboard`) prema 5 referentnih slika (pregled, sadržaj, korisnici, galerija, poruke): svetla krem tema, tamnozelena/zlatna/narandžasta, moderan sportski SaaS izgled. Javni sajt se ne dira.

## Pravila (sažeto)
- Sve na grani `main`. Grana `backup-before-redesign` se NE dira (ni push, ni brisanje, ni merge). Bez novih grana, bez force push-a.
- Ne menjati bazu, Cloudflare konfiguraciju, secrets, autentifikaciju, javni sajt bez odobrenja.
- Sve statistike iz stvarnih podataka; bez izmišljenih vrednosti; bez dugmadi bez funkcije.
- Nove funkcije koje traže bazu/backend: prvo predlog, implementacija tek posle odobrenja.
- Posle svake faze: commit, push na `main`, spisak izmena + šta testirati, čekati odobrenje.
- Stil samo u `src/styles/admin.css` (učitava se samo u `Admin.astro`).

## Paleta (CSS varijable u admin.css, opseg: panel)
Tamnozelena #194D2B · zelena #347A40 · svetlozelena #8DBB55 · zlatna #FFC107 · narandžasta #F59E0B · krem #FAF4E8 · kartica #FFFCF7 · ivica #E8DECC · tekst #20251F · sekundarni #6B7280 · uspeh #2E7D32 · greška #DC2626

## Plan komponenti (Astro, `src/components/admin/`)
StatCard, ChartCard (SVG grafikoni bez biblioteke), StatusBadge, ProgressBar, Accordion, ConfirmDialog, EmptyState, PageHeader, BottomNav. Postojeće se koriste: `Admin.astro` (layout + ajax sloj + toast), `ListRow.astro`, `cselect.js`, `adminfx.js`.

## Faze
1. Globalni theme, CSS varijable, zajedničke komponente – nije početo
2. Sidebar, mobilna navigacija, layout – nije početo
3. Pregled prijava, statistike, grafikoni – nije početo
4. Trka – nije početo
5. Editor sadržaja – nije početo
6. Galerija – nije početo
7. Poruke – nije početo
8. Korisnici – nije početo
9. Završno testiranje i optimizacija – nije početo

## Trenutno stanje
Faza: planiranje (čeka odobrenje plana). Poslednji commit pre redizajna: `1f4a69c` (isti kao `backup-before-redesign`).

## Poznati problemi / napomene
- Build i test se ne mogu pokrenuti lokalno (nema mreže za npm); jedini pravi test je Cloudflare build.
- Na GitHub-u postoji i grana `new-branch` koju nisam pravio; ne diram je.

## Sledeći korak
Odobrenje plana i odluke o predlozima koji traže bazu.
