import { User, reauthenticateWithCredential, AuthError, updatePassword, EmailAuthProvider } from 'firebase/auth'
import React, { useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@mui/material'
import { TextField } from '../../components/FinalFormMuiAdapters'
import {
  PASSWORDS_MISMATCH,
  WRONG_PASSWORD
} from '../../messages'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { PASSWORD } from '../../fields'
import { Field, Form } from 'react-final-form'
import { IRedisState } from '../../entities/User'
import { required, minPasswordLength, minNewPasswordLength, composeValidators } from '../../utilities/formValidators'

const PASSWORD1 = 'password1'
const PASSWORD2 = 'password2'

interface Props {
  onClose: () => void
  firebaseUser: User
}

function ChangePasswordDialog({ onClose, firebaseUser }: Props) {
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const handleSubmitFunc = async (values: { [key: string]: any }) => {
    if (!firebaseUser.email) {
      console.error('current user does not have an email.')
      return
    }
    const password0 = values[PASSWORD]
    const password1 = values[PASSWORD1]
    const password2 = values[PASSWORD2]

    if (password1 !== password2) {
      return { [PASSWORD2]: PASSWORDS_MISMATCH }
    }

    setErrorMessage('')
    setIsSubmitting(true)

    const credentials = EmailAuthProvider.credential(
      firebaseUser.email,
      password0
    )
    try {
      await reauthenticateWithCredential(firebaseUser, credentials)
      try {
        await updatePassword(firebaseUser, password1)
        setIsSuccess(true)
      } catch (error) {
        const { code, message } = error as AuthError
        console.error(error)
        console.error(
          'currentUser.updatePassword.',
          'code:',
          code,
          'message:',
          message
        )
        setErrorMessage(message)
      }
    } catch (error) {
      const { code, message } = error as AuthError
      if (code === 'auth/wrong-password') {
        setErrorMessage(WRONG_PASSWORD)
      } else {
        console.error(error)
        console.error(
          'currentUser.reauthenticateWithCredential.',
          'code:',
          code,
          'message:',
          message
        )
        setErrorMessage(message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    onClose()
  }

  console.log('ChangePasswordDialog render called.')

  return (
    <Form
      onSubmit={handleSubmitFunc}
      render={
        // @ts-ignore */
        ({ handleSubmit, form }) => (
          <form onSubmit={handleSubmit} method="POST">
            <Dialog
              open
              fullWidth
              maxWidth="xs"
              onClose={handleClose}
              aria-labelledby="form-dialog-title"
            >
              <DialogTitle id="form-dialog-title" sx={{ pb: 1, fontWeight: 700 }}>
                Change Password
              </DialogTitle>

              <DialogContent>
                {errorMessage && (
                  <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>
                    {errorMessage}
                  </Alert>
                )}
                {isSuccess ? (
                  <Alert severity="success" sx={{ mt: 1, borderRadius: '10px' }}>
                    Password changed successfully.
                  </Alert>
                ) : (
                  <div>
                    <Field
                      label="Current password"
                      type="password"
                      margin="normal"
                      fullWidth
                      name={PASSWORD}
                      component={TextField}
                      validate={composeValidators(required, minPasswordLength)}
                    />

                    <Field
                      label="New password"
                      type="password"
                      margin="normal"
                      fullWidth
                      name={PASSWORD1}
                      component={TextField}
                      validate={composeValidators(required, minNewPasswordLength)}
                    />

                    <Field
                      label="Confirm new password"
                      type="password"
                      margin="normal"
                      fullWidth
                      name={PASSWORD2}
                      component={TextField}
                      validate={composeValidators(required, minNewPasswordLength)}
                    />
                  </div>
                )}
              </DialogContent>

              <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                {isSuccess ? (
                  <Button
                    type="button"
                    variant="contained"
                    color="primary"
                    onClick={handleClose}
                    sx={{ borderRadius: '10px', px: 3 }}
                  >
                    Close
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      color="inherit"
                      onClick={handleClose}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="contained"
                      color="primary"
                      disabled={isSubmitting}
                      onClick={form.submit}
                      sx={{ borderRadius: '10px', px: 3 }}
                    >
                      {isSubmitting ? 'Saving...' : 'Submit'}
                    </Button>
                  </>
                )}
              </DialogActions>
            </Dialog>
          </form>
        )}
    />
  )
}

ChangePasswordDialog.propTypes = {
  firebaseUser: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

// @ts-ignore
export default connect(mapStateToProps)(ChangePasswordDialog)
