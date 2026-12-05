#!/usr/bin/env node

import { App, cert, initializeApp } from 'firebase-admin/app'
import Users2Contacts from './users2Contacts'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})
Users2Contacts(admin)()
  .then((res) => {
    console.info('done', res)
    return
  })
  .catch((err) => {
    console.info('err', err)
  })
