/// <reference path="../.astro/types.d.ts" />

type Runtime = import('@astrojs/cloudflare').Runtime<{
  DB?: any;
  ADMIN_INITIAL_PASSWORD?: string; // samo za prvi nalog u praznoj bazi
}>;

declare namespace App {
  interface Locals extends Runtime {
    state: import('./lib/db').State;
    c: (key: string) => string;
    img: (key: string) => string;
    srcset: (url: string) => string | undefined;
    lst: (key: string) => Record<string, string>[];
    preview?: boolean; // pregled strane posle prijave, samo za administratora
    isAdmin: boolean;
    isDefaultCreds: boolean; // true dok neki korisnik još ima početnu lozinku
    admin: { id: number; username: string; mustChange: boolean; role: import('./lib/roles').Role } | null; // mustChange: panel je zaključan dok ne promeni početnu lozinku
  }
}
