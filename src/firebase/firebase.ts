import {initializeApp} from 'firebase/app'
import {initializeAppCheck, ReCaptchaEnterpriseProvider} from 'firebase/app-check'
import {getAuth} from 'firebase/auth';
import {Firestore, initializeFirestore} from 'firebase/firestore';
import {getFunctions} from 'firebase/functions';
import {getAnalytics} from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
}

const RECAPTCHA_ENTERPRISE_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY ||
  '6LfEEkAuAAAAAKiet8YadYXFQoJtBqSYeFDX_qWs'

if (import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG_TOKEN) {
  (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
    import.meta.env.VITE_APPCHECK_DEBUG_TOKEN === 'true'
      ? true
      : import.meta.env.VITE_APPCHECK_DEBUG_TOKEN
}

const firebaseApp = initializeApp(firebaseConfig)
export const appCheck =
  typeof window !== 'undefined' && RECAPTCHA_ENTERPRISE_SITE_KEY
    ? initializeAppCheck(firebaseApp, {
        provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_ENTERPRISE_SITE_KEY),
        isTokenAutoRefreshEnabled: true
      })
    : undefined
export const analytics = getAnalytics(firebaseApp)
export const auth = getAuth(firebaseApp)
export const firestore: Firestore = initializeFirestore(firebaseApp, { experimentalForceLongPolling: true })
export const functions = getFunctions(firebaseApp)
