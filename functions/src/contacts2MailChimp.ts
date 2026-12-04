import Contact from './Contact'
import * as Admin from 'firebase-admin'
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

const Contacts2MailChimp = (admin: Admin.app.App, apiKey: string) => {
  return async () => {
    const firestore = admin.firestore()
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
    await each(body, async (mailChimpContact: MailChimpContact) => {
      try {
        const url = `https://username:${apiKey}@us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5(
            mailChimpContact.email_address.toLowerCase()
        )}`;
        await got.put(url, {
          json: mailChimpContact
        })
        console.info('done PUT:', mailChimpContact.email_address)
      } catch (err: any) {
        console.error(
          'error PUT:',
          err && err.error ? err.error : err
        )
      }
    })
  }
}

export default Contacts2MailChimp
