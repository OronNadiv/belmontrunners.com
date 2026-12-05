import React, { useState } from 'react'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { Box, Button, Card, CardContent, Typography } from '@mui/material'
import ChangePasswordDialog from './ChangePasswordDialog'
import { IRedisState } from '../../entities/User'
import { User } from 'firebase/auth'

interface Props {
  firebaseUser: User
  isSubmitting: boolean
}

function ChangePassword({ firebaseUser, isSubmitting }: Props) {
  const [showChangePasswordDialog, setShowChangePasswordDialog] = useState(
    false
  )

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
              <Typography component="h2" variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                Password
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Update the password used to sign in to your account
              </Typography>
            </Box>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => setShowChangePasswordDialog(true)}
              disabled={isSubmitting}
              sx={{ borderRadius: '10px', flexShrink: 0, textTransform: 'none', fontWeight: 600 }}
            >
              Change Password
            </Button>
          </CardContent>
        </Card>
        {showChangePasswordDialog && (
          <ChangePasswordDialog
            // @ts-ignore
            onClose={() => setShowChangePasswordDialog(false)}
          />
        )}
      </>
    )
  )
}

ChangePassword.propTypes = {
  firebaseUser: PropTypes.object.isRequired,
  onSubmitting: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool.isRequired
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

// @ts-ignore
export default connect(mapStateToProps)(ChangePassword)
