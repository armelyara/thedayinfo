import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";
import { getAuth, Auth } from "firebase/auth";
import { getStorage, FirebaseStorage } from "firebase/storage";

// Get Firebase config from either local env vars or Firebase App Hosting
let firebaseConfig: any;

// Server-side: use FIREBASE_WEBAPP_CONFIG if available
if (typeof window === 'undefined' && process.env.FIREBASE_WEBAPP_CONFIG) {
  try {
    firebaseConfig = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG);
    console.log('Using Firebase App Hosting webapp config (server)');
  } catch (error) {
    console.error('Failed to parse FIREBASE_WEBAPP_CONFIG:', error);
    firebaseConfig = {};
  }
} else {
  // Client-side or local development: use NEXT_PUBLIC_* variables
  firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  // If client-side and missing config, try to fetch from API
  if (typeof window !== 'undefined' && !firebaseConfig.apiKey) {
    console.warn('Client-side Firebase config missing, will fetch from API');
  }
}

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;
let storage: FirebaseStorage | undefined;

const isValidConfig = firebaseConfig?.apiKey && firebaseConfig?.projectId;

// Next.js need Firebase on the server for the SSR
if (isValidConfig) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app, 'named');
    auth = getAuth(app);
    storage = getStorage(app);
  } catch (e) {
    console.error('Erreur initialisation Firebase:', e);
  }
} else {
  if (process.env.NODE_ENV !== 'production' && !process.env.IS_BUILD) {
    console.warn('⚠️ Config Firebase manquante ou incomplète');
    console.warn('Config reçue:', {
      hasApiKey: !!firebaseConfig?.apiKey,
      hasProjectId: !!firebaseConfig?.projectId
    });
  }
}

export async function initializeFirebaseClient() {
  return app;
}

export { app, db, auth, storage };