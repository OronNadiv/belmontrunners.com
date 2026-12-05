#!/usr/bin/env node

import { App, cert, initializeApp } from 'firebase-admin/app'
import GetPhotoURL from './getPhotoURL'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})


GetPhotoURL(admin)()
  .then((res) => {
    console.info('GetPhotoUrl:', res)
    // const copyAuthValues = require('./setDefaultPhotoURL')
    return
  })
  .catch((err) => {
    console.info('err', err)
  })
