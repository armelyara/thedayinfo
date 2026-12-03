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
    coverImage: data.coverImage,
    pdfUrl: data.pdfUrl,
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
  title: string;
  author: string;
  description: string;
  coverImage: ArticleImage;
  pdfUrl: string;
  fileSize?: number;
  status: 'published' | 'draft';
};

export async function savePublication(data: PublicationInput): Promise<Publication> {
  const db = await getDb();
  const collection = db.collection('publications');

  // Derive a unique slug from the title (append a counter on collision).
  let slug = slugify(data.title);
  const originalSlug = slug;
  let counter = 1;
  while ((await collection.doc(slug).get()).exists) {
    slug = `${originalSlug}-${counter}`;
    counter++;
  }

  const payload = {
    title: data.title,
    author: data.author,
    description: data.description,
    coverImage: data.coverImage,
    pdfUrl: data.pdfUrl,
    fileSize: data.fileSize ?? null,
    publishedAt: AdminTimestamp.now(),
    status: data.status,
  };

  await collection.doc(slug).set(payload);
  const created = await collection.doc(slug).get();
  return mapPublication(created);
}
