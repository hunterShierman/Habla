import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

interface ProtectedRouteProps {
  /** Content to render after authentication has been confirmed. */
  children: React.ReactNode
}

/**
 * Gates nested routes on auth initialization and signed-in user state.
 *
 * @param children Protected content to render.
 * @returns A loading view, a login redirect, a profile retry view, or protected content.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuthStore()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
        <p role="alert">We couldn’t load your profile. Please try again.</p>
        <button
          type="button"
          className="text-sm text-primary underline underline-offset-4"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    )
  }

  return <>{children}</>
}
