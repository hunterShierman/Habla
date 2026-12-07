import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, MessageCircle, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/**
 * Renders the authenticated app shell and navigation.
 *
 * @remarks Accepts no props; reads the current user and profile from the auth store.
 * @returns The frosted header, account menu, and nested route outlet for protected pages.
 */
export function AppLayout() {
  const { user, profile, reset } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  /**
   * Signs out of Supabase (or clears mock auth) and returns to the login page.
   *
   * @returns A promise that resolves after sign-out handling completes.
   */
  async function handleSignOut() {
    if (MOCK_MODE) {
      reset()
      navigate('/login')
      return
    }

    const { error } = await supabase.auth.signOut()
    if (error) {
      toast.error(`Could not sign out: ${error.message}`)
      return
    }
    navigate('/login')
  }

  const displayName = profile?.username?.trim() || user?.email || 'Account'
  const initials = (profile?.username?.slice(0, 2) ?? user?.email?.slice(0, 2) ?? '??').toUpperCase()
  const isPracticeActive =
    location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/scenarios') ||
    location.pathname.startsWith('/cities/')
  const isProfileActive = location.pathname.startsWith('/profile')
  const isDashboard = /^\/dashboard\/?$/i.test(location.pathname)
  const isScenarioDetail = /^\/scenarios\/[^/]+\/?$/i.test(location.pathname) &&
    !(import.meta.env.DEV && /^\/scenarios\/preview\/?$/i.test(location.pathname))
  const isLiveScenario = /^\/scenarios\/[^/]+\/live\/?$/i.test(location.pathname) ||
    (import.meta.env.DEV && /^\/scenarios\/preview\/?$/i.test(location.pathname))
  const isSessionFeedback = /^\/sessions\/[^/]+\/?$/i.test(location.pathname) &&
    !(import.meta.env.DEV && /^\/sessions\/xp-preview\/?$/i.test(location.pathname))
  const usesPracticeTheme = isDashboard || isProfileActive || isScenarioDetail || isSessionFeedback ||
    /^\/(?:cities|feedback)\/[^/]+\/?$/i.test(location.pathname)

  return (
    <div className={cn('app-surface min-h-screen text-foreground', usesPracticeTheme && 'practice-shell', isLiveScenario && 'live-practice-shell')}>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-6">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-primary to-[var(--atlas-petrol-light)] text-white shadow-[0_2px_12px_color-mix(in_srgb,var(--atlas-petrol)_28%,transparent)]"
            >
              <MessageCircle className="size-4" />
            </span>
            <span
              className="text-[24px] font-bold tracking-[-0.5px] text-foreground"
              style={{ fontFamily: "var(--habla-heading-font)" }}
            >
              habla
            </span>
          </Link>

          <nav className="flex items-center gap-5" aria-label="Primary navigation">
            <Link
              to="/dashboard"
              className={cn(
                'text-sm font-medium transition-colors',
                isPracticeActive
                  ? 'rounded-full bg-accent px-3 py-1.5 text-primary'
                  : 'text-[color-mix(in_srgb,var(--atlas-ink-soft)_62%,transparent)] hover:text-foreground',
              )}
            >
              Practice
            </Link>
            <Link
              to="/profile"
              className={cn(
                'text-sm font-medium transition-colors',
                isProfileActive
                  ? 'rounded-full bg-accent px-3 py-1.5 text-primary'
                  : 'text-[color-mix(in_srgb,var(--atlas-ink-soft)_62%,transparent)] hover:text-foreground',
              )}
            >
              Profile
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Open account menu"
                    className="flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--atlas-petrol)_16%,transparent)] bg-white/75 p-1 pr-2 transition-colors hover:border-[color-mix(in_srgb,var(--atlas-petrol)_32%,transparent)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  />
                }
              >
                <Avatar size="sm">
                  <AvatarFallback className="bg-accent text-[11px] font-semibold text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <ChevronDown className="size-3.5 text-[color-mix(in_srgb,var(--atlas-ink-soft)_58%,transparent)]" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" sideOffset={8} className="w-56 border-[color-mix(in_srgb,var(--atlas-petrol)_14%,transparent)] bg-white/95 backdrop-blur-xl">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="truncate text-xs font-medium text-[color-mix(in_srgb,var(--atlas-ink-soft)_62%,transparent)]">
                    {displayName}
                  </DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <UserRound />
                    Profile & preferences
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                    <LogOut />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-6 py-8">
        <Outlet context={handleSignOut} />
      </main>
    </div>
  )
}

