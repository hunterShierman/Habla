import { create } from 'zustand'
import type { User, Session } from '@supabase/supabase-js'
import type { Profile } from '@/types'

interface AuthState {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  /** @param user Current Supabase user, or null when signed out. @returns Nothing. */
  setUser: (user: User | null) => void
  /** @param session Current Supabase session, or null when signed out. @returns Nothing. */
  setSession: (session: Session | null) => void
  /** @param profile Loaded profile, or null when unavailable. @returns Nothing. */
  setProfile: (profile: Profile | null) => void
  /** @param loading Whether initial authentication/profile loading is in progress. @returns Nothing. */
  setLoading: (loading: boolean) => void
  /** @returns Nothing; clears user, session, and profile and ends loading. */
  reset: () => void
}

/**
 * Zustand hook for reading and updating the current user, session, and profile.
 *
 * @returns The selected auth state values and their update actions.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  profile: null,
  loading: true,
  setUser: (user) => set({ user }),
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (loading) => set({ loading }),
  reset: () => set({ user: null, session: null, profile: null, loading: false }),
}))
