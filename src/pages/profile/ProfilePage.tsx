import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_CONVERSATIONS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import type { Session } from '@/types'
import { XP_PER_LEVEL } from '@/types'

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .prof-wrap {
    position: relative;
    overflow: hidden;
    padding: 8px 0 48px;
    font-family: 'DM Sans', sans-serif;
  }

  .prof-orb1 {
    position: absolute;
    width: 540px; height: 540px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.12) 0%, rgba(90,24,154,.05) 50%, transparent 70%);
    top: -160px; right: -180px;
    pointer-events: none;
    animation: profOrbPulse 6s ease-in-out infinite;
  }
  .prof-orb2 {
    position: absolute;
    width: 300px; height: 300px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.09) 0%, transparent 70%);
    bottom: 60px; left: -80px;
    pointer-events: none;
    animation: profOrbPulse 9s ease-in-out infinite reverse;
  }

  @keyframes profOrbPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: .6; transform: scale(1.07); }
  }

  .prof-content {
    position: relative;
    z-index: 1;
    max-width: 640px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
    animation: profFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes profFadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .prof-page-title {
    font-size: 22px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.4px;
    margin: 0;
    font-family: 'DM Sans', sans-serif;
  }

  /* Glass card */
  .prof-card {
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
    overflow: hidden;
  }
  .prof-card-header {
    padding: 20px 24px 16px;
    border-bottom: 1px solid rgba(123,44,191,.07);
  }
  .prof-card-title {
    font-size: 15px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.2px;
    margin: 0;
  }
  .prof-card-body {
    padding: 20px 24px;
  }

  /* XP progress */
  .prof-xp-label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  .prof-level-label {
    font-size: 13px;
    font-weight: 600;
    color: #3c096c;
  }
  .prof-xp-fraction {
    font-size: 12px;
    color: rgba(58,15,100,.45);
  }
  .prof-progress-track {
    height: 7px;
    background: rgba(157,78,221,.1);
    border-radius: 99px;
    overflow: hidden;
    margin-bottom: 20px;
  }
  .prof-progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #7b2cbf, #9d4edd);
    border-radius: 99px;
    transition: width .8s cubic-bezier(.16,1,.3,1);
  }

  .prof-stats-row {
    display: flex;
    gap: 24px;
  }
  .prof-stat {
    text-align: center;
  }
  .prof-stat-num {
    font-size: 26px;
    font-weight: 700;
    background: linear-gradient(135deg, #5a189a 0%, #7b2cbf 45%, #9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1.1;
  }
  .prof-stat-label {
    font-size: 11px;
    color: rgba(58,15,100,.45);
    margin-top: 2px;
    font-weight: 500;
    letter-spacing: .3px;
    text-transform: uppercase;
  }

  /* Subscription */
  .prof-btn-primary {
    display: inline-block;
    padding: 8px 20px;
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff;
    border: none;
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
    text-decoration: none;
    transition: transform .18s, box-shadow .18s;
    box-shadow: 0 4px 20px rgba(157,78,221,.28);
    white-space: nowrap;
  }
  .prof-btn-primary:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 28px rgba(157,78,221,.4);
  }

  /* Sessions list */
  .prof-sessions-empty {
    font-size: 13.5px;
    color: rgba(58,15,100,.4);
    margin: 0;
    font-family: 'DM Sans', sans-serif;
  }
  .prof-session-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }
  .prof-session-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 1px solid rgba(123,44,191,.07);
    gap: 12px;
  }
  .prof-session-item:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .prof-session-item:first-child {
    padding-top: 0;
  }
  .prof-session-date {
    font-size: 13px;
    color: rgba(58,15,100,.5);
    font-family: 'DM Sans', sans-serif;
  }
  .prof-session-duration {
    font-size: 13px;
    font-weight: 600;
    color: #3c096c;
    font-family: 'DM Sans', sans-serif;
  }
  .prof-preference-form {
    display: grid;
    gap: 18px;
  }
  .prof-preference-field {
    display: grid;
    gap: 7px;
  }
  .prof-preference-label {
    font-size: 13px;
    font-weight: 600;
    color: #3c096c;
  }
  .prof-preference-select,
  .prof-preference-static {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid rgba(123,44,191,.2);
    border-radius: 10px;
    background: rgba(255,255,255,.9);
    color: #240046;
    font: inherit;
  }
  .prof-preference-help {
    margin: 0;
    font-size: 12px;
    color: rgba(58,15,100,.55);
  }
  .prof-preference-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .prof-preference-status {
    font-size: 12px;
    color: rgba(58,15,100,.5);
  }
`

/**
 * Loads account sessions and renders profile progress and practice preferences.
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

  const xpInCurrentLevel = profile.total_xp % XP_PER_LEVEL
  const xpProgress = (xpInCurrentLevel / XP_PER_LEVEL) * 100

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
      <style>{STYLES}</style>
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

          {/* Progress */}
          <div className="prof-card">
            <div className="prof-card-header">
              <h2 className="prof-card-title">Progress</h2>
            </div>
            <div className="prof-card-body">
              <div className="prof-xp-label-row">
                <span className="prof-level-label">Level {profile.level}</span>
                <span className="prof-xp-fraction">{xpInCurrentLevel} / {XP_PER_LEVEL} XP</span>
              </div>
              <div className="prof-progress-track">
                <div className="prof-progress-fill" style={{ width: `${xpProgress}%` }} />
              </div>
              <div className="prof-stats-row">
                <div className="prof-stat">
                  <div className="prof-stat-num">{profile.total_xp}</div>
                  <div className="prof-stat-label">Total XP</div>
                </div>
                <div className="prof-stat">
                  <div className="prof-stat-num">{profile.conversations_used}</div>
                  <div className="prof-stat-label">Conversations</div>
                </div>
                <div className="prof-stat">
                  <div className="prof-stat-num">{profile.level}</div>
                  <div className="prof-stat-label">Level</div>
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
