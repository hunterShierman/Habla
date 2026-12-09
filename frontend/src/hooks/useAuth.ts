import { useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { MOCK_PROFILE } from '@/lib/mockData'
import type { Profile } from '@/types'
import { GUEST_MODE, guestProfile } from '@/lib/guest'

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
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      if (error) throw error
      if (!data) throw new Error('Profile record was not found.')

      if (useAuthStore.getState().user?.id === userId) {
        setProfile(data as Profile)
      }
    } catch (error) {
      if (useAuthStore.getState().user?.id === userId) {
        setProfile(null)
        const message = error instanceof Error ? error.message : 'Unexpected error.'
        toast.error(`Could not load your profile: ${message}`)
      }
    } finally {
      if (useAuthStore.getState().user?.id === userId) {
        setLoading(false)
      }
    }
  }, [setLoading, setProfile])

  useEffect(() => {
    // MOCK_MODE: skip Supabase and inject a fake logged-in user
    if (MOCK_MODE) {
      if (GUEST_MODE) {
        const profile = guestProfile({ ...MOCK_PROFILE, id: 'guest', username: null, total_xp: 0, level: 1, conversations_used: 0 })
        setUser({ id: profile.id } as never)
        setProfile(profile)
        setLoading(false)
        return
      }
      setUser({ id: MOCK_PROFILE.id, email: 'demo@habla.app' } as never)
      setProfile(MOCK_PROFILE)
      setLoading(false)
      return
    }

    // onAuthStateChange fires INITIAL_SESSION immediately with the current
    // session, so there is no need for a separate getSession() call.
    // Calling both concurrently causes a lock contention bug in @supabase/auth-js.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) {
          void fetchProfile(session.user.id)
        } else {
          if (event === 'INITIAL_SESSION') {
            // No session on first load — just stop the loading spinner
            setProfile(null)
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
