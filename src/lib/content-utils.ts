/**
 * Shared, framework-agnostic content helpers (safe to import from both server
 * and client components — no side effects, no server-only imports).
 */

/** True when the content is a self-contained HTML document (has script/style/html tags). */
export function looksLikeHtmlContent(content: string): boolean {
  if (!content) return false;
  return /<script[\s>]/i.test(content) || /<style[\s>]/i.test(content) || /<html[\s>]/i.test(content);
}

/** Converts a title to a URL slug: lowercase, spaces to hyphens, strip non-word chars. */
export function slugify(title: string): string {
  return title.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
}
