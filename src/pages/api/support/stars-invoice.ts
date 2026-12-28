import type { APIRoute } from 'astro'
import {
  authenticateRequest,
  errorResponse,
  handleApiError,
  jsonResponse,
} from '../../../lib/apiAuth'
import { getHubConfig } from '../../../lib/hubConfig'
import { assertRateLimit } from '../../../lib/rateLimit'
import { assertSupportPaymentsLive, getSupportConfig } from '../../../lib/supportConfig'
import { validateSupportStarsAmount } from '../../../lib/supportDonation'
import {
  STARS_DONATION_PRICE_LABEL,
  resolveStarsDonationDescription,
  resolveStarsDonationTitle,
} from '../../../lib/supportStarsDonation'
import { buildSupportStarsInvoicePayload } from '../../../lib/starsInvoice'
import { createStarsInvoiceLink } from '../../../lib/telegramBotApi'

export const POST: APIRoute = async (context) => {
  try {
    const session = await authenticateRequest(context)
    assertRateLimit(session.member.telegram_id, 'mutation')

    const support = getSupportConfig()
    if (!support.starsEnabled) {
      return errorResponse('Stars support is disabled', 404)
    }

    assertSupportPaymentsLive()

    const body = (await context.request.json()) as { amount?: unknown }
    const validation = validateSupportStarsAmount(body.amount, support.starsPresets)
    if (!validation.ok) {
      return errorResponse(validation.error)
    }

    const hub = getHubConfig()
    const invoice = buildSupportStarsInvoicePayload({
      title: resolveStarsDonationTitle(hub.branding.name),
      memberId: session.member.id,
      starsAmount: validation.amount,
      description: resolveStarsDonationDescription(hub.branding.name),
      priceLabel: STARS_DONATION_PRICE_LABEL,
    })

    const invoiceLink = await createStarsInvoiceLink(invoice)
    return jsonResponse({ invoiceLink })
  } catch (error) {
    return handleApiError(error)
  }
}
