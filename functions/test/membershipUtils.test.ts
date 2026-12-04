import dayjs from 'dayjs'
import calc from '../src/membershipUtils'

describe('membershipUtils', () => {
  it('identifies an active member not expiring soon (> 1 month away)', () => {
    const expiresAt = dayjs().add(3, 'month').toISOString()
    expect(calc({ membershipExpiresAt: expiresAt })).toEqual({
      isAMember: true,
      isMembershipExpiresSoon: false,
      isMembershipExpired: false,
      wasNeverAMember: false
    })
  })

  it('identifies an active member expiring within default 1 month window', () => {
    const expiresAt = dayjs().add(15, 'day').toISOString()
    expect(calc({ membershipExpiresAt: expiresAt })).toEqual({
      isAMember: true,
      isMembershipExpiresSoon: true,
      isMembershipExpired: false,
      wasNeverAMember: false
    })
  })

  it('supports custom duration parameters such as 14 days', () => {
    const expiresIn10Days = dayjs().add(10, 'day').toISOString()
    const expiresIn20Days = dayjs().add(20, 'day').toISOString()

    expect(calc({ membershipExpiresAt: expiresIn10Days }, 14, 'day').isMembershipExpiresSoon).toBe(true)
    expect(calc({ membershipExpiresAt: expiresIn20Days }, 14, 'day').isMembershipExpiresSoon).toBe(false)
  })

  it('identifies an expired membership', () => {
    const expiresAt = dayjs().subtract(5, 'day').toISOString()
    expect(calc({ membershipExpiresAt: expiresAt })).toEqual({
      isAMember: false,
      isMembershipExpiresSoon: false,
      isMembershipExpired: true,
      wasNeverAMember: false
    })
  })

  it('identifies users who were never members when membershipExpiresAt is missing or null', () => {
    expect(calc({})).toEqual({
      isAMember: false,
      isMembershipExpiresSoon: false,
      isMembershipExpired: false,
      wasNeverAMember: true
    })

    expect(calc({ membershipExpiresAt: null })).toEqual({
      isAMember: false,
      isMembershipExpiresSoon: false,
      isMembershipExpired: false,
      wasNeverAMember: true
    })
  })
})
