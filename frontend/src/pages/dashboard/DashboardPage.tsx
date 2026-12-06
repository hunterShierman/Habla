import { useEffect } from 'react'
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
import './DashboardPage.css'

const overviewGrid = 'grid grid-cols-[1.25fr_1fr] gap-5 [@media(max-width:700px)]:grid-cols-1'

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
  const featured = scenarios.find(scenario => scenario.featured)
  const cardsReady = scenariosSettled && weekly.settled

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
    <div className="dashboard relative overflow-hidden pt-3 pb-12 text-foreground">
      <div className="relative z-1 flex flex-col gap-7">
        <section className="flex items-center justify-between gap-6 [@media(max-width:1050px)]:flex-wrap [@media(max-width:1000px)]:items-start [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:gap-4" aria-label="Practice overview">
          <div>
            <h1 className="text-[40px] leading-[1.1] [@media(max-width:600px)]:text-[34px]">{greetingHeadline}</h1>
            <p className="mt-1 text-[13px]">A little conversation. A little more confidence.</p>
          </div>
        </section>
        {cardsReady ? <div className="dash-top-cards-ready grid gap-7">
          <WeeklyPractice summary={weekly.summary} failed={weekly.failed} retry={weekly.retry} />
          <div className={overviewGrid}>
            {featured && <TodaysStop scenario={featured} />}
            {loading && <Skeleton className="h-72 rounded-[18px]" role="status" aria-label="Loading scenarios" />}
            {error && <div className="min-w-0 rounded-[18px] border border-border bg-white p-6"><p role="alert">{error}</p><Button onClick={retry}>Try again</Button></div>}
            <LevelProgress profile={profile} />
          </div>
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
