import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Firebase configuration — values are loaded from environment variables.
// For local development copy .env.example to .env and fill in your values.
// NEVER hardcode credentials here; see .env.example for the variable names.
// Note: ALL VITE_* values are visible in the browser bundle — this is by design
// for client-side Firebase. Security is enforced by Firestore Security Rules
// and Firebase Authentication, NOT by keeping these values secret.
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Guard: fail fast if critical env vars are missing (e.g. .env not present)
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error(
        "Firebase configuration is incomplete. " +
        "Copy .env.example to .env and fill in your VITE_FIREBASE_* values."
    );
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firestore — primary database
export const db = getFirestore(app);

// Firebase Authentication — used for admin login.
// Password verification happens on Firebase servers, never in the browser.
export const auth = getAuth(app);

// Firebase Storage — for progress reports sharing
export const storage = getStorage(app);
