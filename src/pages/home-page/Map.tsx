import React, { useCallback, useState } from 'react'
import { APIProvider, Map as GoogleMap } from '@vis.gl/react-google-maps'
import { getToken } from 'firebase/app-check'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import { appCheck } from '../../firebase'

const MAP_CENTER = { lat: 37.5214784, lng: -122.26 }

if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
  console.error('Missing VITE_GOOGLE_MAPS_API_KEY')
}

function MapComponent() {
  const [mapsReady, setMapsReady] = useState(false)

  const handleApiLoad = useCallback(() => {
    const mapsSettings = (
      window as unknown as {
        google?: {
          maps?: {
            Settings?: {
              getInstance: () => {
                fetchAppCheckToken?: () => Promise<{ token: string }>
              }
            }
          }
        }
      }
    ).google?.maps?.Settings?.getInstance()

    if (mapsSettings && appCheck) {
      mapsSettings.fetchAppCheckToken = async () => {
        const { token } = await getToken(appCheck, false)
        return { token }
      }
    }
    setMapsReady(true)
  }, [])

  return (
    <section className="home_map_area">
      <div id="mapBox2" className="mapBox2">
        <APIProvider
          apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'KEY_NOT_FOUND'}
          onLoad={handleApiLoad}
        >
          {mapsReady && (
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
            />
          )}
        </APIProvider>
      </div>

      <div className="home_details">
        <div className="container">
          <div className="box_home_details">
            <span className="contact_card_eyebrow">Contact Us</span>
            <h3 className="contact_card_title">Get in Touch</h3>
            <p className="contact_card_desc">
              Questions about runs, routes, or membership? Reach out anytime.
            </p>
            <a
              className="contact_email_btn"
              href="mailto:info@belmontrunners.com"
              target="_blank"
              rel="noreferrer noopener"
            >
              <EmailOutlinedIcon fontSize="small" />
              <span>info@belmontrunners.com</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default MapComponent
