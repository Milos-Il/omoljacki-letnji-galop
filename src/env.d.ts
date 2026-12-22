/// <reference path="../.astro/types.d.ts" />

type Runtime = import('@astrojs/cloudflare').Runtime<{
  DB?: any;
  ADMIN_USER?: string;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}>;

declare namespace App {
  interface Locals extends Runtime {
    state: import('./lib/db').State;
    isAdmin: boolean;
    isDefaultCreds: boolean;
  }
}
