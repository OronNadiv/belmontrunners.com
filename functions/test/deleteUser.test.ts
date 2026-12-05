import { createHash } from 'crypto'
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
    jest.clearAllMocks()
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

    await deleteUser({ uid: 'target-uid', email: ' Target@Example.com ' })

    expect(mockUserDelete).toHaveBeenCalledWith('target-uid')
    expect(mockContactsUpdate).toHaveBeenCalledWith(
      { id: 'items' },
      { values: [{ uid: 'keep-uid', email: 'keep@example.com' }] }
    )
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('target-uid')
    const expectedHash = createHash('md5').update('target@example.com').digest('hex')
    expect(mockGotDelete).toHaveBeenCalledWith(
      `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${expectedHash}`,
      {
        headers: { Authorization: expectedAuth },
        timeout: { request: 10000 }
      }
    )
  })

  it('handles missing subscribers/items doc and non-matching uid without calling update', async () => {
    mockGotDelete.mockResolvedValueOnce({})
    const { deleteUser, mockContactsUpdate, mockUserDelete, mockAuthDeleteUser } = setup(undefined)

    await deleteUser({ uid: 'target-uid', email: 'target@example.com' })

    expect(mockUserDelete).toHaveBeenCalledWith('target-uid')
    expect(mockContactsUpdate).not.toHaveBeenCalled()
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('target-uid')

    mockGotDelete.mockResolvedValueOnce({})
    const setup2 = setup({ values: [{ uid: 'other-uid', email: 'other@example.com' }] })
    await setup2.deleteUser({ uid: 'target-uid', email: 'target@example.com' })
    expect(setup2.mockContactsUpdate).not.toHaveBeenCalled()
  })

  it('skips MailChimp when email is missing or blank', async () => {
    const { deleteUser, mockAuthDeleteUser } = setup({ values: [] })

    await deleteUser({ uid: 'u1', email: '   ' })

    expect(mockGotDelete).not.toHaveBeenCalled()
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('u1')
    expect(console.warn).toHaveBeenCalledWith('deleteFromMailChimp skipped: missing apiKey or email.')
  })

  it('treats auth/user-not-found as idempotent success', async () => {
    mockGotDelete.mockResolvedValueOnce({})
    const { deleteUser, mockAuthDeleteUser } = setup({ values: [] })
    mockAuthDeleteUser.mockRejectedValueOnce({ code: 'auth/user-not-found' })

    await expect(deleteUser({ uid: 'missing-uid', email: 'm@example.com' })).resolves.toBeUndefined()
    expect(console.warn).toHaveBeenCalledWith('auth.deleteUser: user not found.  uid: missing-uid')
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
