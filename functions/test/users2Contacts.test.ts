import dayjs from 'dayjs'
import Users2Contacts from '../src/users2Contacts'
import { subscriberDocId } from '../src/subscriberDocId'

describe('Users2Contacts', () => {
  const futureExpiry = dayjs().add(6, 'month').toISOString()
  const expiredExpiry = dayjs().subtract(2, 'month').toISOString()

  const setup = (
    users: Array<{ id: string; data: Record<string, any> }>,
    existingSubscribers: Array<{ id: string; data: Record<string, any> }> = []
  ) => {
    const mockBatchSet = jest.fn()
    const mockBatchCommit = jest.fn().mockResolvedValue(undefined)
    const mockBatch = jest.fn(() => ({
      set: mockBatchSet,
      commit: mockBatchCommit
    }))
    const docRefs: Record<string, any> = {}

    const mockUsersGet = jest.fn().mockResolvedValue({
      forEach: (cb: (doc: any) => void) => {
        users.forEach((u) => cb({ id: u.id, data: () => ({ ...u.data }) }))
      }
    })

    const mockSubscribersGet = jest.fn().mockResolvedValue({
      forEach: (cb: (doc: any) => void) => {
        existingSubscribers.forEach((s) => cb({ id: s.id, data: () => ({ ...s.data }) }))
      }
    })

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        batch: mockBatch,
        collection: jest.fn((name: string) => {
          if (name === 'users') {
            return { get: mockUsersGet }
          }
          if (name === 'subscribers') {
            return {
              get: mockSubscribersGet,
              doc: jest.fn((id: string) => {
                if (!docRefs[id]) {
                  docRefs[id] = { id }
                }
                return docRefs[id]
              })
            }
          }
          throw new Error(`Unexpected collection: ${name}`)
        })
      }))
    }

    return { mockAdmin, mockBatchSet, mockBatchCommit, docRefs }
  }

  it('updates existing contacts matched by uid', async () => {
    const { mockAdmin, mockBatchSet, docRefs } = setup(
      [
        {
          id: 'u1',
          data: {
            email: 'updated@example.com',
            displayName: 'Updated Name',
            membershipExpiresAt: futureExpiry
          }
        }
      ],
      [
        {
          id: 'u1',
          data: {
            uid: 'u1',
            email: 'old@example.com',
            displayName: 'Old Name',
            isMember: false,
            membershipExpiresAt: '',
            isActive: true
          }
        }
      ]
    )

    await Users2Contacts(mockAdmin)()

    expect(mockBatchSet).toHaveBeenCalledTimes(1)
    expect(mockBatchSet).toHaveBeenCalledWith(docRefs['u1'], {
      uid: 'u1',
      email: 'updated@example.com',
      emailLower: 'updated@example.com',
      displayName: 'Updated Name',
      isMember: true,
      membershipExpiresAt: futureExpiry,
      isActive: true
    })
  })

  it('promotes an existing subscriber matched by case-insensitive email and adds new users', async () => {
    const subDocId = subscriberDocId({ email: 'subscriber@example.com' })
    const { mockAdmin, mockBatchSet, docRefs } = setup(
      [
        {
          id: 'u-sub',
          data: {
            email: 'Subscriber@Example.com',
            displayName: 'Promoted Runner',
            membershipExpiresAt: expiredExpiry
          }
        },
        {
          id: 'u-new',
          data: {
            email: 'new@example.com',
            displayName: 'New Runner',
            membershipExpiresAt: futureExpiry
          }
        }
      ],
      [
        {
          id: subDocId,
          data: {
            email: '  subscriber@example.com ',
            isActive: true,
            isMember: false
          }
        },
        {
          id: 'invalid-doc',
          data: {
            email: null,
            isActive: true
          }
        }
      ]
    )

    await Users2Contacts(mockAdmin)()

    expect(mockBatchSet).toHaveBeenCalledTimes(2)
    expect(mockBatchSet).toHaveBeenCalledWith(docRefs[subDocId], {
      email: '  subscriber@example.com ',
      emailLower: 'subscriber@example.com',
      isActive: true,
      uid: 'u-sub',
      displayName: 'Promoted Runner',
      isMember: false,
      membershipExpiresAt: expiredExpiry
    })
    expect(mockBatchSet).toHaveBeenCalledWith(docRefs['u-new'], {
      uid: 'u-new',
      email: 'new@example.com',
      emailLower: 'new@example.com',
      displayName: 'New Runner',
      isMember: true,
      membershipExpiresAt: futureExpiry,
      isActive: true
    })
  })

  it('adds users when subscribers collection is empty', async () => {
    const { mockAdmin, mockBatchSet, docRefs } = setup(
      [
        {
          id: 'u1',
          data: { email: 'first@example.com' }
        }
      ],
      []
    )

    await Users2Contacts(mockAdmin)()

    expect(mockBatchSet).toHaveBeenCalledTimes(1)
    expect(mockBatchSet).toHaveBeenCalledWith(docRefs['u1'], {
      uid: 'u1',
      email: 'first@example.com',
      emailLower: 'first@example.com',
      displayName: '',
      isMember: false,
      membershipExpiresAt: '',
      isActive: true
    })
  })

  it('skips batch writes when no contacts changed', async () => {
    const { mockAdmin, mockBatchSet, mockBatchCommit } = setup(
      [
        {
          id: 'u1',
          data: {
            email: 'same@example.com',
            displayName: 'Same Name',
            membershipExpiresAt: futureExpiry
          }
        }
      ],
      [
        {
          id: 'u1',
          data: {
            uid: 'u1',
            email: 'same@example.com',
            emailLower: 'same@example.com',
            displayName: 'Same Name',
            isMember: true,
            membershipExpiresAt: futureExpiry,
            isActive: true
          }
        }
      ]
    )

    await Users2Contacts(mockAdmin)()

    expect(mockBatchSet).not.toHaveBeenCalled()
    expect(mockBatchCommit).not.toHaveBeenCalled()
  })
})
