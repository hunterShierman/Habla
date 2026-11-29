import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import './LoginPage.css'

const authSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type AuthFormData = z.infer<typeof authSchema>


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
  const [confirmationSent, setConfirmationSent] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuthStore()

  // Redirect once the auth store confirms the user is signed in.
  // This avoids the race condition where navigate() fires before
  // onAuthStateChange has updated the store.
  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [navigate, user])

  const { register, handleSubmit, clearErrors, formState: { errors } } = useForm<AuthFormData>({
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

    try {
      if (mode === 'signup') {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            emailRedirectTo: new URL('/login', window.location.origin).toString(),
          },
        })
        if (signUpError) {
          setError(signUpError.message)
        } else if (!signUpData.session) {
          setConfirmationSent(true)
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        })
        if (signInError) setError(signInError.message)
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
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
                : 'Create your account to start practicing'}
            </p>
            <div className="auth-divider" />

            {confirmationSent ? (
              <p className="auth-form-success" role="status">
                Check your email for a confirmation link. Click it to verify your account and
                return to Habla.
              </p>
            ) : (
            <form noValidate onSubmit={handleSubmit(onSubmit)}>
              <div className="auth-field">
                <label htmlFor="email" className="auth-label">Email</label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="auth-input"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
                {errors.email && (
                  <p id="email-error" className="auth-field-error">{errors.email.message}</p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="password" className="auth-label">Password</label>
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="auth-input"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                {errors.password && (
                  <p id="password-error" className="auth-field-error">{errors.password.message}</p>
                )}
              </div>

              {mode === 'signin' && (
                <p className="auth-forgot">
                  <Link to="/forgot-password" className="auth-inline-link">
                    Forgot your password?
                  </Link>
                </p>
              )}

              {error && (
                <p className="auth-form-error" role="alert">{error}</p>
              )}

              <button type="submit" className="auth-btn" disabled={loading}>
                {loading
                  ? mode === 'signin' ? 'Signing in…' : 'Creating account…'
                  : mode === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            </form>
            )}

            <p className="auth-toggle">
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                className="auth-toggle-btn"
                disabled={loading}
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin')
                  setError(null)
                  setConfirmationSent(false)
                  clearErrors()
                }}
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
