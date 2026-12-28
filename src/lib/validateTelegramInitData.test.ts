import { describe, expect, it } from 'vitest'
import type { User } from '@tma.js/types'
import { buildTelegramInitData } from './buildTelegramInitData'
import {
  formatDisplayName,
  parseTelegramUser,
  validateTelegramInitData,
  TelegramInitDataError,
} from './validateTelegramInitData'

const BOT_TOKEN = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11'

const buildInitData = async (overrides?: {
  user?: User
  authDate?: number
}): Promise<string> =>
  buildTelegramInitData({
    botToken: BOT_TOKEN,
    user: overrides?.user ?? {
      id: 42,
      first_name: 'Demo',
      username: 'demo_user',
    },
    authDate: overrides?.authDate,
  })

describe('validateTelegramInitData', () => {
  it('accepts valid initData', async () => {
    const initData = await buildInitData()
    const parsed = await validateTelegramInitData(initData, BOT_TOKEN)
    expect(parsed.user.id).toBe(42)
    expect(parsed.user.first_name).toBe('Demo')
  })

  it('rejects tampered hash', async () => {
    const initData = await buildInitData()
    const tampered = initData.replace(/hash=[^&]+/, 'hash=deadbeef')
    await expect(validateTelegramInitData(tampered, BOT_TOKEN)).rejects.toBeInstanceOf(
      TelegramInitDataError,
    )
  })

  it('rejects expired auth_date', async () => {
    const initData = await buildInitData({
      authDate: Math.floor(Date.now() / 1000) - 100_000,
    })
    await expect(validateTelegramInitData(initData, BOT_TOKEN, 86_400)).rejects.toThrow(
      'initData expired',
    )
  })

  it('rejects tampered signature field', async () => {
    const initData = await buildInitData()
    const withSignature = `${initData}&signature=third-party-ed25519-signature`

    await expect(validateTelegramInitData(withSignature, BOT_TOKEN)).rejects.toThrow(
      'initData signature mismatch',
    )
  })

  it('accepts user payload with photo_url', async () => {
    const initData = await buildInitData({
      user: {
        id: 900_000_001,
        first_name: 'Демо',
        last_name: 'Участник',
        username: 'demo_member',
        photo_url: 'https://t.me/i/userpic/320/demo.svg',
      },
    })

    const parsed = await validateTelegramInitData(initData, BOT_TOKEN)
    expect(parsed.user.id).toBe(900_000_001)
    expect(parsed.user.photo_url).toBe('https://t.me/i/userpic/320/demo.svg')
  })

  it('parses full Telegram user fields from a full initData', async () => {
    const initData =
      'query_id=AAH9w7XQAAAAABdemoQueryID1&user=%7B%22id%22%3A900000001%2C%22first_name%22%3A%22%D0%94%D0%B5%D0%BC%D0%BE%22%2C%22last_name%22%3A%22%D0%A3%D1%87%D0%B0%D1%81%D1%82%D0%BD%D0%B8%D0%BA%22%2C%22username%22%3A%22demo_member%22%2C%22language_code%22%3A%22ru%22%2C%22allows_write_to_pm%22%3Atrue%2C%22photo_url%22%3A%22https%3A%5C%2F%5C%2Ft.me%5C%2Fi%5C%2Fuserpic%5C%2F320%5C%2Fdemo-member.svg%22%7D&auth_date=1735689600&signature=R0VUeC1kZW1vLXNpZ24tcmVwbGFjZWQtcmVhbC1maXh0dXJlLXN5bnRoZXRpYy1hYWFhYWFhYWFhYWFhYWEAAA&hash=deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef'

    const signed = await buildInitData({
      user: {
        id: 900_000_001,
        first_name: 'Демо',
        last_name: 'Участник',
        username: 'demo_member',
        language_code: 'ru',
        allows_write_to_pm: true,
        photo_url:
          'https://t.me/i/userpic/320/demo-member.svg',
      },
    })

    const parsed = await validateTelegramInitData(signed, BOT_TOKEN)
    expect(parsed.user.allows_write_to_pm).toBe(true)
    expect(parsed.user.photo_url).toContain('t.me/i/userpic')
    expect(parsed.user.username).toBe('demo_member')

    await expect(validateTelegramInitData(initData, BOT_TOKEN)).rejects.toBeInstanceOf(
      TelegramInitDataError,
    )
  })
})

describe('parseTelegramUser', () => {
  it('parses user json', () => {
    const user = parseTelegramUser(
      JSON.stringify({ id: 1, first_name: 'A', last_name: 'B' }),
    )
    expect(formatDisplayName(user)).toBe('A B')
  })
})
