import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import Contact from './Contact'
import { SUBSCRIBERS_ARRAY_KEY } from './fields'
import { subscriberDocId } from './subscriberDocId'

const BATCH_LIMIT = 500

export interface MigrateSubscribersResult {
  total: number
  written: number
  skipped: number
}

/**
 * Copies contacts from the legacy `subscribers/items` array document into
 * individual documents in the `subscribers` collection. Safe to re-run.
 */
const MigrateSubscribers = (admin: App) => {
  const firestore = getAdminFirestore(admin)

  return async (): Promise<MigrateSubscribersResult> => {
    const legacyDoc = await firestore.doc('subscribers/items').get()
    const data = legacyDoc.data()
    const values = data && data[SUBSCRIBERS_ARRAY_KEY]
    if (!Array.isArray(values)) {
      return { total: 0, written: 0, skipped: 0 }
    }

    const validContacts: Contact[] = []
    let skipped = 0

    for (const raw of values) {
      if (!raw || typeof raw.email !== 'string' || raw.email.trim().length === 0) {
        skipped++
        continue
      }
      validContacts.push({
        ...raw,
        emailLower: raw.email.trim().toLowerCase()
      })
    }

    const subscribersCol = firestore.collection('subscribers')
    for (let i = 0; i < validContacts.length; i += BATCH_LIMIT) {
      const chunk = validContacts.slice(i, i + BATCH_LIMIT)
      const batch = firestore.batch()
      for (const contact of chunk) {
        const docRef = subscribersCol.doc(subscriberDocId(contact))
        batch.set(docRef, contact, { merge: true })
      }
      await batch.commit()
    }

    return {
      total: values.length,
      written: validContacts.length,
      skipped
    }
  }
}

export default MigrateSubscribers
