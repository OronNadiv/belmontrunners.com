import { functions } from '../../firebase'
import React, { useCallback, useEffect, useState } from 'react'
import { DISPLAY_NAME, UID } from '../../fields'
import * as PropTypes from 'prop-types'
import { connect } from 'react-redux'
import {
  Avatar,
  Box,
  Chip,
  CircularProgress,
  Paper,
  Snackbar,
  Typography
} from '@mui/material'
import DirectionsRun from '@mui/icons-material/DirectionsRun'
import FuzzySearch from 'fuzzy-search'
import LoggedInState from '../../components/HOC/LoggedInState'
import UserProfile from './UserProfile'
import { useNavigate, useLocation } from 'react-router-dom'
import { compose, findWhere, isString, sortBy } from 'underscore'
import { MEMBERS, ROOT } from '../../urls'
import SearchBox from '../../components/SearchBox'
import { fromJS, List as IList, Map as IMap } from 'immutable'
import { getAvatar, IRedisState, IUser } from '../../entities/User'
import { User } from 'firebase/auth'
import { FunctionsError, httpsCallable } from 'firebase/functions'

interface Props {
  firebaseUser: User
  userData: any
}

function MembersPage({
  firebaseUser,
  userData
}: Props) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const userDataJS: IUser = userData.toJS()

  const [isLoading, setIsLoading] = useState(true)
  const [showError, setShowError] = useState(false)
  const [users, setUsers] = useState<IUser[]>([])
  // @ts-ignore
  const [filteredUsers, setFilteredUsers] = useState(new IList())

  useEffect(() => {
    if (!firebaseUser) {
      return
    }
    ;(async function () {
      try {
        const getMembers = httpsCallable(functions, 'getMembers')
        const resp: { data: IUser[] } = await getMembers() as { data: IUser[] }
        const data: IUser[] = sortBy(resp.data, (user: IUser) => {
          if (!user.displayName) {
            return
          }
          return user.uid === firebaseUser.uid
            ? '_'
            : user.displayName.toLowerCase()
        })
        setUsers(data)
      } catch (err) {
        console.warn('error from getMembers:', err)
        if (err) {
          const funcErr = err as FunctionsError
          if (funcErr.message) {
            const error = JSON.parse(funcErr.message)
            if (error.status === 403) {
              navigate(ROOT)
              return
            }
          }
        }
        console.error(err)
        setShowError(true)
      } finally {
        setIsLoading(false)
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser])

  const [selected, setSelected] = useState<IUser>()
  useEffect(() => {
    if (users.length === 0 || !isString(pathname)) {
      return
    }
    const pathnames = pathname.split('/').filter(val => !!val)
    if (pathnames.length < 2) {
      setSelected(undefined)
      return
    }
    const res = findWhere(users, { [UID]: pathnames[1] })
    if (res) {
      setSelected(res)
    } else {
      navigate(MEMBERS)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, pathname])

  const [search, setSearch] = useState('')

  const handleCardSelected = (user: IUser) => {
    navigate(`${MEMBERS}/${user.uid}`)
  }

  const handleDrawerClosed = () => {
    navigate(MEMBERS)
  }

  const applyFilter = useCallback(() => {
    let tmpUsers = users || []

    if (search) {
      const searcher = new FuzzySearch(users, [DISPLAY_NAME], {
        caseSensitive: false
      })
      tmpUsers = searcher.search(search)
    }
    setFilteredUsers(fromJS(tmpUsers))
  }, [users, search])

  useEffect(() => {
    applyFilter()
  }, [applyFilter])

  const renderMemberCards = () => {
    if (filteredUsers.size === 0) {
      return (
        <Box
          sx={{
            gridColumn: '1 / -1',
            textAlign: 'center',
            py: 5,
            color: 'var(--br-muted, #64748b)'
          }}
        >
          No members match &ldquo;{search}&rdquo;.
        </Box>
      )
    }

    return filteredUsers.map((item: any) => {
      const memberUser: IUser = item.toJS()
      const isSelf = memberUser.uid === firebaseUser.uid
      const resolvedPhotoURL = isSelf ? userDataJS.photoURL : memberUser.photoURL
      const avatarUrl = getAvatar({ ...memberUser, photoURL: resolvedPhotoURL })

      return (
        <Paper
          key={memberUser.uid}
          component="button"
          type="button"
          elevation={0}
          onClick={() => handleCardSelected(memberUser)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            p: 1.5,
            textAlign: 'left',
            cursor: 'pointer',
            borderRadius: '14px',
            border: isSelf
              ? '1.5px solid var(--br-primary, #4f46e5)'
              : '1px solid var(--br-border, #e2e8f0)',
            backgroundColor: isSelf
              ? 'var(--br-primary-soft, #eef2ff)'
              : 'var(--br-surface, #ffffff)',
            transition: 'border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease',
            '&:hover': {
              borderColor: 'var(--br-primary, #4f46e5)',
              boxShadow: '0 8px 20px -10px rgba(79, 70, 229, 0.28)',
              transform: 'translateY(-1px)'
            }
          }}
        >
          <Avatar
            sx={{
              width: 42,
              height: 42,
              backgroundColor: 'var(--br-primary, #4f46e5)',
              flexShrink: 0
            }}
            src={avatarUrl}
          >
            {!avatarUrl && <DirectionsRun fontSize="small" />}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              sx={{
                fontWeight: 600,
                fontSize: '0.94rem',
                color: 'var(--br-heading, #0f172a)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {memberUser.displayName}
            </Typography>
            {isSelf && (
              <Typography
                variant="caption"
                sx={{ color: 'var(--br-primary, #4f46e5)', fontWeight: 600 }}
              >
                You
              </Typography>
            )}
          </Box>
        </Paper>
      )
    })
  }

  if (!firebaseUser) {
    return <></>
  }

  return (
    <Box sx={{ maxWidth: 1080, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 4, sm: 5 } }}>
      {showError && (
        <Snackbar
          open
          autoHideDuration={6000}
          message={'Oops! Something went wrong.'}
        />
      )}
      {!!selected && (
        <UserProfile
          // @ts-ignore
          user={selected}
          style={{ width: 250 }}
          onClose={handleDrawerClosed}
        />
      )}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 1
        }}
      >
        <Box>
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
            Club Members
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)', mt: 0.5 }}>
            Select a member to view contact details they have shared with the club
          </Typography>
        </Box>
        {!isLoading && (
          <Chip
            label={`${users.length} ${users.length === 1 ? 'member' : 'members'}`}
            size="small"
            sx={{
              backgroundColor: 'var(--br-primary-soft, #eef2ff)',
              color: 'var(--br-primary-dark, #3730a3)',
              fontWeight: 600
            }}
          />
        )}
      </Box>

      <SearchBox onChange={setSearch} placeholder="Search members by name..." />

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          borderRadius: '16px',
          border: '1px solid var(--br-border, #e2e8f0)',
          backgroundColor: 'var(--br-surface-subtle, #f8fafc)'
        }}
      >
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 1.5
            }}
          >
            {renderMemberCards()}
          </Box>
        )}
      </Paper>
    </Box>
  )
}

MembersPage.propTypes = {
  firebaseUser: PropTypes.object.isRequired,
  userData: PropTypes.object.isRequired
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
  LoggedInState(),
  connect(mapStateToProps)
)(MembersPage)
