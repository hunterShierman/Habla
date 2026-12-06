import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { AuthInput, AuthNotice, AuthShell, AuthSubmit } from './AuthShell'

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
    <AuthShell
      title={mode === 'signin' ? 'Welcome back' : 'Create an account'}
      description={mode === 'signin' ? 'Sign in to continue your practice' : 'Create your account to start practicing'}
    >
      {confirmationSent ? (
        <AuthNotice>
          Check your email for a confirmation link. Click it to verify your account and
          return to Habla.
        </AuthNotice>
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-[18px]">
            <label htmlFor="email" className="mb-[7px] block text-[13px] font-semibold text-(--atlas-petrol-dark)">Email</label>
            <AuthInput
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id="email-error" className="mt-[5px] text-[12px] text-[#e53e3e]">{errors.email.message}</p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="password" className="mb-[7px] block text-[13px] font-semibold text-(--atlas-petrol-dark)">Password</label>
            <AuthInput
              id="password"
              type="password"
              placeholder="••••••••"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            {errors.password && (
              <p id="password-error" className="mt-[5px] text-[12px] text-[#e53e3e]">{errors.password.message}</p>
            )}
          </div>

          {mode === 'signin' && (
            <p className="-mt-1.5 mb-4 text-right text-[13px]">
              <Link to="/forgot-password" className="font-semibold text-(--atlas-petrol) underline underline-offset-[3px]">
                Forgot your password?
              </Link>
            </p>
          )}

          {error && (
            <AuthNotice error>{error}</AuthNotice>
          )}

          <AuthSubmit disabled={loading}>
            {loading
              ? mode === 'signin' ? 'Signing in…' : 'Creating account…'
              : mode === 'signin' ? 'Sign in' : 'Create account'}
          </AuthSubmit>
        </form>
      )}

      <p className="mt-5 text-center text-[13.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">
        {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
        <button
          type="button"
          className="font-semibold text-(--atlas-petrol) underline underline-offset-[3px]"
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
    </AuthShell>
  )
}
