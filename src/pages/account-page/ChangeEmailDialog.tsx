import {
  User,
  updateEmail,
  reauthenticateWithCredential,
  AuthError,
  EmailAuthProvider
} from 'firebase/auth'
import React, { useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography
} from '@mui/material'
import { TextField } from '../../components/FinalFormMuiAdapters'
import {
  EMAIL_ALREADY_IN_USE,
  EMAILS_DONT_MATCH,
  INVALID_EMAIL,
  WRONG_PASSWORD
} from '../../messages'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { Field, Form } from 'react-final-form'
import { PASSWORD } from '../../fields'
import {
  ISendEmailVerification,
  sendEmailVerification as sendEmailVerificationAction
} from '../../reducers/currentUser'
import { required, isEmail, composeValidators, minPasswordLength } from '../../utilities/formValidators'
import { IRedisState } from '../../entities/User'

const EMAIL1 = 'email1'
const EMAIL2 = 'email2'

interface Props {
  firebaseUser: User
  sendEmailVerification: ISendEmailVerification
  onClose: () => void
}

function ChangeEmailDialog({ firebaseUser, sendEmailVerification, onClose }: Props) {
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const handleSubmitFunc = async (values: {
    [EMAIL1]: string,
    [EMAIL2]: string,
    [PASSWORD]: string
  }) => {
    const email1 = values[EMAIL1]
    const email2 = values[EMAIL2]
    const password = values[PASSWORD]

    if (email1 !== email2) {
      return { [EMAIL2]: EMAILS_DONT_MATCH }
    }

    setErrorMessage('')
    setIsSubmitting(true)

    if (!firebaseUser.email) {
      const message = 'current user does not have an email.'
      console.error(message)
      console.error(message)
      return
    }


    try {
      const credentials = EmailAuthProvider.credential(
        firebaseUser.email,
        password
      )
      await reauthenticateWithCredential(firebaseUser, credentials)
      try {
        await updateEmail(firebaseUser, email1)
        // todo: use same mechanism as in UpdateUserData
        await sendEmailVerification()

        setIsSuccess(true)
      } catch (error) {
        console.error(error)
        console.error(error)

        const { code, message } = error as AuthError
        switch (code) {
          case 'auth/invalid-email':
            setErrorMessage(INVALID_EMAIL)
            return
          case 'auth/email-already-in-use':
            setErrorMessage(EMAIL_ALREADY_IN_USE)
            return
          default:
            console.error(error)
            console.error('ChangeEmail.', 'code:', code, 'message:', message)
            setErrorMessage(message)
        }
      }
    } catch (error ) {
      const { code, message } = error as AuthError
      if (code === 'auth/wrong-password') {
        setErrorMessage(WRONG_PASSWORD)
      } else {
        console.error(error)
        setErrorMessage(message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    onClose()
  }

  console.log('ChangeEmail render called')

  return (
    <Form
      onSubmit={handleSubmitFunc}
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
              Change Email
            </DialogTitle>

            <DialogContent>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Current email address:{' '}
                <strong style={{ color: 'var(--br-heading, #0f172a)' }}>
                  {firebaseUser.email}
                </strong>
              </Typography>
              {errorMessage && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>
                  {errorMessage}
                </Alert>
              )}
              {isSuccess ? (
                <Alert severity="success" sx={{ mt: 1, borderRadius: '10px' }}>
                  Email changed successfully.
                </Alert>
              ) : (
                <div>
                  <Field
                    label="New email"
                    margin="normal"
                    type="email"
                    fullWidth
                    name={EMAIL1}
                    component={TextField}
                    validate={composeValidators(required, isEmail)}
                  />
                  <Field
                    label="Confirm email"
                    margin="normal"
                    type="email"
                    fullWidth
                    name={EMAIL2}
                    component={TextField}
                    validate={composeValidators(required, isEmail)}
                  />

                  <Field
                    label="Enter password"
                    type="password"
                    margin="normal"
                    fullWidth
                    name={PASSWORD}
                    component={TextField}
                    validate={composeValidators(required, minPasswordLength)}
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
                    onClick={() => form.submit()}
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

ChangeEmailDialog.propTypes = {
  firebaseUser: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  sendEmailVerification: PropTypes.func.isRequired
}

const mapDispatchToProps = {
  sendEmailVerification: sendEmailVerificationAction
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

export default connect(
  mapStateToProps,
  mapDispatchToProps
// @ts-ignore
)(ChangeEmailDialog)
