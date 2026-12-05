import { InputBase, Paper } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import React from 'react'
import * as PropTypes from 'prop-types'

interface Props {
  onChange: (arg0: string) => void
  placeholder?: string
  children?: any
}

function SearchBox({ onChange, placeholder = 'Search', children }: Props) {
  function handleSearch(event: React.ChangeEvent<HTMLInputElement>) {
    onChange(event.target.value)
  }

  return (
    <div>
      <Paper
        elevation={0}
        className="mx-auto my-4"
        sx={{
          px: 1.75,
          py: 0.75,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          maxWidth: 520,
          flexGrow: 1,
          borderRadius: '12px',
          border: '1px solid var(--br-border, #e2e8f0)',
          backgroundColor: 'var(--br-surface, #ffffff)',
          transition: 'border-color 180ms ease, box-shadow 180ms ease',
          '&:focus-within': {
            borderColor: 'var(--br-primary, #4f46e5)',
            boxShadow: '0 0 0 3px rgba(79, 70, 229, 0.14)'
          }
        }}
      >
        <SearchIcon sx={{ color: 'var(--br-muted, #64748b)', fontSize: 20 }} />
        <InputBase
          sx={{ flexGrow: 1, fontSize: '0.96rem', color: 'var(--br-heading, #0f172a)' }}
          placeholder={placeholder}
          inputProps={{ 'aria-label': placeholder }}
          onChange={handleSearch}
        />
      </Paper>
      {children}
    </div>
  )
}

SearchBox.propTypes = {
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  children: PropTypes.oneOfType([
    PropTypes.arrayOf(PropTypes.node),
    PropTypes.node
  ])
}

export default SearchBox
