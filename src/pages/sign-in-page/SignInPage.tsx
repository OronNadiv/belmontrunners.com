import { auth } from '../../firebase'
import * as PropTypes from 'prop-types'
import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { TextField } from '../../components/FinalFormMuiAdapters'
import {
  INVALID_EMAIL,
  POPUP_CLOSED_BEFORE_COMPLETION,
  USER_NOT_FOUND_INVALID_EMAIL_OR_PASSWORD,
  WRONG_PASSWORD_INVALID_EMAIL_OR_PASSWORD
} from '../../messages'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography
} from '@mui/material'
import { FORGOT_PASSWORD, ROOT } from '../../urls'
import LoggedInState from '../../components/HOC/LoggedInState'
import { Field, Form } from 'react-final-form'
import { EMAIL, PASSWORD } from '../../fields'
import { animateScroll } from 'react-scroll'
import { compose } from 'underscore'
import { connect } from 'react-redux'
import { required, isEmail, minPasswordLength, composeValidators } from '../../utilities/formValidators'
import { IRedisState } from '../../entities/User'
import {AuthError, signInWithEmailAndPassword, User } from 'firebase/auth'

interface Props {
  firebaseUser: User
}

function SignInPage({ firebaseUser }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const [errorMessage, setErrorMessage] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [])

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [errorMessage])

  const handleSignInError = (error: AuthError) => {
    const { code, message } = error
    switch (code) {
      case 'auth/invalid-email':
        setErrorMessage(INVALID_EMAIL)
        break
      case 'auth/user-not-found':
        setErrorMessage(USER_NOT_FOUND_INVALID_EMAIL_OR_PASSWORD)
        break
      case 'auth/wrong-password':
        setErrorMessage(WRONG_PASSWORD_INVALID_EMAIL_OR_PASSWORD)
        break
      case 'auth/popup-closed-by-user':
        setErrorMessage(POPUP_CLOSED_BEFORE_COMPLETION)
        break
      default:
        console.error(error)
        console.error('SignInPage', 'code:', code, 'message:', message)
        setErrorMessage(message)
    }
  }

  interface IEmailPassword {
    email: string
    password: string
  }

  const signIn = async (params: IEmailPassword) => {
    try {
      setIsSigningIn(true)
      await signInWithEmailAndPassword(auth, params.email, params.password)
    } catch (error) {
      setIsSigningIn(false)
      handleSignInError(error as AuthError)
    }
  }

  const handleSignInWithEmail = async (values: IEmailPassword) => {
    setErrorMessage('')

    await signIn(values)
  }

  const handleClose = () => {
    navigate(ROOT)
  }

  useEffect(() => {
    if (!firebaseUser) {
      return
    }
    let targetUrl = ROOT
    // @ts-ignore
    if (location && location.state && location.state.redirectUrl) {
      // @ts-ignore
      targetUrl = location.state.redirectUrl
    }
    firebaseUser && navigate(targetUrl)
  }, [firebaseUser, navigate, location])

  return (
    <Form
      onSubmit={handleSignInWithEmail}
      // @ts-ignore
      render={({ handleSubmit, form }) => (
        <form onSubmit={handleSubmit} method="POST">
          <Dialog
            open
            fullWidth
            maxWidth="xs"
            onClose={handleClose}
            aria-labelledby="form-dialog-title"
          >
            <DialogTitle id="form-dialog-title" sx={{ pb: 1, fontWeight: 700 }}>
              Sign In
            </DialogTitle>

            <DialogContent>
              {errorMessage && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>
                  {errorMessage}
                </Alert>
              )}

              <Field
                label="Your email"
                margin="normal"
                type="email"
                fullWidth
                name={EMAIL}
                component={TextField}
                validate={composeValidators(required, isEmail)}
              />
              <Field
                label="Your password"
                type="password"
                margin="normal"
                fullWidth
                name={PASSWORD}
                component={TextField}
                validate={composeValidators(required, minPasswordLength)}
              />

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)' }}>
                  Forgot{' '}
                  <Link
                    to={FORGOT_PASSWORD}
                    style={{ color: 'var(--br-primary, #4f46e5)', fontWeight: 600 }}
                  >
                    Password?
                  </Link>
                </Typography>
              </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
              <Button onClick={handleClose} disabled={isSigningIn} color="inherit">
                Cancel
              </Button>
              <Button
                type="button"
                variant="contained"
                color="primary"
                onClick={() => form.submit()}
                disabled={isSigningIn}
                sx={{ borderRadius: '10px', px: 3, textTransform: 'none', fontWeight: 600 }}
              >
                {isSigningIn ? 'Signing in...' : 'Sign in'}
              </Button>
            </DialogActions>
          </Dialog>
        </form>
      )}
    />
  )
}

SignInPage.propTypes = {
  firebaseUser: PropTypes.object
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

export default compose(
  connect(mapStateToProps),
  LoggedInState({ isRequiredToBeLoggedIn: false })
)(SignInPage)
