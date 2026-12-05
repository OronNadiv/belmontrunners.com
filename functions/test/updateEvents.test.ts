import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import got from 'got'
import UpdateEvents from '../src/updateEvents'

dayjs.extend(utc)
dayjs.extend(timezone)

const CLUB_TIMEZONE = 'America/Los_Angeles'

const mockGotJson = jest.fn()

jest.mock('got', () => ({
  __esModule: true,
  default: {
    get: jest.fn(() => ({
      json: mockGotJson
    }))
  }
}))

const mockGotGet = got.get as jest.Mock

describe('UpdateEvents', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  const setup = () => {
    const mockEventsSet = jest.fn().mockResolvedValue(undefined)
    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        collection: jest.fn((name: string) => {
          expect(name).toBe('events')
          return {
            doc: jest.fn((id: string) => {
              expect(id).toBe('items')
              return { set: mockEventsSet }
            })
          }
        })
      }))
    }
    return {
      updateEvents: UpdateEvents(mockAdmin, 'owm-app-id', '5327684'),
      mockEventsSet
    }
  }

  const makeCsvRow = (d: dayjs.Dayjs, subject: string) =>
    `${d.year()},${d.month() + 1},${d.date()},${d.hour()},${d.minute()},FALSE,${subject},Run details,Twin Pines`

  it('filters past events, sorts upcoming events, interpolates weather, and saves to firestore', async () => {
    const past = dayjs().tz(CLUB_TIMEZONE).subtract(5, 'day').hour(8).minute(0).second(0)
    const event1 = dayjs().tz(CLUB_TIMEZONE).add(1, 'day').hour(9).minute(30).second(0)
    const event2 = dayjs().tz(CLUB_TIMEZONE).add(1, 'day').hour(12).minute(0).second(0)

    const csvText = [
      'year,month,day,hour,minute,is-special-event,subject,what,where',
      ',,,,,,,,',
      makeCsvRow(event2, 'Later Run'),
      makeCsvRow(past, 'Past Run'),
      makeCsvRow(event1, 'Early Run')
    ].join('\n')

    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      text: jest.fn().mockResolvedValueOnce(csvText)
    } as any)

    const t0 = event1.subtract(30, 'minute')
    const t1 = event1.add(30, 'minute')
    const tLast = event2.subtract(1, 'hour')

    mockGotJson.mockResolvedValueOnce({
      list: [
        {
          dt: t0.unix(),
          main: { temp: 60 },
          weather: [{ description: 'clear sky', icon: '01d' }],
          wind: { speed: 5 }
        },
        {
          dt: t1.unix(),
          main: { temp: 70 },
          weather: [{ description: 'few clouds', icon: '02d' }],
          wind: { speed: 7 }
        },
        {
          dt: tLast.unix(),
          main: { temp: 75 },
          weather: [{ description: 'sunny', icon: '01d' }],
          wind: { speed: 8 }
        }
      ]
    })

    const { updateEvents, mockEventsSet } = setup()
    await updateEvents()

    expect(mockGotGet).toHaveBeenCalledWith(
      'https://api.openweathermap.org/data/2.5/forecast',
      {
        searchParams: {
          id: '5327684',
          appid: 'owm-app-id',
          units: 'imperial'
        }
      }
    )

    expect(mockEventsSet).toHaveBeenCalledTimes(1)
    const savedEvents = mockEventsSet.mock.calls[0][0].values
    expect(savedEvents).toHaveLength(2)
    expect(savedEvents[0].subject).toBe('Early Run')
    expect(savedEvents[0].weather).toEqual({
      description: 'clear sky',
      icon: '01d',
      temp: 65,
      wind: 5
    })
    expect(savedEvents[1].subject).toBe('Later Run')
    expect(savedEvents[1].weather).toEqual({
      description: 'sunny',
      icon: '01d',
      temp: 75,
      wind: 8
    })
  })

  it('logs sanitized error and still saves events when OpenWeatherMap fails', async () => {
    const upcoming = dayjs().tz(CLUB_TIMEZONE).add(2, 'day').hour(8).minute(0).second(0)
    const csvText = [
      'year,month,day,hour,minute,is-special-event,subject,what,where',
      makeCsvRow(upcoming, 'Morning Run')
    ].join('\n')

    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      text: jest.fn().mockResolvedValueOnce(csvText)
    } as any)

    mockGotJson.mockRejectedValueOnce({
      response: { statusCode: 401 },
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })

    const { updateEvents, mockEventsSet } = setup()
    await updateEvents()

    expect(console.error).toHaveBeenCalledWith('while fetching weather.', {
      statusCode: 401,
      code: 'ERR_NON_2XX_3XX_RESPONSE'
    })
    expect(mockEventsSet).toHaveBeenCalledTimes(1)
    expect(mockEventsSet.mock.calls[0][0].values[0].weather).toBeUndefined()
  })

  it('skips firestore write when there are no upcoming events', async () => {
    const past = dayjs().tz(CLUB_TIMEZONE).subtract(10, 'day')
    const csvText = [
      'year,month,day,hour,minute,is-special-event,subject,what,where',
      makeCsvRow(past, 'Old Run')
    ].join('\n')

    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      text: jest.fn().mockResolvedValueOnce(csvText)
    } as any)
    mockGotJson.mockResolvedValueOnce({ list: [] })

    const { updateEvents, mockEventsSet } = setup()
    await updateEvents()

    expect(mockEventsSet).not.toHaveBeenCalled()
  })

  it('throws when spreadsheet fetch returns non-OK HTTP status', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 503
    } as any)

    const { updateEvents, mockEventsSet } = setup()
    await expect(updateEvents()).rejects.toThrow('Failed to fetch events spreadsheet: HTTP 503')
    expect(mockEventsSet).not.toHaveBeenCalled()
  })
})
