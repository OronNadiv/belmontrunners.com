import React from 'react'
import { Box, Chip, Typography } from '@mui/material'
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined'

const MissionStatement = () => {
  return (
    <section className="mission_statement_area p_120">
      <div className="container">
        <Box sx={{ maxWidth: 760, mx: 'auto', textAlign: 'center' }}>
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              px: 1.5,
              py: 0.5,
              mb: 1.5,
              borderRadius: '9999px',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'var(--br-primary, #4f46e5)',
              backgroundColor: 'var(--br-primary-soft, #eef2ff)'
            }}
          >
            Our Mission
          </Box>
          <div className="main_title" style={{ marginBottom: 28 }}>
            <h2>Mission Statement</h2>
          </div>
          <Typography
            sx={{
              fontSize: '1.125rem',
              lineHeight: 1.75,
              color: 'var(--br-text, #334155)',
              mb: 2.5
            }}
          >
            Belmont Runners was established to promote fitness and foster
            community relationships through running.
          </Typography>
          <Typography
            sx={{
              fontSize: '1.05rem',
              lineHeight: 1.75,
              color: 'var(--br-muted, #64748b)',
              mb: 3.5
            }}
          >
            We are a local group of runners (most of our members live between
            San Mateo and Redwood City) who meet up several times a week for
            casual group runs. We welcome all runners of any fitness level to
            join us.
          </Typography>
          <Chip
            icon={<VerifiedOutlinedIcon />}
            label="501(c)(4) Non-Profit · Member of Road Runners Club of America"
            sx={{
              height: 'auto',
              py: 0.75,
              px: 1,
              '& .MuiChip-label': { whiteSpace: 'normal', textAlign: 'center' },
              backgroundColor: 'var(--br-surface-subtle, #f8fafc)',
              border: '1px solid var(--br-border, #e2e8f0)',
              color: 'var(--br-heading, #0f172a)',
              fontWeight: 600,
              '& .MuiChip-icon': { color: 'var(--br-primary, #4f46e5)' }
            }}
          />
        </Box>
      </div>
    </section>
  )
}

export default MissionStatement
