import { Map as IMap } from 'immutable'
import React, { useState } from 'react'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { compose } from 'underscore'
import { Box, Button, Card, CardContent, Typography } from '@mui/material'
import UpdateUserData from '../../components/HOC/UpdateUserData'
// @ts-ignore
import DownloadButton from 'react-dfb'
import dayjs from 'dayjs'
import { IRedisState, IUser } from '../../entities/User'
import { User } from 'firebase/auth'

interface Props {
  firebaseUser: User
  userData: any,
  isSubmitting: boolean
}

function DownloadAccountInfo({ firebaseUser, userData, isSubmitting }: Props) {
  const userDataJS: IUser = userData.toJS()

  const [downloadData, setDownloadData] = useState<object>()

  const handleDownloadPI = () => {
    setDownloadData({
      mime: 'application/json',
      fileName: `account-${dayjs().format()}.txt`,
      contentBase64: btoa(JSON.stringify(userDataJS, null, 2))
    })
  }

  return (
    firebaseUser && (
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
              Export account data
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Download a copy of your personal information
            </Typography>
          </Box>
          <Box sx={{ flexShrink: 0 }}>
            <DownloadButton
              downloadData={downloadData}
              onClick={handleDownloadPI}
            >
              <Button
                variant="outlined"
                color="primary"
                disabled={isSubmitting}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}
              >
                Download
              </Button>
            </DownloadButton>
          </Box>
        </CardContent>
      </Card>
    )
  )
}

DownloadAccountInfo.propTypes = {
  // from HOC
  updateUserData: PropTypes.func.isRequired,

  firebaseUser: PropTypes.object.isRequired,
  userData: PropTypes.object.isRequired,

  onSubmitting: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool.isRequired
}

const mapStateToProps = ({ currentUser: { firebaseUser, userData } }: IRedisState) => {
  return {
    firebaseUser,
    userData: userData ||
      // @ts-ignore
      new IMap()
  }
}

export default compose(
  UpdateUserData,
  connect(mapStateToProps)
)(DownloadAccountInfo)
