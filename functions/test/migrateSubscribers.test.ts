import MigrateSubscribers from '../src/migrateSubscribers'
import { subscriberDocId } from '../src/subscriberDocId'

describe('MigrateSubscribers', () => {
  const setup = (legacyData: any) => {
    const mockCommit = jest.fn().mockResolvedValue(undefined)
    const mockBatchSet = jest.fn()
    const mockBatch = jest.fn(() => ({
      set: mockBatchSet,
      commit: mockCommit
    }))
    const mockDocRefs: Record<string, any> = {}

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        doc: jest.fn((path: string) => {
          expect(path).toBe('subscribers/items')
          return {
            get: jest.fn().mockResolvedValue({ data: () => legacyData })
          }
        }),
        collection: jest.fn((name: string) => {
          expect(name).toBe('subscribers')
          return {
            doc: jest.fn((id: string) => {
              if (!mockDocRefs[id]) {
                mockDocRefs[id] = { id }
              }
              return mockDocRefs[id]
            })
          }
        }),
        batch: mockBatch
      }))
    }

    return {
      run: MigrateSubscribers(mockAdmin),
      mockBatch,
      mockBatchSet,
      mockCommit,
      mockDocRefs
    }
  }

  it('returns zero counts when subscribers/items is missing or values is not an array', async () => {
    const missing = setup(undefined)
    expect(await missing.run()).toEqual({ total: 0, written: 0, skipped: 0 })
    expect(missing.mockBatch).not.toHaveBeenCalled()

    const invalid = setup({ values: 'not-an-array' })
    expect(await invalid.run()).toEqual({ total: 0, written: 0, skipped: 0 })
    expect(invalid.mockBatch).not.toHaveBeenCalled()
  })

  it('migrates valid contacts using uid or hashed email doc IDs and skips invalid entries', async () => {
    const contacts = [
      { uid: 'u1', email: 'User1@Example.com', isActive: true, isMember: true },
      { email: 'Sub@Example.com', isActive: true, isMember: false },
      { email: '   ' },
      null
    ]
    const { run, mockBatchSet, mockCommit, mockDocRefs } = setup({ values: contacts })

    const res = await run()

    expect(res).toEqual({ total: 4, written: 2, skipped: 2 })
    expect(mockCommit).toHaveBeenCalledTimes(1)
    expect(mockBatchSet).toHaveBeenCalledTimes(2)
    expect(mockBatchSet).toHaveBeenCalledWith(
      mockDocRefs['u1'],
      {
        uid: 'u1',
        email: 'User1@Example.com',
        emailLower: 'user1@example.com',
        isActive: true,
        isMember: true
      },
      { merge: true }
    )
    const emailDocId = subscriberDocId({ email: 'Sub@Example.com' })
    expect(emailDocId).toMatch(/^email_[0-9a-f]{64}$/)
    expect(mockBatchSet).toHaveBeenCalledWith(
      mockDocRefs[emailDocId],
      {
        email: 'Sub@Example.com',
        emailLower: 'sub@example.com',
        isActive: true,
        isMember: false
      },
      { merge: true }
    )
  })

  it('chunks writes into batches of 500', async () => {
    const contacts = Array.from({ length: 1200 }, (_, i) => ({
      email: `runner${i}@example.com`,
      isActive: true,
      isMember: false
    }))
    const { run, mockBatch, mockCommit, mockBatchSet } = setup({ values: contacts })

    const res = await run()

    expect(res).toEqual({ total: 1200, written: 1200, skipped: 0 })
    expect(mockBatch).toHaveBeenCalledTimes(3)
    expect(mockCommit).toHaveBeenCalledTimes(3)
    expect(mockBatchSet).toHaveBeenCalledTimes(1200)
  })
})
