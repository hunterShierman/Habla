import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_CONVERSATIONS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import { ButtonLink } from '@/components/ui/button-link'
import type { Conversation, Subscription } from '@/types'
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
  .prof-sub-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .prof-sub-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 99px;
    font-size: 11px;
    font-weight: 600;
    background: rgba(134,239,172,.28);
    color: #14532d;
    border: 1px solid rgba(134,239,172,.5);
    margin-bottom: 4px;
    font-family: 'DM Sans', sans-serif;
  }
  .prof-sub-renew {
    font-size: 12.5px;
    color: rgba(58,15,100,.45);
    margin: 0;
  }
  .prof-sub-free {
    font-size: 13px;
    color: rgba(58,15,100,.5);
    margin: 0;
  }

  .prof-btn-outline {
    display: inline-block;
    padding: 8px 20px;
    background: rgba(255,255,255,0.82);
    backdrop-filter: blur(12px);
    color: #7b2cbf;
    border: 1.5px solid rgba(123,44,191,.22);
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
    text-decoration: none;
    transition: transform .18s, box-shadow .18s;
    box-shadow: 0 2px 12px rgba(90,24,154,.08);
    white-space: nowrap;
  }
  .prof-btn-outline:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(90,24,154,.14);
  }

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
  .prof-session-link {
    font-size: 12px;
    color: #7b2cbf;
    text-decoration: underline;
    text-underline-offset: 3px;
    font-weight: 500;
    font-family: 'DM Sans', sans-serif;
    transition: color .15s;
  }
  .prof-session-link:hover { color: #5a189a; }
`

export function ProfilePage() {
  const { user, profile } = useAuthStore()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)

  useEffect(() => {
    if (!user) return

    if (MOCK_MODE) {
      setConversations(MOCK_CONVERSATIONS)
      setSubscription(null)
      return
    }

    supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setConversations((data as Conversation[]) ?? []))

    supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()
      .then(({ data }) => setSubscription(data as Subscription | null))
  }, [user])

  if (!profile) return null

  const xpInCurrentLevel = profile.total_xp % XP_PER_LEVEL
  const xpProgress = (xpInCurrentLevel / XP_PER_LEVEL) * 100

  return (
    <>
      <style>{STYLES}</style>
      <div className="prof-wrap">
        <div className="prof-orb1" />
        <div className="prof-orb2" />

        <div className="prof-content">
          <h1 className="prof-page-title">Profile</h1>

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

          {/* Subscription */}
          <div className="prof-card">
            <div className="prof-card-header">
              <h2 className="prof-card-title">Subscription</h2>
            </div>
            <div className="prof-card-body">
              {subscription ? (
                <div className="prof-sub-row">
                  <div>
                    <span className="prof-sub-badge">Active</span>
                    <p className="prof-sub-renew">
                      Renews {new Date(subscription.current_period_end).toLocaleDateString()}
                    </p>
                  </div>
                  <button className="prof-btn-outline">Manage</button>
                </div>
              ) : (
                <div className="prof-sub-row">
                  <p className="prof-sub-free">
                    Free trial · {Math.max(0, 10 - profile.conversations_used)} conversations remaining
                  </p>
                  <ButtonLink size="sm" to="/subscribe" className="prof-btn-primary">Upgrade</ButtonLink>
                </div>
              )}
            </div>
          </div>

          {/* Recent sessions */}
          <div className="prof-card">
            <div className="prof-card-header">
              <h2 className="prof-card-title">Recent sessions</h2>
            </div>
            <div className="prof-card-body">
              {conversations.length === 0 ? (
                <p className="prof-sessions-empty">No conversations yet.</p>
              ) : (
                <ul className="prof-session-list">
                  {conversations.map((c) => (
                    <li key={c.id} className="prof-session-item">
                      <span className="prof-session-date">
                        {new Date(c.started_at).toLocaleDateString()}
                      </span>
                      <span className="prof-session-duration">
                        {c.duration_seconds ? `${Math.round(c.duration_seconds / 60)}m` : '—'}
                      </span>
                      <Link to={`/feedback/${c.id}`} className="prof-session-link">
                        View feedback
                      </Link>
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
