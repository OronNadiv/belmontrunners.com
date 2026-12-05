import React from 'react'
import { styled } from '@mui/material/styles'

const PillLink = styled('a')({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '5px 12px',
  borderRadius: '9999px',
  fontSize: '0.8rem',
  fontWeight: 600,
  textDecoration: 'none',
  color: 'var(--br-primary, #4f46e5)',
  backgroundColor: 'var(--br-primary-soft, #eef2ff)',
  border: '1px solid rgba(79, 70, 229, 0.16)',
  transition: 'background-color 180ms ease, border-color 180ms ease',
  '&:hover': {
    backgroundColor: '#e0e7ff',
    borderColor: 'rgba(79, 70, 229, 0.3)',
    color: 'var(--br-primary-dark, #3730a3)'
  }
})

export const getMapLink = (eventElement: string) => {
  return (
    <PillLink
      target="_blank"
      rel="noopener noreferrer"
      href={`https://maps.app.goo.gl/${eventElement}`}
    >
      <i className="fas fa-map-marker-alt" />
      <span>Meeting Point</span>
    </PillLink>
  )
}

export const getFacebookEventLink = (eventElement: string) => {
  return (
    <PillLink
      target="_blank"
      rel="noopener noreferrer"
      href={`https://www.facebook.com/events/${eventElement}`}
    >
      <i className="fab fa-facebook-square" />
      <span>Facebook Event</span>
    </PillLink>
  )
}
