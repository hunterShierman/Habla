import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import './LoginPage.css'

const authSchema = z.object({
  email: z.string().email('Enter a valid email'),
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
