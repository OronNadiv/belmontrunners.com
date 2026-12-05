import Contact from './Contact'
import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { each } from 'bluebird'
import got from 'got'

const { parseFullName } = require('parse-full-name')
const md5 = require('md5')

interface MailChimpContactMergeFields {
  FNAME: string
  LNAME: string
}

interface MailChimpContact {
  email_address: string
  status_if_new: 'subscribed' | 'pending'
  merge_fields?: MailChimpContactMergeFields

}

const Contacts2MailChimp = (admin: App, apiKey: string) => {
  return async () => {
    const firestore = getAdminFirestore(admin)
    const docRef: FirebaseFirestore.DocumentReference = firestore.doc('subscribers/items')
    const docData: FirebaseFirestore.DocumentSnapshot = await docRef.get()
    const data: FirebaseFirestore.DocumentData | undefined = docData.data()
    if (data === undefined || !Array.isArray(data.values)) {
      return
    }

    const contacts: Contact[] = data.values.filter(
      (c: Contact) => c && typeof c.email === 'string' && c.email.trim().length > 0
    )

    const body = contacts.map((contact: Contact) => {
      const mailChimpContact: MailChimpContact = {
        email_address: contact.email.trim(),
        status_if_new: contact.uid ? 'subscribed' : 'pending',
        merge_fields: undefined
      }
      const displayName = contact.displayName
      if (displayName) {
        const name = parseFullName(displayName)
        const mailChimpContactMergeFields: MailChimpContactMergeFields = {
          FNAME: name.first || '',
          LNAME: name.last || ''
        }
        mailChimpContact.merge_fields = mailChimpContactMergeFields
      }
      return mailChimpContact
    })
    const basicAuth = Buffer.from(`username:${apiKey}`).toString('base64')
    await each(body, async (mailChimpContact: MailChimpContact) => {
      try {
        const url = `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5(
          mailChimpContact.email_address.toLowerCase()
        )}`
        await got.put(url, {
          headers: {
            Authorization: `Basic ${basicAuth}`
          },
          json: mailChimpContact
        })
        console.info('done PUT.')
      } catch (err: any) {
        console.error('error PUT:', {
          statusCode: err && err.response ? err.response.statusCode : undefined,
          code: err ? err.code : undefined
        })
      }
    })
  }
}

export default Contacts2MailChimp
