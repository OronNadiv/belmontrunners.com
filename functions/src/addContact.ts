import Contact from './Contact'
import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { https } from 'firebase-functions/v1'
import { SUBSCRIBERS_ARRAY_KEY } from './fields'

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
      const docRef = firestore.doc('subscribers/items')
      const now = dayjs().utc()
      const oneMinuteAgo = now.subtract(1, 'minute')
      const isUnauthenticated = !(context && context.auth && context.auth.uid)

      await firestore.runTransaction(async (tx) => {
        const contactsDoc = await tx.get(docRef)
        const contactsData = contactsDoc.data()
        const existingContacts: Contact[] =
          contactsData && Array.isArray(contactsData[SUBSCRIBERS_ARRAY_KEY])
            ? [...contactsData[SUBSCRIBERS_ARRAY_KEY]]
            : []

        const foundContact = existingContacts.find(
          (c) => c && typeof c.email === 'string' && c.email.trim().toLowerCase() === email
        )
        if (foundContact) {
          console.info('contact already exist')
          return
        }

        if (existingContacts.length >= MAX_CONTACTS_COUNT) {
          throw new https.HttpsError(
            'resource-exhausted',
            'Subscriber list capacity reached.'
          )
        }

        if (isUnauthenticated) {
          const recentUnauthCount = existingContacts.filter(
            (c) =>
              c &&
              c.addedBy === 'unauthenticated' &&
              typeof c.addedAt === 'string' &&
              dayjs(c.addedAt).isAfter(oneMinuteAgo)
          ).length
          if (recentUnauthCount >= MAX_UNAUTH_ADDS_PER_MINUTE) {
            throw new https.HttpsError(
              'resource-exhausted',
              'Too many subscription requests. Please try again later.'
            )
          }
        }

        const contact: Contact = {
          email,
          isActive: true,
          addedBy: context && context.auth ? context.auth.uid : 'unauthenticated',
          addedAt: now.format(),
          isMember: false
        }
        existingContacts.unshift(contact)

        tx.set(docRef, { [SUBSCRIBERS_ARRAY_KEY]: existingContacts })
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
