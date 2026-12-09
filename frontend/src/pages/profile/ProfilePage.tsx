import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_CONVERSATIONS, MOCK_FEEDBACK, MOCK_SCENARIOS } from '@/lib/mockData'
import { savePracticePreferences } from '@/lib/profilePreferences'
import { scenarioTitle } from '@/lib/scenarioTitle'
import { useAuthStore } from '@/store/authStore'
import { GUEST_MODE, guestHistory, saveGuestProfile } from '@/lib/guest'
import type { Profile, Session } from '@/types'
import './ProfilePage.css'

const presetGoals = [15, 30, 60, 90]
const sessionDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const minuteCount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
const statusLabels = { active: 'In progress', completed: 'Completed', abandoned: 'Abandoned' }
type RecentSession = Session & { scenarios: { title: string } | null }

const demoSessions: RecentSession[] = MOCK_CONVERSATIONS.map(conversation => ({
  ...conversation,
  status: conversation.ended_at ? 'completed' : 'active',
  scenarios: MOCK_SCENARIOS.find(scenario => scenario.id === conversation.scenario_id) ?? null,
}))

export function ProfilePage() {
  const profile = useAuthStore(state => state.profile)
  return profile ? <PracticeProfile key={profile.id} profile={profile} /> : null
}

function PracticeProfile({ profile }: { profile: Profile }) {
  const [sessions, setSessions] = useState<RecentSession[] | null>(() => GUEST_MODE
    ? guestHistory().map(session => ({ ...session, scenarios: { title: session.scenario_title } }))
    : MOCK_MODE ? demoSessions : null)
  const [sessionsFailed, setSessionsFailed] = useState(false)
  const [draft, setDraft] = useState<string>()
  const [saving, setSaving] = useState(false)
  const savedGoal = profile.weekly_goal_minutes ?? 30
  const weeklyGoal = draft ?? String(savedGoal)

  useEffect(() => {
    if (MOCK_MODE) return
    const controller = new AbortController()
    supabase
      .from('sessions')
      .select('id, user_id, scenario_id, status, started_at, ended_at, duration_seconds, scenarios(title)')
      .eq('user_id', profile.id)
      .order('started_at', { ascending: false })
      .limit(10)
      .abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (controller.signal.aborted) return
        if (error) {
          setSessionsFailed(true)
          return
        }
        setSessions((data as unknown as RecentSession[]) ?? [])
      })
    return () => controller.abort()
  }, [profile.id])

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await savePracticePreferences(profile, { weekly_goal_minutes: Number(weeklyGoal) })
      setDraft(undefined)
      toast.success('Preferences saved.')
    } catch {
      toast.error('Could not save your weekly goal. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="practice-profile">
      <header className="profile-heading">
        <div>
          <h1>Your Profile</h1>
          <p>Keep a steady rhythm. Short, regular conversations add up.</p>
        </div>
      </header>

      <AccountSettings profile={profile} />

      <section className="profile-panel profile-goals" aria-labelledby="profile-goal-heading">
        <div>
          <h2 id="profile-goal-heading">Weekly Goal</h2>
          <p>Pick a target that feels easy to keep.</p>
        </div>
        <form className="profile-goal-form" onSubmit={savePreferences}>
          <div className="profile-presets" role="group" aria-label="Weekly goal presets">
            {presetGoals.map(goal => (
              <Button
                key={goal}
                type="button"
                variant="outline"
                className="profile-preset"
                aria-pressed={Number(weeklyGoal) === goal}
                disabled={saving}
                onClick={() => setDraft(String(goal))}
              >
                {goal} min
              </Button>
            ))}
          </div>
          <div className="profile-goal-controls">
            <label className="profile-goal-label">
              Custom goal (minutes)
              <Input
                className="profile-goal-input"
                type="number"
                min={1}
                max={1440}
                step={1}
                required
                disabled={saving}
                value={weeklyGoal}
                onChange={event => setDraft(event.target.value)}
              />
            </label>
            <Button className="profile-action" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save preferences'}
            </Button>
          </div>
          {MOCK_MODE && <p className="profile-demo-note">Changes are local to this demo.</p>}
        </form>
      </section>

      <section className="profile-panel profile-history" aria-labelledby="profile-history-heading">
        <h2 id="profile-history-heading">Recent Sessions</h2>
        {sessionsFailed ? <p role="alert">Could not load recent sessions.</p>
          : !sessions ? <Skeleton className="mt-3 h-16 w-full" role="status" aria-label="Loading recent sessions" />
          : sessions.length === 0 ? <p>No sessions yet.</p>
          : (
            <div className="profile-history-scroll" role="region" aria-labelledby="profile-history-heading" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Scenario</th>
                    <th scope="col">Length</th>
                    <th scope="col">Status</th>
                    <th scope="col">Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map(session => {
                    const title = session.scenarios ? scenarioTitle(session.scenarios.title) : null
                    const date = sessionDate.format(new Date(session.started_at))
                    const feedbackUrl = session.status !== 'completed' ? null
                      : GUEST_MODE || !MOCK_MODE ? '/sessions/' + session.id
                      : session.id === MOCK_FEEDBACK.conversation_id ? '/feedback/' + session.id : null

                    return <tr key={session.id}>
                      <td><time dateTime={session.started_at}>{date}</time></td>
                      <td>{title ?? 'Scenario unavailable'}</td>
                      <td>{session.duration_seconds === null ? '—' : minuteCount.format(session.duration_seconds / 60) + ' min'}</td>
                      <td><span className="profile-status" data-status={session.status}>{statusLabels[session.status]}</span></td>
                      <td>{feedbackUrl
                        ? <Link className="profile-feedback-link" to={feedbackUrl} aria-label={`View feedback for ${title ?? 'session'} on ${date}`}>View feedback</Link>
                        : '—'}</td>
                    </tr>
                  })}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  )
}

function AccountSettings({ profile }: { profile: Profile }) {
  const email = useAuthStore(state => state.user?.email)
  const signOut = useOutletContext<() => Promise<void>>()
  const [draft, setDraft] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const displayName = draft ?? profile.username ?? ''
  const username = displayName.trim() || null

  async function saveDisplayName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || signingOut || username === profile.username) return
    setSaving(true)
    try {
      if (!MOCK_MODE) {
        const { error } = await supabase.from('profiles')
          .update({ username }).eq('id', profile.id).select('id').single()
        if (error) throw error
      }
      const { profile: current, setProfile } = useAuthStore.getState()
      if (current?.id === profile.id) {
        const updated = { ...current, username }
        if (GUEST_MODE) saveGuestProfile(updated)
        setProfile(updated)
        setDraft(undefined)
        toast.success(username ? 'Display name saved.' : 'Display name cleared.')
      }
    } catch {
      toast.error('Could not save your display name. Try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <section className="profile-panel profile-account" aria-labelledby="profile-account-heading">
      <h2 id="profile-account-heading">Account Settings</h2>
      <form className="profile-goal-controls" onSubmit={saveDisplayName}>
        <label className="profile-goal-label profile-name-label">
          Display name
          <Input
            className="profile-goal-input"
            autoComplete="nickname"
            value={displayName}
            onChange={event => setDraft(event.target.value)}
            disabled={saving || signingOut}
          />
        </label>
        <Button
          className="profile-action"
          type="submit"
          disabled={saving || signingOut || username === profile.username}
        >
          {saving ? 'Saving…' : 'Save display name'}
        </Button>
      </form>
      <dl className="profile-account-email">
        <dt>Email</dt>
        <dd>{email ?? 'No email on this account'}</dd>
      </dl>
      <div className="profile-presets">
        {!MOCK_MODE && email && (
          <ButtonLink variant="outline" className="profile-preset" to="/forgot-password">
            Reset password
          </ButtonLink>
        )}
        <Button
          variant="outline"
          className="profile-preset"
          onClick={handleSignOut}
          disabled={saving || signingOut}
        >
          {GUEST_MODE ? 'Back to home' : signingOut ? 'Signing out…' : 'Sign out'}
        </Button>
      </div>
    </section>
  )
}
