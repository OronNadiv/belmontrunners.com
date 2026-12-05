import dayjs from 'dayjs'
import AddContact from '../src/addContact'
import { subscriberDocId } from '../src/subscriberDocId'

describe('AddContact', () => {
  beforeEach(() => {
    jest.spyOn(console, 'info').mockImplementation(() => {})
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  const setup = (existingContacts: any[] = [], transactionError?: Error) => {
    const mockTxSet = jest.fn()
    const docRefs: Record<string, any> = {}

    const makeQueryChain = (filters: Array<{ field: string; op: string; val: any }> = []): any => ({
      where: jest.fn((field: string, op: string, val: any) =>
        makeQueryChain([...filters, { field, op, val }])
      ),
      limit: jest.fn(() => makeQueryChain(filters)),
      get: jest.fn(async () => {
        const matched = existingContacts.filter((c) =>
          filters.every((f) => {
            if (f.op === '==') {
              if (f.field === 'emailLower') {
                const lower =
                  c.emailLower ||
                  (typeof c.email === 'string' ? c.email.trim().toLowerCase() : undefined)
                return lower === f.val
              }
              return c[f.field] === f.val
            }
            if (f.op === '>') {
              return typeof c[f.field] === 'string' && c[f.field] > f.val
            }
            return true
          })
        )
        return {
          empty: matched.length === 0,
          docs: matched.map((c) => ({ data: () => c }))
        }
      })
    })

    const subscribersCol = {
      ...makeQueryChain(),
      count: jest.fn(() => ({
        get: jest.fn().mockResolvedValue({ data: () => ({ count: existingContacts.length }) })
      })),
      doc: jest.fn((id: string) => {
        if (!docRefs[id]) {
          docRefs[id] = { id }
        }
        return docRefs[id]
      })
    }

    const mockRunTransaction = jest.fn(async (cb: (tx: any) => Promise<any>) => {
      if (transactionError) {
        throw transactionError
      }
      const tx = {
        get: jest.fn(async (ref: any) => {
          const exists = existingContacts.some((c) => subscriberDocId(c) === ref.id)
          return { exists }
        }),
        set: mockTxSet
      }
      return cb(tx)
    })

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        collection: jest.fn((name: string) => {
          expect(name).toBe('subscribers')
          return subscribersCol
        }),
        runTransaction: mockRunTransaction
      }))
    }

    return { addContact: AddContact(mockAdmin), mockTxSet, docRefs }
  }

  it.each([
    undefined,
    null,
    {},
    { email: 123 },
    { email: '' },
    { email: '   ' },
    { email: 'not-an-email' },
    { email: 'bad\n@example.com' },
    { email: '=SUM(A1)@example.com' },
    { email: '+cmd@example.com' },
    { email: '-cmd@example.com' },
    { email: `${'a'.repeat(245)}@example.com` }
  ])('rejects invalid email input: %p', async (badInput) => {
    const { addContact } = setup([])
    await expect(addContact(badInput)).rejects.toMatchObject({ code: 'invalid-argument' })
  })

  it('normalizes email and adds new unauthenticated contact via transaction', async () => {
    const { addContact, mockTxSet, docRefs } = setup([])
    await addContact({ email: '  Runner@Example.COM  ' })

    const expectedId = subscriberDocId({ email: 'runner@example.com' })
    expect(mockTxSet).toHaveBeenCalledWith(docRefs[expectedId], {
      email: 'runner@example.com',
      emailLower: 'runner@example.com',
      isActive: true,
      addedBy: 'unauthenticated',
      addedAt: expect.any(String),
      isMember: false
    })
  })

  it('records authenticated uid when context.auth.uid is provided', async () => {
    const { addContact, mockTxSet, docRefs } = setup([])
    await addContact({ email: 'auth@example.com' }, { auth: { uid: 'uid-42' } } as any)

    const expectedId = subscriberDocId({ email: 'auth@example.com' })
    expect(mockTxSet).toHaveBeenCalledWith(
      docRefs[expectedId],
      expect.objectContaining({
        email: 'auth@example.com',
        emailLower: 'auth@example.com',
        addedBy: 'uid-42'
      })
    )
  })

  it('does not write when email already exists (case-insensitive)', async () => {
    const { addContact, mockTxSet } = setup([{ email: 'Existing@Example.com' }])
    await addContact({ email: 'existing@example.com' })

    expect(mockTxSet).not.toHaveBeenCalled()
  })

  it('rejects when subscriber list reaches 8000 contacts', async () => {
    const fullList = Array.from({ length: 8000 }, (_, i) => ({ email: `u${i}@example.com` }))
    const { addContact } = setup(fullList)

    await expect(addContact({ email: 'overflow@example.com' })).rejects.toMatchObject({
      code: 'resource-exhausted',
      message: 'Subscriber list capacity reached.'
    })
  })

  it('rate-limits unauthenticated adds after 10 within 1 minute, but allows authenticated adds', async () => {
    const recent = dayjs().subtract(10, 'second').toISOString()
    const recentUnauth = Array.from({ length: 10 }, (_, i) => ({
      email: `anon${i}@example.com`,
      addedBy: 'unauthenticated',
      addedAt: recent
    }))

    const unauthSetup = setup(recentUnauth)
    await expect(unauthSetup.addContact({ email: 'new@example.com' })).rejects.toMatchObject({
      code: 'resource-exhausted'
    })

    const authSetup = setup(recentUnauth)
    await authSetup.addContact({ email: 'new@example.com' }, { auth: { uid: 'uid-1' } } as any)
    expect(authSetup.mockTxSet).toHaveBeenCalledTimes(1)
  })

  it('maps unexpected Firestore errors to internal HttpsError', async () => {
    const { addContact } = setup([], new Error('Firestore down'))
    await expect(addContact({ email: 'runner@example.com' })).rejects.toMatchObject({
      code: 'internal',
      message: 'Something went wrong...'
    })
  })
})
