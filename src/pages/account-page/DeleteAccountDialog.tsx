import React from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import * as PropTypes from 'prop-types'

interface Props {
  onClose: (shouldDelete: boolean) => Promise<void>,
  open: boolean
}

function DeleteAccountDialog ({ onClose, open }: Props) {
  const handleClose = (val: boolean) => () => onClose(val)

  return (
    <Dialog
      open={open}
      onClose={handleClose(false)}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
    >
      <DialogTitle id="alert-dialog-title" sx={{ pb: 1, fontWeight: 700 }}>
        Delete your account
      </DialogTitle>
      <DialogContent>
        <DialogContentText id="alert-dialog-description" sx={{ lineHeight: 1.6 }}>
          When you delete your account, you lose access to Belmont Runners members only area, and we permanently delete
          your personal data.
          <br />
          <br />
          <strong style={{ color: '#b91c1c' }}>
            Once an account is deleted, there is no going back.
          </strong>
          <br />
          <br />
          Are you sure you want to delete your account?
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button
          onClick={handleClose(false)}
          color="inherit"
          variant="outlined"
          autoFocus
          sx={{ borderRadius: '10px' }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleClose(true)}
          color="error"
          variant="contained"
          sx={{ borderRadius: '10px' }}
        >
          Delete account
        </Button>
      </DialogActions>
    </Dialog>
  )
}

DeleteAccountDialog.propTypes = {
  onClose: PropTypes.func.isRequired,
  open: PropTypes.bool.isRequired
}

export default DeleteAccountDialog
