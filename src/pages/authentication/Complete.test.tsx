import React from 'react'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Complete from './Complete'
import { RECOVER_EMAIL, RESET_PASSWORD, ROOT, VERIFY_EMAIL } from '../../urls'

const mockCheckActionCode = vi.fn()

vi.mock('firebase/auth', () => ({
  checkActionCode: (...args: unknown[]) => mockCheckActionCode(...args)
}))

vi.mock('../../firebase', () => ({
  auth: {}
}))

const LocationDisplay = ({ label }: { label: string }) => {
  const location = useLocation()
  return (
    <div data-testid="route-target" data-label={label}>
      {JSON.stringify(location.state)}
    </div>
  )
}

const renderComplete = (search: string) =>
  render(
    <MemoryRouter initialEntries={[`/complete${search}`]}>
      <Routes>
        <Route path="/complete" element={<Complete />} />
        <Route path={VERIFY_EMAIL} element={<LocationDisplay label="verifyEmail" />} />
        <Route path={RESET_PASSWORD} element={<LocationDisplay label="resetPassword" />} />
        <Route path={RECOVER_EMAIL} element={<LocationDisplay label="recoverEmail" />} />
        <Route path={ROOT} element={<LocationDisplay label="root" />} />
      </Routes>
    </MemoryRouter>
  )

describe('Complete', () => {
  beforeEach(() => {
    mockCheckActionCode.mockReset()
    mockCheckActionCode.mockResolvedValue({ operation: 'VERIFY_AND_CHANGE_EMAIL', data: {} })
  })

  afterEach(() => {
    cleanup()
  })

  it('routes verifyAndChangeEmail to the verify email page with action info and query', async () => {
    renderComplete('?mode=verifyAndChangeEmail&oobCode=test-oob-code')

    await waitFor(() => {
      expect(screen.getByTestId('route-target')).toHaveAttribute('data-label', 'verifyEmail')
    })

    expect(mockCheckActionCode).toHaveBeenCalledWith({}, 'test-oob-code')
    const state = JSON.parse(screen.getByTestId('route-target').textContent || '{}')
    expect(state.query).toEqual({ mode: 'verifyAndChangeEmail', oobCode: 'test-oob-code' })
  })

  it('routes unknown modes to root', async () => {
    renderComplete('?mode=unknownMode&oobCode=test-oob-code')

    await waitFor(() => {
      expect(screen.getByTestId('route-target')).toHaveAttribute('data-label', 'root')
    })
  })
})
