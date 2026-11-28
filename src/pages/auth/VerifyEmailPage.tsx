import { useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import './VerifyEmailPage.css'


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
