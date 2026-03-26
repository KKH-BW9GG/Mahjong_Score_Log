import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getDatabase } from 'firebase/database'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const configured = !!import.meta.env.VITE_FIREBASE_API_KEY

export const app = configured ? initializeApp(firebaseConfig) : null
export const auth = configured ? getAuth(app!) : null
export const db = configured ? getDatabase(app!) : null

export const PATHS = {
  records: (uid: string) => `users/${uid}/records`,
  record:  (uid: string, id: string) => `users/${uid}/records/${id}`,
  players: (uid: string) => `users/${uid}/players`,
  player:  (uid: string, id: string) => `users/${uid}/players/${id}`,
} as const
