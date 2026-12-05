import React, { useEffect, useRef, useState } from 'react'
import * as EmailValidator from 'email-validator'
import { FirebaseError } from 'firebase/app'
import { httpsCallable } from 'firebase/functions'
import { Alert, AlertColor, Box, IconButton, Snackbar, Typography } from '@mui/material'
import { Close as CloseIcon, MailOutline as MailOutlineIcon } from '@mui/icons-material'
import { functions, auth } from '../../firebase'
import { RecaptchaVerifier } from 'firebase/auth'

interface SubscribeStatus {
  message: string
  severity: AlertColor
}

const Subscribe = () => {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [status, setStatus] = useState<SubscribeStatus | null>(null)
  const [recaptchaWidgetId, setRecaptchaWidgetId] = useState<number>()
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier>()
  const [captchaFailed, setCaptchaFailed] = useState(false)
  const [notRobot, setNotRobot] = useState(true) // NOTE: setting to true disables the captcha verification.
  const clearMessageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (clearMessageTimerRef.current) {
        clearTimeout(clearMessageTimerRef.current)
      }
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isSubmitting || !notRobot) {
      return
    }

    if (clearMessageTimerRef.current) {
      clearTimeout(clearMessageTimerRef.current)
      clearMessageTimerRef.current = null
    }

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setStatus({
        message: 'Please enter a valid email address.',
        severity: 'warning'
      })
      return
    }
    if (!EmailValidator.validate(trimmedEmail)) {
      setStatus({
        message: 'You have entered an invalid e-mail address. Please try again.',
        severity: 'warning'
      })
      return
    }

    setIsSubmitting(true)
    setStatus({ message: 'Submitting...', severity: 'info' })
    try {
      const addContact = httpsCallable(functions, 'addContact')
      await addContact({ email: trimmedEmail })

      setEmail('')
      setStatus({
        message: 'Subscription complete successfully.',
        severity: 'success'
      })

      clearMessageTimerRef.current = setTimeout(() => {
        setStatus(null)
        clearMessageTimerRef.current = null
      }, 5000)
    } catch (error) {
      console.error('Failed to subscribe:', error)
      const isActionableError =
        error instanceof FirebaseError &&
        (error.code === 'functions/resource-exhausted' ||
          error.code === 'functions/invalid-argument')
      setStatus({
        message: isActionableError
          ? error.message
          : 'Oops, something went wrong. Please try again later.',
        severity: 'error'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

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

          <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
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
              placeholder="Your email address"
              autoComplete="email"
              required
              type="email"
              onChange={event => setEmail(event.target.value)}
              value={email}
              className="subscribe_modern_input"
            />
            <button
              type="submit"
              className="subscribe_modern_btn"
              disabled={isSubmitting}
              ref={ref => setRecaptcha(ref)}
            >
              {isSubmitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </Box>
          {status && (
            <Alert
              severity={status.severity}
              sx={{
                mt: 2.5,
                maxWidth: 480,
                mx: 'auto',
                borderRadius: '12px',
                textAlign: 'left'
              }}
            >
              {status.message}
            </Alert>
          )}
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
            setCaptchaFailed(false)
          }}
          message={'Submission failed.'}
          action={[
            <IconButton
              key="close"
              aria-label="Close"
              color="inherit"
              onClick={() => {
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
