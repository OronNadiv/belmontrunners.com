import Event from './Event'
import ical from 'ical-generator'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
dayjs.extend(utc)
dayjs.extend(timezone)

const csv = require('csvtojson')
const ICAL_LINK = 'https://www.belmontrunners.com/public/basic.ical'
const SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1FZOB291KWLoutpr0s6VeK5EtvuiQ8uhe497nOmWoqPA/export?format=csv&usp=sharing'

interface GetDescriptionParams {
  description: string
  facebookEventId?: string
  googleMapId?: string
  imageUrl?: string
}

interface EventEX extends Event {
  moment: any
}

const getDescription = ({ description, facebookEventId, googleMapId, imageUrl }: GetDescriptionParams) => {
  let facebookEvent
  let googleMap
  let imageLine
  if (facebookEventId) {
    facebookEvent = `

Facebook event: https://www.facebook.com/events/${facebookEventId}`
  }
  if (googleMapId) {
    googleMap = `

Meeting point: https://maps.app.goo.gl/${googleMapId}`
  }
  if (imageUrl?.trim()) {
    imageLine = `

Image: ${imageUrl.trim()}`
  }
  return `${description}${facebookEvent || ''}${googleMap || ''}${imageLine || ''}`
}

const GenerateICal = () =>
  async () => {
    try {
      const cal = ical({
        url: ICAL_LINK,
        prodId: { company: 'Belmont Runners', product: 'public-iCal' },
        name: 'Belmont Runners Calendar',
        timezone: 'America/Los_Angeles'
      })

      const response = await fetch(SPREADSHEET_URL)
      if (!response.ok) {
        throw new Error(`Failed to fetch events spreadsheet: HTTP ${response.status}`)
      }
      const csvText = await response.text()
      const events: EventEX[] = await csv().fromString(csvText)
      events
        .filter(event => event.year && event.month && event.day)
        .map(event => {
          event.month--
          event.moment = dayjs.tz(new Date(event.year, event.month, event.day, event.hour || 0, event.minute || 0), 'America/Los_Angeles')
          return event
        })
        .filter(event => event.moment.isValid())
        .sort((a: EventEX, b: EventEX) => {
          return a.moment.valueOf() - b.moment.valueOf()
        })
        .forEach(event => {
          const isMembersOnly = event['is-members-only-event'] === 'TRUE'
          cal.createEvent({
            start: event.moment.toDate(),
            end: dayjs(event.moment).add(2, 'hours').toDate(),
            summary: (isMembersOnly ? '[MEMBERS ONLY] ' : '') + event.subject,
            location: event.where,
            description: getDescription({
              description: event.what,
              facebookEventId: event['facebook-event-id'],
              googleMapId: event['google-map-id'],
              imageUrl: event['image-url']
            })
          })
        })

      return cal.toString()
    } catch (err) {
      console.error(err)
      throw err
    }
  }

export default GenerateICal
