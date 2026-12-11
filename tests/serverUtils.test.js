import { jest } from '@jest/globals'
import {
  EMAIL_RE,
  extractTeamInfo,
  toDto,
  toAuthUser,
  toMemberDto,
  toNotificationDto,
  isAdminEmail,
  isAdminTeamName,
  resolveIsAdmin,
  resolveRole,
  emitNotification,
} from '../server/utils.js'

describe('server/utils', () => {
  describe('EMAIL_RE', () => {
    test('accepts valid email addresses', () => {
      expect(EMAIL_RE.test('user@example.com')).toBe(true)
      expect(EMAIL_RE.test('first.last+tag@sub.domain.co')).toBe(true)
    })

    test('rejects invalid email addresses', () => {
      expect(EMAIL_RE.test('not-an-email')).toBe(false)
      expect(EMAIL_RE.test('user@')).toBe(false)
      expect(EMAIL_RE.test('@example.com')).toBe(false)
      expect(EMAIL_RE.test('user name@example.com')).toBe(false)
    })
  })

  describe('extractTeamInfo', () => {
    test('returns null teamId and empty teamName for falsy input', () => {
      expect(extractTeamInfo(null)).toEqual({ teamId: null, teamName: '' })
      expect(extractTeamInfo(undefined)).toEqual({ teamId: null, teamName: '' })
    })

    test('extracts id and name from populated team object', () => {
      const team = { _id: { toString: () => 'team-123' }, name: 'Engineering' }
      expect(extractTeamInfo(team)).toEqual({ teamId: 'team-123', teamName: 'Engineering' })
    })

    test('extracts id from raw ObjectId or string', () => {
      expect(extractTeamInfo('team-456')).toEqual({ teamId: 'team-456', teamName: '' })
    })
  })

  describe('toDto', () => {
    test('converts _id to id, removes __v, and normalizes team', () => {
      const doc = {
        toObject: () => ({
          _id: { toString: () => 'doc-1' },
          __v: 0,
          title: 'Task A',
          team: { _id: { toString: () => 'team-1' }, name: 'Design' },
        }),
      }

      expect(toDto(doc)).toEqual({
        id: 'doc-1',
        title: 'Task A',
        teamId: 'team-1',
        teamName: 'Design',
      })
    })
  })

  describe('toAuthUser', () => {
    test('maps user document to auth user DTO with defaults', () => {
      const doc = {
        _id: { toString: () => 'user-1' },
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        isAdmin: false,
        team: null,
      }

      expect(toAuthUser(doc)).toEqual({
        id: 'user-1',
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        isAdmin: false,
        isActive: true,
        isLocked: false,
        approvalStatus: 'approved',
        teamId: null,
        teamName: '',
        role: 'Member',
        status: 'Active',
      })
    })

    test('sets Admin role when isAdmin is true and role is omitted', () => {
      const doc = {
        _id: { toString: () => 'admin-1' },
        fullName: 'Grace Hopper',
        email: 'grace@example.com',
        isAdmin: true,
      }

      expect(toAuthUser(doc).role).toBe('Admin')
    })
  })

  describe('toMemberDto', () => {
    const baseUser = {
      _id: { toString: () => 'mem-1' },
      fullName: 'Alan Turing',
      email: 'alan@example.com',
      isAdmin: false,
      reported: true,
      reportReason: 'Spam',
      reportedAt: '2026-01-01T00:00:00.000Z',
    }

    test('omits admin-only fields by default', () => {
      const dto = toMemberDto(baseUser)
      expect(dto.id).toBe('mem-1')
      expect(dto.name).toBe('Alan Turing')
      expect(dto.isAdmin).toBeUndefined()
      expect(dto.reported).toBeUndefined()
    })

    test('includes admin-only fields when includeAdmin is true', () => {
      const dto = toMemberDto(baseUser, true)
      expect(dto.isAdmin).toBe(false)
      expect(dto.reported).toBe(true)
      expect(dto.reportReason).toBe('Spam')
    })
  })

  describe('toNotificationDto', () => {
    test('computes read status for userId and strips readBy/dismissedBy', () => {
      const doc = {
        toObject: () => ({
          _id: { toString: () => 'notif-1' },
          __v: 0,
          title: 'Update',
          readBy: ['user-1'],
          dismissedBy: ['user-2'],
        }),
      }

      expect(toNotificationDto(doc, 'user-1')).toEqual({
        id: 'notif-1',
        title: 'Update',
        read: true,
      })
      expect(toNotificationDto(doc, 'user-3').read).toBe(false)
    })
  })

  describe('isAdminEmail', () => {
    const originalAdminEmail = process.env.ADMIN_EMAIL

    afterEach(() => {
      if (originalAdminEmail === undefined) {
        delete process.env.ADMIN_EMAIL
      } else {
        process.env.ADMIN_EMAIL = originalAdminEmail
      }
    })

    test('matches configured ADMIN_EMAIL case-insensitively', () => {
      process.env.ADMIN_EMAIL = 'Admin@Pulsework.ai'
      expect(isAdminEmail('admin@pulsework.ai')).toBe(true)
      expect(isAdminEmail('other@pulsework.ai')).toBe(false)
    })

    test('returns false when ADMIN_EMAIL is not configured', () => {
      delete process.env.ADMIN_EMAIL
      expect(isAdminEmail('admin@pulsework.ai')).toBe(false)
    })
  })

  describe('emitNotification', () => {
    test('creates notification and emits to team and admins rooms', async () => {
      const emit = jest.fn()
      const room = { emit }
      const to = jest.fn(() => room)
      room.to = to
      const getIO = () => ({ to })
      const NotificationModel = {
        create: jest.fn(async (payload) => ({
          toObject: () => ({
            _id: { toString: () => 'notif-99' },
            __v: 0,
            ...payload,
          }),
        })),
      }

      const result = await emitNotification(NotificationModel, getIO, {
        title: 'Task Assigned',
        message: 'You have a new task',
        audience: 'team',
        teamId: 'team-7',
      })

      expect(NotificationModel.create).toHaveBeenCalledTimes(1)
      expect(to).toHaveBeenCalledWith('admins')
      expect(to).toHaveBeenCalledWith('team:team-7')
      expect(emit).toHaveBeenCalledWith(
        'workspace:notification',
        expect.objectContaining({ id: 'notif-99', title: 'Task Assigned', read: false }),
      )
      expect(result.read).toBe(false)
    })
  })

  describe('isAdminTeamName and resolveIsAdmin', () => {
    test('identifies Admin team name case-insensitively', () => {
      expect(isAdminTeamName('Admin')).toBe(true)
      expect(isAdminTeamName(' admin ')).toBe(true)
      expect(isAdminTeamName('Admins')).toBe(true)
      expect(isAdminTeamName('Admin Team')).toBe(true)
      expect(isAdminTeamName('Engineering')).toBe(false)
      expect(isAdminTeamName(null)).toBe(false)
    })

    test('grants admin access to any member of the Admin team', () => {
      const adminTeamMember = {
        _id: { toString: () => 'user-2' },
        fullName: 'Second Admin',
        email: 'second@example.com',
        isAdmin: false,
        team: { _id: { toString: () => 'team-admin' }, name: 'Admin' },
      }

      expect(resolveIsAdmin(adminTeamMember)).toBe(true)
      expect(toAuthUser(adminTeamMember).isAdmin).toBe(true)
      expect(toAuthUser(adminTeamMember).role).toBe('Admin')
      expect(toMemberDto(adminTeamMember, true).isAdmin).toBe(true)
    })

    test('upgrades default Member role to Admin for Admin team members while preserving custom roles', () => {
      const defaultRoleAdminMember = {
        _id: { toString: () => 'user-2b' },
        fullName: 'Gmail Admin',
        email: 'admin@gmail.com',
        isAdmin: false,
        role: 'Member',
        team: { _id: { toString: () => 'team-admin' }, name: 'Admin' },
      }
      const customRoleAdminMember = {
        ...defaultRoleAdminMember,
        role: 'Security Admin',
      }

      expect(resolveRole('Member', true)).toBe('Admin')
      expect(toAuthUser(defaultRoleAdminMember).isAdmin).toBe(true)
      expect(toAuthUser(defaultRoleAdminMember).role).toBe('Admin')
      expect(toMemberDto(defaultRoleAdminMember, true).role).toBe('Admin')
      expect(toAuthUser(customRoleAdminMember).role).toBe('Security Admin')
    })

    test('keeps non-Admin team members as non-admin when isAdmin is false', () => {
      const engMember = {
        _id: { toString: () => 'user-3' },
        fullName: 'Regular Member',
        email: 'member@example.com',
        isAdmin: false,
        team: { _id: { toString: () => 'team-eng' }, name: 'Engineering' },
      }

      expect(resolveIsAdmin(engMember)).toBe(false)
      expect(toAuthUser(engMember).isAdmin).toBe(false)
    })
  })
})
