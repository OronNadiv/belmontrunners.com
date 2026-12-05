import React, { useState } from 'react'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { sendEmailVerification as sendEmailVerificationAction } from '../../reducers/currentUser'
import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material'
import ChangeEmailDialog from './ChangeEmailDialog'
import { IRedisState } from '../../entities/User'
import { User } from 'firebase/auth'

interface Props {
  sendEmailVerification: () => void
  firebaseUser: User
  isSubmitting: boolean
}

function ChangeEmail({ sendEmailVerification, firebaseUser, isSubmitting }: Props) {
  const [showChangeEmailDialog, setShowChangeEmailDialog] = useState(false)
  const [emailVerificationSent, setEmailVerificationSent] = useState(false)

  const sendVerificationEmail = async () => {
    sendEmailVerification()
    setEmailVerificationSent(true)
  }

  return (
    firebaseUser && (
      <>
        <Card
          variant="outlined"
          sx={{
            my: 2,
            borderRadius: '14px',
            borderColor: 'var(--br-border, #e2e8f0)'
          }}
        >
          <CardContent
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
              gap: 2,
              p: 3,
              '&:last-child': { pb: 3 }
            }}
          >
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
                  Email Address
                </Typography>
                <Chip
                  label={firebaseUser.emailVerified === false ? 'Not verified' : 'Verified'}
                  size="small"
                  color={firebaseUser.emailVerified === false ? 'warning' : 'success'}
                  variant="outlined"
                />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {firebaseUser.email}
              </Typography>
              {!firebaseUser.emailVerified && !emailVerificationSent && (
                <Typography variant="caption" sx={{ display: 'block', mt: 0.75 }}>
                  Click{' '}
                  <span
                    onClick={() => sendVerificationEmail()}
                    style={{
                      color: 'var(--br-primary, #4f46e5)',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    here
                  </span>{' '}
                  to send a verification email
                </Typography>
              )}
              {!firebaseUser.emailVerified && emailVerificationSent && (
                <Typography variant="caption" color="success.main" sx={{ display: 'block', mt: 0.75 }}>
                  Verification email sent
                </Typography>
              )}
            </Box>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => setShowChangeEmailDialog(true)}
              disabled={isSubmitting}
              sx={{ borderRadius: '10px', flexShrink: 0, textTransform: 'none', fontWeight: 600 }}
            >
              Change Email
            </Button>
          </CardContent>
        </Card>

        {showChangeEmailDialog && (
          <ChangeEmailDialog
            // @ts-ignore
            onClose={() => setShowChangeEmailDialog(false)}
          />
        )}
      </>
    )
  )
}

ChangeEmail.propTypes = {
  sendEmailVerification: PropTypes.func.isRequired,
  firebaseUser: PropTypes.object.isRequired,
  onSubmitting: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool.isRequired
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
)(ChangeEmail)
