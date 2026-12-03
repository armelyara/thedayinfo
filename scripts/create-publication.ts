// Create (or overwrite) a publication in the "Réflexions" section.
// Uploads the cover image and the PDF to Firebase Storage, then writes the
// Firestore document. Run once per publication, with your Firebase credentials
// available in the environment (same setup as the other scripts).
//
// Usage:
//   npx tsx scripts/create-publication.ts \
//     --title "L'intention derrière l'algorithme" \
//     --author "Armel Yara" \
//     --cover ./cover.png \
//     --pdf ./intention.pdf \
//     --desc-file ./resume.txt \
//     [--slug lintention-derriere-lalgorithme] [--draft]

import { readFileSync } from 'fs';
import { basename, extname } from 'path';
import { randomUUID } from 'crypto';
import { getStorage } from 'firebase-admin/storage';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import { getDb } from '../src/lib/data/db';
import { slugify } from '../src/lib/content-utils';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

function bucketName(): string {
  for (const raw of [process.env.FIREBASE_WEBAPP_CONFIG, process.env.FIREBASE_CONFIG]) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed.storageBucket) return parsed.storageBucket;
    } catch {
      // try next source
    }
  }
  const fallback = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!fallback) throw new Error('Storage bucket introuvable (configurez FIREBASE_WEBAPP_CONFIG ou NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET).');
  return fallback;
}

async function upload(bucket: string, path: string, buffer: Buffer, contentType: string): Promise<string> {
  const token = randomUUID();
  await getStorage().bucket(bucket).file(path).save(buffer, {
    metadata: { contentType, metadata: { firebaseStorageDownloadTokens: token } },
  });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

async function main() {
  const title = arg('title');
  const author = arg('author') || 'Armel Yara';
  const coverPath = arg('cover');
  const pdfPath = arg('pdf');
  const descFile = arg('desc-file');
  const desc = descFile ? readFileSync(descFile, 'utf-8') : arg('desc');
  const slug = arg('slug') || (title ? slugify(title) : undefined);
  const status = process.argv.includes('--draft') ? 'draft' : 'published';

  if (!title || !coverPath || !pdfPath || !desc || !slug) {
    throw new Error('Arguments requis : --title, --cover, --pdf, --desc/--desc-file (slug déduit du titre sinon --slug).');
  }

  const bucket = bucketName();
  const coverExt = extname(coverPath).slice(1).toLowerCase() || 'png';
  const coverMime = coverExt === 'jpg' ? 'jpeg' : coverExt;
  const coverBuf = readFileSync(coverPath);
  const pdfBuf = readFileSync(pdfPath);

  console.log('Uploading cover...');
  const coverUrl = await upload(bucket, `publications/${slug}/cover.${coverExt}`, coverBuf, `image/${coverMime}`);
  console.log('Uploading PDF...');
  const pdfUrl = await upload(bucket, `publications/${slug}/${slug}.pdf`, pdfBuf, 'application/pdf');

  const db = await getDb();
  await db.collection('publications').doc(slug).set({
    title,
    author,
    description: desc.trim(),
    coverImage: { src: coverUrl, alt: title },
    pdfUrl,
    fileSize: pdfBuf.length,
    publishedAt: AdminTimestamp.now(),
    status,
  });

  console.log(`Done: /reflexions/${slug} (${status})`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('create-publication failed:', err);
    process.exit(1);
  });
