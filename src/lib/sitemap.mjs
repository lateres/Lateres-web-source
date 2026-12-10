// Writes dist/sitemap.xml after the build from the pages Astro actually built,
// so new pages and blog posts are included automatically. Drafts are never built,
// so they are never listed. The 404 page is left out.
import { writeFile } from 'node:fs/promises';

export default function sitemap() {
  let site;
  return {
    name: 'lateres-sitemap',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site;
      },
      'astro:build:done': async ({ dir, pages }) => {
        const paths = pages
          .map((p) => '/' + p.pathname.replace(/^\/|\/$/g, '').replace(/(^|\/)index$/, '').replace(/\.html$/, ''))
          .filter((p) => p !== '/404')
          .sort();
        const urls = [...new Set(paths)].map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
        await writeFile(new URL('sitemap.xml', dir), xml);
      },
    },
  };
}
