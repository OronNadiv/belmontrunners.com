import React, { useEffect, useState } from 'react'
import { Box, Paper, Typography } from '@mui/material'
import LoggedInState from '../../components/HOC/LoggedInState'
import { connect } from 'react-redux'
import MyProfileForm from './MyProfileForm'
import { animateScroll } from 'react-scroll'
import { compose } from 'underscore'
import { IRedisState } from '../../entities/User'
import { User } from 'firebase/auth'

interface Props {
  firebaseUser: User
}

function MyProfilePage({ firebaseUser }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [firebaseUser])

  const handleSubmissionChanged = (value: boolean) => {
    setIsSubmitting(value)
  }

  return (
    firebaseUser && (
      <Box sx={{ maxWidth: 580, mx: 'auto', py: { xs: 4, sm: 6 }, px: 2 }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4 },
            borderRadius: '16px',
            border: '1px solid var(--br-border, #e2e8f0)',
            boxShadow: '0 10px 30px -12px rgba(15, 23, 42, 0.1)'
          }}
        >
          <Box sx={{ mb: 2 }}>
            <Typography
              component="h1"
              variant="h5"
              sx={{
                fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
                fontWeight: 700,
                color: 'var(--br-heading, #0f172a)',
                letterSpacing: '-0.02em'
              }}
            >
              My Profile
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)', mt: 0.5 }}>
              Update your name, contact details, and club preferences
            </Typography>
          </Box>
          <MyProfileForm
            onSubmitting={handleSubmissionChanged}
            isSubmitting={isSubmitting}
          />
        </Paper>
      </Box>
    )
  )
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

export default compose(
  LoggedInState(),
  connect(mapStateToProps)
)(MyProfilePage)
