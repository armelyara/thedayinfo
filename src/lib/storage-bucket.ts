// Shared Firebase Storage helpers used by server modules that persist
// user-supplied media. Intentionally NOT a 'use server' module: these are
// plain utilities, not public Server Actions. All consumers are themselves
// 'use server' files, and firebase-admin imports are server-only anyway.

import { getStorage } from 'firebase-admin/storage';
import { randomUUID } from 'crypto';

// Matches inline base64 images embedded in HTML strings (editor paste path).
// Capture groups: 1 = quote, 2 = full data URL, 3 = mime subtype, 4 = base64 body.
export const INLINE_IMAGE_REGEX = /src=(["'])(data:image\/([a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+))\1/g;

// Resolves the Firebase Storage bucket name from the available environment
// configuration. Shared by server modules that read from or write to Storage.
export function getStorageBucketName(): string | undefined {
  for (const raw of [process.env.FIREBASE_WEBAPP_CONFIG, process.env.FIREBASE_CONFIG]) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed.storageBucket) return parsed.storageBucket;
    } catch {
      // Malformed config — try the next source
    }
  }
  return process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
}

/**
 * Converts a single value that MAY be a `data:image/...;base64,...` URL into
 * a Firebase Storage download URL. If the input is empty, is not a data URL,
 * or the Storage bucket cannot be resolved, the input is returned unchanged
 * so callers can wrap existing `src` fields without pre-checking.
 */
export async function uploadDataUrlToStorage(src: string, folder: string): Promise<string> {
  if (!src || !src.startsWith('data:image/')) return src;

  const bucketName = getStorageBucketName();
  if (!bucketName) {
    console.warn('[uploadDataUrlToStorage] Storage bucket introuvable — src laissé tel quel');
    return src;
  }

  const match = /^data:image\/([a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(src);
  if (!match) return src;

  const mime = match[1];
  const ext = mime === 'svg+xml' ? 'svg' : mime;
  const buffer = Buffer.from(match[2], 'base64');
  const path = `${folder}/${Date.now()}_${randomUUID()}.${ext}`;
  const token = randomUUID();

  const bucket = getStorage().bucket(bucketName);
  await bucket.file(path).save(buffer, {
    metadata: {
      contentType: `image/${mime}`,
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });

  const url = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
  console.log(`[uploadDataUrlToStorage] ${Math.round(buffer.length / 1024)} KB téléversés vers ${path}`);
  return url;
}

/**
 * Walks an HTML string, extracts every inline base64 image found via
 * INLINE_IMAGE_REGEX, uploads each distinct data URL once via
 * uploadDataUrlToStorage, and rewrites the HTML to reference the resulting
 * download URLs. Firestore rejects any field larger than ~1 MiB, so pasted
 * images that haven't been swapped out by the editor's background upload
 * must be extracted server-side before the document is written.
 */
export async function uploadInlineImagesToStorage(
  content: string,
  folder: string = 'article-images',
): Promise<string> {
  if (!content || !content.includes('data:image/')) return content;

  const matches = Array.from(content.matchAll(INLINE_IMAGE_REGEX));
  if (matches.length === 0) return content;

  const uploaded = new Map<string, string>();
  for (const match of matches) {
    const dataUrl = match[2];
    if (uploaded.has(dataUrl)) continue;
    const url = await uploadDataUrlToStorage(dataUrl, folder);
    // If upload was skipped (no bucket), url === dataUrl — don't bother replacing.
    if (url !== dataUrl) uploaded.set(dataUrl, url);
  }

  let result = content;
  for (const [dataUrl, url] of uploaded) {
    result = result.split(dataUrl).join(url);
  }
  return result;
}
