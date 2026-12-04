'use server';

import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import type { Publication, ArticleImage } from '../data-types';
import { slugify } from '../content-utils';
import { getDb } from './db';
import type { DocumentData, DocumentSnapshot } from 'firebase-admin/firestore';

function mapPublication(doc: DocumentSnapshot<DocumentData>): Publication {
  const data = doc.data() as DocumentData;
  return {
    slug: doc.id,
    title: data.title,
    author: data.author,
    description: data.description,
    content: data.content ?? '',
    coverImage: data.coverImage,
    // Storage object path of the private PDF. Older docs stored a public
    // `pdfUrl`; it is intentionally ignored so a legacy public link never
    // flows through the new gated download route (re-save regenerates it).
    pdfPath: data.pdfPath ?? '',
    fileSize: data.fileSize,
    publishedAt: data.publishedAt?.toDate?.().toISOString?.() ?? data.publishedAt,
    status: data.status,
  };
}

export async function getPublications(): Promise<Publication[]> {
  const db = await getDb();
  const snapshot = await db
    .collection('publications')
    .where('status', '==', 'published')
    .orderBy('publishedAt', 'desc')
    .get();
  return snapshot.docs.map(mapPublication);
}

export async function getAdminPublications(): Promise<Publication[]> {
  const db = await getDb();
  const snapshot = await db
    .collection('publications')
    .orderBy('publishedAt', 'desc')
    .get();
  return snapshot.docs.map(mapPublication);
}

export async function getPublicationBySlug(slug: string): Promise<Publication | null> {
  const db = await getDb();
  const doc = await db.collection('publications').doc(slug).get();
  if (!doc.exists) return null;
  return mapPublication(doc);
}

type PublicationInput = {
  slug?: string;
  title: string;
  author: string;
  description: string;
  content: string;
  coverImage: ArticleImage;
  pdfPath?: string;
  fileSize?: number;
  status: 'published' | 'draft';
};

export async function savePublication(data: PublicationInput): Promise<Publication> {
  const db = await getDb();
  const collection = db.collection('publications');

  // Edit mode: update the existing document in place, keeping its slug, its
  // original publish date, and its current PDF unless a new one is provided.
  if (data.slug) {
    const ref = collection.doc(data.slug);
    const snap = await ref.get();
    const base = snap.exists ? (snap.data() as DocumentData) : {};
    await ref.set({
      title: data.title,
      author: data.author,
      description: data.description,
      content: data.content,
      coverImage: data.coverImage,
      pdfPath: data.pdfPath ?? base.pdfPath ?? '',
      fileSize: data.fileSize ?? base.fileSize ?? null,
      publishedAt: base.publishedAt ?? AdminTimestamp.now(),
      status: data.status,
    });
    return mapPublication(await ref.get());
  }

  // Derive a unique slug from the title (append a counter on collision).
  let slug = slugify(data.title);
  const originalSlug = slug;
  let counter = 1;
  while ((await collection.doc(slug).get()).exists) {
    slug = `${originalSlug}-${counter}`;
    counter++;
  }

  await collection.doc(slug).set({
    title: data.title,
    author: data.author,
    description: data.description,
    content: data.content,
    coverImage: data.coverImage,
    pdfPath: data.pdfPath ?? '',
    fileSize: data.fileSize ?? null,
    publishedAt: AdminTimestamp.now(),
    status: data.status,
  });

  const created = await collection.doc(slug).get();
  return mapPublication(created);
}

export async function updatePublicationPdf(slug: string, pdfPath: string, fileSize: number): Promise<void> {
  const db = await getDb();
  await db.collection('publications').doc(slug).update({ pdfPath, fileSize });
}
