'use server';

import { getStorage } from 'firebase-admin/storage';
import { initializeFirebaseAdmin } from '../auth';
import { REFLEXION_LICENSE, copyrightYear } from '../license';
import type { Publication } from '../data-types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Builds a self-contained, print-optimized HTML document for a Réflexion.
 * The body content already contains absolute Firebase Storage image URLs
 * (the editor uploads images to Storage), which the renderer is allowed to fetch.
 */
export async function buildPrintHtml(
  pub: Pick<Publication, 'title' | 'author' | 'content' | 'coverImage' | 'publishedAt'>
): Promise<string> {
  // The uploaded cover (which already carries the title and author) becomes the
  // first page. If no cover is set, fall back to a simple text title page.
  const coverPage = pub.coverImage?.src
    ? `<section class="cover"><img src="${pub.coverImage.src}" alt=""></section>`
    : `<section class="cover cover--text"><h1>${escapeHtml(pub.title)}</h1><p class="doc-author">Par ${escapeHtml(pub.author)}</p></section>`;

  // License colophon on its own final page.
  const year = copyrightYear(pub.publishedAt);
  const colophon = `<section class="colophon">
    <p class="colophon-title">${escapeHtml(pub.title)}</p>
    <p>© ${year} ${escapeHtml(pub.author)}</p>
    <p>Ce document est publié sous licence ${REFLEXION_LICENSE.nameFr} (${REFLEXION_LICENSE.code}).</p>
    <p>${REFLEXION_LICENSE.summaryFr}</p>
    <p class="colophon-url">${REFLEXION_LICENSE.url.replace('https://', '')}</p>
  </section>`;

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${escapeHtml(pub.title)}</title>
<style>
  @page { size: A4; margin: 2cm 2.2cm; @bottom-center { content: counter(page); font-family: "Liberation Sans", Arial, sans-serif; font-size: 9pt; color: #999; } }
  /* The cover fills the whole first page, edge to edge, with no page number. */
  @page :first { margin: 0; @bottom-center { content: none; } }
  body { margin: 0; }
  main { counter-reset: page 1; }
  html { font-family: "Liberation Serif", "Times New Roman", Times, serif; font-size: 11.5pt; line-height: 1.5; color: #1a1a1a; }
  h1, h2, h3 { font-family: "Liberation Sans", Arial, sans-serif; line-height: 1.25; }
  h1 { font-size: 22pt; margin: 0 0 4pt; }
  h2 { font-size: 15pt; margin: 18pt 0 6pt; }
  h3 { font-size: 12.5pt; margin: 14pt 0 4pt; }
  p { margin: 0 0 9pt; text-align: justify; hyphens: auto; }
  main img { max-width: 100%; height: auto; display: block; margin: 10pt auto; }
  figure { margin: 10pt 0; }
  figcaption { font-size: 9.5pt; color: #666; text-align: center; }
  table { border-collapse: collapse; width: 100%; margin: 10pt 0; font-size: 10pt; }
  td, th { border: 1px solid #ccc; padding: 5pt; vertical-align: top; }
  blockquote { margin: 14pt 0; padding: 12pt 16pt; background: #faf3ea; border-left: 3px solid #E78D38; color: #333; font-style: italic; }
  /* Soften author highlights (Tiptap <mark>) into a gentle warm callout instead of solid vivid orange. */
  main mark { background-color: #fdebd6 !important; color: #5a3a1a; padding: 1pt 4pt; border-radius: 3px; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
  .cover { page-break-after: always; }
  .cover img { display: block; width: 21cm; height: 29.7cm; object-fit: cover; margin: 0; }
  .cover--text { text-align: center; padding-top: 10cm; }
  .doc-author { font-family: "Liberation Sans", Arial, sans-serif; font-size: 10.5pt; color: #666; margin: 4pt 0 0; }
  .colophon { page-break-before: always; text-align: center; color: #555; font-size: 10pt; padding-top: 8cm; }
  .colophon-title { font-family: "Liberation Sans", Arial, sans-serif; font-weight: bold; color: #1a1a1a; font-size: 12pt; margin-bottom: 18pt; }
  .colophon p { text-align: center; margin: 0 0 8pt; }
  .colophon-url { color: #E78D38; }
</style>
</head>
<body>
  ${coverPage}
  <main>${pub.content}</main>
  ${colophon}
</body>
</html>`;
}

function bucketName(): string | undefined {
  for (const raw of [process.env.FIREBASE_WEBAPP_CONFIG, process.env.FIREBASE_CONFIG]) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed.storageBucket) return parsed.storageBucket;
    } catch {
      // try next source
    }
  }
  return process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
}

// Cloud Run requires an OIDC identity token when the service is deployed with
// --no-allow-unauthenticated. On GCP the token is available from the metadata
// server; locally it is not, so this is best-effort (the shared secret is the
// primary gate either way).
async function getIdentityToken(audience: string): Promise<string | null> {
  try {
    const res = await fetch(
      `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(audience)}`,
      { headers: { 'Metadata-Flavor': 'Google' } }
    );
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

/**
 * Sends the print HTML to the Cloud Run PDF service, then stores the returned
 * PDF privately in Firebase Storage. Returns the storage object path and byte
 * size. Throws on any failure so the caller can decide how to handle it.
 */
export async function generateAndStorePdf(slug: string, html: string): Promise<{ path: string; size: number }> {
  const serviceUrl = process.env.PDF_SERVICE_URL;
  const token = process.env.PDF_SERVICE_TOKEN;
  if (!serviceUrl || !token) {
    throw new Error('PDF_SERVICE_URL / PDF_SERVICE_TOKEN non configurés');
  }

  const endpoint = `${serviceUrl.replace(/\/$/, '')}/render`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-PDF-Token': token,
  };
  const idToken = await getIdentityToken(serviceUrl);
  if (idToken) headers['Authorization'] = `Bearer ${idToken}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ html, base_url: process.env.NEXT_PUBLIC_SITE_URL || 'https://thedayinfo.com' }),
  });
  if (!res.ok) {
    throw new Error(`Service PDF: HTTP ${res.status}`);
  }

  const buffer = Buffer.from(await res.arrayBuffer());

  const bucket = bucketName();
  if (!bucket) throw new Error('Storage bucket introuvable');
  await initializeFirebaseAdmin();

  // Store the PDF WITHOUT a public download token: the file stays private and
  // is only ever served through the gated /api/reflexions/[slug]/file route
  // (the Admin SDK bypasses Storage rules). No shareable URL is ever exposed.
  const path = `publications/${slug}/${slug}.pdf`;
  await getStorage().bucket(bucket).file(path).save(buffer, {
    metadata: { contentType: 'application/pdf' },
  });

  return { path, size: buffer.length };
}

/**
 * Reads the stored private PDF bytes for a publication. Used by the gated
 * download route to stream the file to an authorized visitor.
 */
export async function readStoredPdf(path: string): Promise<Buffer> {
  const bucket = bucketName();
  if (!bucket) throw new Error('Storage bucket introuvable');
  await initializeFirebaseAdmin();
  const [buffer] = await getStorage().bucket(bucket).file(path).download();
  return buffer;
}
