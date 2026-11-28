import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import type { Scenario } from '@/types'
import { FREE_TRIAL_LIMIT, XP_PER_LEVEL } from '@/types'

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .dash-wrap {
    position: relative;
    overflow: hidden;
    padding: 8px 0 40px;
    font-family: 'DM Sans', sans-serif;
  }

  /* Background orbs */
  .dash-orb1 {
    position: absolute;
    width: 600px;
    height: 600px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.13) 0%, rgba(90,24,154,.06) 50%, transparent 70%);
    top: -160px;
    right: -180px;
    pointer-events: none;
    animation: dashOrbPulse 6s ease-in-out infinite;
  }
  .dash-orb2 {
    position: absolute;
    width: 380px;
    height: 380px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.1) 0%, transparent 70%);
    bottom: 60px;
    left: -120px;
    pointer-events: none;
    animation: dashOrbPulse 8s ease-in-out infinite reverse;
  }
  .dash-orb3 {
    position: absolute;
    width: 220px;
    height: 220px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(123,44,191,.09) 0%, transparent 70%);
    top: 40%;
    left: 38%;
    pointer-events: none;
    animation: dashOrbPulse 5s ease-in-out infinite 2s;
  }

  @keyframes dashOrbPulse {
    0%, 100% { opacity: 1;   transform: scale(1);    }
    50%       { opacity: .65; transform: scale(1.07); }
  }

  .dash-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 28px;
    animation: dashFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes dashFadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0);    }
  }

  /* ── Stats bar ─────────────────────────────────── */
  .dash-stats {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 24px;
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
    padding: 22px 28px;
  }

  .dash-xp-block {
    flex: 1;
    min-width: 180px;
  }
  .dash-xp-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }
  .dash-level-label {
    font-size: 13px;
    font-weight: 700;
    color: #3c096c;
    letter-spacing: .2px;
  }
  .dash-xp-fraction {
    font-size: 12px;
    color: rgba(58,15,100,.45);
  }
  .dash-progress-track {
    height: 7px;
    background: rgba(157,78,221,.12);
    border-radius: 99px;
    overflow: hidden;
  }
  .dash-progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #7b2cbf, #9d4edd);
    border-radius: 99px;
    transition: width .6s cubic-bezier(.16,1,.3,1);
  }

  .dash-stat {
    text-align: center;
  }
  .dash-stat-num {
    font-size: 26px;
    font-weight: 700;
    background: linear-gradient(135deg, #5a189a 0%, #7b2cbf 45%, #9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1.1;
  }
  .dash-stat-label {
    font-size: 11px;
    color: rgba(58,15,100,.45);
    margin-top: 2px;
    font-weight: 500;
    letter-spacing: .3px;
    text-transform: uppercase;
  }

  .dash-trial-info {
    margin-left: auto;
    text-align: right;
  }
  .dash-trial-count {
    font-size: 13px;
    font-weight: 600;
    color: #3c096c;
  }
  .dash-trial-link {
    font-size: 12px;
    color: rgba(58,15,100,.45);
    text-decoration: underline;
    text-underline-offset: 3px;
    font-family: 'DM Sans', sans-serif;
    transition: color .15s;
  }
  .dash-trial-link:hover { color: #7b2cbf; }

  /* ── Warning banner ────────────────────────────── */
  .dash-banner-warn {
    background: rgba(255,248,220,0.85);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(234,179,8,.28);
    border-radius: 16px;
    padding: 16px 22px;
    font-size: 13.5px;
    color: #713f12;
    font-family: 'DM Sans', sans-serif;
  }
  .dash-banner-warn a {
    color: #92400e;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  /* ── Locked-out card ───────────────────────────── */
  .dash-locked {
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
    padding: 40px 28px;
    text-align: center;
  }
  .dash-locked h3 {
    font-size: 18px;
    font-weight: 700;
    color: #240046;
    margin: 0 0 8px;
    letter-spacing: -.3px;
  }
  .dash-locked p {
    font-size: 14px;
    color: rgba(58,15,100,.5);
    margin: 0 0 24px;
    font-family: 'DM Sans', sans-serif;
  }

  /* ── Scenarios section ─────────────────────────── */
  .dash-section-title {
    font-size: 17px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.3px;
    margin: 0 0 18px;
    font-family: 'DM Sans', sans-serif;
  }

  .dash-grid {
    display: grid;
    gap: 18px;
    grid-template-columns: 1fr;
  }
  @media (min-width: 560px) {
    .dash-grid { grid-template-columns: repeat(2, 1fr); }
  }
  @media (min-width: 900px) {
    .dash-grid { grid-template-columns: repeat(3, 1fr); }
  }

  .dash-card {
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
    padding: 22px 22px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    transition: transform .2s, box-shadow .2s, border-color .2s;
  }
  .dash-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 40px rgba(90,24,154,.12);
    border-color: rgba(157,78,221,.22);
  }
  .dash-card-locked {
    opacity: .45;
    pointer-events: none;
  }

  .dash-card-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }
  .dash-card-title {
    font-size: 15px;
    font-weight: 700;
    color: #240046;
    line-height: 1.35;
    letter-spacing: -.2px;
    font-family: 'DM Sans', sans-serif;
  }
  .dash-card-desc {
    font-size: 12.5px;
    color: rgba(58,15,100,.5);
    line-height: 1.5;
    font-family: 'DM Sans', sans-serif;
    margin: 0;
  }
  .dash-card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
  }
  .dash-xp-reward {
    font-size: 12px;
    font-weight: 600;
    color: rgba(58,15,100,.4);
    letter-spacing: .3px;
  }

  /* Difficulty badges */
  .dash-badge {
    display: inline-block;
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 99px;
    letter-spacing: .3px;
    text-transform: capitalize;
    font-family: 'DM Sans', sans-serif;
  }
  .dash-badge-beginner {
    background: rgba(134,239,172,.3);
    color: #14532d;
    border: 1px solid rgba(134,239,172,.5);
  }
  .dash-badge-intermediate {
    background: rgba(253,224,71,.28);
    color: #713f12;
    border: 1px solid rgba(253,224,71,.5);
  }
  .dash-badge-advanced {
    background: rgba(252,165,165,.28);
    color: #7f1d1d;
    border: 1px solid rgba(252,165,165,.5);
  }

  /* Primary CTA button */
  .dash-btn {
    display: inline-block;
    padding: 9px 22px;
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff;
    border: none;
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 13.5px;
    cursor: pointer;
    text-decoration: none;
    line-height: 1;
    transition: transform .18s, box-shadow .18s;
    box-shadow: 0 4px 20px rgba(157,78,221,.28);
  }
  .dash-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 32px rgba(157,78,221,.44);
  }
  .dash-btn-lg {
    padding: 13px 32px;
    font-size: 15px;
  }

  .dash-loading {
    font-size: 14px;
    color: rgba(58,15,100,.45);
    font-family: 'DM Sans', sans-serif;
    padding: 12px 0;
  }
`

const BADGE_CLASS: Record<string, string> = {
  beginner:     'dash-badge dash-badge-beginner',
  intermediate: 'dash-badge dash-badge-intermediate',
  advanced:     'dash-badge dash-badge-advanced',
}

/**
 * Loads active scenarios and renders learner progress and scenario choices.
 *
 * @remarks Accepts no props; reads the learner profile from the auth store.
 * @returns The dashboard with loading, profile, trial, and scenario content.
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

  const xpInCurrentLevel = profile.total_xp % XP_PER_LEVEL
  const xpProgress = (xpInCurrentLevel / XP_PER_LEVEL) * 100
  const conversationsLeft = Math.max(0, FREE_TRIAL_LIMIT - profile.conversations_used)
  const isOnFreeTrial = conversationsLeft > 0

  return (
    <>
      <style>{STYLES}</style>
      <div className="dash-wrap">
        <div className="dash-orb1" />
        <div className="dash-orb2" />
        <div className="dash-orb3" />

        <div className="dash-content">
          {/* Stats bar */}
          <div className="dash-stats">
            <div className="dash-xp-block">
              <div className="dash-xp-label-row">
                <span className="dash-level-label">Level {profile.level}</span>
                <span className="dash-xp-fraction">{xpInCurrentLevel} / {XP_PER_LEVEL} XP</span>
              </div>
              <div className="dash-progress-track">
                <div className="dash-progress-fill" style={{ width: `${xpProgress}%` }} />
              </div>
            </div>

            <div className="dash-stat">
              <div className="dash-stat-num">{profile.total_xp}</div>
              <div className="dash-stat-label">Total XP</div>
            </div>

            <div className="dash-stat">
              <div className="dash-stat-num">{profile.conversations_used}</div>
              <div className="dash-stat-label">Sessions</div>
            </div>

            {isOnFreeTrial && (
              <div className="dash-trial-info">
                <div className="dash-trial-count">{conversationsLeft} free left</div>
                <Link to="/subscribe" className="dash-trial-link">Upgrade for unlimited</Link>
              </div>
            )}
          </div>

          {/* Upsell when near limit */}
          {profile.conversations_used >= FREE_TRIAL_LIMIT - 3 && isOnFreeTrial && (
            <div className="dash-banner-warn">
              <strong>You're almost out of free conversations.</strong>{' '}
              <Link to="/subscribe">Subscribe for $15/month</Link>{' '}
              to keep practicing without limits.
            </div>
          )}

          {/* Locked out */}
          {!isOnFreeTrial && (
            <div className="dash-locked">
              <h3>Free trial complete</h3>
              <p>You've used all 10 free conversations. Subscribe to keep practicing.</p>
              <Link to="/subscribe" className="dash-btn dash-btn-lg">Subscribe — $15/month</Link>
            </div>
          )}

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
                    className={`dash-card${!isOnFreeTrial ? ' dash-card-locked' : ''}`}
                  >
                    <div className="dash-card-header">
                      <span className="dash-card-title">{scenario.title}</span>
                      <span className={BADGE_CLASS[scenario.difficulty] ?? 'dash-badge'}>
                        {scenario.difficulty}
                      </span>
                    </div>
                    <p className="dash-card-desc">{scenario.description}</p>
                    <div className="dash-card-footer">
                      <span className="dash-xp-reward">+{scenario.xp_reward} XP</span>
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
