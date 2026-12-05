import React, { useEffect, useState } from 'react'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import SearchIcon from '@mui/icons-material/Search'
import { animateScroll } from 'react-scroll'
import data from './data.json'
import ReactMarkdown from 'react-markdown'

export default function FaqPage() {
  useEffect(() => {
    animateScroll.scrollToTop({ duration: 0 })
  }, [])

  const [expanded, setExpanded] = useState<string | false>('')
  const [query, setQuery] = useState('')

  const handleChange = (panel: string) => (_event: React.SyntheticEvent, newExpanded: boolean) => {
    setExpanded(newExpanded ? panel : false)
  }

  const normalizedQuery = query.trim().toLowerCase()
  const filteredItems = data.filter(({ question, answer }) => {
    if (!normalizedQuery) return true
    return (
      question.toLowerCase().includes(normalizedQuery) ||
      answer.toLowerCase().includes(normalizedQuery)
    )
  })

  return (
    <Box sx={{ maxWidth: 820, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 4, sm: 6 } }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <img
          src="/img/faq/faq.png"
          alt="Frequently Asked Questions"
          className="img-fluid mb-3"
          style={{ maxHeight: 160 }}
        />
        <Typography
          component="h1"
          variant="h4"
          sx={{
            fontFamily: "var(--br-font-display, 'Plus Jakarta Sans', 'Inter', sans-serif)",
            fontWeight: 700,
            color: 'var(--br-heading, #0f172a)',
            letterSpacing: '-0.02em',
            mb: 1
          }}
        >
          Frequently Asked Questions
        </Typography>
        <Typography sx={{ color: 'var(--br-muted, #64748b)' }}>
          Everything you need to know about running with Belmont Runners
        </Typography>
      </Box>

      <TextField
        fullWidth
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search questions..."
        aria-label="Search frequently asked questions"
        sx={{
          mb: 3.5,
          '& .MuiOutlinedInput-root': {
            borderRadius: '12px',
            backgroundColor: 'var(--br-surface, #ffffff)'
          }
        }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: 'var(--br-muted, #64748b)' }} />
            </InputAdornment>
          )
        }}
      />

      {filteredItems.length === 0 ? (
        <Box
          sx={{
            textAlign: 'center',
            py: 5,
            px: 3,
            borderRadius: '12px',
            border: '1px solid var(--br-border, #e2e8f0)',
            backgroundColor: 'var(--br-surface-subtle, #f8fafc)'
          }}
        >
          <Typography variant="body1" sx={{ color: 'var(--br-muted, #64748b)' }}>
            No matching questions found for &ldquo;{query}&rdquo;.
          </Typography>
        </Box>
      ) : (
        filteredItems.map(({ question, answer }, index) => {
          const panelId = `panel${index}`
          return (
            <Accordion
              key={question}
              elevation={0}
              sx={{
                mb: 1.5,
                borderRadius: '12px !important',
                border: '1px solid var(--br-border, #e2e8f0)',
                overflow: 'hidden',
                transition: 'border-color 180ms ease, box-shadow 180ms ease',
                '&::before': { display: 'none' },
                '&:hover': {
                  borderColor: '#cbd5e1'
                },
                '&.Mui-expanded': {
                  borderColor: 'var(--br-primary, #4f46e5)',
                  boxShadow: '0 8px 24px -10px rgba(79, 70, 229, 0.16)'
                }
              }}
              expanded={expanded === panelId}
              onChange={handleChange(panelId)}
            >
              <AccordionSummary
                sx={{
                  minHeight: 60,
                  px: 2.5,
                  '&.Mui-expanded': {
                    minHeight: 60,
                    borderBottom: '1px solid var(--br-border, #e2e8f0)'
                  },
                  '& .MuiAccordionSummary-content': {
                    margin: '14px 0',
                    '&.Mui-expanded': {
                      margin: '14px 0'
                    }
                  }
                }}
                aria-controls={`${panelId}d-content`}
                id={`${panelId}d-header`}
                expandIcon={<ExpandMoreIcon />}
              >
                <Typography
                  component="div"
                  sx={{ fontWeight: 600, color: 'var(--br-heading, #0f172a)', fontSize: '1rem' }}
                >
                  <ReactMarkdown components={{ p: ({ children }) => <>{children}</> }}>
                    {question}
                  </ReactMarkdown>
                </Typography>
              </AccordionSummary>
              <AccordionDetails
                sx={{
                  p: 2.5,
                  backgroundColor: 'var(--br-surface-subtle, #f8fafc)',
                  color: 'var(--br-text, #334155)'
                }}
              >
                <Typography component="div" sx={{ lineHeight: 1.65 }}>
                  <ReactMarkdown
                    components={{ p: ({ children }) => <p style={{ margin: '0.25em 0' }}>{children}</p> }}
                    linkTarget={() => '_blank'}
                  >
                    {answer}
                  </ReactMarkdown>
                </Typography>
              </AccordionDetails>
            </Accordion>
          )
        })
      )}
    </Box>
  )
}
