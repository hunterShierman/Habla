import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_CONVERSATIONS } from '@/lib/mockData'
import { savePracticePreferences } from '@/lib/profilePreferences'
import { useAuthStore } from '@/store/authStore'
import type { Session } from '@/types'
import './ProfilePage.css'

const profileCard = 'prof-card overflow-hidden rounded-[20px] border border-primary/10 bg-white/72 backdrop-blur-[22px]'
const profileHeader = 'border-b border-primary/7 px-6 pt-5 pb-4'
const profileTitle = 'text-[15px] font-bold tracking-[-.2px] text-(--atlas-ink-soft)'
const profileBody = 'px-6 py-5'
const preferenceControl = 'w-full rounded-[10px] border border-primary/20 bg-white/90 px-3 py-2.5 text-(--atlas-ink-soft)'


/**
 * Loads account sessions and renders practice preferences and session summary.
 *
 * @remarks Accepts no props; reads the current user and profile from the auth store.
 * @returns The profile screen, or nothing while the profile is unavailable.
 */
export function ProfilePage() {
  const { user, profile } = useAuthStore()
  const [sessions, setSessions] = useState<Session[]>([])
  const [cefrLevel, setCefrLevel] = useState(profile?.cefr_level ?? 'A1')
  const [coachingMode, setCoachingMode] = useState(profile?.coaching_mode ?? 'balanced')
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile?.weekly_goal_minutes ?? 30))
  const [savingPreferences, setSavingPreferences] = useState(false)

  useEffect(() => {
    if (!profile) return
    setCefrLevel(profile.cefr_level)
    setCoachingMode(profile.coaching_mode)
    setWeeklyGoal(String(profile.weekly_goal_minutes ?? 30))
  }, [profile])

  useEffect(() => {
    if (!user) return

    if (MOCK_MODE) {
      setSessions(MOCK_CONVERSATIONS.map((conversation) => ({
        id: conversation.id,
        user_id: conversation.user_id,
        scenario_id: conversation.scenario_id,
        status: conversation.ended_at ? 'completed' : 'active',
        started_at: conversation.started_at,
        ended_at: conversation.ended_at,
        duration_seconds: conversation.duration_seconds,
      })))
      return
    }

    supabase
      .from('sessions')
      .select('id, user_id, scenario_id, status, started_at, ended_at, duration_seconds')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(10)
      .then(({ data, error }) => {
        if (error) {
          toast.error(`Could not load sessions: ${error.message}`)
          return
        }
        setSessions((data as Session[]) ?? [])
      })
  }, [user])

  if (!profile) return null
  const currentProfile = profile

  /**
   * Persists practice preferences, updating the local auth profile on success.
   *
   * @returns A promise that resolves after persistence and user feedback.
   */
  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingPreferences) return
    setSavingPreferences(true)
    try {
      await savePracticePreferences(currentProfile, {
        cefr_level: cefrLevel,
        coaching_mode: coachingMode,
        weekly_goal_minutes: Number(weeklyGoal),
      })
      toast.success('Preferences saved.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error.'
      toast.error(`Could not save preferences: ${message}`)
    } finally {
      setSavingPreferences(false)
    }
  }

  return (
    <>
      <div className="relative overflow-hidden pt-2 pb-12">
        <div className="prof-orb1" />
        <div className="prof-orb2" />

        <div className="prof-content relative z-1 mx-auto flex max-w-[640px] flex-col gap-5">
          <h1 className="font-sans text-[22px] font-bold tracking-[-.4px] text-(--atlas-ink-soft)">Profile</h1>

          <div className={profileCard}>
            <div className={profileHeader}>
              <h2 className={profileTitle}>Practice preferences</h2>
            </div>
            <div className={profileBody}>
              <form className="grid gap-[18px]" onSubmit={savePreferences}>
                <label className="grid gap-[7px]">
                  <span className="text-[13px] font-semibold text-(--atlas-petrol-dark)">CEFR level</span>
                  <select
                    className={preferenceControl}
                    value={cefrLevel}
                    onChange={(event) => setCefrLevel(event.target.value as typeof cefrLevel)}
                  >
                    {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((level) => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-[7px]">
                  <span className="text-[13px] font-semibold text-(--atlas-petrol-dark)">Dialect</span>
                  <div className={preferenceControl}>
                    {profile.dialect_preference ?? 'General Spanish · no regional preference'}
                  </div>
                  <p className="text-[12px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_55%,transparent)]">
                    Regional dialect choices are not available yet.
                  </p>
                </div>
                <label className="grid gap-[7px]">
                  <span className="text-[13px] font-semibold text-(--atlas-petrol-dark)">Coaching style</span>
                  <select
                    className={preferenceControl}
                    value={coachingMode}
                    onChange={(event) => setCoachingMode(event.target.value as typeof coachingMode)}
                  >
                    <option value="balanced">Balanced</option>
                    <option value="gentle">Gentle</option>
                    <option value="correction-focused">Correction-focused</option>
                  </select>
                </label>
                <label className="grid gap-[7px]">
                  <span className="text-[13px] font-semibold text-(--atlas-petrol-dark)">Weekly goal (minutes)</span>
                  <input
                    className={preferenceControl}
                    type="number"
                    min={1}
                    max={1440}
                    step={1}
                    required
                    value={weeklyGoal}
                    onChange={(event) => setWeeklyGoal(event.target.value)}
                    disabled={savingPreferences}
                  />
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="prof-btn-primary inline-block cursor-pointer rounded-full px-5 py-2 text-[13px] font-semibold whitespace-nowrap text-white"
                    disabled={savingPreferences}
                  >
                    {savingPreferences ? 'Saving…' : 'Save preferences'}
                  </button>
                  {MOCK_MODE && (
                    <span className="text-[12px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">Changes are local to this demo.</span>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Practice summary */}
          <div className={profileCard}>
            <div className={profileHeader}>
              <h2 className={profileTitle}>Practice summary</h2>
            </div>
            <div className={profileBody}>
              <div className="flex justify-center gap-6">
                <div className="text-center">
                  <div className="prof-stat-num text-[26px] leading-[1.1] font-bold">{profile.conversations_used}</div>
                  <div className="mt-0.5 text-[11px] font-medium tracking-[.3px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_45%,transparent)] uppercase">Conversations</div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent sessions */}
          <div className={profileCard}>
            <div className={profileHeader}>
              <h2 className={profileTitle}>Recent sessions</h2>
            </div>
            <div className={profileBody}>
              {sessions.length === 0 ? (
                <p className="text-[13.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_40%,transparent)]">No sessions yet.</p>
              ) : (
                <ul className="flex flex-col">
                  {sessions.map((session) => (
                    <li key={session.id} className="flex items-center justify-between gap-3 border-b border-primary/7 py-3 first:pt-0 last:border-b-0 last:pb-0">
                      <span className="text-[13px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">
                        {new Date(session.started_at).toLocaleDateString()}
                      </span>
                      <span className="text-[13px] font-semibold text-(--atlas-petrol-dark)">
                        {session.duration_seconds !== null
                          ? `${Math.round(session.duration_seconds / 60)}m`
                          : '—'}
                      </span>
                      <span className="text-[13px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">{session.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
