import Contact from './Contact'
import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { User } from './User'
import calc from './membershipUtils'
import { subscriberDocId } from './subscriberDocId'

const BATCH_LIMIT = 500

interface TrackedContact {
  docId: string
  contact: Contact
  dirty: boolean
}

const applyUserFields = (entry: TrackedContact, user: User, includeEmail: boolean) => {
  const nextEmail = includeEmail ? user.email : entry.contact.email
  const nextEmailLower =
    typeof nextEmail === 'string' ? nextEmail.trim().toLowerCase() : entry.contact.emailLower
  const nextDisplayName = user.displayName || ''
  const nextIsMember = calc(user).isAMember
  const nextExpiresAt = user.membershipExpiresAt || ''

  if (
    entry.contact.uid !== user.uid ||
    entry.contact.email !== nextEmail ||
    entry.contact.emailLower !== nextEmailLower ||
    entry.contact.displayName !== nextDisplayName ||
    entry.contact.isMember !== nextIsMember ||
    entry.contact.membershipExpiresAt !== nextExpiresAt
  ) {
    entry.contact = {
      ...entry.contact,
      uid: user.uid,
      email: nextEmail,
      emailLower: nextEmailLower,
      displayName: nextDisplayName,
      isMember: nextIsMember,
      membershipExpiresAt: nextExpiresAt
    }
    entry.dirty = true
  }
}

const Users2Contacts = (admin: App) => {
  const firestore: FirebaseFirestore.Firestore = getAdminFirestore(admin)
  return async () => {
    const subscribersCol = firestore.collection('subscribers')
    const [usersCollection, subscribersCollection] = await Promise.all([
      firestore.collection('users').get(),
      subscribersCol.get()
    ])

    const users: User[] = []
    usersCollection.forEach((userDoc: FirebaseFirestore.DocumentData) => {
      const user: User = userDoc.data()
      user.uid = userDoc.id
      users.push(user)
    })

    const entries: TrackedContact[] = []
    subscribersCollection.forEach((subDoc: FirebaseFirestore.DocumentData) => {
      entries.push({
        docId: subDoc.id,
        contact: subDoc.data() as Contact,
        dirty: false
      })
    })

    const byUid = new Map<string, TrackedContact>()
    for (const entry of entries) {
      if (entry.contact && entry.contact.uid) {
        byUid.set(entry.contact.uid, entry)
      }
    }

    /*
    Update contacts information from users by UID.
    Handles case where a user changed a displayName or email
     */
    users.forEach((user) => {
      const found = byUid.get(user.uid)
      if (found) {
        applyUserFields(found, user, true)
      }
    })

    /*
    Update contacts information from users by EMAIL.
    This handles cases where a user was created with an email of an existing subscriber.
    Now we "promote" this subscriber to be a user.
     */
    entries.forEach((entry) => {
      if (!entry.contact || typeof entry.contact.email !== 'string') {
        return
      }
      const contactEmailLower = entry.contact.email.trim().toLowerCase()
      const foundUser = users.find((user) => {
        if (typeof user.email !== 'string') {
          return false
        }
        // Do not "normalize" the email addresses since some users may have
        // created multiple different accounts with the same normalized email.
        return contactEmailLower === user.email.trim().toLowerCase()
      })
      if (foundUser) {
        applyUserFields(entry, foundUser, false)
        byUid.set(foundUser.uid, entry)
      }
    })

    /*
    Add new users to the contacts collection
     */
    users.forEach((user) => {
      if (byUid.has(user.uid)) {
        return
      }
      const emailLower = typeof user.email === 'string' ? user.email.trim().toLowerCase() : undefined
      const contact: Contact = {
        uid: user.uid,
        email: user.email,
        ...(emailLower ? { emailLower } : {}),
        displayName: user.displayName || '',
        isMember: calc(user).isAMember,
        membershipExpiresAt: user.membershipExpiresAt || '',
        isActive: true
      }
      const newEntry: TrackedContact = {
        docId: subscriberDocId({ uid: user.uid, email: user.email || '' }),
        contact,
        dirty: true
      }
      entries.push(newEntry)
      byUid.set(user.uid, newEntry)
    })

    const dirtyEntries = entries.filter((e) => e.dirty)
    for (let i = 0; i < dirtyEntries.length; i += BATCH_LIMIT) {
      const chunk = dirtyEntries.slice(i, i + BATCH_LIMIT)
      const batch = firestore.batch()
      for (const entry of chunk) {
        batch.set(subscribersCol.doc(entry.docId), entry.contact)
      }
      await batch.commit()
    }
  }
}

export default Users2Contacts
