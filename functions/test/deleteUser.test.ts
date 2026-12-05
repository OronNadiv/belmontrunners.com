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

  const setup = (matchingSubscriberDocs: Array<{ id: string }> = []) => {
    const mockUserDelete = jest.fn().mockResolvedValue(undefined)
    const mockBatchDelete = jest.fn()
    const mockBatchCommit = jest.fn().mockResolvedValue(undefined)
    const mockAuthDeleteUser = jest.fn().mockResolvedValue(undefined)

    const subscriberDocs = matchingSubscriberDocs.map((d) => ({
      id: d.id,
      ref: { id: d.id }
    }))

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        batch: jest.fn(() => ({
          delete: mockBatchDelete,
          commit: mockBatchCommit
        })),
        collection: jest.fn((name: string) => {
          if (name === 'users') {
            return {
              doc: jest.fn((uid: string) => ({
                delete: () => mockUserDelete(uid)
              }))
            }
          }
          if (name === 'subscribers') {
            return {
              where: jest.fn((field: string, op: string, val: string) => {
                expect(field).toBe('uid')
                expect(op).toBe('==')
                const matched = subscriberDocs.filter((d) => d.id === val || matchingSubscriberDocs.length > 0)
                return {
                  get: jest.fn().mockResolvedValue({
                    empty: matched.length === 0,
                    docs: matched
                  })
                }
              })
            }
          }
          throw new Error(`Unexpected collection: ${name}`)
        })
      })),
      auth: jest.fn(() => ({
        deleteUser: mockAuthDeleteUser
      }))
    }

    return {
      deleteUser: DeleteUser(mockAdmin, apiKey),
      mockUserDelete,
      mockBatchDelete,
      mockBatchCommit,
      mockAuthDeleteUser,
      subscriberDocs
    }
  }

  it('deletes user from users collection, subscribers collection, Firebase Auth, and MailChimp', async () => {
    mockGotDelete.mockResolvedValueOnce({})
    const {
      deleteUser,
      mockUserDelete,
      mockBatchDelete,
      mockBatchCommit,
      mockAuthDeleteUser,
      subscriberDocs
    } = setup([{ id: 'target-uid' }])

    await deleteUser({ uid: 'target-uid', email: 'Target@Example.com' })

    expect(mockUserDelete).toHaveBeenCalledWith('target-uid')
    expect(mockBatchDelete).toHaveBeenCalledWith(subscriberDocs[0].ref)
    expect(mockBatchCommit).toHaveBeenCalledTimes(1)
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('target-uid')
    expect(mockGotDelete).toHaveBeenCalledWith(
      `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5('target@example.com')}`,
      { headers: { Authorization: expectedAuth } }
    )
  })

  it('handles missing subscriber docs cleanly without committing a batch delete', async () => {
    mockGotDelete.mockResolvedValueOnce({})
    const { deleteUser, mockBatchDelete, mockBatchCommit, mockUserDelete, mockAuthDeleteUser } =
      setup([])

    await deleteUser({ uid: 'target-uid', email: 'target@example.com' })

    expect(mockUserDelete).toHaveBeenCalledWith('target-uid')
    expect(mockBatchDelete).not.toHaveBeenCalled()
    expect(mockBatchCommit).not.toHaveBeenCalled()
    expect(mockAuthDeleteUser).toHaveBeenCalledWith('target-uid')
  })

  it('logs warning on MailChimp 404 and continues without throwing', async () => {
    mockGotDelete.mockRejectedValueOnce({
      response: { statusCode: 404, statusMessage: 'Not Found' }
    })
    const { deleteUser } = setup([])

    await expect(deleteUser({ uid: 'u1', email: 'u1@example.com' })).resolves.toBeUndefined()
    expect(console.warn).toHaveBeenCalledWith('MailChimp returned 404.  message:', 'Not Found')
  })

  it('logs sanitized error on non-404 MailChimp failure without throwing', async () => {
    mockGotDelete.mockRejectedValueOnce({
      response: { statusCode: 500 },
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })
    const { deleteUser } = setup([])

    await expect(deleteUser({ uid: 'u1', email: 'u1@example.com' })).resolves.toBeUndefined()
    expect(console.error).toHaveBeenCalledWith('deleteFromMailChimp failed.', {
      statusCode: 500,
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })
  })
})
