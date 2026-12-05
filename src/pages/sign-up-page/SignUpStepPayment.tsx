import { functions } from '../../firebase'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import SignUpStepperButton from './SignUpStepperButton'
import * as PropTypes from 'prop-types'
import LoggedInState from '../../components/HOC/LoggedInState'
import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
dayjs.extend(advancedFormat)
import { ROOT } from '../../urls'
import { connect } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import UpdateUserData from '../../components/HOC/UpdateUserData'
import { animateScroll } from 'react-scroll'
import { compose } from 'underscore'
import calc from '../../utilities/membershipUtils'
import { IRedisState, IUser } from '../../entities/User'
import { IUpdateUserData } from '../../reducers/currentUser'
import { User } from '../../../functions/src/User'
import { FunctionsError, httpsCallable } from 'firebase/functions'
import { Alert, Box, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'

const MEMBERSHIP_FEE = 20

interface Props {
  firebaseUser: User
  needToPay: boolean
  totalAmount: number
  isLast: boolean
  onNextClicked: () => void
  membershipExpiresAt?: string
  updateUserData: IUpdateUserData
}

function SignUpStepPayment({
                             firebaseUser: { displayName, uid, email },
                             isLast,
                             needToPay,
                             totalAmount,
                             membershipExpiresAt,
                             onNextClicked,
                             updateUserData
                           }: Props) {
  const navigate = useNavigate()
  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [])

  const [errorMessage, setErrorMessage] = useState<string>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmationNumber, setConfirmationNumber] = useState('')
  const [checkoutMounted, setCheckoutMounted] = useState(false)
  const checkoutRef = useRef<any>(null)
  const checkoutContainerRef = useRef<HTMLDivElement>(null)

  // Clean up embedded checkout on unmount
  useEffect(() => {
    return () => {
      if (checkoutRef.current) {
        checkoutRef.current.destroy()
      }
    }
  }, [])

  // Handle return from embedded checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    if (!sessionId) return

    // Clean URL
    window.history.replaceState({}, '', window.location.pathname)

    ;(async function () {
      setIsSubmitting(true)
      try {
        const confirmFn = httpsCallable(functions, 'confirmCheckoutSession')
        const response = await confirmFn({
          sessionId
        })
        const data = response.data as { confirmationNumber: string }
        setConfirmationNumber(data.confirmationNumber)
      } catch (error) {
        console.warn('Error confirming checkout session:', error)
        const funcError = error as FunctionsError
        if (funcError.message) {
          setErrorMessage(funcError.message)
        } else {
          setErrorMessage(
            'Your payment was processed successfully, but we encountered an error updating your membership. ' +
            'Please contact membership@belmontrunners.com and we will resolve this promptly.'
          )
        }
      } finally {
        setIsSubmitting(false)
      }
    })()
  }, [])

  // Refresh user data after confirmation
  useEffect(() => {
    if (!confirmationNumber) return
    ;(async function () {
      await updateUserData({}, { merge: true })
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmationNumber])

  const handleStartCheckout = useCallback(async () => {
    if (checkoutMounted) return
    setIsSubmitting(true)
    setErrorMessage(undefined)

    try {
      const createSessionFn = httpsCallable(functions, 'createCheckoutSession')
      const response = await createSessionFn({
        description: `Annual membership for Belmont Runners. name: ${displayName} email: ${email} uid: ${uid}`,
        returnUrl: `${window.origin}/join?session_id={CHECKOUT_SESSION_ID}`,
        customerEmail: email
      })
      const data = response.data as { clientSecret: string }

      const stripe = await loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY)
      if (!stripe) {
        setErrorMessage('Failed to load Stripe. Please refresh and try again.')
        return
      }

      const checkout = await stripe.initEmbeddedCheckout({
        clientSecret: data.clientSecret,
      })
      checkoutRef.current = checkout

      if (checkoutContainerRef.current) {
        checkout.mount(checkoutContainerRef.current)
        setCheckoutMounted(true)
      }
    } catch (error) {
      console.warn('Error creating checkout session:', error)
      const funcError = error as FunctionsError
      if (funcError.message) {
        try {
          const parsed = JSON.parse(funcError.message)
          setErrorMessage(parsed.message || parsed.code || 'Failed to start payment.')
        } catch {
          setErrorMessage(funcError.message)
        }
      } else {
        setErrorMessage('Failed to start payment. Please try again.')
      }
    } finally {
      if (!checkoutMounted) {
        setIsSubmitting(false)
      }
    }
  }, [checkoutMounted, displayName, email, uid])

  const getBody = () => {
    if (confirmationNumber) {
      return (
        <Alert severity="success" sx={{ mt: 3, borderRadius: '12px' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Membership confirmed!
          </Typography>
          <Typography variant="body2">
            Confirmation: {confirmationNumber.substring(3)}
          </Typography>
        </Alert>
      )
    }

    if (!needToPay) {
      return (
        <Alert severity="success" sx={{ mt: 3, borderRadius: '12px' }}>
          Your membership expires on{' '}
          {dayjs(membershipExpiresAt).format('MMMM Do YYYY')}. You can renew it
          after{' '}
          {dayjs(membershipExpiresAt)
            .subtract(1, 'month')
            .format('MMMM Do YYYY')}
          .
        </Alert>
      )
    }

    // need to pay
    return (
      <>
        {!checkoutMounted && (
          <Box
            sx={{
              mt: 3,
              p: 2.5,
              borderRadius: '12px',
              backgroundColor: 'var(--br-primary-soft, #eef2ff)',
              border: '1px solid #e0e7ff',
              textAlign: 'center'
            }}
          >
            <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)', fontWeight: 500 }}>
              Annual Membership Fee: ${MEMBERSHIP_FEE}
            </Typography>
            <Typography
              variant="h5"
              sx={{
                mt: 0.5,
                fontWeight: 700,
                color: 'var(--br-heading, #0f172a)'
              }}
            >
              Total: ${totalAmount > 0 ? totalAmount : ''}
            </Typography>
            {membershipExpiresAt && (
              <Typography variant="body2" sx={{ mt: 1, color: '#15803d', fontWeight: 500 }}>
                {dayjs(membershipExpiresAt).isAfter(dayjs())
                  ? `Your current membership expires on ${dayjs(membershipExpiresAt).format(
                      'MMMM Do YYYY'
                    )}`
                  : `Your membership expired on ${dayjs(membershipExpiresAt).format(
                      'MMMM Do YYYY'
                    )}`}
              </Typography>
            )}
          </Box>
        )}
        <div ref={checkoutContainerRef} className="mt-3" />
        {errorMessage && (
          <Alert severity="error" sx={{ mt: 2, borderRadius: '10px' }}>
            {errorMessage}
          </Alert>
        )}
      </>
    )
  }

  const handleClose = () => {
    navigate(ROOT)
  }

  function handleNextClicked() {
    if (confirmationNumber || !needToPay) {
      onNextClicked()
    } else {
      handleStartCheckout()
    }
  }

  const benefits: React.ReactNode[] = [
    'Training at group runs and walks',
    'Free or discounted workshops, clinics, and classes',
    'Discounted entry to other local races',
    'Membership with the Road Runners Club of America',
    'Liability insurance coverage',
    'Social events with fun, active local runners and walkers',
    <>
      10% discount at{' '}
      <a target="_blank" rel="noopener noreferrer" href="https://arunnersmind.com">
        A Runner&apos;s Mind
      </a>
    </>
  ]

  return (
    <Box sx={{ mt: 3 }}>
      <Typography
        variant="subtitle1"
        sx={{ fontWeight: 700, color: 'var(--br-heading, #0f172a)', mb: 1.5 }}
      >
        Benefits of being part of Belmont Runners
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          p: 0,
          m: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 1
        }}
      >
        {benefits.map((benefit, idx) => (
          <Box
            component="li"
            key={idx}
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 1,
              fontSize: '0.92rem',
              color: 'var(--br-text, #334155)'
            }}
          >
            <CheckCircleOutlineIcon
              sx={{ fontSize: 18, color: 'var(--br-primary, #4f46e5)', mt: '2px', flexShrink: 0 }}
            />
            <span>{benefit}</span>
          </Box>
        ))}
      </Box>
      {getBody()}
      {!checkoutMounted && (
        <SignUpStepperButton
          handlePrimaryClicked={handleNextClicked}
          primaryText={
            confirmationNumber || !needToPay
              ? isLast
                ? 'Finish'
                : 'Next'
              : isSubmitting
                ? 'Loading checkout...'
                : 'Pay Now'
          }
          primaryDisabled={isSubmitting}
          showPrimary
          handleSecondaryClicked={handleClose}
          secondaryText={'Finish later'}
          secondaryDisabled={isSubmitting}
          showSecondary={needToPay && !confirmationNumber}
        />
      )}
      {isSubmitting && !checkoutMounted && (
        <Typography variant="body2" sx={{ textAlign: 'center', color: 'var(--br-muted, #64748b)' }}>
          Please wait...
        </Typography>
      )}
    </Box>
  )
}

SignUpStepPayment.propTypes = {
  // from redux
  firebaseUser: PropTypes.object.isRequired,
  updateUserData: PropTypes.func.isRequired,
  needToPay: PropTypes.bool,
  membershipExpiresAt: PropTypes.string,
  totalAmount: PropTypes.number.isRequired,

  // from parent
  isLast: PropTypes.bool,
  onNextClicked: PropTypes.func.isRequired,

}

const mapStateToProps = ({ currentUser: { firebaseUser, userData } }: IRedisState) => {
  const userDataJS: IUser = userData ? userData.toJS() : {}
  let membershipExpiresAt = null
  let needToPay = false
  let totalAmount = -1

  if (firebaseUser) {
    totalAmount = MEMBERSHIP_FEE
    const membershipData = calc(userDataJS)
    membershipExpiresAt = userDataJS.membershipExpiresAt
    if (
      !membershipData.isAMember ||
      membershipData.isMembershipExpiresSoon
    ) {
      needToPay = true
    }
  }

  return {
    firebaseUser,

    needToPay,
    membershipExpiresAt,
    totalAmount
  }
}

export default compose(
  UpdateUserData,
  LoggedInState(),
  connect(mapStateToProps)
)(SignUpStepPayment)
