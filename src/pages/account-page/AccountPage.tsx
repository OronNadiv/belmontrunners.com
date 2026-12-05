import React, { useEffect, useState } from 'react'
import * as PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import LoggedInState from '../../components/HOC/LoggedInState'
import { connect } from 'react-redux'
import { animateScroll } from 'react-scroll'
import { compose } from 'underscore'
import DownloadAccountInfo from './DownloadAccountInfo'
import ChangeEmail from './ChangeEmail'
import DeleteAccount from './DeleteAccount'
import ChangePassword from './ChangePassword'
import { IRedisState } from '../../entities/User'
import Membership from './Membership'
import { User } from 'firebase/auth'

interface Props {
  firebaseUser: User
}

function AccountPage({ firebaseUser }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [firebaseUser])

  const handleSubmissionChanged = (value: boolean) => {
    setIsSubmitting(value)
  }

  return !firebaseUser ? null : (
    <Box sx={{ maxWidth: 680, mx: 'auto', py: { xs: 4, sm: 6 }, px: { xs: 2, sm: 3 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography
          component="h1"
          variant="h4"
          sx={{
            fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
            fontWeight: 700,
            color: 'var(--br-heading, #0f172a)',
            letterSpacing: '-0.02em'
          }}
        >
          Account Settings
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)', mt: 0.5 }}>
          Manage your membership, email, password, and account data
        </Typography>
      </Box>
      <Membership />
      <ChangeEmail
        // @ts-ignore
        onSubmitting={handleSubmissionChanged}
        // @ts-ignore
        isSubmitting={isSubmitting}
      />
      <ChangePassword
        // @ts-ignore
        onSubmitting={handleSubmissionChanged}
        // @ts-ignore
        isSubmitting={isSubmitting}
      />
      <DownloadAccountInfo
        onSubmitting={handleSubmissionChanged}
        isSubmitting={isSubmitting}
      />
      <DeleteAccount
        onSubmitting={handleSubmissionChanged}
        isSubmitting={isSubmitting}
      />
    </Box>
  )
}

AccountPage.propTypes = {
  firebaseUser: PropTypes.object.isRequired
}

const mapStateToProps = ({ currentUser: { firebaseUser } }: IRedisState) => {
  return {
    firebaseUser
  }
}

export default compose(
  LoggedInState(),
  connect(mapStateToProps)
)(AccountPage)
