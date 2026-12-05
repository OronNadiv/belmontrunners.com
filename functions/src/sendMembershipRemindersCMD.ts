#!/usr/bin/env node

import { App, cert, initializeApp } from 'firebase-admin/app'
import SendMembershipReminders from './sendMembershipReminders'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})
SendMembershipReminders(admin)()
    .then((res) => {
      console.info('done', res)
      return
    })
    .catch((err) => {
      console.info('err', err)
    })
