import dayjs from 'dayjs'
import GetMembers from '../src/getMembers'
import { VisibilityEnum } from '../src/User'

describe('GetMembers', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  const activeExpiry = dayjs().add(4, 'month').toISOString()
  const expiredExpiry = dayjs().subtract(1, 'month').toISOString()

  const makeAdmin = (users: Array<Record<string, any>>) => {
    const mockCollectionGet = jest.fn().mockResolvedValue({
      forEach: (cb: (doc: any) => void) => {
        users.forEach((u) => cb({ data: () => ({ ...u }) }))
      }
    })
    const mockAdmin: any = {
      firestore: jest.fn(() => ({
        collection: jest.fn((name: string) => {
          expect(name).toBe('users')
          return {
            doc: jest.fn((uid: string) => ({
              get: jest.fn().mockResolvedValue({
                data: () => {
                  const found = users.find((u) => u.uid === uid)
                  return found ? { ...found } : undefined
                }
              })
            })),
            get: mockCollectionGet
          }
        })
      }))
    }
    return { mockAdmin, mockCollectionGet }
  }

  it('rejects unauthenticated callers', async () => {
    const { mockAdmin, mockCollectionGet } = makeAdmin([])
    const getMembers = GetMembers(mockAdmin)
    await expect(getMembers({})).rejects.toMatchObject({ code: 'unauthenticated' })
    await expect(getMembers({}, {} as any)).rejects.toMatchObject({ code: 'unauthenticated' })
    expect(mockCollectionGet).not.toHaveBeenCalled()
  })

  it('rejects callers who are not active members or not found without scanning users or logging rawToken', async () => {
    const warnSpy = jest.spyOn(console, 'warn')
    const { mockAdmin, mockCollectionGet } = makeAdmin([
      { uid: 'expired-user', displayName: 'Expired', membershipExpiresAt: expiredExpiry }
    ])
    const getMembers = GetMembers(mockAdmin)

    await expect(
      getMembers({}, { auth: { uid: 'expired-user', rawToken: 'secret-jwt' } } as any)
    ).rejects.toMatchObject({ code: 'permission-denied' })

    await expect(
      getMembers({}, { auth: { uid: 'missing-user', rawToken: 'secret-jwt' } } as any)
    ).rejects.toMatchObject({ code: 'permission-denied' })

    expect(mockCollectionGet).not.toHaveBeenCalled()
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain('secret-jwt')
  })

  it('returns caller unfiltered and filters other active members according to default + custom visibility', async () => {
    const caller = {
      uid: 'caller',
      displayName: 'Caller Member',
      email: 'caller@example.com',
      phone: '555-0001',
      address1: '1 Main St',
      membershipExpiresAt: activeExpiry
    }
    const otherDefault = {
      uid: 'other-1',
      displayName: 'Other Default',
      email: 'other1@example.com',
      phone: '555-0002',
      address1: '2 Main St',
      photoURL: 'https://example.com/p1.jpg',
      gravatarUrl: 'https://gravatar.com/1',
      membershipExpiresAt: activeExpiry
    }
    const otherCustom = {
      uid: 'other-2',
      displayName: 'Hidden Name',
      email: 'public-email@example.com',
      phone: '555-0003',
      photoURL: 'https://example.com/p2.jpg',
      gravatarUrl: 'https://gravatar.com/2',
      membershipExpiresAt: activeExpiry,
      visibility: {
        displayName: VisibilityEnum.ONLY_ME,
        email: VisibilityEnum.MEMBERS
      }
    }
    const nonMember = {
      uid: 'non-member',
      displayName: 'Non Member',
      membershipExpiresAt: expiredExpiry
    }
    const missingUid = {
      displayName: 'No UID',
      membershipExpiresAt: activeExpiry
    }

    const { mockAdmin } = makeAdmin([caller, otherDefault, otherCustom, nonMember, missingUid])
    const getMembers = GetMembers(mockAdmin)
    const result = await getMembers({}, { auth: { uid: 'caller' } } as any)

    expect(result).toEqual([
      caller,
      {
        uid: 'other-1',
        displayName: 'Other Default',
        photoURL: 'https://example.com/p1.jpg',
        gravatarUrl: 'https://gravatar.com/1'
      },
      {
        uid: 'other-2',
        email: 'public-email@example.com',
        photoURL: 'https://example.com/p2.jpg',
        gravatarUrl: 'https://gravatar.com/2'
      }
    ])
  })
})
