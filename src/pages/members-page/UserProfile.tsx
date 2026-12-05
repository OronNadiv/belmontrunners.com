import * as PropTypes from 'prop-types'
import React, { useState } from 'react'
import initials from 'initials'
import {
  ADDRESS1,
  ADDRESS2,
  CITY,
  DISPLAY_NAME,
  EMAIL,
  GRAVATAR_URL,
  MEMBERS,
  ONLY_ME,
  PHONE,
  PHOTO_URL,
  STATE,
  ZIP
} from '../../fields'
import googleLibPhoneNumber from 'google-libphonenumber'
import {
  Close as CloseIcon,
  Email as EmailIcon,
  Group as GroupIcon,
  Home as HomeIcon,
  Person as PersonIcon,
  Smartphone as SmartPhoneIcon
} from '@mui/icons-material'
import {
  Avatar,
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  SnackbarContent,
  SwipeableDrawer,
  Typography,
  useMediaQuery
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { connect } from 'react-redux'
import { Map as IMap } from 'immutable'
import UpdateUserData from '../../components/HOC/UpdateUserData'
import { linkToFacebook } from '../../utilities/linkToFacebook'
import { findWhere } from 'underscore'
import { IRedisState, IUser, IUserOptionalProps, IUserPropsVisibility, VisibilityEnum } from '../../entities/User'
import { IUpdateUserData } from '../../reducers/currentUser'
import { User } from 'firebase/auth'
import { compose } from 'redux'

const defaultVisibility = {
  [EMAIL]: ONLY_ME,
  [PHONE]: ONLY_ME,
  [ADDRESS1]: ONLY_ME
}

const PNF = googleLibPhoneNumber.PhoneNumberFormat
const phoneUtil = googleLibPhoneNumber.PhoneNumberUtil.getInstance()
const DRAWER_WIDTH = 270

interface Props {
  onClose: () => void
  firebaseUser: User
  userData: any
  user: IUserOptionalProps
  updateUserData: IUpdateUserData
}

function UserProfile({ onClose, user, userData, updateUserData, firebaseUser }: Props) {
  const userDataJS: IUser = userData.toJS()
  const visibility: IUserPropsVisibility = userDataJS.visibility || {}
  const theme = useTheme()
  const isSmallDevice = useMediaQuery(theme.breakpoints.down('sm'))

  const AVATAR_WIDTH = 100
  const AVATAR_HEIGHT = 100

  const drawerPaperSx: { width?: string, minWidth?: number } = {}
  isSmallDevice && (drawerPaperSx.width = '100%')
  !isSmallDevice && (drawerPaperSx.minWidth = DRAWER_WIDTH)

  const [refs, setRefs] = useState<{ [key: string]: HTMLElement | null }>({})
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({})
  const [errorMessage, setErrorMessage] = useState('')

  function getPhone() {
    if (!user.phone) {
      return
    }
    const number = phoneUtil.parseAndKeepRawInput(user.phone, 'US')
    return phoneUtil.format(number, PNF.NATIONAL)
  }

  function getAddress() {
    if (
      user.address1 ||
      user.address2 ||
      user.city ||
      user.state ||
      user.zip
    ) {
      return (
        <div>
          {user.address1 && user.address1}
          {user.address1 && <br />}
          {user.address2 && user.address2}
          {user.address2 && <br />}
          {user.city && `${user.city}, `}
          {user.state && `${user.state} `}
          {user.zip && user.zip}
        </div>
      )
    }
    return null
  }

  const getKeyVal = (label: string,
                     icon: any,
                     currVisibility: VisibilityEnum,
                     onVisibilityChanged: (arg0: VisibilityEnum) => void,
                     value?: string | null | JSX.Element) => {
    const handleOpen = () => {
      openMenus[label] = true
      setOpenMenus({ ...openMenus })
    }

    const handleClose = () => {
      openMenus[label] = false
      setOpenMenus({ ...openMenus })
    }

    const handleRef = (ref: HTMLElement) => {
      refs[label] = ref
      setRefs(refs)
    }

    return (
      <Box
        sx={{
          mt: 2.5,
          p: 1.75,
          borderRadius: '12px',
          border: '1px solid var(--br-border, #e2e8f0)',
          backgroundColor: 'var(--br-surface-subtle, #f8fafc)',
          order: value ? 1 : 10000
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          {icon}
          <Box sx={{ fontSize: '0.94rem', color: value ? 'var(--br-heading, #0f172a)' : 'var(--br-muted, #64748b)', wordBreak: 'break-word' }}>
            {value || 'Not sharing'}
          </Box>
        </Box>
        {firebaseUser.uid === user.uid && (
          <Box sx={{ mt: 1, pl: 3.5 }}>
            <small onClick={handleOpen} ref={handleRef} style={{ cursor: 'pointer' }}>
              <span className="text-muted">Visible to: </span>
              <span style={{ fontWeight: 600 }}>
                {currVisibility === ONLY_ME && 'Only me'}
                {currVisibility === MEMBERS && 'Club members'}
              </span>
              <span style={{ color: 'var(--br-primary, #4f46e5)', fontWeight: 600 }}>
                {' '}
                (change)
              </span>
            </small>
          </Box>
        )}
        <Menu
          id="customized-menu"
          anchorEl={refs && refs[label]}
          keepMounted
          open={!!(openMenus && openMenus[label])}
          onClose={handleClose}
        >
          <MenuItem
            onClick={() => {
              onVisibilityChanged(VisibilityEnum.ONLY_ME)
              handleClose()
            }}
          >
            <ListItemIcon>
              <PersonIcon />
            </ListItemIcon>
            <ListItemText primary="Only me" />
          </MenuItem>
          <MenuItem
            onClick={() => {
              onVisibilityChanged(VisibilityEnum.MEMBERS)
              handleClose()
            }}
          >
            <ListItemIcon>
              <GroupIcon />
            </ListItemIcon>
            <ListItemText primary="Club members" />
          </MenuItem>
        </Menu>
      </Box>
    )
  }

  const handleVisibilityChanged = (keys: string[]) => {
    return async (val: VisibilityEnum) => {
      keys.forEach((key: string) => {
        visibility[key] = val
      })
      await updateUserData({ visibility }, { merge: true })
    }
  }

  const handleLinkToFacebook = async () => {
    try {
      await linkToFacebook(firebaseUser, userDataJS, updateUserData)
    } catch (error) {
      setErrorMessage('Operation failed')
    }
  }

  const connectedToFacebook = Boolean(
    findWhere(firebaseUser.providerData, { providerId: 'facebook.com' })
  )

  const avatarUrl =
    (user[PHOTO_URL] &&
      `${user[PHOTO_URL]}?width=${AVATAR_WIDTH}&&height=${AVATAR_HEIGHT}`) ||
    (user[GRAVATAR_URL] && `${user[GRAVATAR_URL]}?s=${AVATAR_WIDTH}`) ||
    null

  return (
    <SwipeableDrawer
      open
      anchor="right"
      onOpen={() => {
        // nothing to do here but this prop is still set as required.
      }}
      onClose={function() {onClose()}}
      sx={{ flexShrink: 0 }}
      PaperProps={{ sx: drawerPaperSx }}
    >
      {errorMessage && (
        <Snackbar
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'center'
          }}
          open
          autoHideDuration={10000}
          onClose={() => {
            setErrorMessage('')
          }}
        >
          <SnackbarContent
            aria-describedby="client-snackbar"
            style={{ backgroundColor: '#673ab7' }}
            message={errorMessage}
          />
        </Snackbar>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1.5 }}>
        <IconButton
          key="close"
          aria-label="Close"
          color="inherit"
          onClick={() => onClose()}
        >
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ px: 3.5, pb: 4 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <Avatar sx={{
            width: AVATAR_WIDTH,
            height: AVATAR_HEIGHT,
            backgroundColor: theme.palette.primary.main,
            boxShadow: '0 8px 24px -8px rgba(79, 70, 229, 0.35)'
          }} src={avatarUrl || undefined}>
            {
              !avatarUrl &&
              // @ts-ignore
              initials(user[DISPLAY_NAME])
            }
          </Avatar>
          <Typography
            variant="h6"
            sx={{ mt: 2, fontWeight: 700, color: 'var(--br-heading, #0f172a)' }}
          >
            {user[DISPLAY_NAME]}
          </Typography>
          {firebaseUser.uid === user.uid && !connectedToFacebook && (
            <Box sx={{ mt: 1 }}>
              <small>
                <span className="text-muted font-weight-bold">
                  Missing photo?{' '}
                </span>
                <span
                  style={{ cursor: 'pointer', color: 'var(--br-primary, #4f46e5)', fontWeight: 600 }}
                  onClick={handleLinkToFacebook}
                >
                  Link to Facebook
                </span>
              </small>
            </Box>
          )}
        </Box>
        <Divider sx={{ my: 3 }} />
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          {getKeyVal(
            'Email',
            <EmailIcon fontSize="small" sx={{ color: 'var(--br-primary, #4f46e5)', mt: '2px' }} />,
            visibility[EMAIL] || defaultVisibility[EMAIL],
            (val: VisibilityEnum) => handleVisibilityChanged([EMAIL])(val),
            user.email
          )}
          {getKeyVal(
            'Phone',
            <SmartPhoneIcon fontSize="small" sx={{ color: 'var(--br-primary, #4f46e5)', mt: '2px' }} />,
            visibility[PHONE] || defaultVisibility[PHONE],
            (val: VisibilityEnum) => handleVisibilityChanged([PHONE])(val),
            getPhone()
          )}
          {getKeyVal(
            'Address',
            <HomeIcon fontSize="small" sx={{ color: 'var(--br-primary, #4f46e5)', mt: '2px' }} />,
            visibility.address1 || defaultVisibility.address1,
            (val: VisibilityEnum) =>
              handleVisibilityChanged([ADDRESS1, ADDRESS2, CITY, STATE, ZIP])(val),
            getAddress()
          )}
        </Box>
      </Box>
    </SwipeableDrawer>
  )
}

UserProfile.propTypes = {
  user: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  updateUserData: PropTypes.func.isRequired,
  firebaseUser: PropTypes.object.isRequired,
  userData: PropTypes.object.isRequired
}

const mapStateToProps = ({
                           currentUser: {
                             firebaseUser,
                             userData
                           }
                         }: IRedisState) => {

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
)(UserProfile)
