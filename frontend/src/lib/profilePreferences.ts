import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { Profile } from '@/types'
import { GUEST_MODE, saveGuestProfile } from '@/lib/guest'

export type PracticePreferencesUpdate = Pick<Profile, 'weekly_goal_minutes'>

/**
 * Persists practice preferences to Supabase (unless in mock mode)
 * and synchronizes the updated profile in the auth store.
 *
 * @param currentProfile Current authenticated learner profile.
 * @param updates Updated practice preferences.
 * @returns The updated profile object.
 */
export async function savePracticePreferences(
  currentProfile: Profile,
  updates: PracticePreferencesUpdate,
): Promise<Profile> {
  if (!MOCK_MODE) {
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', currentProfile.id)
    if (error) throw error
  }

  const { profile, setProfile } = useAuthStore.getState()
  const nextProfile: Profile = { ...(profile?.id === currentProfile.id ? profile : currentProfile), ...updates }
  if (GUEST_MODE) saveGuestProfile(nextProfile)
  if (profile?.id === currentProfile.id) setProfile(nextProfile)
  return nextProfile
}
