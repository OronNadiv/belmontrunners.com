import React from 'react'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FirebaseError } from 'firebase/app'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Subscribe from './Subscribe'

const mockAddContact = vi.fn()

vi.mock('firebase/functions', () => ({
  httpsCallable: vi.fn(() => mockAddContact)
}))

vi.mock('../../firebase', () => ({
  functions: {}
}))

describe('Subscribe', () => {
  beforeEach(() => {
    mockAddContact.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('renders the heading, email input, and subscribe button', () => {
    render(<Subscribe />)

    expect(screen.getByRole('heading', { name: /weekly email/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email address for weekly updates/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^subscribe$/i })).toBeEnabled()
  })

  it('shows a warning and skips submission when email is empty or whitespace', async () => {
    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i)
    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: /^subscribe$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please enter a valid email address.'
    )
    expect(mockAddContact).not.toHaveBeenCalled()
  })

  it('shows a warning and skips submission when email is invalid', async () => {
    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i)
    fireEvent.change(input, { target: { value: 'not-an-email' } })
    fireEvent.click(screen.getByRole('button', { name: /^subscribe$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have entered an invalid e-mail address. Please try again.'
    )
    expect(mockAddContact).not.toHaveBeenCalled()
  })

  it('trims the email, submits via Enter key, shows success, and clears status after 5s', async () => {
    vi.useFakeTimers()
    mockAddContact.mockResolvedValue({ data: {} })

    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i) as HTMLInputElement
    fireEvent.change(input, { target: { value: '  runner@example.com  ' } })
    fireEvent.submit(input.closest('form')!)

    await act(async () => {
      await Promise.resolve()
    })

    expect(mockAddContact).toHaveBeenCalledTimes(1)
    expect(mockAddContact).toHaveBeenCalledWith({ email: 'runner@example.com' })
    expect(input.value).toBe('')
    expect(screen.getByRole('alert')).toHaveTextContent('Subscription complete successfully.')

    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('disables the submit button while the request is in flight', async () => {
    let resolveRequest!: () => void
    mockAddContact.mockImplementation(
      () =>
        new Promise<void>(resolve => {
          resolveRequest = resolve
        })
    )

    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i)
    fireEvent.change(input, { target: { value: 'runner@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /^subscribe$/i }))

    const button = screen.getByRole('button', { name: /subscribing/i })
    expect(button).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Submitting...')

    await act(async () => {
      resolveRequest()
    })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^subscribe$/i })).toBeEnabled()
    })
  })

  it.each([
    ['functions/resource-exhausted', 'Too many subscription requests. Please try again later.'],
    ['functions/invalid-argument', 'A valid email address is required.']
  ])('surfaces actionable %s FirebaseError message', async (code, message) => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockAddContact.mockRejectedValue(new FirebaseError(code, message))

    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i)
    fireEvent.change(input, { target: { value: 'runner@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /^subscribe$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: /^subscribe$/i })).toBeEnabled()
    consoleErrorSpy.mockRestore()
  })

  it('shows a generic error message for unexpected failures', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockAddContact.mockRejectedValue(new Error('Network down'))

    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i)
    fireEvent.change(input, { target: { value: 'runner@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /^subscribe$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Oops, something went wrong. Please try again later.'
    )
    expect(screen.getByRole('button', { name: /^subscribe$/i })).toBeEnabled()
    consoleErrorSpy.mockRestore()
  })

  it('cancels the previous auto-clear timer when re-submitting within 5s', async () => {
    vi.useFakeTimers()
    mockAddContact.mockResolvedValue({ data: {} })

    render(<Subscribe />)

    const input = screen.getByLabelText(/email address for weekly updates/i)
    fireEvent.change(input, { target: { value: 'runner@example.com' } })
    fireEvent.submit(input.closest('form')!)

    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Subscription complete successfully.')

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    // Re-submit with invalid email; old 5s timer should not clear this new warning at t=5000ms
    fireEvent.change(input, { target: { value: 'bad-email' } })
    fireEvent.submit(input.closest('form')!)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You have entered an invalid e-mail address. Please try again.'
    )

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You have entered an invalid e-mail address. Please try again.'
    )
  })
})
