import { describe, expect, it } from 'vitest'
import {
  buildTelegramInitData,
  DEMO_TELEGRAM_USER,
} from './buildTelegramInitData'
import { hasInitDataSignatureParam } from './initDataSignatureParam'
import { parseQuotedEnvValue } from './formatEnvValue'
import { validateTelegramInitData } from './validateTelegramInitData'

const BOT_TOKEN = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11'

describe('buildTelegramInitData', () => {
  it('builds initData signed with bot token', async () => {
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })
    const parsed = await validateTelegramInitData(initData, BOT_TOKEN)
    expect(parsed.user).toEqual(DEMO_TELEGRAM_USER)
  })

  it('includes signature param required by init-data parser', async () => {
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })
    expect(hasInitDataSignatureParam(initData)).toBe(true)
  })

  it('remains valid when stored in dotenv-style quoted value', async () => {
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })
    const quoted = `"${initData.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
    const restored = parseQuotedEnvValue(quoted)

    await expect(validateTelegramInitData(restored, BOT_TOKEN)).resolves.toMatchObject({
      user: DEMO_TELEGRAM_USER,
    })
  })

  it('fails validation when signature param was stripped from stored initData', async () => {
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })
    const stripped = initData.replace(/&signature=[^&]*/, '')

    await expect(validateTelegramInitData(stripped, BOT_TOKEN)).rejects.toThrow(
      'initData signature mismatch',
    )
  })
})
