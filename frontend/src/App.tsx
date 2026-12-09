import { SessionRecap, SessionRecapPreview } from '@/pages/feedback/SessionRecap'
import { PracticeXpPreview } from '@/pages/feedback/PracticeXpPreview'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { useAuthInit } from '@/hooks/useAuth'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { LandingPage } from '@/pages/landing/LandingPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { ConversationPage } from '@/pages/conversation/ConversationPage'
import { ScenarioDetailPage } from '@/pages/conversation/ScenarioDetailPage'
import { LiveConversationPreview } from '@/pages/conversation/LiveConversationPage'
import { FeedbackPage } from '@/pages/feedback/FeedbackPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { GUEST_MODE } from '@/lib/guest'

const CityPage = lazy(() => import('@/pages/cities/CityPage'))

/**
 * Initializes authentication and declares public and protected application routes.
 *
 * @remarks Accepts no props; authentication state comes from the auth hook.
 * @returns The route tree for the application.
 */
function AppRoutes() {
  useAuthInit()

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      {GUEST_MODE ? <Route path="/login" element={<Navigate to="/dashboard" replace />} /> : <>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </>}
      {import.meta.env.DEV && <Route element={<AppLayout />}>
        <Route path="/scenarios/preview" element={<LiveConversationPreview />} />
        <Route path="/sessions/preview" element={<SessionRecapPreview />} />
        <Route path="/sessions/xp-preview" element={<PracticeXpPreview />} />
      </Route>}

      {/* Protected */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/cities/:slug" element={<Suspense fallback={<p role="status">Loading city…</p>}><CityPage /></Suspense>} />
        <Route path="/scenarios/:id" element={<ScenarioDetailPage />} />
        <Route path="/scenarios/:id/live" element={<ConversationPage />} />
        <Route path="/sessions/:sessionId" element={<SessionRecap />} />
        <Route path="/sessions/:sessionId/xp" element={<SessionRecap reward />} />
        <Route path="/feedback/:conversationId" element={<FeedbackPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to={GUEST_MODE ? '/' : '/login'} replace />} />
    </Routes>
  )
}

/**
 * Wraps the application routes in browser navigation and mounts global notifications.
 *
 * @remarks Accepts no props.
 * @returns The top-level application tree.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster />
    </BrowserRouter>
  )
}
