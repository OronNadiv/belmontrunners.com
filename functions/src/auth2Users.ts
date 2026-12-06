import { App } from 'firebase-admin/app'
import { getAdminFirestore, getAdminAuth } from './adminHelpers'
import { Firestore } from 'firebase-admin/firestore'
import { Auth, UserRecord } from 'firebase-admin/auth'
import { info, error } from "firebase-functions/logger"
import { User } from './User'
import { each } from 'bluebird'
import got from 'got'

import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)
import md5 from 'md5'

export interface Auth2UsersOptions {
  syncGravatar: boolean
}

export default class Auth2Users {
  private firestore: Firestore
  private auth: Auth

  constructor(admin: App) {
    this.firestore = getAdminFirestore(admin)
    this.auth = getAdminAuth(admin)
  }

  async Sync(userRecord: UserRecord, options: Auth2UsersOptions) {
    try {
      const {
        uid,
        email,
        emailVerified,
        displayName,
        metadata: { creationTime, lastSignInTime },
      } = userRecord


      const createdAt = dayjs(creationTime)
        .utc()
        .format()
      const lastSignedInAt: string = dayjs(lastSignInTime)
        .utc()
        .format()
      const userRef = this.firestore.doc(`users/${uid}`)
      const data: User = {
        uid,
        createdAt,
        email: email || '',
        emailVerified,
        lastSignedInAt
      }

      if (displayName) {
        data.displayName = displayName
      }

      if (options.syncGravatar && email) {
        const hash = md5(email.trim().toLowerCase())
        const gravatarUrl = `https://www.gravatar.com/avatar/${hash}?default=404`
        try {
          await got.get(gravatarUrl)
          info('found gravatar.', { gravatarUrl })
          data.gravatarUrl = gravatarUrl
        } catch (err) {
          info('Error while fetching gravatar.', { gravatarUrl, error: err instanceof Error ? err.message : err })
        }
      }

      await userRef.set(data, { merge: true })
      info(`Updated ${uid} ${createdAt} ${lastSignedInAt}`)
    } catch (err) {
      error('Error while syncing auth2user.', {
        uid: userRecord.uid,
        error: err instanceof Error ? { message: err.message, stack: err.stack } : err
      })
    }
  }

  async SyncAll(options: Auth2UsersOptions) {

    const listAllUsers = async (nextPageToken?: string) => {
      // List batch of users, 1000 at a time.
      const listUsersResult = await this.auth.listUsers(1000, nextPageToken)
      // We want to sync the most active acccounts first.
      listUsersResult.users.sort((userRecord1: UserRecord, userRecord2: UserRecord) => {
        const lastSignInTime1 = dayjs(userRecord1.metadata.lastSignInTime)
        const lastSignInTime2 = dayjs(userRecord2.metadata.lastSignInTime)
        return lastSignInTime2.diff(lastSignInTime1)
      })
      await each(listUsersResult.users, async (userRecord: UserRecord) => {
        await this.Sync(userRecord, options);
      })
      info(
        `checking listUsersResult.pageToken: ${listUsersResult.pageToken} num of results previously found: ${listUsersResult.users.length}`)
      if (listUsersResult.pageToken) {
        // List next batch of users.
        await listAllUsers(listUsersResult.pageToken)
      } else {
        info('Done.  Exiting...')
        return
      }
    }

    // Start listing users from the beginning, 1000 at a time.

    return listAllUsers()
  }
}


