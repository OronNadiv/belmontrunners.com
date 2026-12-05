import React, { useEffect, useState } from 'react'
import {
  AppBar,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  SwipeableDrawer,
  Toolbar,
  Typography,
  useMediaQuery
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  AccountCircle as ProfileIcon,
  Close as CloseIcon,
  Contacts as ContactsIcon,
  DirectionsRun as DirectionsRunIcon,
  ExitToApp as SignInIcon,
  Home as HomeIcon,
  Menu as MenuIcon,
  People as MembersIcon,
  PeopleOutline as UsersIcon,
  PersonAdd as JoinUsIcon,
  PowerSettingsNew as SignOutIcon,
  SupervisedUserCircle as LeadershipIcon,
  Schedule as ScheduleIcon,
  QuestionAnswer as FAQIcon,
  Settings as AccountIcon
} from '@mui/icons-material'
import Profile from './Profile'
import {
  ACCOUNT,
  CONTACTS,
  FAQ,
  FORGOT_PASSWORD,
  JOIN,
  ABOUT_US,
  MEMBERS,
  PROFILE,
  RESET_PASSWORD,
  ROOT,
  SIGN_IN,
  USERS,
  SCHEDULE
} from '../urls'
import { Link, useLocation } from 'react-router-dom'
import { connect } from 'react-redux'
import calc from '../utilities/membershipUtils'
import { User } from 'firebase/auth'
import { IRedisState, IUser } from '../entities/User'
import { auth } from '../firebase'

const TOOLBAR_HEIGHT = 72
const DRAWER_WIDTH = 280

interface Props {
  isCurrentUserLoaded: boolean
  firebaseUser: User
  allowUsersPage: boolean
  allowContactsPage: boolean
  isMember: boolean
}

function BrandWordmark({ isLightSurface }: { isLightSurface: boolean }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        textDecoration: 'none'
      }}
    >
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: '10px',
          backgroundColor: 'var(--br-primary, #4f46e5)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px -2px rgba(79, 70, 229, 0.45)',
          flexShrink: 0
        }}
      >
        <DirectionsRunIcon sx={{ color: '#ffffff', fontSize: 20 }} />
      </Box>
      <Typography
        component="span"
        sx={{
          fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
          fontWeight: 700,
          fontSize: '1.08rem',
          letterSpacing: '-0.02em',
          color: isLightSurface ? 'var(--br-heading, #0f172a)' : '#ffffff',
          whiteSpace: 'nowrap',
          transition: 'color 220ms ease'
        }}
      >
        Belmont Runners
      </Typography>
    </Box>
  )
}

function Header({
  isCurrentUserLoaded,
  firebaseUser,
  allowUsersPage,
  allowContactsPage,
  isMember
}: Props) {
  const { pathname } = useLocation()
  const [transparentBackground, setTransparentBackground] = useState(true)
  const [showDrawer, setShowDrawer] = useState(false)

  useEffect(() => {
    const evalBackground = () => {
      if (
        pathname !== ROOT &&
        pathname !== SIGN_IN &&
        pathname !== FORGOT_PASSWORD &&
        pathname !== RESET_PASSWORD
      ) {
        setTransparentBackground(false)
        return
      }
      const navOffsetTop: number = TOOLBAR_HEIGHT + 50
      const scroll = window.scrollY
      setTransparentBackground(scroll < navOffsetTop)
    }
    window.addEventListener('scroll', evalBackground)
    evalBackground()
    return () => {
      window.removeEventListener('scroll', evalBackground)
    }
  }, [pathname])

  const theme = useTheme()
  const isSmallDevice = useMediaQuery(theme.breakpoints.down('md'))
  const isOverHero = transparentBackground && !isSmallDevice
  const isLightSurface = !isOverHero

  const appBarSx = isOverHero
    ? {
        position: 'absolute' as const,
        top: 0,
        backgroundColor: 'transparent',
        backgroundImage: 'none',
        boxShadow: 'none',
        transition: 'background-color 250ms ease, box-shadow 250ms ease'
      }
    : {
        position: 'fixed' as const,
        top: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
        boxShadow: '0 4px 20px -4px rgba(15, 23, 42, 0.08)',
        transition: 'background-color 250ms ease, box-shadow 250ms ease'
      }

  const getNavLinkSx = (active: boolean) => ({
    fontFamily: "var(--br-font-body, 'Inter', sans-serif)",
    fontSize: '0.92rem',
    fontWeight: active ? 600 : 500,
    color: isLightSurface
      ? active
        ? 'var(--br-primary, #4f46e5)'
        : 'var(--br-heading, #0f172a)'
      : '#ffffff',
    padding: '7px 14px',
    borderRadius: '9999px',
    backgroundColor: active
      ? isLightSurface
        ? 'var(--br-primary-soft, #eef2ff)'
        : 'rgba(255, 255, 255, 0.16)'
      : 'transparent',
    transition: 'background-color 180ms ease, color 180ms ease',
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    whiteSpace: 'nowrap',
    '&:hover': {
      backgroundColor: isLightSurface
        ? 'rgba(15, 23, 42, 0.05)'
        : 'rgba(255, 255, 255, 0.14)',
      color: isLightSurface ? 'var(--br-primary, #4f46e5)' : '#ffffff'
    }
  })

  const handleOpenDrawer = () => {
    setShowDrawer(true)
  }

  const handleDrawerClose = (event: { type?: string; key?: string } = {}) => {
    if (event.type === 'keydown' && (event.key === 'Tab' || event.key === 'Shift')) {
      return
    }
    setShowDrawer(false)
  }

  const isSignedOut: boolean = isCurrentUserLoaded && !firebaseUser
  const isSignedIn: boolean = isCurrentUserLoaded && !!firebaseUser

  return (
    <Box sx={{ flexGrow: 1, height: isOverHero ? 0 : TOOLBAR_HEIGHT }}>
      <AppBar sx={appBarSx}>
        {isSmallDevice && (
          <SwipeableDrawer
            sx={{ width: DRAWER_WIDTH, flexShrink: 0 }}
            anchor="right"
            open={showDrawer}
            onOpen={handleOpenDrawer}
            PaperProps={{
              sx: {
                width: DRAWER_WIDTH,
                borderTopLeftRadius: '16px',
                borderBottomLeftRadius: '16px'
              }
            }}
            onClose={handleDrawerClose}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 2,
                height: TOOLBAR_HEIGHT
              }}
            >
              <BrandWordmark isLightSurface />
              <IconButton
                onClick={() => handleDrawerClose()}
                aria-label="Close navigation menu"
                sx={{ color: 'var(--br-heading, #0f172a)' }}
              >
                <CloseIcon />
              </IconButton>
            </Box>
            <Divider />
            <List sx={{ px: 1.5, py: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {isSignedOut && (
                <Link to={SIGN_IN} onClick={() => handleDrawerClose()}>
                  <ListItem disablePadding>
                    <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === SIGN_IN}>
                      <ListItemIcon sx={{ minWidth: 38 }}><SignInIcon color="primary" /></ListItemIcon>
                      <ListItemText primary="Sign in" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                    </ListItemButton>
                  </ListItem>
                </Link>
              )}
              {isSignedOut && (
                <Link to={{ pathname: JOIN }} onClick={() => handleDrawerClose()}>
                  <ListItem disablePadding>
                    <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === JOIN}>
                      <ListItemIcon sx={{ minWidth: 38 }}><JoinUsIcon color="primary" /></ListItemIcon>
                      <ListItemText primary="Join us" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                    </ListItemButton>
                  </ListItem>
                </Link>
              )}
              {isSignedIn && (
                <Link to={ROOT} onClick={() => handleDrawerClose()}>
                  <ListItem disablePadding>
                    <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === ROOT}>
                      <ListItemIcon sx={{ minWidth: 38 }}><HomeIcon color="primary" /></ListItemIcon>
                      <ListItemText primary="Home" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                    </ListItemButton>
                  </ListItem>
                </Link>
              )}
              {isSignedIn && (
                <>
                  <Link to={PROFILE} onClick={() => handleDrawerClose()}>
                    <ListItem disablePadding>
                      <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === PROFILE}>
                        <ListItemIcon sx={{ minWidth: 38 }}><ProfileIcon color="primary" /></ListItemIcon>
                        <ListItemText primary="Profile" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                      </ListItemButton>
                    </ListItem>
                  </Link>
                  <Link to={ACCOUNT} onClick={() => handleDrawerClose()}>
                    <ListItem disablePadding>
                      <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === ACCOUNT}>
                        <ListItemIcon sx={{ minWidth: 38 }}><AccountIcon color="primary" /></ListItemIcon>
                        <ListItemText primary="Account" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                      </ListItemButton>
                    </ListItem>
                  </Link>
                </>
              )}

              <Link to={ABOUT_US} onClick={() => handleDrawerClose()}>
                <ListItem disablePadding>
                  <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === ABOUT_US}>
                    <ListItemIcon sx={{ minWidth: 38 }}><LeadershipIcon color="primary" /></ListItemIcon>
                    <ListItemText primary="About Us" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                  </ListItemButton>
                </ListItem>
              </Link>

              <Link to={SCHEDULE} onClick={() => handleDrawerClose()}>
                <ListItem disablePadding>
                  <ListItemButton sx={{ borderRadius: '10px' }}>
                    <ListItemIcon sx={{ minWidth: 38 }}><ScheduleIcon color="primary" /></ListItemIcon>
                    <ListItemText primary="Schedule" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                  </ListItemButton>
                </ListItem>
              </Link>

              <Link to={FAQ} onClick={() => handleDrawerClose()}>
                <ListItem disablePadding>
                  <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === FAQ}>
                    <ListItemIcon sx={{ minWidth: 38 }}><FAQIcon color="primary" /></ListItemIcon>
                    <ListItemText primary="FAQ" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                  </ListItemButton>
                </ListItem>
              </Link>

              {isMember && (
                <Link to={MEMBERS} onClick={() => handleDrawerClose()}>
                  <ListItem disablePadding>
                    <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname.startsWith(MEMBERS)}>
                      <ListItemIcon sx={{ minWidth: 38 }}><MembersIcon color="primary" /></ListItemIcon>
                      <ListItemText primary="Members" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                    </ListItemButton>
                  </ListItem>
                </Link>
              )}

              {allowUsersPage && (
                <Link to={USERS} onClick={() => handleDrawerClose()}>
                  <ListItem disablePadding>
                    <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === USERS}>
                      <ListItemIcon sx={{ minWidth: 38 }}><UsersIcon color="primary" /></ListItemIcon>
                      <ListItemText primary="Users" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                    </ListItemButton>
                  </ListItem>
                </Link>
              )}

              {allowContactsPage && (
                <Link to={CONTACTS} onClick={() => handleDrawerClose()}>
                  <ListItem disablePadding>
                    <ListItemButton sx={{ borderRadius: '10px' }} selected={pathname === CONTACTS}>
                      <ListItemIcon sx={{ minWidth: 38 }}><ContactsIcon color="primary" /></ListItemIcon>
                      <ListItemText primary="Contacts" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                    </ListItemButton>
                  </ListItem>
                </Link>
              )}

              {isSignedIn && (
                <>
                  <Divider sx={{ my: 1 }} />
                  <Link
                    to={ROOT}
                    onClick={async () => {
                      handleDrawerClose()
                      await auth.signOut()
                    }}
                  >
                    <ListItem disablePadding>
                      <ListItemButton sx={{ borderRadius: '10px' }}>
                        <ListItemIcon sx={{ minWidth: 38 }}><SignOutIcon color="primary" /></ListItemIcon>
                        <ListItemText primary="Sign out" sx={{ color: 'var(--br-heading, #0f172a)' }} />
                      </ListItemButton>
                    </ListItem>
                  </Link>
                </>
              )}
            </List>
          </SwipeableDrawer>
        )}

        <Toolbar
          sx={{
            height: TOOLBAR_HEIGHT,
            maxWidth: '1200px',
            width: '100%',
            mx: 'auto',
            px: { xs: 2, md: 3 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2
          }}
        >
          <Link to={ROOT} aria-label="Belmont Runners home" style={{ textDecoration: 'none' }}>
            <BrandWordmark isLightSurface={isLightSurface} />
          </Link>

          {!isSmallDevice && (
            <Box
              component="nav"
              aria-label="Primary navigation"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}
            >
              <Box component={Link} to={SCHEDULE} sx={getNavLinkSx(false)}>
                Schedule
              </Box>
              <Box component={Link} to={ABOUT_US} sx={getNavLinkSx(pathname === ABOUT_US)}>
                About Us
              </Box>
              <Box component={Link} to={FAQ} sx={getNavLinkSx(pathname === FAQ)}>
                FAQ
              </Box>
              {isMember && (
                <Box
                  component={Link}
                  to={MEMBERS}
                  sx={getNavLinkSx(pathname.startsWith(MEMBERS))}
                >
                  Members
                </Box>
              )}
            </Box>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
            {isSmallDevice && (
              <IconButton
                edge="end"
                aria-label="Menu"
                onClick={() => setShowDrawer(!showDrawer)}
                sx={{ color: isLightSurface ? 'var(--br-heading, #0f172a)' : '#ffffff' }}
              >
                <MenuIcon fontSize="large" />
              </IconButton>
            )}
            {!isSmallDevice && isSignedIn && <Profile isLightSurface={isLightSurface} />}
            {!isSmallDevice && isSignedOut && (
              <Link to={SIGN_IN} style={{ textDecoration: 'none' }}>
                <Button
                  variant="text"
                  sx={{
                    color: isLightSurface ? 'var(--br-heading, #0f172a)' : '#ffffff',
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: '9999px',
                    px: 2,
                    '&:hover': {
                      backgroundColor: isLightSurface
                        ? 'rgba(15, 23, 42, 0.05)'
                        : 'rgba(255, 255, 255, 0.14)'
                    }
                  }}
                >
                  Sign in
                </Button>
              </Link>
            )}
            {!isSmallDevice && isSignedOut && pathname.trim() !== JOIN && (
              <Link to={{ pathname: JOIN }} style={{ textDecoration: 'none' }}>
                <Button
                  variant="contained"
                  color="primary"
                  sx={{
                    borderRadius: '9999px',
                    px: 2.5,
                    py: 0.9,
                    textTransform: 'none',
                    fontWeight: 600,
                    backgroundColor: 'var(--br-primary, #4f46e5)',
                    boxShadow: '0 4px 14px -2px rgba(79, 70, 229, 0.45)',
                    '&:hover': {
                      backgroundColor: 'var(--br-primary-dark, #3730a3)'
                    }
                  }}
                >
                  Join Us
                </Button>
              </Link>
            )}
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  )
}

const mapStateToProps = ({ currentUser: { isCurrentUserLoaded, firebaseUser, permissions, userData } }: IRedisState) => {
  const userDataJS: IUser = userData ? userData.toJS() : undefined
  return {
    allowUsersPage: !firebaseUser ? false : !!(permissions.usersRead[firebaseUser.uid] || permissions.usersWrite[firebaseUser.uid]),
    allowContactsPage: !firebaseUser ? false : !!(permissions.contactsRead[firebaseUser.uid] || permissions.contactsWrite[firebaseUser.uid]),
    isMember: userData && calc(userDataJS).isAMember,
    isCurrentUserLoaded,
    firebaseUser
  }
}

export default connect(mapStateToProps)(Header)
