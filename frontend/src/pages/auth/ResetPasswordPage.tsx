import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { AuthInput, AuthNotice, AuthShell, AuthSubmit } from './AuthShell'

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
    <AuthShell
      title={success ? 'Password updated' : 'Choose a new password'}
      description={success ? 'Your password has been changed. Redirecting you to Habla…' : 'Enter and confirm your new password.'}
    >
      {MOCK_MODE ? (
        <AuthNotice error>
          Password recovery is unavailable while using mock mode.
        </AuthNotice>
      ) : authLoading ? (
        <AuthNotice>Checking your recovery link…</AuthNotice>
      ) : !session ? (
        <div>
          <AuthNotice error>
            This password reset link is invalid or has expired. Request a new one to continue.
          </AuthNotice>
          <Link to="/forgot-password" className="font-semibold text-(--atlas-petrol) underline underline-offset-[3px]">
            Request another reset link
          </Link>
        </div>
      ) : success ? (
        <AuthNotice>
          Password updated successfully.
        </AuthNotice>
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-[18px]">
            <label htmlFor="new-password" className="mb-[7px] block text-[13px] font-semibold text-(--atlas-petrol-dark)">New password</label>
            <AuthInput
              id="new-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'new-password-error' : undefined}
              {...register('password')}
            />
            {errors.password && (
              <p id="new-password-error" className="mt-[5px] text-[12px] text-[#e53e3e]">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="confirm-password" className="mb-[7px] block text-[13px] font-semibold text-(--atlas-petrol-dark)">Confirm new password</label>
            <AuthInput
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p id="confirm-password-error" className="mt-[5px] text-[12px] text-[#e53e3e]">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {error && <AuthNotice error>{error}</AuthNotice>}

          <AuthSubmit disabled={saving}>
            {saving ? 'Updating password…' : 'Update password'}
          </AuthSubmit>
        </form>
      )}

      <p className="mt-5 text-center text-[13.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">
        <Link to="/login" className="font-semibold text-(--atlas-petrol) underline underline-offset-[3px]">Back to sign in</Link>
      </p>
    </AuthShell>
  )
}
