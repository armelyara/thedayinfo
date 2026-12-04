'use server';

import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import { createHash, randomInt } from 'crypto';
import { getDb } from './db';

const CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

function otpSalt(): string {
  return process.env.DOWNLOAD_SESSION_SECRET || 'thedayinfo-otp';
}

// Deterministic, non-reversible document id so the raw email is never a key.
function docId(email: string, slug: string): string {
  return createHash('sha256').update(`${otpSalt()}:${slug}:${email.toLowerCase()}`).digest('hex');
}

function hashCode(email: string, slug: string, code: string): string {
  return createHash('sha256').update(`${otpSalt()}:${slug}:${email.toLowerCase()}:${code}`).digest('hex');
}

/**
 * Creates (or replaces) a one-time 6-digit code for an email + publication pair
 * and returns the plaintext code so the caller can email it. Only the hash is
 * stored.
 */
export async function createDownloadCode(email: string, slug: string): Promise<string> {
  const db = await getDb();
  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  await db.collection('downloadCodes').doc(docId(email, slug)).set({
    slug,
    codeHash: hashCode(email, slug, code),
    attempts: 0,
    expiresAt: AdminTimestamp.fromMillis(Date.now() + CODE_TTL_MS),
    createdAt: AdminTimestamp.now(),
  });
  return code;
}

/**
 * Verifies a submitted code. Consumes it (deletes) on success. Enforces an
 * expiry and a maximum number of attempts. Returns true only on a valid match.
 */
export async function verifyDownloadCode(email: string, slug: string, code: string): Promise<boolean> {
  const db = await getDb();
  const ref = db.collection('downloadCodes').doc(docId(email, slug));
  const snap = await ref.get();
  if (!snap.exists) return false;

  const data = snap.data()!;
  if (data.expiresAt?.toMillis?.() < Date.now()) {
    await ref.delete();
    return false;
  }
  if ((data.attempts ?? 0) >= MAX_ATTEMPTS) {
    await ref.delete();
    return false;
  }
  if (data.codeHash !== hashCode(email, slug, code)) {
    await ref.update({ attempts: (data.attempts ?? 0) + 1 });
    return false;
  }
  await ref.delete();
  return true;
}
