import React from 'react'
import { EVENTS_HASH, ROOT, SUBSCRIBE_HASH } from '../../urls'
import { Link } from 'react-router-dom'
import ImageGallery from 'react-image-gallery'
import _ from 'underscore'

const images = _.shuffle([
  {
    original: 'img/welcome/back2-fixed-307.jpg',
    originalWeight: 458
  },
  {
    original: 'img/welcome/back3-fixed-307.png',
    originalWeight: 458
  },
  {
    original: 'img/welcome/front1-fixed-307.jpg',
    originalWeight: 458
  },
  {
    original: 'img/welcome/front2-fixed-307.jpg',
    originalWeight: 458
  },
  {
    original: 'img/welcome/front3-fixed-307.jpg',
    originalWeight: 458
  },
  {
    original: 'img/welcome/front4-fixed-307.jpg',
    originalWeight: 458
  },
  {
    original: 'img/welcome/front5-fixed-307.jpg',
    originalWeight: 458
  }
])

function Welcome() {
  return (
    <section className="welcome_area p_120">
      <div className="container">
        <div className="welcome_inner row align-items-center">
          <div className="col-lg-5 col-12">
            <div className="welcome_img welcome_gallery_frame">
              <ImageGallery
                autoPlay
                items={images}
                showBullets
                showFullscreenButton={false}
                showNav={false}
                showPlayButton={false}
                showThumbnails={false}
              />
            </div>
          </div>
          <div className="col-lg-6 offset-lg-1">
            <div className="welcome_text">
              <span className="welcome_eyebrow">About the Club</span>
              <h3>Welcome to Belmont Runners</h3>
              <p>
                The Belmont Runners are a casual group of runners looking to
                build a community of friendly, active locals who enjoy fitness
                and the great outdoors. Join us for regular group events as we
                take advantage of our great local trails and roads.
              </p>
              <p>
                We welcome runners of any ability to join our{' '}
                <Link to={`${ROOT}${EVENTS_HASH}`}>events</Link>, which usually
                range between 5k to 10k.
              </p>
              <p>
                Our club offers multiple runs per week in various locations on
                the Peninsula. We also host special &ldquo;members only&rdquo;
                events throughout the year.
              </p>
              <p className="welcome_cta_note">
                Stay tuned for more information by{' '}
                <Link to={`${ROOT}${SUBSCRIBE_HASH}`}>signing up</Link> for our
                email updates!
              </p>
              <div className="welcome_highlights">
                <div className="welcome_highlight_pill">Multiple Weekly Runs</div>
                <div className="welcome_highlight_pill">5K–10K Routes</div>
                <div className="welcome_highlight_pill">All Paces Welcome</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Welcome
