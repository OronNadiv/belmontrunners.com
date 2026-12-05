import React, { useEffect, useState } from 'react'
import { Box, CircularProgress, Paper, Typography } from '@mui/material'
import SignUpStepper, {
  STEP_AUTHENTICATION,
  STEP_MEMBERSHIP,
  STEP_USER_DETAILS
} from './SignUpStepper'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { IRedisState } from '../../entities/User'
import { User } from '../../../functions/src/User'

interface Props {
  isCurrentUserLoaded: boolean
  firebaseUser: User
}

function SignUpPage({ isCurrentUserLoaded, firebaseUser }: Props) {
  const [steps, setSteps] = useState<string[]>()
  useEffect(() => {
    if (!isCurrentUserLoaded) {
      return
    }
    if (steps) {
      // num of steps already decided based on the user's state.
      return
    }
    if (firebaseUser) {
      setSteps([STEP_USER_DETAILS, STEP_MEMBERSHIP])
    } else {
      setSteps([STEP_AUTHENTICATION, STEP_USER_DETAILS, STEP_MEMBERSHIP])
    }
  }, [isCurrentUserLoaded, firebaseUser, steps])

  if (!isCurrentUserLoaded || !steps) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    )
  }

  // When returning from Stripe checkout, skip directly to the Membership step
  const params = new URLSearchParams(window.location.search)
  const initialStep = params.get('session_id')
    ? Math.max(steps.indexOf(STEP_MEMBERSHIP), 0)
    : 0

  return (
    <Box sx={{ maxWidth: 540, mx: 'auto', px: 2, py: { xs: 3, sm: 5 } }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 4 },
          borderRadius: '16px',
          border: '1px solid var(--br-border, #e2e8f0)',
          boxShadow: '0 10px 30px -12px rgba(15, 23, 42, 0.1)'
        }}
      >
        <Typography
          component="h1"
          variant="h5"
          sx={{
            textAlign: 'center',
            fontWeight: 700,
            color: 'var(--br-heading, #0f172a)',
            mb: 3
          }}
        >
          Join Belmont Runners
        </Typography>
        <SignUpStepper steps={steps} initialStep={initialStep} />
      </Paper>
    </Box>
  )
}

SignUpPage.propTypes = {
  isCurrentUserLoaded: PropTypes.bool.isRequired,
  firebaseUser: PropTypes.object,
}

const mapStateToProps = ({ currentUser: { isCurrentUserLoaded, firebaseUser } }: IRedisState) => {
  return {
    isCurrentUserLoaded,
    firebaseUser
  }
}

// @ts-ignore
export default connect(mapStateToProps)(SignUpPage)
