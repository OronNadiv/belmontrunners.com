import md5 from 'md5'
import got from 'got'
import DeleteUser from '../src/deleteUser'

jest.mock('got', () => ({
  __esModule: true,
  default: {
    delete: jest.fn()
  }
}))

const mockGotDelete = got.delete as jest.Mock

describe('DeleteUser', () => {
  const apiKey = 'secret-mailchimp-key'
  const expectedAuth = `Basic ${Buffer.from(`username:${apiKey}`).toString('base64')}`

  beforeEach(() => {
    jest.spyOn(console, 'info').mockImplementation(() => {})
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  const setup = (contactsDocData: any) => {
    const mockUserDelete = jest.fn().mockResolvedValue(undefined)
    const mockContactsUpdate = jest.fn().mockResolvedValue(undefined)
    const mockAuthDeleteUser = jest.fn().mockResolvedValue(undefined)
    const contactsDocRef = { id: 'items' }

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
              return { data: () => contactsDocData }
            }),
            update: mockContactsUpdate
          }
          await cb(tx)
        }),
        collection: jest.fn((name: string) => {
          expect(name).toBe('users')
          return {
            doc: jest.fn((uid: string) => ({
              delete: () => mockUserDelete(uid)
            }))
          }
        })
      })),
      auth: jest.fn(() => ({
        deleteUser: mockAuthDeleteUser
      }))
    }

    return {
      deleteUser: DeleteUser(mockAdmin, apiKey),
      mockUserDelete,
      mockContactsUpdate,
      mockAuthDeleteUser
    }
  }

  it('deletes user from users collection, subscribers/items, Firebase Auth, and MailChimp', async () => {
    mockGotDelete.mockResolvedValueOnce({})
    const { deleteUser, mockUserDelete, mockContactsUpdate, mockAuthDeleteUser } = setup({
      values: [
        { uid: 'target-uid', email: 'Target@Example.com' },
        { uid: 'keep-uid', email: 'keep@example.com' }
      ]
    })

    await deleteUser({ uid: 'target-uid', email: 'Target@Example.com' })

    expect(mockUserDelete).toHaveBeenCalledWith('target-uid')
    expect(mockContactsUpdate).toHaveBeenCalledWith(
      { id: 'items' },
      { values: [{ uid: 'keep-uid', email: 'keep@example.com' }] }
    )
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('target-uid')
    expect(mockGotDelete).toHaveBeenCalledWith(
      `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5('target@example.com')}`,
      { headers: { Authorization: expectedAuth } }
    )
  })

  it('handles missing subscribers/items doc cleanly without calling update', async () => {
    mockGotDelete.mockResolvedValueOnce({})
    const { deleteUser, mockContactsUpdate, mockUserDelete, mockAuthDeleteUser } = setup(undefined)

    await deleteUser({ uid: 'target-uid', email: 'target@example.com' })

    expect(mockUserDelete).toHaveBeenCalledWith('target-uid')
    expect(mockContactsUpdate).not.toHaveBeenCalled()
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('target-uid')
  })

  it('handles MailChimp 404 and server errors without throwing', async () => {
    const { deleteUser } = setup({ values: [] })

    mockGotDelete.mockRejectedValueOnce({
      response: { statusCode: 404, statusMessage: 'Not Found' }
    })
    await expect(deleteUser({ uid: 'u1', email: 'u1@example.com' })).resolves.toBeUndefined()
    expect(console.warn).toHaveBeenCalledWith('MailChimp returned 404.  message:', 'Not Found')

    mockGotDelete.mockRejectedValueOnce({
      response: { statusCode: 500 },
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })
    await expect(deleteUser({ uid: 'u2', email: 'u2@example.com' })).resolves.toBeUndefined()
    expect(console.error).toHaveBeenCalledWith('deleteFromMailChimp failed.', {
      statusCode: 500,
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })
  })
})
