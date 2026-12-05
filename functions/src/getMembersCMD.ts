#!/usr/bin/env node
import { App, cert, initializeApp } from 'firebase-admin/app'
import getMembers from './getMembers'
import { User } from './User'
import { https } from 'firebase-functions/v1'

const serviceAccount = require('../serviceAccountKey.json')

const admin: App = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://belmont-runners-1548537264040.firebaseio.com'
})

const token: any = {}
const rawRequest: any = {}

const context: https.CallableContext = {
  rawRequest,
  auth: {
    uid: 'jL4tNueYfwYlVo32j2ydXCtepXJ3',
    token,
    rawToken: ''
  }
}

getMembers(admin)(
  {},
  context
)
  .then((res: User[]) => {
    console.info('getMembers:', res)
    return
  })
  .catch((err) => {
    console.info('err', err)
  })
