import React from 'react'
import { Link } from 'react-router-dom'
import { ABOUT_US, FAQ, JOIN, ROOT, SCHEDULE } from '../urls'

function Footer() {
  return (
    <footer className="footer-area">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to={ROOT} className="footer-brand-name">
              Belmont Runners
            </Link>
            <p className="footer-tagline">
              Friendly local group runs across Belmont, San Carlos, San Mateo &amp; Redwood City.
            </p>
          </div>

          <nav className="footer-links" aria-label="Footer navigation">
            <Link to={SCHEDULE}>Schedule</Link>
            <Link to={ABOUT_US}>About Us</Link>
            <Link to={FAQ}>FAQ</Link>
            <Link to={JOIN}>Join Us</Link>
          </nav>

          <div className="footer-social">
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.facebook.com/belmontrunnersclub/"
              aria-label="Belmont Runners on Facebook"
            >
              <i className="fab fa-facebook-f" />
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.instagram.com/belmontrunners/"
              aria-label="Belmont Runners on Instagram"
            >
              <i className="fab fa-instagram" />
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.strava.com/clubs/505246"
              aria-label="Belmont Runners on Strava"
            >
              <i className="fab fa-strava" />
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-text">
            Belmont Runners &middot; 501(c)(4) Non-Profit Running Club
          </p>
          <p className="footer-text">
            Built with{' '}
            <i className="fas fa-heart" aria-hidden="true" style={{ color: '#f43f5e' }} />{' '}
            by{' '}
            <a
              href="https://www.oronnadiv.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Oron Nadiv
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
