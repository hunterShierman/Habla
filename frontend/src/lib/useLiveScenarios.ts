import { useEffect, useState } from 'react'
import { listLiveScenarios } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { MOCK_MODE } from '@/lib/supabase'
import { GUEST_MODE } from '@/lib/guest'

const useMockScenarios = MOCK_MODE && !GUEST_MODE

export function useLiveScenarios() {
  const [scenarios, setScenarios] = useState<LiveScenario[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    if (useMockScenarios) return
    const controller = new AbortController()
    listLiveScenarios(controller.signal).then(results => {
      if (!controller.signal.aborted) setScenarios(results)
    }).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message)
    }).finally(() => {
      if (!controller.signal.aborted) setSettled(true)
    })
    return () => controller.abort()
  }, [attempt])

  return {
    scenarios: scenarios ?? [],
    settled: useMockScenarios || settled,
    loading: !useMockScenarios && !scenarios && !error,
    error,
    retry() {
      setError('')
      setAttempt(value => value + 1)
    },
  }
}
