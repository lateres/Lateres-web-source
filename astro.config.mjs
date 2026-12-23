// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import rehypeSections from './src/lib/rehype-sections.mjs';
import rehypeExternalLinks from './src/lib/rehype-external-links.mjs';
import sitemap from './src/lib/sitemap.mjs';
import { INLINE_SCRIPT_HASH } from './src/lib/inline-script.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://lateres.fi',
  // Pages are built as "yhdistys.html" instead of "yhdistys/index.html". Cloudflare then serves
  // them at /yhdistys directly, matching the links, instead of redirecting to /yhdistys/.
  trailingSlash: 'never',
  // CSS is put straight into each page, so the page can appear without waiting for a CSS file
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [sitemap()],
  // Images in Markdown posts get a srcset (640–1200px) instead of one full-size file
  image: { layout: 'constrained' },
  // Content-Security-Policy: Astro adds it to every page as a <meta> tag, with hashes of the
  // page's own inline scripts and styles. Only works in `build` / `preview`, not `npm run dev`.
  // The other security headers are in public/_headers.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        // YouTube player, loaded only after consent (src/lib/youtube.ts)
        'frame-src https://www.youtube-nocookie.com',
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      // Astro does not hash hand-written is:inline scripts, so the one in BaseLayout is added here
      scriptDirective: { hashes: [INLINE_SCRIPT_HASH] },
      // style="" attributes (logo size, route map positions). They cannot run code.
      // Astro adds 'self' to style-src by itself, so it is not listed here.
      styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
  markdown: {
    // No colours in code blocks: the highlighter (Shiki) uses inline styles that the CSP can block
    syntaxHighlight: false,
    processor: unified({ rehypePlugins: [rehypeSections, rehypeExternalLinks] }),
  },
});
