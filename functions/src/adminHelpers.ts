import type { App } from 'firebase-admin/app'
import type { Auth } from 'firebase-admin/auth'
import type { Firestore } from 'firebase-admin/firestore'

/**
 * Returns the Firestore instance for a Firebase Admin App, falling back to
 * legacy `.firestore()` on test mocks that stub the v13 App interface.
 */
export const getAdminFirestore = (app: App): Firestore => {
  const legacy = app as unknown as { firestore?: () => Firestore }
  if (typeof legacy.firestore === 'function') {
    return legacy.firestore()
  }
  const { getFirestore } = require('firebase-admin/firestore') as typeof import('firebase-admin/firestore')
  return getFirestore(app)
}

/**
 * Returns the Auth instance for a Firebase Admin App, falling back to
 * legacy `.auth()` on test mocks that stub the v13 App interface.
 */
export const getAdminAuth = (app: App): Auth => {
  const legacy = app as unknown as { auth?: () => Auth }
  if (typeof legacy.auth === 'function') {
    return legacy.auth()
  }
  const { getAuth } = require('firebase-admin/auth') as typeof import('firebase-admin/auth')
  return getAuth(app)
}
