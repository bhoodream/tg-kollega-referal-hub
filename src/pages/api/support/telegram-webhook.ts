import type { APIRoute } from 'astro'
import { jsonResponse } from '../../../lib/apiAuth'
import {
  buildStarsDonationInput,
  recordSupportDonation,
} from '../../../lib/supportDonationStore'
import { getSupportConfig, resolveSupportPaymentsMode } from '../../../lib/supportConfig'
import {
  isValidSupportStarsPreCheckout,
  parseTelegramPreCheckoutQuery,
  parseTelegramSuccessfulPayment,
} from '../../../lib/starsInvoice'
import { answerPreCheckoutQuery } from '../../../lib/telegramBotApi'
import { assertTelegramWebhookSecret } from '../../../lib/telegramWebhookSecret'
import { handleTelegramBotUpdate } from '../../../lib/telegramBotUpdates'

export const POST: APIRoute = async (context) => {
  try {
    assertTelegramWebhookSecret(context.request)
  } catch {
    return jsonResponse({ ok: false }, 401)
  }

  let update: unknown
  try {
    update = await context.request.json()
  } catch {
    return jsonResponse({ ok: false }, 400)
  }

  const preCheckout = parseTelegramPreCheckoutQuery(update)
  if (preCheckout) {
    if (resolveSupportPaymentsMode() === 'preview') {
      try {
        await answerPreCheckoutQuery(preCheckout.id, false)
      } catch (error) {
        console.error('[support telegram] answerPreCheckoutQuery preview deny failed', error)
      }
      return jsonResponse({ ok: true, preview: true })
    }

    const allowed = getSupportConfig().starsPresets
    const ok = isValidSupportStarsPreCheckout(preCheckout, allowed)
    try {
      await answerPreCheckoutQuery(preCheckout.id, ok)
    } catch (error) {
      console.error('[support telegram] answerPreCheckoutQuery failed', error)
      return jsonResponse({ ok: false }, 500)
    }
    return jsonResponse({ ok: true, accepted: ok })
  }

  const payment = parseTelegramSuccessfulPayment(update)
  if (payment) {
    if (resolveSupportPaymentsMode() === 'preview') {
      return jsonResponse({ ok: true, preview: true })
    }
    try {
      const donation = buildStarsDonationInput(payment)
      if (donation) {
        await recordSupportDonation(donation)
      }
    } catch (error) {
      console.error('[support telegram] failed to record stars donation', error)
      return jsonResponse({ ok: false }, 500)
    }
    return jsonResponse({ ok: true })
  }

  await handleTelegramBotUpdate(update)
  return jsonResponse({ ok: true })
}
