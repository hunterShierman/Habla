import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import './LoginPage.css'

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
})

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

/**
 * Sends a password-reset email without revealing whether an account exists.
 *
 * @remarks Accepts no props; redirects the reset email back to this app.
 * @returns The reset request form or its confirmation status.
 */
export function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  /**
   * Requests a Supabase password recovery email for the validated address.
   *
   * @param data Validated email address from the request form.
   * @returns A promise that resolves after the request and status update.
   */
  async function onSubmit(data: ForgotPasswordFormData) {
    setLoading(true)
    setError(null)

    try {
      if (MOCK_MODE) {
        throw new Error('Password recovery is unavailable while using mock mode.')
      }

      const redirectTo = new URL('/reset-password', window.location.origin).toString()
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo,
      })
      if (requestError) throw requestError

      setSent(true)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not request a password reset. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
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
          <h1 className="auth-card-title">Forgot your password?</h1>
          <p className="auth-card-desc">
            Enter your account email and we’ll send you a link to reset your password.
          </p>
          <div className="auth-divider" />

          {sent ? (
            <p className="auth-form-success" role="status">
              If an account exists for that email, a password reset link is on its way.
            </p>
          ) : (
            <form noValidate onSubmit={handleSubmit(onSubmit)}>
              <div className="auth-field">
                <label htmlFor="reset-email" className="auth-label">Email</label>
                <input
                  id="reset-email"
                  type="email"
                  placeholder="you@example.com"
                  className="auth-input"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'reset-email-error' : undefined}
                  {...register('email')}
                />
                {errors.email && (
                  <p id="reset-email-error" className="auth-field-error">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {error && <p className="auth-form-error" role="alert">{error}</p>}

              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? 'Sending link…' : 'Send reset link'}
              </button>
            </form>
          )}

          <p className="auth-toggle">
            <Link to="/login" className="auth-inline-link">Back to sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
