// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Sajt se renderuje na serveru (Cloudflare Worker), jer prijave, datum trke i
// dashboard dolaze iz D1 baze. Statični fajlovi (slike, logo) se i dalje serviraju direktno.
export default defineConfig({
  output: 'server',
  adapter: cloudflare(),
});
