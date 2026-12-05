import React, { useCallback, useEffect, useState } from 'react'
import MUIDataTable from 'mui-datatables'
import { User } from 'firebase/auth'
import { doc, collection, setDoc, getDocs } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import DeleteIcon from '@mui/icons-material/Delete'
import * as PropTypes from 'prop-types'
import {
  ADDRESS1,
  ADDRESS2,
  CITY,
  CREATED_AT,
  DISPLAY_NAME,
  EMAIL,
  EMAIL_VERIFIED,
  GENDER,
  MEMBERSHIP_EXPIRES_AT,
  NOT_INTERESTED_IN_BECOMING_A_MEMBER,
  PHONE,
  PHOTO_URL,
  STATE,
  UID,
  ZIP
} from '../../fields'
import dayjs from 'dayjs'
import LoggedInState from '../../components/HOC/LoggedInState'
import { animateScroll } from 'react-scroll'
import googleLibPhoneNumber from 'google-libphonenumber'
import _, { compose } from 'underscore'
import { connect } from 'react-redux'
import { Avatar, Box, Checkbox, CircularProgress, IconButton, Paper, Typography } from '@mui/material'
import { getAvatar, IRedisState, IUser } from '../../entities/User'
import { ROOT } from '../../urls'
import { Navigate } from 'react-router-dom'
import ConfirmDeletion from './ConfirmDeletion'
import calc from '../../utilities/membershipUtils'
import { sanitizeCsvValue } from '../../utilities/csvSanitizer'
import { firestore, functions } from '../../firebase'
import { useWindowDimensions } from '../../utilities/getWindowDimentions';

const PNF = googleLibPhoneNumber.PhoneNumberFormat
const phoneUtil = googleLibPhoneNumber.PhoneNumberUtil.getInstance()

const MEMBERSHIP_EXPIRES_AT_FORMAT = 'YYYY-MM-DD HH:mm'
const MEMBERSHIP_STATUS = 'MEMBERSHIP_STATUS'

interface Props {
  firebaseUser: User,
  allowRead: boolean,
  allowWrite: boolean
  allowDelete: boolean
}

interface IUserWithMembershipStatus extends IUser {
  [MEMBERSHIP_STATUS]: string
}


function UsersPage({ firebaseUser, allowDelete, allowRead, allowWrite }: Props) {
  const [rows, setRows] = useState<IUserWithMembershipStatus[]>([])
  const [rowToDelete, setRowToDelete] = useState<IUserWithMembershipStatus | undefined>()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadMembers = useCallback(async () => {
    const usersRef = collection(firestore, 'users')
    const docs = await getDocs(usersRef)
    // exception will be handled by ErrorBoundary
    const res: any = []
    docs.forEach((docData) => {
      try {
        const data: IUser = docData.data() as IUser
        if (data.phone) {
          const number = phoneUtil.parseAndKeepRawInput(data.phone, 'US')
          data.phone = phoneUtil.format(number, PNF.NATIONAL)
        } else {
          data.phone = ''
        }
        data.photoURL = getAvatar(data)

        const userData: IUserWithMembershipStatus = {
          [UID]: docData.id,
          [PHOTO_URL]: data.photoURL || '',
          [DISPLAY_NAME]: data.displayName,
          [EMAIL]: data.email,
          [ADDRESS1]: data.address1 || '',
          [ADDRESS2]: data.address2 || '',
          [CITY]: (data.city || '').toLowerCase().trim()
            .split(' ')
            .map((s: string) => s.charAt(0).toUpperCase() + s.substring(1))
            .join(' '),
          [STATE]: data.state || '',
          [ZIP]: data.zip || '',
          [GENDER]: data.gender || '',
          [CREATED_AT]: data.createdAt ? dayjs(data.createdAt).format(MEMBERSHIP_EXPIRES_AT_FORMAT) : '',
          [MEMBERSHIP_EXPIRES_AT]: data.membershipExpiresAt ? dayjs(data.membershipExpiresAt).format(MEMBERSHIP_EXPIRES_AT_FORMAT) : '',
          [MEMBERSHIP_STATUS]: '',
          [EMAIL_VERIFIED]: !!data.emailVerified,
          [NOT_INTERESTED_IN_BECOMING_A_MEMBER]: !!data.notInterestedInBecomingAMember
        }

        try {
          const calc1 = calc(userData)
          if (calc1.isAMember) {
            userData[MEMBERSHIP_STATUS] = 'Is a member'
          } else if (calc1.isMembershipExpired) {
            userData[MEMBERSHIP_STATUS] = 'Was a member'
          } else if (calc1.wasNeverAMember) {
            userData[MEMBERSHIP_STATUS] = 'Not a member'
          } else if (calc1.isMembershipExpiresSoon) {
            userData[MEMBERSHIP_STATUS] = 'Membership expires soon'
          } else {
            throw new Error(`Unknown membership status.  calc: ${JSON.stringify(calc1)}`)
          }
        } catch (error) {
          console.error(error)
          console.error(error)
        }

        res.push(userData)
      } catch (err) {
        console.error('ERROR PROCESSING USER.',
          'err:', err)
      }
    })
    setRows(res)
  }, [])

  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [firebaseUser])

  useEffect(() => {
    allowRead && loadMembers()
  }, [allowRead, loadMembers])

  const { height } = useWindowDimensions();

  const handleNotInterested = async (userData: IUserWithMembershipStatus, isChecked: boolean) => {
    const userRef = doc(firestore, `users/${userData.uid}`)
    await setDoc(userRef, { [NOT_INTERESTED_IN_BECOMING_A_MEMBER]: isChecked }, { merge: true })
  }

  const columns = [
    {
      name: PHOTO_URL,
      label: 'Photo',
      options: {
        filter: false,
        searchable: false,
        // eslint-disable-next-line react/display-name
        customBodyRender: (value: any, tableMeta: any, updateValue: (s: any, c: any, p: any) => any) => {
          // console.log(tableMeta)
          return value ?
            <Avatar style={{ width: 40, height: 40, backgroundColor: 'rgb(98, 71, 234)', fontSize: 13.33333 }}
                    src={value} />
            : ''
        }
      }
    },
    {
      name: DISPLAY_NAME,
      label: 'Name',
      options: {
        filter: false
      }
    },
    {
      name: EMAIL,
      label: 'Email',
      options: {
        filter: false
      }
    },
    {
      name: PHONE,
      label: 'Phone',
      options: {
        filter: false,
        searchable: false
      }
    },
    {
      name: ADDRESS1,
      label: 'Address1',
      options: {
        filter: false
      }
    },
    {
      name: ADDRESS2,
      label: 'Address2',
      options: {
        filter: false
      }
    },
    {
      name: CITY,
      label: 'City'
    },
    {
      name: STATE,
      label: 'State'
    },
    {
      name: ZIP,
      label: 'Zip'
    },
    {
      name: GENDER,
      label: 'Gender',
      options: {
        searchable: false
      }
    },
    {
      name: NOT_INTERESTED_IN_BECOMING_A_MEMBER,
      label: 'Not interested in becoming a member',
      options: {
        searchable: false,

        // eslint-disable-next-line react/display-name
        customBodyRender: (value: any, tableMeta: any, updateValue: (s: any, c: any, p: any) => any) => {
          // console.log(tableMeta)

          try {
            if (!tableMeta.rowData) {
              return value
            }
            const userData = _.findWhere(rows, { [UID]: tableMeta.rowData[0] }) as IUserWithMembershipStatus
            if (!userData) {
              return value
            }

            return (
              <Checkbox
                checked={!!value}
                disabled={!allowWrite || calc(userData).isAMember}
                onChange={async (event, isChecked) => {
                  try {
                    await handleNotInterested(userData, isChecked)
                    updateValue(isChecked, undefined, undefined)
                  } catch (error) {
                    console.error(error)
                    console.error(error)
                  }
                }}
              />
            )
          } catch (error) {
            console.error(error)
            console.error(error)
            return value
          }
        }
      }
    },
    {
      name: MEMBERSHIP_EXPIRES_AT,
      label: 'Membership Expires',
      options: {
        filter: false,
        searchable: false
      }
    },
    {
      name: MEMBERSHIP_STATUS,
      label: 'Membership Status',
      options: {}
    },
    {
      name: CREATED_AT,
      label: 'Account Creation',
      options: {
        filter: false,
        searchable: false
      }
    },
    {
      name: EMAIL_VERIFIED,
      label: 'Email Verified',
      options: {
        searchable: false,
        // eslint-disable-next-line react/display-name
        customBodyRender: (value: any) => {
          return (
            <Checkbox
              checked={value}
              disabled
            />
          )
        }

      }
    }
  ]

  columns.unshift({
    name: UID,
    options: {
      display: false,
      // @ts-ignore
      filter: false
    }
  })

  if (firebaseUser && !allowRead) {
    return <Navigate to={ROOT} replace />
  }

  return (
    <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 4, sm: 5 } }}>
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
          Users Management
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)', mt: 0.5 }}>
          View, edit, export, or remove registered club accounts
        </Typography>
      </Box>

      {rowToDelete && (
        <ConfirmDeletion
          row={rowToDelete}
          onClose={async (shouldDelete: boolean) => {
            const row = rowToDelete
            try {
              if (!shouldDelete) {
                setRowToDelete(undefined)
                return
              }
              setIsSubmitting(true)
              await httpsCallable(functions, 'deleteUser')({ [UID]: row[UID] })
              console.log('Deleted successfully')
              setRowToDelete(undefined)
              await loadMembers()
            } catch (error) {
              console.error(error)
              console.log('Deletion failed.',
                'error:', error)
            } finally {
              setIsSubmitting(false)
            }
          }}
        />
      )}

      {!rows.length ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Paper
          elevation={0}
          sx={{
            borderRadius: '16px',
            border: '1px solid var(--br-border, #e2e8f0)',
            overflow: 'hidden'
          }}
        >
          <MUIDataTable
            title={'Users List'}
            data={rows}
            columns={columns}
            options={{
              elevation: 0,
              selectableRows: allowDelete ? 'single' : 'none',
              print: false,
              rowsPerPage: 100,
              rowsPerPageOptions: [50, 100, 250],
              tableBodyMaxHeight: `${height / 1.5}px`,
              onDownload: (buildHead, buildBody, cols, tableData) => {
                const safeData = tableData.map((entry: any) => ({
                  ...entry,
                  data: Array.isArray(entry.data)
                    ? entry.data.map((cell: any) => sanitizeCsvValue(cell))
                    : entry.data
                }))
                return `\uFEFF${buildHead(cols)}${buildBody(safeData)}`
              },
              customToolbarSelect: (selectedRows) => {
                const { dataIndex } = selectedRows.data[0]
                const row = rows[dataIndex]
                return allowDelete && (
                  <IconButton
                    aria-label="Delete"
                    disabled={isSubmitting}
                    onClick={() => {
                      row && setRowToDelete(row)
                    }}
                  >
                    <DeleteIcon />
                  </IconButton>
                )
              }
            }}
          />
        </Paper>
      )}
    </Box>
  )
}

UsersPage.propTypes = {
  allowRead: PropTypes.bool.isRequired,
  allowWrite: PropTypes.bool.isRequired,
  allowDelete: PropTypes.bool.isRequired,
  firebaseUser: PropTypes.object.isRequired
}

const mapStateToProps = ({ currentUser: { permissions, firebaseUser } }: IRedisState) => {
  if (!firebaseUser) {
    throw new Error('missing current user')
  }
  const uid = firebaseUser.uid
  return {
    allowRead: permissions && permissions.usersRead[uid],
    allowWrite: permissions && permissions.usersWrite[uid],
    allowDelete: permissions && permissions.usersDelete[uid],
    firebaseUser: firebaseUser || {}
  }
}

export default compose(
  LoggedInState(),
  connect(mapStateToProps)
)(UsersPage)
