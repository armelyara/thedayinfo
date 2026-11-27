'use server';

import type { Article, Comment, ViewHistory } from '../data-types';
import { getDb } from './db';
import type { DocumentData, DocumentSnapshot } from 'firebase-admin/firestore';

/** Comment without PII, safe to expose to unauthenticated clients. */
export type PublicComment = Omit<Comment, 'email'>;
export type PublicArticle = Omit<Article, 'comments'> & { comments: PublicComment[] };

/** Removes the `email` field (PII) from every comment. */
export async function stripCommentPII(comments: Comment[] = []): Promise<PublicComment[]> {
  return comments.map(({ email, ...rest }) => rest);
}

/**
 * Projects an Article for public (unauthenticated) consumption: strips commenter
 * emails so they are never sent to the browser via API responses or SSR props.
 * Internal/admin code keeps using the full Article (with emails) where needed.
 */
export async function toPublicArticle(article: Article): Promise<PublicArticle> {
  const { comments, ...rest } = article;
  return { ...rest, comments: await stripCommentPII(comments) };
}

// Shared mapper: converts a Firestore admin document snapshot to an Article object
// Accepts both QueryDocumentSnapshot (from queries) and DocumentSnapshot (from .get())
function mapArticle(doc: DocumentSnapshot<DocumentData>): Article {
  const data = doc.data()!;
  return {
    slug: doc.id,
    title: data.title,
    author: data.author,
    category: data.category,
    publishedAt: data.publishedAt?.toDate().toISOString() || new Date().toISOString(),
    status: data.status,
    image: data.image,
    content: data.content,
    seoTitle: data.seoTitle || undefined,
    metaDescription: data.metaDescription || undefined,
    views: data.views || 0,
    comments: data.comments || [],
    viewHistory: data.viewHistory
      ? data.viewHistory.map((vh: ViewHistory & { date: { toDate?: () => Date } }) => ({
          ...vh,
          date: vh.date && typeof (vh.date as any).toDate === 'function'
            ? (vh.date as any).toDate().toISOString()
            : vh.date,
        }))
      : [],
    // Translation fields (optional — populated after auto-translation on publish)
    title_en: data.title_en,
    content_en: data.content_en,
  };
}

/**
 * Delete an article by slug
 */
export async function deleteArticle(slug: string): Promise<boolean> {
  const db = await getDb();
  const docRef = db.collection('articles').doc(slug);
  try {
    await docRef.delete();
    return true;
  } catch (e) {
    console.error("Error deleting article:", e);
    return false;
  }
}

/**
 * Get all articles for admin (no filtering)
 */
export async function getAdminArticles(): Promise<Article[]> {
  const db = await getDb();
  const articlesCollection = db.collection('articles');
  const q = articlesCollection.orderBy('publishedAt', 'desc');
  const snapshot = await q.get();

  return snapshot.docs.map(mapArticle);
}

/**
 * Update comments for an article
 */
export async function updateArticleComments(slug: string, comments: Comment[]): Promise<boolean> {
  const db = await getDb();
  const docRef = db.collection('articles').doc(slug);

  try {
    await docRef.update({ comments });
    return true;
  } catch (error) {
    console.error("Error updating article comments:", error);
    return false;
  }
}

/**
 * Get article by slug
 */
export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const db = await getDb();
  const docRef = db.collection('articles').doc(slug);
  const doc = await docRef.get();

  if (!doc.exists) {
    return null;
  }

  return mapArticle(doc);
}

/**
 * Get all published articles
 */
export async function getPublishedArticles(): Promise<Article[] | { error: string, message: string }> {
  const db = await getDb();
  try {
    const articlesCollection = db.collection('articles');
    const q = articlesCollection
      .where('status', '==', 'published')
      .orderBy('publishedAt', 'desc');

    const snapshot = await q.get();

    return snapshot.docs.map(mapArticle);
  } catch (e: any) {
    if (e.code === 'FAILED_PRECONDITION' && e.message.includes('index')) {
      return {
        error: 'missing_index',
        message: e.message
      };
    }
    console.error("Error fetching published articles:", e);
    return {
      error: 'unknown',
      message: 'An unexpected error occurred while fetching articles.'
    };
  }
}

/**
 * Get published articles in a specific category
 */
export async function getArticlesByCategory(
  categorySlug: string,
  categories: { name: string; slug: string }[]
): Promise<Article[]> {
  try {
    const category = categories.find((c) => c.slug === categorySlug);
    if (!category) return [];

    const db = await getDb();
    const articlesCollection = db.collection('articles');
    const q = articlesCollection
      .where('category', '==', category.name)
      .where('status', '==', 'published')
      .orderBy('publishedAt', 'desc');

    const snapshot = await q.get();
    return snapshot.docs.map(mapArticle);
  } catch (error) {
    console.error('Error getting articles by category:', error);
    return [];
  }
}

/**
 * Search published articles in-memory (substring match across title/content/category/author)
 */
export async function searchArticles(queryText: string): Promise<Article[]> {
  try {
    const result = await getPublishedArticles();
    if ('error' in result) return [];

    const lower = queryText.toLowerCase();
    return result.filter(
      (a) =>
        a.title.toLowerCase().includes(lower) ||
        a.content.toLowerCase().includes(lower) ||
        a.category.toLowerCase().includes(lower) ||
        a.author.toLowerCase().includes(lower)
    );
  } catch (error) {
    console.error('Error searching articles:', error);
    return [];
  }
}
