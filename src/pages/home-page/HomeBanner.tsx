import React from 'react'
import { Link } from 'react-router-dom'
import { EVENTS_HASH, JOIN, ROOT } from '../../urls'

function HomeBanner() {
  return (
    <section className="home_banner_area">
      <div className="banner_inner">
        <div className="container">
          <div className="banner_content">
            <span className="banner_eyebrow">Mid-Peninsula Running Club</span>
            <h1>Belmont Runners</h1>
            <p>
              Running club for Belmont, San Carlos, San Mateo, Redwood City, and
              the surrounding area
            </p>
            <div className="banner_actions">
              <Link to={`${ROOT}${EVENTS_HASH}`} className="hero_btn hero_btn_primary">
                See Upcoming Runs
              </Link>
              <Link to={JOIN} className="hero_btn hero_btn_secondary">
                Join the Club
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default HomeBanner
