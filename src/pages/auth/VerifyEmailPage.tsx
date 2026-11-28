import { useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .verify-page {
    min-height: 100vh;
    background: #faf7ff;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    position: relative;
    overflow: hidden;
    font-family: 'DM Sans', sans-serif;
  }

  .verify-orb {
    position: absolute;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.18) 0%, rgba(90,24,154,.08) 50%, transparent 70%);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
    animation: verifyOrbPulse 5s ease-in-out infinite;
  }

  @keyframes verifyOrbPulse {
    0%, 100% { transform: translate(-50%, -50%) scale(1);    opacity: 1; }
    50%       { transform: translate(-50%, -50%) scale(1.08); opacity: .75; }
  }

  .verify-orb-sm1 {
    position: absolute;
    width: 180px;
    height: 180px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.13) 0%, transparent 70%);
    top: 12%;
    right: 18%;
    pointer-events: none;
    animation: verifyOrbPulse 7s ease-in-out infinite reverse;
  }
  .verify-orb-sm2 {
    position: absolute;
    width: 140px;
    height: 140px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(123,44,191,.1) 0%, transparent 70%);
    bottom: 15%;
    left: 14%;
    pointer-events: none;
    animation: verifyOrbPulse 6s ease-in-out infinite 1.5s;
  }

  .verify-inner {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 420px;
    animation: verifyFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes verifyFadeUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0);    }
  }

  .verify-logo {
    text-align: center;
    margin-bottom: 32px;
  }
  .verify-logo-link {
    font-family: 'DM Sans', sans-serif;
    font-size: 36px;
    font-weight: 700;
    letter-spacing: -1.5px;
    background: linear-gradient(135deg, #5a189a 0%, #7b2cbf 45%, #9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    text-decoration: none;
  }
  .verify-logo-sub {
    margin-top: 6px;
    font-size: 14px;
    color: rgba(58,15,100,.52);
    font-family: 'DM Sans', sans-serif;
  }

  .verify-card {
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(123,44,191,.12);
    border-radius: 22px;
    box-shadow: 0 4px 32px rgba(90,24,154,.08), 0 1px 0 rgba(255,255,255,.9) inset;
    padding: 36px 32px 32px;
  }

  .verify-icon {
    width: 56px;
    height: 56px;
    background: linear-gradient(135deg, #f3e8ff, #ede9fe);
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 0 20px;
    font-size: 26px;
  }

  .verify-card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: 22px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.4px;
    margin: 0 0 8px;
  }
  .verify-card-desc {
    font-size: 14px;
    color: rgba(58,15,100,.5);
    margin: 0 0 28px;
    line-height: 1.6;
    font-family: 'DM Sans', sans-serif;
  }
  .verify-card-desc strong {
    color: #5a189a;
    font-weight: 600;
  }

  .verify-divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(123,44,191,.12), transparent);
    margin-bottom: 28px;
  }

  /* OTP digit inputs */
  .verify-otp-row {
    display: flex;
    gap: 10px;
    justify-content: center;
    margin-bottom: 24px;
  }
  .verify-otp-input {
    width: 52px;
    height: 60px;
    text-align: center;
    font-size: 24px;
    font-weight: 700;
    font-family: 'DM Sans', sans-serif;
    color: #240046;
    background: rgba(255,255,255,0.9);
    border: 2px solid rgba(123,44,191,.2);
    border-radius: 14px;
    outline: none;
    caret-color: #9d4edd;
    transition: border-color .18s, box-shadow .18s;
  }
  .verify-otp-input:focus {
    border-color: #9d4edd;
    box-shadow: 0 0 0 3px rgba(157,78,221,.14);
  }
  .verify-otp-input.filled {
    border-color: rgba(123,44,191,.4);
    background: #f9f5ff;
  }

  .verify-form-error {
    font-size: 13px;
    color: #e53e3e;
    background: rgba(229,62,62,.07);
    border: 1px solid rgba(229,62,62,.18);
    border-radius: 10px;
    padding: 10px 14px;
    margin-bottom: 16px;
    font-family: 'DM Sans', sans-serif;
    text-align: center;
  }

  .verify-btn {
    width: 100%;
    padding: 13px 28px;
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff;
    border: none;
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 16px;
    cursor: pointer;
    transition: transform .18s, box-shadow .18s, opacity .18s;
    box-shadow: 0 4px 24px rgba(157,78,221,.32);
  }
  .verify-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 36px rgba(157,78,221,.46);
  }
  .verify-btn:active:not(:disabled) { transform: translateY(0); }
  .verify-btn:disabled { opacity: .6; cursor: not-allowed; }

  .verify-resend {
    text-align: center;
    margin-top: 20px;
    font-size: 13.5px;
    color: rgba(58,15,100,.5);
    font-family: 'DM Sans', sans-serif;
  }
  .verify-resend-btn {
    background: none;
    border: none;
    padding: 0;
    font-family: 'DM Sans', sans-serif;
    font-size: 13.5px;
    font-weight: 600;
    color: #7b2cbf;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color .15s;
  }
  .verify-resend-btn:hover { color: #5a189a; }
  .verify-resend-btn:disabled { color: rgba(58,15,100,.35); cursor: not-allowed; text-decoration: none; }

  .verify-success {
    text-align: center;
    padding: 20px 0 8px;
  }
  .verify-success-icon {
    font-size: 48px;
    display: block;
    margin-bottom: 12px;
  }
  .verify-success-title {
    font-size: 20px;
    font-weight: 700;
    color: #240046;
    margin: 0 0 8px;
  }
  .verify-success-desc {
    font-size: 14px;
    color: rgba(58,15,100,.5);
  }
`

const CODE_LENGTH = 6

/**
 * Renders six-digit email verification, resend controls, and their status states.
 *
 * @remarks Accepts no props; reads the pending signup email from session storage.
 * @returns The verification screen or a notice when no signup email is pending.
 */
export function VerifyEmailPage() {
  const navigate = useNavigate()

  const pendingEmail = sessionStorage.getItem('pendingVerificationEmail') ?? ''

  const [digits, setDigits]   = useState<string[]>(Array(CODE_LENGTH).fill(''))
  const [error, setError]     = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const code = digits.join('')

  /**
   * Sanitizes one OTP field to a digit and advances focus when appropriate.
   *
   * @param index Zero-based OTP field index.
   * @param value Raw text entered into that field.
   * @returns Nothing; updates the digits and field focus.
   */
  function handleDigitChange(index: number, value: string) {
    const char = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = char
    setDigits(next)
    if (char && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  /**
   * Moves OTP input focus for backspace and arrow-key navigation.
   *
   * @param index Zero-based OTP field index.
   * @param e Keyboard event from the field.
   * @returns Nothing; may move focus to an adjacent field.
   */
  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
    if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) inputRefs.current[index + 1]?.focus()
  }

  /**
   * Distributes pasted digits across the OTP fields and moves focus.
   *
   * @param e Clipboard event from the OTP input row.
   * @returns Nothing; updates digits and focus when the clipboard contains digits.
   */
  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH)
    if (!pasted) return
    e.preventDefault()
    const next = [...digits]
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i]
    setDigits(next)
    const focusIdx = Math.min(pasted.length, CODE_LENGTH - 1)
    inputRefs.current[focusIdx]?.focus()
  }

  /**
   * Verifies the complete OTP with Supabase, or accepts it in mock mode.
   *
   * @returns A promise that resolves after verification and status updates.
   */
  async function handleVerify() {
    if (code.length < CODE_LENGTH) {
      setError('Please enter all 6 digits.')
      return
    }
    setLoading(true)
    setError(null)

    if (MOCK_MODE) {
      // In mock mode accept any 6-digit code
      await new Promise(r => setTimeout(r, 600))
      sessionStorage.removeItem('pendingVerificationEmail')
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1200)
      setLoading(false)
      return
    }

    const { error: otpError } = await supabase.auth.verifyOtp({
      email: pendingEmail,
      token: code,
      type: 'signup',
    })

    if (otpError) {
      setError('Invalid or expired code. Please try again.')
      setLoading(false)
      return
    }

    sessionStorage.removeItem('pendingVerificationEmail')
    setSuccess(true)
    setTimeout(() => navigate('/dashboard'), 1200)
    setLoading(false)
  }

  /**
   * Requests another signup OTP and starts the resend cooldown.
   *
   * @returns A promise that resolves after the resend request and cooldown setup.
   */
  async function handleResend() {
    if (resendCooldown > 0 || !pendingEmail) return

    if (MOCK_MODE) {
      setResendCooldown(30)
      const iv = setInterval(() => setResendCooldown(c => { if (c <= 1) { clearInterval(iv); return 0 } return c - 1 }), 1000)
      return
    }

    await supabase.auth.resend({ type: 'signup', email: pendingEmail })

    setResendCooldown(30)
    const iv = setInterval(
      () => setResendCooldown(c => { if (c <= 1) { clearInterval(iv); return 0 } return c - 1 }),
      1000,
    )
  }

  if (!pendingEmail && !MOCK_MODE) {
    return (
      <>
        <style>{STYLES}</style>
        <div className="verify-page">
          <div className="verify-orb" />
          <div className="verify-inner">
            <div className="verify-logo">
              <Link to="/" className="verify-logo-link">habla</Link>
            </div>
            <div className="verify-card" style={{ textAlign: 'center' }}>
              <p style={{ color: 'rgba(58,15,100,.6)', fontFamily: "'DM Sans', sans-serif", marginBottom: 20 }}>
                No pending verification found.
              </p>
              <Link to="/login" style={{ color: '#7b2cbf', fontWeight: 600, fontFamily: "'DM Sans', sans-serif" }}>
                Go to login
              </Link>
            </div>
          </div>
        </div>
      </>
    )
  }


  return (
    <>
      <style>{STYLES}</style>
      <div className="verify-page">
        <div className="verify-orb" />
        <div className="verify-orb-sm1" />
        <div className="verify-orb-sm2" />

        <div className="verify-inner">
          <div className="verify-logo">
            <Link to="/" className="verify-logo-link">habla</Link>
            <p className="verify-logo-sub">Practice Spanish with AI</p>
          </div>

          <div className="verify-card">
            {success ? (
              <div className="verify-success">
                <span className="verify-success-icon">✓</span>
                <p className="verify-success-title">Email verified!</p>
                <p className="verify-success-desc">Redirecting you to the dashboard…</p>
              </div>
            ) : (
              <>
                <div className="verify-icon">✉️</div>
                <h1 className="verify-card-title">Check your email</h1>
                <p className="verify-card-desc">
                  We sent a 6-digit code to{' '}
                  <strong>{pendingEmail || 'your email'}</strong>.
                  Enter it below to verify your account.
                </p>
                <div className="verify-divider" />

                <div className="verify-otp-row" onPaste={handlePaste}>
                  {digits.map((d, i) => (
                    <input
                      key={i}
                      ref={el => { inputRefs.current[i] = el }}
                      className={`verify-otp-input${d ? ' filled' : ''}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={d}
                      onChange={e => handleDigitChange(i, e.target.value)}
                      onKeyDown={e => handleKeyDown(i, e)}
                      autoFocus={i === 0}
                    />
                  ))}
                </div>

                {error && <p className="verify-form-error">{error}</p>}

                <button
                  className="verify-btn"
                  onClick={handleVerify}
                  disabled={loading || code.length < CODE_LENGTH}
                >
                  {loading ? 'Verifying…' : 'Verify email'}
                </button>

                <p className="verify-resend">
                  Didn't receive it?{' '}
                  <button
                    className="verify-resend-btn"
                    onClick={handleResend}
                    disabled={resendCooldown > 0}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
