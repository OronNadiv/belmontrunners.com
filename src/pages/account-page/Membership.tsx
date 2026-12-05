import React from 'react'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { Map as IMap } from 'immutable'
import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material'
import { IRedisState, IUser } from '../../entities/User'
import calc from '../../utilities/membershipUtils'
import { compose } from 'underscore'
import dayjs from 'dayjs'
import localizedFormat from 'dayjs/plugin/localizedFormat'
dayjs.extend(localizedFormat)
import { Link } from 'react-router-dom'
import { JOIN } from '../../urls'

interface Props {
  userData: any
}

function Membership({ userData }: Props) {
  const userDataJS: IUser = userData.toJS()
  const membershipStatus = calc(userDataJS)

  const getStatusChip = () => {
    if (membershipStatus.isAMember && !membershipStatus.isMembershipExpiresSoon) {
      return <Chip label="Active" size="small" color="success" variant="outlined" />
    }
    if (membershipStatus.isAMember && membershipStatus.isMembershipExpiresSoon) {
      return <Chip label="Expiring Soon" size="small" color="warning" variant="outlined" />
    }
    if (membershipStatus.isMembershipExpired) {
      return <Chip label="Expired" size="small" color="error" variant="outlined" />
    }
    return <Chip label="Not a Member" size="small" variant="outlined" />
  }

  const getMembershipStatusMessage = () => {
    if (membershipStatus.isAMember) {
      if (membershipStatus.isMembershipExpiresSoon) {
        return (
          <>
            Your membership expires on{' '}
            <span className="text-danger font-weight-bold">
              {dayjs(userDataJS.membershipExpiresAt).format('LL')}
            </span>
            .
          </>
        )
      }
      return (
        <>
          Your membership expires on{' '}
          <span className="text-success font-weight-bold">
            {dayjs(userDataJS.membershipExpiresAt).format('LL')}
          </span>
          .
        </>
      )
    } else if (membershipStatus.isMembershipExpired) {
      return (
        <>
          Your membership expired on{' '}
          <span className="text-danger font-weight-bold">
            {dayjs(userDataJS.membershipExpiresAt).format('LL')}
          </span>
          .
        </>
      )
    }
    return 'You are not currently a Belmont Runners member.'
  }

  const showJoinOrRenew =
    !membershipStatus.isAMember || membershipStatus.isMembershipExpiresSoon

  return (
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
              Membership
            </Typography>
            {getStatusChip()}
          </Box>
          <Typography variant="body2" color="text.secondary">
            {getMembershipStatusMessage()}
          </Typography>
        </Box>
        {showJoinOrRenew && (
          <Link to={{ pathname: JOIN }} style={{ textDecoration: 'none', flexShrink: 0 }}>
            <Button
              variant="contained"
              color="primary"
              sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}
            >
              {membershipStatus.isAMember || membershipStatus.isMembershipExpired
                ? 'Renew Membership'
                : 'Become a Member'}
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  )
}

Membership.propTypes = {
  userData: PropTypes.object.isRequired
}

const mapStateToProps = ({ currentUser: { userData } }: IRedisState) => {
  return {
    userData: userData ||
      // @ts-ignore
      new IMap()
  }
}

export default compose(
  connect(mapStateToProps)
)(Membership)
