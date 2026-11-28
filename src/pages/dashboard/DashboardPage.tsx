import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import type { Scenario } from '@/types'
import './DashboardPage.css'


const BADGE_CLASS: Record<string, string> = {
  beginner:     'dash-badge dash-badge-beginner',
  intermediate: 'dash-badge dash-badge-intermediate',
  advanced:     'dash-badge dash-badge-advanced',
}

/**
 * Loads active scenarios and renders learner progress and scenario choices.
 *
 * @remarks Accepts no props; reads the learner profile from the auth store.
 * @returns The dashboard with learner progress and available scenarios.
 */
export function DashboardPage() {
  const { profile } = useAuthStore()
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (MOCK_MODE) {
      setScenarios(MOCK_SCENARIOS)
      setLoading(false)
      return
    }
    supabase
      .from('scenarios')
      .select('*')
      .eq('is_active', true)
      .order('difficulty')
      .then(({ data }) => {
        setScenarios((data as Scenario[]) ?? [])
        setLoading(false)
      })
  }, [])

  if (!profile) return <div className="dash-loading">Loading profile…</div>

  return (
    <>
      <div className="dash-wrap">
        <div className="dash-orb1" />
        <div className="dash-orb2" />
        <div className="dash-orb3" />

        <div className="dash-content">
          {/* Stats bar */}
          <div className="dash-stats">
            <div className="dash-stat">
              <div className="dash-stat-num">{profile.conversations_used}</div>
              <div className="dash-stat-label">Sessions</div>
            </div>
          </div>

          {/* Scenarios */}
          <div>
            <h2 className="dash-section-title">Choose a scenario</h2>
            {loading ? (
              <div className="dash-loading">Loading scenarios…</div>
            ) : (
              <div className="dash-grid">
                {scenarios.map((scenario) => (
                  <div
                    key={scenario.id}
                    className="dash-card"
                  >
                    <div className="dash-card-header">
                      <span className="dash-card-title">{scenario.title}</span>
                      <span className={BADGE_CLASS[scenario.difficulty] ?? 'dash-badge'}>
                        {scenario.difficulty}
                      </span>
                    </div>
                    <p className="dash-card-desc">{scenario.description}</p>
                    <div className="dash-card-footer">
                      <Link to={`/scenarios/${scenario.id}`} className="dash-btn">Start</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
