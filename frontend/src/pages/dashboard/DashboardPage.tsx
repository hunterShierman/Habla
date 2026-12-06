import { useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { useLiveScenarios } from '@/lib/useLiveScenarios'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { LevelProgress, TodaysStop } from './PracticeProgress'
import { WeeklyPractice } from './WeeklyPractice'
import { ScenarioPreviews } from './ScenarioPreviews'
import { CityPostcards } from './CityPostcards'
import './DashboardPage.css'

export function DashboardPage() {
  const { profile } = useAuthStore()
  const profileId = profile?.id
  const { scenarios, loading, error, retry } = useLiveScenarios()
  const featured = scenarios.find(scenario => scenario.featured)

  useEffect(() => {
    if (MOCK_MODE || !profileId) return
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

  if (!profile) {
    return <div className="dash-overview-grid" aria-label="Loading dashboard">
      <Skeleton className="h-72 rounded-[18px]" />
      <Skeleton className="h-72 rounded-[18px]" />
    </div>
  }

  const greetingName = profile.username?.trim()
  const greetingHeadline = greetingName ? `¡Hola, ${greetingName}!` : '¡Hola!'

  return (
    <div className="dash-wrap figma-dashboard">
      <div className="dash-content">
        <section className="figma-welcome" aria-label="Practice overview">
          <div>
            <h1 className="dash-hero-title">{greetingHeadline}</h1>
            <p className="dash-hero-sub">A little conversation. A little more confidence.</p>
          </div>
        </section>
        <WeeklyPractice key={profile.id} />
        <div className="dash-overview-grid">
          {featured && <TodaysStop scenario={featured} />}
          {loading && <Skeleton className="h-72 rounded-[18px]" aria-label="Loading scenarios" />}
          {error && <div role="alert"><p>{error}</p><Button onClick={retry}>Try again</Button></div>}
          <LevelProgress profile={profile} />
        </div>
        <CityPostcards />
        <ScenarioPreviews scenarios={scenarios} />
      </div>
    </div>
  )
}
