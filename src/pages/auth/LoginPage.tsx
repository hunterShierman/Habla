import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'

const authSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type AuthFormData = z.infer<typeof authSchema>

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .auth-page {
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

  /* Ambient glow orb behind the card */
  .auth-orb {
    position: absolute;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.18) 0%, rgba(90,24,154,.08) 50%, transparent 70%);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
    animation: authOrbPulse 5s ease-in-out infinite;
  }

  @keyframes authOrbPulse {
    0%, 100% { transform: translate(-50%, -50%) scale(1);   opacity: 1; }
    50%       { transform: translate(-50%, -50%) scale(1.08); opacity: .75; }
  }

  /* Secondary decorative orbs */
  .auth-orb-sm1 {
    position: absolute;
    width: 180px;
    height: 180px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.13) 0%, transparent 70%);
    top: 12%;
    right: 18%;
    pointer-events: none;
    animation: authOrbPulse 7s ease-in-out infinite reverse;
  }
  .auth-orb-sm2 {
    position: absolute;
    width: 140px;
    height: 140px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(123,44,191,.1) 0%, transparent 70%);
    bottom: 15%;
    left: 14%;
    pointer-events: none;
    animation: authOrbPulse 6s ease-in-out infinite 1.5s;
  }

  .auth-inner {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 400px;
    animation: authFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes authFadeUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0);    }
  }

  /* Logo */
  .auth-logo {
    text-align: center;
    margin-bottom: 32px;
  }
  .auth-logo-link {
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
  .auth-logo-sub {
    margin-top: 6px;
    font-size: 14px;
    color: rgba(58,15,100,.52);
    font-family: 'DM Sans', sans-serif;
  }

  /* Glass card */
  .auth-card {
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(123,44,191,.12);
    border-radius: 22px;
    box-shadow: 0 4px 32px rgba(90,24,154,.08), 0 1px 0 rgba(255,255,255,.9) inset;
    padding: 36px 32px 32px;
  }

  .auth-card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: 22px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.4px;
    margin: 0 0 6px;
  }
  .auth-card-desc {
    font-size: 14px;
    color: rgba(58,15,100,.5);
    margin: 0 0 28px;
    font-family: 'DM Sans', sans-serif;
  }

  /* Form fields */
  .auth-field {
    margin-bottom: 18px;
  }
  .auth-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: #3c096c;
    margin-bottom: 7px;
    font-family: 'DM Sans', sans-serif;
  }
  .auth-input {
    width: 100%;
    padding: 11px 14px;
    background: rgba(255,255,255,0.85);
    border: 1.5px solid rgba(123,44,191,.18);
    border-radius: 12px;
    font-size: 15px;
    font-family: 'DM Sans', sans-serif;
    color: #10002b;
    outline: none;
    transition: border-color .18s, box-shadow .18s;
    box-sizing: border-box;
  }
  .auth-input::placeholder { color: rgba(58,15,100,.32); }
  .auth-input:focus {
    border-color: #9d4edd;
    box-shadow: 0 0 0 3px rgba(157,78,221,.14);
  }
  .auth-field-error {
    font-size: 12px;
    color: #e53e3e;
    margin-top: 5px;
    font-family: 'DM Sans', sans-serif;
  }

  .auth-form-error {
    font-size: 13px;
    color: #e53e3e;
    background: rgba(229,62,62,.07);
    border: 1px solid rgba(229,62,62,.18);
    border-radius: 10px;
    padding: 10px 14px;
    margin-bottom: 16px;
    font-family: 'DM Sans', sans-serif;
  }

  /* Primary CTA button */
  .auth-btn {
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
    margin-top: 4px;
  }
  .auth-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 36px rgba(157,78,221,.46);
  }
  .auth-btn:active:not(:disabled) {
    transform: translateY(0);
  }
  .auth-btn:disabled {
    opacity: .6;
    cursor: not-allowed;
  }

  /* Toggle text */
  .auth-toggle {
    text-align: center;
    margin-top: 20px;
    font-size: 13.5px;
    color: rgba(58,15,100,.5);
    font-family: 'DM Sans', sans-serif;
  }
  .auth-toggle-btn {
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
  .auth-toggle-btn:hover { color: #5a189a; }

  /* Divider between title and form */
  .auth-divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(123,44,191,.12), transparent);
    margin-bottom: 24px;
  }
`

/**
 * Renders the sign-in/sign-up form and redirects authenticated users.
 *
 * @remarks Accepts no props; reads form data and current auth state.
 * @returns The authentication form and its current status or error message.
 */
export function LoginPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuthStore()

  // Redirect once the auth store confirms the user is signed in.
  // This avoids the race condition where navigate() fires before
  // onAuthStateChange has updated the store.
  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user])

  const { register, handleSubmit, formState: { errors } } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
  })

  /**
   * Sends the form to Supabase sign-up or password sign-in based on the selected mode.
   *
   * @param data Validated email and password values from the auth form.
   * @returns A promise that resolves after the request and navigation handling.
   */
  async function onSubmit(data: AuthFormData) {
    setLoading(true)
    setError(null)

    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
      })
      if (error) {
        setError(error.message)
      } else {
        // Supabase sends the OTP email automatically.
        // Store the email so the verify page knows where the code was sent.
        sessionStorage.setItem('pendingVerificationEmail', data.email)
        navigate('/verify-email')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })
      if (error) {
        setError(error.message)
      }
    }

    setLoading(false)
  }

  return (
    <>
      <style>{STYLES}</style>
      <div className="auth-page">
        <div className="auth-orb" />
        <div className="auth-orb-sm1" />
        <div className="auth-orb-sm2" />

        <div className="auth-inner">
          <div className="auth-logo">
            <Link to="/" className="auth-logo-link">habla</Link>
            <p className="auth-logo-sub">Practice Spanish with AI</p>
          </div>

          <div className="auth-card">
            <h1 className="auth-card-title">
              {mode === 'signin' ? 'Welcome back' : 'Create an account'}
            </h1>
            <p className="auth-card-desc">
              {mode === 'signin'
                ? 'Sign in to continue your practice'
                : 'Start your free trial — 10 conversations included'}
            </p>
            <div className="auth-divider" />

            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="auth-field">
                <label htmlFor="email" className="auth-label">Email</label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="auth-input"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="auth-field-error">{errors.email.message}</p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="password" className="auth-label">Password</label>
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="auth-input"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="auth-field-error">{errors.password.message}</p>
                )}
              </div>

              {error && (
                <p className="auth-form-error">{error}</p>
              )}

              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? 'Loading…' : mode === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <p className="auth-toggle">
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                className="auth-toggle-btn"
                onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null) }}
              >
                {mode === 'signin' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
