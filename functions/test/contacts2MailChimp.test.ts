import md5 from 'md5'
import got from 'got'
import Contacts2MailChimp from '../src/contacts2MailChimp'

jest.mock('got', () => ({
  __esModule: true,
  default: {
    put: jest.fn()
  }
}))

const mockGotPut = got.put as jest.Mock

describe('Contacts2MailChimp', () => {
  const apiKey = 'test-mailchimp-secret-key'
  const expectedAuth = `Basic ${Buffer.from(`username:${apiKey}`).toString('base64')}`

  const makeAdmin = (docData: any) =>
    ({
      firestore: jest.fn(() => ({
        doc: jest.fn((path: string) => {
          expect(path).toBe('subscribers/items')
          return {
            get: jest.fn().mockResolvedValue({ data: () => docData })
          }
        })
      }))
    }) as any

  beforeEach(() => {
    jest.spyOn(console, 'info').mockImplementation(() => {})
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('returns early when subscribers/items is missing or values is not an array', async () => {
    await Contacts2MailChimp(makeAdmin(undefined), apiKey)()
    await Contacts2MailChimp(makeAdmin({ values: 'not-an-array' }), apiKey)()

    expect(mockGotPut).not.toHaveBeenCalled()
  })

  it('syncs valid contacts with Basic auth, MD5 email hash, merge fields, and opt-in status', async () => {
    mockGotPut.mockResolvedValue({})
    const admin = makeAdmin({
      values: [
        { uid: 'u1', email: ' Alice@Example.com ', displayName: 'Alice Runner' },
        { email: 'bob@example.com' },
        { email: '   ' },
        { email: null }
      ]
    })

    await Contacts2MailChimp(admin, apiKey)()

    expect(mockGotPut).toHaveBeenCalledTimes(2)
    expect(mockGotPut).toHaveBeenNthCalledWith(
      1,
      `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5('alice@example.com')}`,
      {
        headers: { Authorization: expectedAuth },
        json: {
          email_address: 'Alice@Example.com',
          status_if_new: 'subscribed',
          merge_fields: { FNAME: 'Alice', LNAME: 'Runner' }
        }
      }
    )
    expect(mockGotPut).toHaveBeenNthCalledWith(
      2,
      `https://us3.api.mailchimp.com/3.0/lists/7cffd16da0/members/${md5('bob@example.com')}`,
      {
        headers: { Authorization: expectedAuth },
        json: {
          email_address: 'bob@example.com',
          status_if_new: 'pending',
          merge_fields: undefined
        }
      }
    )
  })

  it('logs sanitized error and continues syncing remaining contacts when MailChimp returns an error', async () => {
    mockGotPut
      .mockRejectedValueOnce({ response: { statusCode: 400 }, code: 'ERR_NON_2XX_3XX_RESPONSE' })
      .mockResolvedValueOnce({})

    const admin = makeAdmin({
      values: [
        { uid: 'u1', email: 'bad@example.com' },
        { uid: 'u2', email: 'good@example.com' }
      ]
    })

    await Contacts2MailChimp(admin, apiKey)()

    expect(mockGotPut).toHaveBeenCalledTimes(2)
    expect(console.error).toHaveBeenCalledWith('error PUT:', {
      statusCode: 400,
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })
  })
})
