import { createHash } from 'crypto'
import * as Admin from 'firebase-admin'
import Contact from './Contact'
import { SUBSCRIBERS_ARRAY_KEY } from './fields'
import got from 'got'

interface DeleteUserParam {
  uid: string
  email?: string
}

const MAILCHIMP_LIST_URL = 'https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members'
const MAILCHIMP_TIMEOUT_MS = 10000

const DeleteUser = (admin: Admin.app.App, apiKey: string) => {
  const firestore = admin.firestore()
  const auth = admin.auth()
  const contactsDoc = firestore.doc('subscribers/items')

  return async ({ uid, email }: DeleteUserParam) => {
    const deleteFromAuth = async () => {
      console.info(`deleteFromAuth called.  uid: ${uid}`)
      try {
        await auth.deleteUser(uid)
        console.info('auth.deleteUser complete successfully.')
      } catch (err: unknown) {
        const code = (err as { code?: string } | null)?.code
        if (code === 'auth/user-not-found') {
          console.warn(`auth.deleteUser: user not found.  uid: ${uid}`)
          return
        }
        throw err
      }
    }

    const deleteFromUsers = async () => {
      console.info(`deleteFromUsers called.  uid: ${uid}`)
      await firestore.collection('users').doc(uid).delete()
      console.info('deleteFromUsers complete successfully.')
    }

    const deleteFromContacts = async () => {
      console.info(`deleteFromContacts called.  uid: ${uid}`)
      await firestore.runTransaction(async (tx) => {
        const contactsData = await tx.get(contactsDoc)
        const contacts = contactsData.data()
        const existingContacts = contacts && contacts[SUBSCRIBERS_ARRAY_KEY]
        if (!Array.isArray(existingContacts)) {
          return
        }
        const filteredContacts = existingContacts.filter(
          (item: Contact) => item?.uid !== uid
        )
        if (filteredContacts.length !== existingContacts.length) {
          tx.update(contactsDoc, { [SUBSCRIBERS_ARRAY_KEY]: filteredContacts })
        }
      })
      console.info('deleteFromContacts complete successfully.')
    }

    const deleteFromMailChimp = async () => {
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
      if (!apiKey || !normalizedEmail) {
        console.warn('deleteFromMailChimp skipped: missing apiKey or email.')
        return
      }
      try {
        console.info('deleteFromMailChimp called.')
        const emailHash = createHash('md5').update(normalizedEmail).digest('hex')
        const uri = `${MAILCHIMP_LIST_URL}/${emailHash}`
        const basicAuth = Buffer.from(`username:${apiKey}`).toString('base64')
        await got.delete(uri, {
          headers: {
            Authorization: `Basic ${basicAuth}`
          },
          timeout: { request: MAILCHIMP_TIMEOUT_MS }
        })
        console.info('deleteFromMailChimp complete successfully.')
      } catch (err: unknown) {
        const e = err as { response?: { statusCode?: number; statusMessage?: string }; code?: string } | null
        if (e?.response?.statusCode === 404) {
          console.warn('MailChimp returned 404.  message:', e.response.statusMessage)
        } else {
          console.error('deleteFromMailChimp failed.', {
            statusCode: e?.response?.statusCode,
            code: e?.code
          })
        }
      }
    }

    await Promise.all([
      deleteFromUsers(),
      deleteFromContacts(),
      deleteFromMailChimp()
    ])
    await deleteFromAuth()
  }
}

export default DeleteUser
