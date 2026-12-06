import { createHash } from 'crypto'

/**
 * Computes a deterministic, Firestore-safe document ID for a subscriber.
 * Uses `uid` when present; otherwise uses a SHA-256 hash of the lowercased email.
 */
export const subscriberDocId = (contact: { uid?: string; email: string }): string => {
  if (contact.uid && contact.uid.trim().length > 0) {
    return contact.uid.trim()
  }
  const normalizedEmail = contact.email.trim().toLowerCase()
  const hash = createHash('sha256').update(normalizedEmail).digest('hex')
  return `email_${hash}`
}
