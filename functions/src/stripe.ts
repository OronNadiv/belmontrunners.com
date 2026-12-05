import { https } from 'firebase-functions/v1'
import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import { User } from './User'
import StripeAPI from 'stripe'
import calc from './membershipUtils'

const {
  info,
  warn,
} = require("firebase-functions/logger");
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)
interface CreateCheckoutSessionParams {
  description: string
  returnUrl: string
  customerEmail: string
}

interface ConfirmCheckoutSessionParams {
  sessionId: string
}

interface StripeConfig {
  membershipFeeInCents: string
  secretKeys: {
    test: string
    live: string
  }
}

const ALLOWED_RETURN_ORIGINS = new Set([
  'https://www.belmontrunners.com',
  'https://belmontrunners.com',
  'https://belmont-runners-1548537264040.web.app',
  'https://belmont-runners-1548537264040.firebaseapp.com',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
])

const validateReturnUrl = (rawUrl: unknown): string => {
  if (typeof rawUrl !== 'string') {
    throw new https.HttpsError('invalid-argument', 'Invalid return URL.')
  }
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new https.HttpsError('invalid-argument', 'Invalid return URL.')
  }
  if (!ALLOWED_RETURN_ORIGINS.has(parsed.origin)) {
    throw new https.HttpsError('invalid-argument', 'Disallowed return URL origin.')
  }
  return rawUrl
}

const Stripe = (admin: App, config: StripeConfig) => {
  const stripeLive = new StripeAPI(config.secretKeys.live, {
    apiVersion: '2020-08-27'
  })
  const stripeTest = new StripeAPI(config.secretKeys.test, {
    apiVersion: '2020-08-27'
  })

  const firestore = getAdminFirestore(admin)

  const getStripeInstance = () => {
    const isEmulator = process.env.FUNCTIONS_EMULATOR === 'true'
    const isProduction = !isEmulator
    info({ isProduction, isEmulator })
    return isProduction ? stripeLive : stripeTest
  }

  const assertAuth = (context?: https.CallableContext): string => {
    if (!context || !context.auth || !context.auth.uid) {
      throw new https.HttpsError('unauthenticated', 'unauthenticated.')
    }
    return context.auth.uid
  }

  const createCheckoutSession = async (data: CreateCheckoutSessionParams, context?: https.CallableContext) => {
    const uid = assertAuth(context)
    info('createCheckoutSession() called.', { uid })
    const { returnUrl } = data

    const userDataRef = firestore.doc(`users/${uid}`)
    const userDoc = await userDataRef.get()
    if (!userDoc.data()) {
      throw new https.HttpsError('internal', 'Something went wrong...')
    }
    const userDataJS: User = userDoc.data() as User
    const isAMember = calc(userDataJS).isAMember
    const isMembershipExpiresSoon = calc(userDataJS).isMembershipExpiresSoon
    if (isAMember && !isMembershipExpiresSoon) {
      warn('member has a valid membership that does not expire soon.', {
        membershipExpiresAt: userDataJS.membershipExpiresAt,
        isAMember,
        isMembershipExpiresSoon
      })
      throw new https.HttpsError('internal', 'Already a member.')
    }

    const amount: number = parseInt(config.membershipFeeInCents, 10)
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new https.HttpsError('internal', 'Invalid membership fee configuration.')
    }
    const validatedReturnUrl = validateReturnUrl(returnUrl)
    const stripe = getStripeInstance()

    const tokenEmail = typeof context?.auth?.token?.email === 'string' ? context.auth.token.email : undefined
    const serverEmail = (userDataJS.email || tokenEmail || '').trim() || undefined
    const serverDescription = 'Annual membership for Belmont Runners'

    try {
      // Using 'as any' because stripe SDK v8 types don't include embedded checkout fields,
      // but the Stripe API supports them at runtime
      const session = await stripe.checkout.sessions.create({
        ui_mode: 'embedded',
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Belmont Runners Annual Membership',
              description: serverDescription,
            },
            unit_amount: amount,
          },
          quantity: 1,
        }],
        ...(serverEmail ? { customer_email: serverEmail } : {}),
        metadata: { uid },
        return_url: validatedReturnUrl,
      } as any)
      info('checkout session created.', { id: session.id })
      return { clientSecret: (session as any).client_secret }
    } catch (err: unknown) {
      const e = err as { type?: string; code?: string; statusCode?: number } | null
      warn('checkout session create error.', { type: e?.type, code: e?.code, statusCode: e?.statusCode })
      throw new https.HttpsError('invalid-argument', 'Unable to create checkout session.')
    }
  }

  const confirmCheckoutSession = async (data: ConfirmCheckoutSessionParams, context?: https.CallableContext) => {
    const uid = assertAuth(context)
    const { sessionId } = data
    info('confirmCheckoutSession() called.', { uid, sessionId })
    const stripe = getStripeInstance()

    let session
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId)
    } catch (err: unknown) {
      const e = err as { type?: string; code?: string; statusCode?: number } | null
      warn('checkout session retrieve error.', { type: e?.type, code: e?.code, statusCode: e?.statusCode })
      throw new https.HttpsError('not-found', 'Payment session not found.')
    }

    if (session.metadata?.uid !== uid) {
      throw new https.HttpsError('permission-denied', 'Payment does not belong to this user.')
    }

    if (session.payment_status !== 'paid') {
      throw new https.HttpsError('failed-precondition',
        `Payment has not succeeded. Status: ${session.payment_status}`)
    }

    const expectedAmount: number = parseInt(config.membershipFeeInCents, 10)
    if (!Number.isInteger(expectedAmount) || expectedAmount <= 0) {
      throw new https.HttpsError('internal', 'Invalid membership fee configuration.')
    }
    if (session.amount_total !== expectedAmount || session.currency !== 'usd') {
      throw new https.HttpsError(
        'failed-precondition',
        'Payment amount or currency does not match membership fee.'
      )
    }

    const confirmationNumber = session.payment_intent as string
    if (!confirmationNumber || typeof confirmationNumber !== 'string') {
      throw new https.HttpsError('failed-precondition', 'Missing payment intent identifier.')
    }

    const userDataRef = firestore.collection('users').doc(uid)
    const transactionRef = userDataRef.collection('transactions').doc(confirmationNumber)
    const transactionsLastRef = userDataRef.collection('transactions').doc('latest')

    const { alreadyConfirmed, userDataJS } = await firestore.runTransaction(async (tx) => {
      const [existingTx, existingLatest, userDoc] = await Promise.all([
        tx.get(transactionRef),
        tx.get(transactionsLastRef),
        tx.get(userDataRef)
      ])

      if (
        existingTx.exists ||
        (existingLatest.exists && existingLatest.data()?.confirmationNumber === confirmationNumber)
      ) {
        return { alreadyConfirmed: true, userDataJS: undefined }
      }

      if (!userDoc.exists || !userDoc.data()) {
        throw new https.HttpsError('not-found', 'User record not found.')
      }

      const currentUserData: User = userDoc.data() as User
      const { membershipExpiresAt } = currentUserData

      let newMembershipExpiresAt
      const yearFromNow = dayjs().add(1, 'year')
      if (membershipExpiresAt) {
        const membershipExpiresAtPlusOneYear = dayjs(membershipExpiresAt).add(1, 'year')
        if (membershipExpiresAtPlusOneYear.isBefore(yearFromNow)) {
          newMembershipExpiresAt = yearFromNow
        } else {
          newMembershipExpiresAt = membershipExpiresAtPlusOneYear
        }
      } else {
        newMembershipExpiresAt = yearFromNow
      }

      const amount = session.amount_total || 0
      const values = {
        stripeResponse: { sessionId: session.id, paymentIntentId: confirmationNumber },
        paidAt: dayjs().utc().format(),
        paidAmount: amount / 100,
        confirmationNumber
      }

      tx.set(transactionRef, values)
      tx.set(transactionsLastRef, values)
      tx.set(userDataRef, {
        notInterestedInBecomingAMember: false,
        membershipExpiresAt: newMembershipExpiresAt.utc().format()
      }, { merge: true })

      return { alreadyConfirmed: false, userDataJS: currentUserData }
    })

    if (alreadyConfirmed) {
      info('Payment already confirmed.', { confirmationNumber })
      return { confirmationNumber }
    }

    if (userDataJS) {
      await firestore.collection('mail').add({
        toUids: [userDataJS.uid],
        bcc: 'membership@belmontrunners.com',
        template: {
          name: 'welcome',
          data: {
            displayName: userDataJS.displayName,
          },
        },
      })
    }

    info('checkout session confirmed.', { confirmationNumber })
    return { confirmationNumber }
  }

  return { createCheckoutSession, confirmCheckoutSession }
}

export default Stripe
