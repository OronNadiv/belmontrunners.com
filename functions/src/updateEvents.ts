import { App } from 'firebase-admin/app'
import { getAdminFirestore } from './adminHelpers'
import dayjs, { Dayjs } from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import got from 'got'

dayjs.extend(isBetween)
dayjs.extend(utc)
dayjs.extend(timezone)

const CLUB_TIMEZONE = 'America/Los_Angeles'

const csv = require('csvtojson')

const SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1FZOB291KWLoutpr0s6VeK5EtvuiQ8uhe497nOmWoqPA/export?format=csv&usp=sharing'

interface Weather {
  icon: string
  description: string
  temp: number
  wind: number
}

interface CSVEvent {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  moment: Dayjs,
  'is-special-event': string,
  subject: string,
  what: string,
  where: string,
  'google-map-id'?: string
  'facebook-event-id'?: string
  'is-members-only-event'?: string
  'image-url'?: string
  weather: Weather
}

const pad2 = (value: number | string | undefined): string =>
  String(Number(value) || 0).padStart(2, '0')

const eventToDayjs = (event: CSVEvent): Dayjs => {
  const year = Number(event.year)
  const month = Number(event.month) + 1
  const day = Number(event.day)
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1900 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return dayjs(NaN)
  }
  const hour = Number(event.hour) || 0
  const minute = Number(event.minute) || 0
  return dayjs.tz(
    `${year}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:00`,
    CLUB_TIMEZONE
  )
}

interface RawWeather {
  dt: number
  main: {
    temp: number
  }
  weather: [
    {
      description: string
      icon: string
    }
  ]
  wind: {
    speed: number
  }
}

const getEvents = async (): Promise<CSVEvent[]> => {
  const response = await fetch(SPREADSHEET_URL)
  if (!response.ok) {
    throw new Error(`Failed to fetch events spreadsheet: HTTP ${response.status}`)
  }
  const csvText = await response.text()
  const rawEvents = await csv().fromString(csvText)

  return rawEvents
    .map((event: CSVEvent) => {
      event.month--
      return event
    })
    .filter((event: CSVEvent) => {
      const dayjsEvent = eventToDayjs(event)
      return (
        dayjsEvent.isValid() &&
        dayjsEvent.isAfter(dayjs().subtract(1, 'day'))
      )
    })
    .sort((a: CSVEvent, b: CSVEvent) => {
      const dayjsA = eventToDayjs(a)
      const dayjsB = eventToDayjs(b)
      return dayjsA.valueOf() - dayjsB.valueOf()
    })
}

const getRawWeather = async (appId: string, cityId: string): Promise<RawWeather[]> => {
  type OpenWeatherMapResponse = { list: RawWeather[] };
  const res = await got
    .get('https://api.openweathermap.org/data/2.5/forecast', {
      searchParams: {
        id: cityId,
        appid: appId,
        units: 'imperial'
      }
    })
    .json()
  const data = res as OpenWeatherMapResponse
  return data.list
}

const UpdateEvents = (admin: App, appId: string, cityId: string) => {
  const firestore = getAdminFirestore(admin)

  return async () => {
    const events = await getEvents()
    let rawWeather: RawWeather[] = []
    try {
      rawWeather = await getRawWeather(appId, cityId)
    } catch (err: any) {
      console.error('while fetching weather.', {
        statusCode: err && err.response ? err.response.statusCode : undefined,
        code: err ? err.code : undefined
      })
    }

    events.forEach((event: CSVEvent) => {
      rawWeather.find((currEntry: RawWeather, index: number) => {
        const currDT = dayjs.unix(currEntry.dt)
        const currTemp = currEntry.main.temp
        let nextDT
        let nextTemp
        const nextEntry: RawWeather = rawWeather[index + 1]
        if (nextEntry) {
          nextDT = dayjs.unix(nextEntry.dt)
          nextTemp = nextEntry.main.temp
        } else {
          nextDT = dayjs(currDT).add(3, 'hour')
          nextTemp = currTemp
        }
        const isInRange = eventToDayjs(event).isBetween(
          currDT,
          nextDT,
          undefined,
          '[)'
        )
        if (isInRange) {
          event.weather = {
            description: currEntry.weather[0].description,
            icon: currEntry.weather[0].icon,
            temp:
              currTemp +
              ((nextTemp - currTemp) / (nextDT.unix() - currDT.unix())) *
              (eventToDayjs(event).unix() - currDT.unix()),
            wind: currEntry.wind.speed
          }
          return true
        }
        return false
      })
    })
    if (!events.length) {
      return
    }

    await firestore.collection('events').doc('items').set({ values: events })
  }
}

export default UpdateEvents
