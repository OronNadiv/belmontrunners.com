import { auth } from '../firebase'
import {
  Avatar,
  ClickAwayListener,
  Divider,
  Grow,
  MenuItem,
  MenuList,
  Paper,
  Popper
} from '@mui/material'
import React, { useEffect, useState } from 'react'
import { ACCOUNT, CONTACTS, PROFILE, ROOT, USERS } from '../urls'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import LoggedInState from './HOC/LoggedInState'
import { Map as IMap } from 'immutable'
import {
  KeyboardArrowDown as ArrowDropDownIcon,
  KeyboardArrowUp as ArrowDropUpIcon
} from '@mui/icons-material'
import initials  from 'initials'
import { useNavigate } from 'react-router-dom'
import { compose } from 'underscore'
import gravatar from 'gravatar'
import { getAvatar, IRedisState, IUser } from '../entities/User'
import { signOut } from 'firebase/auth'

interface Props {
  allowUsersPage: boolean
  allowContactsPage: boolean
  userData: any
  isLightSurface?: boolean
}

function Profile({ allowUsersPage, allowContactsPage, userData, isLightSurface = false }: Props) {
  const navigate = useNavigate()
  const anchorRef: any = React.useRef(null)
  const [open, setOpen] = React.useState(false)
  const [isGravatarFetched, setIsGravatarFetched] = useState(false)
  const [gravatarUrl, setGravatarUrl] = useState('')
  const userDataJS: IUser = userData.toJS()

  useEffect(() => {
    if (!userData || isGravatarFetched) {
      return
    }
    const func = async () => {
      if (!userDataJS.photoURL && !isGravatarFetched && userDataJS.email) {
        console.log('userData[EMAIL]:', userDataJS.email)
        const uri = gravatar.url(userDataJS.email, {
          protocol: 'https',
          default: '404'
        })
        try {
          const res = await window.fetch(uri)
          if (res.ok) {
            setGravatarUrl(uri)
          }
        } catch (error) {
          console.log('after RP-EXCEPTION', error)
        } finally {
          setIsGravatarFetched(true)
        }
      }
    }

    func()
  }, [userData, isGravatarFetched, userDataJS.email, userDataJS.photoURL])

  function handleToggle() {
    setOpen(prevOpen => !prevOpen)
  }

  const handleClose = (url: string) => (event: any) => {
    if (anchorRef.current && event && anchorRef.current.contains(event.target)) {
      return
    }
    url && navigate(url)

    setOpen(false)
  }


  if (!userDataJS.photoURL && !isGravatarFetched) {
    return null
  }
  // Here we may set it to gravatarUrl.
  // It takes care of new users who just created an account
  // but hadn't had the function job that checks whether they have
  // Gravatar or not.
  const avatarUrl = getAvatar(userDataJS) || gravatarUrl
  return (
    <>
      <div
        style={{ alignItems: 'center', cursor: 'pointer', display: 'flex' }}
        ref={anchorRef}
        onClick={handleToggle}
      >
        <Avatar sx={{
          cursor: 'pointer',
          width: 36,
          height: 36,
          backgroundColor: 'var(--br-primary, #4f46e5)',
          fontSize: 13,
          fontWeight: 600,
          border: isLightSurface
            ? '2px solid rgba(79, 70, 229, 0.2)'
            : '2px solid rgba(255, 255, 255, 0.7)'
        }} src={avatarUrl}>
          {
            !avatarUrl &&
            // @ts-ignore
            initials(userDataJS.displayName)
          }
        </Avatar>
        <div>
          {open ? (
            <ArrowDropUpIcon sx={{ color: isLightSurface ? 'var(--br-heading, #0f172a)' : '#ffffff', height: 22, width: 22 }} />
          ) : (
            <ArrowDropDownIcon sx={{ color: isLightSurface ? 'var(--br-heading, #0f172a)' : '#ffffff', height: 22, width: 22 }} />
          )}
        </div>
      </div>
      <Popper
        open={open}
        anchorEl={anchorRef.current}
        transition
        placement="bottom-end"
        sx={{ zIndex: 10000 }}
      >
        {({TransitionProps}) => (
          <Grow {...TransitionProps} style={{transformOrigin: 'center top'}}>
            <Paper
              id="menu-list-grow"
              sx={{
                mt: 1,
                borderRadius: '12px',
                border: '1px solid var(--br-border, #e2e8f0)',
                boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.16)',
                minWidth: 168
              }}
            >
              <ClickAwayListener onClickAway={handleClose('')}>
                <MenuList sx={{ py: 0.75 }}>
                  <MenuItem
                    onClick={handleClose(PROFILE)}
                    sx={{ padding: '10px 20px', fontSize: '0.92rem' }}
                  >
                    Profile
                  </MenuItem>
                  <MenuItem
                    onClick={handleClose(ACCOUNT)}
                    sx={{ padding: '10px 20px', fontSize: '0.92rem' }}
                  >
                    Account
                  </MenuItem>
                  {allowUsersPage && (
                    <MenuItem
                      onClick={handleClose(USERS)}
                      sx={{ padding: '10px 20px', fontSize: '0.92rem' }}
                    >
                      Users
                    </MenuItem>
                  )}
                  {allowContactsPage && (
                    <MenuItem
                      onClick={handleClose(CONTACTS)}
                      sx={{ padding: '10px 20px', fontSize: '0.92rem' }}
                    >
                      Contacts
                    </MenuItem>
                  )}
                  <Divider sx={{ my: 0.5 }} />
                  <MenuItem
                    onClick={event => signOut(auth).then(
                      function (){
                        handleClose(ROOT)(event)
                      }
                    )}
                    sx={{ padding: '10px 20px', fontSize: '0.92rem' }}
                  >
                    Sign out
                  </MenuItem>
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
    </>
  )
}

Profile.propTypes = {
  allowUsersPage: PropTypes.bool.isRequired,
  allowContactsPage: PropTypes.bool.isRequired,
  userData: PropTypes.object.isRequired,
  isLightSurface: PropTypes.bool
}

const mapStateToProps = ({currentUser: {permissions, firebaseUser, userData}}: IRedisState) => {
  return {
    allowUsersPage:
      !!firebaseUser &&
      (!!permissions.usersRead[firebaseUser.uid] ||
        !!permissions.usersWrite[firebaseUser.uid]),
    allowContactsPage:
      !!firebaseUser &&
      (!!permissions.contactsRead[firebaseUser.uid] ||
        !!permissions.contactsWrite[firebaseUser.uid]),
    // @ts-ignore
    userData: userData ||
      // @ts-ignore
      new IMap()
  }
}

export default compose(
  LoggedInState({name: 'Profile'}),
  connect(mapStateToProps)
)(Profile)
