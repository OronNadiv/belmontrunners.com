import React from 'react'
import {
  Snackbar as MUISnackbar,
  SnackbarContent
} from '@mui/material'
import * as PropTypes from 'prop-types'

const ACTION_COLOR = '#c7d2fe'
const LINK_COLOR = '#a5b4fc'

interface Props {
  action?: any
  message: any
  onClose?: () => void
}
function Snackbar({ action, message, onClose }: Props) {
  return (
    <MUISnackbar
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'center'
      }}
      open
      onClose={onClose}
    >
      <SnackbarContent
        aria-describedby="client-snackbar"
        sx={{
          backgroundColor: 'var(--br-heading, #0f172a)',
          color: '#ffffff',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 14px 32px -8px rgba(15, 23, 42, 0.35)'
        }}
        message={message}
        action={action}
      />
    </MUISnackbar>
  )
}

Snackbar.propTypes = {
  action: PropTypes.any,
  message: PropTypes.any,
  onClose: PropTypes.func
}

export { Snackbar, LINK_COLOR, ACTION_COLOR }
