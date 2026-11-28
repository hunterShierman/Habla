import { useState } from 'react'
import { supabase, MOCK_MODE } from '@/lib/supabase'

const features = [
  'Unlimited conversations',
  'All scenarios unlocked',
  'Detailed feedback after every session',
  'XP & level tracking',
  'Conversation history',
]

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .sub-wrap {
    position: relative;
    overflow: hidden;
    padding: 40px 0 60px;
    font-family: 'DM Sans', sans-serif;
    display: flex;
    justify-content: center;
  }

  .sub-orb1 {
    position: absolute;
    width: 480px; height: 480px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.14) 0%, rgba(90,24,154,.06) 50%, transparent 70%);
    top: -120px; right: -140px;
    pointer-events: none;
    animation: subOrbPulse 6s ease-in-out infinite;
  }
  .sub-orb2 {
    position: absolute;
    width: 280px; height: 280px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.1) 0%, transparent 70%);
    bottom: 40px; left: -80px;
    pointer-events: none;
    animation: subOrbPulse 8s ease-in-out infinite reverse;
  }
  .sub-orb3 {
    position: absolute;
    width: 200px; height: 200px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(123,44,191,.08) 0%, transparent 70%);
    top: 40%; left: 10%;
    pointer-events: none;
    animation: subOrbPulse 5s ease-in-out infinite 1.5s;
  }

  @keyframes subOrbPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: .6; transform: scale(1.07); }
  }

  .sub-card {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 380px;
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(123,44,191,.12);
    border-radius: 24px;
    box-shadow: 0 4px 40px rgba(90,24,154,.09), 0 1px 0 rgba(255,255,255,.9) inset;
    overflow: hidden;
    animation: subFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes subFadeUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .sub-card-top {
    padding: 36px 32px 28px;
    text-align: center;
    border-bottom: 1px solid rgba(123,44,191,.07);
  }

  .sub-plan-label {
    display: inline-block;
    padding: 4px 14px;
    background: linear-gradient(135deg, rgba(90,24,154,.1), rgba(157,78,221,.08));
    border: 1px solid rgba(157,78,221,.2);
    border-radius: 99px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .8px;
    text-transform: uppercase;
    color: #5a189a;
    margin-bottom: 20px;
  }

  .sub-price-row {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 4px;
    margin-bottom: 6px;
  }
  .sub-price-amount {
    font-size: 52px;
    font-weight: 700;
    letter-spacing: -2.5px;
    line-height: 1;
    background: linear-gradient(135deg, #5a189a 0%, #7b2cbf 45%, #9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .sub-price-period {
    font-size: 15px;
    color: rgba(58,15,100,.4);
    font-weight: 500;
  }

  .sub-card-desc {
    font-size: 13.5px;
    color: rgba(58,15,100,.5);
    margin: 0;
    font-family: 'DM Sans', sans-serif;
  }

  .sub-card-body {
    padding: 24px 32px 28px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  /* Feature list */
  .sub-features {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .sub-feature-item {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13.5px;
    color: #3c096c;
    font-family: 'DM Sans', sans-serif;
  }
  .sub-feature-check {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px; height: 20px;
    border-radius: 50%;
    background: linear-gradient(135deg, rgba(134,239,172,.4), rgba(74,222,128,.3));
    border: 1px solid rgba(134,239,172,.6);
    flex-shrink: 0;
    font-size: 11px;
    color: #15803d;
  }

  /* Error */
  .sub-error {
    font-size: 13px;
    color: #e53e3e;
    background: rgba(229,62,62,.07);
    border: 1px solid rgba(229,62,62,.18);
    border-radius: 10px;
    padding: 10px 14px;
    font-family: 'DM Sans', sans-serif;
  }

  /* CTA */
  .sub-btn {
    width: 100%;
    padding: 14px 28px;
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff;
    border: none;
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 16px;
    cursor: pointer;
    transition: transform .18s, box-shadow .18s, opacity .18s;
    box-shadow: 0 4px 28px rgba(157,78,221,.36);
  }
  .sub-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 40px rgba(157,78,221,.5);
  }
  .sub-btn:active:not(:disabled) {
    transform: translateY(0);
  }
  .sub-btn:disabled {
    opacity: .6;
    cursor: not-allowed;
  }

  .sub-fine-print {
    text-align: center;
    font-size: 12px;
    color: rgba(58,15,100,.38);
    margin: 0;
    font-family: 'DM Sans', sans-serif;
  }
`

/**
 * Renders the subscription offer and checkout status.
 *
 * @remarks Accepts no props.
 * @returns The subscription page with loading and error feedback.
 */
export function SubscribePage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /**
   * Starts checkout through the Supabase function, or reports the mock preview state.
   *
   * @returns A promise that resolves after checkout starts or an error is displayed.
   */
  async function handleSubscribe() {
    setLoading(true)
    setError(null)

    if (MOCK_MODE) {
      setTimeout(() => {
        setError('Stripe is not configured yet — this is a design preview.')
        setLoading(false)
      }, 800)
      return
    }

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: { return_url: window.location.origin + '/dashboard' },
      })
      if (error) throw error
      window.location.href = data.url
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <>
      <style>{STYLES}</style>
      <div className="sub-wrap">
        <div className="sub-orb1" />
        <div className="sub-orb2" />
        <div className="sub-orb3" />

        <div className="sub-card">
          <div className="sub-card-top">
            <div className="sub-plan-label">habla Pro</div>
            <div className="sub-price-row">
              <span className="sub-price-amount">$15</span>
              <span className="sub-price-period">/month</span>
            </div>
            <p className="sub-card-desc">Unlimited Spanish practice with AI</p>
          </div>

          <div className="sub-card-body">
            <ul className="sub-features">
              {features.map((f) => (
                <li key={f} className="sub-feature-item">
                  <span className="sub-feature-check">✓</span>
                  {f}
                </li>
              ))}
            </ul>

            {error && <p className="sub-error">{error}</p>}

            <button className="sub-btn" onClick={handleSubscribe} disabled={loading}>
              {loading ? 'Redirecting…' : 'Subscribe now'}
            </button>

            <p className="sub-fine-print">Cancel anytime. Billed monthly via Stripe.</p>
          </div>
        </div>
      </div>
    </>
  )
}
