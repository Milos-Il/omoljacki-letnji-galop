// @ts-check
import { defineConfig } from 'astro/config';

// Za sada je sajt potpuno statičan (brz i jednostavan za Cloudflare).
// Kada dodamo prijave i dashboard, uključujemo @astrojs/cloudflare adapter i D1 bazu.
export default defineConfig({
  output: 'static',
});
