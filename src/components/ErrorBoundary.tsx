import React, { Component } from 'react'
import * as PropTypes from 'prop-types'
import { Box, Button, Paper, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'

interface Props {
  children: React.ReactNode
}

interface State {
  hasError: boolean
}

class ErrorBoundary extends Component<Props, State> {
  static propTypes = {
    children: PropTypes.node.isRequired
  }

  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(err: Error) {
    console.error(err)
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            minHeight: '60vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            px: 2,
            py: 6
          }}
        >
          <Paper
            elevation={0}
            sx={{
              maxWidth: 460,
              width: '100%',
              p: 4,
              textAlign: 'center',
              borderRadius: '16px',
              border: '1px solid var(--br-border, #e2e8f0)',
              boxShadow: '0 10px 30px -12px rgba(15, 23, 42, 0.12)'
            }}
          >
            <Box
              sx={{
                width: 52,
                height: 52,
                mx: 'auto',
                mb: 2,
                borderRadius: '14px',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ErrorOutlineIcon fontSize="medium" />
            </Box>
            <Typography
              component="h1"
              variant="h5"
              sx={{
                fontWeight: 700,
                color: 'var(--br-heading, #0f172a)',
                mb: 1
              }}
            >
              Something went wrong
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              An unexpected error occurred while rendering this page. Please
              reload and try again.
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5 }}>
              <Button
                variant="outlined"
                color="inherit"
                onClick={() => {
                  window.location.href = '/'
                }}
                sx={{ borderRadius: '10px' }}
              >
                Go home
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={() => window.location.reload()}
                sx={{ borderRadius: '10px' }}
              >
                Reload page
              </Button>
            </Box>
          </Paper>
        </Box>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
