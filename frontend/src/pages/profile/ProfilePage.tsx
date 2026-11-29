import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_CONVERSATIONS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import type { Session } from '@/types'
import './ProfilePage.css'


/**
 * Loads account sessions and renders practice preferences and session summary.
 *
 * @remarks Accepts no props; reads the current user and profile from the auth store.
 * @returns The profile screen, or nothing while the profile is unavailable.
 */
export function ProfilePage() {
  const { user, profile, setProfile } = useAuthStore()
  const [sessions, setSessions] = useState<Session[]>([])
  const [cefrLevel, setCefrLevel] = useState(profile?.cefr_level ?? 'A1')
  const [coachingMode, setCoachingMode] = useState(profile?.coaching_mode ?? 'balanced')
  const [savingPreferences, setSavingPreferences] = useState(false)

  useEffect(() => {
    if (!profile) return
    setCefrLevel(profile.cefr_level)
    setCoachingMode(profile.coaching_mode)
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
   * Persists CEFR and coaching preferences, updating the local auth profile on success.
   *
   * @returns A promise that resolves after persistence and user feedback.
   */
  async function savePreferences() {
    setSavingPreferences(true)
    try {
      if (!MOCK_MODE) {
        const { error } = await supabase
          .from('profiles')
          .update({ cefr_level: cefrLevel, coaching_mode: coachingMode })
          .eq('id', currentProfile.id)
        if (error) throw error
      }

      setProfile({ ...currentProfile, cefr_level: cefrLevel, coaching_mode: coachingMode })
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
      <div className="prof-wrap">
        <div className="prof-orb1" />
        <div className="prof-orb2" />

        <div className="prof-content">
          <h1 className="prof-page-title">Profile</h1>

          <div className="prof-card">
            <div className="prof-card-header">
              <h2 className="prof-card-title">Practice preferences</h2>
            </div>
            <div className="prof-card-body">
              <div className="prof-preference-form">
                <label className="prof-preference-field">
                  <span className="prof-preference-label">CEFR level</span>
                  <select
                    className="prof-preference-select"
                    value={cefrLevel}
                    onChange={(event) => setCefrLevel(event.target.value as typeof cefrLevel)}
                  >
                    {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((level) => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </label>
                <div className="prof-preference-field">
                  <span className="prof-preference-label">Dialect</span>
                  <div className="prof-preference-static">
                    {profile.dialect_preference ?? 'General Spanish · no regional preference'}
                  </div>
                  <p className="prof-preference-help">
                    Regional dialect choices are not available yet.
                  </p>
                </div>
                <label className="prof-preference-field">
                  <span className="prof-preference-label">Coaching style</span>
                  <select
                    className="prof-preference-select"
                    value={coachingMode}
                    onChange={(event) => setCoachingMode(event.target.value as typeof coachingMode)}
                  >
                    <option value="balanced">Balanced</option>
                    <option value="gentle">Gentle</option>
                    <option value="correction-focused">Correction-focused</option>
                  </select>
                </label>
                <div className="prof-preference-actions">
                  <button
                    type="button"
                    className="prof-btn-primary"
                    disabled={savingPreferences}
                    onClick={savePreferences}
                  >
                    {savingPreferences ? 'Saving…' : 'Save preferences'}
                  </button>
                  {MOCK_MODE && (
                    <span className="prof-preference-status">Changes are local to this demo.</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Practice summary */}
          <div className="prof-card">
            <div className="prof-card-header">
              <h2 className="prof-card-title">Practice summary</h2>
            </div>
            <div className="prof-card-body">
              <div className="prof-stats-row">
                <div className="prof-stat">
                  <div className="prof-stat-num">{profile.conversations_used}</div>
                  <div className="prof-stat-label">Conversations</div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent sessions */}
          <div className="prof-card">
            <div className="prof-card-header">
              <h2 className="prof-card-title">Recent sessions</h2>
            </div>
            <div className="prof-card-body">
              {sessions.length === 0 ? (
                <p className="prof-sessions-empty">No sessions yet.</p>
              ) : (
                <ul className="prof-session-list">
                  {sessions.map((session) => (
                    <li key={session.id} className="prof-session-item">
                      <span className="prof-session-date">
                        {new Date(session.started_at).toLocaleDateString()}
                      </span>
                      <span className="prof-session-duration">
                        {session.duration_seconds !== null
                          ? `${Math.round(session.duration_seconds / 60)}m`
                          : '—'}
                      </span>
                      <span className="prof-session-date">{session.status}</span>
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
