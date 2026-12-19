// XML sitemap generated from the built pages. Excludes noindex pages.
import type { APIRoute } from 'astro';
const EXCLUDE = ['/404', '/bedankt', '/formulier-niet-verzonden'];
export const GET: APIRoute = ({ site }) => {
  const pages = import.meta.glob('./**/*.astro', { eager: false });
  const urls = Object.keys(pages)
    .map((p) => p.replace(/^\.\//, '/').replace(/\.astro$/, '').replace(/\/index$/, '/').replace(/^\/index$/, '/'))
    .filter((u) => !EXCLUDE.includes(u))
    .sort();
  const today = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${new URL(u, site).href.replace(/\/$/, u === '/' ? '/' : '')}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    `\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
