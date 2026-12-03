/**
 * Shared, framework-agnostic content helpers (safe to import from both server
 * and client components — no side effects, no server-only imports).
 */

/** True when the content is a self-contained HTML document (has script/style/html tags). */
export function looksLikeHtmlContent(content: string): boolean {
  if (!content) return false;
  return /<script[\s>]/i.test(content) || /<style[\s>]/i.test(content) || /<html[\s>]/i.test(content);
}

/**
 * Converts a title to a URL slug.
 * Accented letters are transliterated ("derriere" not "derrire"),
 * apostrophes are removed (keeps the existing URL style), and any other
 * run of non-alphanumeric characters becomes a single hyphen.
 */
export function slugify(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0153/gi, 'oe')
    .replace(/\u00e6/gi, 'ae')
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
