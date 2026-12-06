import { App } from 'firebase-admin/app'
import { getAdminFirestore, getAdminAuth } from './adminHelpers'
import got from 'got'

const md5 = require('md5')

interface DeleteUserParam {
  uid: string
  email: string
}

const DeleteUser = (admin: App, apiKey: string) => {
  const firestore = getAdminFirestore(admin)
  const auth = getAdminAuth(admin)

  return async ({ uid, email }: DeleteUserParam) => {
    const deleteFromAuth = async () => {
      console.info(`deleteFromAuth called.  uid: ${uid}`)
      await auth.deleteUser(uid)
      console.info('auth.deleteUser complete successfully.')
    }

    const deleteFromUsers = async () => {
      console.info(`deleteFromUsers called.  uid: ${uid}`)
      await firestore.collection('users').doc(uid).delete()
      console.info('deleteFromUsers complete successfully.')
    }

    const deleteFromContacts = async () => {
      console.info(`deleteFromContacts called.  uid: ${uid}`)
      const snapshot = await firestore
        .collection('subscribers')
        .where('uid', '==', uid)
        .get()
      if (!snapshot.empty) {
        const batch = firestore.batch()
        snapshot.docs.forEach((doc) => batch.delete(doc.ref))
        await batch.commit()
      }
      console.info('deleteFromContacts complete successfully.')
    }

    const deleteFromMailChimp = async () => {
      try {
        console.info('deleteFromMailChimp called.')
        const uri = `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5(
          email.toLowerCase()
        )}`
        const basicAuth = Buffer.from(`username:${apiKey}`).toString('base64')
        await got.delete(uri, {
          headers: {
            Authorization: `Basic ${basicAuth}`
          }
        })
        console.info('deleteFromMailChimp complete successfully.')
      } catch (err: any) {
        if (err && err.response && err.response.statusCode === 404) {
          console.warn('MailChimp returned 404.  message:', err.response.statusMessage)
        } else {
          console.error('deleteFromMailChimp failed.', {
            statusCode: err && err.response ? err.response.statusCode : undefined,
            code: err ? err.code : undefined
          })
        }
      }
    }

    await deleteFromUsers()
    await deleteFromContacts()
    await deleteFromAuth()
    await deleteFromMailChimp()
  }
}

export default DeleteUser
