import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import './LoginPage.css'

const resetPasswordSchema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

/**
 * Sets a new password for the user authenticated by a Supabase recovery link.
 *
 * @remarks Accepts no props; requires the recovery link to establish an auth session.
 * @returns The password form, completion state, or an invalid-link message.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const { session, loading: authLoading } = useAuthStore()
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  })

  useEffect(() => {
    if (!success) return

    const timer = window.setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
    return () => window.clearTimeout(timer)
  }, [navigate, success])

  /**
   * Updates the password using the session established by the recovery link.
   *
   * @param data Validated new password and confirmation.
   * @returns A promise that resolves after the update and status change.
   */
  async function onSubmit(data: ResetPasswordFormData) {
    setSaving(true)
    setError(null)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: data.password,
      })
      if (updateError) throw updateError
      setSuccess(true)
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Could not update your password. Please try again.',
      )
    } finally {
      setSaving(false)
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
          <h1 className="auth-card-title">
            {success ? 'Password updated' : 'Choose a new password'}
          </h1>
          <p className="auth-card-desc">
            {success
              ? 'Your password has been changed. Redirecting you to Habla…'
              : 'Enter and confirm your new password.'}
          </p>
          <div className="auth-divider" />

          {MOCK_MODE ? (
            <p className="auth-form-error" role="alert">
              Password recovery is unavailable while using mock mode.
            </p>
          ) : authLoading ? (
            <p className="auth-form-success" role="status">Checking your recovery link…</p>
          ) : !session ? (
            <div>
              <p className="auth-form-error" role="alert">
                This password reset link is invalid or has expired. Request a new one to continue.
              </p>
              <Link to="/forgot-password" className="auth-inline-link">
                Request another reset link
              </Link>
            </div>
          ) : success ? (
            <p className="auth-form-success" role="status">
              Password updated successfully.
            </p>
          ) : (
            <form noValidate onSubmit={handleSubmit(onSubmit)}>
              <div className="auth-field">
                <label htmlFor="new-password" className="auth-label">New password</label>
                <input
                  id="new-password"
                  type="password"
                  className="auth-input"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'new-password-error' : undefined}
                  {...register('password')}
                />
                {errors.password && (
                  <p id="new-password-error" className="auth-field-error">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="confirm-password" className="auth-label">Confirm new password</label>
                <input
                  id="confirm-password"
                  type="password"
                  className="auth-input"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
                  {...register('confirmPassword')}
                />
                {errors.confirmPassword && (
                  <p id="confirm-password-error" className="auth-field-error">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              {error && <p className="auth-form-error" role="alert">{error}</p>}

              <button type="submit" className="auth-btn" disabled={saving}>
                {saving ? 'Updating password…' : 'Update password'}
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
