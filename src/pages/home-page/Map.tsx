import React from 'react'
import { APIProvider, Map as GoogleMap, Marker } from '@vis.gl/react-google-maps'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'

const MAP_CENTER = { lat: 37.5214784, lng: -122.26 }

if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
  console.error('Missing VITE_GOOGLE_MAPS_API_KEY')
}

function MapComponent() {
  return (
    <section className="home_map_area">
      <div id="mapBox2" className="mapBox2">
        <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'KEY_NOT_FOUND'}>
          <GoogleMap
            defaultCenter={MAP_CENTER}
            defaultZoom={14}
            scrollwheel={false}
            mapTypeControl={false}
            scaleControl={false}
            gestureHandling="none"
            streetViewControl={false}
            zoomControl={false}
            fullscreenControl={false}
            style={{ width: '100%', height: '400px' }}
          >
            <Marker position={MAP_CENTER} title="Belmont Runners" />
          </GoogleMap>
        </APIProvider>
      </div>

      <div className="home_details">
        <div className="container">
          <div className="box_home_details">
            <h3 className="contact_card_title">Get in Touch</h3>
            <div className="contact_card_row">
              <div className="contact_card_icon">
                <EmailOutlinedIcon fontSize="small" />
              </div>
              <div>
                <h4>
                  <a
                    href="mailto:info@belmontrunners.com"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    info@belmontrunners.com
                  </a>
                </h4>
                <p>Send us your question anytime!</p>
              </div>
            </div>
            <div className="contact_card_row">
              <div className="contact_card_icon">
                <PlaceOutlinedIcon fontSize="small" />
              </div>
              <div>
                <h4>Belmont &amp; Mid-Peninsula, CA</h4>
                <p>Weekly runs across local trails and roads</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default MapComponent
