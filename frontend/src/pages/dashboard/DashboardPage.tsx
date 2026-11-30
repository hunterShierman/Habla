import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookMarked,
  CheckCircle2,
  Clock,
  Search,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import {
  MOCK_CONVERSATIONS,
  MOCK_SAVED_PHRASES,
  MOCK_SCENARIOS,
} from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getScenarioUiCue } from './scenarioMeta'
import type { SavedPhrase, Scenario, Session } from '@/types'
import { DailyQuest, LevelProgress, PracticeActivity, ActiveQuest } from './PracticeProgress'
import { ScenarioPreviews } from './ScenarioPreviews'
import './DashboardPage.css'

type DifficultyFilter = 'all' | Scenario['difficulty']

const DIFFICULTY_FILTERS: Array<{ label: string; value: DifficultyFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
]

const BADGE_CLASS: Record<Scenario['difficulty'], string> = {
  beginner: 'dash-badge dash-badge-beginner',
  intermediate: 'dash-badge dash-badge-intermediate',
  advanced: 'dash-badge dash-badge-advanced',
}

const SESSION_STATUS_LABEL: Record<Session['status'], string> = {
  completed: 'Completed',
  abandoned: 'Ended early',
  active: 'In progress',
}

/**
 * Formats a session duration in seconds as a concise minute string.
 *
 * @param durationSeconds Total session duration in seconds, or null.
 * @returns Formatted duration label such as `5 min` or `Under 1 min`.
 */
function formatDuration(durationSeconds: number | null): string {
  if (durationSeconds === null) return 'In progress'
  const minutes = Math.round(durationSeconds / 60)
  return minutes <= 0 ? 'Under 1 min' : `${minutes} min`
}

/**
 * Renders Habla's post-login Practice Hub with inline coaching setup,
 * a CEFR-matched recommended scenario, recent sessions/phrases, and scenario filters.
 *
 * @remarks Accepts no props; reads learner auth state from the auth store.
 * @returns The Practice Hub dashboard.
 */
export function DashboardPage() {
  const { user, profile } = useAuthStore()
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>([])
  const [loading, setLoading] = useState(true)
  const [activityFailed, setActivityFailed] = useState(false)
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboardData() {
      if (MOCK_MODE) {
        setScenarios(MOCK_SCENARIOS)
        setSessions(
          MOCK_CONVERSATIONS.map((conversation) => ({
            id: conversation.id,
            user_id: conversation.user_id,
            scenario_id: conversation.scenario_id,
            status: conversation.ended_at ? 'completed' : 'active',
            started_at: conversation.started_at,
            ended_at: conversation.ended_at,
            duration_seconds: conversation.duration_seconds,
          })),
        )
        setSavedPhrases(MOCK_SAVED_PHRASES)
        setLoading(false)
        return
      }

      if (!user) {
        setLoading(false)
        return
      }

      const [scenariosRes, sessionsRes, phrasesRes] = await Promise.all([
        supabase
          .from('scenarios')
          .select('*')
          .eq('is_active', true)
          .order('difficulty'),
        (async () => {
          const allSessions: Session[] = []
          let offset = 0
          while (true) {
            const result = await supabase.from('sessions')
              .select('id, user_id, scenario_id, status, started_at, ended_at, duration_seconds')
              .eq('user_id', user.id)
              .order('started_at', { ascending: false }).order('id')
              .range(offset, offset + 999)
            if (result.error) return { data: null, error: result.error }
            allSessions.push(...(result.data as Session[]))
            if (result.data.length < 1000) return { data: allSessions, error: null }
            offset += 1000
          }
        })(),
        supabase
          .from('saved_phrases')
          .select('id, user_id, session_id, spanish, english, example, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      if (!active) return

      if (scenariosRes.error) {
        toast.error(`Could not load scenarios: ${scenariosRes.error.message}`)
      } else {
        setScenarios((scenariosRes.data as Scenario[]) ?? [])
      }

      setActivityFailed(Boolean(sessionsRes.error || scenariosRes.error))
      if (sessionsRes.error) {
        toast.error(`Could not load recent sessions: ${sessionsRes.error.message}`)
      } else {
        setSessions((sessionsRes.data as Session[]) ?? [])
      }

      if (phrasesRes.error) {
        toast.error(`Could not load saved phrases: ${phrasesRes.error.message}`)
      } else {
        setSavedPhrases((phrasesRes.data as SavedPhrase[]) ?? [])
      }

      setLoading(false)
    }

    void loadDashboardData()
    return () => {
      active = false
    }
  }, [user])

  const scenarioMap = useMemo(() => {
    return new Map(scenarios.map((scenario) => [scenario.id, scenario]))
  }, [scenarios])

  const completedScenarioIds = useMemo(() => {
    const ids = new Set<string>()
    for (const session of sessions) {
      if (session.status === 'completed' && session.scenario_id) {
        ids.add(session.scenario_id)
      }
    }
    return ids
  }, [sessions])

  const filteredScenarios = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return scenarios.filter((scenario) => {
      if (difficultyFilter !== 'all' && scenario.difficulty !== difficultyFilter) {
        return false
      }
      if (!query) return true
      return (
        scenario.title.toLowerCase().includes(query) ||
        scenario.description.toLowerCase().includes(query) ||
        scenario.setting.toLowerCase().includes(query)
      )
    })
  }, [scenarios, difficultyFilter, searchQuery])

  if (!profile) {
    return (
      <div className="dash-wrap">
        <div className="dash-content">
          <div className="dash-hero-grid">
            <Skeleton className="h-72 rounded-[22px] bg-[rgba(123,44,191,0.08)]" />
            <Skeleton className="h-72 rounded-[22px] bg-[rgba(123,44,191,0.08)]" />
          </div>
          <div className="dash-grid">
            <Skeleton className="h-52 rounded-[18px] bg-[rgba(123,44,191,0.08)]" />
            <Skeleton className="h-52 rounded-[18px] bg-[rgba(123,44,191,0.08)]" />
            <Skeleton className="h-52 rounded-[18px] bg-[rgba(123,44,191,0.08)]" />
          </div>
        </div>
      </div>
    )
  }

  const greetingName = profile.username?.trim()
  const greetingHeadline = greetingName
    ? `¡Hola, ${greetingName}!`
    : '¡Hola!'

  // Temporary visual preview data for the activity and learning-level panels.
  const previewWeekStart = new Date()
  previewWeekStart.setHours(12, 0, 0, 0)
  previewWeekStart.setDate(previewWeekStart.getDate() - (previewWeekStart.getDay() + 6) % 7)
  const previewSessions: Session[] = [4, 7, 3, 8, 5, 6, 2].map((minutes, index) => {
    const date = new Date(previewWeekStart)
    date.setDate(date.getDate() + index)
    return {
      id: `activity-preview-${index}`,
      user_id: profile.id,
      scenario_id: null,
      status: 'completed',
      started_at: date.toISOString(),
      ended_at: new Date(date.getTime() + minutes * 60_000).toISOString(),
      duration_seconds: minutes * 60,
    }
  })

  return (
    <div className="dash-wrap figma-dashboard">
      <div className="dash-content">
        <section className="figma-welcome" aria-label="Practice overview">
          <div><h1 className="dash-hero-title">{greetingHeadline}</h1>
            <p className="dash-hero-sub">A little conversation. A little more confidence.</p>
          </div>
        </section>
        <div className="dash-overview-grid">
          <DailyQuest />
          <LevelProgress profile={{ ...profile, cefr_level: 'B2', level: 11, total_xp: 2120 }} />
        </div>
        <PracticeActivity sessions={previewSessions} loading={false} failed={false} />
        <ScenarioPreviews
          quest={<ActiveQuest scenarios={scenarios} completedIds={completedScenarioIds} loading={loading} failed={activityFailed} />}
          practiceLoop={          <aside className="dash-glass-panel" aria-label="Your Practice Loop">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold tracking-[-0.2px] text-[#240046]">
                  Your Practice Loop
                </h2>
                <p className="text-xs text-[rgba(58,15,100,0.6)]">
                  {profile.conversations_used}{' '}
                  {profile.conversations_used === 1 ? 'session' : 'sessions'} completed
                </p>
              </div>
            </div>

            <Tabs defaultValue="recent" className="gap-3">
              <TabsList className="w-full rounded-xl bg-[rgba(123,44,191,0.08)] p-1">
                <TabsTrigger value="recent" className="rounded-lg text-xs font-semibold">
                  <Clock className="size-3.5" />
                  Recent
                </TabsTrigger>
                <TabsTrigger value="phrases" className="rounded-lg text-xs font-semibold">
                  <BookMarked className="size-3.5" />
                  Saved phrases
                </TabsTrigger>
              </TabsList>

              <TabsContent value="recent">
                {loading ? (
                  <div className="flex flex-col gap-2.5">
                    <Skeleton className="h-14 rounded-xl bg-[rgba(123,44,191,0.08)]" />
                    <Skeleton className="h-14 rounded-xl bg-[rgba(123,44,191,0.08)]" />
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="dash-empty-box">
                    <p className="dash-empty-title">No conversations yet</p>
                    <p className="dash-empty-copy">
                      Start a roleplay below to practice speaking and unlock your first coaching
                      recap.
                    </p>
                  </div>
                ) : (
                  <div className="dash-loop-list">
                    {sessions.slice(0, 3).map((session) => {
                      const matchedScenario = session.scenario_id
                        ? scenarioMap.get(session.scenario_id)
                        : undefined
                      const title = matchedScenario?.title ?? 'Spanish roleplay'
                      const formattedDate = new Date(session.started_at).toLocaleDateString(
                        undefined,
                        { month: 'short', day: 'numeric' },
                      )

                      return (
                        <div key={session.id} className="dash-loop-item">
                          <div className="min-w-0">
                            <p className="dash-loop-title truncate">{title}</p>
                            <p className="dash-loop-meta">
                              {SESSION_STATUS_LABEL[session.status]} · {formattedDate} ·{' '}
                              {formatDuration(session.duration_seconds)}
                            </p>
                          </div>
                          {session.status === 'completed' ? (
                            <Link to={`/feedback/${session.id}`} className="dash-loop-link">
                              View recap
                            </Link>
                          ) : session.scenario_id ? (
                            <Link
                              to={`/scenarios/${session.scenario_id}`}
                              className="dash-loop-link"
                            >
                              Retry
                            </Link>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="phrases">
                {loading ? (
                  <div className="flex flex-col gap-2.5">
                    <Skeleton className="h-14 rounded-xl bg-[rgba(123,44,191,0.08)]" />
                    <Skeleton className="h-14 rounded-xl bg-[rgba(123,44,191,0.08)]" />
                  </div>
                ) : savedPhrases.length === 0 ? (
                  <div className="dash-empty-box">
                    <p className="dash-empty-title">No saved phrases yet</p>
                    <p className="dash-empty-copy">
                      Save natural expressions from your post-session coaching to review them here.
                    </p>
                  </div>
                ) : (
                  <div className="dash-loop-list">
                    {savedPhrases.slice(0, 3).map((phrase) => (
                      <div key={phrase.id} className="dash-phrase-card">
                        <p className="dash-phrase-es">{phrase.spanish}</p>
                        {phrase.english && <p className="dash-phrase-en">{phrase.english}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </aside>
}
        />
        <details className="figma-all-scenarios"><summary>Browse all practice scenarios</summary>
        {/* Scenario Browser */}
        <section aria-label="Choose a Scenario">
          <div className="dash-browser-header">
            <div>
              <h2 className="dash-section-title">Choose a Scenario</h2>
              <p className="dash-section-sub">
                Pick a real-world situation to practice your spoken Spanish and register.
              </p>
            </div>

            <div className="dash-filter-controls">
              <div
                className="dash-filter-pills"
                role="group"
                aria-label="Filter scenarios by difficulty"
              >
                {DIFFICULTY_FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={difficultyFilter === filter.value}
                    className={cn(
                      'dash-filter-pill',
                      difficultyFilter === filter.value && 'dash-filter-pill-active',
                    )}
                    onClick={() => setDifficultyFilter(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[rgba(58,15,100,0.48)]"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search scenarios..."
                  aria-label="Search scenarios"
                  className="h-9 rounded-full border-[rgba(123,44,191,0.14)] bg-white/75 pr-8 pl-8 text-[13px] text-[#240046] placeholder:text-[rgba(58,15,100,0.48)] focus-visible:border-[#7b2cbf] focus-visible:ring-[#7b2cbf]/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-[rgba(58,15,100,0.52)] hover:text-[#240046]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="dash-grid">
              <Skeleton className="h-52 rounded-[18px] bg-[rgba(123,44,191,0.08)]" />
              <Skeleton className="h-52 rounded-[18px] bg-[rgba(123,44,191,0.08)]" />
              <Skeleton className="h-52 rounded-[18px] bg-[rgba(123,44,191,0.08)]" />
            </div>
          ) : filteredScenarios.length === 0 ? (
            <div className="dash-glass-panel items-start">
              <p className="dash-empty-title">No scenarios match your filters</p>
              <p className="dash-empty-copy">
                Try clearing your search or switching back to all difficulty levels.
              </p>
              <button
                type="button"
                className="dash-btn-secondary"
                onClick={() => {
                  setDifficultyFilter('all')
                  setSearchQuery('')
                }}
              >
                Show all scenarios
              </button>
            </div>
          ) : (
            <div className="dash-grid">
              {filteredScenarios.map((scenario) => {
                const cue = getScenarioUiCue(scenario)
                const isPracticed = completedScenarioIds.has(scenario.id)

                return (
                  <article key={scenario.id} className="dash-card">
                    <div className="dash-card-header">
                      <h3 className="dash-card-title">{scenario.title}</h3>
                      <span className={BADGE_CLASS[scenario.difficulty]}>
                        {scenario.difficulty}
                      </span>
                    </div>

                    <p className="dash-card-setting">{cue.locationCue}</p>
                    <p className="dash-card-desc">{scenario.description}</p>

                    <div className="dash-card-meta-row">
                      <span className="dash-register-chip">Register: {cue.registerLabel}</span>
                      {isPracticed && (
                        <span className="dash-practiced-chip">
                          <CheckCircle2 className="size-3.5" />
                          Practiced
                        </span>
                      )}
                    </div>

                    <div className="dash-card-footer">
                      <Link
                        to={`/scenarios/${scenario.id}`}
                        className="dash-btn dash-btn-sm"
                      >
                        {isPracticed ? 'Practice again' : 'Start scenario'}
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
        </details>
      </div>
    </div>
  )
}
