import { Capacitor } from '@capacitor/core';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const {
  VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_APP_ID,
} = import.meta.env;

if (
  !VITE_FIREBASE_API_KEY
  || !VITE_FIREBASE_AUTH_DOMAIN
  || !VITE_FIREBASE_PROJECT_ID
  || !VITE_FIREBASE_APP_ID
) {
  throw new Error('La configuration Firebase est incomplète dans .env.local.');
}

const firebaseApp = initializeApp({
  apiKey: VITE_FIREBASE_API_KEY,
  authDomain: VITE_FIREBASE_AUTH_DOMAIN,
  projectId: VITE_FIREBASE_PROJECT_ID,
  appId: VITE_FIREBASE_APP_ID,
});

export const firebaseAuth = Capacitor.isNativePlatform()
  ? initializeAuth(firebaseApp, { persistence: indexedDBLocalPersistence })
  : getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp);
