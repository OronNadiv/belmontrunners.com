import dayjs from 'dayjs'
import Users2Contacts from '../src/users2Contacts'

describe('Users2Contacts', () => {
  const futureExpiry = dayjs().add(6, 'month').toISOString()
  const expiredExpiry = dayjs().subtract(2, 'month').toISOString()

  const setup = (users: Array<{ id: string; data: Record<string, any> }>, existingContactsDoc?: any) => {
    const mockContactsSet = jest.fn()
    const contactsDocRef = { id: 'items' }
    const mockUsersGet = jest.fn().mockResolvedValue({
      forEach: (cb: (doc: any) => void) => {
        users.forEach((u) => cb({ id: u.id, data: () => ({ ...u.data }) }))
      }
    })

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        doc: jest.fn((path: string) => {
          expect(path).toBe('subscribers/items')
          return contactsDocRef
        }),
        runTransaction: jest.fn(async (cb: (tx: any) => Promise<void>) => {
          const tx = {
            get: jest.fn(async (ref: any) => {
              expect(ref).toBe(contactsDocRef)
              return { data: () => existingContactsDoc }
            }),
            set: mockContactsSet
          }
          await cb(tx)
        }),
        collection: jest.fn((name: string) => {
          expect(name).toBe('users')
          return { get: mockUsersGet }
        })
      }))
    }

    return { mockAdmin, mockContactsSet }
  }

  it('updates existing contacts matched by uid', async () => {
    const { mockAdmin, mockContactsSet } = setup(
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
      {
        values: [
          {
            uid: 'u1',
            email: 'old@example.com',
            displayName: 'Old Name',
            isMember: false,
            membershipExpiresAt: '',
            isActive: true
          }
        ]
      }
    )

    await Users2Contacts(mockAdmin)()

    expect(mockContactsSet).toHaveBeenCalledWith({ id: 'items' }, {
      values: [
        {
          uid: 'u1',
          email: 'updated@example.com',
          displayName: 'Updated Name',
          isMember: true,
          membershipExpiresAt: futureExpiry,
          isActive: true
        }
      ]
    })
  })

  it('promotes an existing subscriber matched by case-insensitive email and adds new users', async () => {
    const { mockAdmin, mockContactsSet } = setup(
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
      {
        values: [
          {
            email: '  subscriber@example.com ',
            isActive: true,
            isMember: false
          },
          {
            email: null,
            isActive: true
          }
        ]
      }
    )

    await Users2Contacts(mockAdmin)()

    expect(mockContactsSet).toHaveBeenCalledWith({ id: 'items' }, {
      values: [
        {
          email: '  subscriber@example.com ',
          isActive: true,
          uid: 'u-sub',
          displayName: 'Promoted Runner',
          isMember: false,
          membershipExpiresAt: expiredExpiry
        },
        {
          email: null,
          isActive: true
        },
        {
          uid: 'u-new',
          email: 'new@example.com',
          displayName: 'New Runner',
          isMember: true,
          membershipExpiresAt: futureExpiry,
          isActive: true
        }
      ]
    })
  })

  it('initializes values array when subscribers/items doc is missing', async () => {
    const { mockAdmin, mockContactsSet } = setup(
      [
        {
          id: 'u1',
          data: { email: 'first@example.com' }
        }
      ],
      undefined
    )

    await Users2Contacts(mockAdmin)()

    expect(mockContactsSet).toHaveBeenCalledWith({ id: 'items' }, {
      values: [
        {
          uid: 'u1',
          email: 'first@example.com',
          displayName: '',
          isMember: false,
          membershipExpiresAt: '',
          isActive: true
        }
      ]
    })
  })
})
