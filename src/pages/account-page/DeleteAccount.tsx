import { functions } from '../../firebase'
import React, { useState } from 'react'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { Box, Button, Card, CardContent, Typography } from '@mui/material'
import DeleteAccountDialog from './DeleteAccountDialog'
import { UID } from '../../fields'
import { ROOT } from '../../urls'
import { Snackbar } from '../../components/Snackbar'
import { IRedisState } from '../../entities/User'
import { User } from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'

interface Props {
  firebaseUser: User
  onSubmitting: (arg0: boolean) => void
  isSubmitting: boolean
}

function DeleteAccount({ firebaseUser, onSubmitting, isSubmitting }: Props) {
  const [showAccountDeletionDialog, setShowAccountDeletionDialog] = useState(false)
  const [error, setError] = useState('')

  const handleDeleteAccount = () => {
    setShowAccountDeletionDialog(true)
  }
  const handleDialogClosed = async (shouldDeleteAccount: boolean) => {
    setShowAccountDeletionDialog(false)
    if (shouldDeleteAccount) {
      try {
        onSubmitting(true)
        await httpsCallable(functions, 'deleteUser')({
          [UID]: firebaseUser.uid
        })
        onSubmitting(false)
        window.location.href = ROOT
      } catch (err) {
        onSubmitting(false)
        console.error(err)
        console.error('error from deleteAccount:', err)
        setError('Operation failed.')
      }
    }
  }

  function handleSnackbarClosed() {
    setError('')
  }

  return (
    firebaseUser && (
      <>
        {error && <Snackbar message={error} onClose={handleSnackbarClosed} />}
        <DeleteAccountDialog
          onClose={handleDialogClosed}
          open={showAccountDeletionDialog}
        />
        <Card
          variant="outlined"
          sx={{
            my: 2,
            borderRadius: '14px',
            borderColor: '#fecaca',
            backgroundColor: '#fef2f2'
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
              <Typography component="h2" variant="h6" color="error" sx={{ fontWeight: 700, mb: 0.5 }}>
                Delete account
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Once you delete your account, there is no going back. Please be
                certain.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              color="error"
              onClick={handleDeleteAccount}
              disabled={isSubmitting}
              sx={{
                borderRadius: '10px',
                flexShrink: 0,
                textTransform: 'none',
                fontWeight: 600,
                backgroundColor: '#ffffff'
              }}
            >
              Delete account
            </Button>
          </CardContent>
        </Card>
      </>
    )
  )
}

DeleteAccount.propTypes = {
  firebaseUser: PropTypes.object.isRequired,
  onSubmitting: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool.isRequired
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

export default connect(mapStateToProps)(DeleteAccount)
