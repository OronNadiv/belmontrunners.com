import { auth } from '../../firebase'
import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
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
import { RESET_PASSWORD_SUCCESS } from '../../messages'
import { PASSWORD } from '../../fields'
import { Field, Form } from 'react-final-form'
import { animateScroll } from 'react-scroll'
import { minNewPasswordLength, required, composeValidators } from '../../utilities/formValidators'
import { confirmPasswordReset } from 'firebase/auth'

const WEAK_PASSWORD = 'Password is too weak.'

function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // @ts-ignore
  const { query: { oobCode } } = location.state
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [])

  useEffect(() => {
    errorMessage && animateScroll.scrollToTop({ duration: 0 })
  }, [errorMessage])

  const handleError = (error: any) => {
    const { code, message } = error
    if (code === 'auth/weak-password') {
      setErrorMessage(WEAK_PASSWORD)
    } else {
      console.error(error)
      console.error('ResetPasswordPage', 'code:', code, 'message:', message)
      setErrorMessage(message)
    }
  }

  interface SubmitValues {
    [PASSWORD]: string
  }

  const handleSubmitFunc = async (values: SubmitValues) => {
    const newPassword = values[PASSWORD]


    setErrorMessage('')
    setIsSubmitting(true)

    try {
      await confirmPasswordReset(auth, oobCode, newPassword)
      setIsSuccess(true)
    } catch (error) {
      handleError(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    navigate(ROOT)
  }

  return (
    <Form
      onSubmit={(values: SubmitValues) => handleSubmitFunc(values)}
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
              Reset Password
            </DialogTitle>

            <DialogContent>
              {errorMessage && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>
                  {errorMessage}
                </Alert>
              )}
              {isSuccess ? (
                <Alert severity="success" sx={{ mt: 1, borderRadius: '10px' }}>
                  {RESET_PASSWORD_SUCCESS}
                </Alert>
              ) : (
                <Field
                  label="New password"
                  type="password"
                  margin="normal"
                  fullWidth
                  name={PASSWORD}
                  component={TextField}
                  validate={composeValidators(required, minNewPasswordLength)}
                />
              )}
            </DialogContent>
            {isSuccess ? (
              <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleClose}
                  sx={{ borderRadius: '10px', px: 3 }}
                >
                  Close
                </Button>
              </DialogActions>
            ) : (
              <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                <Button color="inherit" onClick={handleClose} disabled={isSubmitting}>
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
                  {isSubmitting ? 'Saving...' : 'Set new password'}
                </Button>
              </DialogActions>
            )}
          </Dialog>
        </form>
      )}
    />
  )
}

export default ResetPasswordPage
