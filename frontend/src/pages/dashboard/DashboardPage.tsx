import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { useLiveScenarios } from '@/lib/useLiveScenarios'
import { useWeeklyPractice } from '@/lib/useWeeklyPractice'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Profile } from '@/types'
import { LevelProgress, TodaysStop } from './PracticeProgress'
import { WeeklyPractice } from './WeeklyPractice'
import { ScenarioPreviews } from './ScenarioPreviews'
import { CityPostcards } from './CityPostcards'
import { localDayNumber, pickDailyScenario } from './dailyScenario'
import './DashboardPage.css'

const overviewGrid = 'dash-overview-grid'

export function DashboardPage() {
  const profile = useAuthStore(state => state.profile)
  if (!profile) {
    return <div className={overviewGrid} aria-label="Loading dashboard">
      <Skeleton className="h-72 rounded-[18px]" />
      <Skeleton className="h-72 rounded-[18px]" />
    </div>
  }
  return <DashboardContent key={profile.id} profile={profile} />
}

function DashboardContent({ profile }: { profile: Profile }) {
  const profileId = profile.id
  const { scenarios, loading, error, retry, settled: scenariosSettled } = useLiveScenarios()
  const weekly = useWeeklyPractice(profileId)
  const [day, setDay] = useState(() => localDayNumber(new Date()))
  const todaysScenario = pickDailyScenario(scenarios, day, profileId)
  const cardsReady = scenariosSettled && weekly.settled

  useEffect(() => {
    let timer: number

    function updateDay() {
      window.clearTimeout(timer)
      const now = new Date()
      setDay(localDayNumber(now))
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = window.setTimeout(updateDay, midnight.getTime() - now.getTime())
    }

    updateDay()
    window.addEventListener('focus', updateDay)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', updateDay)
    }
  }, [])

  useEffect(() => {
    if (MOCK_MODE) return
    const controller = new AbortController()

    async function refreshXp() {
      const { data } = await supabase.from('profiles').select('total_xp')
        .eq('id', profileId).abortSignal(controller.signal).single()
      const { profile: current, setProfile } = useAuthStore.getState()
      if (!controller.signal.aborted && data && current && current.id === profileId) {
        setProfile({ ...current, total_xp: data.total_xp })
      }
    }

    void refreshXp()
    return () => controller.abort()
  }, [profileId])

  const greetingName = profile.username?.trim()
  const greetingHeadline = greetingName ? `¡Hola, ${greetingName}!` : '¡Hola!'

  return (
    <div className="dashboard pb-6">
      <div className="dash-stack">
        <section className="flex items-center justify-between gap-6 [@media(max-width:1050px)]:flex-wrap [@media(max-width:1000px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4" aria-label="Practice overview">
          <div>
            <h1 className="dash-greeting">{greetingHeadline}</h1>
            <p className="mt-1 text-[15px] text-(--dash-muted)">A little conversation. A little more confidence.</p>
          </div>
        </section>
        {cardsReady ? <div className="dash-top-cards-ready dash-stack">
          <div className={overviewGrid}>
            {todaysScenario && <TodaysStop scenario={todaysScenario} />}
            {loading && <Skeleton className="h-72 rounded-[18px]" role="status" aria-label="Loading scenarios" />}
            {error && <div className="dash-panel"><p role="alert">{error}</p><Button onClick={retry}>Try again</Button></div>}
            <LevelProgress profile={profile} />
          </div>
          <WeeklyPractice summary={weekly.summary} failed={weekly.failed} retry={weekly.retry} />
          <CityPostcards />
        </div> : <div className="grid gap-7" role="status" aria-label="Loading dashboard cards">
          <Skeleton className="h-56 rounded-[24px]" />
          <div className={overviewGrid}>
            <Skeleton className="h-72 rounded-[18px]" />
            <Skeleton className="h-72 rounded-[18px]" />
          </div>
          <Skeleton className="h-72 rounded-[18px]" />
        </div>}
        {cardsReady && <ScenarioPreviews scenarios={scenarios} />}
      </div>
    </div>
  )
}
