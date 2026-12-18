# Omoljački letnji galop

Sajt trke Omoljački letnji galop (Omoljica, Pančevo).

Tehnologije: Astro (statički sajt), Cloudflare. Prijave i admin dashboard dolaze kasnije (Cloudflare D1).

## Pokretanje lokalno

```
npm install
npm run dev
```

## Objava na Cloudflare-u

- Build command: `npm run build`
- Build output directory: `dist`
- Node verzija: 22 (`.nvmrc`)

## Gde se šta menja

- `src/data/site.ts`: datum trke (`raceDate`), da li su prijave otvorene (`registrationOpen`), trke, sponzori, tekstovi, kontakt.
- `public/img/`: privremene ilustracije. Zameniti pravim fotografijama sa ranijih trka.
- `public/logo-white.png` i `public/logo-black.png`: logo sa providnom pozadinom.
- `src/styles/global.css`: boje, fontovi i stilovi.
