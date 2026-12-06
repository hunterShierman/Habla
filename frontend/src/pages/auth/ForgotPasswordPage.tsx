import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { AuthInput, AuthNotice, AuthShell, AuthSubmit } from './AuthShell'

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
    <AuthShell
      title="Forgot your password?"
      description="Enter your account email and we’ll send you a link to reset your password."
    >
      {sent ? (
        <AuthNotice>
          If an account exists for that email, a password reset link is on its way.
        </AuthNotice>
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-[18px]">
            <label htmlFor="reset-email" className="mb-[7px] block text-[13px] font-semibold text-(--atlas-petrol-dark)">Email</label>
            <AuthInput
              id="reset-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'reset-email-error' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id="reset-email-error" className="mt-[5px] text-[12px] text-[#e53e3e]">
                {errors.email.message}
              </p>
            )}
          </div>

          {error && <AuthNotice error>{error}</AuthNotice>}

          <AuthSubmit disabled={loading}>
            {loading ? 'Sending link…' : 'Send reset link'}
          </AuthSubmit>
        </form>
      )}

      <p className="mt-5 text-center text-[13.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">
        <Link to="/login" className="font-semibold text-(--atlas-petrol) underline underline-offset-[3px]">Back to sign in</Link>
      </p>
    </AuthShell>
  )
}
