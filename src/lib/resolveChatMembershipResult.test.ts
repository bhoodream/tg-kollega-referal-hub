import { describe, expect, it } from 'vitest'
import { resolveChatMembershipResult } from './resolveChatMembershipResult'

describe('resolveChatMembershipResult', () => {
  it('accepts active member statuses', () => {
    for (const status of ['creator', 'administrator', 'member']) {
      expect(resolveChatMembershipResult({ ok: true, result: { status } })).toEqual({
        kind: 'member',
      })
    }
  })

  it('rejects restricted users when is_member is false', () => {
    expect(
      resolveChatMembershipResult({
        ok: true,
        result: { status: 'restricted', is_member: false },
      }),
    ).toEqual({
      kind: 'not_member',
      message: 'User is not a chat member',
    })
  })

  it('accepts restricted users when is_member is true', () => {
    expect(
      resolveChatMembershipResult({
        ok: true,
        result: { status: 'restricted', is_member: true },
      }),
    ).toEqual({
      kind: 'member',
    })
  })

  it('treats unknown non-empty statuses as unavailable', () => {
    expect(resolveChatMembershipResult({ ok: true, result: { status: 'guest' } })).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
  })

  it('rejects left and kicked statuses', () => {
    for (const status of ['left', 'kicked']) {
      expect(resolveChatMembershipResult({ ok: true, result: { status } })).toEqual({
        kind: 'not_member',
        message: 'User is not a chat member',
      })
    }
  })

  it('treats unknown banned status as unavailable', () => {
    expect(resolveChatMembershipResult({ ok: true, result: { status: 'banned' } })).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
  })

  it('treats restricted membership without boolean is_member as unavailable', () => {
    expect(resolveChatMembershipResult({ ok: true, result: { status: 'restricted' } })).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
    expect(
      resolveChatMembershipResult({
        ok: true,
        result: { status: 'restricted', is_member: 'true' as unknown as boolean },
      }),
    ).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
  })

  it('treats a non-string Telegram description as unavailable', () => {
    expect(
      resolveChatMembershipResult({
        ok: false,
        error_code: 400,
        description: 123 as unknown as string,
      }),
    ).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
  })

  it('does not treat a string ok flag as a successful membership payload', () => {
    expect(
      resolveChatMembershipResult({
        ok: 'false' as unknown as boolean,
        result: { status: 'member' },
      }),
    ).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
  })

  it('treats an unknown Telegram id as a non-member, not an outage', () => {
    expect(
      resolveChatMembershipResult({
        ok: false,
        error_code: 400,
        description: 'Bad Request: PARTICIPANT_ID_INVALID',
      }),
    ).toEqual({
      kind: 'not_member',
      message: 'User is not a chat member',
      reason: 'unknown_participant',
    })
  })

  it('maps chat not found to misconfigured', () => {
    expect(
      resolveChatMembershipResult({
        ok: false,
        error_code: 400,
        description: 'Bad Request: chat not found',
      }),
    ).toEqual({
      kind: 'misconfigured',
      message: 'Chat membership check misconfigured: chat not found',
    })
  })

  it('maps bot not in chat to misconfigured', () => {
    expect(
      resolveChatMembershipResult({
        ok: false,
        error_code: 403,
        description: 'Forbidden: bot is not a member of the supergroup chat',
      }),
    ).toEqual({
      kind: 'misconfigured',
      message: 'Chat membership check misconfigured: bot is not in the chat',
    })
  })

  it('maps unknown telegram errors to unavailable', () => {
    expect(
      resolveChatMembershipResult({
        ok: false,
        error_code: 500,
        description: 'Internal Server Error',
      }),
    ).toEqual({
      kind: 'unavailable',
      message: 'Failed to verify chat membership',
    })
  })
})
