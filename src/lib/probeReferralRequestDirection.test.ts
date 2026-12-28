import { describe, expect, it, vi } from 'vitest'
import { probeReferralRequestDirection } from './probeReferralRequestDirection'

const requestId = '22222222-2222-4222-8222-222222222222'

describe('probeReferralRequestDirection', () => {
  it('returns incoming when the lookup finds an incoming request', async () => {
    const lookup = vi.fn().mockResolvedValue({ direction: 'incoming' })

    await expect(probeReferralRequestDirection(requestId, lookup)).resolves.toBe('incoming')
    expect(lookup).toHaveBeenCalledWith(requestId)
  })

  it('returns outgoing when the lookup finds an outgoing request', async () => {
    const lookup = vi.fn().mockResolvedValue({ direction: 'outgoing' })

    await expect(probeReferralRequestDirection(requestId, lookup)).resolves.toBe('outgoing')
    expect(lookup).toHaveBeenCalledWith(requestId)
  })

  it('returns null when the lookup finds no request', async () => {
    const lookup = vi.fn().mockResolvedValue(null)

    await expect(probeReferralRequestDirection(requestId, lookup)).resolves.toBeNull()
  })

  it('rethrows lookup errors', async () => {
    const lookup = vi.fn().mockRejectedValue(new Error('network'))

    await expect(probeReferralRequestDirection(requestId, lookup)).rejects.toThrow('network')
  })
})
