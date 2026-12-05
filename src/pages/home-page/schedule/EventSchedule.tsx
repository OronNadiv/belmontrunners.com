import React, { useEffect, useState } from 'react'
import dayjs, { Dayjs } from 'dayjs'
import objectSupport from 'dayjs/plugin/objectSupport'
dayjs.extend(objectSupport)
import CalendarSelector from './CalendarSelector'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import CloseIcon from '@mui/icons-material/Close'
import DirectionsRunOutlinedIcon from '@mui/icons-material/DirectionsRunOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import StarOutlineIcon from '@mui/icons-material/StarOutline'
import WbSunnyRoundedIcon from '@mui/icons-material/WbSunnyRounded'
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded'
import WbCloudyRoundedIcon from '@mui/icons-material/WbCloudyRounded'
import NightsStayRoundedIcon from '@mui/icons-material/NightsStayRounded'
import CloudRoundedIcon from '@mui/icons-material/CloudRounded'
import CloudQueueRoundedIcon from '@mui/icons-material/CloudQueueRounded'
import WaterDropRoundedIcon from '@mui/icons-material/WaterDropRounded'
import ThunderstormRoundedIcon from '@mui/icons-material/ThunderstormRounded'
import AcUnitRoundedIcon from '@mui/icons-material/AcUnitRounded'
import DehazeRoundedIcon from '@mui/icons-material/DehazeRounded'
import { Box, Button, Chip, Skeleton, Typography } from '@mui/material'

import { firestore } from '../../../firebase'
import { doc, getDoc } from 'firebase/firestore'

import type { CSVEvent } from './types'
import { CITY_ID } from './constants'
import { eventImageLightboxSrc, eventImageSrc } from './utils'
import { getFacebookEventLink, getMapLink } from './links'
import {
  ActionLinksRow,
  BadgeRow,
  DateBadge,
  DateBadgeDay,
  DateBadgeDow,
  DateBadgeMonth,
  DateBadgeTime,
  EventCard,
  EventDetailsColumn,
  EventImageStripButton,
  EventImageStripImg,
  EventInfoLine,
  EventList,
  EventTitle,
  ImageLightboxCloseButton,
  ImageLightboxContent,
  ImageLightboxDialog,
  ImageLightboxImg,
  WeatherAside,
  WeatherDescText,
  WeatherMeta,
  WeatherPill,
  WeatherTempText
} from './styles'

const renderWeatherIcon = (icon?: string) => {
  switch (icon) {
    case '01d':
      return <WbSunnyRoundedIcon sx={{ fontSize: 24, color: '#f59e0b' }} aria-hidden="true" />
    case '01n':
      return <DarkModeRoundedIcon sx={{ fontSize: 22, color: '#6366f1' }} aria-hidden="true" />
    case '02d':
      return <WbCloudyRoundedIcon sx={{ fontSize: 24, color: '#64748b' }} aria-hidden="true" />
    case '02n':
      return <NightsStayRoundedIcon sx={{ fontSize: 22, color: '#6366f1' }} aria-hidden="true" />
    case '03d':
    case '03n':
    case '04d':
    case '04n':
      return <CloudRoundedIcon sx={{ fontSize: 24, color: '#64748b' }} aria-hidden="true" />
    case '09d':
    case '09n':
    case '10d':
    case '10n':
      return <WaterDropRoundedIcon sx={{ fontSize: 22, color: '#0ea5e9' }} aria-hidden="true" />
    case '11d':
    case '11n':
      return <ThunderstormRoundedIcon sx={{ fontSize: 24, color: '#6366f1' }} aria-hidden="true" />
    case '13d':
    case '13n':
      return <AcUnitRoundedIcon sx={{ fontSize: 22, color: '#38bdf8' }} aria-hidden="true" />
    case '50d':
    case '50n':
      return <DehazeRoundedIcon sx={{ fontSize: 22, color: '#64748b' }} aria-hidden="true" />
    default:
      return <CloudQueueRoundedIcon sx={{ fontSize: 24, color: '#64748b' }} aria-hidden="true" />
  }
}

function EventSchedule() {
  const [events, setEvents] = useState<CSVEvent[]>([])
  const [filteredEvents, setFilteredEvents] = useState<CSVEvent[]>([])
  const [daysAhead, setDaysAhead] = useState(15)
  const [loadMoreClicked, setLoadMoreClicked] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  const fetchEventsFromFirestore = async () => {
    const eventsRef = doc(firestore, 'events/items')
    const eventsDoc = await getDoc(eventsRef)
    return eventsDoc.data() as { values: CSVEvent[] } | undefined
  }

  useEffect(() => {
    ;(async function () {
      try {
        const payload = await fetchEventsFromFirestore()
        const list = (payload?.values ?? []).map((event: CSVEvent) => ({
          ...event,
          moment: dayjs(event)
        }))
        setEvents(list)
      } catch (err) {
        console.error('Failed to load events:', err)
      } finally {
        setIsLoading(false)
      }
    })()
  }, [])

  useEffect(() => {
    if (!events.length) {
      setFilteredEvents([])
      return
    }
    const startOfToday = dayjs().startOf('day')
    const res = events.filter((event: { moment: Dayjs }) => {
      return (
        !event.moment.isBefore(startOfToday) &&
        event.moment.isBefore(dayjs().add(daysAhead, 'day'))
      )
    })
    setFilteredEvents(res)
  }, [events, daysAhead])

  const closeLightbox = () => setLightbox(null)

  return (
    <section className="event_schedule_area pad_btm">
      <ImageLightboxDialog
        open={Boolean(lightbox)}
        onClose={closeLightbox}
        maxWidth="lg"
        fullWidth
      >
        <ImageLightboxContent>
          <ImageLightboxCloseButton
            type="button"
            onClick={closeLightbox}
            aria-label="Close enlarged image"
          >
            <CloseIcon />
          </ImageLightboxCloseButton>
          {lightbox && (
            <ImageLightboxImg
              src={lightbox.src}
              alt={lightbox.alt}
              referrerPolicy="no-referrer"
            />
          )}
        </ImageLightboxContent>
      </ImageLightboxDialog>
      <div className="container">
        <div className="main_title">
          <h2>Upcoming Events</h2>
          <p>Weekly group runs &amp; special club events across the Mid-Peninsula</p>
        </div>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
            mb: 2.5
          }}
        >
          <Typography
            variant="body2"
            sx={{ color: 'var(--br-muted, #64748b)', fontWeight: 500 }}
          >
            {isLoading
              ? 'Loading schedule...'
              : `Showing ${filteredEvents.length} upcoming ${filteredEvents.length === 1 ? 'event' : 'events'}`}
          </Typography>
          <CalendarSelector />
        </Box>

        <div className="event_schedule_inner">
          {isLoading ? (
            <EventList>
              {[0, 1, 2].map((item) => (
                <Box
                  key={item}
                  sx={{
                    p: 2.5,
                    borderRadius: '16px',
                    border: '1px solid var(--br-border, #e2e8f0)',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <Skeleton variant="text" width="35%" height={28} />
                  <Skeleton variant="text" width="70%" height={22} />
                  <Skeleton variant="text" width="55%" height={20} />
                </Box>
              ))}
            </EventList>
          ) : filteredEvents.length === 0 ? (
            <Box
              sx={{
                textAlign: 'center',
                py: 6,
                px: 3,
                borderRadius: '16px',
                border: '1px solid var(--br-border, #e2e8f0)',
                backgroundColor: 'var(--br-surface-subtle, #f8fafc)'
              }}
            >
              <Typography variant="h6" sx={{ mb: 1, color: 'var(--br-heading, #0f172a)' }}>
                No upcoming runs in this window
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)' }}>
                Subscribe to our weekly email or add the club calendar to stay updated on upcoming events.
              </Typography>
            </Box>
          ) : (
            <EventList>
              {filteredEvents.map((filteredEvent: CSVEvent, index) => {
                const imageSrc = eventImageSrc(filteredEvent)
                const lightboxSrc = eventImageLightboxSrc(filteredEvent)
                const eventImageAlt = `Image for ${filteredEvent.subject}`
                const isSpecial = filteredEvent['is-special-event'] === 'TRUE'
                const isMembersOnly = filteredEvent['is-members-only-event'] === 'TRUE'
                const openLightbox = () => {
                  if (lightboxSrc) {
                    setLightbox({ src: lightboxSrc, alt: eventImageAlt })
                  }
                }

                return (
                  <EventCard key={index}>
                    <DateBadge>
                      <DateBadgeDow>{filteredEvent.moment.format('ddd')}</DateBadgeDow>
                      <DateBadgeDay>{filteredEvent.moment.format('D')}</DateBadgeDay>
                      <DateBadgeMonth>{filteredEvent.moment.format('MMM')}</DateBadgeMonth>
                      <DateBadgeTime>{filteredEvent.moment.format('h:mm a')}</DateBadgeTime>
                    </DateBadge>

                    <EventDetailsColumn>
                      {(isSpecial || isMembersOnly) && (
                        <BadgeRow>
                          {isSpecial && (
                            <Chip
                              icon={<StarOutlineIcon sx={{ fontSize: 16 }} />}
                              label="Special Event"
                              size="small"
                              sx={{
                                height: 24,
                                fontSize: '0.72rem',
                                backgroundColor: '#fef2f2',
                                color: '#b91c1c',
                                border: '1px solid #fecaca',
                                fontWeight: 600,
                                '& .MuiChip-icon': { color: '#b91c1c' }
                              }}
                            />
                          )}
                          {isMembersOnly && (
                            <Chip
                              icon={<LockOutlinedIcon sx={{ fontSize: 15 }} />}
                              label="Members Only"
                              size="small"
                              sx={{
                                height: 24,
                                fontSize: '0.72rem',
                                backgroundColor: 'var(--br-primary-soft, #eef2ff)',
                                color: 'var(--br-primary-dark, #3730a3)',
                                border: '1px solid rgba(79, 70, 229, 0.2)',
                                fontWeight: 600,
                                '& .MuiChip-icon': { color: 'var(--br-primary, #4f46e5)' }
                              }}
                            />
                          )}
                        </BadgeRow>
                      )}

                      <EventTitle>
                        {filteredEvent.moment.format('dddd')} &middot; {filteredEvent.subject}
                      </EventTitle>

                      {filteredEvent.what && (
                        <EventInfoLine>
                          <DirectionsRunOutlinedIcon
                            sx={{ fontSize: 18, color: 'var(--br-primary, #4f46e5)', mt: '2px', flexShrink: 0 }}
                          />
                          <span>{filteredEvent.what}</span>
                        </EventInfoLine>
                      )}

                      {filteredEvent.where && (
                        <EventInfoLine>
                          <PlaceOutlinedIcon
                            sx={{ fontSize: 18, color: 'var(--br-muted, #64748b)', mt: '2px', flexShrink: 0 }}
                          />
                          <span>{filteredEvent.where}</span>
                        </EventInfoLine>
                      )}

                      {(filteredEvent['google-map-id'] || filteredEvent['facebook-event-id']) && (
                        <ActionLinksRow>
                          {filteredEvent['google-map-id'] &&
                            getMapLink(filteredEvent['google-map-id'])}
                          {filteredEvent['facebook-event-id'] &&
                            getFacebookEventLink(filteredEvent['facebook-event-id'])}
                        </ActionLinksRow>
                      )}
                    </EventDetailsColumn>

                    {imageSrc && lightboxSrc && (
                      <EventImageStripButton
                        type="button"
                        aria-label={`View larger image: ${filteredEvent.subject}`}
                        onClick={openLightbox}
                      >
                        <EventImageStripImg
                          src={imageSrc}
                          alt={eventImageAlt}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      </EventImageStripButton>
                    )}

                    {filteredEvent.weather && (
                      <WeatherAside>
                        <WeatherPill
                          target="_blank"
                          rel="noreferrer noopener"
                          href={`https://openweathermap.org/city/${CITY_ID}`}
                          aria-label={`Weather forecast: ${Math.round(filteredEvent.weather.temp)} degrees Fahrenheit, ${filteredEvent.weather.description}`}
                        >
                          {renderWeatherIcon(filteredEvent.weather.icon)}
                          <WeatherMeta>
                            <WeatherTempText>
                              {Math.round(filteredEvent.weather.temp)} °F
                            </WeatherTempText>
                            <WeatherDescText>
                              {filteredEvent.weather.description}
                            </WeatherDescText>
                          </WeatherMeta>
                        </WeatherPill>
                      </WeatherAside>
                    )}
                  </EventCard>
                )
              })}
            </EventList>
          )}
        </div>

        {loadMoreClicked <= 2 && filteredEvents.length < events.length && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3.5 }}>
            <Button
              variant="outlined"
              color="primary"
              endIcon={<ExpandMoreIcon />}
              onClick={() => {
                setLoadMoreClicked(loadMoreClicked + 1)
                setDaysAhead(daysAhead + 7)
              }}
              sx={{
                borderRadius: '9999px',
                px: 3,
                py: 1,
                textTransform: 'none',
                fontWeight: 600
              }}
            >
              Show more events
            </Button>
          </Box>
        )}
      </div>
    </section>
  )
}

export default EventSchedule
