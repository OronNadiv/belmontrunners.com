import { Box, Button } from '@mui/material'
import React from 'react'
import * as PropTypes from 'prop-types'

interface Props {
  primaryText: string
  secondaryText?: string
  primaryDisabled: boolean
  secondaryDisabled?: boolean
  handlePrimaryClicked: () => void
  handleSecondaryClicked?: () => void
  showPrimary: boolean
  showSecondary?: boolean
}

function SignUpStepperButton({
                               primaryText,
                               secondaryText,
                               primaryDisabled,
                               secondaryDisabled,
                               handlePrimaryClicked,
                               handleSecondaryClicked,
                               showPrimary,
                               showSecondary
                             }: Props) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, mt: 4, mb: 1 }}>
      {showSecondary && (
        <Button
          variant="outlined"
          color="inherit"
          fullWidth
          onClick={handleSecondaryClicked}
          disabled={secondaryDisabled}
          sx={{ borderRadius: '10px', py: 1.1, textTransform: 'none', fontWeight: 600 }}
        >
          {secondaryText}
        </Button>
      )}
      {showPrimary && (
        <Button
          variant="contained"
          color="primary"
          fullWidth
          onClick={handlePrimaryClicked}
          disabled={primaryDisabled}
          sx={{ borderRadius: '10px', py: 1.1, textTransform: 'none', fontWeight: 600 }}
        >
          {primaryText}
        </Button>
      )}
    </Box>
  )
}

SignUpStepperButton.propTypes = {
  primaryText: PropTypes.string.isRequired,
  primaryDisabled: PropTypes.bool,
  showPrimary: PropTypes.bool.isRequired,
  handlePrimaryClicked: PropTypes.func.isRequired,

  secondaryText: PropTypes.string,
  secondaryDisabled: PropTypes.bool,
  showSecondary: PropTypes.bool,
  handleSecondaryClicked: PropTypes.func
}

export default SignUpStepperButton
