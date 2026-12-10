import { getCollection, getEntry } from 'astro:content';

export async function getSettings() {
  const settings = await getEntry('settings', 'settings');
  if (!settings) throw new Error('File content/settings.yaml is missing');
  return settings.data;
}

export const formatDate = (d: Date) =>
  d.toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' });

export const formatDateLong = (d: Date) =>
  d.toLocaleDateString('fi-FI', { day: 'numeric', month: 'long', year: 'numeric' });

/** Plain-text excerpt from markdown, used when a post has no `summary`. */
export function excerpt(md: string | undefined, max = 190) {
  // Only Markdown syntax is removed. Hyphens inside text ("24-vuotias", "KH-kausi") are kept.
  const text = (md ?? '')
    .replace(/^#+ .*$/gm, '') // headings
    .replace(/^\s*(?:[-*_]\s*){3,}$/gm, '') // horizontal rules (---)
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '') // list markers
    .replace(/^\s*>+\s?/gm, '') // blockquotes
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> their text
    .replace(/<[^>]+>/g, ' ') // HTML tags
    .replace(/\*+|`+/g, '') // **bold**, *italic*, `code`
    .replace(/(^|[^\p{L}\p{N}])_+|_+(?=[^\p{L}\p{N}]|$)/gu, '$1') // _italic_ (not snake_case)
    .replace(/\\(.)/g, '$1') // backslash escapes
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(' ', max)).replace(/[,.;:]$/, '') + '…';
}

export const readingTime = (md: string | undefined) =>
  Math.max(1, Math.round((md ?? '').split(/\s+/).length / 200));

export async function getPosts() {
  const all = await getCollection('blog', (p) => import.meta.env.DEV || !p.data.draft);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getActivities() {
  const all = await getCollection('activities');
  return all.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title, 'fi'));
}

export const isExternal = (url: string) => /^https?:\/\//.test(url);
