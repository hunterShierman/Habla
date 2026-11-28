import { useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { MOCK_PROFILE } from '@/lib/mockData'
import type { Profile } from '@/types'

/**
 * Initializes mock or Supabase authentication and subscribes to auth changes.
 *
 * @returns Nothing; the hook updates the auth store and removes its subscription on unmount.
 */
export function useAuthInit() {
  const { setUser, setSession, setProfile, setLoading, reset } = useAuthStore()

  /**
   * Retrieves one profile, reports request failures, and clears the loading state.
   *
   * @param userId Supabase Auth ID for the profile to retrieve.
   * @returns A promise that resolves after the request and store update.
   */
  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      setProfile(null)
      toast.error(`Could not load your profile: ${error.message}`)
    } else {
      setProfile(data as Profile)
    }
    setLoading(false)
  }, [setLoading, setProfile])

  useEffect(() => {
    // MOCK_MODE: skip Supabase and inject a fake logged-in user
    if (MOCK_MODE) {
      setUser({ id: MOCK_PROFILE.id, email: 'demo@habla.app' } as never)
      setProfile(MOCK_PROFILE)
      setLoading(false)
      return
    }

    // onAuthStateChange fires INITIAL_SESSION immediately with the current
    // session, so there is no need for a separate getSession() call.
    // Calling both concurrently causes a lock contention bug in @supabase/auth-js.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) {
          await fetchProfile(session.user.id)
        } else {
          if (event === 'INITIAL_SESSION') {
            // No session on first load — just stop the loading spinner
            setLoading(false)
          } else {
            reset()
          }
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [fetchProfile, reset, setLoading, setProfile, setSession, setUser])
}
