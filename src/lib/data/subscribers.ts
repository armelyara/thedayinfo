'use server';

import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import type { Subscriber } from '../data-types';
import { POLICY_VERSION } from '../validation-schemas';
import { getDb } from './db';

/**
 * Get subscriber by email address
 */
export async function getSubscriberByEmail(email: string): Promise<Subscriber | null> {
  const db = await getDb();
  const q = db.collection('subscribers').where('email', '==', email.toLowerCase());
  const snapshot = await q.get();

  if (snapshot.empty) {
    return null;
  }

  const data = snapshot.docs[0].data();
  return {
    email: data.email,
    name: data.name || '',
    subscribedAt: data.subscribedAt?.toDate().toISOString() || new Date().toISOString(),
    status: data.status || 'active',
    unsubscribeToken: data.unsubscribeToken,
    newsletterOptIn: data.newsletterOptIn,
    preferences: data.preferences,
  };
}

/**
 * Add or update a subscriber. On first call for an email the record is created
 * with the given opt-in choice. On re-verification (same email coming back
 * through the OTP flow) the existing record is updated in-place so the reader
 * can change their newsletter preference without unsubscribing. The "already
 * subscribed" error is no longer thrown — the flow is idempotent.
 */
export async function addSubscriber(
  email: string,
  name?: string,
  preferences?: any,
  newsletterOptIn: boolean = false,
): Promise<Subscriber> {
  const db = await getDb();
  const subscribersCollection = db.collection('subscribers');

  const querySnapshot = await subscribersCollection
    .where('email', '==', email.toLowerCase())
    .limit(1)
    .get();

  const now = AdminTimestamp.now();

  if (!querySnapshot.empty) {
    // Existing subscriber: refresh only the fields that can legitimately
    // change on re-verification. Never downgrade status here (unsubscription
    // has its own dedicated path). Opt-in follows a raise-only rule: an
    // incoming `true` always sets it; an incoming `false` is treated as the
    // default-unticked state of the modal and leaves whatever was already
    // stored (so re-verifying a legacy subscriber with the box unticked
    // keeps their implicit opt-in, and re-verifying an explicit opter-in
    // doesn't accidentally flip them off). Unsubscription is the dedicated
    // opt-out path, available from every newsletter email.
    const existingDoc = querySnapshot.docs[0];
    const existingData = existingDoc.data();
    const nextOptIn = newsletterOptIn === true ? true : existingData.newsletterOptIn;
    await existingDoc.ref.update({
      // Only write the field when we have a value to store, so legacy records
      // (undefined) that re-verify without ticking the box keep their
      // undefined shape — the newsletter filter treats that as opted in.
      ...(nextOptIn === undefined ? {} : { newsletterOptIn: nextOptIn }),
      consentAt: now,
      policyVersion: POLICY_VERSION,
      ...(name ? { name } : {}),
      ...(preferences ? { preferences } : {}),
    });
    const refreshed = (await existingDoc.ref.get()).data()!;
    return {
      email: refreshed.email,
      name: refreshed.name || '',
      subscribedAt: refreshed.subscribedAt?.toDate().toISOString() || new Date().toISOString(),
      status: refreshed.status || 'active',
      unsubscribeToken: refreshed.unsubscribeToken,
      consentAt: refreshed.consentAt?.toDate().toISOString(),
      policyVersion: refreshed.policyVersion,
      newsletterOptIn: refreshed.newsletterOptIn,
      preferences: refreshed.preferences,
    };
  }

  const docRef = subscribersCollection.doc(); // Let Firestore generate ID

  // Generate unique token for unsubscribe
  const crypto = require('crypto');
  const unsubscribeToken = crypto.randomBytes(32).toString('hex');

  const subscriberData = {
    email: email.toLowerCase(),
    name: name || '',
    subscribedAt: now,
    status: 'active' as const,
    unsubscribeToken: unsubscribeToken,
    // RGPD: proof of consent (a subscriber only reaches here after the API
    // validated the consent + age checkboxes).
    consentAt: now,
    policyVersion: POLICY_VERSION,
    newsletterOptIn,
    preferences: preferences || {},
  };

  await docRef.set(subscriberData);

  return {
    ...subscriberData,
    subscribedAt: subscriberData.subscribedAt.toDate().toISOString(),
    consentAt: subscriberData.consentAt.toDate().toISOString(),
  };
}

/**
 * Get all subscribers (for admin)
 */
export async function getSubscribers(): Promise<Subscriber[]> {
  try {
    const db = await getDb();
    const subscribersCollection = db.collection('subscribers');
    const snapshot = await subscribersCollection.orderBy('subscribedAt', 'desc').get();
    console.log(`[subscribers] Found ${snapshot.size} total subscribers.`);

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        email: data.email,
        name: data.name || '',
        subscribedAt: data.subscribedAt?.toDate().toISOString() || new Date().toISOString(),
        status: data.status || 'active',
        newsletterOptIn: data.newsletterOptIn,
        preferences: data.preferences,
      };
    });
  } catch (e) {
    console.error('[subscribers] Failed to fetch subscribers.', e);
    throw e;
  }
}

/**
 * Get all active subscribers (for newsletters/cron)
 */
export async function getAllSubscribers(): Promise<Subscriber[]> {
  try {
    const db = await getDb();
    const subscribersCollection = db.collection('subscribers');
    const q = subscribersCollection.where('status', '==', 'active');

    const snapshot = await q.get();

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        email: data.email,
        name: data.name || '',
        subscribedAt: data.subscribedAt?.toDate().toISOString() || new Date().toISOString(),
        status: data.status,
        unsubscribeToken: data.unsubscribeToken || doc.id,
        newsletterOptIn: data.newsletterOptIn,
        preferences: data.preferences,
      } as Subscriber;
    });
  } catch (error) {
    console.error('Error fetching active subscribers (getAllSubscribers):', error);
    return [];
  }
}

/**
 * Delete a subscriber by email
 */
export async function deleteSubscriber(email: string): Promise<boolean> {
  const db = await getDb();
  const q = db.collection('subscribers').where('email', '==', email.toLowerCase());
  const snapshot = await q.get();

  if (snapshot.empty) {
    console.warn(`Subscriber with email ${email} not found for deletion.`);
    return false;
  }

  try {
    const docRef = snapshot.docs[0].ref;
    await docRef.delete();
    return true;
  } catch (error) {
    console.error('Error deleting subscriber:', error);
    return false;
  }
}

/**
 * Update subscriber status
 */
export async function updateSubscriberStatus(
  email: string,
  status: 'active' | 'inactive' | 'unsubscribed'
): Promise<boolean> {
  const db = await getDb();
  const q = db.collection('subscribers').where('email', '==', email.toLowerCase());
  const snapshot = await q.get();

  if (snapshot.empty) {
    console.warn(`Subscriber with email ${email} not found for status update.`);
    return false;
  }

  try {
    const docRef = snapshot.docs[0].ref;
    await docRef.update({ status });
    return true;
  } catch (error) {
    console.error('Error updating subscriber status:', error);
    return false;
  }
}
