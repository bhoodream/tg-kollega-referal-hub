import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '../components/AppToaster'
import { apiFetch } from '../lib/apiClient'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { queryKeys } from '../lib/queryKeys'
import { openTelegramInvoice, triggerHaptic } from '../lib/telegramChrome'
import { APP_TOAST_MESSAGES } from '../lib/toastMessages'

export const useSupportDonation = () => {
  const queryClient = useQueryClient()
  const [pendingChannel, setPendingChannel] = useState<'stars' | null>(null)
  const [pendingAmount, setPendingAmount] = useState<number | null>(null)

  const donateStars = async (amount: number) => {
    if (pendingChannel) {
      return
    }

    setPendingChannel('stars')
    setPendingAmount(amount)
    try {
      const data = await apiFetch<{ invoiceLink: string }>('/api/support/stars-invoice', {
        method: 'POST',
        body: { amount },
      })
      const status = await openTelegramInvoice(data.invoiceLink)
      if (status === 'paid') {
        toast.success(APP_TOAST_MESSAGES.supportStarsThanks)
        triggerHaptic('medium')
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.supportTotals }),
          queryClient.invalidateQueries({ queryKey: queryKeys.hubStats }),
          queryClient.invalidateQueries({ queryKey: queryKeys.members.all }),
        ])
        return
      }
      if (status === 'cancelled') {
        toast(APP_TOAST_MESSAGES.supportCancelled)
        return
      }
      toast.error(APP_TOAST_MESSAGES.supportFailed)
      triggerHaptic('heavy')
    } catch (error) {
      toast.error(mapApiErrorMessage(error, APP_TOAST_MESSAGES.supportFailed))
      triggerHaptic('heavy')
    } finally {
      setPendingChannel(null)
      setPendingAmount(null)
    }
  }

  return {
    pendingChannel,
    pendingAmount,
    isPending: pendingChannel !== null,
    donateStars,
  }
}
