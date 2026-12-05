import Contact from './Contact'
import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { User } from './User'
import calc from './membershipUtils'
import { ARRAY_KEY, UID } from './fields'

const _ = require('underscore')

const Users2Contacts = (admin: App) => {
  const firestore: FirebaseFirestore.Firestore = getAdminFirestore(admin)
  return async () => {
    const docRef = firestore.doc('subscribers/items')

    const usersCollection: FirebaseFirestore.QuerySnapshot = await firestore.collection('users').get()

    // load all users
    const users: User[] = []
    usersCollection.forEach((userDoc: FirebaseFirestore.DocumentData) => {
      const user: User = userDoc.data()
      user.uid = userDoc.id
      users.push(user)
    })

    await firestore.runTransaction(async (tx) => {
      const contactsDoc: FirebaseFirestore.DocumentSnapshot = await tx.get(docRef)
      const data: FirebaseFirestore.DocumentData | undefined = contactsDoc.data()
      const existing = data && Array.isArray(data[ARRAY_KEY]) ? data[ARRAY_KEY] : []
      const contacts: Contact[] = existing.map((item: Contact) => (item ? { ...item } : item))

      /*
      Update contacts information from users by UID.
      Handles case where a user changed a displayName or email
       */
      users.forEach(user => {
        const foundContact: Contact | undefined = _.findWhere(contacts, { [UID]: user.uid })
        if (foundContact) {
          foundContact.email = user.email
          foundContact.displayName = user.displayName || ''
          foundContact.isMember = calc(user).isAMember
          foundContact.membershipExpiresAt = user.membershipExpiresAt || ''
        }
      })

      /*
      Update contacts information from users by EMAIL.
      This handles cases where a user was created with an email of an existing subscriber.
      Now we "promote" this subscriber to be a user.
       */
      contacts.forEach((contact: Contact) => {
        if (!contact || typeof contact.email !== 'string') {
          return
        }
        const foundUser: User | undefined = users.find(user => {
          if (typeof user.email !== 'string') {
            return false
          }
          // Do not "normalize" the email addresses since some users may have
          // created multiple different accounts with the same normalized email.
          return contact.email.trim().toLowerCase() === user.email.trim().toLowerCase()
        })
        if (foundUser) {
          contact.uid = foundUser.uid
          contact.displayName = foundUser.displayName || ''
          contact.isMember = calc(foundUser).isAMember
          contact.membershipExpiresAt = foundUser.membershipExpiresAt || ''
        }
      })

      /*
      Add new users to the contacts list
       */
      users.forEach(user => {
        const foundContact: Contact | undefined = _.findWhere(contacts, { [UID]: user.uid })
        if (foundContact) {
          return
        }
        const contact: Contact = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || '',
          isMember: calc(user).isAMember,
          membershipExpiresAt: user.membershipExpiresAt || '',
          isActive: true
        }
        contacts.push(contact)
      })

      tx.set(docRef, { [ARRAY_KEY]: contacts })
    })
  }
}
export default Users2Contacts
