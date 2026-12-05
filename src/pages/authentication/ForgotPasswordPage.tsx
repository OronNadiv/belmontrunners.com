import React, { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { INVALID_EMAIL, USER_NOT_FOUND_EXPLICIT } from '../../messages'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@mui/material'
import { TextField } from '../../components/FinalFormMuiAdapters'
import { ROOT } from '../../urls'
import LoggedInState from '../../components/HOC/LoggedInState'
import { Field, Form } from 'react-final-form'
import { EMAIL } from '../../fields'
import { auth } from '../../firebase'
import { required, isEmail, composeValidators } from '../../utilities/formValidators'
import { AuthError, sendPasswordResetEmail } from 'firebase/auth'

const ForgotPasswordPage = () => {
  const [close, setClose] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const handleError = (error: AuthError) => {
    const { code, message } = error
    switch (code) {
      case 'auth/user-not-found':
        setErrorMessage(USER_NOT_FOUND_EXPLICIT)
        break
      case 'auth/invalid-email':
        setErrorMessage(INVALID_EMAIL)
        break
      default:
        console.error(error)
        console.error('forgotPasswordPage', 'code:', code, 'message:', message)
        setErrorMessage(message)
    }
  }

  const handleSubmitFunc = async (values: { [EMAIL]: string }) => {
    const email = values[EMAIL]

    setErrorMessage('')
    setIsSubmitting(true)
    try {
      await sendPasswordResetEmail(auth, email)
      setIsSuccess(true)
    } catch (error) {
      handleError(error as AuthError)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (close) {
    console.log('redirecting to root', close)
    return <Navigate to={ROOT} replace />
  }

  return (
    <Form
      onSubmit={(values: { [EMAIL]: string }) => handleSubmitFunc(values)}
      // @ts-ignore
      render={({ handleSubmit, form }) => (
        <form onSubmit={handleSubmit} method="POST">
          <Dialog
            open
            fullWidth
            maxWidth="xs"
            onClose={() => setClose(true)}
            aria-labelledby="form-dialog-title"
          >
            <DialogTitle id="form-dialog-title" sx={{ pb: 1, fontWeight: 700 }}>
              Forgot Password
            </DialogTitle>

            <DialogContent>
              {errorMessage && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>
                  {errorMessage}
                </Alert>
              )}
              {isSuccess ? (
                <Alert severity="success" sx={{ mt: 1, borderRadius: '10px' }}>
                  We have sent you an e-mail. Please contact us if you do not
                  receive it within a few minutes.
                </Alert>
              ) : (
                <Field
                  label="Your email"
                  margin="normal"
                  type="email"
                  fullWidth
                  name={EMAIL}
                  component={TextField}
                  validate={composeValidators(required, isEmail)}
                />
              )}
            </DialogContent>
            {isSuccess ? (
              <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => setClose(true)}
                  sx={{ borderRadius: '10px', px: 3 }}
                >
                  Close
                </Button>
              </DialogActions>
            ) : (
              <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                <Button
                  color="inherit"
                  onClick={() => setClose(true)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="contained"
                  color="primary"
                  onClick={() => form.submit()}
                  disabled={isSubmitting}
                  sx={{ borderRadius: '10px', px: 3 }}
                >
                  {isSubmitting ? 'Sending...' : 'Send password reset email'}
                </Button>
              </DialogActions>
            )}
          </Dialog>
        </form>
      )}
    />
  )
}

export default LoggedInState({ isRequiredToBeLoggedIn: false })(
  ForgotPasswordPage
)
