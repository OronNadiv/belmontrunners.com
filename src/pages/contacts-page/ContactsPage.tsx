import React, { useCallback, useEffect, useState } from 'react'
import { firestore } from '../../firebase'
import {
  Box,
  Checkbox,
  Chip,
  IconButton,
  Paper,
  Snackbar,
  Tooltip,
  Typography
} from '@mui/material'
import FuzzySearch from 'fuzzy-search'
import {
  Close as CloseIcon,
  FileCopy as CopyIcon,
  SaveAlt as SaveIcon
} from '@mui/icons-material'
import * as PropTypes from 'prop-types'
import LoggedInState from '../../components/HOC/LoggedInState'
import { connect } from 'react-redux'
import normalizeEmail from 'normalize-email'
// @ts-ignore
import { CopyToClipboard } from 'react-copy-to-clipboard'
import {
  DISPLAY_NAME,
  EMAIL,
  SUBSCRIBERS_ARRAY_KEY
} from '../../fields'
import dayjs from 'dayjs'
import { ROOT } from '../../urls'
import { Navigate } from 'react-router-dom'
import { ExportToCsv } from 'export-to-csv'
import { sanitizeCsvValue } from '../../utilities/csvSanitizer'
// @ts-ignore
import { parseFullName } from 'parse-full-name'
import SearchBox from '../../components/SearchBox'
import { compose } from 'underscore'
import { fromJS, List as IList } from 'immutable'
import { IRedisState, IUser } from '../../entities/User'
import IContact from '../../entities/Contact'
import Help from './Help'
import { User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'

interface Props {
  firebaseUser: User
  allowRead: boolean
}

function ContactsPage({ firebaseUser, allowRead }: Props) {
  const [contacts, setContacts] = useState<IContact[]>([])
  // @ts-ignore
  const [filteredContacts, setFilteredContacts] = useState(new IList())
  const [search, setSearch] = useState('')
  const [showMembers, setShowMembers] = useState(true)
  const [showUsers, setShowUsers] = useState(true)
  const [showSubscribers, setShowSubscribers] = useState(true)
  const [clipboard, setClipboard] = useState('')
  const [copied, setCopied] = useState(false)

  const exportToCSV = () => {
    const options = {
      fieldSeparator: ',',
      quoteStrings: '"',
      decimalSeparator: '.',
      showLabels: true,
      useBom: true,
      useKeysAsHeaders: true,
      filename: 'contacts-' + dayjs().format()
    }

    const csvExporter = new ExportToCsv(options)
    const items = filteredContacts.map((item: any) => {
      const itemJS: IUser = item.toJS()
      const displayName = itemJS.displayName
      const email = itemJS.email
      const name = parseFullName(displayName)
      return {
        'Email Address': sanitizeCsvValue(email || ''),
        'First Name': sanitizeCsvValue(name.first || ''),
        'Last Name': sanitizeCsvValue(name.last || '')
      }
    })
    csvExporter.generateCsv(items.toJS())
  }

  useEffect(() => {
    if (!firebaseUser || !allowRead) {
      return
    }

    ;(async function() {
      try {
        const contactsData = doc(firestore, 'subscribers/items')
        const document = await getDoc(contactsData)
        const data: any = document.data()
        const contactsTmp: IContact[] = data[SUBSCRIBERS_ARRAY_KEY]

        setContacts(contactsTmp)
      } catch (error) {
        console.error(error)
        console.error(error)
      }
    })()
  }, [firebaseUser, allowRead])

  const applyFilter = useCallback(() => {
    let tmpContacts = contacts
    if (search) {
      const searcher = new FuzzySearch(contacts, [DISPLAY_NAME, EMAIL], {
        caseSensitive: false
      })
      tmpContacts = searcher.search(search)
    }

    tmpContacts = tmpContacts.filter(contact => {
      return (
        (showMembers && contact.isMember) ||
        (showUsers &&
          ((showMembers && contact.uid) ||
            (contact.uid && !contact.isMember))) ||
        (showSubscribers && !contact.uid)
      )
    })
    setFilteredContacts(fromJS(tmpContacts))
  }, [contacts, search, showMembers, showUsers, showSubscribers])

  useEffect(() => {
    applyFilter()
  }, [applyFilter])

  const copyToClipboard = useCallback(() => {
    const items = filteredContacts.map((item: any) => {
      const itemJS: IUser = item.toJS()

      const displayName = itemJS.displayName
      const email = itemJS.email
      if (displayName) {
        return `${displayName} <${email}>`
      } else {
        return email
      }
    })
    setClipboard(items.join('; '))
  }, [filteredContacts])

  useEffect(() => {
    copyToClipboard()
  }, [copyToClipboard])

  const getChips = () => {
    return filteredContacts.toJS().map((contact: IContact) => {
      let label
      if (contact.displayName) {
        label = `${contact.displayName || ''} (${contact.email})`
      } else {
        label = contact.email
      }

      function getColor() {
        if (contact.isMember) {
          return 'primary'
        }
        if (contact.uid) {
          return 'secondary'
        }
        return 'default'
      }

      return (
        <Chip
          className="my-1 mx-1"
          key={contact.uid || normalizeEmail(contact.email)}
          label={label}
          color={getColor()}
        />
      )
    })
  }

  if (firebaseUser && !allowRead) {
    return <Navigate to={ROOT} replace />
  }

  return (
    <Box sx={{ maxWidth: 1120, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 4, sm: 5 } }}>
      <Snackbar
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center'
        }}
        open={copied}
        autoHideDuration={6000}
        onClose={() => setCopied(false)}
        message={<span id="message-id">Copied to clipboard</span>}
        action={[
          <IconButton
            key="close"
            aria-label="Close"
            color="inherit"
            onClick={() => setCopied(false)}
          >
            <CloseIcon />
          </IconButton>
        ]}
      />

      <Box sx={{ mb: 2 }}>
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
          Contacts Directory
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--br-muted, #64748b)', mt: 0.5 }}>
          Filter, copy, or export club members, users, and email subscribers
        </Typography>
      </Box>

      <SearchBox placeholder="Search by name or email..." onChange={setSearch} />

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 3,
          mb: 3
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <span onClick={() => setShowMembers(!showMembers)} style={{ cursor: 'pointer' }}>
            <Checkbox checked={showMembers} />
            <Chip label="Members" color="primary" />
          </span>
          <Help />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <span onClick={() => setShowUsers(!showUsers)} style={{ cursor: 'pointer' }}>
            <Checkbox checked={showUsers} />
            <Chip label="Users" color="secondary" />
          </span>
          <Help />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <span onClick={() => setShowSubscribers(!showSubscribers)} style={{ cursor: 'pointer' }}>
            <Checkbox checked={showSubscribers} />
            <Chip label="Subscribers" />
          </span>
          <Help />
        </Box>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          borderRadius: '16px',
          border: '1px solid var(--br-border, #e2e8f0)',
          backgroundColor: 'var(--br-surface-subtle, #f8fafc)'
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
            mb: 2
          }}
        >
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
            Contacts ({filteredContacts.size})
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Copy filtered emails">
              <span>
                <CopyToClipboard
                  text={clipboard}
                  onCopy={() => {
                    setCopied(true)
                  }}
                >
                  <IconButton aria-label="Copy emails" disabled={!filteredContacts.size}>
                    <CopyIcon />
                  </IconButton>
                </CopyToClipboard>
              </span>
            </Tooltip>
            <Tooltip title="Export to CSV">
              <span>
                <IconButton
                  aria-label="Export to CSV"
                  onClick={exportToCSV}
                  disabled={!filteredContacts.size}
                >
                  <SaveIcon />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {getChips()}
        </Box>
      </Paper>
    </Box>
  )
}

ContactsPage.propTypes = {
  allowRead: PropTypes.bool.isRequired,
  firebaseUser: PropTypes.object.isRequired
}

const mapStateToProps = ({ currentUser: { permissions, firebaseUser } }: IRedisState) => {
  return {
    allowRead: !!firebaseUser && !!permissions.contactsRead[firebaseUser.uid],
    firebaseUser
  }
}

export default compose(
  LoggedInState(),
  connect(mapStateToProps)
)(ContactsPage)
