#!/usr/bin/env node
import { App, cert, initializeApp } from 'firebase-admin/app'
import extendMembership from './extendMembership'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})

extendMembership(admin)()
  .then(() => {
    console.info('extendMembership is done.')
  })
  .catch((err) => {
    console.info('err', err)
  })
