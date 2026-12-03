'use server';

import type { Publication } from '../data-types';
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

export async function getPublicationBySlug(slug: string): Promise<Publication | null> {
  const db = await getDb();
  const doc = await db.collection('publications').doc(slug).get();
  if (!doc.exists) return null;
  return mapPublication(doc);
}
