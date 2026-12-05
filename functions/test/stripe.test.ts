import dayjs from 'dayjs'
import Stripe from '../src/stripe'

const stripeInstances: Record<string, {
  checkout: {
    sessions: {
      create: jest.Mock
      retrieve: jest.Mock
    }
  }
}> = {}

jest.mock('stripe', () => {
  return jest.fn().mockImplementation((apiKey: string) => {
    const instance = {
      checkout: {
        sessions: {
          create: jest.fn(),
          retrieve: jest.fn()
        }
      }
    }
    stripeInstances[apiKey] = instance
    return instance
  })
})

jest.mock('firebase-functions/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}))

const defaultConfig = {
  membershipFeeInCents: '2000',
  secretKeys: {
    live: 'sk_live_test_key',
    test: 'sk_test_test_key'
  }
}

const makeContext = (uid = 'user-1') => ({ auth: { uid } } as any)

describe('Stripe', () => {
  const originalEmulator = process.env.FUNCTIONS_EMULATOR

  afterEach(() => {
    if (originalEmulator === undefined) {
      delete process.env.FUNCTIONS_EMULATOR
    } else {
      process.env.FUNCTIONS_EMULATOR = originalEmulator
    }
  })

  const setup = (options: {
    userData?: Record<string, any>
    userExists?: boolean
    existingTxExists?: boolean
    existingLatestData?: Record<string, any>
    config?: typeof defaultConfig
  } = {}) => {
    const {
      userData = { uid: 'user-1', email: 'runner@example.com', displayName: 'Runner One' },
      userExists = true,
      existingTxExists = false,
      existingLatestData,
      config = defaultConfig
    } = options

    const mockTxSet = jest.fn()
    const mockMailAdd = jest.fn().mockResolvedValue({ id: 'mail-1' })

    const transactionRef = { kind: 'tx' }
    const transactionsLastRef = { kind: 'latest' }
    const userDataRef = {
      get: jest.fn().mockResolvedValue({ data: () => (userExists ? userData : undefined) }),
      collection: jest.fn((sub: string) => {
        expect(sub).toBe('transactions')
        return {
          doc: jest.fn((docId: string) => (docId === 'latest' ? transactionsLastRef : transactionRef))
        }
      })
    }

    const mockRunTransaction = jest.fn(async (cb: (tx: any) => Promise<any>) => {
      const tx = {
        get: jest.fn(async (ref: any) => {
          if (ref === transactionRef) return { exists: existingTxExists }
          if (ref === transactionsLastRef) {
            return {
              exists: !!existingLatestData,
              data: () => existingLatestData
            }
          }
          if (ref === userDataRef) {
            return {
              exists: userExists,
              data: () => (userExists ? userData : undefined)
            }
          }
          throw new Error('Unexpected ref in tx.get')
        }),
        set: mockTxSet
      }
      return cb(tx)
    })

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        doc: jest.fn(() => userDataRef),
        collection: jest.fn((name: string) => {
          if (name === 'users') {
            return { doc: jest.fn(() => userDataRef) }
          }
          if (name === 'mail') {
            return { add: mockMailAdd }
          }
          throw new Error(`Unexpected collection: ${name}`)
        }),
        runTransaction: mockRunTransaction
      }))
    }

    const handlers = Stripe(mockAdmin, config)
    return {
      handlers,
      liveStripe: stripeInstances[config.secretKeys.live],
      testStripe: stripeInstances[config.secretKeys.test],
      mockTxSet,
      mockMailAdd,
      transactionRef,
      transactionsLastRef,
      userDataRef
    }
  }

  describe('createCheckoutSession', () => {
    const validParams = {
      description: 'Annual membership',
      returnUrl: 'https://www.belmontrunners.com/join?session_id={CHECKOUT_SESSION_ID}',
      customerEmail: 'runner@example.com'
    }

    it('rejects unauthenticated requests', async () => {
      const { handlers } = setup()
      await expect(handlers.createCheckoutSession(validParams)).rejects.toMatchObject({
        code: 'unauthenticated'
      })
    })

    it('rejects when user document is missing', async () => {
      const { handlers } = setup({ userExists: false })
      await expect(handlers.createCheckoutSession(validParams, makeContext())).rejects.toMatchObject({
        code: 'internal'
      })
    })

    it('rejects active members whose membership does not expire soon', async () => {
      const { handlers } = setup({
        userData: { uid: 'user-1', membershipExpiresAt: dayjs().add(6, 'month').toISOString() }
      })
      await expect(handlers.createCheckoutSession(validParams, makeContext())).rejects.toMatchObject({
        code: 'internal',
        message: 'Already a member.'
      })
    })

    it('allows renewing members whose membership expires within 1 month', async () => {
      delete process.env.FUNCTIONS_EMULATOR
      const { handlers, liveStripe } = setup({
        userData: { uid: 'user-1', membershipExpiresAt: dayjs().add(10, 'day').toISOString() }
      })
      liveStripe.checkout.sessions.create.mockResolvedValueOnce({
        id: 'cs_renew',
        client_secret: 'cs_secret_renew'
      })

      await expect(handlers.createCheckoutSession(validParams, makeContext())).resolves.toEqual({
        clientSecret: 'cs_secret_renew'
      })
    })

    it.each(['0', '-100', 'not-a-number'])('rejects invalid membershipFeeInCents (%s)', async (badFee) => {
      const { handlers } = setup({
        config: { ...defaultConfig, membershipFeeInCents: badFee }
      })
      await expect(handlers.createCheckoutSession(validParams, makeContext())).rejects.toMatchObject({
        code: 'internal',
        message: 'Invalid membership fee configuration.'
      })
    })

    it.each([
      123 as any,
      'not-a-valid-url',
      'https://evil.example.com/join'
    ])('rejects invalid or disallowed returnUrl (%p)', async (badUrl) => {
      const { handlers } = setup()
      await expect(
        handlers.createCheckoutSession({ ...validParams, returnUrl: badUrl }, makeContext())
      ).rejects.toMatchObject({ code: 'invalid-argument' })
    })

    it('uses live Stripe key in production and test Stripe key in emulator', async () => {
      delete process.env.FUNCTIONS_EMULATOR
      const prod = setup()
      prod.liveStripe.checkout.sessions.create.mockResolvedValueOnce({
        id: 'cs_live',
        client_secret: 'secret_live'
      })

      const prodRes = await prod.handlers.createCheckoutSession(validParams, makeContext())
      expect(prodRes).toEqual({ clientSecret: 'secret_live' })
      expect(prod.liveStripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          ui_mode: 'embedded',
          mode: 'payment',
          customer_email: 'runner@example.com',
          metadata: { uid: 'user-1' },
          return_url: validParams.returnUrl,
          line_items: [
            expect.objectContaining({
              quantity: 1,
              price_data: expect.objectContaining({
                currency: 'usd',
                unit_amount: 2000
              })
            })
          ]
        })
      )
      expect(prod.testStripe.checkout.sessions.create).not.toHaveBeenCalled()

      process.env.FUNCTIONS_EMULATOR = 'true'
      const emu = setup()
      emu.testStripe.checkout.sessions.create.mockResolvedValueOnce({
        id: 'cs_test',
        client_secret: 'secret_test'
      })

      const emuRes = await emu.handlers.createCheckoutSession(validParams, makeContext())
      expect(emuRes).toEqual({ clientSecret: 'secret_test' })
      expect(emu.testStripe.checkout.sessions.create).toHaveBeenCalledTimes(1)
      expect(emu.liveStripe.checkout.sessions.create).not.toHaveBeenCalled()
    })

    it('ignores spoofed customerEmail and description from client data', async () => {
      delete process.env.FUNCTIONS_EMULATOR
      const prod = setup()
      prod.liveStripe.checkout.sessions.create.mockResolvedValueOnce({
        id: 'cs_spoof',
        client_secret: 'secret_spoof'
      })

      await prod.handlers.createCheckoutSession(
        {
          description: 'Injected text',
          returnUrl: validParams.returnUrl,
          customerEmail: 'victim@example.com'
        },
        makeContext()
      )

      expect(prod.liveStripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          customer_email: 'runner@example.com',
          line_items: [
            expect.objectContaining({
              price_data: expect.objectContaining({
                product_data: expect.objectContaining({
                  description: 'Annual membership for Belmont Runners'
                })
              })
            })
          ]
        })
      )
    })

    it('maps Stripe API errors to invalid-argument HttpsError', async () => {
      const { handlers, liveStripe } = setup()
      liveStripe.checkout.sessions.create.mockRejectedValueOnce(new Error('Stripe error'))

      await expect(handlers.createCheckoutSession(validParams, makeContext())).rejects.toMatchObject({
        code: 'invalid-argument',
        message: 'Unable to create checkout session.'
      })
    })
  })

  describe('confirmCheckoutSession', () => {
    const validSession = {
      id: 'cs_123',
      metadata: { uid: 'user-1' },
      payment_status: 'paid',
      amount_total: 2000,
      currency: 'usd',
      payment_intent: 'pi_123'
    }

    it('rejects unauthenticated requests', async () => {
      const { handlers } = setup()
      await expect(handlers.confirmCheckoutSession({ sessionId: 'cs_123' })).rejects.toMatchObject({
        code: 'unauthenticated'
      })
    })

    it('maps Stripe session retrieval failure to not-found', async () => {
      const { handlers, liveStripe } = setup()
      liveStripe.checkout.sessions.retrieve.mockRejectedValueOnce(new Error('No such session'))

      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_missing' }, makeContext())
      ).rejects.toMatchObject({ code: 'not-found' })
    })

    it('rejects when session belongs to another user', async () => {
      const { handlers, liveStripe } = setup()
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce({
        ...validSession,
        metadata: { uid: 'other-user' }
      })

      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext('user-1'))
      ).rejects.toMatchObject({ code: 'permission-denied' })
    })

    it('rejects when payment_status is not paid', async () => {
      const { handlers, liveStripe } = setup()
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce({
        ...validSession,
        payment_status: 'unpaid'
      })

      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      ).rejects.toMatchObject({ code: 'failed-precondition' })
    })

    it('rejects mismatched amount_total or currency', async () => {
      const { handlers, liveStripe } = setup()
      liveStripe.checkout.sessions.retrieve
        .mockResolvedValueOnce({ ...validSession, amount_total: 50 })
        .mockResolvedValueOnce({ ...validSession, currency: 'eur' })

      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      ).rejects.toMatchObject({ code: 'failed-precondition' })
      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      ).rejects.toMatchObject({ code: 'failed-precondition' })
    })

    it('rejects when payment_intent is missing', async () => {
      const { handlers, liveStripe } = setup()
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce({
        ...validSession,
        payment_intent: null
      })

      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      ).rejects.toMatchObject({ code: 'failed-precondition' })
    })

    it('returns confirmationNumber idempotently without writing or emailing when already confirmed', async () => {
      const { handlers, liveStripe, mockTxSet, mockMailAdd } = setup({ existingTxExists: true })
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce(validSession)

      const res = await handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      expect(res).toEqual({ confirmationNumber: 'pi_123' })
      expect(mockTxSet).not.toHaveBeenCalled()
      expect(mockMailAdd).not.toHaveBeenCalled()

      const second = setup({ existingLatestData: { confirmationNumber: 'pi_123' } })
      second.liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce(validSession)
      const res2 = await second.handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      expect(res2).toEqual({ confirmationNumber: 'pi_123' })
      expect(second.mockTxSet).not.toHaveBeenCalled()
      expect(second.mockMailAdd).not.toHaveBeenCalled()
    })

    it('rejects with not-found when user document does not exist in transaction', async () => {
      const { handlers, liveStripe } = setup({ userExists: false })
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce(validSession)

      await expect(
        handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      ).rejects.toMatchObject({ code: 'not-found' })
    })

    it('records transaction, sets membership expiry 1 year from now for new/expired members, and sends welcome email', async () => {
      const { handlers, liveStripe, mockTxSet, mockMailAdd, transactionRef, transactionsLastRef, userDataRef } = setup({
        userData: { uid: 'user-1', displayName: 'New Member' }
      })
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce(validSession)

      const before = dayjs()
      const res = await handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())
      expect(res).toEqual({ confirmationNumber: 'pi_123' })

      const expectedValues = {
        stripeResponse: { sessionId: 'cs_123', paymentIntentId: 'pi_123' },
        paidAt: expect.any(String),
        paidAmount: 20,
        confirmationNumber: 'pi_123'
      }
      expect(mockTxSet).toHaveBeenNthCalledWith(1, transactionRef, expectedValues)
      expect(mockTxSet).toHaveBeenNthCalledWith(2, transactionsLastRef, expectedValues)
      expect(mockTxSet).toHaveBeenNthCalledWith(
        3,
        userDataRef,
        {
          notInterestedInBecomingAMember: false,
          membershipExpiresAt: expect.any(String)
        },
        { merge: true }
      )
      const writtenExpiry = dayjs(mockTxSet.mock.calls[2][1].membershipExpiresAt)
      expect(writtenExpiry.diff(before.add(1, 'year'), 'minute')).toBeLessThanOrEqual(1)

      expect(mockMailAdd).toHaveBeenCalledWith({
        toUids: ['user-1'],
        bcc: 'membership@belmontrunners.com',
        template: {
          name: 'welcome',
          data: { displayName: 'New Member' }
        }
      })
    })

    it('extends membership by 1 year from existing future expiry when renewing', async () => {
      const currentExpiry = dayjs().add(20, 'day').utc()
      const { handlers, liveStripe, mockTxSet } = setup({
        userData: {
          uid: 'user-1',
          displayName: 'Renewing Member',
          membershipExpiresAt: currentExpiry.format()
        }
      })
      liveStripe.checkout.sessions.retrieve.mockResolvedValueOnce(validSession)

      await handlers.confirmCheckoutSession({ sessionId: 'cs_123' }, makeContext())

      const writtenExpiry = dayjs(mockTxSet.mock.calls[2][1].membershipExpiresAt)
      expect(writtenExpiry.diff(currentExpiry.add(1, 'year'), 'second')).toBe(0)
    })
  })
})
