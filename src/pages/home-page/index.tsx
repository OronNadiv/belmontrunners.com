import React, { useEffect } from 'react'
import HomeBanner from './HomeBanner'
import Welcome from './Welcome'
import EventSchedule from './schedule/EventSchedule'
import Subscribe from './Subscribe'
import Map from './Map'
import Notifications from './Notifications'
import { Element, scroller } from 'react-scroll'
import { useLocation } from 'react-router-dom'
import { IRedisState } from '../../entities/User'
import { connect } from 'react-redux'
import * as PropTypes from 'prop-types'
import {EVENTS_HASH, SUBSCRIBE_HASH} from '../../urls';

interface Props {
  isCurrentUserLoaded: boolean
}

function Home({ isCurrentUserLoaded }: Props) {
  const { hash, key } = useLocation()

  useEffect(() => {
    if (!hash || !isCurrentUserLoaded) {
      return
    }
    const hashLowerCase = hash.toLowerCase()
    if (hashLowerCase !== EVENTS_HASH && hashLowerCase !== SUBSCRIBE_HASH) {
      return
    }
    const frameId = window.requestAnimationFrame(() => {
      scroller.scrollTo(hashLowerCase.slice(1), {
        duration: 500,
        smooth: true,
        offset: -120
      })
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [isCurrentUserLoaded, hash, key])

  return (
    <div>
      <HomeBanner />
      <Welcome />
      <Element name="events">
        <div>
          <EventSchedule />
        </div>
      </Element>
      <Element name="subscribe">
        <div>
          <Subscribe />
        </div>
      </Element>
      <Map />
      <Notifications />
    </div>
  )
}


Home.propTypes = {
  isCurrentUserLoaded: PropTypes.bool.isRequired
}

const mapStateToProps = ({ currentUser: { isCurrentUserLoaded } }: IRedisState) => {
  return {
    isCurrentUserLoaded
  }
}

export default connect(mapStateToProps)(Home)
