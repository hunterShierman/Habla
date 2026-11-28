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
 * @returns A loading view, a login redirect, or the protected content.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuthStore()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
