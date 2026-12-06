#!/usr/bin/env node

import { App, cert, initializeApp } from 'firebase-admin/app'
import MigrateSubscribers from './migrateSubscribers'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})

MigrateSubscribers(admin)()
  .then((res) => {
    console.info('done', res)
    return
  })
  .catch((err) => {
    console.error('err', err)
    process.exitCode = 1
  })
