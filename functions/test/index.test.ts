const mockAuth2UsersSync = jest.fn()
const mockAuth2UsersSyncAll = jest.fn()
const mockUsers2ContactsRun = jest.fn()
const mockContacts2MailChimpRun = jest.fn()
const mockUpdateEventsRun = jest.fn()
const mockGenerateICalRun = jest.fn()
const mockCreateCheckoutSession = jest.fn()
const mockConfirmCheckoutSession = jest.fn()
const mockAddContactRun = jest.fn()
const mockGetMembersRun = jest.fn()
const mockDeleteUserRun = jest.fn()
const mockSendMembershipRemindersRun = jest.fn()

const mockUsersDeleteDocGet = jest.fn()
const mockTargetUserDocGet = jest.fn()
const mockFirestore = {
  collection: jest.fn((name: string) => {
    if (name === 'permissions') {
      return { doc: jest.fn(() => ({ get: mockUsersDeleteDocGet })) }
    }
    if (name === 'users') {
      return { doc: jest.fn(() => ({ get: mockTargetUserDocGet })) }
    }
    throw new Error(`Unexpected collection: ${name}`)
  })
}
const mockAdminApp = {
  firestore: jest.fn(() => mockFirestore),
  auth: jest.fn(() => ({}))
}

jest.mock('firebase-admin/app', () => ({
  initializeApp: jest.fn(() => mockAdminApp)
}))

jest.mock('firebase-functions/params', () => ({
  defineString: jest.fn((name: string) => ({ value: () => `param:${name}` })),
  defineSecret: jest.fn((name: string) => ({ value: () => `secret:${name}` }))
}))

jest.mock('firebase-functions/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}))

jest.mock('../src/auth2Users', () =>
  jest.fn().mockImplementation(() => ({
    Sync: mockAuth2UsersSync,
    SyncAll: mockAuth2UsersSyncAll
  }))
)
jest.mock('../src/users2Contacts', () => jest.fn(() => mockUsers2ContactsRun))
jest.mock('../src/contacts2MailChimp', () => jest.fn(() => mockContacts2MailChimpRun))
jest.mock('../src/updateEvents', () => jest.fn(() => mockUpdateEventsRun))
jest.mock('../src/generateICal', () => jest.fn(() => mockGenerateICalRun))
jest.mock('../src/stripe', () =>
  jest.fn(() => ({
    createCheckoutSession: mockCreateCheckoutSession,
    confirmCheckoutSession: mockConfirmCheckoutSession
  }))
)
jest.mock('../src/addContact', () => jest.fn(() => mockAddContactRun))
jest.mock('../src/getMembers', () => jest.fn(() => mockGetMembersRun))
jest.mock('../src/deleteUser', () => jest.fn(() => mockDeleteUserRun))
jest.mock('../src/sendMembershipReminders', () => jest.fn(() => mockSendMembershipRemindersRun))

import { error } from 'firebase-functions/logger'
import Users2Contacts from '../src/users2Contacts'
import Contacts2MailChimp from '../src/contacts2MailChimp'
import UpdateEvents from '../src/updateEvents'
import Stripe from '../src/stripe'
import AddContact from '../src/addContact'
import GetMembers from '../src/getMembers'
import DeleteUser from '../src/deleteUser'
import SendMembershipReminders from '../src/sendMembershipReminders'
import {
  auth2UsersCronJob,
  auth2UsersOnCreate,
  users2ContactsCronJob,
  contacts2MailChimpCronJob,
  updateEventsCronJob,
  waiver,
  ical,
  createCheckoutSession,
  confirmCheckoutSession,
  addContact,
  getMembers,
  deleteUser,
  sendMembershipRemindersCronJob
} from '../src/index'

describe('Cloud Functions entrypoints (index.ts)', () => {
  it('auth2UsersCronJob runs SyncAll with syncGravatar: true', async () => {
    mockAuth2UsersSyncAll.mockResolvedValueOnce(undefined)
    await (auth2UsersCronJob as any).run({})
    expect(mockAuth2UsersSyncAll).toHaveBeenCalledWith({ syncGravatar: true })
  })

  it('auth2UsersOnCreate runs Sync with syncGravatar: false', async () => {
    const userRecord = { uid: 'u1', email: 'u1@example.com' }
    mockAuth2UsersSync.mockResolvedValueOnce(undefined)
    await (auth2UsersOnCreate as any).run(userRecord)
    expect(mockAuth2UsersSync).toHaveBeenCalledWith(userRecord, { syncGravatar: false })
  })

  it('users2ContactsCronJob executes Users2Contacts and catches errors without rethrowing', async () => {
    mockUsers2ContactsRun.mockResolvedValueOnce(undefined)
    await (users2ContactsCronJob as any).run({})
    expect(Users2Contacts).toHaveBeenCalledWith(mockAdminApp)
    expect(mockUsers2ContactsRun).toHaveBeenCalledTimes(1)

    const boom = new Error('sync failed')
    mockUsers2ContactsRun.mockRejectedValueOnce(boom)
    await expect((users2ContactsCronJob as any).run({})).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledWith('While calling users2ContactsCronJob.', { err: boom })
  })

  it('contacts2MailChimpCronJob passes MailChimp secret and rethrows errors after logging', async () => {
    mockContacts2MailChimpRun.mockResolvedValueOnce(undefined)
    await (contacts2MailChimpCronJob as any).run({})
    expect(Contacts2MailChimp).toHaveBeenCalledWith(mockAdminApp, 'secret:MAILCHIMP_APIKEY')

    const boom = new Error('mailchimp failed')
    mockContacts2MailChimpRun.mockRejectedValueOnce(boom)
    await expect((contacts2MailChimpCronJob as any).run({})).rejects.toThrow('mailchimp failed')
    expect(error).toHaveBeenCalledWith('While calling contacts2MailChimpCronJob', { err: boom })
  })

  it('updateEventsCronJob passes OpenWeatherMap secret and cityId', async () => {
    mockUpdateEventsRun.mockResolvedValueOnce(undefined)
    await (updateEventsCronJob as any).run({})
    expect(UpdateEvents).toHaveBeenCalledWith(
      mockAdminApp,
      'secret:OPENWEATHERMAP_APP_ID',
      'param:OPENWEATHERMAP_CITY_ID'
    )
    expect(mockUpdateEventsRun).toHaveBeenCalledTimes(1)
  })

  it('waiver redirects to the Google Form URL', async () => {
    const res = { redirect: jest.fn() }
    await (waiver as any)({}, res)
    expect(res.redirect).toHaveBeenCalledWith(
      'https://docs.google.com/forms/d/e/1FAIpQLSfYxlbWAzK1jAcdE_5-ijxORNVz2YU4BdSVt2Dk-DByncIEkw/viewform'
    )
  })

  it('ical sets cache/security headers and sends calendar buffer, returning 500 on error', async () => {
    const res = {
      set: jest.fn(),
      send: jest.fn(),
      status: jest.fn().mockReturnThis()
    }
    mockGenerateICalRun.mockResolvedValueOnce('BEGIN:VCALENDAR\nEND:VCALENDAR')

    await (ical as any)({}, res)

    expect(res.set).toHaveBeenCalledWith(
      expect.objectContaining({
        'cache-control': 'public, max-age=300, s-maxage=900',
        'content-type': 'text/calendar; charset=UTF-8',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN'
      })
    )
    expect(res.set.mock.calls[0][0]).not.toHaveProperty('x-xss-protection')
    expect(res.send).toHaveBeenCalledWith(Buffer.from('BEGIN:VCALENDAR\nEND:VCALENDAR'))

    const boom = new Error('ical error')
    mockGenerateICalRun.mockRejectedValueOnce(boom)
    await (ical as any)({}, res)

    expect(error).toHaveBeenCalledWith('While calling ical.', { err: boom })
    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.send).toHaveBeenCalledWith('Internal Server Error')
  })

  it('createCheckoutSession and confirmCheckoutSession delegate to Stripe with secret config', async () => {
    const ctx = { auth: { uid: 'u1' } }
    mockCreateCheckoutSession.mockResolvedValueOnce({ clientSecret: 'cs_1' })
    mockConfirmCheckoutSession.mockResolvedValueOnce({ confirmationNumber: 'pi_1' })

    const createRes = await (createCheckoutSession as any).run({ description: 'd' }, ctx)
    expect(createRes).toEqual({ clientSecret: 'cs_1' })
    expect(Stripe).toHaveBeenCalledWith(mockAdminApp, {
      membershipFeeInCents: 'param:STRIPE_MEMBERSHIP_FEE_IN_CENTS',
      secretKeys: {
        live: 'secret:STRIPE_SECRET_KEY_LIVE',
        test: 'secret:STRIPE_SECRET_KEY_TEST'
      }
    })
    expect(mockCreateCheckoutSession).toHaveBeenCalledWith({ description: 'd' }, ctx)

    const confirmRes = await (confirmCheckoutSession as any).run({ sessionId: 's1' }, ctx)
    expect(confirmRes).toEqual({ confirmationNumber: 'pi_1' })
    expect(mockConfirmCheckoutSession).toHaveBeenCalledWith({ sessionId: 's1' }, ctx)
  })

  it('addContact and getMembers delegate to their implementations', async () => {
    const ctx = { auth: { uid: 'u1' } }
    mockAddContactRun.mockResolvedValueOnce(undefined)
    mockGetMembersRun.mockResolvedValueOnce([{ uid: 'u1' }])

    await (addContact as any).run({ email: 'a@b.com' }, ctx)
    expect(AddContact).toHaveBeenCalledWith(mockAdminApp)
    expect(mockAddContactRun).toHaveBeenCalledWith({ email: 'a@b.com' }, ctx)

    const members = await (getMembers as any).run({}, ctx)
    expect(members).toEqual([{ uid: 'u1' }])
    expect(GetMembers).toHaveBeenCalledWith(mockAdminApp)
    expect(mockGetMembersRun).toHaveBeenCalledWith({}, ctx)
  })

  describe('deleteUser', () => {
    it('rejects unauthenticated requests', async () => {
      await expect((deleteUser as any).run({ uid: 'u1' }, {})).rejects.toMatchObject({
        code: 'unauthenticated'
      })
    })

    it.each([
      {},
      { uid: '' },
      { uid: '   ' },
      { uid: 'bad/uid' },
      { uid: 'a'.repeat(129) }
    ])('rejects invalid uid payload: %p', async (badData) => {
      await expect(
        (deleteUser as any).run(badData, { auth: { uid: 'u1', token: { email: 'u1@example.com' } } })
      ).rejects.toMatchObject({ code: 'invalid-argument' })
    })

    it('allows self-deletion using auth token email', async () => {
      mockDeleteUserRun.mockResolvedValueOnce(undefined)
      await (deleteUser as any).run(
        { uid: '  u1 ' },
        { auth: { uid: 'u1', token: { email: 'u1@example.com' } } }
      )
      expect(DeleteUser).toHaveBeenCalledWith(mockAdminApp, 'secret:MAILCHIMP_APIKEY')
      expect(mockDeleteUserRun).toHaveBeenCalledWith({ uid: 'u1', email: 'u1@example.com' })
    })

    it('rejects non-admin attempting to delete another user', async () => {
      mockUsersDeleteDocGet.mockResolvedValueOnce({ data: () => ({ admin1: true }) })

      await expect(
        (deleteUser as any).run({ uid: 'other' }, { auth: { uid: 'regular', token: {} } })
      ).rejects.toMatchObject({ code: 'permission-denied' })
      expect(mockTargetUserDocGet).not.toHaveBeenCalled()
      expect(mockDeleteUserRun).not.toHaveBeenCalled()
    })

    it('rejects non-boolean truthy permission values for deleteUser', async () => {
      mockUsersDeleteDocGet.mockResolvedValueOnce({ data: () => ({ admin1: 'false' }) })

      await expect(
        (deleteUser as any).run({ uid: 'other' }, { auth: { uid: 'admin1', token: {} } })
      ).rejects.toMatchObject({ code: 'permission-denied' })
      expect(mockTargetUserDocGet).not.toHaveBeenCalled()
      expect(mockDeleteUserRun).not.toHaveBeenCalled()
    })

    it('returns not-found when admin deletes a user without an email', async () => {
      mockUsersDeleteDocGet.mockResolvedValueOnce({ data: () => ({ admin1: true }) })
      mockTargetUserDocGet.mockResolvedValueOnce({ data: () => ({}) })

      await expect(
        (deleteUser as any).run({ uid: 'other' }, { auth: { uid: 'admin1', token: {} } })
      ).rejects.toMatchObject({ code: 'not-found' })
      expect(mockDeleteUserRun).not.toHaveBeenCalled()
    })

    it('allows authorized admin to delete another user', async () => {
      mockUsersDeleteDocGet.mockResolvedValueOnce({ data: () => ({ admin1: true }) })
      mockTargetUserDocGet.mockResolvedValueOnce({ data: () => ({ email: 'other@example.com' }) })
      mockDeleteUserRun.mockResolvedValueOnce(undefined)

      await (deleteUser as any).run({ uid: 'other' }, { auth: { uid: 'admin1', token: {} } })
      expect(mockDeleteUserRun).toHaveBeenCalledWith({ uid: 'other', email: 'other@example.com' })
    })
  })

  it('sendMembershipRemindersCronJob invokes SendMembershipReminders', async () => {
    mockSendMembershipRemindersRun.mockResolvedValueOnce([])
    await (sendMembershipRemindersCronJob as any).run({})
    expect(SendMembershipReminders).toHaveBeenCalledWith(mockAdminApp)
    expect(mockSendMembershipRemindersRun).toHaveBeenCalledTimes(1)
  })
})
