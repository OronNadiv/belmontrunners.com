#!/usr/bin/env node

import { App, cert, initializeApp } from 'firebase-admin/app'
import Auth2Users from './auth2Users'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})

const auth2Users = new Auth2Users(admin)
auth2Users.SyncAll({ syncGravatar: true })
  .then((res) => {
    console.info('done', res)
    return
  })
  .catch((err) => {
    console.info('err', err)
  })
