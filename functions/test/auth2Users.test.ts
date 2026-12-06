import md5 from 'md5'
import got from 'got'
import { info, error } from 'firebase-functions/logger'
import Auth2Users from '../src/auth2Users'

jest.mock('got', () => ({
  __esModule: true,
  default: {
    get: jest.fn()
  }
}))

jest.mock('firebase-functions/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}))

const mockGotGet = got.get as jest.Mock
const mockLoggerInfo = info as jest.Mock
const mockLoggerError = error as jest.Mock

const makeUserRecord = (overrides: Record<string, any> = {}) =>
  ({
    uid: 'user-1',
    email: 'Runner@Example.com',
    emailVerified: true,
    displayName: 'Test Runner',
    metadata: {
      creationTime: '2025-01-15T10:00:00.000Z',
      lastSignInTime: '2026-06-01T12:30:00.000Z'
    },
    ...overrides
  }) as any

describe('Auth2Users', () => {
  let mockSet: jest.Mock
  let mockDoc: jest.Mock
  let mockListUsers: jest.Mock
  let mockAdmin: any

  beforeEach(() => {
    mockSet = jest.fn().mockResolvedValue(undefined)
    mockDoc = jest.fn(() => ({ set: mockSet }))
    mockListUsers = jest.fn()
    mockAdmin = {
      firestore: jest.fn(() => ({ doc: mockDoc })),
      auth: jest.fn(() => ({ listUsers: mockListUsers }))
    }
  })

  describe('Sync', () => {
    it('syncs user fields without calling gravatar when syncGravatar is false', async () => {
      const auth2Users = new Auth2Users(mockAdmin)
      await auth2Users.Sync(makeUserRecord(), { syncGravatar: false })

      expect(mockGotGet).not.toHaveBeenCalled()
      expect(mockDoc).toHaveBeenCalledWith('users/user-1')
      expect(mockSet).toHaveBeenCalledWith(
        {
          uid: 'user-1',
          createdAt: '2025-01-15T10:00:00Z',
          email: 'Runner@Example.com',
          emailVerified: true,
          displayName: 'Test Runner',
          lastSignedInAt: '2026-06-01T12:30:00Z'
        },
        { merge: true }
      )
      const written = mockSet.mock.calls[0][0]
      expect('gravatarUrl' in written).toBe(false)
    })

    it('sets gravatarUrl when syncGravatar is true and gravatar exists', async () => {
      mockGotGet.mockResolvedValueOnce({ statusCode: 200 })
      const auth2Users = new Auth2Users(mockAdmin)
      await auth2Users.Sync(makeUserRecord({ email: '  Runner@Example.COM ' }), { syncGravatar: true })

      const expectedHash = md5('runner@example.com')
      const expectedUrl = `https://www.gravatar.com/avatar/${expectedHash}?default=404`
      expect(mockGotGet).toHaveBeenCalledWith(expectedUrl)
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({ gravatarUrl: expectedUrl }),
        { merge: true }
      )
      expect(mockLoggerInfo).toHaveBeenCalledWith('found gravatar.', { gravatarUrl: expectedUrl })
    })

    it('omits gravatarUrl (does not pass undefined) when gravatar lookup fails', async () => {
      mockGotGet.mockRejectedValueOnce(new Error('Response code 404 (Not Found)'))
      const auth2Users = new Auth2Users(mockAdmin)
      await auth2Users.Sync(makeUserRecord(), { syncGravatar: true })

      expect(mockSet).toHaveBeenCalledTimes(1)
      const written = mockSet.mock.calls[0][0]
      expect('gravatarUrl' in written).toBe(false)
    })

    it('skips gravatar lookup and omits missing displayName so existing Firestore value is preserved', async () => {
      const auth2Users = new Auth2Users(mockAdmin)
      await auth2Users.Sync(
        makeUserRecord({ email: undefined, displayName: undefined }),
        { syncGravatar: true }
      )

      expect(mockGotGet).not.toHaveBeenCalled()
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({
          email: ''
        }),
        { merge: true }
      )
      const written = mockSet.mock.calls[0][0]
      expect('displayName' in written).toBe(false)
    })

    it('catches Firestore errors and logs structured error details without rethrowing', async () => {
      const boom = new Error('Firestore unavailable')
      mockSet.mockRejectedValueOnce(boom)
      const auth2Users = new Auth2Users(mockAdmin)

      await expect(auth2Users.Sync(makeUserRecord(), { syncGravatar: false })).resolves.toBeUndefined()
      expect(mockLoggerError).toHaveBeenCalledWith('Error while syncing auth2user.', {
        uid: 'user-1',
        error: { message: 'Firestore unavailable', stack: boom.stack }
      })
    })
  })

  describe('SyncAll', () => {
    it('sorts users by lastSignInTime descending and paginates across pages', async () => {
      const olderUser = makeUserRecord({
        uid: 'older',
        metadata: { creationTime: '2025-01-01T00:00:00Z', lastSignInTime: '2026-01-01T00:00:00Z' }
      })
      const newerUser = makeUserRecord({
        uid: 'newer',
        metadata: { creationTime: '2025-01-01T00:00:00Z', lastSignInTime: '2026-05-01T00:00:00Z' }
      })
      const page2User = makeUserRecord({
        uid: 'page2',
        metadata: { creationTime: '2025-01-01T00:00:00Z', lastSignInTime: '2026-02-01T00:00:00Z' }
      })

      mockListUsers
        .mockResolvedValueOnce({ users: [olderUser, newerUser], pageToken: 'next-page' })
        .mockResolvedValueOnce({ users: [page2User], pageToken: undefined })

      const auth2Users = new Auth2Users(mockAdmin)
      await auth2Users.SyncAll({ syncGravatar: false })

      expect(mockListUsers).toHaveBeenNthCalledWith(1, 1000, undefined)
      expect(mockListUsers).toHaveBeenNthCalledWith(2, 1000, 'next-page')
      expect(mockDoc.mock.calls.map((c) => c[0])).toEqual([
        'users/newer',
        'users/older',
        'users/page2'
      ])
    })
  })
})
