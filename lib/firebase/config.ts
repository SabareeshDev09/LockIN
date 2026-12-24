import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import type { FirebaseStatus } from "@/types";

const firebaseEnv = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const REQUIRED_ENV_LABELS: Record<keyof typeof firebaseEnv, string> = {
  apiKey: "NEXT_PUBLIC_FIREBASE_API_KEY",
  authDomain: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  projectId: "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  storageBucket: "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  appId: "NEXT_PUBLIC_FIREBASE_APP_ID",
};

export function getFirebaseStatus(): FirebaseStatus {
  const missingKeys: string[] = [];

  (Object.keys(firebaseEnv) as Array<keyof typeof firebaseEnv>).forEach((key) => {
    const value = firebaseEnv[key];
    if (!value || value.trim().length === 0) {
      missingKeys.push(REQUIRED_ENV_LABELS[key]);
    }
  });

  const ownerUid = process.env.NEXT_PUBLIC_OWNER_UID;
  return {
    configured: missingKeys.length === 0,
    ownerUidConfigured: Boolean(ownerUid && ownerUid.trim().length > 0),
    missingKeys,
  };
}

export function getOwnerUid(): string | null {
  const uid = process.env.NEXT_PUBLIC_OWNER_UID?.trim();
  return uid && uid.length > 0 ? uid : null;
}

export function isFirebaseConfigured(): boolean {
  return getFirebaseStatus().configured;
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) {
    return null;
  }

  if (getApps().length > 0) {
    return getApp();
  }

  return initializeApp({
    apiKey: firebaseEnv.apiKey,
    authDomain: firebaseEnv.authDomain,
    projectId: firebaseEnv.projectId,
    storageBucket: firebaseEnv.storageBucket,
    messagingSenderId: firebaseEnv.messagingSenderId,
    appId: firebaseEnv.appId,
  });
}
