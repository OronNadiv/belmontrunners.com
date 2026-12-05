import React, { useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  Typography,
  useMediaQuery
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined'
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined'
import CloseIcon from '@mui/icons-material/Close'
import GoogleCalendarIcon from './GoogleCalendarIcon'
import IosIcon from './IosIcon'
import MicrosoftOutlookIcon from './MicrosoftOutlookIcon'
import YahooIcon from './YahooIcon'
// @ts-ignore
import { CopyToClipboard } from 'react-copy-to-clipboard'
import LinkIcon from './LinkIcon'
import MacOSIcon from './MacOSIcon'
import './schedule.scss'

const GOOGLE = 'GOOGLE'
const ICAL = 'ICAL'
const IOS = 'IOS'
const MACOS = 'MACOS'
const OUTLOOK = 'OUTLOOK'
const YAHOO = 'YAHOO'

const ICAL_LINK = 'https://www.belmontrunners.com/public/basic.ical'

function CalendarSelector() {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const [videoId, setVideoId] = useState('')
  const [copied, setCopied] = useState(false)

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    setAnchorEl(event.currentTarget)
  }

  function handleClose(provider?: string) {
    setAnchorEl(null)
    switch (provider) {
      case GOOGLE:
        setShowDialog(false)
        window.open(
          'https://calendar.google.com/calendar?cid=guvk2qu1oo369ns50tvatdot7v8chd1t@import.calendar.google.com',
          '_blank'
        )
        break
      case ICAL:
        setVideoId('')
        setShowDialog(true)
        break
      case IOS:
        setVideoId('3vN7CrKi2FQ')
        setShowDialog(true)
        break
      case MACOS:
        setVideoId('xBKVO3Iv41s')
        setShowDialog(true)
        break
      case OUTLOOK:
        setVideoId('h_V0FQ3REgk')
        setShowDialog(true)
        break
      case YAHOO:
        setVideoId('3jaueqrriLE')
        setShowDialog(true)
        break
      default:
        setShowDialog(false)
    }
  }

  return (
    <div className="ical-tutorials">
      <Snackbar
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center'
        }}
        open={copied}
        autoHideDuration={4000}
        message="Calendar link copied to clipboard"
        onClose={() => {
          setCopied(false)
        }}
      />

      <Dialog
        onClose={() => handleClose()}
        open={showDialog}
        fullScreen={fullScreen}
        maxWidth="sm"
        fullWidth
        aria-labelledby="calendar-subscribe-dialog-title"
      >
        <DialogTitle
          id="calendar-subscribe-dialog-title"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            pb: 1
          }}
        >
          <span>Subscribe to Belmont Runners Calendar</span>
          <IconButton
            edge="end"
            color="inherit"
            onClick={() => handleClose()}
            aria-label="Close"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Copy this iCal URL to subscribe from your calendar app:
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              p: 1,
              pl: 2,
              borderRadius: '12px',
              border: '1px solid var(--br-border, #e2e8f0)',
              backgroundColor: 'var(--br-surface-subtle, #f8fafc)',
              mb: videoId ? 2.5 : 1
            }}
          >
            <Box
              className="ical-link"
              sx={{
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: 'var(--br-heading, #0f172a)',
                fontFamily: 'monospace',
                fontSize: '0.85rem'
              }}
            >
              {ICAL_LINK}
            </Box>
            <CopyToClipboard
              text={ICAL_LINK}
              onCopy={() => {
                setCopied(true)
                if (!videoId) {
                  setShowDialog(false)
                }
              }}
            >
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<ContentCopyOutlinedIcon fontSize="small" />}
                sx={{ borderRadius: '8px', flexShrink: 0, textTransform: 'none' }}
              >
                Copy
              </Button>
            </CopyToClipboard>
          </Box>
          {videoId && (
            <div className="ical-video-wrapper">
              <iframe
                title="Add to my calendar"
                src={`https://www.youtube.com/embed/${videoId}?rel=0`}
                frameBorder="0"
                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Button
        aria-haspopup="true"
        variant="outlined"
        color="primary"
        startIcon={<CalendarMonthOutlinedIcon />}
        onClick={handleClick}
        sx={{
          borderRadius: '9999px',
          px: 2.25,
          textTransform: 'none',
          fontWeight: 600
        }}
      >
        Add to my calendar
      </Button>

      <Menu
        id="customized-menu"
        anchorEl={anchorEl}
        keepMounted
        open={Boolean(anchorEl)}
        onClose={() => handleClose()}
        elevation={0}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right'
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right'
        }}
        PaperProps={{
          sx: {
            mt: 1,
            borderRadius: '12px',
            border: '1px solid var(--br-border, #e2e8f0)',
            boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.16)'
          }
        }}
      >
        <MenuItem onClick={() => handleClose(GOOGLE)}>
          <ListItemIcon>
            <GoogleCalendarIcon />
          </ListItemIcon>
          <ListItemText primary="Google Calendar" />
        </MenuItem>
        <MenuItem onClick={() => handleClose(YAHOO)}>
          <ListItemIcon>
            <YahooIcon />
          </ListItemIcon>
          <ListItemText primary="Yahoo Calendar (Desktop)" />
        </MenuItem>
        <MenuItem onClick={() => handleClose(OUTLOOK)}>
          <ListItemIcon>
            <MicrosoftOutlookIcon />
          </ListItemIcon>
          <ListItemText primary="Microsoft Outlook (Desktop)" />
        </MenuItem>
        <MenuItem onClick={() => handleClose(MACOS)}>
          <ListItemIcon>
            <MacOSIcon />
          </ListItemIcon>
          <ListItemText primary="MacOS Calendar (Desktop)" />
        </MenuItem>
        <MenuItem onClick={() => handleClose(IOS)}>
          <ListItemIcon>
            <IosIcon />
          </ListItemIcon>
          <ListItemText primary="iOS (iPhone/iPad)" />
        </MenuItem>
        <MenuItem onClick={() => handleClose(ICAL)}>
          <ListItemIcon>
            <LinkIcon />
          </ListItemIcon>
          <ListItemText primary="iCal Link" />
        </MenuItem>
      </Menu>
    </div>
  )
}

export default CalendarSelector
