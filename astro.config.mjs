// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import rehypeSections from './src/lib/rehype-sections.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://lateres.fi',
  markdown: {
    processor: unified({ rehypePlugins: [rehypeSections] }),
  },
});
