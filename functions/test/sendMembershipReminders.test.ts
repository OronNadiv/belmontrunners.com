import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import SendMembershipReminders from '../src/sendMembershipReminders'

dayjs.extend(advancedFormat)

describe('SendMembershipReminders', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  it('sends reminders only to users expiring within 14 days who were not recently reminded', async () => {
    const expiringSoonNotReminded = dayjs().add(5, 'day').toISOString()
    const expiringSoonAlreadyReminded = dayjs().add(7, 'day').toISOString()
    const expiringLater = dayjs().add(30, 'day').toISOString()
    const expired = dayjs().subtract(3, 'day').toISOString()

    const users = [
      { id: 'u-remind', data: { displayName: 'Alice', membershipExpiresAt: expiringSoonNotReminded } },
      { id: 'u-already', data: { displayName: 'Bob', membershipExpiresAt: expiringSoonAlreadyReminded } },
      { id: 'u-later', data: { displayName: 'Carol', membershipExpiresAt: expiringLater } },
      { id: 'u-expired', data: { displayName: 'Dave', membershipExpiresAt: expired } },
      { id: 'u-never', data: { displayName: 'Eve' } }
    ]

    const mockMailAdd = jest.fn().mockResolvedValue({ id: 'mail-1' })

    interface MailQuery {
      where: jest.Mock
      get: jest.Mock
    }

    const makeMailQuery = (filters: Record<string, any> = {}): MailQuery => ({
      where: jest.fn((field: string, _op: string, value: any): MailQuery =>
        makeMailQuery({ ...filters, [field]: value })
      ),
      get: jest.fn().mockResolvedValue({
        empty: filters.toUids !== 'u-already'
      })
    })

    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        collection: jest.fn((name: string) => {
          if (name === 'users') {
            return {
              get: jest.fn().mockResolvedValue({
                forEach: (cb: (doc: any) => void) => {
                  users.forEach((u) => cb({ id: u.id, data: () => ({ ...u.data }) }))
                }
              })
            }
          }
          if (name === 'mail') {
            return {
              where: jest.fn((field: string, _op: string, value: any) =>
                makeMailQuery({ [field]: value })
              ),
              add: mockMailAdd
            }
          }
          throw new Error(`Unexpected collection: ${name}`)
        })
      }))
    }

    await SendMembershipReminders(mockAdmin)()

    expect(mockMailAdd).toHaveBeenCalledTimes(1)
    expect(mockMailAdd).toHaveBeenCalledWith({
      toUids: ['u-remind'],
      bcc: 'membership@belmontrunners.com',
      template: {
        name: 'membershipExpiresSoon',
        data: {
          displayName: 'Alice',
          expirationDate: dayjs(expiringSoonNotReminded).format('dddd, MMMM Do YYYY')
        }
      }
    })
  })
})
