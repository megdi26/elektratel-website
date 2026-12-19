// @ts-check
import { defineConfig } from 'astro/config';

// Static-first build. Pages are emitted as "name.html" so URLs have no trailing slash
// (Cloudflare Workers static assets serve /diensten from /diensten.html).
export default defineConfig({
  site: 'https://elektratel.com',
  output: 'static',
  trailingSlash: 'never',
  compressHTML: true,
  // No inline CSS/JS so a strict Content-Security-Policy can be used (see public/_headers).
  build: { format: 'file', inlineStylesheets: 'never' },
  // Future multilingual: add i18n: add { locales: ['nl', 'en'], defaultLocale: 'nl' } when English is added.
});
