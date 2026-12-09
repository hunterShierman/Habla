import { useEffect, useState } from 'react'
import { MOCK_MODE } from '@/lib/supabase'
import { requestWeeklyPractice } from '@/lib/weeklyPractice'
import type { WeeklyPracticeSummary } from '@/lib/weeklyPractice'
import { useAuthStore } from '@/store/authStore'
import { GUEST_MODE, guestWeeklyPractice } from '@/lib/guest'

export function useWeeklyPractice(profileId: string) {
  const [summary, setSummary] = useState<WeeklyPracticeSummary>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState(false)
  const guestGoal = useAuthStore(state => state.profile?.weekly_goal_minutes ?? 30)

  useEffect(() => {
    if (MOCK_MODE) return
    const controller = new AbortController()
    const profile = useAuthStore.getState().profile
    requestWeeklyPractice(!profile?.time_zone, controller.signal).then(result => {
      const { profile: current, setProfile } = useAuthStore.getState()
      if (controller.signal.aborted || current?.id !== profileId) return
      if (!current.time_zone) setProfile({ ...current, time_zone: result.time_zone })
      setSummary(result)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    }).finally(() => {
      if (!controller.signal.aborted) setSettled(true)
    })
    return () => controller.abort()
  }, [attempt, profileId])

  return {
    summary: GUEST_MODE ? guestWeeklyPractice(guestGoal) : summary,
    failed,
    settled: MOCK_MODE || settled,
    retry() {
      setFailed(false)
      setAttempt(value => value + 1)
    },
  }
}
