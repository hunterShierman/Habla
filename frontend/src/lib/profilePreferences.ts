import { supabase, MOCK_MODE } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { Profile } from '@/types'

export type PracticePreferencesUpdate = Pick<Profile, 'cefr_level' | 'coaching_mode'>

/**
 * Persists CEFR level and coaching style to Supabase (unless in mock mode)
 * and synchronizes the updated profile in the auth store.
 *
 * @param currentProfile Current authenticated learner profile.
 * @param updates Updated CEFR level and coaching mode values.
 * @returns The updated profile object.
 */
export async function savePracticePreferences(
  currentProfile: Profile,
  updates: PracticePreferencesUpdate,
): Promise<Profile> {
  if (!MOCK_MODE) {
    const { error } = await supabase
      .from('profiles')
      .update({
        cefr_level: updates.cefr_level,
        coaching_mode: updates.coaching_mode,
      })
      .eq('id', currentProfile.id)
    if (error) throw error
  }

  const nextProfile: Profile = {
    ...currentProfile,
    cefr_level: updates.cefr_level,
    coaching_mode: updates.coaching_mode,
  }
  useAuthStore.getState().setProfile(nextProfile)
  return nextProfile
}
