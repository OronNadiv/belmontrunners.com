import React, { useEffect, useState } from 'react'
import * as EmailValidator from 'email-validator'
import { httpsCallable } from 'firebase/functions'
import { Alert, AlertColor, Box, IconButton, Snackbar, Typography } from '@mui/material'
import { Close as CloseIcon, MailOutline as MailOutlineIcon } from '@mui/icons-material'
import { functions, auth } from '../../firebase'
import { RecaptchaVerifier } from 'firebase/auth'

const DEFAULT_PLACE_HOLDER = 'Your email address'

const SEVERITY_MAP: Record<string, AlertColor> = {
  'alert-success': 'success',
  'alert-warning': 'warning',
  'alert-danger': 'error',
  'alert-info': 'info'
}

const Subscribe = () => {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [messageLevel, setMessageLevel] = useState('')
  const [placeholder, setPlaceholder] = useState(DEFAULT_PLACE_HOLDER)
  const [recaptchaWidgetId, setRecaptchaWidgetId] = useState<number>()
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier>()
  const [captchaFailed, setCaptchaFailed] = useState(false)
  const [notRobot, setNotRobot] = useState(true) // NOTE: setting to true disables the captcha verification.

  useEffect(() => {
    ;(async function() {
      if (!isSubmitting || !notRobot) {
        return
      }

      // we are submitting and we are not a robot.

      if (!email || !email.trim()) {
        console.warn('email is empty.')
        setMessage('Please enter a valid email address.')
        setMessageLevel('alert-warning')
        setIsSubmitting(false)
        return
      }
      if (!EmailValidator.validate(email)) {
        console.warn('email is invalid.')
        setMessage(
          'You have entered an invalid e-mail address. Please try again.'
        )
        setMessageLevel('alert-warning')
        setIsSubmitting(false)
        return
      }

      setMessage('Submitting...')
      setMessageLevel('alert-info')
      try {
        const res = await window.fetch('https://www.oronnadiv.com/contact', {
          method: 'POST',
          body: JSON.stringify({
            name: email,
            email: email,
            subject: 'Subscription request',
            comments: `Please subscribe me to the weekly emails from the Belmont Runners club.
My email address is: ${email}`
          }),
          headers: {'Content-Type': 'application/json'}
        })
        if (!res.ok){
          throw new Error(`response from /contact is not valid. res: ${res}`);
        }
        const addContact = httpsCallable(functions, 'addContact')

        console.log('calling addContact')
        const response = await addContact({ email })
        console.log('addContact.response:', response)

        setEmail('')
        setMessage('Subscription complete successfully.')
        setMessageLevel('alert-success')

        setTimeout(() => {
          setMessage('')
          setMessageLevel('')
        }, 5000)
      } catch (error) {
        console.error(error)
        console.error('error response:', error)
        setMessage('Oops, something went wrong.  Please try again later.')
        setMessageLevel('alert-danger')
      } finally {
        setIsSubmitting(false)
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSubmitting, notRobot])

  const [recaptcha, setRecaptcha] = useState<HTMLButtonElement | null>(null)
  useEffect(() => {
    const unsubscribe = () => {
      console.log('unsubscribe called.')
      if (recaptchaVerifier) {
        recaptchaVerifier.clear()
        setRecaptchaVerifier(undefined)
      }
      setRecaptchaWidgetId(undefined)
    }
    if (!recaptcha || !!recaptchaWidgetId || notRobot) {
      console.log(
        'Not registering captcha.',
        '!recaptcha:',
        !recaptcha,
        '!!window.recaptchaWidgetId:',
        !!recaptchaWidgetId,
        'notRobot:',
        notRobot
      )
      return
    }
    console.log(
      'Registering recaptcha.',
      '!recaptcha:',
      !recaptcha,
      '!!recaptchaWidgetId:',
      !!recaptchaWidgetId,
      'notRobot:',
      notRobot
    )

    const tempRecaptchaVerifier = new RecaptchaVerifier(recaptcha, {
      size: 'invisible',
      callback: (response: any) => {
        console.log('captcha succeeded.', response)
        setNotRobot(true)
      },
      'expired-callback': () => {
        console.log('captcha failed.')
        setCaptchaFailed(true)
      }
    }, auth)
    setRecaptchaVerifier(tempRecaptchaVerifier)
    return unsubscribe
  }, [recaptcha, notRobot, recaptchaWidgetId, recaptchaVerifier])

  useEffect(() => {
    recaptchaVerifier && recaptchaVerifier.render()
      .then((widgetId: number) => {
        setRecaptchaWidgetId(widgetId)
      })
  }, [recaptchaVerifier])

  const alertSeverity: AlertColor = SEVERITY_MAP[messageLevel] || 'info'

  return (
    <section className="subscribe_area pad_btm">
      <div className="container">
        <Box
          sx={{
            maxWidth: 760,
            mx: 'auto',
            px: { xs: 2.5, sm: 5 },
            py: { xs: 4, sm: 5.5 },
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 100%)',
            border: '1px solid #e0e7ff',
            textAlign: 'center'
          }}
        >
          <Box
            sx={{
              width: 48,
              height: 48,
              mx: 'auto',
              mb: 2,
              borderRadius: '14px',
              backgroundColor: '#ffffff',
              border: '1px solid #e0e7ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--br-primary, #4f46e5)',
              boxShadow: '0 4px 12px -4px rgba(79, 70, 229, 0.2)'
            }}
          >
            <MailOutlineIcon />
          </Box>
          <Typography
            component="h2"
            sx={{
              fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
              fontSize: { xs: '1.6rem', sm: '2rem' },
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--br-heading, #0f172a)',
              mb: 1
            }}
          >
            Weekly email
          </Typography>
          <Typography
            sx={{
              color: 'var(--br-muted, #64748b)',
              fontSize: '1rem',
              mb: 3.5,
              maxWidth: 460,
              mx: 'auto'
            }}
          >
            Get updates about weekly group runs, special routes, and club events.
          </Typography>

          <div id="mc_embed_signup">
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                justifyContent: 'center',
                maxWidth: 480,
                mx: 'auto'
              }}
            >
              <input
                name="EMAIL"
                aria-label="Email address for weekly updates"
                placeholder={placeholder}
                onFocus={() => setPlaceholder('')}
                onBlur={() => setPlaceholder(DEFAULT_PLACE_HOLDER)}
                required
                type="email"
                onChange={event => setEmail(event.target.value)}
                value={email}
                className="subscribe_modern_input"
              />
              <button
                className="subscribe_modern_btn"
                disabled={isSubmitting}
                ref={ref => setRecaptcha(ref)}
                onClick={e => {
                  e && e.preventDefault()
                  setIsSubmitting(true)
                }}
              >
                {isSubmitting ? 'Subscribing...' : 'Subscribe'}
              </button>
            </Box>
            {message && (
              <Alert
                severity={alertSeverity}
                sx={{
                  mt: 2.5,
                  maxWidth: 480,
                  mx: 'auto',
                  borderRadius: '12px',
                  textAlign: 'left'
                }}
              >
                {message}
              </Alert>
            )}
          </div>
        </Box>
      </div>
      {captchaFailed && (
        <Snackbar
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'center'
          }}
          open
          autoHideDuration={6000}
          onClose={() => {
            console.log('onClose')
            setCaptchaFailed(false)
          }}
          message={'Submission failed.'}
          action={[
            <IconButton
              key="close"
              aria-label="Close"
              color="inherit"
              onClick={() => {
                console.log('onClick')
                setCaptchaFailed(false)
              }}
            >
              <CloseIcon />
            </IconButton>
          ]}
        />
      )}
    </section>
  )
}

export default Subscribe
