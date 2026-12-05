#!/usr/bin/env node

import { App, cert, initializeApp } from 'firebase-admin/app'
import addContact from './addContact'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount)
})

const data = {
  email: 'test@test.com'
}
addContact(admin)(data)
  .then((res) => {
    console.info('done', res)
    return
  })
  .catch((err) => {
    console.info('err', err)
  })
