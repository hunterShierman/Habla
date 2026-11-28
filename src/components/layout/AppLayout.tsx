import { Outlet, Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

export function AppLayout() {
  const { user, profile, reset } = useAuthStore()
  const navigate = useNavigate()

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

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? '??'

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/dashboard" className="text-xl font-bold tracking-tight">
            habla
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Practice
            </Link>
            <Link
              to="/profile"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Profile
            </Link>
            {profile && (
              <span className="text-sm font-medium text-primary">
                Lv.{profile.level}
              </span>
            )}
            <Avatar className="size-8 cursor-pointer" onClick={handleSignOut}>
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
