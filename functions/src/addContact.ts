import Contact from './Contact'
import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { https } from 'firebase-functions/v1'
import { subscriberDocId } from './subscriberDocId'

import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)

const MAX_EMAIL_LENGTH = 254
const MAX_CONTACTS_COUNT = 8000
const MAX_UNAUTH_ADDS_PER_MINUTE = 10
const EMAIL_REGEX = /^[^\s@=+\-][^\s@]*@[^\s@]+\.[^\s@]{2,}$/

const validateAndNormalizeEmail = (rawEmail: unknown): string => {
  if (typeof rawEmail !== 'string') {
    throw new https.HttpsError('invalid-argument', 'A valid email address is required.')
  }
  const trimmed = rawEmail.trim().toLowerCase()
  if (
    !trimmed ||
    trimmed.length > MAX_EMAIL_LENGTH ||
    /[\r\n\t]/.test(trimmed) ||
    !EMAIL_REGEX.test(trimmed)
  ) {
    throw new https.HttpsError('invalid-argument', 'A valid email address is required.')
  }
  return trimmed
}

const AddContact = (admin: App) => {
  const firestore = getAdminFirestore(admin)

  return async (data: any, context?: https.CallableContext) => {
    const email = validateAndNormalizeEmail(data ? data.email : undefined)

    try {
      const subscribersCol = firestore.collection('subscribers')
      const now = dayjs().utc()
      const oneMinuteAgo = now.subtract(1, 'minute')
      const isUnauthenticated = !(context && context.auth && context.auth.uid)

      const existingSnap = await subscribersCol
        .where('emailLower', '==', email)
        .limit(1)
        .get()
      if (!existingSnap.empty) {
        console.info('contact already exist')
        return
      }

      const countSnap = await subscribersCol.count().get()
      if (countSnap.data().count >= MAX_CONTACTS_COUNT) {
        throw new https.HttpsError(
          'resource-exhausted',
          'Subscriber list capacity reached.'
        )
      }

      if (isUnauthenticated) {
        const recentSnap = await subscribersCol
          .where('addedAt', '>', oneMinuteAgo.format())
          .get()
        const recentUnauthCount = recentSnap.docs.filter((d) => {
          const docData = d.data()
          return docData && docData.addedBy === 'unauthenticated'
        }).length
        if (recentUnauthCount >= MAX_UNAUTH_ADDS_PER_MINUTE) {
          throw new https.HttpsError(
            'resource-exhausted',
            'Too many subscription requests. Please try again later.'
          )
        }
      }

      const contact: Contact = {
        email,
        emailLower: email,
        isActive: true,
        addedBy: context && context.auth ? context.auth.uid : 'unauthenticated',
        addedAt: now.format(),
        isMember: false
      }

      const docRef = subscribersCol.doc(subscriberDocId({ email }))
      await firestore.runTransaction(async (tx) => {
        const snap = await tx.get(docRef)
        if (snap.exists) {
          console.info('contact already exist')
          return
        }
        tx.set(docRef, contact)
      })
      console.info('contact has been added and saved successfully.')
    } catch (err) {
      if (err instanceof https.HttpsError) {
        throw err
      }
      console.error('error:', err)
      throw new https.HttpsError(
        'internal',
        'Something went wrong...'
      )
    }
  }
}

export default AddContact
