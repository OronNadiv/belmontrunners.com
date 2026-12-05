import { styled } from '@mui/material/styles'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import IconButton from '@mui/material/IconButton'

export const ImageLightboxDialog = styled(Dialog)({
  '& .MuiDialog-paper': {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    maxHeight: '95vh',
    borderRadius: 16
  }
})

export const ImageLightboxContent = styled(DialogContent)(({ theme }) => ({
  position: 'relative',
  padding: theme.spacing(1.5),
  textAlign: 'center'
}))

export const ImageLightboxCloseButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(1),
  top: theme.spacing(1),
  zIndex: 1,
  color: theme.palette.common.white,
  backgroundColor: 'rgba(15, 23, 42, 0.6)',
  '&:hover': {
    backgroundColor: 'rgba(15, 23, 42, 0.85)'
  }
}))

export const ImageLightboxImg = styled('img')({
  maxWidth: '100%',
  maxHeight: '86vh',
  width: 'auto',
  height: 'auto',
  objectFit: 'contain',
  verticalAlign: 'middle',
  borderRadius: 8
})

export const EventList = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: '1rem'
})

export const EventCard = styled('article')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'stretch',
  gap: '1.25rem',
  padding: '1.25rem 1.5rem',
  backgroundColor: 'var(--br-surface, #ffffff)',
  borderRadius: 16,
  border: '1px solid var(--br-border, #e2e8f0)',
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
  transition: 'border-color 200ms ease, box-shadow 200ms ease, transform 200ms ease',
  '&:hover': {
    borderColor: '#cbd5e1',
    boxShadow: '0 12px 28px -12px rgba(15, 23, 42, 0.14)',
    transform: 'translateY(-1px)'
  },
  [theme.breakpoints.down('md')]: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: '0.65rem 0.75rem',
    padding: '1rem'
  }
}))

export const DateBadge = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 84,
  minHeight: 88,
  padding: '0.65rem 0.5rem',
  borderRadius: 14,
  backgroundColor: 'var(--br-primary-soft, #eef2ff)',
  border: '1px solid rgba(79, 70, 229, 0.14)',
  textAlign: 'center',
  alignSelf: 'flex-start',
  [theme.breakpoints.down('md')]: {
    gridColumn: '1 / -1',
    order: 1,
    width: '100%',
    minHeight: 0,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: '0.5rem',
    padding: '0.45rem 0.75rem',
    borderRadius: 10
  }
}))

export const DateBadgeDow = styled('span')({
  fontSize: '0.7rem',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--br-primary, #4f46e5)',
  lineHeight: 1.2
})

export const DateBadgeDay = styled('span')(({ theme }) => ({
  fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
  fontSize: '1.6rem',
  fontWeight: 800,
  color: 'var(--br-heading, #0f172a)',
  lineHeight: 1.15,
  [theme.breakpoints.down('md')]: {
    fontSize: '1.25rem'
  }
}))

export const DateBadgeMonth = styled('span')({
  fontSize: '0.75rem',
  fontWeight: 600,
  color: 'var(--br-muted, #64748b)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em'
})

export const DateBadgeTime = styled('span')(({ theme }) => ({
  marginTop: '0.25rem',
  fontSize: '0.72rem',
  fontWeight: 600,
  color: 'var(--br-primary-dark, #3730a3)',
  [theme.breakpoints.down('md')]: {
    marginTop: 0,
    marginLeft: 'auto',
    fontSize: '0.8rem'
  }
}))

export const EventDetailsColumn = styled('div')(({ theme }) => ({
  minWidth: 0,
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: '0.45rem',
  [theme.breakpoints.down('md')]: {
    display: 'contents'
  }
}))

export const BadgeRow = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '0.4rem',
  [theme.breakpoints.down('md')]: {
    gridColumn: '1 / -1',
    order: 2
  }
}))

export const EventTitle = styled('h4')(({ theme }) => ({
  margin: 0,
  fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
  fontSize: '1.2rem',
  fontWeight: 700,
  color: 'var(--br-heading, #0f172a)',
  lineHeight: 1.3,
  letterSpacing: '-0.015em',
  [theme.breakpoints.down('md')]: {
    gridColumn: '1 / -1',
    order: 3,
    fontSize: '1.08rem',
    lineHeight: 1.28
  }
}))

export const EventInfoLine = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: '0.5rem',
  fontSize: '0.94rem',
  lineHeight: 1.5,
  color: 'var(--br-text, #334155)',
  [theme.breakpoints.down('md')]: {
    gridColumn: '1 / -1',
    order: 4,
    fontSize: '0.88rem',
    lineHeight: 1.45
  }
}))

export const ActionLinksRow = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: '0.5rem',
  marginTop: '0.35rem',
  [theme.breakpoints.down('md')]: {
    gridColumn: '1 / 2',
    order: 6,
    marginTop: 0,
    alignItems: 'center',
    alignSelf: 'center'
  }
}))

export const EventImageStripButton = styled('button')(({ theme }) => ({
  display: 'flex',
  flexShrink: 0,
  alignSelf: 'stretch',
  width: 156,
  cursor: 'pointer',
  border: '1px solid var(--br-border, #e2e8f0)',
  padding: 0,
  backgroundColor: '#f8fafc',
  borderRadius: 12,
  overflow: 'hidden',
  transition: 'transform 180ms ease, box-shadow 180ms ease',
  '&:hover': {
    transform: 'scale(1.02)',
    boxShadow: '0 6px 16px -6px rgba(15, 23, 42, 0.2)'
  },
  [theme.breakpoints.down('md')]: {
    gridColumn: '1 / -1',
    order: 5,
    width: '100%',
    height: 160
  }
}))

export const EventImageStripImg = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  minHeight: 100,
  display: 'block'
})

export const WeatherAside = styled('div')(({ theme }) => ({
  flexShrink: 0,
  alignSelf: 'center',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: '0.5rem',
  [theme.breakpoints.down('md')]: {
    gridColumn: '2 / 3',
    order: 6,
    justifySelf: 'end',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center'
  }
}))

export const WeatherPill = styled('a')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.5rem',
  padding: '0.4rem 0.75rem',
  borderRadius: 9999,
  backgroundColor: 'var(--br-surface-subtle, #f8fafc)',
  border: '1px solid var(--br-border, #e2e8f0)',
  textDecoration: 'none',
  color: 'var(--br-heading, #0f172a)',
  transition: 'border-color 180ms ease, background-color 180ms ease',
  '&:hover': {
    borderColor: '#cbd5e1',
    backgroundColor: '#f1f5f9'
  },
  [theme.breakpoints.down('md')]: {
    padding: '0.35rem 0.75rem'
  }
}))

export const WeatherMeta = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  lineHeight: 1.2,
  textAlign: 'left'
})

export const WeatherTempText = styled('span')({
  fontSize: '0.85rem',
  fontWeight: 700,
  color: 'var(--br-heading, #0f172a)'
})

export const WeatherDescText = styled('span')({
  fontSize: '0.72rem',
  color: 'var(--br-muted, #64748b)',
  textTransform: 'capitalize'
})
