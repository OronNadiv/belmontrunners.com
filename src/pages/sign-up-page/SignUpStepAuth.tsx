import { doc, setDoc } from 'firebase/firestore'
import {
  AuthError,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth'
import React, { useEffect, useState } from 'react'
import { Alert, Box, Typography } from '@mui/material'
import { TextField } from '../../components/FinalFormMuiAdapters'
import {
  EMAIL_ALREADY_IN_USE,
  INVALID_EMAIL,
  POPUP_CLOSED_BEFORE_COMPLETION
} from '../../messages'
import * as PropTypes from 'prop-types'
import SignUpStepperButton from './SignUpStepperButton'
import _s from 'underscore.string'
import LoggedInState from '../../components/HOC/LoggedInState'
import {
  PRIVACY_POLICY,
  PRIVACY_POLICY_FILE_NAME,
  TOS,
  TOS_FILE_NAME,
  WAVER,
  WAVER_FILE_NAME
} from '../../urls'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)
import { Field, Form } from 'react-final-form'
import { DISPLAY_NAME, EMAIL, PASSWORD } from '../../fields'
import { animateScroll } from 'react-scroll'
import { compose } from 'underscore'
import { required, requiredTrimmed, isEmail, minNewPasswordLength, composeValidators } from '../../utilities/formValidators'
import { IUserOptionalProps } from '../../entities/User'
import {auth, firestore} from '../../firebase';

interface Props {
  onNextClicked: () => void
  isLast: boolean
}

function SignUpStepAuth({ onNextClicked, isLast }: Props) {
  const [errorMessage, setErrorMessage] = useState('')
  const [isSigningUp, setIsSigningUp] = useState(false)

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [])

  useEffect(() => {
    errorMessage && animateScroll.scrollToTop({ duration: 0 })
  }, [errorMessage])

  const signUp = async (fullName: string, email: string, password: string) => {
    const displayName = _s.words(_s.clean(fullName))
      .map((w) => _s.capitalize(w))
      .join(' ')

    if (!displayName) {
      setErrorMessage('Please enter your full name.')
      return
    }

    setErrorMessage('')
    setIsSigningUp(true)

    try {
      await createUserWithEmailAndPassword(auth, email, password)
      if (!auth.currentUser) {
        throw new Error('auth.currentUser is falsify')
      }
      await updateProfile(auth.currentUser, { displayName })
      const userRef = await doc(firestore, `users/${auth.currentUser.uid}`)
      const values: IUserOptionalProps = {
        displayName,
        tosUrl: TOS_FILE_NAME,
        tosAcceptedAt: dayjs().format(),
        waverUrl: WAVER_FILE_NAME,
        waverAcceptedAt: dayjs().utc().format(),
        privacyPolicyUrl: PRIVACY_POLICY_FILE_NAME,
        privacyPolicyAcceptedAt: dayjs().utc().format()
      }
      await setDoc(userRef, values, { merge: true })
      onNextClicked()
    } catch (error) {
      setIsSigningUp(false)
      handleSignUpError(error as AuthError)
    }
  }

  const handleSignUpError = (error: AuthError) => {
    const { code, message } = error
    switch (code) {
      case 'auth/invalid-email':
        setErrorMessage(INVALID_EMAIL)
        break
      case 'auth/email-already-in-use':
        setErrorMessage(EMAIL_ALREADY_IN_USE)
        break
      case 'auth/popup-closed-by-user':
        setErrorMessage(POPUP_CLOSED_BEFORE_COMPLETION)
        break
      default:
        console.error(error)
        console.error('signUpError', error)
        setErrorMessage(message)
    }
  }

  const handleSignUpWithEmail = async (values: { [DISPLAY_NAME]: string, [EMAIL]: string, [PASSWORD]: string }) => {
    await signUp(values[DISPLAY_NAME], values[EMAIL], values[PASSWORD])
  }

  return (
    <Box sx={{ mt: 2 }}>
      {errorMessage && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>
          {errorMessage}
        </Alert>
      )}

      <Form
        onSubmit={handleSignUpWithEmail}
        // @ts-ignore
        render={({ handleSubmit, form }) => (
          <form onSubmit={handleSubmit} method="POST">
            <Field
              style={{ minHeight: 68 }}
              label="Your email"
              type="email"
              fullWidth
              margin="normal"
              name={EMAIL}
              component={TextField}
              validate={composeValidators(required, isEmail)}
            />

            <Field
              style={{ minHeight: 68 }}
              label="Your full name"
              margin="normal"
              fullWidth
              name={DISPLAY_NAME}
              component={TextField}
              validate={requiredTrimmed}
            />

            <Field
              style={{ minHeight: 68 }}
              label="Your password"
              type="password"
              margin="normal"
              fullWidth
              name={PASSWORD}
              component={TextField}
              validate={composeValidators(required, minNewPasswordLength)}
            />

            <Typography
              variant="body2"
              sx={{
                mt: 2,
                textAlign: 'center',
                fontSize: '0.82rem',
                lineHeight: 1.6,
                color: 'var(--br-muted, #64748b)'
              }}
            >
              By clicking “NEXT”, you agree to our{' '}
              <a href={TOS} target="_blank" rel="noopener noreferrer">
                terms of service
              </a>
              ,{' '}
              <a
                href={PRIVACY_POLICY}
                target="_blank"
                rel="noopener noreferrer"
              >
                privacy statement
              </a>{' '}
              and{' '}
              <a href={WAVER} target="_blank" rel="noopener noreferrer">
                release of liability
              </a>
              . We’ll occasionally send you account related emails.
            </Typography>
            <SignUpStepperButton
              handlePrimaryClicked={() => form.submit()}
              primaryText={isLast ? 'Create Account' : 'Next'}
              showPrimary
              primaryDisabled={isSigningUp}
            />
          </form>
        )}
      />
    </Box>
  )
}

SignUpStepAuth.propTypes = {
  isLast: PropTypes.bool,
  onNextClicked: PropTypes.func.isRequired
}

export default compose(LoggedInState({ isRequiredToBeLoggedIn: false }))(
  SignUpStepAuth
)
