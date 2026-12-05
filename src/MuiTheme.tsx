import { createTheme } from '@mui/material/styles'

const displayFont = "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
const bodyFont = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"

export default createTheme({
  palette: {
    primary: {
      main: '#4f46e5',
      dark: '#3730a3',
      light: '#818cf8',
      contrastText: '#ffffff'
    },
    secondary: {
      main: '#0ea5e9',
      dark: '#0284c7',
      contrastText: '#ffffff'
    },
    text: {
      primary: '#0f172a',
      secondary: '#475569'
    },
    background: {
      default: '#ffffff',
      paper: '#ffffff'
    },
    divider: '#e2e8f0'
  },
  shape: {
    borderRadius: 12
  },
  typography: {
    fontFamily: bodyFont,
    h1: { fontFamily: displayFont, fontWeight: 700, letterSpacing: '-0.025em' },
    h2: { fontFamily: displayFont, fontWeight: 700, letterSpacing: '-0.025em' },
    h3: { fontFamily: displayFont, fontWeight: 700, letterSpacing: '-0.02em' },
    h4: { fontFamily: displayFont, fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontFamily: displayFont, fontWeight: 600, letterSpacing: '-0.015em' },
    h6: { fontFamily: displayFont, fontWeight: 600, letterSpacing: '-0.01em' },
    button: {
      textTransform: 'none',
      fontWeight: 600
    }
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true
      },
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '8px 18px',
          transition: 'background-color 180ms ease, box-shadow 180ms ease, transform 180ms ease'
        },
        containedPrimary: {
          '&:hover': {
            boxShadow: '0 8px 20px -6px rgba(79, 70, 229, 0.45)'
          }
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          boxShadow: '0 4px 20px -4px rgba(15, 23, 42, 0.08)'
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        outlined: {
          borderColor: '#e2e8f0'
        },
        elevation1: {
          boxShadow: '0 4px 20px -4px rgba(15, 23, 42, 0.08)'
        }
      }
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 16
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          borderRadius: 8
        }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10
        }
      }
    },
    MuiTablePagination: {
      styleOverrides: {
        toolbar: {
          alignItems: 'center'
        },
        selectLabel: {
          margin: 0
        },
        displayedRows: {
          margin: 0
        }
      }
    }
  }
})
