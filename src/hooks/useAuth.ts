import { useEffect } from 'react'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { MOCK_PROFILE } from '@/lib/mockData'
import type { Profile } from '@/types'

export function useAuthInit() {
  const { setUser, setSession, setProfile, setLoading, reset } = useAuthStore()

  useEffect(() => {
    // MOCK_MODE: skip Supabase and inject a fake logged-in user
    if (MOCK_MODE) {
      setUser({ id: MOCK_PROFILE.id, email: 'demo@habla.app' } as never)
      setProfile(MOCK_PROFILE)
      setLoading(false)
      return
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setLoading(false)
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) {
          await fetchProfile(session.user.id)
        } else {
          reset()
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    setProfile(data as Profile | null)
    setLoading(false)
  }
}
