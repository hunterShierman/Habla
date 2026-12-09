import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { liveRequest } from './liveSessions'
import { MOCK_MODE } from './supabase'
import { GUEST_MODE, guestRemaining } from './guest'

export function useTrialBalance() {
  const accountId = useAuthStore(state => state.user?.id)
  const [balance, setBalance] = useState<{ accountId: string; remaining: number | null }>()

  useEffect(() => {
    if (MOCK_MODE || !accountId) return
    const controller = new AbortController()
    void liveRequest<{ remaining: number | null }>('/trial-balance', { signal: controller.signal })
      .then(({ remaining }) => {
        if (!controller.signal.aborted) setBalance({ accountId, remaining })
      })
      .catch(() => {
        if (!controller.signal.aborted) setBalance({ accountId, remaining: null })
      })
    return () => controller.abort()
  }, [accountId])

  const remaining = GUEST_MODE ? guestRemaining() : balance && balance.accountId === accountId ? balance.remaining : null
  return {
    exhausted: remaining === 0,
    label: remaining === null ? null : remaining === 0
      ? (GUEST_MODE ? 'You’ve used both guest conversations.' : 'You’ve used your 5 free conversations.')
      : `${remaining} free conversation${remaining === 1 ? '' : 's'} left`,
  }
}
