// The one script that must run inline in <head>, before the page is drawn: it tells CSS that
// JavaScript is available (used e.g. by reveal-on-scroll). BaseLayout.astro inserts it, and
// astro.config.mjs adds its hash to the Content-Security-Policy so browsers allow it.
// Because both read this file, the hash always matches, even after editing the script.
import { createHash } from 'node:crypto';

export const INLINE_SCRIPT = "document.documentElement.classList.add('js');";

export const INLINE_SCRIPT_HASH = 'sha256-' + createHash('sha256').update(INLINE_SCRIPT).digest('base64');
